// Gera a planilha já organizada (abas Preços e Resumo), sem ajuste manual.
const rows = $input.all().map(i => i.json);
const esc = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
const col = n => n < 26 ? String.fromCharCode(65+n) : col(Math.floor(n/26)-1) + col(n%26);
const cell = (v, r, c, s) => { const ref = col(c) + r;
  return typeof v === 'number' ? `<c r="${ref}" s="${s}"><v>${v}</v></c>` : `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`; };
const sheet = (linhas, larguras, extra = '', views = '') => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0">${views}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/><cols>${larguras.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${linhas.join('')}</sheetData>${extra}<pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/></worksheet>`;

const cols = [['Revisar',10],['Código',11],['Produto',28],['Configuração',23],['Variação',18],['Preço (R$)',15],['Status',18],['Motivo da revisão',66],['Medidas (cm)',17],['Vigência início',16],['Vigência fim',14],['Preço impresso (R$)',20],['Página',9],['Observação',62]];
const quebra = new Set(['Motivo da revisão','Observação']);
const dinheiro = new Set(['Preço (R$)','Preço impresso (R$)']);
const centro = new Set(['Revisar','Página','Status','Vigência início','Vigência fim']);
const precos = [`<row r="1" ht="24" customHeight="1">${cols.map((c,i)=>cell(c[0],1,i,1)).join('')}</row>`];
rows.forEach((row, n) => {
  const alerta = row['Revisar'] === 'SIM';
  precos.push(`<row r="${n+2}">${cols.map(([nome],i) => cell(row[nome] ?? '', n+2, i, quebra.has(nome) ? (alerta ? 13 : 12) : (alerta ? 5 : 2) + (dinheiro.has(nome) ? 1 : centro.has(nome) ? 2 : 0))).join('')}</row>`);
});
const fim = col(cols.length-1) + (rows.length+1);

const p = rows[0] || {};
const resumo = [];
const linha = (a, b, sa = 8, sb = 2) => { const r = resumo.length+1; resumo.push(`<row r="${r}">${cell(a,r,0,sa)}${cell(b,r,1,sb)}</row>`); };
const vazio = () => resumo.push(`<row r="${resumo.length+1}"/>`);
linha('Fornecedor', p['Fornecedor'] ?? '');
linha('Tabela', p['Tabela'] ?? '');
linha('Linhas extraídas', rows.length);
linha('Linhas para revisar', rows.filter(r => r['Revisar'] === 'SIM').length);
vazio();
linha('Legenda de cores', '', 9, 0);
linha('Vermelho claro', 'Precisa de conferência humana. O motivo está na coluna Motivo da revisão.', 11, 2);
linha('Branco', 'Sem alerta automático. Segue para aprovação.', 2, 2);
vazio();
linha('Condições comerciais', '', 9, 0);
String(p['Condições comerciais'] ?? '').split(' | ').filter(Boolean).forEach(t => { const k = t.indexOf(': '); linha(k > 0 ? t.slice(0,k) : 'Condição', k > 0 ? t.slice(k+2) : t, 8, 10); });

const borda = '<border><left/><right/><top/><bottom style="thin"><color rgb="FFDADADA"/></bottom><diagonal/></border>';
const xf = (num, font, fill, border, align = '') => `<xf numFmtId="${num}" fontId="${font}" fillId="${fill}" borderId="${border}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" ${align}/></xf>`;
const estilos = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;R$&quot; #,##0.00"/></numFmts><fonts count="4"><font><sz val="11"/><color rgb="FF141414"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF141414"/><name val="Calibri"/></font><font><u/><sz val="11"/><color rgb="FF1F3A5F"/><name val="Calibri"/></font></fonts><fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF000000"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFBE4E4"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F3A5F"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>${borda}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="15">${[
  xf(0,0,0,0), xf(0,1,2,0), xf(0,0,0,1), xf(164,0,0,1), xf(0,0,0,1,'horizontal="center"'),
  xf(0,0,3,1), xf(164,2,3,1), xf(0,0,3,1,'horizontal="center"'), xf(0,2,0,1), xf(0,1,4,0), xf(0,0,0,1,'wrapText="1"'), xf(0,0,3,1), xf(0,0,0,1,'wrapText="1"'), xf(0,0,3,1,'wrapText="1"'), xf(0,3,0,1)].join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

const x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const arquivos = {
  '[Content_Types].xml': `${x}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
  '_rels/.rels': `${x}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
  'xl/workbook.xml': `${x}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets><sheet name="Preços" sheetId="1" r:id="rId1"/><sheet name="Resumo" sheetId="2" r:id="rId2"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'Preços'!$A$1:$${col(cols.length-1)}$${rows.length+1}</definedName><definedName name="_xlnm.Print_Titles" localSheetId="0">'Preços'!$1:$1</definedName></definedNames></workbook>`,
  'xl/_rels/workbook.xml.rels': `${x}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${R}/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="${R}/styles" Target="styles.xml"/></Relationships>`,
  'xl/styles.xml': estilos,
  'xl/worksheets/sheet1.xml': sheet(precos, cols.map(c=>c[1]), `<autoFilter ref="A1:${fim}"/>`, '<pane xSplit="3" ySplit="1" topLeftCell="D2" activePane="bottomRight" state="frozen"/>'),
  'xl/worksheets/sheet2.xml': sheet(resumo, [26, 100])
};

// ZIP sem compressão
const tabela = Array.from({length:256}, (_,n) => { let c=n; for (let k=0;k<8;k++) c = c&1 ? 0xEDB88320^(c>>>1) : c>>>1; return c>>>0; });
const crc = b => { let c = 0xFFFFFFFF; for (const v of b) c = tabela[(c^v)&255]^(c>>>8); return (c^0xFFFFFFFF)>>>0; };
const locais = [], central = []; let pos = 0;
for (const [nome, texto] of Object.entries(arquivos)) {
  const n = Buffer.from(nome,'utf8'), d = Buffer.from(texto,'utf8'), c = crc(d);
  const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50,0); l.writeUInt16LE(20,4); l.writeUInt16LE(0x0800,6); l.writeUInt16LE(33,12); l.writeUInt32LE(c,14); l.writeUInt32LE(d.length,18); l.writeUInt32LE(d.length,22); l.writeUInt16LE(n.length,26);
  const e = Buffer.alloc(46); e.writeUInt32LE(0x02014b50,0); e.writeUInt16LE(20,4); e.writeUInt16LE(20,6); e.writeUInt16LE(0x0800,8); e.writeUInt16LE(33,14); e.writeUInt32LE(c,16); e.writeUInt32LE(d.length,20); e.writeUInt32LE(d.length,24); e.writeUInt16LE(n.length,28); e.writeUInt32LE(pos,42);
  locais.push(l,n,d); central.push(e,n); pos += 30+n.length+d.length;
}
const dir = Buffer.concat(central), f = Buffer.alloc(22);
f.writeUInt32LE(0x06054b50,0); f.writeUInt16LE(Object.keys(arquivos).length,8); f.writeUInt16LE(Object.keys(arquivos).length,10); f.writeUInt32LE(dir.length,12); f.writeUInt32LE(pos,16);
const zip = Buffer.concat([...locais, dir, f]);
return [{ json: { linhas: rows.length }, binary: { data: { data: zip.toString('base64'), fileName: 'precos_extraidos.xlsx', fileExtension: 'xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' } } }];
