// Monta o catálogo a partir da pasta raiz do Drive e da planilha "Catálogo".
//
// Estrutura esperada (pasta raiz compartilhada como "qualquer pessoa com o link"):
//   roupas/                         <- DRIVE_ROOT_ID
//     Catálogo                      <- planilha: uma linha por produto (Código, Título, Preço...)
//     Blusas & Camisetas/           <- categoria: o site usa o nome da pasta como está
//       CAM-001 Camisa Bebê/        <- produto: a pasta começa com o código da planilha
//         01.jpg, 02.jpg...         <- fotos (a 1ª em ordem é a capa)
//     _ARQUIVO/                     <- pastas que começam com "_" são ignoradas
//
// Formato antigo ainda aceito: pasta de produto com um doc "Dados" e as fotos numa subpasta.

import * as drive from './drive.js';
import { limiter } from './drive.js';
import { norm, slugify, sheetRows, parseDados, parsePrice, splitList, yes, codeInFolder, stripCode, iconFor } from './parse.js';

export const DEFAULT_ROOT_ID = '1GAq0iDEMRFDYaCMvH_r-7uuYrScD1reK';
const MAX_DEPTH = 5;
const OUTROS = 'Outros';

const isHidden = (e) => e.title.startsWith('_');
const byName = (a, b) => a.localeCompare(b, 'pt-BR', { numeric: true, sensitivity: 'base' });

