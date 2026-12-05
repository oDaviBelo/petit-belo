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

    // Pasta com cara de produto (fotos soltas e/ou só subpastas "FOTOS"), mas sem
    // linha na planilha: aparece mesmo assim, com o nome da pasta e preço "Consulte".
    const isPhotoName = (f) => norm(f.title).startsWith('foto');
    const onlyPhotoSubs = subfolders.every(isPhotoName);
    if (onlyPhotoSubs && (looseImages || subfolders.length)) {
      const images = await imagesOf(entries, where);
      if (images.length) {
        problem('aviso', where, codes.length
          ? 'O nome da pasta não começa com nenhum código da planilha. Aparece com o nome da pasta e preço "Consulte". Para preencher preço, tamanhos etc., adicione uma linha na planilha e comece o nome da pasta pelo código.'
          : 'Não tem linha na planilha. Aparece com o nome da pasta e preço "Consulte".');
        found.push({ info: {}, folder, parents, where, images, folderOnly: true });
        return;
      }
    }
    if (looseImages) problem('aviso', where, `${looseImages} foto(s) soltas numa pasta de categoria foram ignoradas.`);
    if (depth === 1) categoryNames.add(folder.title);
    if (depth >= MAX_DEPTH) return;
    await Promise.all(subfolders.map((f) => visit(f, path, depth + 1)));
  }

  // Pastas que começam com "_" (ex.: _ARQUIVO) não aparecem, mas anotamos os códigos
  // que estão lá dentro: produto arquivado não deve voltar como "foto em breve".
  const archived = new Set();
  async function visitHidden(folder, depth) {
    let entries;
    try {
      entries = await list(folder.id);
    } catch {
      return;
    }
    await Promise.all(
      entries
        .filter((e) => e.type === 'folder')
        .map((e) => {
          const code = codeInFolder(e.title, codes);
          if (code) archived.add(code.toUpperCase());
          else if (depth < 3) return visitHidden(e, depth + 1);
        })
    );
  }

  await Promise.all([
    ...rootEntries.filter((e) => e.type === 'folder' && !isHidden(e)).map((f) => visit(f, [], 1)),
    ...(codes.length ? rootEntries.filter((e) => e.type === 'folder' && isHidden(e)).map((f) => visitHidden(f, 1)) : []),
  ]);
  if (rootEntries.some((e) => e.type === 'image')) problem('aviso', 'Pasta raiz', 'Tem fotos soltas na pasta raiz. Elas foram ignoradas.');

  // 3. Junta planilha + pastas.
  // Cada produto é montado isolado: se um der problema, ele vai para a lista de
  // problemas e os outros continuam aparecendo.
  const products = [];
  const usedCodes = new Map();

  const build = ({ id, info, code, line, where, folder, parents, images }) => {
    // Categoria: a pasta do Drive em que o produto está; sem pasta, a coluna
    // "Categoria" da planilha; sem nada, "Outros".
    const categoryName = (parents && parents[0]) || (info.category && info.category.trim()) || OUTROS;
    if (categoryName === OUTROS && folder) problem('aviso', where, `O produto está fora de uma pasta de categoria e aparece em "${OUTROS}".`);
    if (categoryName === OUTROS && !folder) problem('aviso', where, `Sem categoria (preencha a coluna "Categoria" ou crie a pasta). Aparece em "${OUTROS}".`);

    const price = checkPrice(info.price, 'Preço', where, problem);
    const sale = checkPrice(info.salePrice, 'Preço promocional', where, problem);
    const old = checkPrice(info.oldPrice, 'Preço antigo', where, problem);
    const onSale = sale != null && price != null && sale < price;
    if (sale != null && !onSale) problem('aviso', where, 'O preço promocional não é menor que o preço, então foi ignorado.');
    if (price == null) problem('aviso', where, 'Sem preço. Aparece como "Consulte".');
    if (folder && !images.length) problem('aviso', where, 'Pasta sem fotos. Aparece com "foto em breve".');

    categoryNames.add(categoryName);
    products.push({
      id: id || (code ? slugify(code) : folder.id),
      code: code || '',
      title: info.title || (folder ? stripCode(folder.title, code) : code),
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
      images,
      folder: folder ? folder.title : '',
      _line: line,
    });
  };

  const safely = (where, fn) => {
    try {
      fn();
    } catch (e) {
      problem('erro', where, `Erro inesperado ao montar o produto (${e.message}). Ele não aparece no site, os outros sim.`);
    }
  };

  // 3a. Produtos com pasta no Drive
  let emptyFolders = 0;
  let folders = 0;
  for (const f of found) {
    safely(f.where, () => {
      if (f.code) {
        const key = f.code.toUpperCase();
        if (usedCodes.has(key)) {
          problem('erro', f.where, `Outra pasta já usa o código ${f.code} (${usedCodes.get(key)}). Só uma aparece no site.`);
          return;
        }
        usedCodes.set(key, f.where);
        const row = rowsByCode.get(key);
        build({ info: row, code: f.code, line: row.line, where: f.where, folder: f.folder, parents: f.parents, images: f.images });
      } else {
        // Pasta sem linha na planilha: se o nome começa com algo que parece código
        // ("CAM-001 Camisa", "REF. A0277 Blusa"), separa código e título.
        const m = f.folderOnly && f.folder.title.match(/^((?:REF\.?\s*)?(?=\S*[A-Za-z])(?=\S*\d)\S+)\s+[-–—:]?\s*(.+)$/i);
        const info = m ? { ...f.info, title: m[2].trim() } : f.info;
        build({ id: f.folder.id, info, code: m ? m[1] : '', line: Infinity, where: f.where, folder: f.folder, parents: f.parents, images: f.images });
      }
      folders++;
      if (!f.images.length) emptyFolders++;
    });
  }

  // 3b. Linhas da planilha sem pasta: aparecem mesmo assim, sem fotos.
  for (const r of rowsByCode.values()) {
    if (usedCodes.has(r.code.toUpperCase())) continue;
    const where = `Planilha, linha ${r.line}`;
    if (archived.has(r.code.toUpperCase())) {
      problem('aviso', where, `O código ${r.code} está numa pasta arquivada (que começa com "_"). Fica fora do site.`);
      continue;
    }
    safely(where, () => {
      problem('aviso', where, `Nenhuma pasta começa com o código ${r.code}${r.title ? ` ("${r.title}")` : ''}. Aparece no site com "foto em breve".`);
      build({ info: r, code: r.code, line: r.line, where, folder: null, parents: null, images: [] });
    });
  }

  // Ordem: destaques, depois quem tem foto, depois a ordem das linhas da planilha, depois o nome.
  products.sort(
    (a, b) =>
      Number(b.featured) - Number(a.featured) ||
      Number(b.images.length > 0) - Number(a.images.length > 0) ||
      a._line - b._line ||
      byName(a.title, b.title)
  );
  products.forEach((p) => delete p._line);

  const categories = [...categoryNames].sort(byName).map((name) => ({
    slug: slugify(name),
    name,
    icon: iconFor(name),
    count: products.filter((p) => p.categoryName === name).length,
  }));

  // Leitura suspeita (para o cache ser curto): nenhum produto, ou todas as pastas de
  // produto vieram sem foto (ex.: logo depois de mudar o compartilhamento). Algumas
  // pastas vazias é normal: produto cadastrado esperando as fotos.
  const suspicious = !products.length || (folders > 0 && emptyFolders === folders);

  const order = { erro: 0, aviso: 1 };
  problems.sort((a, b) => order[a.level] - order[b.level] || byName(a.where, b.where));
  return { categories, products, problems, sheetUrl, suspicious };
}

function checkPrice(raw, label, where, problem) {
  const v = parsePrice(raw);
  if (Number.isNaN(v)) {
    problem('erro', where, `${label} "${raw}" não é um valor válido. Foi ignorado.`);
    return null;
  }
  return v;
}
