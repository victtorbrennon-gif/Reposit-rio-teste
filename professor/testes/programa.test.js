const test = require('node:test'); const assert = require('node:assert');
const G = require('../programa.js');
test('42 unidades, ids únicos, campos preenchidos', () => {
  assert.strictEqual(G.UNIDADES.length, 42);
  assert.strictEqual(new Set(G.UNIDADES.map((u) => u.id)).size, 42);
  for (const u of G.UNIDADES) {
    for (const k of ['titulo', 'consigo', 'gramatica', 'cena']) assert.ok(u[k] && u[k].trim(), `${u.id} sem ${k}`);
    assert.ok(u.falsosAmigos.length >= 1 && u.falsosAmigos.length <= 3, `${u.id} falsos amigos`);
  }
  assert.deepStrictEqual(G.NIVEIS.map((n) => [n.sigla, n.unidades.length]), [['A1', 12], ['A2', 10], ['B1', 10], ['B2', 10]]);
});
test('navegação', () => {
  assert.strictEqual(G.proximaUnidade('a1-01'), 'a1-02');
  assert.strictEqual(G.proximaUnidade('a1-12'), null);
  assert.strictEqual(G.ultimaDoNivel('a1-12'), true);
  assert.strictEqual(G.primeiraDoNivel('A2'), 'a2-01');
  assert.strictEqual(G.proximoNivel('B2'), null);
  assert.strictEqual(G.nivelDe('b1-03'), 'B1');
  assert.deepStrictEqual([G.posicao('a1-01'), G.posicao('b2-10'), G.posicao('x')], [1, 42, 0]);
});
test('unidadeDaAula pega quem está mais atrás e ignora sem unidade', () => {
  assert.strictEqual(G.unidadeDaAula([{ unidade: 'a1-05' }, { unidade: 'a1-03' }]), 'a1-03');
  assert.strictEqual(G.unidadeDaAula([{ unidade: null }, { unidade: 'a2-01' }]), 'a2-01');
  assert.strictEqual(G.unidadeDaAula([{ unidade: null }]), null);
});
test('deveAvancar', () => {
  assert.strictEqual(G.deveAvancar({ sinal: true, acertos: 7, tentativas: 10, aulasNaUnidade: 2 }), true);
  assert.strictEqual(G.deveAvancar({ sinal: true, acertos: 6, tentativas: 10, aulasNaUnidade: 5 }), false);
  assert.strictEqual(G.deveAvancar({ sinal: true, acertos: 9, tentativas: 10, aulasNaUnidade: 1 }), false);
  assert.strictEqual(G.deveAvancar({ sinal: false, acertos: 10, tentativas: 10, aulasNaUnidade: 3 }), false);
  assert.strictEqual(G.deveAvancar({ sinal: true, acertos: 0, tentativas: 0, aulasNaUnidade: 3 }), false);
});
