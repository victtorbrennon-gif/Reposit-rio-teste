// Telas do Professor: configurar a turma, início, aula (conversa com o professor por voz e texto).
// Todo texto que vem do Claude, do db ou dos alunos entra com textContent.
(function () {
  const VOZES = [['buttery', 'Voz macia'], ['airy', 'Voz leve'], ['glassy', 'Voz clara'], ['rounded', 'Voz redonda']];
  const VELOCIDADES = [[0.8, 'Mais devagar (0,8)'], [1, 'Normal (1)'], [1.2, 'Mais rápido (1,2)']];
  const FRASE_TESTE = '¡Hola! Soy vuestro profesor de español.';

  const $ = (s, r = document) => r.querySelector(s);
  function h(tag, props, ...filhos) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'texto') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (v === true) e.setAttribute(k, '');
      else e.setAttribute(k, v);
    }
    for (const f of filhos.flat()) if (f !== null && f !== undefined && f !== false) e.append(f);
    return e;
  }
  const svg = (d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = d; return s; };
  const ICONE_MIC = '<path fill="currentColor" d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12h-2Z"/>';

  let plat = null;
  let dados = null;
  let turma = null;
  let alunos = {};
  let aulaHoje = null;
  let preparo = null;
  let aula = null;
  let relogio = null;
  const hoje = () => SRS.hojeLocal(new Date());

  function mostrar(nome, ...filhos) {
    if (relogio) { clearInterval(relogio); relogio = null; }
    const t = $('#tela');
    t.replaceChildren(...filhos);
    t.dataset.tela = nome;
    window.scrollTo(0, 0);
  }
  const cabecalho = () => h('header', { class: 'marca' }, h('span', { class: 'selo', 'aria-hidden': 'true', texto: 'ES' }), h('span', { texto: 'Professor de Espanhol' }));
  const carregando = () => h('div', { class: 'centro' }, h('div', { class: 'carimbo-gira', 'aria-hidden': 'true', texto: 'ES' }), h('p', { class: 'muted', texto: 'Abrindo a sala de aula…' }));

  // ---------- partida ----------
  async function iniciar() {
    mostrar('carregando', carregando());
    try {
      plat = await Plataforma.criarPlataforma();
    } catch (e) {
      plat = null;
    }
    if (!plat || !plat.tem.professor) return telaSemProfessor();
    if (!plat.tem.dados) return telaSemDados();
    dados = Dados.criarDados(plat.db);
    return carregarInicio();
  }

  function telaSemProfessor() {
    mostrar('sem-professor', cabecalho(), h('section', { class: 'cartao centro' },
      h('h1', { texto: 'Falta o professor' }),
      h('p', { texto: 'Este app precisa ser aberto dentro do Claude, no computador (Chrome ou app do Claude).' })));
  }

  function telaSemDados() {
    mostrar('sem-dados', cabecalho(), h('section', { class: 'cartao centro' },
      h('h1', { texto: 'Não consegui ler os dados das aulas.' }),
      h('p', { class: 'muted', texto: 'Nada foi apagado. Confira a internet e tente de novo.' }),
      h('button', { id: 'tentar-dados', class: 'btn', texto: 'Tentar de novo', onclick: () => (plat.tem.dados ? carregarInicio() : iniciar()) })));
  }

  const alunoNovo = ({ id, nome }) => ({ id, nome, unidade: null, aulasNaUnidade: 0, aulas: 0, dias: [], erros: {}, checagens: [], checagemPendente: null });
  const nomeDoAluno = (id) => { const a = turma && turma.alunos.find((x) => x.id === id); return a ? a.nome : 'Aluno'; };

  async function carregarInicio() {
    mostrar('carregando', carregando());
    try {
      turma = await dados.lerTurma();
      if (!turma) return telaConfigurar();
      const dia = hoje();
      alunos = {};
      const itens = {};
      for (const a of turma.alunos) {
        alunos[a.id] = (await dados.lerAluno(a.id)) || alunoNovo(a);
        itens[a.id] = await dados.lerItens(a.id);
      }
      aulaHoje = await dados.lerAula(dia);
      const recentes = await dados.ultimasAulas(4);
      preparo = { dia, itens, recentes };
    } catch (e) {
      return telaSemDados();
    }
    return telaInicio();
  }

  // ---------- configurar ----------
  const vozPadrao = () => (plat.tem.vozClaude ? 'buttery' : 'navegador');
  function opcoesVoz(t = turma) {
    const v = (t && t.voz) || vozPadrao();
    const velocidade = (t && t.velocidade) || 1;
    return v === 'navegador' ? { navegador: true, velocidade } : { voz: v, velocidade };
  }

  function formularioTurma(valores, rotuloSalvar, aoSalvar) {
    const nome1 = h('input', { id: 'nome1', type: 'text', maxlength: '30', autocomplete: 'off', value: valores.nomes[0] || '' });
    const nome2 = h('input', { id: 'nome2', type: 'text', maxlength: '30', autocomplete: 'off', value: valores.nomes[1] || '' });
    const vozes = plat.tem.vozClaude ? [...VOZES, ['navegador', 'Voz do navegador']] : [['navegador', 'Voz do navegador']];
    const voz = h('select', { id: 'voz' }, vozes.map(([v, r]) => h('option', { value: v, selected: v === valores.voz, texto: r })));
    const velocidade = h('select', { id: 'velocidade' }, VELOCIDADES.map(([v, r]) => h('option', { value: String(v), selected: v === valores.velocidade, texto: r })));
    const erro = h('p', { class: 'erro-texto', role: 'alert', hidden: true });
    const salvar = h('button', { id: 'salvar', class: 'btn grande', type: 'submit', texto: rotuloSalvar });
    const ler = () => ({ nomes: [nome1.value.trim(), nome2.value.trim()], voz: voz.value, velocidade: Number(velocidade.value) });
    const conferir = () => { salvar.disabled = !ler().nomes.every(Boolean); };
    nome1.addEventListener('input', conferir);
    nome2.addEventListener('input', conferir);
    conferir();
    const testar = h('button', { id: 'testar-voz', class: 'btn sec', type: 'button', texto: 'Testar voz', onclick: () => {
      const v = ler();
      plat.falar([{ texto: FRASE_TESTE, idioma: 'es' }], opcoesVoz({ voz: v.voz, velocidade: v.velocidade })).catch(() => {});
    } });
    const form = h('form', { class: 'formulario', onsubmit: async (ev) => {
      ev.preventDefault();
      if (salvar.disabled) return;
      salvar.disabled = true;
      erro.hidden = true;
      try {
        await aoSalvar(ler());
      } catch (e) {
        erro.textContent = 'Não consegui salvar. Tente de novo.';
        erro.hidden = false;
        salvar.disabled = false;
      }
    } },
    h('fieldset', {}, h('legend', { texto: 'Quem são os alunos?' }),
      h('label', { for: 'nome1', texto: 'Aluno 1' }), nome1,
      h('label', { for: 'nome2', texto: 'Aluno 2' }), nome2),
    h('fieldset', {}, h('legend', { texto: 'A voz do professor' }),
      h('label', { for: 'voz', texto: 'Voz' }), h('div', { class: 'linha' }, voz, testar),
      h('label', { for: 'velocidade', texto: 'Velocidade da fala' }), velocidade),
    erro, salvar);
    return form;
  }

  function telaConfigurar() {
    const form = formularioTurma({ nomes: ['', ''], voz: vozPadrao(), velocidade: 1 }, 'Salvar', async (v) => {
      const t = { alunos: [{ id: 'aluno1', nome: v.nomes[0] }, { id: 'aluno2', nome: v.nomes[1] }], voz: v.voz, velocidade: v.velocidade, criadaEm: hoje() };
      await dados.salvarTurma(t);
      await Promise.all(t.alunos.map((a) => dados.salvarAluno(alunoNovo(a))));
      await carregarInicio();
    });
    mostrar('configurar', cabecalho(), h('section', { class: 'cartao' },
      h('h1', { texto: '¡Bienvenidos!' }),
      h('p', { class: 'muted', texto: 'Uma aula por dia, 20 minutos, os dois juntos. A primeira aula é uma conversa para o professor ver por onde cada um começa.' }),
      form));
  }

  // ---------- início ----------
  function telaInicio() {
    const continuar = !!(aulaHoje && aulaHoje.terminada === false && aulaHoje.estado);
    const feita = !!(aulaHoje && aulaHoje.terminada === true);
    const nomes = turma.alunos.map((a) => a.nome);
    const blocos = [cabecalho(), h('h1', { class: 'saudacao', texto: `¡Hola, ${nomes.join(' y ')}!` })];

    if (feita) {
      blocos.push(h('section', { class: 'cartao destaque' },
        h('h2', { texto: 'A aula de hoje está feita.' }),
        h('p', { texto: '¡Hasta mañana! Amanhã tem mais 20 minutos.' })));
    } else {
      const comecar = h('button', { id: 'comecar', class: 'btn grande', texto: continuar ? 'Continuar a aula de hoje' : 'Começar a aula de hoje', onclick: () => comecarAula(continuar) });
      if (continuar) {
        const quem = (aulaHoje.estado.ctx.presentes || []).map((p) => p.nome).join(' e ');
        blocos.push(h('section', { class: 'cartao destaque' },
          h('h2', { texto: 'A aula de hoje ficou pela metade.' }),
          h('p', { class: 'muted', texto: `Com ${quem}. Ela continua de onde parou.` }), comecar));
      } else {
        const marcar = () => { comecar.disabled = !turma.alunos.some((a) => $(`#presente-${a.id}`).checked); };
        const caixas = turma.alunos.map((a) => h('label', { class: 'presenca' },
          h('input', { type: 'checkbox', id: `presente-${a.id}`, checked: true, onchange: marcar }), h('span', { texto: a.nome })));
        blocos.push(h('section', { class: 'cartao destaque' },
          h('h2', { texto: 'Quem está na aula hoje?' }), h('div', { class: 'presencas' }, caixas), comecar));
      }
    }

    const instalar = h('button', { id: 'instalar', class: 'btn sec peq', hidden: true, texto: 'Instalar como app', onclick: () => { plat.instalar().catch(() => {}); } });
    blocos.push(h('nav', { class: 'rodape' }, instalar));
    mostrar('inicio', ...blocos);
    plat.desktop().then((s) => { if (s === 'available') instalar.hidden = false; });
  }

  // ---------- começar ----------
  function montarContexto(presentes) {
    const dia = preparo.dia;
    const deles = presentes.map((p) => alunos[p.id]);
    let tipo = 'normal';
    let checagemDe = null;
    if (deles.some((a) => !a.unidade)) tipo = 'diagnostico';
    else {
      const c = deles.find((a) => a.checagemPendente);
      if (c) { tipo = 'checagem'; checagemDe = { id: c.id, nome: nomeDoAluno(c.id), nivel: c.checagemPendente }; }
    }
    const vencidos = {};
    for (const p of presentes) vencidos[p.id] = SRS.vencidos(preparo.itens[p.id] || [], dia);
    const comTarefa = preparo.recentes.filter((a) => a.data < dia && a.tarefa);
    return {
      data: dia, tipo, presentes, checagemDe,
      unidadeId: Programa.unidadeDaAula(deles),
      vencidos,
      tarefaAnterior: comTarefa.length ? comTarefa[0].tarefa : null,
      tarefasRecentes: comTarefa.slice(0, 3).map((a) => a.tarefa.tipo)
    };
  }

  const deps = () => ({ perguntar: plat.perguntar, agora: () => Date.now() });

  function comecarAula(continuar) {
    if (continuar) {
      aula = AulaMod.Aula.restaurar(aulaHoje.estado, deps());
      telaAula();
      if (aula.terminada) return terminarAula();
      if (!aula.blocoIniciado) rodar((aoTexto) => aula.iniciarBloco({ aoTexto }));
      return;
    }
    const presentes = turma.alunos.filter((a) => $(`#presente-${a.id}`).checked).map((a) => ({ id: a.id, nome: a.nome }));
    if (!presentes.length) return;
    aula = new AulaMod.Aula(montarContexto(presentes), deps());
    telaAula();
    // O primeiro pedido ao Claude sai direto do clique (ele pede consentimento); a gravação vai na fila do documento.
    rodar((aoTexto) => aula.iniciarBloco({ aoTexto }));
    salvarEstado();
  }

  function salvarEstado() {
    if (!aula) return Promise.resolve();
    const registro = {
      data: aula.ctx.data, terminada: false, tipo: aula.ctx.tipo,
      presentes: aula.ctx.presentes.map((p) => p.id), unidade: aula.ctx.unidadeId || null,
      estado: aula.serializar()
    };
    return dados.salvarAula(registro).then(() => { avisoSalvo(true); }, () => { avisoSalvo(false); });
  }

  // ---------- aula ----------
  let ui = null;
  let pensando = false;
  let falando = 0;
  let ouvindo = false;
  let pendente = null;
  let provisorio = [];

  function telaAula() {
    pensando = false; falando = 0; ouvindo = false; pendente = null; provisorio = [];
    document.body.dataset.pensando = '0';
    const botao = (id, texto, fn, classe = 'btn sec peq') => h('button', { id, class: classe, type: 'button', texto, onclick: fn });
    ui = {
      bloco: h('span', { id: 'bloco-nome', class: 'bloco-nome' }),
      passos: h('span', { class: 'passos' }),
      relogio: h('span', { id: 'relogio', class: 'relogio', role: 'timer' }),
      transcricao: h('div', { id: 'transcricao', class: 'transcricao', 'aria-live': 'polite' }),
      aviso: h('div', { id: 'aviso', class: 'aviso', role: 'alert', hidden: true }),
      avisoMsg: h('span', { class: 'msg' }),
      tentar: botao('tentar', 'Tentar de novo', () => { if (pendente && !pensando) rodar(pendente); }, 'btn peq'),
      salvo: h('span', { class: 'salvo muted peq' }),
      vez: h('div', { id: 'vez', class: 'vez' }),
      repete: botao('repete', 'Repete', () => repetir(1)),
      devagar: botao('devagar', 'Mais devagar', () => repetir(0.75)),
      naoEntendi: botao('nao-entendi', 'Não entendi', () => pedirAjuda('nao-entendi')),
      emPortugues: botao('em-portugues', 'Em português', () => pedirAjuda('em-portugues')),
      passo: botao('passo', 'Passo', () => pedirAjuda('passo')),
      caixa: h('textarea', { id: 'caixa', rows: '2', placeholder: 'Responda aqui, ou fale pelo microfone', 'aria-label': 'Sua resposta' }),
      mic: h('button', { id: 'mic', class: 'mic', type: 'button', 'aria-label': 'Falar pelo microfone', 'aria-pressed': 'false', hidden: !plat.tem.microfone }, svg(ICONE_MIC)),
      enviar: h('button', { id: 'enviar', class: 'btn', type: 'button', texto: 'Enviar' })
    };
    ui.aviso.append(ui.avisoMsg, ui.tentar);
    ui.mic.addEventListener('click', alternarMic);
    ui.enviar.addEventListener('click', enviar);
    ui.caixa.addEventListener('input', () => { baseDitado = ui.caixa.value; atualizarControles(); });
    ui.caixa.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); enviar(); } });

    mostrar('aula', h('section', { class: 'aula' },
      h('header', { class: 'aula-topo' },
        h('div', { class: 'bloco' }, h('span', { class: 'rotulo', texto: 'Bloco' }), ui.bloco, ui.passos),
        ui.relogio,
        botao('mais5', '+5 minutos', () => { aula.maisCinco(); atualizarRelogio(); salvarEstado(); }),
        botao('sair', 'Sair', sair)),
      ui.transcricao,
      ui.aviso,
      h('div', { class: 'painel' },
        h('div', { class: 'painel-topo' }, ui.vez, ui.salvo),
        h('div', { class: 'ajuda', role: 'group', 'aria-label': 'Ajuda' }, ui.repete, ui.devagar, ui.naoEntendi, ui.emPortugues, ui.passo),
        h('div', { class: 'entrada' }, ui.caixa, ui.mic, ui.enviar))));
    renderTranscricao();
    atualizarTopo();
    atualizarControles();
    relogio = setInterval(atualizarRelogio, 1000);
  }

  function bolha(e) {
    if (e.quem === 'professor') {
      return h('div', { class: `fala prof${e.idioma === 'es' ? ' es' : ''}` },
        e.idioma === 'es' ? h('span', { class: 'lingua', texto: 'ES' }) : null, h('span', { class: 'txt', texto: e.texto }));
    }
    if (e.quem === 'sistema') return h('div', { class: 'fala sistema' }, h('span', { class: 'txt', texto: e.texto }));
    return h('div', { class: 'fala aluno' }, h('span', { class: 'quem', texto: e.quem === 'todos' ? 'Todos' : nomeDoAluno(e.quem) }), h('span', { class: 'txt', texto: e.texto }));
  }

  function renderTranscricao() {
    if (!ui) return;
    const itens = [...aula.transcricao, ...provisorio].map(bolha);
    if (pensando && !provisorio.some((p) => p.quem === 'professor')) itens.push(h('div', { class: 'fala pensando', 'aria-label': 'O professor está pensando' }, h('span'), h('span'), h('span')));
    ui.transcricao.replaceChildren(...itens);
    ui.transcricao.scrollTop = ui.transcricao.scrollHeight;
  }

  function atualizarTopo() {
    if (!ui) return;
    ui.bloco.textContent = Prompts.NOMES_BLOCO[aula.bloco] || '';
    ui.passos.textContent = aula.bloco ? `${Math.min(aula.indice + 1, aula.blocos.length)} de ${aula.blocos.length}` : '';
    const v = aula.vez;
    ui.vez.textContent = v ? `Vez de: ${v === 'todos' ? 'todos' : nomeDoAluno(v)}` : '';
    atualizarRelogio();
  }

  function atualizarRelogio() {
    if (!ui || !aula) return;
    const s = Math.max(0, aula.segundosRestantes());
    ui.relogio.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    ui.relogio.classList.toggle('acabou', s <= 0 && aula.blocoIniciado);
  }

  function atualizarControles() {
    if (!ui) return;
    const ativo = !pensando && aula.blocoIniciado && !aula.terminada;
    const falas = aula.ultimaResposta && aula.ultimaResposta.falas.length;
    ui.enviar.disabled = !ativo || !ui.caixa.value.trim();
    ui.mic.disabled = !ativo || (falando > 0 && !ouvindo);
    ui.mic.hidden = !plat.tem.microfone;
    ui.mic.classList.toggle('ligado', ouvindo);
    ui.mic.setAttribute('aria-pressed', String(ouvindo));
    ui.repete.disabled = pensando || !falas;
    ui.devagar.disabled = pensando || !falas;
    for (const b of [ui.naoEntendi, ui.emPortugues, ui.passo]) b.disabled = !ativo;
  }

  function setPensando(v) {
    pensando = v;
    document.body.dataset.pensando = v ? '1' : '0';
    renderTranscricao();
    atualizarControles();
  }

  function avisoSalvo(ok) {
    if (ui) ui.salvo.textContent = ok ? '' : 'Não consegui salvar a aula agora; ela continua.';
  }

  function mostrarAviso(code) {
    ui.aviso.hidden = false;
    if (code === 'not_granted') {
      ui.avisoMsg.textContent = 'Sem permissão para o professor falar com o Claude. Permita e recarregue a página.';
      ui.tentar.hidden = true;
    } else {
      ui.avisoMsg.textContent = code === 'rate_limited'
        ? 'O professor precisa de um minuto. Espere um pouco e tente de novo.'
        : 'O professor precisa de um minuto. A conexão falhou; tente de novo.';
      ui.tentar.hidden = false;
    }
  }

  function falarFala(f) {
    falando += 1;
    atualizarControles();
    return Promise.resolve(plat.adicionarFala(f, opcoesVoz())).catch(() => {}).finally(() => { falando -= 1; atualizarControles(); });
  }

  // Faz um pedido ao Claude (abrir bloco, resposta ou ajuda). Em erro, nada muda na aula e "Tentar de novo" repete o mesmo pedido.
  async function rodar(acao) {
    pendente = acao;
    if (ui) ui.aviso.hidden = true;
    let tratadas = 0;
    const aoTexto = (texto) => {
      if (!ui) return;
      const fs = Protocolo.falasCompletas(texto);
      while (tratadas < fs.length) {
        const f = fs[tratadas++];
        provisorio.push({ quem: 'professor', texto: f.texto, idioma: f.idioma });
        renderTranscricao();
        falarFala(f);
      }
    };
    setPensando(true);
    const deQual = aula;
    let r;
    try {
      r = await acao(aoTexto);
    } catch (e) {
      if (aula !== deQual) return;
      provisorio = provisorio.filter((p) => p.quem !== 'professor');
      setPensando(false);
      mostrarAviso(e && e.code);
      return;
    }
    if (aula !== deQual) return;
    pendente = null;
    provisorio = [];
    for (const f of r.falas.slice(tratadas)) falarFala(f);
    atualizarTopo();
    setPensando(false);
    salvarEstado();
    if (r.fim) {
      if (aula.terminada) return terminarAula();
      return rodar((t) => aula.iniciarBloco({ aoTexto: t }));
    }
  }

  const quemResponde = () => aula.vez || aula.proximoAluno() || 'todos';

  async function enviar() {
    if (!ui || ui.enviar.disabled) return;
    await plat.pararOuvir();
    ouvindo = false;
    const texto = ui.caixa.value.trim();
    if (!texto || pensando) return atualizarControles();
    const quem = quemResponde();
    ui.caixa.value = '';
    baseDitado = '';
    provisorio = [{ quem, texto }];
    rodar((aoTexto) => aula.responder(quem, texto, { aoTexto }));
  }

  async function pedirAjuda(tipo) {
    if (pensando) return;
    await plat.pararOuvir();
    ouvindo = false;
    const quem = quemResponde();
    const r = aula.ultimaResposta;
    if (tipo === 'passo' && r && r.modelo) aula.transcricao.push({ quem: 'sistema', texto: `Resposta modelo: ${r.modelo}` });
    provisorio = [];
    rodar((aoTexto) => aula.ajuda(tipo, quem, { aoTexto }));
  }

  async function repetir(velocidade) {
    const r = aula.ultimaResposta;
    if (!r || !r.falas.length) return;
    await plat.pararOuvir();
    ouvindo = false;
    plat.pararFala();
    const op = opcoesVoz();
    falando += 1;
    atualizarControles();
    try { await plat.falar(r.falas, { ...op, velocidade: velocidade === 1 ? op.velocidade : velocidade }); } catch (e) { /* sem voz: o texto está na tela */ }
    falando -= 1;
    atualizarControles();
  }

  // Microfone: start() sai direto do clique. O texto ditado cai na caixa, que continua editável.
  let baseDitado = '';
  const juntar = (a, b) => (a.trim() ? `${a.trimEnd()} ${String(b).trim()}` : String(b).trim());
  function alternarMic() {
    if (ouvindo) {
      ouvindo = false;
      plat.pararOuvir();
      return atualizarControles();
    }
    plat.pararFala();
    baseDitado = ui.caixa.value;
    const pedido = plat.ouvir({
      aoParcial: (t) => { ui.caixa.value = juntar(baseDitado, t); atualizarControles(); },
      aoFinal: (t) => { baseDitado = juntar(baseDitado, t); ui.caixa.value = baseDitado; atualizarControles(); },
      aoEstado: (estado) => { ouvindo = estado === 'listening'; atualizarControles(); }
    });
    ouvindo = true;
    atualizarControles();
    pedido.catch(() => { ouvindo = false; atualizarControles(); });
  }

  async function sair() {
    plat.pararFala();
    await plat.pararOuvir();
    ouvindo = false;
    await salvarEstado();
    aula = null;
    ui = null;
    return carregarInicio();
  }

  // Fim da aula: a Task 9 consolida o resultado e mostra a tarefa de casa.
  async function terminarAula() {
    await salvarEstado();
    ui = null;
    mostrar('fim', cabecalho(), h('section', { class: 'cartao centro' },
      h('h1', { texto: '¡Muy bien! Aula terminada.' }),
      h('button', { class: 'btn', texto: 'Voltar ao início', onclick: () => { aula = null; carregarInicio(); } })));
  }

  iniciar();
})();
