// Linha de digitação: a frase aparece com lacunas e a próxima palavra só vem quando a atual foi digitada.
// Copiado de idiomas/app.js (Passaporte: chaveP nas linhas 46–56, linhaDigitavel nas linhas 353–413),
// com os ajudantes ($, esc, shuffle) trazidos junto. O Passaporte não muda.
(function () {
  const $ = (sel, el = document) => el.querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const semAcento = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
  const basico = (s) => String(s).normalize('NFC').toLowerCase().replace(/[’‘`´]/g, "'")
    .replace(/[¿¡?!.,;:"“”«»()…\-–—]/g, ' ').replace(/\s+/g, ' ').trim();
  const chaveP = (w) => semAcento(basico(w)).replace(/['\s]/g, '');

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

  const Ditado = { linhaDigitavel, chaveP };
  if (typeof module === 'object' && module.exports) module.exports = Ditado; else window.Ditado = Ditado;
})();
