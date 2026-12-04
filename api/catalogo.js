// Lê o catálogo direto da pasta pública do Google Drive.
//
// Estrutura esperada no Drive (pasta raiz compartilhada como "qualquer pessoa com o link"):
//   roupas/                    <- DRIVE_ROOT_ID
//     CAMISAS/                 <- pasta de categoria (opcional)
//       CAMISA 1/              <- pasta do produto
//         Dados                <- Google Doc: "Titulo - ...", "Preço - ...", "Descrição - ..."
//         FOTOS/               <- imagens do produto (ou direto na pasta do produto)
//
// As fotos NÃO são copiadas: o front carrega cada imagem direto do Drive pelo ID.

const ROOT_ID = process.env.DRIVE_ROOT_ID || '1GAq0iDEMRFDYaCMvH_r-7uuYrScD1reK';
const MAX_DEPTH = 5;
const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36';

// Categorias padrão de uma loja infantil de roupas e laços.
// `keys` são palavras (sem acento, minúsculas) que levam um produto/pasta para a categoria.
export const CATEGORIES = [
  { slug: 'lacos', name: 'Laços & Tiaras', keys: ['laco', 'lacinho', 'tiara', 'faixa', 'presilha', 'xuxinha', 'piranha', 'arco', 'cabelo', 'bico de pato'] },
  { slug: 'vestidos', name: 'Vestidos', keys: ['vestido', 'vestidinho'] },
  { slug: 'conjuntos', name: 'Conjuntos', keys: ['conjunto', 'kit', 'look'] },
  { slug: 'blusas', name: 'Blusas & Camisetas', keys: ['camisa', 'camiseta', 'blusa', 'bata', 'regata', 'cropped', 'tshirt', 't-shirt', 'top', 'polo'] },
  { slug: 'shorts-saias', name: 'Shorts, Saias & Calças', keys: ['short', 'saia', 'calca', 'legging', 'bermuda', 'jardineira', 'jeans'] },
  { slug: 'bebe', name: 'Bebê', keys: ['body', 'bodie', 'macacao', 'macaquinho', 'bebe', 'enxoval', 'recem', 'mijao', 'saida maternidade'] },
  { slug: 'pijamas', name: 'Pijamas', keys: ['pijama', 'camisola', 'dormir'] },
  { slug: 'praia', name: 'Moda Praia', keys: ['biquini', 'maio', 'sunga', 'praia', 'saida de praia'] },
  { slug: 'acessorios', name: 'Acessórios', keys: ['acessorio', 'meia', 'bolsa', 'sapato', 'sandalia', 'chapeu', 'bone', 'colar', 'pulseira', 'oculos'] },
];

const norm = (s = '') =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 -]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const decodeHtml = (s = '') =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));

function matchCategory(text) {
  const t = ` ${norm(text)} `;
  if (!t.trim()) return null;
  for (const c of CATEGORIES) {
    if (norm(c.name) === t.trim() || c.slug === t.trim()) return c;
  }
  for (const c of CATEGORIES) {
    if (c.keys.some((k) => t.includes(` ${k}`))) return c;
  }
  return null;
}

async function fetchText(url, tries = 2) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'pt-BR,pt;q=0.9' }, redirect: 'follow' });
      if (!r.ok) throw new Error(`HTTP ${r.status} em ${url}`);
      return await r.text();
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}

const IMG_EXT = /\.(jpe?g|png|webp|gif|heic|heif|avif|bmp)$/i;
const NON_IMG_EXT = /\.(txt|pdf|docx?|xlsx?|csv|mp4|mov|zip|rar)$/i;

async function listFolder(id) {
  const html = await fetchText(`https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(id)}`);
  const chunks = html.split('class="flip-entry"').slice(1);
  return chunks
    .map((chunk) => {
      const fid = (chunk.match(/id="entry-([^"]+)"/) || [])[1];
      const href = decodeHtml((chunk.match(/<a href="([^"]+)"/) || [])[1] || '');
      const title = decodeHtml((chunk.match(/class="flip-entry-title">([^<]*)</) || [])[1] || '').trim();
      if (!fid) return null;
      let type = 'file';
      if (href.includes('/drive/folders/')) type = 'folder';
      else if (href.includes('docs.google.com/document')) type = 'doc';
      else if (href.includes('docs.google.com/')) type = 'other';
      else if (NON_IMG_EXT.test(title)) type = /\.txt$/i.test(title) ? 'txt' : 'other';
      else type = 'image';
      return { id: fid, title, type };
    })
    .filter(Boolean);
}

// "Titulo - Camisa Bebe" / "Preço: 29,90" / "Descrição - ..."
function parseDados(text) {
  const out = {};
  const lines = text.replace(/^﻿/, '').split(/\r?\n/);
  let lastKey = null;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(/^([^:\-–—]{2,30}?)\s*[:\-–—]\s*(.*)$/);
    const key = m ? norm(m[1]) : null;
    const map = {
      titulo: 'title', nome: 'title', produto: 'title',
      preco: 'price', valor: 'price',
      'preco promocional': 'salePrice', promocao: 'salePrice', 'preco antigo': 'oldPrice', de: 'oldPrice',
      descricao: 'description', detalhes: 'description',
      categoria: 'category',
      tamanhos: 'sizes', tamanho: 'sizes', idade: 'sizes', idades: 'sizes',
      cores: 'colors', cor: 'colors',
      tecido: 'fabric', material: 'fabric', composicao: 'fabric',
      destaque: 'featured', novidade: 'featured',
      esgotado: 'soldOut', status: 'status',
    };
    if (key && map[key]) {
      lastKey = map[key];
      out[lastKey] = m[2].trim();
    } else if (lastKey === 'description') {
      out.description += '\n' + line;
    }
  }
  return out;
}

