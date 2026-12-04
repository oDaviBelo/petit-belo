import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePrice, parseCsv, sheetRows, parseDados, codeInFolder, stripCode, splitList, yes, slugify, iconFor } from '../lib/parse.js';

test('parsePrice aceita os formatos comuns', () => {
  assert.equal(parsePrice('R$ 29,90'), 29.9);
  assert.equal(parsePrice('29.90'), 29.9);
  assert.equal(parsePrice('R$ 1.299,90'), 1299.9);
  assert.equal(parsePrice('1,299.90'), 1299.9);
  assert.equal(parsePrice('1.200'), 1200);
  assert.equal(parsePrice('35'), 35);
  assert.equal(parsePrice(''), null);
  assert.equal(parsePrice(undefined), null);
  assert.ok(Number.isNaN(parsePrice('consulte')));
});

test('parseCsv lida com aspas, vírgulas e quebras de linha', () => {
  const rows = parseCsv('a,b,c\r\n"R$ 29,90","linha 1\nlinha 2","diz ""oi"""\n');
  assert.deepEqual(rows, [['a', 'b', 'c'], ['R$ 29,90', 'linha 1\nlinha 2', 'diz "oi"']]);
});

test('sheetRows mapeia colunas e ignora linhas vazias', () => {
  const csv = [
    'Código,Título,Preço,Preço promocional,Descrição,Tamanhos,Cores,Tecido,Destaque,Esgotado,Fornecedor',
    'CAM-001,Camisa Bebe,"R$ 29,90",,bom e bonito,"P, M",,,TRUE,FALSE,Fulano',
    ',,,,,,,,FALSE,FALSE,',
    ',Sem código,10,,,,,,FALSE,FALSE,',
  ].join('\n');
  const { rows, unknownColumns, hasCodeColumn } = sheetRows(csv);
  assert.equal(hasCodeColumn, true);
  assert.deepEqual(unknownColumns, ['Fornecedor']);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].code, 'CAM-001');
  assert.equal(rows[0].price, 'R$ 29,90');
  assert.equal(rows[0].line, 2);
  assert.equal(yes(rows[0].featured), true);
  assert.equal(yes(rows[0].soldOut), false);
  assert.equal(rows[1].code, undefined);
  assert.equal(rows[1].line, 4);
});

test('parseDados lê o doc no formato antigo', () => {
  const info = parseDados('﻿Titulo - Camisa Bebe\nPreço: 29,90\nDescrição - bom e bonito\ncontinua aqui\nTamanhos - P, M');
  assert.equal(info.title, 'Camisa Bebe');
  assert.equal(info.price, '29,90');
  assert.equal(info.description, 'bom e bonito\ncontinua aqui');
  assert.equal(info.sizes, 'P, M');
});

test('codeInFolder reconhece o código no começo do nome da pasta', () => {
  const codes = ['CAM-001', 'CAM-0011', 'VES-2'];
  assert.equal(codeInFolder('CAM-001 Camisa Bebê', codes), 'CAM-001');
  assert.equal(codeInFolder('cam-001 - camisa', codes), 'CAM-001');
  assert.equal(codeInFolder('CAM-0011 Outra', codes), 'CAM-0011');
  assert.equal(codeInFolder('CAM-001', codes), 'CAM-001');
  assert.equal(codeInFolder('CAM-0012 Outra', codes), null);
  assert.equal(codeInFolder('VES-20 Vestido', codes), null);
  assert.equal(codeInFolder('CAMISA 1', codes), null);
});

test('stripCode tira o código e separadores do nome da pasta', () => {
  assert.equal(stripCode('CAM-001 - Camisa listrada', 'CAM-001'), 'Camisa listrada');
  assert.equal(stripCode('CAM-001', 'CAM-001'), '');
  assert.equal(stripCode('CAMISA 1', null), 'CAMISA 1');
});

test('listas, sim/não, slugs e ícones', () => {
  assert.deepEqual(splitList('P, M; G'), ['P', 'M', 'G']);
  assert.deepEqual(splitList('Rosa e Azul'), ['Rosa', 'Azul']);
  assert.equal(yes('Sim'), true);
  assert.equal(yes('TRUE'), true);
  assert.equal(yes('não'), false);
  assert.equal(yes('FALSE'), false);
  assert.equal(slugify('Laços & Tiaras'), 'lacos-tiaras');
  assert.equal(slugify('CAM-001'), 'cam-001');
  assert.equal(iconFor('LAÇOS'), 'lacos');
  assert.equal(iconFor('CAMISAS'), 'blusas');
  assert.equal(iconFor('Novidades'), 'outros');
});
