import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCatalog } from '../lib/catalogo.js';

// Drive simulado: pasta -> conteúdo
const tree = {
  root: [
    { id: 'sheet', title: 'Catálogo', type: 'sheet' },
    { id: 'cat-lacos', title: 'Laços & Tiaras', type: 'folder' },
    { id: 'cat-camisas', title: 'CAMISAS', type: 'folder' },
    { id: 'cat-vazia', title: 'Pijamas', type: 'folder' },
    { id: 'arq', title: '_ARQUIVO', type: 'folder' },
  ],
  'cat-lacos': [
    { id: 'p-lac1', title: 'LAC-001 Laço rosa', type: 'folder' },
    { id: 'p-semcod', title: 'Laço azul', type: 'folder' },
  ],
  'p-lac1': [
    { id: 'img-b', title: '02.jpg', type: 'image' },
    { id: 'img-a', title: '01.jpg', type: 'image' },
  ],
  'p-semcod': [{ id: 'img-x', title: '01.jpg', type: 'image' }],
  'cat-camisas': [
    { id: 'p-old', title: 'CAMISA 1', type: 'folder' },
    { id: 'p-cam9', title: 'CAM-009 Camisa 9', type: 'folder' }, // sem linha na planilha
  ],
  'p-cam9': [{ id: 'fotos9', title: 'FOTOS', type: 'folder' }],
  fotos9: [{ id: 'img-9b', title: '2.png', type: 'image' }, { id: 'img-9a', title: '1.png', type: 'image' }],
  'p-old': [
    { id: 'dados', title: 'Dados', type: 'doc' },
    { id: 'fotos', title: 'FOTOS', type: 'folder' },
  ],
  fotos: [{ id: 'img-old', title: 'foto.png', type: 'image' }],
  'cat-vazia': [],
  arq: [{ id: 'p-arq', title: 'LAC-002 Laço antigo', type: 'folder' }],
};

const csv = [
  'Código,Título,Preço,Preço promocional,Descrição,Tamanhos,Cores,Tecido,Destaque,Esgotado,Categoria',
  'LAC-002,Laço antigo,10,,,,,,FALSE,FALSE,',
  'LAC-001,Laço rosa,"R$ 25,00","R$ 20,00",lindo,,"Rosa, Branco",,FALSE,TRUE,Outra categoria',
  'LAC-003,Sem pasta,abc,,,,,,FALSE,FALSE,',
  'TIA-001,Tiara flor,"R$ 30,00",,,,,,FALSE,FALSE,Laços & Tiaras',
].join('\n');

const io = {
  listFolder: async (id) => { if (!tree[id]) throw new Error('HTTP 404'); return tree[id]; },
  readSheetCsv: async () => csv,
  readTextFile: async () => 'Titulo - Camisa Bebe\nPreço - 29.90',
};

