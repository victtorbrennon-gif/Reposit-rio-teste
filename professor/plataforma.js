// Ligação com o Claude (sample), a voz (tts, ou a do navegador), o microfone (dictation), os dados (db) e o app de desktop.
// Cada capacidade pode faltar: o app funciona com o que houver.
(function () {
  const PRAZO_USE = 10000;

  function dividirFala(texto, max = 2000) {
    const t = String(texto || '').replace(/\s+/g, ' ').trim();
    if (t.length <= max) return t ? [t] : [];
    const frases = t.match(/[^.!?…]+[.!?…]+["»”')\]]*\s*|[^.!?…]+$/g) || [t];
    const partes = [];
    let atual = '';
    const empurrar = (s) => { if (s.trim()) partes.push(s.trim()); };
    for (const f of frases) {
      if (f.length > max) {
        empurrar(atual); atual = '';
        let resto = f;
        while (resto.length > max) {
          let corte = resto.lastIndexOf(' ', max);
          if (corte <= 0) corte = max;
          empurrar(resto.slice(0, corte));
          resto = resto.slice(corte);
        }
        atual = resto;
      } else if ((atual + f).length > max) {
        empurrar(atual); atual = f;
      } else {
        atual += f;
      }
    }
    empurrar(atual);
    return partes;
  }

  // Numa fala em português, o que está entre « » é espanhol e é lido com a voz em espanhol (o texto na tela não muda).
  function trechos(fala) {
    if (!fala || fala.idioma === 'es') return fala ? [fala] : [];
    const out = [];
    const empurrar = (texto, idioma) => { const t = texto.trim(); if (/[\p{L}\p{N}]/u.test(t)) out.push({ idioma, texto: t }); };
    let resto = String(fala.texto || '');
    let m;
    while ((m = resto.match(/«([^«»]+)»/))) {
      empurrar(resto.slice(0, m.index).replace(/[\s:;,—–-]+$/, ''), fala.idioma);
      empurrar(m[1], 'es');
      resto = resto.slice(m.index + m[0].length);
    }
    empurrar(resto, fala.idioma);
    return out;
  }

  const comPrazo = (p, ms) => new Promise((resolve) => {
    const t = setTimeout(() => resolve(null), ms);
    Promise.resolve(p).then((v) => { clearTimeout(t); resolve(v || null); }, () => { clearTimeout(t); resolve(null); });
  });

  // Entre as vozes do navegador da língua pedida, a mais natural e feminina: as vozes "Natural"/"Online" do Edge
  // (Elvira, Francisca), as do Google no Chrome e as femininas do Mac (Mónica, Luciana) passam na frente das robóticas.
  const NATURAL = /natural|neural|online|premium|enhanced|aprimorad|mejorad/i;
  const FEMININA = /elvira|ximena|luc[ií]a|m[óo]nica|marisol|paloma|laura|helena|abril|elena|esperanza|irene|sara|estrella|vera|francisca|thalita|luciana|maria|vit[óo]ria|leila|yara|brenda|giovanna|fernanda|manuela|raquel|camila|paulina|female|mujer|feminina/i;
  const MASCULINA = /pablo|alvaro|álvaro|jorge|antonio|daniel|diego|ra[uú]l|felipe|f[áa]bio|ricardo|julio|arnau|dar[ií]o|elias|nicolau|valerio|donato|humberto|leonardo|juan|carlos|(?<!fe)male\b|hombre|masculina/i;
  const familia = (nome) => String(nome || '').trim().split(/\s+/)[0].toLowerCase();
  // nome: a voz que os alunos escolheram (se existir nesta língua). parecida: no português, prefere a mesma família da voz de espanhol.
  function melhorVoz(vozes, lang, { nome: escolhida, parecida } = {}) {
    const alvo = String(lang).toLowerCase();
    const base = alvo.slice(0, 2);
    const daLingua = (v) => String(v.lang || '').toLowerCase().startsWith(base);
    if (escolhida) {
      const v = (vozes || []).find((x) => x.name === escolhida && daLingua(x));
      if (v) return v;
    }
    const nota = (v) => {
      const nome = v.name || '';
      let n = String(v.lang).toLowerCase().replace('_', '-') === alvo ? 1 : 0;
      if (NATURAL.test(nome)) n += 4;
      if (/google/i.test(nome)) n += 3;
      if (FEMININA.test(nome)) n += 2;
      if (MASCULINA.test(nome)) n -= 2;
      if (/espeak/i.test(nome)) n -= 5;
      if (parecida && familia(nome) === familia(parecida)) n += 3;
      return n;
    };
    let melhor = null; let melhorNota = -Infinity;
    for (const v of vozes || []) {
      if (!daLingua(v)) continue;
      const n = nota(v);
      if (n > melhorNota) { melhor = v; melhorNota = n; }
    }
    return melhor;
  }
  function ordenarVozes(vozes, lang) {
    const resto = [...(vozes || [])];
    const ordem = [];
    for (let v = melhorVoz(resto, lang); v; v = melhorVoz(resto, lang)) { ordem.push(v); resto.splice(resto.indexOf(v), 1); }
    return ordem;
  }

  // Só na hora de falar: o «y» sozinho do espanhol soa "i", e algumas vozes o soletram ("ípsilon"). A tela mostra o texto original.
  function paraVoz(f) {
    if (f.idioma !== 'es') return f;
    return { ...f, texto: String(f.texto).replace(/(^|[^\p{L}\p{N}])([yY])(?![\p{L}\p{N}])/gu, (m, antes, y) => antes + (y === 'Y' ? 'I' : 'i')) };
  }

  async function criarPlataforma(claude = (typeof window !== 'undefined' ? window.claude : null), { prazoUse = PRAZO_USE } = {}) {
    const pode = claude && typeof claude.use === 'function';
    const inicio = Date.now();
    const pedidos = ['sample', 'tts', 'dictation', 'db', 'desktop'].map((nome) => (pode ? Promise.resolve(claude.use(nome)).catch(() => null) : Promise.resolve(null)));
    const [sample, ttsNaHora, dictation, db, desktop] = await Promise.all(pedidos.map((p) => comPrazo(p, prazoUse)));
    let tts = ttsNaHora;
    const synth = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null;
    const tem = { professor: !!sample, vozClaude: !!tts, microfone: !!dictation, dados: !!db };
    // A voz do Claude pode demorar mais que o prazo (no app de computador, por exemplo): se chegar depois, passa a ser usada.
    const vozClaude = { resultado: tts ? 'na hora' : (pode ? 'esperando' : 'indisponível'), ms: tts ? Date.now() - inicio : null };
    if (pode) {
      pedidos[1].then((t) => {
        if (tts) return;
        vozClaude.ms = Date.now() - inicio;
        if (t) { tts = t; tem.vozClaude = true; vozClaude.resultado = 'chegou depois'; } else vozClaude.resultado = 'indisponível';
      });
      if (!tts) await Promise.race([pedidos[1], Promise.resolve()]).then(() => new Promise((r) => setTimeout(r, 0)));
    }

    async function perguntar(mensagens, { aoTexto, tier } = {}) {
      if (!sample) throw Object.assign(new Error('Sem professor'), { code: 'not_granted' });
      try {
        const opcoes = { onText: ({ text }) => { if (aoTexto) aoTexto(text); }, cache: false };
        if (tier) opcoes.modelTier = tier;
        const r = await sample(mensagens, opcoes);
        return r && typeof r === 'object' ? String(r.text || '') : String(r || '');
      } catch (e) {
        const code = e && (e.code === 'rate_limited' || e.code === 'not_granted') ? e.code : 'erro';
        throw Object.assign(new Error((e && e.message) || code), { code });
      }
    }

    const ritmo = (v) => Math.min(1.5, Math.max(0.7, Number(v) || 1));

    function linhas(falas, { voz, velocidade } = {}) {
      return falas.flatMap(trechos).map(paraVoz).flatMap((f) => dividirFala(f.texto).map((text) => {
        const l = { text, language: f.idioma === 'es' ? 'es' : 'pt-BR' };
        if (voz) l.voice = voz;
        l.rate = ritmo(velocidade);
        return l;
      }));
    }

    const todas = () => (synth ? synth.getVoices() || [] : []);
    function vozesPara(vozEs) {
      const es = melhorVoz(todas(), 'es-ES', { nome: vozEs });
      const pt = melhorVoz(todas(), 'pt-BR', { parecida: es && es.name });
      return { es, pt };
    }

    // O Chrome carrega a lista de vozes depois: perguntar cedo dá lista vazia e cai na voz padrão (a robótica).
    let listaPronta = null;
    let paradas = 0;
    function vozesProntas() {
      if (!synth) return Promise.resolve();
      if ((synth.getVoices() || []).length) return Promise.resolve();
      if (!listaPronta) {
        listaPronta = new Promise((resolve) => {
          const pronto = () => { clearTimeout(t); if (synth.removeEventListener) synth.removeEventListener('voiceschanged', pronto); listaPronta = null; resolve(); };
          const t = setTimeout(pronto, 2000);
          if (synth.addEventListener) synth.addEventListener('voiceschanged', pronto);
        });
      }
      return listaPronta;
    }
    vozesProntas();

    async function vozesDoNavegador({ vozEs } = {}) {
      await vozesProntas();
      const { es, pt } = vozesPara(vozEs);
      return { pt: pt ? pt.name : null, es: es ? es.name : null };
    }

    async function vozesDeEspanhol() {
      await vozesProntas();
      return ordenarVozes(todas(), 'es-ES').map((v) => v.name);
    }

    async function enfileirarNavegador(falas, { velocidade, vozEs } = {}) {
      if (!synth) return;
      const vez = paradas;
      await vozesProntas();
      if (vez !== paradas) return;
      const escolhidas = vozesPara(vozEs);
      let ultima = null;
      for (const f of falas.flatMap(trechos).map(paraVoz)) {
        const lang = f.idioma === 'es' ? 'es-ES' : 'pt-BR';
        for (const parte of dividirFala(f.texto)) {
          const u = new SpeechSynthesisUtterance(parte);
          u.lang = lang;
          const v = f.idioma === 'es' ? escolhidas.es : escolhidas.pt;
          if (v) u.voice = v;
          u.rate = ritmo(velocidade);
          synth.speak(u);
          ultima = u;
        }
      }
      if (!ultima) return Promise.resolve();
      return new Promise((resolve) => { ultima.onend = resolve; ultima.onerror = resolve; });
    }

    // O último erro da voz do Claude (código), para o diagnóstico de Ajustes.
    let ultimoErroVoz = null;
    const anotarErro = (e) => { ultimoErroVoz = (e && (e.code || e.message)) || 'erro'; };
    async function listaDeVozes() {
      await vozesProntas();
      return todas().map((v) => ({ nome: v.name, lang: v.lang, local: v.localService !== false }));
    }

    const usarClaude = (opcoes) => tts && tem.vozClaude && !(opcoes && opcoes.navegador);

    async function falar(falas, opcoes = {}) {
      if (!falas || !falas.length) return;
      if (usarClaude(opcoes)) {
        try { await tts.speak(linhas(falas, opcoes)); ultimoErroVoz = null; return; } catch (e) {
          anotarErro(e);
          if (e && e.code === 'not_granted') { tem.vozClaude = false; return enfileirarNavegador(falas, opcoes); }
          return;
        }
      }
      return enfileirarNavegador(falas, opcoes);
    }

    function adicionarFala(fala, opcoes = {}) {
      if (!fala) return Promise.resolve();
      if (usarClaude(opcoes)) {
        return Promise.resolve(tts.add(linhas([fala], opcoes))).catch((e) => {
          anotarErro(e);
          if (e && e.code === 'not_granted') { tem.vozClaude = false; return enfileirarNavegador([fala], opcoes); }
        });
      }
      return enfileirarNavegador([fala], opcoes);
    }

    function pararFala() {
      paradas++;
      try { if (tts) tts.stop(); } catch (e) { /* nada tocando */ }
      try { if (synth) synth.cancel(); } catch (e) { /* idem */ }
    }

    let maos = {};
    let registrado = false;
    let ligado = false;
    function ouvir(handlers = {}) {
      if (!dictation || !tem.microfone) return Promise.reject(Object.assign(new Error('Sem microfone'), { code: 'not_granted' }));
      maos = handlers;
      if (!registrado) {
        registrado = true;
        dictation.onPartial(({ text }) => { if (maos.aoParcial) maos.aoParcial(text); });
        dictation.onFinal(({ text }) => { if (maos.aoFinal) maos.aoFinal(text); });
        dictation.onState(({ state, reason }) => { ligado = state === 'listening'; if (maos.aoEstado) maos.aoEstado(state, reason); });
      }
      ligado = true;
      return Promise.resolve(dictation.start()).catch((e) => {
        ligado = false;
        if (e && e.code === 'not_granted') tem.microfone = false;
        throw e;
      });
    }

    async function pararOuvir() {
      if (!dictation || !ligado) return;
      ligado = false;
      try { await dictation.stop(); } catch (e) { /* já parado */ }
    }

    async function estadoDesktop() {
      try { return desktop && desktop.install ? await desktop.install.state() : null; } catch (e) { return null; }
    }
    async function instalar() {
      if (!desktop || !desktop.install) return;
      const estado = await estadoDesktop();
      if (estado === 'installed' && desktop.install.open) return desktop.install.open();
      return desktop.install.request();
    }

    return { tem, db, perguntar, falar, adicionarFala, pararFala, vozesDoNavegador, vozesDeEspanhol, listaDeVozes, erroDaVoz: () => ultimoErroVoz, estadoVozClaude: () => ({ ...vozClaude }), ouvir, pararOuvir, desktop: estadoDesktop, instalar };
  }

  const Plataforma = { dividirFala, melhorVoz, criarPlataforma };
  if (typeof module === 'object' && module.exports) module.exports = Plataforma; else window.Plataforma = Plataforma;
})();
