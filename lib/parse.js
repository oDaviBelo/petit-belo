// Funções puras de leitura e normalização (testadas em test/parse.test.js).

export const norm = (s = '') =>
  String(s)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 -]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const slugify = (s = '') => norm(s).replace(/ /g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '') || 'item';

export const decodeHtml = (s = '') =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));

// Nome de coluna (planilha) ou campo (doc Dados) -> campo do produto.
const FIELDS = {
  codigo: 'code', cod: 'code', sku: 'code', referencia: 'code', ref: 'code',
  titulo: 'title', nome: 'title', produto: 'title',
  categoria: 'category',
  preco: 'price', valor: 'price',
  'preco promocional': 'salePrice', promocao: 'salePrice', 'preco antigo': 'oldPrice', de: 'oldPrice',
  descricao: 'description', detalhes: 'description',
  tamanhos: 'sizes', tamanho: 'sizes', idade: 'sizes', idades: 'sizes',
  cores: 'colors', cor: 'colors',
  tecido: 'fabric', material: 'fabric', composicao: 'fabric',
  destaque: 'featured', novidade: 'featured',
  esgotado: 'soldOut', status: 'status',
};
export const fieldFor = (label) => FIELDS[norm(label)] || null;

// Doc "Dados" (formato antigo): "Titulo - Camisa Bebe" / "Preço: 29,90" / "Descrição - ..."
export function parseDados(text) {
  const out = {};
  let lastKey = null;
  for (const raw of String(text).replace(/^﻿/, '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(/^([^:\-–—]{2,30}?)\s*[:\-–—]\s*(.*)$/);
    const key = m ? fieldFor(m[1]) : null;
    if (key) {
      lastKey = key;
      out[key] = m[2].trim();
    } else if (lastKey === 'description') {
      out.description += '\n' + line;
    }
  }
  return out;
}

// CSV (RFC 4180): aspas, vírgulas e quebras de linha dentro de células.
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const s = String(text).replace(/^﻿/, '');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"' && s[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && s[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

// Linhas da planilha -> { rows: [{ line, ...campos }], unknownColumns }
export function sheetRows(csvText) {
  const [header = [], ...body] = parseCsv(csvText);
  const keys = header.map(fieldFor);
  const unknownColumns = header.filter((h, i) => h.trim() && !keys[i]);
  const rows = [];
  body.forEach((cells, idx) => {
    const r = { line: idx + 2 };
    keys.forEach((k, i) => {
      if (k && cells[i] != null && cells[i].trim() !== '') r[k] = cells[i].trim();
    });
    // Linha vazia (só caixas de seleção desmarcadas) é ignorada.
    const meaningful = Object.keys(r).some((k) => k !== 'line' && !(['featured', 'soldOut'].includes(k) && !yes(r[k])));
    if (meaningful) rows.push(r);
  });
  return { rows, unknownColumns, hasCodeColumn: keys.includes('code') };
}

// "R$ 1.299,90" -> 1299.9 · "29.90" -> 29.9 · "" -> null · "abc" -> NaN (inválido)
export function parsePrice(v) {
  if (v == null || String(v).trim() === '') return null;
  let s = String(v).replace(/[^\d.,]/g, '');
  if (!s) return NaN;
  if (s.includes(',') && s.includes('.')) {
    s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (s.includes(',')) s = s.replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
}

export const splitList = (v) => (v ? String(v).split(/[,;/|]| e /).map((x) => x.trim()).filter(Boolean) : []);

export const yes = (v) => !!v && /^(sim|s|yes|true|verdadeiro|x|1)\b/.test(norm(v));

// Código no início do nome da pasta: "CAM-001 Camisa listrada" -> "CAM-001".
// Recebe a lista de códigos da planilha; o mais longo que casar vence.
export function codeInFolder(folderName, codes) {
  const name = String(folderName).trim().toUpperCase();
  let best = null;
  for (const c of codes) {
    const code = c.toUpperCase();
    if (name.startsWith(code) && !/[A-Z0-9]/.test(name.charAt(code.length) || ' ')) {
      if (!best || code.length > best.length) best = c;
    }
  }
  return best;
}

// Nome da pasta sem o código: "CAM-001 - Camisa listrada" -> "Camisa listrada".
export const stripCode = (folderName, code) =>
  code ? String(folderName).trim().slice(code.length).replace(/^[\s\-–—_.:]+/, '').trim() : String(folderName).trim();

// Ícone da categoria (só visual: o nome exibido é sempre o da pasta no Drive).
const ICON_KEYS = [
  ['lacos', ['laco', 'lacinho', 'presilha', 'xuxinha', 'piranha', 'cabelo', 'bico de pato']],
  ['tiaras', ['tiara', 'faixa', 'arco']],
  ['meias', ['meia', 'meinha']],
  ['vestidos', ['vestido', 'vestidinho']],
  ['pijamas', ['pijama', 'camisola', 'dormir']],
  ['praia', ['biquini', 'maio', 'sunga', 'praia']],
  ['bebe', ['body', 'bodie', 'macacao', 'macaquinho', 'bebe', 'enxoval', 'recem', 'mijao', 'maternidade']],
  ['conjuntos', ['conjunto', 'kit', 'look']],
  ['blusas', ['camisa', 'camiseta', 'blusa', 'bata', 'regata', 'cropped', 'tshirt', 't-shirt', 'top', 'polo']],
  ['shorts-saias', ['short', 'saia', 'calca', 'legging', 'bermuda', 'jardineira', 'jeans']],
  ['acessorios', ['acessorio', 'meia', 'bolsa', 'sapato', 'sandalia', 'chapeu', 'bone', 'colar', 'pulseira', 'oculos']],
];
export function iconFor(name) {
  const t = ` ${norm(name)} `;
  for (const [icon, keys] of ICON_KEYS) if (keys.some((k) => t.includes(` ${k}`))) return icon;
  return 'outros';
}
