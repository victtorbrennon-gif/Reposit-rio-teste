const test = require('node:test'); const assert = require('node:assert');
Object.assign(global, { Programa: require('../programa.js'), Protocolo: require('../protocolo.js'), SRS: require('../srs.js') });
global.Prompts = require('../prompts.js');
const { Aula, consolidar } = require('../aula.js');
const P2 = [{ id: 'v', nome: 'Victor' }, { id: 'm', nome: 'Márcia' }];
const ctx = { tipo: 'normal', data: '2026-12-10', presentes: P2, unidadeId: 'a1-01', vencidos: { v: [], m: [] }, tarefaAnterior: null, tarefasRecentes: [], checagemDe: null };
const roteiro = (respostas) => { const chamadas = []; return { chamadas, perguntar: async (msgs) => { chamadas.push(msgs); const r = respostas.shift(); if (r instanceof Error) throw r; return r; } }; };
const alunoBase = (id, unidade, extra = {}) => ({ id, nome: id, unidade, aulasNaUnidade: 0, checagemPendente: null, concluido: false, erros: {}, aulas: 0, dias: [], checagens: [], ...extra });
const vazio = { certos: [], erros: [], novos: [], avanca: {}, nivel: {}, checagem: {} };
test('bloco abre, aluno responde, fim passa de bloco', async () => {
  const r = roteiro(['@es ¡Hola! ¿Qué tal?\n@vez Victor', '@certo Victor | ¿qué tal?\n@es ¡Muy bien!\n@fim']);
  const a = new Aula(ctx, { perguntar: r.perguntar, agora: () => 0 });
  await a.iniciarBloco({}); assert.strictEqual(a.vez, 'v');
  await a.responder('v', 'Bien, ¿y tú?', {});
  assert.strictEqual(a.indice, 1);
  assert.deepStrictEqual(r.chamadas[1].slice(-1)[0], { role: 'user', content: '[Victor responde]: Bien, ¿y tú?' });
  assert.deepStrictEqual(r.chamadas[1][1], { role: 'assistant', content: '@es ¡Hola! ¿Qué tal?\n@vez Victor' });
  assert.deepStrictEqual(a.resultado.certos, [{ aluno: 'v', es: '¿qué tal?' }]);
});
test('resposta sem vez alterna para o outro aluno', async () => {
  const r = roteiro(['@es Hola.\n@vez Victor', '@es Muy bien. Y ahora...']);
  const a = new Aula(ctx, { perguntar: r.perguntar, agora: () => 0 });
  await a.iniciarBloco({}); await a.responder('v', 'hola', {});
  assert.deepStrictEqual([a.vez, a.esperando], ['m', true]);
});
test('tempo acabou anexa aviso; +5 minutos', async () => {
  let t = 0; const r = roteiro(['@es Hola.\n@vez Victor', '@fim']);
  const a = new Aula(ctx, { perguntar: r.perguntar, agora: () => t });
  await a.iniciarBloco({}); assert.strictEqual(a.segundosRestantes(), 240);
  a.maisCinco(); assert.strictEqual(a.segundosRestantes(), 540);
  t = 9 * 60 * 1000 + 1;
  await a.responder('v', 'hola', {});
  assert.ok(r.chamadas[1].slice(-1)[0].content.endsWith(Prompts.AVISO_TEMPO));
});
test('erro mantém estado e permite tentar de novo', async () => {
  const e = Object.assign(new Error('limite'), { code: 'rate_limited' });
  const r = roteiro(['@es Hola.\n@vez Victor', e, '@es Bien.\n@vez Márcia']);
  const a = new Aula(ctx, { perguntar: r.perguntar, agora: () => 0 });
  await a.iniciarBloco({});
  const antes = JSON.stringify(a.serializar());
  await assert.rejects(a.responder('v', 'hola', {}), { code: 'rate_limited' });
  assert.strictEqual(JSON.stringify(a.serializar()), antes);
  await a.responder('v', 'hola', {}); assert.strictEqual(a.vez, 'm');
  assert.deepStrictEqual(r.chamadas[1], r.chamadas[2]);
});
test('serializar/restaurar continua no mesmo bloco e com o tempo usado', async () => {
  let t = 0; const r = roteiro(['@es Hola.\n@vez Victor', '@fim', '@es Nuevo bloque.\n@vez Márcia']);
  const a = new Aula(ctx, { perguntar: r.perguntar, agora: () => t });
  await a.iniciarBloco({}); t = 60000;
  const b = Aula.restaurar(JSON.parse(JSON.stringify(a.serializar())), { perguntar: r.perguntar, agora: () => 500000 });
  assert.deepStrictEqual([b.indice, b.vez, b.segundosRestantes(), b.transcricao.length], [0, 'v', 180, 1]);
  await b.responder('v', 'hola', {}); assert.strictEqual(b.indice, 1);
  await b.iniciarBloco({}); assert.strictEqual(b.vez, 'm');
});
test('consolidar com um ausente', () => {
  const alunos = { v: alunoBase('v', 'a1-01', { aulasNaUnidade: 1, aulas: 3 }), m: alunoBase('m', 'a1-02', { aulas: 2 }) };
  const itens = { v: [{ id: 'v__hola', aluno: 'v', es: 'hola', pt: 'oi', etapa: 1, proximo: '2026-12-10', acertos: 1, erros: 0 }], m: [] };
  const res = { ...vazio, certos: Array(7).fill({ aluno: 'v', es: 'hola' }), erros: [{ aluno: 'v', tipo: 'verbo', disse: 'tengo', certo: 'tenemos', nota: 'nós' }], novos: [{ aluno: 'todos', es: 'vale', pt: 'ok' }], avanca: { v: true } };
  const out = consolidar({ aula: res, presentes: ['v'], alunos, itens, hoje: '2026-12-10', unidadeAula: 'a1-01' });
  assert.deepStrictEqual([out.alunos.v.unidade, out.alunos.v.aulasNaUnidade, out.alunos.v.aulas, out.alunos.v.erros.verbo, out.alunos.v.dias], ['a1-02', 0, 4, 1, ['2026-12-10']]);
  assert.deepStrictEqual(out.alunos.m, alunos.m);
  assert.ok(out.itens.every((i) => i.aluno === 'v'));
  assert.deepStrictEqual(out.itens.find((i) => i.id === 'v__hola').etapa, 2);
  assert.ok(out.itens.some((i) => i.id === 'v__tenemos' && i.etapa === 0 && i.proximo === '2026-12-11'));
  assert.ok(out.itens.some((i) => i.id === 'v__vale'));
});
test('última unidade do nível vira checagem; checagem aprovada passa de nível', () => {
  const base = alunoBase('v', 'a1-12', { aulasNaUnidade: 2, aulas: 9 });
  const a = consolidar({ aula: { ...vazio, certos: Array(8).fill({ aluno: 'v', es: 'x' }), avanca: { v: true } }, presentes: ['v'], alunos: { v: base }, itens: { v: [] }, hoje: '2026-12-10', unidadeAula: 'a1-12' }).alunos.v;
  assert.deepStrictEqual([a.unidade, a.checagemPendente], ['a1-12', 'A1']);
  const b = consolidar({ aula: { ...vazio, checagem: { v: { resultado: 'passou', comentario: '' } } }, presentes: ['v'], alunos: { v: a }, itens: { v: [] }, hoje: '2026-12-11', unidadeAula: 'a1-12' }).alunos.v;
  assert.deepStrictEqual([b.unidade, b.checagemPendente, b.checagens.length, b.aulasNaUnidade], ['a2-01', null, 1, 0]);
});
test('diagnóstico define a unidade', () => {
  const out = consolidar({ aula: { ...vazio, nivel: { v: 'a1-05', m: 'zz-99' } }, presentes: ['v', 'm'], alunos: { v: alunoBase('v', null), m: alunoBase('m', null) }, itens: { v: [], m: [] }, hoje: '2026-12-10', unidadeAula: null });
  assert.deepStrictEqual([out.alunos.v.unidade, out.alunos.m.unidade, out.alunos.v.aulas], ['a1-05', 'a1-01', 1]);
});
