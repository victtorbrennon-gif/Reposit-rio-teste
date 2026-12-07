'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadPlan } = require('./helpers');

const { goalMonthsLeft } = loadPlan(['goalMonthsLeft']);

test('meta com um valor por mês', () => {
  assert.strictEqual(goalMonthsLeft({ target: 100, saved: 0, schedule: [{ from: '2027-01', monthly: 10 }] }, '2027-01'), 10);
});

test('o valor do mês muda conforme o schedule', () => {
  const g = { target: 100, saved: 0, schedule: [{ from: '2027-01', monthly: 10 }, { from: '2027-03', monthly: 40 }] };
  assert.strictEqual(goalMonthsLeft(g, '2027-01'), 4);
});

test('o schedule que começa no futuro conta a partir do primeiro mês dele', () => {
  assert.strictEqual(goalMonthsLeft({ target: 30, saved: 0, schedule: [{ from: '2027-03', monthly: 10 }] }, '2026-12'), 3);
});

test('meta batida não tem meses faltando', () => {
  assert.strictEqual(goalMonthsLeft({ target: 100, saved: 100, schedule: [{ from: '2027-01', monthly: 10 }] }, '2027-01'), null);
});

test('sem depósito por mês não dá para calcular', () => {
  assert.strictEqual(goalMonthsLeft({ target: 100, saved: 0, schedule: [{ from: '2027-01', monthly: 0 }] }, '2027-01'), null);
  assert.strictEqual(goalMonthsLeft({ target: 100, saved: 0, monthly: 0 }, '2027-01'), null);
});

test('sem schedule usa o monthly a partir do mês atual', () => {
  assert.strictEqual(goalMonthsLeft({ target: 100, saved: 50, monthly: 25 }, '2027-05'), 2);
});
