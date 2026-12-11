const test = require('node:test'); const assert = require('node:assert');
const Pl = require('../plataforma.js');
test('dividirFala respeita 2000 e corta em fim de frase', () => {
  const partes = Pl.dividirFala('Hola, ¿qué tal estáis hoy? '.repeat(150));
  assert.ok(partes.length >= 2 && partes.every((p) => p.length <= 2000));
  assert.ok(partes.every((p) => /[?.!…]$/.test(p.trim())));
  assert.deepStrictEqual(Pl.dividirFala('curta'), ['curta']);
});
test('criarPlataforma sem claude: tudo desligado', async () => {
  const p = await Pl.criarPlataforma(null);
  assert.deepStrictEqual(p.tem, { professor: false, vozClaude: false, microfone: false, dados: false });
});
test('perguntar repassa streaming e código de erro', async () => {
  const sample = async (m, o) => { o.onText({ text: '@pt Oi' }); return { text: '@pt Oi\n', truncated: false }; };
  const p = await Pl.criarPlataforma({ use: async (n) => (n === 'sample' ? sample : null) });
  let visto = ''; assert.strictEqual(await p.perguntar([{ role: 'user', content: 'x' }], { aoTexto: (t) => { visto = t; } }), '@pt Oi\n');
  assert.strictEqual(visto, '@pt Oi');
  const ruim = await Pl.criarPlataforma({ use: async (n) => (n === 'sample' ? async () => { throw { code: 'rate_limited' }; } : null) });
  await assert.rejects(ruim.perguntar([], {}), { code: 'rate_limited' });
});
test('falar manda linhas com idioma, voz e ritmo', async () => {
  const ditas = []; const tts = { speak: async (l) => { ditas.push(l); }, add: async () => {}, stop() {}, onState() {} };
  const p = await Pl.criarPlataforma({ use: async (n) => (n === 'tts' ? tts : null) });
  await p.falar([{ idioma: 'es', texto: 'Hola.' }, { idioma: 'pt-BR', texto: 'Oi.' }], { voz: 'airy', velocidade: 0.9, navegador: false });
  assert.deepStrictEqual(ditas[0], [{ text: 'Hola.', language: 'es', voice: 'airy', rate: 0.9 }, { text: 'Oi.', language: 'pt-BR', voice: 'airy', rate: 0.9 }]);
});
test('espanhol entre «» numa fala em português é lido em espanhol', async () => {
  const ditas = []; const tts = { speak: async (l) => { ditas.push(l); }, add: async (l) => { ditas.push(l); }, stop() {}, onState() {} };
  const p = await Pl.criarPlataforma({ use: async (n) => (n === 'tts' ? tts : null) });
  await p.adicionarFala({ idioma: 'pt-BR', texto: 'Em espanhol, o nosso "e" vira «y»: «Brennon y Rarissa».' }, { voz: 'airy', velocidade: 1 });
  assert.deepStrictEqual(ditas[0].map((l) => [l.language, l.text]), [['pt-BR', 'Em espanhol, o nosso "e" vira'], ['es', 'i'], ['es', 'Brennon i Rarissa']]);
  await p.falar([{ idioma: 'es', texto: '«Me llamo Ana», dice ella.' }], {});
  assert.deepStrictEqual(ditas[1].map((l) => [l.language, l.text]), [['es', '«Me llamo Ana», dice ella.']]);
});
test('melhorVoz escolhe a voz mais natural e feminina da língua', () => {
  const v = (name, lang, localService = true) => ({ name, lang, localService });
  const edge = [v('Microsoft Pablo - Spanish (Spain)', 'es-ES'), v('Microsoft Helena - Spanish (Spain)', 'es-ES'),
    v('Microsoft Alvaro Online (Natural) - Spanish (Spain)', 'es-ES', false), v('Microsoft Elvira Online (Natural) - Spanish (Spain)', 'es-ES', false),
    v('Microsoft Daniel - Portuguese (Brazil)', 'pt-BR'), v('Microsoft Maria - Portuguese (Brazil)', 'pt-BR'),
    v('Microsoft Antonio Online (Natural) - Portuguese (Brazil)', 'pt-BR', false), v('Microsoft Francisca Online (Natural) - Portuguese (Brazil)', 'pt-BR', false)];
  assert.match(Pl.melhorVoz(edge, 'es-ES').name, /Elvira/);
  assert.match(Pl.melhorVoz(edge, 'pt-BR').name, /Francisca/);
  const chrome = [v('Google español de Estados Unidos', 'es-US', false), v('Google español', 'es-ES', false), v('Google português do Brasil', 'pt-BR', false)];
  assert.strictEqual(Pl.melhorVoz(chrome, 'es-ES').name, 'Google español');
  assert.strictEqual(Pl.melhorVoz([v('Jorge', 'es-ES'), v('Mónica', 'es-ES')], 'es-ES').name, 'Mónica');
  assert.strictEqual(Pl.melhorVoz([v('eSpeak Spanish', 'es'), v('Paulina', 'es-MX')], 'es-ES').name, 'Paulina');
  assert.strictEqual(Pl.melhorVoz([v('Google US English', 'en-US')], 'es-ES'), null);
  assert.strictEqual(Pl.melhorVoz([], 'pt-BR'), null);
});
test('o «y» sozinho em espanhol é falado como "i", nunca soletrado', async () => {
  const ditas = []; const tts = { speak: async (l) => { ditas.push(l); }, add: async (l) => { ditas.push(l); }, stop() {}, onState() {} };
  const p = await Pl.criarPlataforma({ use: async (n) => (n === 'tts' ? tts : null) });
  await p.falar([{ idioma: 'es', texto: '¿Y viste también «La casa de papel»? Yo entreno y voy, muy bien. Hoy y mañana… y.' }], { voz: 'buttery' });
  assert.deepStrictEqual(ditas[0].map((l) => l.text), ['¿I viste también «La casa de papel»? Yo entreno i voy, muy bien. Hoy i mañana… i.']);
  await p.falar([{ idioma: 'pt-BR', texto: 'Eu e você.' }], { voz: 'buttery' });
  assert.deepStrictEqual(ditas[1].map((l) => l.text), ['Eu e você.']);
});
test('voz do navegador espera a lista de vozes do Chrome carregar', async () => {
  const ouvintes = []; let vozes = []; const faladas = [];
  globalThis.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  globalThis.speechSynthesis = {
    getVoices: () => vozes,
    addEventListener: (ev, fn) => { if (ev === 'voiceschanged') ouvintes.push(fn); },
    removeEventListener() {},
    speak: (u) => { faladas.push(u); setTimeout(() => u.onend && u.onend(), 0); },
    cancel() {},
  };
  try {
    const p = await Pl.criarPlataforma(null);
    setTimeout(() => {
      vozes = [{ name: 'Microsoft Helena - Spanish (Spain)', lang: 'es-ES' }, { name: 'Google español', lang: 'es-ES' }, { name: 'Google português do Brasil', lang: 'pt-BR' }];
      ouvintes.forEach((f) => f());
    }, 50);
    await p.falar([{ idioma: 'es', texto: 'Hola.' }], { navegador: true });
    assert.strictEqual(faladas[0].voice && faladas[0].voice.name, 'Google español');
    assert.deepStrictEqual(await p.vozesDoNavegador(), { pt: 'Google português do Brasil', es: 'Google español' });
  } finally { delete globalThis.speechSynthesis; delete globalThis.SpeechSynthesisUtterance; }
});
test('parar a fala enquanto espera as vozes não deixa a fala começar depois', async () => {
  const ouvintes = []; let vozes = []; const faladas = [];
  globalThis.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  globalThis.speechSynthesis = { getVoices: () => vozes, addEventListener: (ev, fn) => ouvintes.push(fn), removeEventListener() {}, speak: (u) => faladas.push(u), cancel() {} };
  try {
    const p = await Pl.criarPlataforma(null);
    const fala = p.falar([{ idioma: 'es', texto: 'Hola.' }], { navegador: true });
    p.pararFala();
    vozes = [{ name: 'Google español', lang: 'es-ES' }]; ouvintes.forEach((f) => f());
    await fala;
    assert.strictEqual(faladas.length, 0);
  } finally { delete globalThis.speechSynthesis; delete globalThis.SpeechSynthesisUtterance; }
});
test('melhorVoz usa a voz escolhida pelo nome e, no português, prefere a mesma família', () => {
  const v = (name, lang) => ({ name, lang });
  const vozes = [v('Google español', 'es-ES'), v('Microsoft Helena - Spanish (Spain)', 'es-ES'), v('Microsoft Laura - Spanish (Spain)', 'es-ES'),
    v('Google português do Brasil', 'pt-BR'), v('Microsoft Maria - Portuguese (Brazil)', 'pt-BR')];
  assert.strictEqual(Pl.melhorVoz(vozes, 'es-ES', { nome: 'Microsoft Laura - Spanish (Spain)' }).name, 'Microsoft Laura - Spanish (Spain)');
  assert.strictEqual(Pl.melhorVoz(vozes, 'es-ES', { nome: 'Voz que sumiu' }).name, 'Google español');
  assert.strictEqual(Pl.melhorVoz(vozes, 'es-ES', { nome: 'Google português do Brasil' }).name, 'Google español');
  assert.strictEqual(Pl.melhorVoz(vozes, 'pt-BR', { parecida: 'Microsoft Laura - Spanish (Spain)' }).name, 'Microsoft Maria - Portuguese (Brazil)');
  assert.strictEqual(Pl.melhorVoz(vozes, 'pt-BR', { parecida: 'Google español' }).name, 'Google português do Brasil');
});
test('listar vozes de espanhol, da mais natural para a menos, e falar com a escolhida', async () => {
  const faladas = [];
  const vozes = [{ name: 'Microsoft Pablo - Spanish (Spain)', lang: 'es-ES' }, { name: 'Google español', lang: 'es-ES' },
    { name: 'Microsoft Helena - Spanish (Spain)', lang: 'es-ES' }, { name: 'Google português do Brasil', lang: 'pt-BR' }, { name: 'Microsoft Maria - Portuguese (Brazil)', lang: 'pt-BR' }];
  globalThis.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  globalThis.speechSynthesis = { getVoices: () => vozes, addEventListener() {}, removeEventListener() {}, speak: (u) => { faladas.push(u); setTimeout(() => u.onend && u.onend(), 0); }, cancel() {} };
  try {
    const p = await Pl.criarPlataforma(null);
    assert.deepStrictEqual(await p.vozesDeEspanhol(), ['Google español', 'Microsoft Helena - Spanish (Spain)', 'Microsoft Pablo - Spanish (Spain)']);
    await p.falar([{ idioma: 'pt-BR', texto: 'Oi.' }, { idioma: 'es', texto: 'Hola.' }], { navegador: true, vozEs: 'Microsoft Helena - Spanish (Spain)' });
    assert.deepStrictEqual(faladas.map((u) => u.voice.name), ['Microsoft Maria - Portuguese (Brazil)', 'Microsoft Helena - Spanish (Spain)']);
    assert.deepStrictEqual(await p.vozesDoNavegador({ vozEs: 'Microsoft Helena - Spanish (Spain)' }), { pt: 'Microsoft Maria - Portuguese (Brazil)', es: 'Microsoft Helena - Spanish (Spain)' });
  } finally { delete globalThis.speechSynthesis; delete globalThis.SpeechSynthesisUtterance; }
});
test('voz do Claude que chega depois do prazo ainda é usada, e o tempo fica anotado', async () => {
  const ditas = []; const tts = { speak: async (l) => { ditas.push(l); }, add: async (l) => { ditas.push(l); }, stop() {}, onState() {} };
  const atraso = (v, ms) => new Promise((r) => setTimeout(() => r(v), ms));
  const p = await Pl.criarPlataforma({ use: (n) => (n === 'tts' ? atraso(tts, 60) : Promise.resolve(null)) }, { prazoUse: 20 });
  assert.strictEqual(p.tem.vozClaude, false);
  assert.strictEqual(p.estadoVozClaude().resultado, 'esperando');
  await atraso(null, 80);
  assert.strictEqual(p.tem.vozClaude, true);
  assert.strictEqual(p.estadoVozClaude().resultado, 'chegou depois');
  assert.ok(p.estadoVozClaude().ms >= 50);
  await p.falar([{ idioma: 'es', texto: 'Hola.' }], { voz: 'buttery' });
  assert.strictEqual(ditas.length, 1);
  const q = await Pl.criarPlataforma({ use: (n) => Promise.resolve(n === 'tts' ? null : null) }, { prazoUse: 20 });
  assert.strictEqual(q.estadoVozClaude().resultado, 'indisponível');
});
