'use strict';
// Passaporte: aulas de espanhol e inglês para quem fala português.
// Tudo fica salvo no aparelho (localStorage). Conteúdo das aulas em curso.js.
{
  const KEY = 'passaporte-v1';
  const LANG = {
    es: { nome: 'Espanhol', curto: 'ES', vozes: ['es-es', 'es'], rec: 'es-ES' }, // espanhol da Espanha
    en: { nome: 'Inglês', curto: 'EN', vozes: ['en-us', 'en-gb', 'en'], rec: 'en-US' },
  };
  const COL = { es: 1, en: 2 }; // coluna do idioma em palavras/frases (0 = português)
  const METAS = [{ min: 5, xp: 20 }, { min: 10, xp: 40 }, { min: 20, xp: 80 }];
  const INICIOS = { zero: 'Do zero', pouco: 'Sei o básico', viro: 'Já me viro' };

  // ---------- utilidades ----------
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Math.random().toString(36).slice(2, 10);
  const dataStr = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const hoje = () => dataStr(new Date());
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const alts = (s) => String(s).split('~');
  const primeira = (s) => alts(s)[0];
  const dataBR = (s) => s ? s.split('-').reverse().join('/') : '';

  const ICON = {
    som: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a4.5 4.5 0 0 1 0 7M18.5 6a8 8 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    fogo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-4-1-6 1-9.5z" fill="currentColor"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    cadeado: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="currentColor" stroke-width="2" fill="none"/></svg>',
  };

  // ---------- comparação de respostas ----------
  const CONTR = {
    "i'm": 'i am', "you're": 'you are', "he's": 'he is', "she's": 'she is', "it's": 'it is', "we're": 'we are',
    "they're": 'they are', "that's": 'that is', "what's": 'what is', "where's": 'where is', "who's": 'who is',
    "there's": 'there is', "let's": 'let us', "i'll": 'i will', "you'll": 'you will', "we'll": 'we will',
    "he'll": 'he will', "she'll": 'she will', "they'll": 'they will', "i'd": 'i would', "you'd": 'you would',
    "we'd": 'we would', "i've": 'i have', "we've": 'we have', "you've": 'you have', "don't": 'do not',
    "doesn't": 'does not', "didn't": 'did not', "isn't": 'is not', "aren't": 'are not', "wasn't": 'was not',
    "weren't": 'were not', "can't": 'can not', "won't": 'will not', "couldn't": 'could not',
    "shouldn't": 'should not', "haven't": 'have not', "wouldn't": 'would not',
  };
  const semAcento = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
  const basico = (s) => String(s).normalize('NFC').toLowerCase().replace(/[’‘`´]/g, "'")
    .replace(/[¿¡?!.,;:"“”«»()…\-–—]/g, ' ').replace(/\s+/g, ' ').trim();
  function normFrase(s, lang, comAcento = false) {
    let t = basico(s);
    if (lang === 'en') t = t.split(' ').map((w) => CONTR[w] || w).join(' ').replace(/\bcannot\b/g, 'can not');
    t = t.replace(/'/g, '');
    return comAcento ? t : semAcento(t);
  }
  // Chave de uma palavra solta (digitação palavra por palavra): sem acento, pontuação nem apóstrofo.
  const chaveP = (w) => semAcento(basico(w)).replace(/['\s]/g, '');
  function lev(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  }
  function conferir(resp, alvo, lang, estrito = false) {
    const r = normFrase(resp, lang);
    if (!r) return { ok: false };
    const ra = normFrase(resp, lang, true);
    const opcoes = alts(alvo);
    for (const a of opcoes) {
      if (normFrase(a, lang) === r) {
        return { ok: true, nota: normFrase(a, lang, true) === ra ? '' : `Atenção aos acentos: ${a}` };
      }
    }
    if (!estrito) {
      for (const a of opcoes) {
        const n = normFrase(a, lang); const d = lev(n, r);
        // Aceita erro de digitação pequeno (uma letra), sem deixar passar outra palavra parecida.
        if ((n.length >= 6 && d <= 1) || (n.length >= 25 && d <= 2)) return { ok: true, nota: `Quase perfeito! O certo é: ${a}` };
      }
    }
    return { ok: false };
  }
  function semelhanca(ouvidos, alvo, lang) {
    let melhor = 0;
    for (const a of alts(alvo)) {
      const alvoP = normFrase(a, lang).split(' ').filter(Boolean);
      for (const o of ouvidos) {
        const ditas = normFrase(o, lang).split(' ');
        const resto = ditas.slice(); let achou = 0;
        for (const w of alvoP) { const i = resto.indexOf(w); if (i >= 0) { achou++; resto.splice(i, 1); } }
        melhor = Math.max(melhor, alvoP.length ? achou / alvoP.length : 0);
      }
    }
    return melhor;
  }

  // ---------- curso ----------
  const LICOES = [];
  NIVEIS.forEach((n) => (n.licoes || []).forEach((l) => { l.nivel = n; LICOES.push(l); }));
  const licaoPorId = (id) => LICOES.find((l) => l.id === id);
  function itemPorChave(key, lang) {
    const [lid, k] = key.split(':');
    const l = licaoPorId(lid); if (!l || !k) return null;
    const frase = k[0] === 'f';
    const row = (frase ? l.frases : l.palavras)[+k.slice(1)];
    return row ? { key, pt: row[0], alvo: row[COL[lang]], frase, lic: lid } : null;
  }
  const itensDaLicao = (l, lang, tipo) => (tipo === 'f' ? l.frases : l.palavras).map((_, k) => itemPorChave(`${l.id}:${tipo}${k}`, lang));

  // ---------- estado ----------
  function carregar() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (d && Array.isArray(d.perfis)) return { v: 1, perfis: [], musicas: [], atual: null, ...d };
    } catch (e) { /* sem armazenamento */ }
    return { v: 1, perfis: [], musicas: [], atual: null };
  }
  let S = carregar();
  function salvar() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { aviso('Não consegui salvar neste navegador.'); } }
  const perfil = () => S.perfis.find((p) => p.id === S.atual) || null;
  function curso(p) {
    p.cursos = p.cursos || {};
    if (!p.cursos[p.idioma]) p.cursos[p.idioma] = { licoes: {}, itens: {} };
    return p.cursos[p.idioma];
  }
  function ganharXP(p, xp) { p.xp = (p.xp || 0) + xp; p.dias = p.dias || {}; p.dias[hoje()] = (p.dias[hoje()] || 0) + xp; }
  function sequencia(p) {
    const d = new Date(); let n = 0; const dias = p.dias || {};
    if (!(dias[dataStr(d)] > 0)) d.setDate(d.getDate() - 1);
    while (dias[dataStr(d)] > 0) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function atualizarItem(key, ok) {
    const c = curso(perfil());
    const it = c.itens[key] || { f: 0, e: 0 };
    if (ok) it.f = Math.min(5, it.f + 1); else { it.f = 0; it.e++; }
    it.v = hoje(); c.itens[key] = it;
  }
  function liberada(p, l) {
    const c = curso(p);
    if (c.licoes[l.id]) return true;
    const i = LICOES.indexOf(l);
    if (i === 0 || c.licoes[LICOES[i - 1].id]) return true;
    if (p.inicio === 'pouco' && l.nivel.id === 'a1') return true;
    if (p.inicio === 'viro' && (l.nivel.id === 'a1' || l.nivel.id === 'a2')) return true;
    return false;
  }
  const proximaLicao = (p) => LICOES.find((l) => !curso(p).licoes[l.id] && liberada(p, l)) || null;
  function proporcaoDigitacao(p) {
    if (p.digitacao === 'tudo') return 1;
    if (p.digitacao === 'parte') return 0.5;
    return p.ajuste > 0 ? 1 : p.ajuste < 0 ? 0.35 : 0.6;
  }

  // ---------- voz (falar) ----------
  let vozes = [];
  const temSintese = 'speechSynthesis' in window;
  function carregarVozes() { try { vozes = speechSynthesis.getVoices() || []; } catch (e) { vozes = []; } }
  if (temSintese) { carregarVozes(); try { speechSynthesis.addEventListener('voiceschanged', carregarVozes); } catch (e) { /* antigo */ } }
  function vozPara(lang) {
    for (const pref of LANG[lang].vozes) {
      const v = vozes.find((x) => x.lang && x.lang.replace('_', '-').toLowerCase().startsWith(pref));
      if (v) return v;
    }
    return null;
  }
  const temVoz = (lang) => temSintese && !!vozPara(lang);
  function falar(texto, lang, { lento = false, tom = 1, aoFim = null } = {}) {
    if (!temSintese) { if (aoFim) aoFim(); return; }
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(primeira(texto));
      const v = vozPara(lang);
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = LANG[lang].rec;
      const p = perfil();
      u.rate = (lento ? 0.6 : 0.92) * ((p && p.vel) || 1);
      u.pitch = tom;
      if (aoFim) { let feito = false; const f = () => { if (!feito) { feito = true; aoFim(); } }; u.onend = f; u.onerror = f; }
      speechSynthesis.speak(u);
    } catch (e) { if (aoFim) aoFim(); }
  }
  const pararVoz = () => { try { if (temSintese) speechSynthesis.cancel(); } catch (e) { /* nada */ } };

  // ---------- reconhecimento de fala ----------
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  function escutar(lang, cb) {
    let feito = false;
    const fim = (erro, textos) => { if (!feito) { feito = true; cb(erro, textos); } };
    try {
      const r = new Rec();
      r.lang = LANG[lang].rec; r.interimResults = false; r.maxAlternatives = 4;
      r.onresult = (e) => fim(null, [...e.results[0]].map((a) => a.transcript));
      r.onerror = (e) => fim(e.error || 'erro');
      r.onend = () => fim('no-speech');
      r.start();
      return r;
    } catch (e) { fim('erro'); return null; }
  }

  // ---------- sons ----------
  let actx = null;
  function som(tipo) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const notas = tipo === 'ok' ? [660, 880] : tipo === 'fim' ? [523, 659, 784] : [200, 160];
      notas.forEach((f, i) => {
        const o = actx.createOscillator(); const g = actx.createGain();
        o.type = tipo === 'erro' ? 'square' : 'sine'; o.frequency.value = f;
        const t = actx.currentTime + i * 0.09;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(tipo === 'erro' ? 0.05 : 0.12, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + 0.2);
      });
    } catch (e) { /* sem áudio */ }
  }

  // ---------- avisos e folhas ----------
  let avisoTimer = null;
  function aviso(msg) {
    const a = $('#aviso'); a.textContent = msg; a.classList.add('on');
    clearTimeout(avisoTimer); avisoTimer = setTimeout(() => a.classList.remove('on'), 2600);
  }
  let acoesFolha = {};
  function folha(html, acoes = {}) {
    $('#folha-in').innerHTML = html; acoesFolha = acoes; $('#folha').hidden = false;
    const f = $('#folha-in [autofocus]') || $('#folha-in button'); if (f) setTimeout(() => f.focus(), 30);
  }
  function fecharFolha() { $('#folha').hidden = true; $('#folha-in').innerHTML = ''; acoesFolha = {}; }
  $('#folha').addEventListener('click', (e) => {
    if (e.target.id === 'folha') return fecharFolha();
    const b = e.target.closest('[data-acao]');
    if (b && acoesFolha[b.dataset.acao]) acoesFolha[b.dataset.acao](b);
  });
  function confirmar(titulo, texto, sim, rotuloSim = 'Sim') {
    folha(`<h3>${esc(titulo)}</h3><p class="muted">${esc(texto)}</p>
      <div class="linha-btns"><button class="btn sec" data-acao="nao">Voltar</button><button class="btn perigo" data-acao="sim">${esc(rotuloSim)}</button></div>`,
    { nao: fecharFolha, sim: () => { fecharFolha(); sim(); } });
  }
  async function copiar(texto) {
    try { await navigator.clipboard.writeText(texto); aviso('Copiado!'); return; } catch (e) { /* tenta o jeito antigo */ }
    const t = document.createElement('textarea'); t.value = texto; document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); aviso('Copiado!'); } catch (e) { aviso('Não deu para copiar. Selecione o texto e copie.'); }
    t.remove();
  }

  // ---------- instalar ----------
  let promptInstalar = null;
  const instalado = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); promptInstalar = e; if (tela.el.hidden) render(); });
  window.addEventListener('appinstalled', () => { promptInstalar = null; aviso('App instalado!'); render(); });
  async function instalar() {
    if (!promptInstalar) return;
    promptInstalar.prompt();
    try { await promptInstalar.userChoice; } catch (e) { /* nada */ }
    promptInstalar = null; render();
  }

  // ---------- tela cheia (aula, música) ----------
  const tela = { el: $('#tela'), corpo: $('#tela-corpo'), slot: $('#tela-slot'), pe: $('#tela-pe'), fb: $('#fb'), btn: $('#pe-btn'), aoFechar: null, acao: null, limpar: null, sessao: 0 };
  function abrirTela(slot, aoFechar) {
    tela.sessao++;
    tela.slot.innerHTML = slot; tela.aoFechar = aoFechar || fecharTela;
    tela.el.hidden = false; document.body.classList.add('travado'); window.scrollTo(0, 0);
    setPe({});
  }
  function fecharTela() {
    tela.sessao++;
    if (tela.limpar) { try { tela.limpar(); } catch (e) { /* nada */ } tela.limpar = null; }
    pararVoz(); modoSinc = null;
    tela.el.hidden = true; document.body.classList.remove('travado');
    tela.corpo.innerHTML = ''; aula = null; render();
  }
  $('#tela-fechar').addEventListener('click', () => tela.aoFechar && tela.aoFechar());
  function setPe({ btn = null, ativo = true, acao = null, fb = null }) {
    tela.acao = acao;
    tela.btn.hidden = !btn; tela.btn.textContent = btn || ''; tela.btn.disabled = !ativo;
    tela.pe.className = 'tela-pe' + (fb ? (fb.ok ? ' certo' : ' errado') : '');
    tela.pe.hidden = !btn && !fb;
    if (fb) {
      tela.fb.innerHTML = `<div class="fb-in"><b>${esc(fb.titulo)}</b>${fb.texto ? `<p>${esc(fb.texto)}</p>` : ''}${fb.sub ? `<p class="fb-sub">${esc(fb.sub)}</p>` : ''}</div>${fb.falar ? `<button class="som peq" data-fb-falar aria-label="Ouvir">${ICON.som}</button>` : ''}`;
      const b = $('[data-fb-falar]', tela.fb); if (b) b.onclick = () => falar(fb.falar, fb.lang);
    } else tela.fb.innerHTML = '';
  }
  tela.btn.addEventListener('click', () => { if (!tela.btn.disabled && tela.acao) tela.acao(); });
  const podeVerificar = (sim) => { tela.btn.disabled = !sim; };

  // ---------- montar aulas ----------
  function distratores(item, campo, lang, n = 3) {
    const certo = primeira(item[campo]).toLowerCase();
    const vistos = new Set([certo]); const out = [];
    const mesma = LICOES.find((l) => l.id === item.lic);
    const pool = [
      ...shuffle(mesma ? itensDaLicao(mesma, lang, item.frase ? 'f' : 'p') : []),
      ...shuffle(LICOES.flatMap((l) => itensDaLicao(l, lang, item.frase ? 'f' : 'p'))),
    ];
    for (const it of pool) {
      const t = primeira(it[campo]);
      if (!vistos.has(t.toLowerCase())) { vistos.add(t.toLowerCase()); out.push(t); }
      if (out.length >= n) break;
    }
    return out;
  }
  function montarLicao(l, p) {
    const lang = p.idioma;
    const pal = itensDaLicao(l, lang, 'p'); const fra = itensDaLicao(l, lang, 'f');
    const voz = temVoz(lang); const fala = !!Rec && p.fala !== false;
    const meio = Math.ceil(pal.length / 2);
    const g1 = pal.slice(0, meio); const g2 = pal.slice(meio);
    const fila = [];
    g1.forEach((it) => fila.push({ tipo: 'nova', item: it }));
    shuffle(g1).slice(0, 2).forEach((it) => fila.push({ tipo: 'escolha', item: it, dir: 'alvo' }));
    fila.push(voz ? { tipo: 'ouvir', item: pick(g1) } : { tipo: 'escolha', item: pick(g1), dir: 'pt' });
    g2.forEach((it) => fila.push({ tipo: 'nova', item: it }));
    shuffle(g2).slice(0, 2).forEach((it) => fila.push({ tipo: 'escolha', item: it, dir: 'pt' }));
    fila.push({ tipo: 'pares', itens: shuffle(pal).slice(0, 5) });
    fila.push({ tipo: 'dica', titulo: l.tema, texto: l.dica[lang] });
    let seq = ['montar', 'montar', 'ditado', 'traduzir', 'falar', 'ditado'];
    if (p.ajuste > 0) seq = ['montar', 'traduzir', 'ditado', 'traduzir', 'falar', 'traduzir'];
    if (p.ajuste < 0) seq = ['montar', 'montar', 'ditado', 'montar', 'falar', 'montar'];
    fra.forEach((it, k) => {
      let t = seq[k % seq.length];
      if (t === 'ditado' && !voz) t = 'traduzir';
      if (t === 'falar' && !fala) t = 'montar';
      fila.push({ tipo: t, item: it });
    });
    fila.push({ tipo: 'dialogo', linhas: l.dialogo.map((d) => [d[0], d[1], d[COL[lang] + 1]]) });
    return fila;
  }
  function montarTreino(p) {
    const c = curso(p); const lang = p.idioma;
    const feitas = LICOES.filter((l) => c.licoes[l.id]);
    if (!feitas.length) return null;
    const todos = feitas.flatMap((l) => [...itensDaLicao(l, lang, 'p'), ...itensDaLicao(l, lang, 'f')]);
    const nota = (it) => { const x = c.itens[it.key]; return x ? x.f * 2 - Math.min(x.e, 6) * 0.5 : 1; };
    const voz = temVoz(lang);
    const escolhidos = shuffle(shuffle(todos).sort((a, b) => nota(a) - nota(b)).slice(0, 10));
    return escolhidos.map((it, i) => {
      if (!it.frase) {
        if (i % 3 === 0) return voz ? { tipo: 'ouvir', item: it } : { tipo: 'escolha', item: it, dir: 'alvo' };
        return i % 3 === 1 ? { tipo: 'escolha', item: it, dir: 'pt' } : { tipo: 'traduzir', item: it };
      }
      const t = ['montar', 'traduzir', voz ? 'ditado' : 'montar'][i % 3];
      return { tipo: t, item: it };
    });
  }

  // ---------- linha de digitação (diálogos e músicas) ----------
  // Mostra a frase com lacunas; a pessoa digita a palavra destacada e, quando acerta, pula sozinho para a próxima.
  const partes = (w) => { const m = w.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u); return m ? [m[1], m[2], m[3]] : ['', w, '']; };
  function linhaDigitavel(el, texto, { proporcao = 1, aoTerminar, rotulo = '' }) {
    const tokens = String(texto).split(/\s+/).filter(Boolean).map((w) => { const [a, nucleo, d] = partes(w); return { a, nucleo, d, k: chaveP(nucleo) }; });
    const candidatos = tokens.map((t, i) => i).filter((i) => tokens[i].k.length > 0);
    let lacunas;
    if (proporcao >= 1) lacunas = candidatos;
    else {
      const n = Math.max(1, Math.round(candidatos.length * proporcao));
      const longas = shuffle(candidatos.filter((i) => tokens[i].k.length >= 3));
      const curtas = shuffle(candidatos.filter((i) => tokens[i].k.length < 3));
      lacunas = [...longas, ...curtas].slice(0, n).sort((a, b) => a - b);
    }
    const estado = {}; // índice do token -> 'ok' | 'ajuda'
    let atual = 0; const erradas = new Set(); let terminou = false;
    el.innerHTML = `${rotulo}<p class="frase-lacunas" aria-live="polite"></p>
      <input class="digita" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="next" aria-label="Digite a palavra destacada" placeholder="Digite a palavra destacada">
      <div class="digita-acoes"><button type="button" class="btn sec peq" data-dica>Dica</button><button type="button" class="btn sec peq" data-pular>Pular palavra</button></div>`;
    const frase = $('.frase-lacunas', el); const inp = $('.digita', el);
    function pintar() {
      frase.innerHTML = tokens.map((t, i) => {
        const ehLacuna = lacunas.includes(i);
        let meio;
        if (!ehLacuna) meio = `<span class="pal">${esc(t.nucleo)}</span>`;
        else if (estado[i]) meio = `<span class="pal ${estado[i]}">${esc(t.nucleo)}</span>`;
        else meio = `<span class="lac${lacunas[atual] === i ? ' atual' : ''}" style="--n:${Math.max(2, t.nucleo.length)}"></span>`;
        return `<span class="tok">${esc(t.a)}${meio}${esc(t.d)}</span>`;
      }).join(' ');
    }
    function finalizar() {
      if (terminou) return; terminou = true; inp.disabled = true; pintar();
      const ajudas = Object.values(estado).filter((v) => v === 'ajuda').length;
      const certas = lacunas.filter((i) => estado[i] === 'ok' && !erradas.has(i)).length;
      setTimeout(() => aoTerminar && aoTerminar({ total: lacunas.length, certas, ajudas }), 350);
    }
    function preencher(tipo) {
      const i = lacunas[atual]; estado[i] = tipo; inp.value = ''; inp.classList.remove('erro');
      atual++;
      if (atual >= lacunas.length) finalizar(); else pintar();
    }
    inp.addEventListener('input', () => {
      if (terminou) return;
      const i = lacunas[atual]; const alvo = tokens[i].k; const v = chaveP(inp.value);
      if (v && v === alvo) preencher('ok');
      else if (alvo.startsWith(v)) inp.classList.remove('erro');
      else { inp.classList.add('erro'); erradas.add(i); }
    });
    $('[data-dica]', el).addEventListener('click', () => {
      if (terminou) return;
      const i = lacunas[atual]; const limpa = tokens[i].nucleo;
      const v = chaveP(inp.value); const ok = tokens[i].k.startsWith(v);
      inp.value = limpa.slice(0, ok ? Math.min(limpa.length, inp.value.length + 1) : 1);
      erradas.add(i); inp.dispatchEvent(new Event('input')); inp.focus();
    });
    $('[data-pular]', el).addEventListener('click', () => { if (!terminou) { erradas.add(lacunas[atual]); preencher('ajuda'); inp.focus(); } });
    pintar();
    if (!lacunas.length) finalizar();
    return {
      foco: () => { if (!terminou) inp.focus({ preventScroll: true }); },
      pularTudo: () => { while (!terminou) { erradas.add(lacunas[atual]); preencher('ajuda'); } },
    };
  }

  // ---------- exercícios ----------
  const botaoSom = (lento = false) => `<button type="button" class="som${lento ? ' lento' : ''}" ${lento ? 'data-lento' : 'data-falar'} aria-label="${lento ? 'Ouvir devagar' : 'Ouvir'}">${ICON.som}${lento ? '<span>devagar</span>' : ''}</button>`;
  function ligarSom(el, texto, lang) {
    $$('[data-falar]', el).forEach((b) => b.addEventListener('click', () => falar(texto, lang)));
    $$('[data-lento]', el).forEach((b) => b.addEventListener('click', () => falar(texto, lang, { lento: true })));
  }
  const campoTexto = (lang) => `<textarea class="resposta" rows="2" placeholder="Escreva em ${LANG[lang].nome.toLowerCase()}…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="Sua resposta"></textarea>`;
  const ELOGIOS = ['Muito bem!', 'Isso aí!', 'Perfeito!', 'Mandou bem!', 'Certinho!', 'Arrasou!'];

  const TIPOS = {
    nova(ex, el, lang) {
      const it = ex.item; const outras = alts(it.alvo).slice(1);
      el.innerHTML = `<p class="rotulo">Palavra nova</p>
        <div class="cartao-novo">${botaoSom()}<h2 class="alvo grande">${esc(primeira(it.alvo))}</h2>
        <p class="trad">${esc(it.pt)}</p>${outras.length ? `<p class="muted peq">Também se diz: ${esc(outras.join(', '))}</p>` : ''}</div>`;
      ligarSom(el, it.alvo, lang); falar(it.alvo, lang);
      return { modo: 'info' };
    },
    escolha(ex, el, lang) {
      const it = ex.item; const campo = ex.dir === 'alvo' ? 'pt' : 'alvo';
      const certo = primeira(it[campo]);
      const ops = shuffle([certo, ...distratores(it, campo, lang)]);
      el.innerHTML = `<p class="rotulo">${ex.dir === 'alvo' ? 'O que significa?' : 'Como se diz?'}</p>
        <div class="enunciado">${ex.dir === 'alvo' ? `${botaoSom()}<h2 class="alvo">${esc(primeira(it.alvo))}</h2>` : `<h2>${esc(it.pt)}</h2>`}</div>
        <div class="opcoes">${ops.map((o, i) => `<button type="button" class="opcao" data-i="${i}"><kbd>${i + 1}</kbd><span>${esc(o)}</span></button>`).join('')}</div>`;
      if (ex.dir === 'alvo') { ligarSom(el, it.alvo, lang); falar(it.alvo, lang); }
      let sel = null;
      const escolher = (i) => {
        if (i < 0 || i >= ops.length) return; sel = i;
        $$('.opcao', el).forEach((b) => b.classList.toggle('sel', +b.dataset.i === i));
        if (campo === 'alvo') falar(ops[i], lang);
        podeVerificar(true);
      };
      $$('.opcao', el).forEach((b) => b.addEventListener('click', () => escolher(+b.dataset.i)));
      return {
        modo: 'pergunta', tecla: (k) => escolher(k - 1),
        verificar() {
          if (sel === null) return null;
          const ok = ops[sel] === certo;
          $$('.opcao', el).forEach((b) => { b.disabled = true; if (ops[+b.dataset.i] === certo) b.classList.add('certa'); else if (+b.dataset.i === sel) b.classList.add('errada'); });
          return { ok, certo: ex.dir === 'alvo' ? `${primeira(it.alvo)} = ${it.pt}` : primeira(it.alvo), falar: it.alvo };
        },
      };
    },
    ouvir(ex, el, lang) {
      const it = ex.item; const certo = it.pt;
      const ops = shuffle([certo, ...distratores(it, 'pt', lang)]);
      el.innerHTML = `<p class="rotulo">Ouça e escolha o significado</p>
        <div class="enunciado ouvir">${botaoSom().replace('class="som"', 'class="som enorme"')}${botaoSom(true)}</div>
        <div class="opcoes">${ops.map((o, i) => `<button type="button" class="opcao" data-i="${i}"><kbd>${i + 1}</kbd><span>${esc(o)}</span></button>`).join('')}</div>`;
      ligarSom(el, it.alvo, lang); setTimeout(() => falar(it.alvo, lang), 250);
      let sel = null;
      const escolher = (i) => { if (i < 0 || i >= ops.length) return; sel = i; $$('.opcao', el).forEach((b) => b.classList.toggle('sel', +b.dataset.i === i)); podeVerificar(true); };
      $$('.opcao', el).forEach((b) => b.addEventListener('click', () => escolher(+b.dataset.i)));
      return {
        modo: 'pergunta', tecla: (k) => escolher(k - 1),
        verificar() {
          if (sel === null) return null;
          $$('.opcao', el).forEach((b) => { b.disabled = true; if (ops[+b.dataset.i] === certo) b.classList.add('certa'); else if (+b.dataset.i === sel) b.classList.add('errada'); });
          return { ok: ops[sel] === certo, certo: `${primeira(it.alvo)} = ${it.pt}`, falar: it.alvo };
        },
      };
    },
    pares(ex, el, lang) {
      const itens = ex.itens; const a = shuffle(itens); const b = shuffle(itens);
      el.innerHTML = `<p class="rotulo">Junte os pares</p>
        <div class="pares"><div class="col">${a.map((it) => `<button type="button" class="par" data-k="${esc(it.key)}" data-l="a">${esc(primeira(it.alvo))}</button>`).join('')}</div>
        <div class="col">${b.map((it) => `<button type="button" class="par" data-k="${esc(it.key)}" data-l="b">${esc(it.pt)}</button>`).join('')}</div></div>`;
      let sel = null; let feitos = 0; let erros = 0;
      $$('.par', el).forEach((btn) => btn.addEventListener('click', () => {
        if (btn.classList.contains('feito')) return;
        const it = itens.find((x) => x.key === btn.dataset.k);
        if (btn.dataset.l === 'a') falar(it.alvo, lang);
        if (!sel || sel.dataset.l === btn.dataset.l) { if (sel) sel.classList.remove('sel'); sel = btn; btn.classList.add('sel'); return; }
        if (sel.dataset.k === btn.dataset.k) {
          sel.classList.remove('sel'); sel.classList.add('feito'); btn.classList.add('feito'); sel = null; feitos++;
          som('ok');
          if (feitos === itens.length) concluir({ certos: Math.max(0, itens.length - erros), total: itens.length, titulo: erros ? 'Pares completos!' : 'Todos de primeira!' });
        } else {
          erros++; atualizarItem(btn.dataset.k, false);
          const s = sel; s.classList.remove('sel'); sel = null;
          [s, btn].forEach((x) => { x.classList.add('errado'); setTimeout(() => x.classList.remove('errado'), 450); });
          som('erro');
        }
      }));
      return { modo: 'livre' };
    },
    dica(ex, el) {
      el.innerHTML = `<p class="rotulo">Dica rápida · ${esc(ex.titulo)}</p><div class="cartao-dica"><p>${esc(ex.texto)}</p></div>`;
      return { modo: 'info' };
    },
    montar(ex, el, lang) {
      const it = ex.item; const alvo = primeira(it.alvo);
      const limpar = (w) => partes(w)[1];
      const palavras = alvo.split(/\s+/).map(limpar).filter(Boolean);
      const lic = licaoPorId(it.lic);
      // Palavras de outras frases da aula viram peças extras (sem nomes próprios como "Ana" ou "São Paulo").
      const outras = (lic ? itensDaLicao(lic, lang, 'f') : []).filter((x) => x.key !== it.key)
        .flatMap((x) => primeira(x.alvo).split(/\s+/).map(limpar).filter((w, k) => w && (k === 0 || w === w.toLowerCase())));
      const extras = [...new Set(shuffle(outras))].filter((w) => !palavras.some((p) => p.toLowerCase() === w.toLowerCase())).slice(0, Math.min(3, Math.max(2, Math.ceil(palavras.length / 2))));
      const fichas = shuffle([...palavras, ...extras]);
      el.innerHTML = `<p class="rotulo">Monte a frase</p><div class="enunciado"><h2>${esc(it.pt)}</h2></div>
        <div class="montagem" aria-label="Sua frase"></div><div class="banco"></div>`;
      const mont = $('.montagem', el); const banco = $('.banco', el);
      let escolha = []; let travado = false;
      function pintar() {
        mont.innerHTML = escolha.length ? escolha.map((i, k) => `<button type="button" class="ficha" data-k="${k}">${esc(fichas[i])}</button>`).join('') : '<span class="muted">Toque nas palavras na ordem certa</span>';
        banco.innerHTML = fichas.map((w, i) => `<button type="button" class="ficha${escolha.includes(i) ? ' usada' : ''}" data-i="${i}" ${escolha.includes(i) ? 'disabled' : ''}>${esc(w)}</button>`).join('');
        podeVerificar(escolha.length > 0);
      }
      mont.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b && !travado) { escolha.splice(+b.dataset.k, 1); pintar(); } });
      banco.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b && !travado) { escolha.push(+b.dataset.i); falar(fichas[+b.dataset.i], lang); pintar(); } });
      pintar();
      return {
        modo: 'pergunta',
        verificar() {
          if (!escolha.length) return null;
          travado = true;
          const r = conferir(escolha.map((i) => fichas[i]).join(' '), it.alvo, lang, true);
          return { ok: r.ok, certo: alvo, falar: it.alvo };
        },
      };
    },
    ditado(ex, el, lang) {
      const it = ex.item;
      el.innerHTML = `<p class="rotulo">Escreva o que você ouvir</p>
        <div class="enunciado ouvir">${botaoSom().replace('class="som"', 'class="som enorme"')}${botaoSom(true)}</div>${campoTexto(lang)}`;
      ligarSom(el, it.alvo, lang); setTimeout(() => falar(it.alvo, lang), 250);
      const t = $('.resposta', el); t.addEventListener('input', () => podeVerificar(t.value.trim().length > 0)); setTimeout(() => t.focus(), 50);
      return {
        modo: 'pergunta',
        verificar() {
          const r = conferir(t.value, it.alvo, lang); t.disabled = true;
          return { ok: r.ok, nota: r.nota, certo: primeira(it.alvo), sub: it.pt, falar: it.alvo };
        },
      };
    },
    traduzir(ex, el, lang) {
      const it = ex.item;
      el.innerHTML = `<p class="rotulo">Escreva em ${esc(LANG[lang].nome.toLowerCase())}</p><div class="enunciado"><h2>${esc(it.pt)}</h2></div>${campoTexto(lang)}`;
      const t = $('.resposta', el); t.addEventListener('input', () => podeVerificar(t.value.trim().length > 0)); setTimeout(() => t.focus(), 50);
      return {
        modo: 'pergunta',
        verificar() {
          const r = conferir(t.value, it.alvo, lang); t.disabled = true;
          const outras = alts(it.alvo).slice(1);
          return { ok: r.ok, nota: r.nota, certo: primeira(it.alvo), sub: outras.length ? `Também vale: ${outras.join(' · ')}` : '', falar: it.alvo };
        },
      };
    },
    falar(ex, el, lang) {
      const it = ex.item; const alvo = primeira(it.alvo);
      el.innerHTML = `<p class="rotulo">Fale a frase</p>
        <div class="enunciado">${botaoSom()}<h2 class="alvo">${esc(alvo)}</h2><p class="trad">${esc(it.pt)}</p></div>
        <button type="button" class="mic" aria-label="Falar">${ICON.mic}<span>Toque e fale</span></button>
        <p class="ouvido" aria-live="polite"></p>
        <button type="button" class="link" data-sem-fala>Não posso falar agora</button>`;
      ligarSom(el, it.alvo, lang);
      const mic = $('.mic', el); const ouvido = $('.ouvido', el);
      let tentativas = 0; let ouvindo = false; let acabou = false;
      mic.addEventListener('click', () => {
        if (ouvindo || acabou) return;
        pararVoz(); ouvindo = true; mic.classList.add('on'); $('span', mic).textContent = 'Ouvindo…';
        escutar(lang, (erro, textos) => {
          ouvindo = false; mic.classList.remove('on'); $('span', mic).textContent = 'Toque e fale';
          if (acabou) return;
          if (erro) {
            ouvido.textContent = erro === 'not-allowed' || erro === 'service-not-allowed'
              ? 'O microfone está bloqueado. Libere no navegador ou toque em "Não posso falar agora".'
              : 'Não ouvi nada. Toque e tente de novo.';
            return;
          }
          const nota = semelhanca(textos, it.alvo, lang);
          ouvido.textContent = `Ouvi: "${textos[0]}"`;
          tentativas++;
          if (nota >= 0.7) { acabou = true; concluir({ certos: 1, total: 1, titulo: pick(ELOGIOS), texto: alvo, falar: it.alvo, item: it }); }
          else if (tentativas >= 3) { acabou = true; concluir({ certos: 0, total: 1, titulo: 'Vamos treinar mais essa', texto: alvo, falar: it.alvo, item: it }); }
          else ouvido.textContent += ' · Quase! Tente de novo.';
        });
      });
      $('[data-sem-fala]', el).addEventListener('click', () => {
        acabou = true; aula.semFala = true;
        aula.fila.forEach((x, i) => { if (i >= aula.pos && x.tipo === 'falar') x.tipo = 'montar'; });
        mostrarEx();
      });
      return { modo: 'livre' };
    },
    dialogo(ex, el, lang) {
      const p = perfil(); const prop = proporcaoDigitacao(p);
      const falantes = [...new Set(ex.linhas.map((l) => l[0]))];
      const tons = [1, 1.25, 0.85];
      el.innerHTML = `<p class="rotulo">Diálogo · ouça e escreva cada frase</p>
        <p class="muted peq">Digite as palavras que faltam. Quando você termina uma frase, a próxima começa sozinha.</p>
        <div class="chat"></div><div class="digitar"></div>
        <div class="digita-acoes centro"><button type="button" class="btn sec peq" data-de-novo>${ICON.som} Ouvir de novo</button><button type="button" class="btn sec peq" data-devagar>Devagar</button></div>`;
      const chat = $('.chat', el); const dig = $('.digitar', el);
      let i = 0; let total = 0; let certas = 0; let ctl = null;
      const linhaAtual = () => ex.linhas[i];
      const tocar = (lento = false) => { const [quem, , alvo] = linhaAtual(); falar(alvo, lang, { lento, tom: tons[falantes.indexOf(quem) % 3] }); };
      function proxima() {
        if (i >= ex.linhas.length) {
          dig.innerHTML = ''; $('.digita-acoes.centro', el).hidden = true;
          concluir({ certos: total ? certas / total : 1, total: 1, titulo: 'Diálogo completo!', texto: `${certas} de ${total} palavras de primeira, sem ajuda.`, semRepetir: true });
          return;
        }
        const [quem, pt, alvo] = linhaAtual();
        const lado = falantes.indexOf(quem) % 2 ? 'dir' : 'esq';
        chat.insertAdjacentHTML('beforeend', `<div class="balao ${lado} atual"><b>${esc(quem)}</b><span class="b-alvo">…</span><small>${esc(pt)}</small></div>`);
        chat.scrollTop = chat.scrollHeight;
        tocar();
        ctl = linhaDigitavel(dig, primeira(alvo), {
          proporcao: prop,
          aoTerminar: (r) => {
            total += r.total; certas += r.certas;
            const b = chat.lastElementChild; b.classList.remove('atual'); $('.b-alvo', b).textContent = primeira(alvo);
            som('ok'); i++; proxima();
          },
        });
        ctl.foco();
      }
      $('[data-de-novo]', el).addEventListener('click', () => { tocar(); if (ctl) ctl.foco(); });
      $('[data-devagar]', el).addEventListener('click', () => { tocar(true); if (ctl) ctl.foco(); });
      proxima();
      return { modo: 'livre' };
    },
  };

  // ---------- andamento da aula ----------
  let aula = null;
  function iniciarAula(fila, { licao = null, modo = 'licao' } = {}) {
    const p = perfil();
    aula = { fila, pos: 0, licao, modo, lang: p.idioma, certos: 0, total: 0, erros: [], ctl: null, semFala: false };
    abrirTela('<div class="barra" role="progressbar" aria-label="Progresso da aula"><i id="barra-fill"></i></div>', () => {
      if (aula && aula.pos > 0 && aula.pos < aula.fila.length) confirmar('Sair da aula?', 'O que você fez nesta aula não vai ser salvo.', fecharTela, 'Sair');
      else fecharTela();
    });
    mostrarEx();
  }
  function mostrarEx() {
    pararVoz();
    const ex = aula.fila[aula.pos];
    $('#barra-fill').style.width = `${Math.round((aula.pos / aula.fila.length) * 100)}%`;
    if (!ex) { terminarAula(); return; }
    tela.corpo.innerHTML = '<div class="ex"></div>'; tela.corpo.scrollTop = 0;
    const ctl = TIPOS[ex.tipo](ex, $('.ex', tela.corpo), aula.lang);
    aula.ctl = ctl;
    if (ctl.modo === 'info') setPe({ btn: 'Continuar', acao: avancar });
    else if (ctl.modo === 'pergunta') setPe({ btn: 'Verificar', ativo: false, acao: verificar });
    else setPe({});
  }
  function registrar(ex, ok) {
    if (!ex.repete) { aula.total++; if (ok) aula.certos++; }
    if (ex.item) { atualizarItem(ex.item.key, ok); if (!ok) aula.erros.push(ex.item); }
  }
  function verificar() {
    const ex = aula.fila[aula.pos];
    const r = aula.ctl.verificar(); if (!r) return;
    registrar(ex, r.ok);
    if (!r.ok && !ex.repete) aula.fila.push({ ...ex, repete: true });
    som(r.ok ? 'ok' : 'erro');
    setPe({ btn: 'Continuar', acao: avancar, fb: r.ok
      ? { ok: true, titulo: pick(ELOGIOS), texto: r.nota || '', falar: r.falar, lang: aula.lang }
      : { ok: false, titulo: 'Resposta certa:', texto: r.certo, sub: r.sub || '', falar: r.falar, lang: aula.lang } });
    if (r.ok && r.falar && ex.tipo !== 'escolha') falar(r.falar, aula.lang);
  }
  // Para exercícios sem botão Verificar (pares, fala, diálogo).
  function concluir({ certos, total, titulo, texto = '', falar: f = null, item = null, semRepetir = false }) {
    if (!aula) return;
    const ex = aula.fila[aula.pos];
    const ok = total ? certos / total >= 0.6 : true;
    if (!ex.repete) { aula.total += total; aula.certos += certos; }
    if (item) atualizarItem(item.key, ok);
    if (!ok && !ex.repete && !semRepetir && ex.tipo !== 'dialogo') aula.fila.push({ ...ex, repete: true });
    som(ok ? 'ok' : 'erro');
    setPe({ btn: 'Continuar', acao: avancar, fb: { ok, titulo, texto, falar: f, lang: aula.lang } });
    setTimeout(() => tela.btn.focus({ preventScroll: true }), 50);
  }
  function avancar() { aula.pos++; mostrarEx(); }
  function terminarAula() {
    const p = perfil(); const a = aula;
    const acc = a.total ? a.certos / a.total : 1;
    const estrelas = acc >= 0.9 ? 3 : acc >= 0.7 ? 2 : 1;
    const xp = (a.modo === 'licao' ? 10 : 5) + Math.round(a.certos * 2);
    ganharXP(p, xp);
    const c = curso(p);
    if (a.licao && a.modo === 'licao') {
      const reg = c.licoes[a.licao.id] || {};
      c.licoes[a.licao.id] = { estrelas: Math.max(reg.estrelas || 0, estrelas), vezes: (reg.vezes || 0) + 1, acerto: Math.round(acc * 100), ultima: hoje() };
    }
    salvar(); som('fim');
    const metaOk = (p.dias[hoje()] || 0) >= p.meta;
    const erros = [...new Map(a.erros.map((it) => [it.key, it])).values()].slice(0, 6);
    tela.corpo.innerHTML = `<div class="ex fim">
      <div class="carimbo">${'<span>★</span>'.repeat(estrelas)}${'<span class="vazia">★</span>'.repeat(3 - estrelas)}</div>
      <h2>${a.modo === 'licao' ? 'Aula concluída!' : a.modo === 'treino' ? 'Treino feito!' : 'Diálogo feito!'}</h2>
      <div class="numeros"><div><b>+${xp}</b><span>XP</span></div><div><b>${Math.round(acc * 100)}%</b><span>de acerto</span></div><div><b>${sequencia(p)}</b><span>${sequencia(p) === 1 ? 'dia seguido' : 'dias seguidos'}</span></div></div>
      ${metaOk ? '<p class="selo-meta">Meta de hoje cumprida!</p>' : ''}
      ${erros.length ? `<div class="revisar"><p class="rotulo">Para revisar</p>${erros.map((it) => `<p><b>${esc(primeira(it.alvo))}</b> · ${esc(it.pt)}</p>`).join('')}</div>` : ''}
      ${a.modo === 'licao' ? `<div class="pergunta-fb">
        <p class="rotulo">Me ajude a montar as próximas aulas</p>
        <p><b>Como foi essa aula?</b></p>
        <div class="seg" role="radiogroup">${[['facil', 'Fácil demais'], ['medida', 'Na medida'], ['dificil', 'Difícil']].map(([v, t]) => `<button type="button" role="radio" aria-checked="false" data-como="${v}">${t}</button>`).join('')}</div>
        <label class="campo"><span>Quer aprender algo específico ou mudar alguma coisa? (opcional)</span>
        <textarea id="fb-texto" rows="2" placeholder="Ex.: quero mais frases de viagem"></textarea></label></div>` : ''}
    </div>`;
    let como = null;
    $$('[data-como]', tela.corpo).forEach((b) => b.addEventListener('click', () => {
      como = b.dataset.como;
      $$('[data-como]', tela.corpo).forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    }));
    setPe({ btn: 'Continuar', acao: () => {
      const texto = ($('#fb-texto') || {}).value || '';
      if (a.modo === 'licao' && (como || texto.trim())) {
        p.feedback = p.feedback || [];
        p.feedback.push({ licao: a.licao.id, idioma: p.idioma, como, texto: texto.trim(), acerto: Math.round(acc * 100), data: hoje() });
        if (como) p.ajuste = { facil: 1, medida: 0, dificil: -1 }[como];
        salvar();
        if (como === 'facil') aviso('Anotado: as próximas aulas vão pedir mais digitação.');
        else if (como === 'dificil') aviso('Anotado: as próximas aulas vão ter mais ajuda.');
      }
      fecharTela();
    } });
  }

  // ---------- telas principais ----------
  let aba = 'aulas';
  function render() {
    const p = perfil();
    if (!p) { renderBoasVindas(); return; }
    document.body.dataset.lang = p.idioma;
    $('meta[name="theme-color"]').setAttribute('content', p.idioma === 'es' ? '#c8102e' : '#1f4fd1');
    $('#topo').hidden = false; $('#abas').hidden = false;
    renderTopo(p);
    $$('#abas button').forEach((b) => b.classList.toggle('on', b.dataset.aba === aba));
    const m = $('#principal');
    ({ aulas: renderAulas, treino: renderTreino, musica: renderMusica, perfil: renderPerfil })[aba](m, p);
  }
  function renderTopo(p) {
    const xpHoje = (p.dias || {})[hoje()] || 0; const seq = sequencia(p);
    $('#streak').innerHTML = `${ICON.fogo}<b>${seq}</b><span class="sr">${seq === 1 ? 'dia seguido' : 'dias seguidos'}</span>`;
    $('#streak').title = `${seq} ${seq === 1 ? 'dia seguido' : 'dias seguidos'} estudando`;
    $('#meta-fill').style.width = `${Math.min(100, Math.round((xpHoje / p.meta) * 100))}%`;
    $('#meta-txt').textContent = `${Math.min(xpHoje, p.meta)}/${p.meta} XP hoje`;
    $('#chip').innerHTML = `<span class="avatar">${esc(p.nome.slice(0, 1).toUpperCase())}</span><span class="chip-nome">${esc(p.nome)}</span><span class="chip-lang">${LANG[p.idioma].curto}</span>`;
  }
  $$('#abas button').forEach((b) => b.addEventListener('click', () => { aba = b.dataset.aba; render(); window.scrollTo(0, 0); }));
  $('#chip').addEventListener('click', trocarPessoa);

  function renderBoasVindas(adicionando = false) {
    $('#topo').hidden = !adicionando; $('#abas').hidden = true;
    document.body.dataset.lang = 'es';
    $('#principal').innerHTML = `<section class="boas-vindas">
      <div class="bv-arte" aria-hidden="true">${arteCapa()}</div>
      <div class="bv-form">
        <h1>${adicionando ? 'Nova pessoa no Passaporte' : 'Bem-vindos ao Passaporte'}</h1>
        <p class="lead">Aulas curtas de espanhol e inglês, do zero até a fluência. Cada um de vocês cria o seu perfil e segue no seu ritmo.</p>
        <form id="form-perfil" novalidate>
          <label class="campo"><span>Como você se chama?</span><input name="nome" required maxlength="20" autocomplete="given-name" placeholder="Seu nome"></label>
          <fieldset class="campo"><legend>Qual idioma você vai estudar?</legend>
            <div class="cartoes-op">
              <label class="op-lang es"><input type="radio" name="idioma" value="es" checked><span><b>Espanhol</b><small>da Espanha · ¡Hola! ¿Qué tal?</small></span></label>
              <label class="op-lang en"><input type="radio" name="idioma" value="en"><span><b>Inglês</b><small>Hi! How are you?</small></span></label>
            </div></fieldset>
          <fieldset class="campo"><legend>Quanto você já sabe?</legend>
            <div class="seg">${Object.entries(INICIOS).map(([v, t], i) => `<label><input type="radio" name="inicio" value="${v}" ${i === 0 ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>
          <fieldset class="campo"><legend>Quanto tempo por dia?</legend>
            <div class="seg">${METAS.map((m, i) => `<label><input type="radio" name="meta" value="${m.xp}" ${i === 1 ? 'checked' : ''}><span>${m.min} min</span></label>`).join('')}</div></fieldset>
          <label class="campo"><span>Por que você quer aprender? <small class="muted">(opcional, me ajuda a montar as próximas aulas)</small></span>
            <textarea name="motivo" rows="2" maxlength="300" placeholder="Ex.: viagem, trabalho, morar fora, séries…"></textarea></label>
          <p class="erro-form" id="erro-form" role="alert"></p>
          <div class="linha-btns">${adicionando ? '<button type="button" class="btn sec" id="cancelar-perfil">Cancelar</button>' : ''}<button class="btn grande" type="submit">Começar</button></div>
        </form>
      </div></section>`;
    const f = $('#form-perfil');
    f.addEventListener('change', () => { document.body.dataset.lang = f.idioma.value; });
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const nome = f.nome.value.trim();
      if (!nome) { $('#erro-form').textContent = 'Escreva seu nome para começar.'; f.nome.focus(); return; }
      const p = { id: uid(), nome, idioma: f.idioma.value, inicio: f.inicio.value, meta: +f.meta.value, motivo: f.motivo.value.trim(), xp: 0, dias: {}, cursos: {}, ajuste: 0, digitacao: 'auto', feedback: [], vel: 1, fala: true, criado: hoje() };
      S.perfis.push(p); S.atual = p.id; salvar(); aba = 'aulas'; render(); window.scrollTo(0, 0);
      aviso(`Bem-vindo(a), ${nome}!`);
    });
    const c = $('#cancelar-perfil'); if (c) c.addEventListener('click', () => render());
  }

  function arteCapa() {
    // Capa de passaporte com carimbos dos dois idiomas.
    return `<svg viewBox="0 0 320 260" role="img">
      <rect x="70" y="18" width="180" height="230" rx="14" fill="var(--main)"/>
      <rect x="70" y="18" width="180" height="230" rx="14" fill="url(#brilho)"/>
      <rect x="84" y="32" width="152" height="202" rx="8" fill="none" stroke="var(--main-2)" stroke-width="2" opacity=".7"/>
      <circle cx="160" cy="112" r="38" fill="none" stroke="var(--main-2)" stroke-width="4"/>
      <ellipse cx="160" cy="112" rx="16" ry="38" fill="none" stroke="var(--main-2)" stroke-width="3"/>
      <path d="M122 112h76M127 94h66M127 130h66" stroke="var(--main-2)" stroke-width="3"/>
      <text x="160" y="186" text-anchor="middle" font-family="Baloo 2, sans-serif" font-weight="800" font-size="19" fill="var(--main-2)">PASSAPORTE</text>
      <g transform="rotate(-14 52 70)"><circle cx="52" cy="70" r="40" fill="#fff" stroke="#c8102e" stroke-width="4" stroke-dasharray="6 4"/><text x="52" y="66" text-anchor="middle" font-family="Baloo 2, sans-serif" font-weight="800" font-size="16" fill="#c8102e">¡HOLA!</text><text x="52" y="84" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="800" font-size="10" fill="#c8102e">ESPAÑOL</text></g>
      <g transform="rotate(12 272 196)"><circle cx="272" cy="196" r="42" fill="#fff" stroke="#1f4fd1" stroke-width="4" stroke-dasharray="6 4"/><text x="272" y="192" text-anchor="middle" font-family="Baloo 2, sans-serif" font-weight="800" font-size="17" fill="#1f4fd1">HELLO!</text><text x="272" y="210" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="800" font-size="10" fill="#1f4fd1">ENGLISH</text></g>
      <defs><linearGradient id="brilho" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient></defs>
    </svg>`;
  }

  function renderAulas(m, p) {
    const c = curso(p); const prox = proximaLicao(p);
    const ZIG = [0, 1, 2, 1, 0, -1, -2, -1];
    let html = '';
    if (promptInstalar && !instalado()) {
      html += `<div class="faixa"><div><b>Instale o Passaporte</b><p class="muted peq">Fica com ícone próprio, abre em janela e funciona sem internet.</p></div><button class="btn" id="btn-instalar">Instalar</button></div>`;
    }
    const totalFeitas = LICOES.filter((l) => c.licoes[l.id]).length;
    html += `<section class="destaque">
      <div><p class="rotulo">${esc(LANG[p.idioma].nome)} · ${totalFeitas} de ${LICOES.length} aulas</p>
      <h1>${prox ? esc(prox.titulo) : 'Você terminou todas as aulas prontas!'}</h1>
      <p class="muted">${prox ? `Próxima aula · ${esc(prox.nivel.sigla)} · ${esc(prox.tema)}` : 'Use "Mandar meu progresso pro Claude" no Perfil para receber o próximo nível.'}</p></div>
      ${prox ? `<button class="btn grande" data-abrir="${prox.id}">Começar aula</button>` : `<button class="btn grande" data-ir="perfil">Ir para o Perfil</button>`}
    </section>`;
    NIVEIS.forEach((n) => {
      const ls = n.licoes || [];
      const feitas = ls.filter((l) => c.licoes[l.id]).length;
      html += `<section class="nivel${n.emBreve ? ' em-breve' : ''}">
        <header class="nivel-cab"><b class="sigla">${esc(n.sigla)}</b><div><h2>${esc(n.nome)}</h2><p class="muted">${esc(n.desc)}</p></div>
        ${n.emBreve ? '<span class="nivel-prog">em breve</span>' : `<span class="nivel-prog">${feitas}/${ls.length}</span>`}</header>`;
      if (n.emBreve) {
        html += `<ol class="futuras">${n.titulos.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
          <p class="muted peq">Monto essas aulas quando vocês chegarem aqui, a partir do que vocês mais erraram e do que pediram.</p>`;
      } else {
        html += `<div class="trilha">${ls.map((l, k) => {
          const reg = c.licoes[l.id]; const lib = liberada(p, l);
          const estado = reg ? 'feita' : prox && prox.id === l.id ? 'atual' : lib ? 'livre' : 'trancada';
          const est = reg ? `<span class="estrelas" aria-label="${reg.estrelas} de 3 estrelas">${'★'.repeat(reg.estrelas)}<span class="vazia">${'★'.repeat(3 - reg.estrelas)}</span></span>` : '';
          return `<button class="selo ${estado}" data-abrir="${l.id}" style="--x:${ZIG[k % ZIG.length]}">
            <span class="selo-circ">${reg ? ICON.check : estado === 'trancada' ? ICON.cadeado : `<span>${k + 1}</span>`}</span>
            <span class="selo-txt"><b>${esc(l.titulo)}</b><small>${esc(l.tema)}</small>${est}</span></button>`;
        }).join('')}</div>`;
      }
      html += '</section>';
    });
    m.innerHTML = html;
    $$('[data-abrir]', m).forEach((b) => b.addEventListener('click', () => abrirInicioLicao(licaoPorId(b.dataset.abrir))));
    $$('[data-ir]', m).forEach((b) => b.addEventListener('click', () => { aba = b.dataset.ir; render(); }));
    const bi = $('#btn-instalar', m); if (bi) bi.addEventListener('click', instalar);
  }

  function abrirInicioLicao(l) {
    const p = perfil(); const lang = p.idioma; const lib = liberada(p, l);
    const pal = itensDaLicao(l, lang, 'p');
    const comecar = () => { fecharFolha(); iniciarAula(montarLicao(l, p), { licao: l, modo: 'licao' }); };
    const dialogo = () => { fecharFolha(); iniciarAula([{ tipo: 'dialogo', linhas: l.dialogo.map((d) => [d[0], d[1], d[COL[lang] + 1]]) }], { licao: l, modo: 'dialogo' }); };
    folha(`<p class="rotulo">${esc(l.nivel.sigla)} · ${esc(l.tema)}</p><h3>${esc(l.titulo)}</h3>
      ${lib ? '' : `<p class="nota-tranca">${ICON.cadeado} Essa aula ainda está trancada. O ideal é terminar a anterior, mas você pode fazer mesmo assim.</p>`}
      <p class="muted">Você vai aprender:</p>
      <ul class="previa">${pal.map((it) => `<li><b>${esc(primeira(it.alvo))}</b><span>${esc(it.pt)}</span></li>`).join('')}</ul>
      <div class="linha-btns"><button class="btn sec" data-acao="dialogo">Só o diálogo</button><button class="btn" data-acao="comecar" autofocus>${lib ? 'Começar aula' : 'Fazer mesmo assim'}</button></div>`,
    { comecar, dialogo });
  }

  function renderTreino(m, p) {
    const c = curso(p); const lang = p.idioma;
    const feitas = LICOES.filter((l) => c.licoes[l.id]);
    const itens = feitas.flatMap((l) => [...itensDaLicao(l, lang, 'p'), ...itensDaLicao(l, lang, 'f')]);
    const fracos = itens.filter((it) => c.itens[it.key] && c.itens[it.key].e > 0)
      .sort((a, b) => (c.itens[a.key].f - c.itens[b.key].f) || (c.itens[b.key].e - c.itens[a.key].e)).slice(0, 10);
    const fortes = itens.filter((it) => c.itens[it.key] && c.itens[it.key].f >= 3).length;
    m.innerHTML = `<section class="destaque">
        <div><p class="rotulo">Treino de revisão</p><h1>10 exercícios com o que você mais erra</h1>
        <p class="muted">${feitas.length ? `Mistura palavras e frases das ${feitas.length} aulas que você já fez.` : 'Faça a primeira aula para liberar o treino.'}</p></div>
        <button class="btn grande" id="btn-treino" ${feitas.length ? '' : 'disabled'}>Treinar agora</button>
      </section>
      <section class="cartoes-2">
        <div class="cartao"><p class="rotulo">Já sabe bem</p><p class="numero">${fortes}</p><p class="muted peq">palavras e frases acertadas 3 vezes seguidas</p></div>
        <div class="cartao"><p class="rotulo">Para reforçar</p>${fracos.length ? `<ul class="lista-fraca">${fracos.map((it) => `<li><button class="som peq" data-ouvir="${esc(it.key)}" aria-label="Ouvir">${ICON.som}</button><b>${esc(primeira(it.alvo))}</b><span>${esc(it.pt)}</span></li>`).join('')}</ul>` : '<p class="muted">Nada por enquanto. Os erros das aulas aparecem aqui.</p>'}</div>
      </section>`;
    const b = $('#btn-treino', m);
    if (b) b.addEventListener('click', () => { const f = montarTreino(p); if (f) iniciarAula(f, { modo: 'treino' }); });
    $$('[data-ouvir]', m).forEach((x) => x.addEventListener('click', () => { const it = itemPorChave(x.dataset.ouvir, lang); falar(it.alvo, lang); }));
  }

  // ---------- música (YouTube) ----------
  let ytPromessa = null;
  function carregarYT() {
    if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
    if (ytPromessa) return ytPromessa;
    ytPromessa = new Promise((res, rej) => {
      const antes = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if (antes) antes(); res(window.YT); };
      const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = () => { ytPromessa = null; rej(new Error('sem conexão')); };
      document.head.appendChild(s);
      setTimeout(() => { if (!(window.YT && window.YT.Player)) { ytPromessa = null; rej(new Error('demorou')); } }, 15000);
    });
    return ytPromessa;
  }
  function idDoVideo(url) {
    const s = String(url).trim();
    if (/^[\w-]{11}$/.test(s)) return s;
    const m = s.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/);
    return m ? m[1] : null;
  }
  const linhasDaLetra = (t) => String(t).split('\n').map((s) => s.trim()).filter((s) => s && !/^\[.*\]$/.test(s));
  let modoSinc = null; // função chamada pela barra de espaço durante a marcação

  function renderMusica(m, p) {
    const lang = p.idioma;
    const musicas = S.musicas.filter((x) => x.idioma === lang);
    const c = curso(p);
    const dialogos = LICOES.filter((l) => liberada(p, l));
    m.innerHTML = `<section class="destaque">
        <div><p class="rotulo">Aprender com música</p><h1>O vídeo toca, pausa no fim da frase e espera você escrever</h1>
        <p class="muted">Cole o link de um vídeo do YouTube e a letra. Na primeira vez você marca quando cada frase começa; depois é só ouvir e digitar.</p></div>
        <button class="btn grande" id="nova-musica">Adicionar música</button>
      </section>
      <section class="lista-musicas">${musicas.length ? musicas.map((x) => {
        const melhor = (x.melhor || {})[p.id];
        return `<article class="musica">
          <div class="musica-info"><b>${esc(x.titulo)}</b><span class="muted peq">${x.linhas.length} frases${x.sinc ? '' : ' · falta marcar os tempos'}${melhor != null ? ` · seu recorde: ${melhor}%` : ''}</span></div>
          <div class="musica-btns">
            ${x.sinc ? `<button class="btn" data-tocar="${x.id}">Tocar e digitar</button><button class="btn sec" data-sinc="${x.id}">Remarcar</button>` : `<button class="btn" data-sinc="${x.id}">Marcar tempos</button>`}
            <button class="btn sec" data-editar="${x.id}">Editar</button><button class="btn sec" data-apagar="${x.id}" aria-label="Apagar ${esc(x.titulo)}">Apagar</button>
          </div></article>`;
      }).join('') : `<div class="vazio"><p><b>Nenhuma música em ${esc(LANG[lang].nome.toLowerCase())} ainda.</b></p>
        <p class="muted">Dica: procure no YouTube o nome da música + "lyrics" (ou "letra"). Alguns clipes oficiais não deixam tocar fora do YouTube; as versões com letra quase sempre funcionam. Músicas lentas são melhores para começar.</p></div>`}
      </section>
      <section class="nivel">
        <header class="nivel-cab"><b class="sigla">${ICON.som}</b><div><h2>Diálogos das aulas</h2><p class="muted">O mesmo jogo, com a voz do app em vez do vídeo. Funciona sem internet.</p></div></header>
        <div class="grade-dialogos">${dialogos.map((l) => `<button class="mini" data-dialogo="${l.id}"><b>${esc(l.titulo)}</b><small>${esc(l.nivel.sigla)} · ${esc(l.tema)}${c.licoes[l.id] ? ' · feita' : ''}</small></button>`).join('')}</div>
      </section>`;
    $('#nova-musica', m).addEventListener('click', () => editarMusica(null));
    $$('[data-tocar]', m).forEach((b) => b.addEventListener('click', () => abrirPalco(S.musicas.find((x) => x.id === b.dataset.tocar), 'tocar')));
    $$('[data-sinc]', m).forEach((b) => b.addEventListener('click', () => abrirPalco(S.musicas.find((x) => x.id === b.dataset.sinc), 'sinc')));
    $$('[data-editar]', m).forEach((b) => b.addEventListener('click', () => editarMusica(S.musicas.find((x) => x.id === b.dataset.editar))));
    $$('[data-apagar]', m).forEach((b) => b.addEventListener('click', () => {
      const x = S.musicas.find((y) => y.id === b.dataset.apagar);
      confirmar('Apagar música?', `"${x.titulo}" e os tempos marcados vão sumir deste aparelho.`, () => { S.musicas = S.musicas.filter((y) => y.id !== x.id); salvar(); render(); }, 'Apagar');
    }));
    $$('[data-dialogo]', m).forEach((b) => b.addEventListener('click', () => {
      const l = licaoPorId(b.dataset.dialogo);
      iniciarAula([{ tipo: 'dialogo', linhas: l.dialogo.map((d) => [d[0], d[1], d[COL[lang] + 1]]) }], { licao: l, modo: 'dialogo' });
    }));
  }

  function editarMusica(x) {
    const p = perfil();
    folha(`<h3>${x ? 'Editar música' : 'Nova música'}</h3>
      <form id="form-musica" novalidate>
        <label class="campo"><span>Nome da música</span><input name="titulo" maxlength="80" value="${esc(x ? x.titulo : '')}" placeholder="Ex.: nome da música e cantor" autofocus></label>
        <label class="campo"><span>Link do vídeo no YouTube</span><input name="link" inputmode="url" value="${x ? `https://youtu.be/${esc(x.video)}` : ''}" placeholder="https://www.youtube.com/watch?v=…"></label>
        <label class="campo"><span>Letra <small class="muted">(uma frase por linha, do jeito que é cantada)</small></span><textarea name="letra" rows="8" placeholder="Cole a letra aqui">${esc(x ? x.linhas.map((l) => l.txt).join('\n') : '')}</textarea></label>
        <fieldset class="campo"><legend>Idioma da música</legend><div class="seg">
          <label><input type="radio" name="idioma" value="es" ${(x ? x.idioma : p.idioma) === 'es' ? 'checked' : ''}><span>Espanhol</span></label>
          <label><input type="radio" name="idioma" value="en" ${(x ? x.idioma : p.idioma) === 'en' ? 'checked' : ''}><span>Inglês</span></label></div></fieldset>
        <p class="erro-form" id="erro-musica" role="alert"></p>
        <div class="linha-btns"><button type="button" class="btn sec" data-acao="cancelar">Cancelar</button><button class="btn" type="submit">Salvar</button></div>
      </form>`, { cancelar: fecharFolha });
    $('#form-musica').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target; const erro = (t) => { $('#erro-musica').textContent = t; };
      const video = idDoVideo(f.link.value);
      const linhas = linhasDaLetra(f.letra.value);
      if (!f.titulo.value.trim()) return erro('Dê um nome para a música.');
      if (!video) return erro('Esse link não parece ser de um vídeo do YouTube.');
      if (!linhas.length) return erro('Cole a letra, uma frase por linha.');
      const mudouLetra = !x || x.video !== video || x.linhas.map((l) => l.txt).join('\n') !== linhas.join('\n');
      const nova = { id: x ? x.id : uid(), titulo: f.titulo.value.trim(), video, idioma: f.idioma.value,
        linhas: mudouLetra ? linhas.map((txt) => ({ txt, t: null })) : x.linhas, fim: mudouLetra ? null : x.fim,
        sinc: mudouLetra ? false : x.sinc, melhor: x ? x.melhor : {}, criado: x ? x.criado : hoje() };
      if (x) S.musicas = S.musicas.map((y) => (y.id === x.id ? nova : y)); else S.musicas.push(nova);
      salvar(); fecharFolha(); render();
      if (mudouLetra) abrirPalco(nova, 'sinc');
    });
  }

  async function abrirPalco(mus, modo) {
    abrirTela(`<b class="tela-titulo">${esc(mus.titulo)}</b>`, fecharTela);
    const sessao = tela.sessao;
    tela.corpo.innerHTML = `<div class="palco"><div class="video"><div id="yt-alvo"></div><p class="video-msg" id="video-msg">Carregando o vídeo…</p></div><div class="painel" id="painel"></div></div>`;
    let YTx;
    try { YTx = await carregarYT(); } catch (e) {
      if (sessao === tela.sessao) $('#video-msg').textContent = 'Não consegui carregar o YouTube. O vídeo precisa de internet.';
      return;
    }
    if (sessao !== tela.sessao) return;
    let player = null;
    const pronto = await new Promise((res) => {
      player = new YTx.Player('yt-alvo', {
        videoId: mus.video, width: '100%', height: '100%',
        playerVars: { playsinline: 1, rel: 0, modestbranding: 1, origin: location.origin },
        events: {
          onReady: () => res(true),
          onError: (e) => {
            const msg = e.data === 101 || e.data === 150 || e.data === 153
              ? 'O dono deste vídeo não deixa ele tocar fora do YouTube. Procure outra versão (com "lyrics" ou "letra" no nome) e troque o link em Editar.'
              : 'Esse vídeo não pôde ser tocado. Confira o link em Editar.';
            const el = $('#video-msg'); if (el) { el.textContent = msg; el.classList.add('erro'); }
            res(false);
          },
        },
      });
    });
    if (sessao !== tela.sessao) { try { player.destroy(); } catch (e) { /* nada */ } return; }
    $('#video-msg').textContent = '';
    tela.limpar = () => { try { player.destroy(); } catch (e) { /* nada */ } };
    if (!pronto) return;
    if (modo === 'sinc') sincronizar(mus, player); else tocarMusica(mus, player);
  }

  function botaoVel(player) {
    let vel = 1;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sec peq'; b.textContent = 'Velocidade 1x';
    b.addEventListener('click', () => { vel = vel === 1 ? 0.75 : vel === 0.75 ? 0.5 : 1; try { player.setPlaybackRate(vel); } catch (e) { /* nada */ } b.textContent = `Velocidade ${String(vel).replace('.', ',')}x`; });
    return b;
  }

  function sincronizar(mus, player) {
    const n = mus.linhas.length; const marcas = []; let i = 0; let fim = null;
    const painel = $('#painel');
    painel.innerHTML = `<p class="rotulo">Marcar o tempo de cada frase</p>
      <p class="muted peq">Toque em <b>Tocar</b>. Quando a frase destacada <b>começar</b> a ser cantada, toque em <b>Começou!</b> (ou aperte a barra de espaço). Só precisa fazer isso uma vez por música.</p>
      <div class="sinc" aria-live="polite"></div>
      <div class="sinc-acoes"><button type="button" class="btn sec" data-play>Tocar</button><button type="button" class="btn grande" data-marcar>Começou!</button></div>
      <div class="digita-acoes"><button type="button" class="btn sec peq" data-desfazer>Desfazer</button></div>`;
    $('.digita-acoes', painel).appendChild(botaoVel(player));
    const sinc = $('.sinc', painel); const bMarcar = $('[data-marcar]', painel);
    function pintar() {
      const L = (k) => (k >= 0 && k < n ? esc(mus.linhas[k].txt) : '');
      if (i < n) {
        sinc.innerHTML = `<p class="s-ant">${L(i - 1)}</p><p class="s-atual"><small>Frase ${i + 1} de ${n}</small>${L(i)}</p><p class="s-prox">${L(i + 1)}</p>`;
        bMarcar.textContent = 'Começou!';
      } else {
        sinc.innerHTML = `<p class="s-ant">${L(n - 1)}</p><p class="s-atual"><small>Última etapa</small>Toque quando a última frase terminar</p>`;
        bMarcar.textContent = 'Terminou!';
      }
    }
    function marcar() {
      let t = 0; try { t = player.getCurrentTime() || 0; } catch (e) { /* nada */ }
      const antes = i > 0 ? marcas[i - 1] : -1;
      if (t <= antes) t = antes + 0.3;
      // Quem toca no botão sempre chega um pouco atrasado; puxa o começo da frase 0,25 s para trás.
      if (i < n) { marcas[i] = Math.max(antes + 0.05, t - 0.25, 0); i++; pintar(); return; }
      fim = t;
      mus.linhas = mus.linhas.map((l, k) => ({ txt: l.txt, t: Math.round(marcas[k] * 100) / 100 }));
      mus.fim = Math.round(fim * 100) / 100; mus.sinc = true; salvar();
      try { player.pauseVideo(); } catch (e) { /* nada */ }
      modoSinc = null;
      painel.innerHTML = `<div class="pronto-sinc"><p class="rotulo">Tudo marcado</p><h2>Pronto para tocar!</h2>
        <p class="muted">Agora o vídeo vai parar no fim de cada frase e esperar você escrever.</p>
        <div class="linha-btns"><button type="button" class="btn sec" data-refazer>Marcar de novo</button><button type="button" class="btn grande" data-tocar>Tocar e digitar</button></div></div>`;
      $('[data-refazer]', painel).addEventListener('click', () => { try { player.seekTo(0, true); } catch (e) { /* nada */ } sincronizar(mus, player); });
      $('[data-tocar]', painel).addEventListener('click', () => tocarMusica(mus, player));
    }
    bMarcar.addEventListener('click', marcar);
    $('[data-play]', painel).addEventListener('click', (e) => {
      let st = -1; try { st = player.getPlayerState(); } catch (err) { /* nada */ }
      if (st === 1) { player.pauseVideo(); e.target.textContent = 'Tocar'; } else { player.playVideo(); e.target.textContent = 'Pausar'; }
    });
    $('[data-desfazer]', painel).addEventListener('click', () => {
      if (i === 0) return;
      i--; const volta = Math.max(0, (marcas[i] || 0) - 3);
      try { player.seekTo(volta, true); player.playVideo(); } catch (e) { /* nada */ }
      pintar();
    });
    modoSinc = marcar;
    pintar();
  }

  function tocarMusica(mus, player) {
    modoSinc = null;
    const p = perfil(); const painel = $('#painel');
    painel.innerHTML = `<p class="rotulo">Escolha o nível</p>
      <div class="niveis-musica">
        <button type="button" class="nivel-op" data-prop="0.25"><b>Fácil</b><small>Algumas palavras</small></button>
        <button type="button" class="nivel-op" data-prop="0.5"><b>Médio</b><small>Metade das palavras</small></button>
        <button type="button" class="nivel-op" data-prop="1"><b>Difícil</b><small>A frase inteira</small></button>
      </div>`;
    $$('[data-prop]', painel).forEach((b) => b.addEventListener('click', () => comecar(+b.dataset.prop)));
    function comecar(prop) {
      const n = mus.linhas.length; let i = 0; let estado = 'tocando'; let total = 0; let certas = 0; let ctl = null; let timer = null;
      const ini = (k) => mus.linhas[k].t;
      const fimL = (k) => (k + 1 < n ? mus.linhas[k + 1].t - 0.12 : (mus.fim != null ? mus.fim : ini(k) + 6));
      painel.innerHTML = `<div class="karaoke"><p class="k-ant"></p><div class="k-linha"></div><p class="k-estado muted peq" aria-live="polite"></p>
        <div class="digita-acoes"><button type="button" class="btn sec peq" data-repetir>${ICON.som} Ouvir de novo</button><button type="button" class="btn sec peq" data-pular-frase>Pular frase</button></div></div>`;
      $('.karaoke .digita-acoes', painel).appendChild(botaoVel(player));
      const kEstado = $('.k-estado', painel);
      function montarLinha() {
        ctl = linhaDigitavel($('.k-linha', painel), mus.linhas[i].txt, {
          proporcao: prop,
          rotulo: `<p class="rotulo">Frase ${i + 1} de ${n}</p>`,
          aoTerminar: (r) => { total += r.total; certas += r.certas; proxima(); },
        });
        kEstado.textContent = estado === 'tocando' ? 'Ouça… o vídeo para no fim da frase.' : '';
      }
      function proxima() {
        $('.k-ant', painel).textContent = mus.linhas[i].txt;
        i++;
        if (i >= n) { final(); return; }
        montarLinha();
        if (estado === 'esperando') { estado = 'tocando'; kEstado.textContent = 'Ouça… o vídeo para no fim da frase.'; try { player.playVideo(); } catch (e) { /* nada */ } }
        ctl.foco();
      }
      function final() {
        clearInterval(timer);
        const pct = total ? Math.round((certas / total) * 100) : 100;
        mus.melhor = mus.melhor || {};
        const recorde = mus.melhor[p.id] == null || pct > mus.melhor[p.id];
        if (recorde) mus.melhor[p.id] = pct;
        ganharXP(p, 5 + Math.round(certas / 2)); salvar(); som('fim');
        painel.innerHTML = `<div class="pronto-sinc"><p class="rotulo">Música completa</p><h2>${pct}% de acerto</h2>
          <p class="muted">${certas} de ${total} palavras de primeira, sem ajuda.${recorde ? ' Novo recorde!' : ''}</p>
          <div class="linha-btns"><button type="button" class="btn sec" data-sair>Voltar</button><button type="button" class="btn grande" data-denovo>Tocar de novo</button></div></div>`;
        $('[data-sair]', painel).addEventListener('click', fecharTela);
        $('[data-denovo]', painel).addEventListener('click', () => tocarMusica(mus, player));
      }
      $('[data-repetir]', painel).addEventListener('click', () => {
        if (i >= n) return;
        try { player.seekTo(Math.max(0, ini(i) - 0.6), true); player.playVideo(); } catch (e) { /* nada */ }
        estado = 'tocando'; kEstado.textContent = 'Ouça… o vídeo para no fim da frase.'; ctl.foco();
      });
      $('[data-pular-frase]', painel).addEventListener('click', () => { if (ctl) ctl.pularTudo(); });
      montarLinha();
      try { player.seekTo(Math.max(0, ini(0) - 1), true); player.playVideo(); } catch (e) { /* nada */ }
      timer = setInterval(() => {
        if (estado !== 'tocando' || i >= n) return;
        let t = 0; try { t = player.getCurrentTime() || 0; } catch (e) { return; }
        if (t >= fimL(i)) {
          try { player.pauseVideo(); } catch (e) { /* nada */ }
          estado = 'esperando'; kEstado.textContent = 'Sua vez: escreva a frase para o vídeo continuar.'; ctl.foco();
        }
      }, 100);
      const limparAntes = tela.limpar;
      tela.limpar = () => { clearInterval(timer); if (limparAntes) limparAntes(); };
      ctl.foco();
    }
  }

  // ---------- perfil ----------
  function relatorio(p) {
    const c = curso(p); const lang = p.idioma;
    const feitas = LICOES.filter((l) => c.licoes[l.id]);
    const erros = Object.entries(c.itens).filter(([, v]) => v.e > 0).sort((a, b) => b[1].e - a[1].e).slice(0, 15)
      .map(([k, v]) => { const it = itemPorChave(k, lang); return it ? `- ${primeira(it.alvo)} (${it.pt}): errou ${v.e}x` : null; }).filter(Boolean);
    const fb = (p.feedback || []).filter((f) => f.idioma === lang).slice(-15)
      .map((f) => `- ${dataBR(f.data)} ${f.licao}${f.como ? ` · ${{ facil: 'fácil demais', medida: 'na medida', dificil: 'difícil' }[f.como]}` : ''} · ${f.acerto}%${f.texto ? ` · "${f.texto}"` : ''}`);
    const mus = S.musicas.filter((m) => m.idioma === lang);
    return [
      `PASSAPORTE · relatório de ${p.nome}`,
      `Idioma: ${LANG[lang].nome}${lang === 'es' ? ' (da Espanha)' : ''} · começou em ${dataBR(p.criado)} · nível inicial: ${INICIOS[p.inicio] || p.inicio}`,
      `Por que está aprendendo: ${p.motivo || '(não respondeu)'}`,
      `Meta: ${p.meta} XP por dia · sequência: ${sequencia(p)} dias · XP total: ${p.xp || 0}`,
      `Dias estudados nos últimos 14: ${Array.from({ length: 14 }, (_, k) => { const d = new Date(); d.setDate(d.getDate() - k); return (p.dias || {})[dataStr(d)] > 0 ? 1 : 0; }).reduce((a, b) => a + b, 0)}`,
      '',
      `Aulas feitas (${feitas.length} de ${LICOES.length}):`,
      ...feitas.map((l) => `- ${l.id} ${l.titulo}: ${c.licoes[l.id].estrelas} estrelas, ${c.licoes[l.id].acerto}% de acerto, feita ${c.licoes[l.id].vezes}x`),
      '',
      'O que mais erra:', ...(erros.length ? erros : ['- (nada ainda)']),
      '',
      'O que disse sobre as aulas:', ...(fb.length ? fb : ['- (nada ainda)']),
      '',
      `Músicas: ${mus.length ? mus.map((m) => `${m.titulo}${(m.melhor || {})[p.id] != null ? ` (${m.melhor[p.id]}%)` : ''}`).join(', ') : 'nenhuma'}`,
    ].join('\n');
  }

  function renderPerfil(m, p) {
    const c = curso(p);
    const feitas = LICOES.filter((l) => c.licoes[l.id]).length;
    const sabidas = Object.values(c.itens).filter((v) => v.f >= 2).length;
    const dias = Array.from({ length: 28 }, (_, k) => { const d = new Date(); d.setDate(d.getDate() - 27 + k); const xp = (p.dias || {})[dataStr(d)] || 0; return { d, xp }; });
    const instal = instalado()
      ? '<p><b>App instalado neste aparelho.</b></p>'
      : promptInstalar ? '<button class="btn" id="perfil-instalar">Instalar no computador</button>'
        : `<ul class="passos"><li><b>Computador:</b> abra este endereço no Chrome ou no Edge e clique no ícone de instalar na barra de endereço (ou no menu ⋮ › Instalar Passaporte).</li>
           <li><b>iPhone:</b> no Safari, toque em Compartilhar › Adicionar à Tela de Início.</li><li><b>Android:</b> no Chrome, menu ⋮ › Instalar app.</li></ul>`;
    m.innerHTML = `<section class="destaque perfil-cab">
        <div class="avatar grande">${esc(p.nome.slice(0, 1).toUpperCase())}</div>
        <div><p class="rotulo">${esc(LANG[p.idioma].nome)} · desde ${dataBR(p.criado)}</p><h1>${esc(p.nome)}</h1>
        <div class="numeros"><div><b>${p.xp || 0}</b><span>XP</span></div><div><b>${sequencia(p)}</b><span>dias seguidos</span></div><div><b>${feitas}</b><span>aulas</span></div><div><b>${sabidas}</b><span>já sabe</span></div></div></div>
      </section>
      <section class="cartao"><p class="rotulo">Últimas 4 semanas</p>
        <div class="calendario">${dias.map(({ d, xp }) => `<span class="dia${xp >= p.meta ? ' cheio' : xp > 0 ? ' meio' : ''}" title="${dataBR(dataStr(d))}: ${xp} XP"></span>`).join('')}</div>
        <p class="muted peq">Quadrado cheio = meta do dia cumprida.</p></section>
      <section class="cartao destaque-claude">
        <p class="rotulo">Mandar meu progresso pro Claude</p>
        <p>Copie o relatório e cole na conversa com o Claude. Com ele eu vejo o que você mais erra e o que você pediu, e monto as próximas aulas e o próximo nível para você.</p>
        <textarea class="relatorio" readonly rows="6">${esc(relatorio(p))}</textarea>
        <button class="btn" id="copiar-rel">Copiar relatório</button></section>
      <section class="cartao"><p class="rotulo">Ajustes</p>
        <form id="form-ajustes" class="ajustes">
          <label class="campo"><span>Por que você quer aprender?</span><textarea name="motivo" rows="2" maxlength="300">${esc(p.motivo || '')}</textarea></label>
          <fieldset class="campo"><legend>Idioma</legend><div class="seg">
            <label><input type="radio" name="idioma" value="es" ${p.idioma === 'es' ? 'checked' : ''}><span>Espanhol</span></label>
            <label><input type="radio" name="idioma" value="en" ${p.idioma === 'en' ? 'checked' : ''}><span>Inglês</span></label></div>
            <small class="muted">O progresso de cada idioma fica guardado separado.</small></fieldset>
          <fieldset class="campo"><legend>Meta por dia</legend><div class="seg">${METAS.map((x) => `<label><input type="radio" name="meta" value="${x.xp}" ${p.meta === x.xp ? 'checked' : ''}><span>${x.min} min</span></label>`).join('')}</div></fieldset>
          <fieldset class="campo"><legend>Nos diálogos e músicas, digitar</legend><div class="seg">
            ${[['auto', 'Automático'], ['parte', 'Só algumas palavras'], ['tudo', 'A frase inteira']].map(([v, t]) => `<label><input type="radio" name="digitacao" value="${v}" ${(p.digitacao || 'auto') === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>
            <small class="muted">Automático segue o que você responde em "Como foi essa aula?".</small></fieldset>
          <fieldset class="campo"><legend>Voz do app</legend><div class="seg">
            <label><input type="radio" name="vel" value="0.8" ${p.vel < 1 ? 'checked' : ''}><span>Mais devagar</span></label>
            <label><input type="radio" name="vel" value="1" ${!(p.vel < 1) ? 'checked' : ''}><span>Normal</span></label></div>
            ${temSintese && !temVoz(p.idioma) ? `<small class="aviso-voz">Este aparelho não tem voz em ${esc(LANG[p.idioma].nome.toLowerCase())} instalada, então os exercícios de ouvir ficam de fora. No Windows: Configurações › Hora e idioma › Fala › Adicionar vozes › ${p.idioma === 'es' ? 'Español (España)' : 'English (United States)'}.</small>` : ''}</fieldset>
          <label class="check"><input type="checkbox" name="fala" ${p.fala !== false ? 'checked' : ''}><span>Exercícios de falar no microfone ${Rec ? '' : '<small class="muted">(este navegador não reconhece fala; funciona no Chrome e no Edge)</small>'}</span></label>
        </form></section>
      <section class="cartao"><p class="rotulo">Instalar o app</p>${instal}</section>
      <section class="cartao"><p class="rotulo">Pessoas e backup</p>
        <p class="muted peq">Os dados ficam só neste aparelho. Para passar para outro, copie o backup aqui e cole no outro aparelho.</p>
        <div class="linha-btns esq"><button class="btn sec" id="trocar">Trocar de pessoa</button><button class="btn sec" id="add-pessoa">Adicionar pessoa</button>
        <button class="btn sec" id="copiar-backup">Copiar backup</button><button class="btn sec" id="restaurar">Restaurar backup</button><button class="btn perigo" id="apagar-perfil">Apagar este perfil</button></div></section>`;
    $('#copiar-rel', m).addEventListener('click', () => copiar(relatorio(p)));
    const fa = $('#form-ajustes', m);
    fa.addEventListener('change', () => {
      p.motivo = fa.motivo.value.trim(); p.idioma = fa.idioma.value; p.meta = +fa.meta.value;
      p.digitacao = fa.digitacao.value; p.vel = +fa.vel.value; p.fala = fa.fala.checked;
      salvar(); render();
    });
    const pi = $('#perfil-instalar', m); if (pi) pi.addEventListener('click', instalar);
    $('#trocar', m).addEventListener('click', trocarPessoa);
    $('#add-pessoa', m).addEventListener('click', () => renderBoasVindas(true));
    $('#copiar-backup', m).addEventListener('click', () => copiar(JSON.stringify(S)));
    $('#restaurar', m).addEventListener('click', () => {
      folha(`<h3>Restaurar backup</h3><p class="muted">Cole o texto do backup. Isso substitui tudo o que está neste aparelho.</p>
        <textarea id="txt-backup" rows="6" autofocus></textarea><p class="erro-form" id="erro-backup" role="alert"></p>
        <div class="linha-btns"><button class="btn sec" data-acao="nao">Cancelar</button><button class="btn" data-acao="sim">Restaurar</button></div>`,
      { nao: fecharFolha, sim: () => {
        try {
          const d = JSON.parse($('#txt-backup').value);
          if (!d || !Array.isArray(d.perfis)) throw new Error('formato');
          S = { v: 1, perfis: [], musicas: [], atual: null, ...d }; if (!perfil()) S.atual = S.perfis[0] ? S.perfis[0].id : null;
          salvar(); fecharFolha(); render(); aviso('Backup restaurado!');
        } catch (e) { $('#erro-backup').textContent = 'Esse texto não é um backup do Passaporte.'; }
      } });
    });
    $('#apagar-perfil', m).addEventListener('click', () => confirmar('Apagar este perfil?', `Todo o progresso de ${p.nome} neste aparelho vai sumir.`, () => {
      S.perfis = S.perfis.filter((x) => x.id !== p.id); S.atual = S.perfis[0] ? S.perfis[0].id : null; salvar(); aba = 'aulas'; render();
    }, 'Apagar'));
  }

  function trocarPessoa() {
    folha(`<h3>Quem vai estudar agora?</h3>
      <div class="pessoas">${S.perfis.map((x) => `<button class="pessoa${x.id === S.atual ? ' on' : ''}" data-acao="usar" data-id="${x.id}">
        <span class="avatar" data-lang="${x.idioma}">${esc(x.nome.slice(0, 1).toUpperCase())}</span><span><b>${esc(x.nome)}</b><small>${LANG[x.idioma].nome} · ${x.xp || 0} XP</small></span></button>`).join('')}</div>
      <div class="linha-btns"><button class="btn sec" data-acao="nova">Adicionar pessoa</button></div>`,
    {
      usar: (b) => { S.atual = b.dataset.id; salvar(); fecharFolha(); aba = 'aulas'; render(); window.scrollTo(0, 0); },
      nova: () => { fecharFolha(); renderBoasVindas(true); },
    });
  }

  // ---------- teclado ----------
  document.addEventListener('keydown', (e) => {
    if (!$('#folha').hidden) { if (e.key === 'Escape') fecharFolha(); return; }
    if (tela.el.hidden) return;
    if (e.key === 'Escape') { tela.aoFechar && tela.aoFechar(); return; }
    const emCampo = e.target.matches('input, textarea');
    if (modoSinc && e.code === 'Space' && !emCampo) { e.preventDefault(); modoSinc(); return; }
    if (e.key === 'Enter' && !e.shiftKey && !e.target.matches('.digita')) {
      if (!tela.btn.hidden && !tela.btn.disabled) { e.preventDefault(); tela.btn.click(); }
      return;
    }
    if (/^[1-9]$/.test(e.key) && !emCampo && aula && aula.ctl && aula.ctl.tecla) aula.ctl.tecla(+e.key);
  });

  // ---------- começo ----------
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { /* sem offline */ }));
  }
  render();
  // Para os testes automáticos.
  window.__passaporte = { get S() { return S; }, conferir, normFrase, chaveP, semelhanca, idDoVideo, linhasDaLetra, montarLicao, get aula() { return aula; }, LICOES };
}
