// Claude falso para o teste de ponta a ponta: sample com roteiro, tts e dictation que registram tudo, db falso que sobrevive ao recarregar.
// Carregado antes da página (addInitScript), depois de db-falso.js.
(function () {
  const db = window.criarDbFalso({ guardar: window.sessionStorage });
  window.__db = db;
  window.__roteiro = [];
  window.__chamadas = [];
  window.__falhar = null;
  window.__log = [];
  window.__falas = [];
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));

  async function sample(input, opts = {}) {
    window.__chamadas.push(JSON.parse(JSON.stringify(input)));
    if (window.__falhar) {
      const code = window.__falhar;
      window.__falhar = null;
      await espera(10);
      throw { code, message: code };
    }
    let item = window.__roteiro.shift();
    if (item === undefined) item = '@es Sigue.\n@vez todos';
    const partes = typeof item === 'string' ? [item] : item.partes;
    let texto = '';
    for (let i = 0; i < partes.length; i++) {
      if (i > 0) await espera(50);
      texto += partes[i];
      window.__log.push(['parte', i]);
      if (opts.onText) opts.onText({ text: texto, delta: partes[i] });
    }
    await espera(10);
    return { text: texto, truncated: false };
  }

  const registrar = (l) => {
    const ls = Array.isArray(l) ? l : [{ text: String(l) }];
    for (const x of ls) { window.__falas.push(x); window.__log.push(['fala', x.text]); }
  };
  const tts = {
    speak: async (l) => { registrar(l); await espera(5); },
    add: async (l) => { registrar(l); await espera(5); },
    stop() {}, pause() {}, resume() {}, setRate() {}, onState() {}, onLine() {}, onPosition() {}
  };

  const ouvintes = { partial: [], final: [], state: [] };
  const dictation = {
    start: async () => { ouvintes.state.forEach((f) => f({ state: 'listening' })); },
    stop: async () => { ouvintes.state.forEach((f) => f({ state: 'idle', reason: 'stopped' })); },
    onPartial: (f) => { ouvintes.partial.push(f); },
    onFinal: (f) => { ouvintes.final.push(f); },
    onState: (f) => { ouvintes.state.push(f); }
  };
  window.__ditar = (texto) => ouvintes.final.forEach((f) => f({ text: texto }));

  const user = { id: async () => 'u1' };
  const desktop = { install: { state: async () => 'available', request: async () => { window.__log.push(['instalar']); } } };
  const caps = { sample, tts, dictation, db, user, desktop };
  // sessionStorage 'sem-tts' simula uma abertura em que a voz do Claude não está disponível.
  const semTts = (() => { try { return !!window.sessionStorage.getItem('sem-tts'); } catch (e) { return false; } })();
  // sessionStorage 'vozes-falsas' simula as vozes do Chrome; window.__faladasNavegador guarda [voz, texto] do que o navegador falou.
  const vozesFalsas = (() => { try { return !!window.sessionStorage.getItem('vozes-falsas'); } catch (e) { return false; } })();
  if (vozesFalsas) {
    window.__faladasNavegador = [];
    const vozes = [['Microsoft Pablo - Spanish (Spain)', 'es-ES'], ['Google español', 'es-ES'], ['Microsoft Helena - Spanish (Spain)', 'es-ES'],
      ['Google português do Brasil', 'pt-BR'], ['Microsoft Maria - Portuguese (Brazil)', 'pt-BR']].map(([name, lang]) => ({ name, lang }));
    window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
    const falso = { getVoices: () => vozes, addEventListener() {}, removeEventListener() {}, cancel() {},
      speak: (u) => { window.__faladasNavegador.push([u.voice ? u.voice.name : null, u.text]); setTimeout(() => u.onend && u.onend(), 5); } };
    Object.defineProperty(window, 'speechSynthesis', { value: falso, configurable: true });
  }
  window.claude = { use: async (nome) => { await espera(5); if (nome === 'tts' && semTts) return null; return caps[nome] || null; } };
})();
