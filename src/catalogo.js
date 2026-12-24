// Junta a tabela recém-validada ao catálogo único. Reenvio atualiza, não duplica.
const LIMITE_VARIACAO = 20; // % de mudança que exige conferência (a combinar com o gestor)
const linhas = $('Validar e marcar revisão').all().map(i => i.json);
const atual = $('Ler catálogo').all().map(i => i.json).filter(r => r.chave);
const form = $('Enviar tabela').first().json;
const arquivo = $('Preparar pedido').first().json.arquivo || '';
const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const ordem = d => { const m = String(d ?? '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/); return m ? m[3]+m[2]+m[1] : ''; };
const CATEGORIAS = ['Mesa de jantar','Mesa de centro','Mesa de apoio','Mesa lateral','Criado-mudo'];
const categoria = p => CATEGORIAS.find(c => norm(p).startsWith(norm(c))) || String(p ?? '').split(' ')[0];
const tipoVariacao = v => /,.*(grade|couro|tecido)/.test(norm(v)) ? 'Acabamento e revestimento' : /^(grade \d+|couro|palha|tecido.*|assento.*)$/.test(norm(v)) ? 'Revestimento' : /^\d/.test(norm(v)) ? 'Tamanho' : norm(v) ? 'Acabamento' : '';
const agora = new Date().toISOString().slice(0,16).replace('T',' ');

return linhas.map(l => {
  const fornecedor = String(form['Fornecedor (opcional)'] || l['Fornecedor'] || 'NÃO IDENTIFICADO').trim();
  const item = [fornecedor, l['Código'], l['Produto'], l['Configuração'], l['Medidas (cm)'], l['Variação']].map(norm).join('|');
  const inicio = l['Vigência início'] || '';
  const anterior = atual.filter(r => r.item_id === item && ordem(r.vigencia_inicio) < ordem(inicio))
                        .sort((a,b) => ordem(b.vigencia_inicio).localeCompare(ordem(a.vigencia_inicio)))[0];
  const preco = l['Preço (R$)'] === '' ? null : Number(l['Preço (R$)']);
  const precoAnt = anterior?.preco ?? null;
  const pct = preco && precoAnt ? Math.round((preco / precoAnt - 1) * 1000) / 10 : null;
  const motivos = [l['Motivo da revisão']];
  if (!form['Fornecedor (opcional)'] && !l['Fornecedor']) motivos.push('Fornecedor não identificado');
  if (pct !== null && Math.abs(pct) > LIMITE_VARIACAO) motivos.push(`Variação de ${String(pct).replace('.',',')}% sobre a tabela anterior`);
  const motivo = motivos.filter(Boolean).join(' | ');
  // Aprovação só se mantém se a mesma linha voltar com o mesmo preço. Qualquer mudança volta para revisão.
  const igual = atual.find(r => r.chave === item + '|' + inicio && r.aprovacao === 'APROVADO' && (r.preco ?? null) === preco);
  return { json: {
    chave: item + '|' + inicio, item_id: item, fornecedor, categoria: categoria(l['Produto']),
    codigo: l['Código'] ?? '', produto: l['Produto'], configuracao: l['Configuração'], medidas: l['Medidas (cm)'],
    variacao: l['Variação'], tipo_variacao: tipoVariacao(l['Variação']),
    preco, preco_anterior: precoAnt, variacao_pct: pct, status: l['Status'],
    prioridade: motivo ? 'CONFERIR' : 'SEM ALERTA', aprovacao: igual ? 'APROVADO' : 'PENDENTE', motivo,
    aprovado_por: igual?.aprovado_por || '', aprovado_em: igual?.aprovado_em || '',
    vigencia_inicio: inicio, vigencia_fim: l['Vigência fim'], tabela: l['Tabela'],
    arquivo, enviado_por: String(form['Enviado por'] || ''), atualizado_em: agora
  }};
});
