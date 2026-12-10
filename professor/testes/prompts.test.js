const test = require('node:test'); const assert = require('node:assert');
global.Programa = require('../programa.js'); global.Protocolo = require('../protocolo.js');
const Pr = require('../prompts.js');
const base = { tipo: 'normal', bloco: 'revisao', minutos: 4, presentes: [{ id: 'v', nome: 'Victor' }, { id: 'm', nome: 'Márcia' }],
  unidadeId: 'a1-05', vencidos: { v: [{ es: 'una caña', pt: 'um chope' }], m: [] },
  tarefaAnterior: { tipo: 'producao', texto: 'Escrevam 3 frases', feito: { v: true, m: false }, producao: { v: 'Yo como en el bar.' } },
  aprendidoHoje: [], tarefasRecentes: [], checagemDe: null };
test('papel, Espanha, alunos, protocolo, contexto', () => {
  const t = Pr.instrucoes(base);
  for (const s of ['Victor', 'Márcia', 'Espanha', 'vosotros', '@vez', '@fim', 'Sem markdown', 'una caña', 'Escrevam 3 frases', 'Yo como en el bar.', 'En el bar', 'pronuncia']) assert.ok(t.includes(s), s);
});
test('português pelo nível', () => {
  assert.ok(Pr.instrucoes(base).includes('No A1, explique em português e pratique em espanhol.'));
  assert.ok(Pr.instrucoes({ ...base, unidadeId: 'a2-03' }).includes('No A2, fale metade em português, metade em espanhol.'));
  assert.ok(Pr.instrucoes({ ...base, unidadeId: 'b2-01' }).includes('Do B1 em diante, fale quase tudo em espanhol'));
});
test('escuta pede história e @historia', () => {
  const t = Pr.instrucoes({ ...base, bloco: 'escuta' });
  assert.ok(t.includes('@historia') && t.includes('80 a 150 palavras') && t.includes('5%'));
});
test('fechamento pede tarefa, avanço e cita séries', () => {
  const t = Pr.instrucoes({ ...base, bloco: 'fechamento', tarefasRecentes: ['serie'] });
  for (const s of ['@tarefa', '@avanca', '@resumo', 'La casa de papel', 'Pablo Alborán']) assert.ok(t.includes(s), s);
});
test('séries famosas, em qualquer nível', () => {
  for (const unidadeId of ['a1-02', 'b1-01']) {
    const t = Pr.instrucoes({ ...base, bloco: 'fechamento', unidadeId });
    for (const s of ['La casa de papel', 'Vis a vis', 'Élite', 'Las chicas del cable']) assert.ok(t.includes(s), `${unidadeId}: ${s}`);
    for (const s of ['Paquita Salas', 'Valeria']) assert.ok(!t.includes(s), `${unidadeId}: sem ${s}`);
  }
});
test('diagnóstico', () => {
  const t = Pr.instrucoes({ ...base, tipo: 'diagnostico', bloco: 'conversa', unidadeId: null, minutos: 15 });
  assert.ok(t.includes('Converse para descobrir em que unidade cada um começa.') && t.includes('a2-01'));
});
test('mensagens', () => {
  assert.strictEqual(Pr.mensagemAluno('Victor', 'hola'), '[Victor responde]: hola');
  assert.strictEqual(Pr.abrirBloco('nova'), '[Comece o bloco: coisa nova]');
  assert.strictEqual(Pr.BLOCOS.normal.reduce((s, b) => s + b[1], 0), 20);
  assert.deepStrictEqual([Pr.tierDe('diagnostico'), Pr.tierDe('normal')], ['complex', 'default']);
});
test('espanhol nunca numa linha @pt; « » só para espanhol', () => {
  const t = Pr.instrucoes(base);
  assert.ok(t.includes('Cada frase em espanhol vai numa linha @es, nunca numa linha @pt'));
  assert.ok(t.includes('@pt Em espanhol, o nosso "e" vira «y».'));
  for (const s of ['«portunhol»', '«consigo']) assert.ok(!t.includes(s), s);
});
