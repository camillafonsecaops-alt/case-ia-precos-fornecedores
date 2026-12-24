// Registra a decisão humana. Só o que for aprovado aqui é publicado.
const f = $('Aprovar preços').first().json;
const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const fornecedor = norm(f['Fornecedor']), quem = String(f['Aprovado por'] || '').trim(), pedido = norm(f['Códigos (separados por vírgula) ou SEM ALERTA']);
const status = f['Decisão'] === 'Devolver' ? 'DEVOLVIDO' : 'APROVADO';
if (!quem) throw new Error('Informe quem está aprovando.');
const codigos = pedido.split(',').map(s => s.trim()).filter(Boolean);
const agora = new Date().toISOString().slice(0,16).replace('T',' ');
const linhas = $input.all().map(i => i.json).filter(r => r.chave && r.chave !== 'modelo' && norm(r.fornecedor) === fornecedor)
  .filter(r => pedido === 'sem alerta' ? r.prioridade === 'SEM ALERTA' && r.aprovacao === 'PENDENTE' : codigos.includes(norm(r.codigo)));
if (!linhas.length) throw new Error('Nenhum item encontrado para essa decisão.');
return linhas.map(({ id, createdAt, updatedAt, ...r }) => ({ json: { ...r, aprovacao: status, aprovado_por: quem, aprovado_em: agora } }));