test('monta o catálogo a partir da planilha e das pastas', async () => {
  const { categories, products, problems } = await buildCatalog({ rootId: 'root', io });

  // Categorias = pastas do Drive, com o nome como está; _ARQUIVO fica de fora.
  // Produto sem pasta usa a coluna Categoria; sem ela, vai para "Outros".
  assert.deepEqual(categories.map((c) => [c.name, c.count, c.icon]), [
    ['CAMISAS', 2, 'blusas'],
    ['Laços & Tiaras', 3, 'lacos'],
    ['Outros', 1, 'outros'],
    ['Pijamas', 0, 'pijamas'],
  ]);

  // Pasta com fotos e sem linha na planilha aparece com o nome da pasta
  const cam9 = products.find((p) => p.folder === 'CAM-009 Camisa 9');
  assert.deepEqual(
    [cam9.title, cam9.code, cam9.id, cam9.price, cam9.images, cam9.categoryName],
    ['Camisa 9', 'CAM-009', 'p-cam9', null, ['img-9a', 'img-9b'], 'CAMISAS']
  );
  // "Laço azul" não tem cara de código: título é o nome da pasta inteiro
  const azul = products.find((p) => p.folder === 'Laço azul');
  assert.deepEqual([azul.title, azul.code], ['Laço azul', '']);

  const laco = products.find((p) => p.code === 'LAC-001');
  assert.equal(laco.id, 'lac-001');
  assert.equal(laco.price, 20);
  assert.equal(laco.oldPrice, 25);
  assert.equal(laco.soldOut, true);
  assert.deepEqual(laco.colors, ['Rosa', 'Branco']);
  assert.deepEqual(laco.images, ['img-a', 'img-b']);
  assert.equal(laco.categoryName, 'Laços & Tiaras', 'a pasta do Drive vale mais que a coluna Categoria');
  assert.equal(laco.category, 'lacos-tiaras');

  // Linhas sem pasta aparecem mesmo assim, sem fotos
  const tiara = products.find((p) => p.code === 'TIA-001');
  assert.deepEqual([tiara.categoryName, tiara.images, tiara.price, tiara.folder], ['Laços & Tiaras', [], 30, '']);
  const semPasta = products.find((p) => p.code === 'LAC-003');
  assert.deepEqual([semPasta.categoryName, semPasta.price], ['Outros', null]);

  const antigo = products.find((p) => p.folder === 'CAMISA 1');
  assert.equal(antigo.title, 'Camisa Bebe');
  assert.equal(antigo.price, 29.9);
  assert.deepEqual(antigo.images, ['img-old']);

  // Ordem: linhas da planilha primeiro, formato antigo no fim.
  // Ordem: com foto primeiro (planilha, depois só-pasta por nome), depois sem foto
  assert.deepEqual(products.map((p) => p.code || p.folder), ['LAC-001', 'CAM-009', 'CAMISA 1', 'Laço azul', 'LAC-003', 'TIA-001']);
  assert.ok(!products.some((p) => p.code === 'LAC-002'), 'produto em _ARQUIVO não aparece, mesmo com linha na planilha');

  const msgs = problems.map((p) => `${p.level}|${p.where}|${p.msg}`).join('\n');
  assert.match(msgs, /aviso\|Pasta Laços & Tiaras \/ Laço azul\|O nome da pasta não começa com nenhum código.*Aparece com o nome da pasta/);
  assert.match(msgs, /aviso\|Pasta CAMISAS \/ CAM-009 Camisa 9\|O nome da pasta não começa/);
  assert.ok(!/FOTOS\|/.test(msgs), 'não reclama da subpasta FOTOS');
  assert.match(msgs, /aviso\|Planilha, linha 2\|O código LAC-002 está numa pasta arquivada/);
  assert.match(msgs, /aviso\|Planilha, linha 4\|Nenhuma pasta começa com o código LAC-003.*foto em breve/);
  assert.match(msgs, /erro\|Planilha, linha 4\|Preço "abc" não é um valor válido/);
  assert.match(msgs, /aviso\|Planilha, linha 4\|Sem categoria/);
  assert.match(msgs, /aviso\|Pasta CAMISAS \/ CAMISA 1\|Produto no formato antigo/);
});

test('planilha nova sem nenhuma pasta: o site continua com todos os produtos', async () => {
  const onlySheet = { ...io, listFolder: async (id) => (id === 'root' ? [{ id: 'sheet', title: 'Catálogo', type: 'sheet' }] : []) };
  const { products, problems, suspicious } = await buildCatalog({ rootId: 'root', io: onlySheet });
  assert.deepEqual(products.map((p) => p.code), ['LAC-002', 'LAC-001', 'LAC-003', 'TIA-001']);
  assert.ok(products.every((p) => !p.images.length));
  assert.equal(suspicious, false, 'produto sem pasta não deixa o cache curto');
  assert.ok(!problems.some((p) => p.level === 'erro' && /Não aparece no site/.test(p.msg) && /linha/.test(p.where) && !/Preço/.test(p.msg)));
});

test('pasta que não abre vira erro e o resto continua', async () => {
  const broken = { ...io, listFolder: async (id) => { if (id === 'cat-camisas') throw new Error('HTTP 500'); return io.listFolder(id); } };
  const { products, problems } = await buildCatalog({ rootId: 'root', io: broken });
  assert.ok(products.some((p) => p.code === 'LAC-001'));
  assert.ok(problems.some((p) => p.where === 'Pasta CAMISAS' && /Não consegui abrir/.test(p.msg)));
});

test('todas as pastas de produto sem fotos deixam o cache curto', async () => {
  const normal = await buildCatalog({ rootId: 'root', io });
  assert.equal(normal.suspicious, false);
  const umaVazia = { ...io, listFolder: async (id) => (id === 'p-lac1' ? [] : io.listFolder(id)) };
  assert.equal((await buildCatalog({ rootId: 'root', io: umaVazia })).suspicious, false, 'algumas pastas esperando foto é normal');
  const todasVazias = { ...io, listFolder: async (id) => (tree[id] || []).filter((f) => f.type !== 'image') };
  assert.equal((await buildCatalog({ rootId: 'root', io: todasVazias })).suspicious, true);
  const vazio = { ...io, readSheetCsv: async () => 'Código,Título', listFolder: async (id) => (id === 'root' ? [] : []) };
  assert.equal((await buildCatalog({ rootId: 'root', io: vazio })).suspicious, true);
});
