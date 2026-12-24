// Executa o código dos nós do n8n fora do n8n, com dados fictícios.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;

const wrap = items => ({ all: () => items.map(json => ({ json })), first: () => ({ json: items[0] }) });
const run = (arquivo, input = [], nodes = {}) => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'src', arquivo), 'utf8');
  return new AsyncFunction('$input', '$', code)(wrap(input), nome => wrap(nodes[nome]));
};

const item = (codigo, variacao, preco, extra = {}) => ({
  codigo, produto: 'Mesa de centro Exemplo', configuracao: '', medidas: '80x80 cm',
  variacao, preco, situacao: 'OK', pagina: 1, ...extra,
});

async function validar(itens, texto, correcoes = []) {
  const data = { fornecedor: 'Fornecedor Fictício', tabela: 'T1', vigencia_tabela: '01/01/2027', itens, correcoes, condicoes: [] };
  const resp = { candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(data) }] } }] };
  return (await run('validar.js', [resp], { 'Ler texto do PDF': [{ text: texto }] })).map(r => r.json);
}

test('preço presente no texto passa sem alerta', async () => {
  const [r] = await validar([item('AA-1', 'Carvalho', 1250)], 'AA-1 Carvalho 1.250,00');
  assert.equal(r.Revisar, 'NÃO');
});

test('preço que não existe no texto vai para revisão', async () => {
  const [r] = await validar([item('AA-1', 'Carvalho', 1520)], 'AA-1 Carvalho 1.250,00');
  assert.equal(r.Revisar, 'SIM');
  assert.match(r['Motivo da revisão'], /não encontrado/);
});

test('errata é aplicada por código e guarda o valor impresso', async () => {
  const [r] = await validar([item('AA-1', 'Carvalho', 1000)], 'AA-1 1.000,00 1.100,00',
    [{ codigo: 'AA-1', variacao: 'Carvalho', novo_preco: 1100, texto: 'Onde se lê 1.000, leia-se 1.100' }]);
  assert.equal(r['Preço (R$)'], 1100);
  assert.equal(r['Preço impresso (R$)'], 1000);
  assert.equal(r.Status, 'CORRIGIDO');
});

test('grade fora de ordem é sinalizada', async () => {
  const rows = await validar([item('AA-2', 'Grade 1', 900), item('AA-2', 'Grade 2', 800), item('AA-2', 'Grade 3', 1100)],
    'AA-2 900,00 800,00 1.100,00');
  assert.ok(rows.some(r => /ordem das grades/.test(r['Motivo da revisão'])));
});

test('linha duplicada é sinalizada', async () => {
  const rows = await validar([item('AA-3', 'Carvalho', 500), item('AA-3', 'Carvalho', 500)], 'AA-3 500,00');
  assert.equal(rows.filter(r => r.Revisar === 'SIM').length, 1);
});

test('planilha .xlsx é gerada com assinatura ZIP e sem dependências', async () => {
  const rows = await validar([item('AA-1', 'Carvalho', 1250)], 'AA-1 1.250,00');
  const [out] = await run('formatar_planilha.js', rows);
  assert.equal(Buffer.from(out.binary.data.data, 'base64').subarray(0, 2).toString(), 'PK');
});

const linha = (extra = {}) => ({ chave: 'k1', fornecedor: 'Fornecedor Fictício', codigo: 'AA-1', preco: 100,
  prioridade: 'SEM ALERTA', aprovacao: 'PENDENTE', vigencia_inicio: '01/01/2020', vigencia_fim: '', ...extra });
const decisao = pedido => ({ 'Aprovar preços': [{ Fornecedor: 'Fornecedor Fictício', 'Aprovado por': 'Pessoa Teste',
  'Códigos (separados por vírgula) ou SEM ALERTA': pedido, 'Decisão': 'Aprovar' }] });

test('aprovação em lote não inclui linha com alerta', async () => {
  const out = await run('aplicar_aprovacao.js', [linha(), linha({ chave: 'k2', codigo: 'AA-2', prioridade: 'CONFERIR' })], decisao('SEM ALERTA'));
  assert.deepEqual(out.map(r => r.json.codigo), ['AA-1']);
});

test('só o aprovado é publicado', async () => {
  const out = await run('publicados.js', [linha({ aprovacao: 'APROVADO' }), linha({ chave: 'k2', codigo: 'AA-2' })]);
  assert.deepEqual(out.map(r => r.json.codigo), ['AA-1']);
});
