'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadPlan } = require('./helpers');

const P = loadPlan(['ESP_DATES', 'ESP_WHO', 'ESP_STAGES', 'ESP_MONTHS', 'ESP_HABITS', 'espKey', 'espMonthAt', 'espStageOf',
  'espDaysUntil', 'espCount', 'espNext', 'espLate', 'espSummaryLines']);

const nextMonth = (m) => { let [y, mo] = m.split('-').map(Number); mo++; if (mo > 12) { mo = 1; y++; } return `${y}-${String(mo).padStart(2, '0')}`; };

test('ESP_MONTHS vai de 2026-12 a 2029-11 sem pular mês, e todo mês tem tarefa', () => {
  const ms = P.ESP_MONTHS.map((x) => x.m);
  assert.strictEqual(ms[0], '2026-12');
  assert.strictEqual(ms[ms.length - 1], '2029-11');
  for (let i = 1; i < ms.length; i++) assert.strictEqual(ms[i], nextMonth(ms[i - 1]), `depois de ${ms[i - 1]}`);
  for (const x of P.ESP_MONTHS) assert.ok(x.k.length >= 1, `${x.m} sem tarefa`);
});

test('a primeira tarefa é ela confirmar a engenharia na Espanha', () => {
  const t = P.ESP_MONTHS[0].k[0];
  assert.strictEqual(t[0], 'e');
  assert.strictEqual(t[1], 'Confirmar que topa terminar a engenharia na Espanha');
});

test('todo "quem faz" é conhecido', () => {
  for (const x of P.ESP_MONTHS) for (const t of x.k) assert.ok(t[0] in P.ESP_WHO, `${x.m}: ${t[1]}`);
  for (const t of P.ESP_HABITS) assert.ok(t[0] in P.ESP_WHO, t[1]);
});

test('nenhum texto tem valor em reais (repositório público)', () => {
  const all = [...P.ESP_MONTHS.flatMap((x) => x.k.map((t) => t[1])), ...P.ESP_HABITS.map((t) => t[1])];
  for (const s of all) assert.ok(!s.includes('R$'), s);
});

test('datas do plano', () => {
  assert.strictEqual(P.ESP_DATES.move, '2029-09-01');
  assert.strictEqual(P.ESP_DATES.check, '2029-03-01');
  assert.strictEqual(P.ESP_DATES.fallback, '2030-09-01');
  assert.strictEqual(P.ESP_DATES.reserve, '2031-09-01');
});

test('espMonthAt acha o mês e fica preso nas pontas', () => {
  assert.strictEqual(P.espMonthAt('2026-12-07'), 0);
  assert.strictEqual(P.espMonthAt('2020-01-01'), 0);
  assert.strictEqual(P.espMonthAt('2035-01-01'), P.ESP_MONTHS.length - 1);
  assert.strictEqual(P.ESP_MONTHS[P.espMonthAt('2029-03-15')].m, '2029-03');
});

test('espStageOf', () => {
  assert.strictEqual(P.espStageOf('2027-06'), 0);
  assert.strictEqual(P.espStageOf('2028-01'), 1);
  assert.strictEqual(P.espStageOf('2029-09'), 3);
});

test('espDaysUntil conta dias inteiros, inclusive negativos', () => {
  assert.strictEqual(P.espDaysUntil('2029-08-31', '2029-09-01'), 1);
  assert.strictEqual(P.espDaysUntil('2029-09-02', '2029-09-01'), -1);
  assert.strictEqual(P.espDaysUntil('2026-12-07', '2026-12-07'), 0);
});

test('espCount aceita null e soma todas as tarefas', () => {
  const total = P.ESP_MONTHS.reduce((a, x) => a + x.k.length, 0);
  const c = P.espCount(null);
  assert.strictEqual(c.done, 0);
  assert.strictEqual(c.total, total);
  assert.strictEqual(P.espCount({ [P.espKey('2026-12', 0)]: 'x' }).done, 1);
});

test('espNext anda em ordem e devolve null no fim', () => {
  const a = P.espNext({});
  assert.strictEqual(a.mi, 0); assert.strictEqual(a.i, 0);
  const b = P.espNext({ '2026-12:0': 'x' });
  assert.strictEqual(b.mi, 0); assert.strictEqual(b.i, 1);
  assert.strictEqual(P.espNext(null).i, 0);
  const all = {};
  P.ESP_MONTHS.forEach((x) => x.k.forEach((_, i) => { all[P.espKey(x.m, i)] = 'x'; }));
  assert.strictEqual(P.espNext(all), null);
});

test('espLate conta o que ficou para trás nos meses anteriores', () => {
  const expected = P.ESP_MONTHS[0].k.length + P.ESP_MONTHS[1].k.length;
  assert.strictEqual(P.espLate({}, '2027-02-10'), expected);
  assert.strictEqual(P.espLate(null, '2026-12-20'), 0);
  assert.strictEqual(P.espLate({ '2026-12:0': 'x' }, '2027-01-10'), P.ESP_MONTHS[0].k.length - 1);
});

test('espSummaryLines resume a semana', () => {
  const L = P.espSummaryLines({ '2026-12:0': '2026-12-08' }, '2026-12-07', '2026-12-13', '2026-12-13');
  assert.ok(L.some((l) => l.includes('1/')), 'contagem');
  assert.ok(L.some((l) => l.includes(P.ESP_MONTHS[0].k[0][1])), 'tarefa feita');
  assert.ok(L.some((l) => l.startsWith('Próxima:')), 'próxima');
});
