const test = require('node:test'); const assert = require('node:assert');
const SRS = require('../srs.js');
test('novo item volta amanhã', () => {
  const it = SRS.novoItem({ aluno: 'a1', es: '¿Qué tal?', pt: 'Tudo bem?' }, '2026-12-31');
  assert.deepStrictEqual([it.id, it.etapa, it.proximo, it.acertos, it.erros], ['a1__que-tal', 0, '2027-01-01', 0, 0]);
});
test('acerto sobe de etapa', () => {
  const it = SRS.agendar(SRS.novoItem({ aluno: 'a', es: 'hola', pt: 'oi' }, '2026-12-10'), true, '2026-12-11');
  assert.deepStrictEqual([it.etapa, it.proximo, it.acertos], [1, '2026-12-14', 1]);
});
test('etapa máxima fica em 90 dias', () => {
  const it = SRS.agendar({ id: 'x', aluno: 'a', es: 'e', pt: 'p', etapa: 5, proximo: '2026-12-10', acertos: 5, erros: 0 }, true, '2026-12-10');
  assert.deepStrictEqual([it.etapa, it.proximo], [5, '2027-03-10']);
});
test('erro volta para 1 dia', () => {
  const it = SRS.agendar({ id: 'x', aluno: 'a', es: 'e', pt: 'p', etapa: 4, proximo: '2026-12-10', acertos: 4, erros: 1 }, false, '2026-12-10');
  assert.deepStrictEqual([it.etapa, it.proximo, it.erros], [0, '2026-12-11', 2]);
});
test('vencidos: só até hoje, mais antigos primeiro, depois mais erros, no máximo 6', () => {
  const mk = (id, proximo, erros) => ({ id, aluno: 'a', es: id, pt: id, etapa: 0, proximo, acertos: 0, erros });
  const r = SRS.vencidos([mk('c', '2026-12-10', 0), mk('a', '2026-12-09', 0), mk('b', '2026-12-10', 3), mk('z', '2026-12-11', 9)], '2026-12-10');
  assert.deepStrictEqual(r.map((i) => i.id), ['a', 'b', 'c']);
  const muitos = Array.from({ length: 9 }, (_, k) => mk('i' + k, '2026-12-01', 0));
  assert.strictEqual(SRS.vencidos(muitos, '2026-12-10').length, 6);
});
test('idItem limpa acentos e pontuação; hojeLocal', () => {
  assert.strictEqual(SRS.idItem('v1', '¡Buenos días, señor!'), 'v1__buenos-dias-senor');
  assert.strictEqual(SRS.hojeLocal(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});