function parsePrice(v) {
  if (!v) return null;
  let s = String(v).replace(/[^\d.,]/g, '');
  if (!s) return null;
  if (s.includes(',') && s.includes('.')) s = s.replace(/\./g, '').replace(',', '.');
  else if (s.includes(',')) s = s.replace(',', '.');
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}

const splitList = (v) =>
  v ? v.split(/[,;/|]| e /).map((x) => x.trim()).filter(Boolean) : [];

const yes = (v) => !!v && /^(sim|s|yes|true|x|1)/i.test(norm(v));

async function readDados(entry) {
  if (entry.type === 'doc') {
    return fetchText(`https://docs.google.com/document/d/${entry.id}/export?format=txt`);
  }
  return fetchText(`https://drive.google.com/uc?export=download&id=${entry.id}`);
}

// Percorre a árvore. Uma pasta que contém um arquivo "Dados" é um produto.
async function walk(folderId, path, depth, products) {
  if (depth > MAX_DEPTH) return;
  const entries = await listFolder(folderId);
  const dados = entries.find((e) => (e.type === 'doc' || e.type === 'txt') && norm(e.title).startsWith('dados'));
  const folders = entries.filter((e) => e.type === 'folder');

  if (dados && depth > 0) {
    const imgs = entries.filter((e) => e.type === 'image');
    // Fotos em subpastas (ex.: FOTOS)
    const sub = await Promise.all(folders.map((f) => listFolder(f.id).catch(() => [])));
    sub.forEach((list) => imgs.push(...list.filter((e) => e.type === 'image')));
    imgs.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR', { numeric: true }));

    let info = {};
    try {
      info = parseDados(await readDados(dados));
    } catch {
      info = {};
    }
    const folderName = path[path.length - 1] || '';
    const categoryFolder = path.length > 1 ? path[0] : '';
    const cat =
      matchCategory(info.category) ||
      matchCategory(categoryFolder) ||
      matchCategory(info.title || folderName) ||
      (info.category || categoryFolder ? { slug: norm(info.category || categoryFolder).replace(/ /g, '-'), name: info.category || categoryFolder, keys: [] } : null);

    const price = parsePrice(info.price);
    const salePrice = parsePrice(info.salePrice);
    products.push({
      id: folderId,
      title: info.title || folderName,
      price: salePrice && price && salePrice < price ? salePrice : price,
      oldPrice: salePrice && price && salePrice < price ? price : parsePrice(info.oldPrice),
      description: info.description || '',
      sizes: splitList(info.sizes),
      colors: splitList(info.colors),
      fabric: info.fabric || '',
      featured: yes(info.featured),
      soldOut: yes(info.soldOut) || /esgotad/i.test(info.status || ''),
      category: cat ? cat.slug : 'outros',
      categoryName: cat ? cat.name : 'Outros',
      images: imgs.map((i) => i.id),
      folder: folderName,
    });
    return;
  }

  await Promise.all(
    folders.map((f) => walk(f.id, [...path, f.title], depth + 1, products).catch(() => null))
  );
}

export default async function handler(req, res) {
  try {
    const products = [];
    await walk(ROOT_ID, [], 0, products);
    products.sort((a, b) => Number(b.featured) - Number(a.featured) || a.title.localeCompare(b.title, 'pt-BR', { numeric: true }));

    const extra = [];
    for (const p of products) {
      if (!CATEGORIES.some((c) => c.slug === p.category) && !extra.some((c) => c.slug === p.category)) {
        extra.push({ slug: p.category, name: p.categoryName });
      }
    }
    const categories = [...CATEGORIES.map(({ slug, name }) => ({ slug, name })), ...extra].map((c) => ({
      ...c,
      count: products.filter((p) => p.category === c.slug).length,
    }));

    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400');
    res.status(200).json({ updatedAt: new Date().toISOString(), categories, products });
  } catch (err) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({ error: 'Não foi possível ler o catálogo no Google Drive.', detail: String(err && err.message) });
  }
}
