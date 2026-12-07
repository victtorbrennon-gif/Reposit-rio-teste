'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadPlan } = require('./helpers');

const P = loadPlan(['PRESET_VERSION', 'PRESET_ITEMS', 'WEEKDAYS', 'presetItemsKeeping', 'GUIDES']);

test('a rotina sugerida subiu para a versão 4', () => {
  assert.strictEqual(P.PRESET_VERSION, 4);
});

test('o bloco das 9h45 virou tráfego pago e espanhol', () => {
  const traf = P.PRESET_ITEMS.find((x) => x[2].startsWith('Tráfego pago'));
  const esp = P.PRESET_ITEMS.find((x) => x[2].startsWith('Espanhol'));
  assert.ok(traf, 'sem tráfego pago');
  assert.ok(esp, 'sem espanhol');
  assert.strictEqual(traf[0], '09:45');
  assert.strictEqual(esp[0], '10:45');
  assert.strictEqual(String(traf[3]), String(P.WEEKDAYS));
  assert.strictEqual(String(esp[3]), String(P.WEEKDAYS));
  assert.ok(!P.PRESET_ITEMS.some((x) => x[2].startsWith('Renda extra')), 'renda extra ainda está lá');
});

test('atualizar a rotina mantém o id das atividades que não mudaram', () => {
  const out = P.presetItemsKeeping([{ id: 'abc', title: 'Almoço', days: [1, 2, 3, 4, 5] }]);
  const lunch = out.find((x) => x.title === 'Almoço');
  assert.strictEqual(lunch.id, 'abc');
});

test('o guia de renda extra fala do tráfego pago e do espanhol', () => {
  const g = P.GUIDES.find((x) => x[0].includes('Renda extra'));
  assert.ok(/tráfego pago/i.test(g[1]) && /espanhol/i.test(g[1]));
});