// `io` permite trocar o acesso ao Drive nos testes.
export async function buildCatalog({ rootId = DEFAULT_ROOT_ID, sheetId, io = drive } = {}) {
  const { listFolder, readSheetCsv, readTextFile } = io;
  const problems = [];
  const problem = (level, where, msg) => problems.push({ level, where, msg });
  const limit = limiter(8);
  const list = (id) => limit(() => listFolder(id));

  // 1. Pasta raiz e planilha
  const rootEntries = await list(rootId); // se falhar, o catálogo inteiro falha (502)
  const sheetEntry = sheetId
    ? { id: sheetId, title: 'Catálogo' }
    : rootEntries.find((e) => e.type === 'sheet' && norm(e.title).startsWith('catalogo')) ||
      rootEntries.find((e) => e.type === 'sheet');

  const rowsByCode = new Map(); // CÓDIGO -> linha
  let sheetUrl = null;
  if (!sheetEntry) {
    problem('aviso', 'Planilha', 'Não achei a planilha "Catálogo" na pasta raiz. Só os produtos com doc "Dados" aparecem no site.');
  } else {
    sheetUrl = `https://docs.google.com/spreadsheets/d/${sheetEntry.id}/edit`;
    try {
      const { rows, unknownColumns, hasCodeColumn } = sheetRows(await readSheetCsv(sheetEntry.id));
      if (!hasCodeColumn) problem('erro', 'Planilha', 'A planilha não tem a coluna "Código".');
      if (unknownColumns.length) problem('aviso', 'Planilha', `Colunas que o site não usa: ${unknownColumns.join(', ')}.`);
      for (const r of rows) {
        const where = `Planilha, linha ${r.line}`;
        if (!r.code) { problem('erro', where, `Linha sem código${r.title ? ` ("${r.title}")` : ''}. Ela não aparece no site.`); continue; }
        const key = r.code.toUpperCase();
        if (rowsByCode.has(key)) { problem('erro', where, `O código ${r.code} já está na linha ${rowsByCode.get(key).line}. Só a primeira vale.`); continue; }
        rowsByCode.set(key, r);
      }
    } catch (e) {
      problem('erro', 'Planilha', `Não consegui ler a planilha (${e.message}). Ela está compartilhada como "qualquer pessoa com o link"?`);
    }
  }
  const codes = [...rowsByCode.values()].map((r) => r.code);

  // 2. Percorre as pastas
  const found = []; // { code?, info?, folder, path, images, legacy }
  const categoryNames = new Set();

  const imagesOf = async (entries, where) => {
    const imgs = entries.filter((e) => e.type === 'image');
    const subs = entries.filter((e) => e.type === 'folder' && !isHidden(e));
    const lists = await Promise.all(
      subs.map((f) => list(f.id).catch((e) => { problem('erro', `${where} / ${f.title}`, `Não consegui abrir a pasta (${e.message}).`); return []; }))
    );
    lists.forEach((l) => imgs.push(...l.filter((e) => e.type === 'image')));
    return imgs.sort((a, b) => byName(a.title, b.title)).map((i) => i.id);
  };

  async function visit(folder, parents, depth) {
    const path = [...parents, folder.title];
    const where = `Pasta ${path.join(' / ')}`;
    let entries;
    try {
      entries = await list(folder.id);
    } catch (e) {
      problem('erro', where, `Não consegui abrir a pasta (${e.message}). Os produtos dela não aparecem no site.`);
      return;
    }

    const code = codeInFolder(folder.title, codes);
    const dados = entries.find((e) => (e.type === 'doc' || e.type === 'txt') && norm(e.title).startsWith('dados'));

    if (code) {
      if (dados) problem('aviso', where, 'Tem um doc "Dados", mas os dados vêm da planilha. O doc pode ser apagado.');
      found.push({ code, folder, parents, where, images: await imagesOf(entries, where) });
      return;
    }
    if (dados) {
      let info = {};
      try {
        info = parseDados(await readTextFile(dados));
      } catch (e) {
        problem('erro', where, `Não consegui ler o doc "Dados" (${e.message}).`);
      }
      problem('aviso', where, 'Produto no formato antigo (doc "Dados"). Passe para a planilha com um código e renomeie a pasta começando pelo código.');
      found.push({ info, folder, parents, where, images: await imagesOf(entries, where), legacy: true });
      return;
    }

    const subfolders = entries.filter((e) => e.type === 'folder' && !isHidden(e));
    const looseImages = entries.filter((e) => e.type === 'image').length;
    if (looseImages && !subfolders.length) {
      problem('erro', where, codes.length
        ? 'Tem fotos, mas o nome da pasta não começa com nenhum código da planilha. Não aparece no site.'
        : 'Tem fotos, mas não tem código na planilha nem doc "Dados". Não aparece no site.');
      return;
    }
    if (looseImages) problem('aviso', where, `${looseImages} foto(s) soltas numa pasta de categoria foram ignoradas.`);
    if (depth === 1) categoryNames.add(folder.title);
    if (depth >= MAX_DEPTH) return;
    await Promise.all(subfolders.map((f) => visit(f, path, depth + 1)));
  }

  await Promise.all(rootEntries.filter((e) => e.type === 'folder' && !isHidden(e)).map((f) => visit(f, [], 1)));
  if (rootEntries.some((e) => e.type === 'image')) problem('aviso', 'Pasta raiz', 'Tem fotos soltas na pasta raiz. Elas foram ignoradas.');

  // 3. Junta planilha + pastas
  const products = [];
  const usedCodes = new Map();
  for (const f of found) {
    let info;
    let line = Infinity;
    if (f.code) {
      const key = f.code.toUpperCase();
      if (usedCodes.has(key)) {
        problem('erro', f.where, `Outra pasta já usa o código ${f.code} (${usedCodes.get(key)}). Só uma aparece no site.`);
        continue;
      }
      usedCodes.set(key, f.where);
      info = rowsByCode.get(key);
      line = info.line;
    } else {
      info = f.info;
    }

    const categoryName = f.parents[0] || OUTROS;
    if (!f.parents.length) problem('aviso', f.where, `O produto está fora de uma pasta de categoria e aparece em "${OUTROS}".`);

    const price = checkPrice(info.price, 'Preço', f.where, problem);
    const sale = checkPrice(info.salePrice, 'Preço promocional', f.where, problem);
    const old = checkPrice(info.oldPrice, 'Preço antigo', f.where, problem);
    const onSale = sale != null && price != null && sale < price;
    if (sale != null && !onSale) problem('aviso', f.where, 'O preço promocional não é menor que o preço, então foi ignorado.');
    if (price == null) problem('aviso', f.where, 'Sem preço. Aparece como "Consulte".');
    if (!f.images.length) problem('aviso', f.where, 'Sem fotos.');

    products.push({
      id: f.code ? slugify(f.code) : f.folder.id,
      code: f.code || '',
      title: info.title || stripCode(f.folder.title, f.code),
      price: onSale ? sale : price,
      oldPrice: onSale ? price : old,
      description: info.description || '',
      sizes: splitList(info.sizes),
      colors: splitList(info.colors),
      fabric: info.fabric || '',
      featured: yes(info.featured),
      soldOut: yes(info.soldOut) || /esgotad/i.test(info.status || ''),
      category: slugify(categoryName),
      categoryName,
      categoryIcon: iconFor(categoryName),
      images: f.images,
      folder: f.folder.title,
      _line: line,
    });
  }

  for (const r of rowsByCode.values()) {
    if (!usedCodes.has(r.code.toUpperCase())) {
      problem('erro', `Planilha, linha ${r.line}`, `Nenhuma pasta começa com o código ${r.code}${r.title ? ` ("${r.title}")` : ''}. Não aparece no site.`);
    }
  }

  // Ordem: destaques, depois a ordem das linhas da planilha, depois o nome.
  products.sort((a, b) => Number(b.featured) - Number(a.featured) || a._line - b._line || byName(a.title, b.title));
  products.forEach((p) => delete p._line);

  if (products.some((p) => p.categoryName === OUTROS)) categoryNames.add(OUTROS);
  const categories = [...categoryNames].sort(byName).map((name) => ({
    slug: slugify(name),
    name,
    icon: iconFor(name),
    count: products.filter((p) => p.categoryName === name).length,
  }));

  const order = { erro: 0, aviso: 1 };
  problems.sort((a, b) => order[a.level] - order[b.level] || byName(a.where, b.where));
  return { categories, products, problems, sheetUrl };
}

function checkPrice(raw, label, where, problem) {
  const v = parsePrice(raw);
  if (Number.isNaN(v)) {
    problem('erro', where, `${label} "${raw}" não é um valor válido. Foi ignorado.`);
    return null;
  }
  return v;
}
