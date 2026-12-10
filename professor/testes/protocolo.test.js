const test = require('node:test'); const assert = require('node:assert');
const P = require('../protocolo.js');
const AL = [{ id: 'v', nome: 'Victor' }, { id: 'm', nome: 'Márcia' }];
test('lê falas e vez', () => {
  const r = P.lerResposta('@pt Vamos lá.\n@es ¿Qué tal, Victor?\n@vez victor', AL);
  assert.deepStrictEqual(r.falas, [{ idioma: 'pt-BR', texto: 'Vamos lá.' }, { idioma: 'es', texto: '¿Qué tal, Victor?' }]);
  assert.deepStrictEqual([r.vez, r.espera, r.fim], ['v', true, false]);
});
test('avaliações com nome sem acento e tipo desconhecido', () => {
  const r = P.lerResposta('@certo Marcia | buenos días\n@erro Victor | tempo | tengo hambre | tenemos hambre | nós = tenemos\n@novo todos | el móvil | o celular', AL);
  assert.deepStrictEqual(r.certos, [{ aluno: 'm', es: 'buenos días' }]);
  assert.deepStrictEqual(r.erros, [{ aluno: 'v', tipo: 'outro', disse: 'tengo hambre', certo: 'tenemos hambre', nota: 'nós = tenemos' }]);
  assert.deepStrictEqual(r.novos, [{ aluno: 'todos', es: 'el móvil', pt: 'o celular' }]);
});
test('nome desconhecido é ignorado', () => {
  const r = P.lerResposta('@certo Pedro | hola\n@vez Pedro', AL);
  assert.deepStrictEqual([r.certos, r.vez], [[], null]);
});
test('etiqueta desconhecida é ignorada', () => {
  const r = P.lerResposta('@espera sim\n@es Hola.', AL);
  assert.deepStrictEqual(r.falas, [{ idioma: 'es', texto: 'Hola.' }]);
});
test('resposta sem etiquetas vira fala em português', () => {
  const r = P.lerResposta('**Muito bem!** Agora\nvamos para a próxima.', AL);
  assert.deepStrictEqual(r.falas, [{ idioma: 'pt-BR', texto: 'Muito bem! Agora vamos para a próxima.' }]);
  assert.deepStrictEqual([r.vez, r.espera], [null, true]);
});
test('fechamento', () => {
  const r = P.lerResposta('@resumo Hoje: saludos.\n@tarefa serie | Ver 15 min de Valeria\n@avanca Victor | sim\n@avanca Márcia | nao\n@fim', AL);
  assert.deepStrictEqual([r.resumo, r.tarefa, r.avanca, r.fim, r.espera], ['Hoje: saludos.', { tipo: 'serie', texto: 'Ver 15 min de Valeria' }, { v: true, m: false }, true, false]);
});
test('diagnóstico e checagem', () => {
  const r = P.lerResposta('@nivel Victor | a1-05\n@checagem Márcia | passou | falou bem', AL);
  assert.deepStrictEqual([r.nivel, r.checagem], [{ v: 'a1-05' }, { m: { resultado: 'passou', comentario: 'falou bem' } }]);
});
test('falasCompletas só pega linhas terminadas', () => {
  assert.deepStrictEqual(P.falasCompletas('@pt Olá.\n@es ¿Qué'), [{ idioma: 'pt-BR', texto: 'Olá.' }]);
});
test('nível com o título da unidade junto fica só com o id', () => {
  const r = P.lerResposta('@nivel Victor | a1-03 Números y datos\n@nivel Márcia | Unidade A2-01 (Lo que he hecho hoy)', AL);
  assert.deepStrictEqual(r.nivel, { v: 'a1-03', m: 'a2-01' });
});
