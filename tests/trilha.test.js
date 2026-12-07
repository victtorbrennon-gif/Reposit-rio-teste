'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadPlan } = require('./helpers');

const P = loadPlan(['TRAF_LEVELS', 'TRAFEGO', 'STUDY', 'trafKey', 'trackNext', 'trackWeekDone']);

test('trafKey começa com t para não misturar com a trilha do Claude', () => {
  assert.strictEqual(P.trafKey(0, 1), 't0-1');
});

test('trackNext anda em ordem na trilha de tráfego', () => {
  const a = P.trackNext(P.TRAFEGO, {}, P.trafKey);
  assert.strictEqual(a.w, 0); assert.strictEqual(a.i, 0);
  const b = P.trackNext(P.TRAFEGO, { 't0-0': '2027-01-05' }, P.trafKey);
  assert.strictEqual(b.w, 0); assert.strictEqual(b.i, 1);
  assert.strictEqual(P.trackNext(P.TRAFEGO, null, P.trafKey).i, 0);
});

test('trackNext devolve null com tudo feito', () => {
  const all = {};
  P.TRAFEGO.forEach((w, wi) => w.k.forEach((_, i) => { all[P.trafKey(wi, i)] = 'x'; }));
  assert.strictEqual(P.trackNext(P.TRAFEGO, all, P.trafKey), null);
});

test('trackWeekDone conta as tarefas feitas da semana', () => {
  assert.strictEqual(P.trackWeekDone(P.TRAFEGO, { 't0-0': 'x', 't0-1': 'x' }, P.trafKey, 0), 2);
});

test('as funções genéricas servem para a trilha do Claude (chaves antigas)', () => {
  const k = (w, i) => `${w}-${i}`;
  const a = P.trackNext(P.STUDY, {}, k);
  assert.strictEqual(a.w, 0); assert.strictEqual(a.i, 0);
  assert.strictEqual(P.trackNext(P.STUDY, { '0-0': 'x' }, k).i, 1);
});

test('a trilha de tráfego tem 4 níveis, tudo com nível válido e sem valores em reais', () => {
  assert.strictEqual(P.TRAF_LEVELS.length, 4);
  for (const w of P.TRAFEGO) {
    assert.ok(w.lv >= 0 && w.lv < 4, w.n);
    for (const t of w.k) { assert.ok(t[0] === 'c' || t[0] === 'p', t[1]); assert.ok(!t[1].includes('R$'), t[1]); }
  }
});
