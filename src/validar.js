const resp = $input.first().json;
const cand = resp.candidates?.[0];
if (!cand) throw new Error('A IA não retornou resultado: ' + JSON.stringify(resp).slice(0,300));
if (cand.finishReason && cand.finishReason !== 'STOP') throw new Error('Extração incompleta: ' + cand.finishReason);
const data = JSON.parse(cand.content.parts.map(p => p.text || '').join(''));
const texto = $('Ler texto do PDF').first().json.text || '';
const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const rows = data.itens.map(i => ({...i, preco_impresso:i.preco, status:i.situacao, motivos:[]}));
const flag = (r, m) => { r.motivos.push(m); };
for (const r of rows) {
  r.vigencia_inicio = r.vigencia_inicio || data.vigencia_tabela || '';
  r.medidas = String(r.medidas ?? '').replace(/\s*cm$/i, '');
}

// 1. Errata aplicada por regra, não pela IA
for (const c of data.correcoes) {
  const same = rows.filter(r => norm(r.codigo) === norm(c.codigo) && (!c.variacao || norm(r.variacao) === norm(c.variacao)));
  if (c.novo_preco != null) {
    if (same.some(r => r.preco === c.novo_preco)) continue;
    if (same.length === 1) { const r = same[0]; r.preco = c.novo_preco; r.status = 'CORRIGIDO'; flag(r, 'Errata: ' + c.texto); }
    else same.forEach(r => flag(r, 'Errata não aplicada, conferir: ' + c.texto));
  } else same.forEach(r => flag(r, 'Nota do fornecedor: ' + c.texto));
  if (!same.length) rows.push({codigo:c.codigo, variacao:c.variacao, preco:null, preco_impresso:null, status:'CONFERIR', motivos:['Correção sem linha correspondente: ' + c.texto]});
}
// 2. Preço precisa existir no texto do PDF
const existe = v => {
  const [i, d] = v.toFixed(2).split('.');
  const mil = i.replace(/\B(?=(\d{3})+(?!\d))/g, '\\.?');
  const cent = d === '00' ? '(,00)?' : ',' + d;
  return new RegExp('(?<![\\d.,])' + mil + cent + '(?![\\d]|[.,]\\d)').test(texto);
};
for (const r of rows) {
  if (r.status === 'OK' || r.status === 'CORRIGIDO') {
    if (!(r.preco > 0)) { r.status = 'CONFERIR'; flag(r, 'Sem preço válido'); }
    else if (texto.trim() && r.codigo && !texto.includes(r.codigo)) { r.status = 'CONFERIR'; flag(r, 'Página em imagem (escaneada): sem texto para conferência automática'); }
    else if (!existe(r.preco)) { r.status = 'CONFERIR'; flag(r, texto.trim() ? 'Preço não encontrado no texto do PDF' : 'PDF sem texto: conferir manualmente'); }
  }
}
// 3. Preço deve subir com a grade do tecido (couro por último)
const nivel = v => { const m = norm(v).match(/^grade (\d+)$/); return m ? +m[1] : norm(v) === 'couro' ? 99 : null; };
const grupos = {};
for (const r of rows) if (nivel(r.variacao) !== null && r.preco > 0) (grupos[r.codigo + '|' + (r.vigencia_inicio || '')] ||= []).push(r);
for (const g of Object.values(grupos)) {
  g.sort((a,b) => nivel(a.variacao) - nivel(b.variacao));
  const med = [...g].map(r => r.preco).sort((a,b) => a-b)[Math.floor(g.length/2)];
  for (let i = 1; i < g.length; i++) if (g[i].preco <= g[i-1].preco) {
    const s = Math.abs(g[i].preco - med) > Math.abs(g[i-1].preco - med) ? g[i] : g[i-1];
    s.status = 'CONFERIR'; flag(s, 'Fora da ordem das grades (' + g[i-1].variacao + ' x ' + g[i].variacao + ')');
  }
}
// 4. Duplicidade
const vistos = {};
for (const r of rows) {
  const k = [r.codigo, r.produto, r.configuracao, r.medidas, r.variacao, r.vigencia_inicio].map(norm).join('|');
  if (vistos[k]) { r.status = 'CONFERIR'; flag(r, 'Linha duplicada'); }
  vistos[k] = true;
}
const rotulo = { SOB_CONSULTA:'SOB CONSULTA', NAO_DISPONIVEL:'NÃO DISPONÍVEL' };
const out = rows.map(r => {
  const revisar = r.status === 'CONFERIR' || r.status === 'CORRIGIDO';
  const prazo = r.status === 'OK' && (r.vigencia_fim || (data.vigencia_tabela && r.vigencia_inicio !== data.vigencia_tabela));
  return {json:{
  'Revisar': revisar ? 'SIM' : 'NÃO',
  'Código': r.codigo, 'Produto': r.produto ?? '', 'Configuração': r.configuracao ?? '', 'Variação': r.variacao ?? '',
  'Preço (R$)': r.preco ?? '', 'Status': prazo ? 'OK COM PRAZO' : (rotulo[r.status] ?? r.status),
  'Motivo da revisão': revisar ? r.motivos.join(' | ') : '',
  'Medidas (cm)': r.medidas, 'Vigência início': r.vigencia_inicio, 'Vigência fim': r.vigencia_fim ?? '',
  'Preço impresso (R$)': r.preco_impresso ?? '', 'Página': r.pagina ?? '',
  'Observação': [r.observacao, ...(revisar ? [] : r.motivos)].filter(Boolean).join(' | '),
  'Fornecedor': data.fornecedor ?? '', 'Tabela': data.tabela ?? '',
  'Condições comerciais': data.condicoes.map(c => c.condicao + ': ' + c.regra).join(' | ')
}};
});
out.sort((a,b) => (a.json.Revisar === 'SIM' ? 0 : 1) - (b.json.Revisar === 'SIM' ? 0 : 1));
return out;
