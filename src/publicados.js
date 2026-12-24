// Catálogo publicado: apenas linhas aprovadas, dizendo se o preço já vale.
const ordem = d => String(d || '').split('/').reverse().join('');
const hoje = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }).replaceAll('-', '');
const linhas = $input.all().map(i => i.json).filter(r => r.aprovacao === 'APROVADO' && (!r.vigencia_fim || ordem(r.vigencia_fim) >= hoje))
  .map(({ id, createdAt, updatedAt, chave, item_id, ...r }) => ({ json: { publicacao: ordem(r.vigencia_inicio) <= hoje ? 'PUBLICADO' : 'APROVADO, VALE A PARTIR DE ' + r.vigencia_inicio, ...r } }));
return linhas.length ? linhas : [{ json: { publicacao: 'NENHUM ITEM PUBLICADO' } }];
