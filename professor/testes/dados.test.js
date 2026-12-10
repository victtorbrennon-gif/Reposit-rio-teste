const test = require('node:test'); const assert = require('node:assert');
const { criarDbFalso } = require('./db-falso.js');
const D = require('../dados.js');
test('turma vazia lida do servidor é null', async () => {
  assert.strictEqual(await D.criarDados(criarDbFalso()).lerTurma(), null);
});
test('sem certeza: vazio vindo do cache rejeita', async () => {
  const r = D.criarDados(criarDbFalso({ vazioDoCache: true }));
  await assert.rejects(r.lerTurma(), { code: 'sem-certeza' });
  await assert.rejects(r.lerAula('2026-12-10'), { code: 'sem-certeza' });
});
test('prazo de leitura', async () => {
  await assert.rejects(D.criarDados(criarDbFalso({ atrasoMs: 50 }), { prazoMs: 10 }).lerTurma(), { code: 'prazo' });
});
test('documento lido é editável e caminhos ficam sob professor/', async () => {
  const db = criarDbFalso(); const r = D.criarDados(db);
  await r.salvarTurma({ alunos: [{ id: 'aluno1', nome: 'Victor' }] });
  const t = await r.lerTurma(); t.alunos.push({ id: 'aluno2', nome: 'X' });
  assert.ok('professor/turma' in db.dump());
});
test('itens por aluno e últimas aulas', async () => {
  const db = criarDbFalso(); const r = D.criarDados(db);
  await r.salvarItem({ id: 'v__hola', aluno: 'v', es: 'hola', pt: 'oi', etapa: 0, proximo: '2026-12-11', acertos: 0, erros: 0 });
  await r.salvarItem({ id: 'm__hola', aluno: 'm', es: 'hola', pt: 'oi', etapa: 0, proximo: '2026-12-11', acertos: 0, erros: 0 });
  assert.deepStrictEqual((await r.lerItens('v')).map((i) => i.id), ['v__hola']);
  await r.salvarAula({ data: '2026-12-09', terminada: true }); await r.salvarAula({ data: '2026-12-10', terminada: false });
  assert.deepStrictEqual((await r.ultimasAulas(2)).map((a) => a.data), ['2026-12-10', '2026-12-09']);
  assert.ok('professor/turma/aulas/2026-12-10' in db.dump());
});
test('escritas no mesmo documento saem em ordem', async () => {
  const db = criarDbFalso({ atrasoEscrita: (n) => (n === 1 ? 20 : 1) }); const r = D.criarDados(db);
  await Promise.all([r.salvarAluno({ id: 'v', aulas: 1 }), r.salvarAluno({ id: 'v', aulas: 2 })]);
  assert.strictEqual(db.dump()['professor/turma/alunos/v'].aulas, 2);
});
