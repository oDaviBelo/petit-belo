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
  'cat-camisas': [{ id: 'p-old', title: 'CAMISA 1', type: 'folder' }],
  'p-old': [
    { id: 'dados', title: 'Dados', type: 'doc' },
    { id: 'fotos', title: 'FOTOS', type: 'folder' },
  ],
  fotos: [{ id: 'img-old', title: 'foto.png', type: 'image' }],
  'cat-vazia': [],
  arq: [{ id: 'p-arq', title: 'LAC-002 Laço antigo', type: 'folder' }],
};

const csv = [
  'Código,Título,Preço,Preço promocional,Descrição,Tamanhos,Cores,Tecido,Destaque,Esgotado',
  'LAC-002,Laço antigo,10,,,,,,FALSE,FALSE',
  'LAC-001,Laço rosa,"R$ 25,00","R$ 20,00",lindo,,"Rosa, Branco",,FALSE,TRUE',
  'LAC-003,Sem pasta,abc,,,,,,FALSE,FALSE',
].join('\n');

const io = {
  listFolder: async (id) => { if (!tree[id]) throw new Error('HTTP 404'); return tree[id]; },
  readSheetCsv: async () => csv,
  readTextFile: async () => 'Titulo - Camisa Bebe\nPreço - 29.90',
};

test('monta o catálogo a partir da planilha e das pastas', async () => {
  const { categories, products, problems } = await buildCatalog({ rootId: 'root', io });

  // Categorias = pastas do Drive, com o nome como está; _ARQUIVO fica de fora.
  assert.deepEqual(categories.map((c) => [c.name, c.count, c.icon]), [
    ['CAMISAS', 1, 'blusas'],
    ['Laços & Tiaras', 1, 'lacos'],
    ['Pijamas', 0, 'pijamas'],
  ]);

  const laco = products.find((p) => p.code === 'LAC-001');
  assert.equal(laco.id, 'lac-001');
  assert.equal(laco.price, 20);
  assert.equal(laco.oldPrice, 25);
  assert.equal(laco.soldOut, true);
  assert.deepEqual(laco.colors, ['Rosa', 'Branco']);
  assert.deepEqual(laco.images, ['img-a', 'img-b']);
  assert.equal(laco.categoryName, 'Laços & Tiaras');
  assert.equal(laco.category, 'lacos-tiaras');

  const antigo = products.find((p) => p.folder === 'CAMISA 1');
  assert.equal(antigo.title, 'Camisa Bebe');
  assert.equal(antigo.price, 29.9);
  assert.deepEqual(antigo.images, ['img-old']);

  // Ordem: linhas da planilha primeiro, formato antigo no fim.
  assert.deepEqual(products.map((p) => p.code || p.folder), ['LAC-001', 'CAMISA 1']);
  assert.ok(!products.some((p) => p.code === 'LAC-002'), 'produto em _ARQUIVO não aparece');

  const msgs = problems.map((p) => `${p.level}|${p.where}|${p.msg}`).join('\n');
  assert.match(msgs, /erro\|Pasta Laços & Tiaras \/ Laço azul\|Tem fotos, mas o nome da pasta não começa/);
  assert.match(msgs, /erro\|Planilha, linha 2\|Nenhuma pasta começa com o código LAC-002/);
  assert.match(msgs, /erro\|Planilha, linha 4\|Nenhuma pasta começa com o código LAC-003/);
  assert.match(msgs, /aviso\|Pasta CAMISAS \/ CAMISA 1\|Produto no formato antigo/);
});

test('pasta que não abre vira erro e o resto continua', async () => {
  const broken = { ...io, listFolder: async (id) => { if (id === 'cat-camisas') throw new Error('HTTP 500'); return io.listFolder(id); } };
  const { products, problems } = await buildCatalog({ rootId: 'root', io: broken });
  assert.ok(products.some((p) => p.code === 'LAC-001'));
  assert.ok(problems.some((p) => p.where === 'Pasta CAMISAS' && /Não consegui abrir/.test(p.msg)));
});

test('leitura sem fotos ou sem produtos é suspeita (cache curto)', async () => {
  const { isSuspicious } = await import('../api/catalogo.js');
  assert.equal(isSuspicious([]), true);
  assert.equal(isSuspicious([{ images: ['a'] }, { images: [] }]), true);
  assert.equal(isSuspicious([{ images: ['a'] }]), false);
});
