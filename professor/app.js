// Telas do Professor: configurar a turma, início, aula (conversa com o professor por voz e texto).
// Todo texto que vem do Claude, do db ou dos alunos entra com textContent.
(function () {
  const VOZES = [['buttery', 'Voz suave'], ['airy', 'Voz leve'], ['glassy', 'Voz clara'], ['rounded', 'Voz redonda']];
  const VELOCIDADES = [[0.8, 'Mais devagar (0,8)'], [1, 'Normal (1)'], [1.2, 'Mais rápido (1,2)']];
  // O teste toca as duas línguas da aula: a voz do navegador usa uma voz para cada uma.
  const FALAS_TESTE = [{ texto: 'Olá! Eu sou o professor de vocês.', idioma: 'pt-BR' }, { texto: '¡Hola! Soy vuestro profesor de español.', idioma: 'es' }];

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
    if (plat) plat.pararOuvir();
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
  // A voz escolhida fica guardada mesmo quando a voz do Claude falta numa abertura: a aula usa a do navegador só enquanto isso.
  const vozPadrao = () => 'buttery';
  const semVozDoClaude = () => !!opcoesVoz().voz && !plat.tem.vozClaude;
  function opcoesVoz(t = turma) {
    const v = (t && t.voz) || vozPadrao();
    const velocidade = (t && t.velocidade) || 1;
    // 'navegador' escolhe sozinho a voz mais natural; 'navegador:<nome>' usa a voz de espanhol que os alunos escolheram de ouvido.
    if (v === 'navegador' || v.startsWith('navegador:')) {
      const vozEs = v.slice('navegador:'.length) || undefined;
      return vozEs ? { navegador: true, vozEs, velocidade } : { navegador: true, velocidade };
    }
    return { voz: v, velocidade };
  }

  function formularioTurma(valores, rotuloSalvar, aoSalvar) {
    const nome1 = h('input', { id: 'nome1', type: 'text', maxlength: '30', autocomplete: 'off', value: valores.nomes[0] || '' });
    const nome2 = h('input', { id: 'nome2', type: 'text', maxlength: '30', autocomplete: 'off', value: valores.nomes[1] || '' });
    const opcao = ([v, r]) => h('option', { value: v, selected: v === valores.voz, texto: r });
    const doNavegador = [['navegador', 'Automática (a mais natural que houver)']];
    if (valores.voz && valores.voz.startsWith('navegador:')) doNavegador.push([valores.voz, valores.voz.slice('navegador:'.length)]);
    const grupoNavegador = h('optgroup', { label: 'Vozes do computador (escolha de ouvido)' }, doNavegador.map(opcao));
    const voz = h('select', { id: 'voz' }, h('optgroup', { label: 'Vozes do Claude' }, VOZES.map(opcao)), grupoNavegador);
    // As vozes de espanhol do navegador chegam depois (o Chrome carrega a lista com atraso).
    if (plat.vozesDeEspanhol) {
      plat.vozesDeEspanhol().then((nomes) => {
        const tem = new Set([...grupoNavegador.querySelectorAll('option')].map((o) => o.value));
        for (const n of nomes) if (!tem.has('navegador:' + n)) grupoNavegador.append(opcao(['navegador:' + n, n]));
      }).catch(() => {});
    }
    const ehNavegador = () => voz.value.startsWith('navegador');
    const anotarVozes = (teste) => {
      if (!plat.listaDeVozes || !dados.salvarDiagnostico) return;
      plat.listaDeVozes().then((vozes) => dados.salvarDiagnostico({
        quando: new Date().toISOString(), navegador: navigator.userAgent, vozClaude: !!plat.tem.vozClaude,
        erroDaVoz: plat.erroDaVoz ? plat.erroDaVoz() : null, estadoVozClaude: plat.estadoVozClaude ? plat.estadoVozClaude() : null, vozes, teste: teste || null
      })).catch(() => {});
    };
    anotarVozes();
    const velocidade = h('select', { id: 'velocidade' }, VELOCIDADES.map(([v, r]) => h('option', { value: String(v), selected: v === valores.velocidade, texto: r })));
    const erro = h('p', { class: 'erro-texto', role: 'alert', hidden: true });
    const dicaVoz = h('p', { class: 'muted peq' });
    const explicarVoz = () => {
      dicaVoz.textContent = ehNavegador()
        ? 'Escolha uma voz, clique em "Testar voz" e compare: fique com a que soar mais humana. O português usa uma voz da mesma família. No Microsoft Edge aparecem vozes "Natural", as mais parecidas com gente de verdade.'
        : !plat.tem.vozClaude
          ? 'A voz do Claude não está disponível agora neste app. A escolha fica guardada; enquanto isso, o professor usa a voz do computador. Para ouvir a voz do Claude ou vozes mais naturais, abra o professor no navegador Microsoft Edge, em claude.ai.'
          : 'O teste toca uma frase em português e uma em espanhol, como na aula.';
    };
    // Com a voz do navegador, mostra quais vozes o professor achou neste computador.
    const vozesUsadas = h('p', { id: 'vozes-usadas', class: 'muted peq', hidden: true });
    const mostrarVozes = async () => {
      vozesUsadas.hidden = true;
      if (!ehNavegador() || !plat.vozesDoNavegador) return;
      const escolha = voz.value;
      const v = await plat.vozesDoNavegador(opcoesVoz({ voz: escolha }));
      if (voz.value !== escolha) return;
      vozesUsadas.textContent = `Vozes deste computador: português, ${v.pt || 'nenhuma (fica a voz padrão)'}; espanhol, ${v.es || 'nenhuma (fica a voz padrão)'}.`;
      vozesUsadas.hidden = false;
    };
    voz.addEventListener('change', () => { explicarVoz(); mostrarVozes(); });
    explicarVoz();
    mostrarVozes();
    const salvar = h('button', { id: 'salvar', class: 'btn grande', type: 'submit', texto: rotuloSalvar });
    const ler = () => ({ nomes: [nome1.value.trim(), nome2.value.trim()], voz: voz.value, velocidade: Number(velocidade.value) });
    const conferir = () => { salvar.disabled = !ler().nomes.every(Boolean); };
    nome1.addEventListener('input', conferir);
    nome2.addEventListener('input', conferir);
    conferir();
    const testar = h('button', { id: 'testar-voz', class: 'btn sec', type: 'button', texto: 'Testar voz', onclick: () => {
      const v = ler();
      plat.pararFala();
      plat.falar(FALAS_TESTE, opcoesVoz({ voz: v.voz, velocidade: v.velocidade })).catch(() => {})
        .then(() => anotarVozes({ voz: v.voz, velocidade: v.velocidade, erro: plat.erroDaVoz ? plat.erroDaVoz() : null }));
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
      h('label', { for: 'voz', texto: 'Voz' }), h('div', { class: 'linha' }, voz, testar), dicaVoz, vozesUsadas,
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

    const reg = registroDaTarefa();
    if (reg) blocos.push(cartaoTarefa(reg));

    const instalar = h('button', { id: 'instalar', class: 'btn sec peq', hidden: true, texto: 'Instalar como app', onclick: () => { plat.instalar().catch(() => {}); } });
    blocos.push(h('nav', { class: 'rodape' },
      h('button', { id: 'ir-progresso', class: 'btn sec peq', type: 'button', texto: 'Progresso', onclick: telaProgresso }),
      h('button', { id: 'ir-ajustes', class: 'btn sec peq', type: 'button', texto: 'Ajustes', onclick: telaAjustes }),
      instalar));
    mostrar('inicio', ...blocos);
    plat.desktop().then((s) => { if (s === 'available') instalar.hidden = false; });
    relogio = setInterval(() => { if (hoje() !== preparo.dia) carregarInicio(); }, 60000);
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
    // A tela pode ter ficado aberta de um dia para o outro: com o dia novo, relê tudo em vez de usar a data de ontem.
    if (hoje() !== preparo.dia) return carregarInicio();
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
      avisoVoz: h('p', { class: 'aviso-voz peq', hidden: true, texto: 'A voz do Claude não está disponível agora neste app, então o professor está usando a voz do computador. Para uma voz mais natural, abra o professor no navegador Microsoft Edge, em claude.ai.' }),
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
        ui.avisoVoz,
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
    ui.avisoVoz.hidden = !semVozDoClaude();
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

  // ---------- fim da aula ----------
  // Consolida a partir do que foi lido antes da aula (alunos e itens), então "Tentar de novo" grava o mesmo resultado.
  async function terminarAula() {
    ui = null;
    mostrar('guardando', cabecalho(), h('div', { class: 'centro' }, h('div', { class: 'carimbo-gira', 'aria-hidden': 'true', texto: 'ES' }), h('p', { class: 'muted', texto: 'Guardando a aula…' })));
    const { ctx, resultado: res } = aula;
    const ids = ctx.presentes.map((p) => p.id);
    try {
      const itens = {};
      for (const id of ids) itens[id] = preparo.itens[id] || [];
      const antes = JSON.parse(JSON.stringify(alunos));
      const { alunos: depois, itens: mudados } = AulaMod.consolidar({ aula: res, presentes: ids, alunos, itens, hoje: ctx.data, unidadeAula: ctx.unidadeId || null });
      for (const id of ids) if (depois[id]) await dados.salvarAluno(depois[id]);
      for (const it of mudados) await dados.salvarItem(it);
      const registro = {
        data: ctx.data, terminada: true, estado: null, tipo: ctx.tipo, presentes: ids, unidade: ctx.unidadeId || null,
        resumo: res.resumo || '', erros: res.erros || [], novos: res.novos || [], historia: res.historia || '',
        tarefa: res.tarefa ? { tipo: res.tarefa.tipo, texto: res.tarefa.texto, feito: {}, producao: {} } : null
      };
      await dados.salvarAula(registro);
      alunos = depois;
      aula = null;
      telaFim(registro, antes, depois);
    } catch (e) {
      mostrar('fim-erro', cabecalho(), h('section', { class: 'cartao centro' },
        h('h1', { texto: 'Não consegui guardar a aula.' }),
        h('p', { class: 'muted', texto: 'A conversa está salva. Confira a internet e tente de novo.' }),
        h('button', { id: 'tentar-fim', class: 'btn', texto: 'Tentar de novo', onclick: terminarAula })));
    }
  }

  const ondeEsta = (unidade) => {
    const u = Programa.unidadePorId(unidade);
    return u ? `${Programa.nivelDe(unidade)} · Unidade ${Programa.posicao(unidade)} de ${Programa.UNIDADES.length}: ${u.titulo}` : '';
  };

  function novidadesDa(registro, antes, depois) {
    const out = [];
    for (const id of registro.presentes) {
      const a = antes[id] || {};
      const d = depois[id] || {};
      const nome = nomeDoAluno(id);
      const checagem = (d.checagens || []).length > (a.checagens || []).length ? d.checagens[d.checagens.length - 1] : null;
      if (d.concluido && !a.concluido) out.push(`${nome} concluiu o B2. ¡Enhorabuena!`);
      else if (d.unidade && d.unidade !== a.unidade) {
        if (!a.unidade) out.push(`${nome} começa em ${ondeEsta(d.unidade)}.`);
        else if (Programa.nivelDe(a.unidade) !== Programa.nivelDe(d.unidade)) out.push(`${nome} passou para o ${Programa.nivelDe(d.unidade)}! Agora: ${ondeEsta(d.unidade)}.`);
        else out.push(`${nome} passou para ${ondeEsta(d.unidade)}.`);
      }
      if (checagem && checagem.resultado === 'reforcar') out.push(`${nome} vai reforçar o ${checagem.nivel} antes de uma nova checagem.`);
      if (d.checagemPendente && !a.checagemPendente) out.push(`Próxima aula: checagem do ${d.checagemPendente} (${nome}).`);
    }
    return out;
  }

  function telaFim(registro, antes, depois) {
    const novidades = novidadesDa(registro, antes, depois);
    const t = registro.tarefa;
    mostrar('fim', cabecalho(),
      h('h1', { texto: '¡Muy bien! Aula terminada.' }),
      h('section', { class: 'cartao destaque' }, h('h2', { texto: 'Resumo' }), h('p', { texto: registro.resumo || 'A aula ficou guardada.' })),
      novidades.length ? h('section', { class: 'cartao' }, h('h2', { texto: 'Novidades' }), h('ul', { class: 'novidades' }, novidades.map((n) => h('li', { texto: n })))) : null,
      t ? h('section', { class: 'cartao tarefa' },
        h('div', { class: 'tarefa-topo' }, h('h2', { texto: 'Tarefa de casa' }), h('span', { class: 'etiqueta', texto: NOMES_TAREFA[t.tipo] || 'Tarefa' })),
        h('p', { class: 'tarefa-texto', texto: t.texto }),
        h('p', { class: 'muted peq', texto: 'Ela fica no início até a próxima aula.' })) : null,
      h('nav', { class: 'rodape' }, h('button', { id: 'voltar', class: 'btn', type: 'button', texto: 'Voltar ao início', onclick: carregarInicio })));
  }

  // ---------- tarefa de casa ----------
  const NOMES_TAREFA = { serie: 'Série', musica: 'Música', ditado: 'Ditado', producao: 'Produção escrita' };
  const URL_PASSAPORTE = 'https://victtorbrennon-gif.github.io/Reposit-rio-teste/idiomas/';
  const registroDaTarefa = () => preparo.recentes.find((a) => a.terminada && a.tarefa) || null;

  function micPara(caixa) {
    let ligado = false;
    let base = '';
    const b = h('button', { class: 'mic', type: 'button', 'aria-label': 'Ditar pelo microfone', 'aria-pressed': 'false' }, svg(ICONE_MIC));
    const pintar = () => { b.classList.toggle('ligado', ligado); b.setAttribute('aria-pressed', String(ligado)); b.hidden = !plat.tem.microfone; };
    b.addEventListener('click', () => {
      if (ligado) { ligado = false; plat.pararOuvir(); return pintar(); }
      base = caixa.value;
      const pedido = plat.ouvir({
        aoParcial: (t) => { caixa.value = juntar(base, t); },
        aoFinal: (t) => { base = juntar(base, t); caixa.value = base; },
        aoEstado: (s) => { ligado = s === 'listening'; pintar(); }
      });
      ligado = true;
      pintar();
      pedido.catch(() => { ligado = false; pintar(); });
    });
    pintar();
    return b;
  }

  function cartaoTarefa(reg) {
    const t = reg.tarefa;
    t.feito = t.feito || {};
    t.producao = t.producao || {};
    const pintores = {};
    const salvar = () => dados.salvarAula(reg);
    const corpo = [
      h('div', { class: 'tarefa-topo' }, h('h2', { texto: 'Tarefa de casa' }), h('span', { class: 'etiqueta', texto: NOMES_TAREFA[t.tipo] || 'Tarefa' })),
      h('p', { class: 'tarefa-texto', texto: t.texto })
    ];
    if (t.tipo === 'musica') corpo.push(h('p', {}, h('a', { id: 'abrir-passaporte', class: 'btn sec', href: URL_PASSAPORTE, texto: 'Abrir o Passaporte' })));
    if (t.tipo === 'ditado' && reg.historia) corpo.push(h('p', {}, h('button', { id: 'fazer-ditado', class: 'btn', type: 'button', texto: 'Fazer o ditado', onclick: () => telaDitado(reg) })));
    if (t.tipo === 'producao') {
      for (const a of turma.alunos) {
        const caixa = h('textarea', { id: `producao-${a.id}`, rows: '3', placeholder: '3 a 5 frases em espanhol sobre o seu dia', 'aria-label': `Produção de ${a.nome}` });
        caixa.value = t.producao[a.id] || '';
        const msg = h('span', { class: 'muted peq', role: 'status' });
        const guardar = h('button', { id: `guardar-${a.id}`, class: 'btn peq', type: 'button', texto: 'Guardar', onclick: async () => {
          const v = caixa.value.trim();
          if (!v) return;
          const antes = { p: t.producao[a.id], f: t.feito[a.id] };
          t.producao[a.id] = v;
          t.feito[a.id] = true;
          pintores[a.id]();
          try { await salvar(); msg.textContent = 'Guardado.'; } catch (e) {
            t.producao[a.id] = antes.p; t.feito[a.id] = antes.f; pintores[a.id]();
            msg.textContent = 'Não consegui guardar. Tente de novo.';
          }
        } });
        corpo.push(h('div', { class: 'producao' }, h('label', { for: caixa.id, texto: a.nome }),
          h('div', { class: 'entrada' }, caixa, micPara(caixa)), h('div', { class: 'linha' }, guardar, msg)));
      }
    }
    const marcas = turma.alunos.map((a) => {
      const b = h('button', { id: `feito-${a.id}`, class: 'feito', type: 'button' });
      pintores[a.id] = () => {
        const f = !!t.feito[a.id];
        b.setAttribute('aria-pressed', String(f));
        b.textContent = f ? `${a.nome}: feito ✓` : `${a.nome}: marcar como feito`;
      };
      b.addEventListener('click', async () => {
        t.feito[a.id] = !t.feito[a.id];
        pintores[a.id]();
        try { await salvar(); } catch (e) { t.feito[a.id] = !t.feito[a.id]; pintores[a.id](); }
      });
      pintores[a.id]();
      return b;
    });
    corpo.push(h('div', { class: 'feitos' }, marcas));
    return h('section', { id: 'tarefa', class: 'cartao tarefa' }, corpo);
  }

  // ---------- ditado ----------
  const frasesDe = (texto) => (String(texto || '').match(/[^.!?…]+[.!?…]+["»”')\]]*|[^.!?…]+$/g) || []).map((s) => s.trim()).filter(Boolean);

  function telaDitado(reg) {
    const frases = frasesDe(reg.historia);
    let i = 0;
    const contador = h('p', { class: 'rotulo' });
    const area = h('div', { class: 'ditado-linha' });
    const ler = () => { plat.pararFala(); plat.falar([{ texto: frases[i], idioma: 'es' }], opcoesVoz()).catch(() => {}); };
    const cartao = h('section', { class: 'cartao destaque' },
      h('h1', { texto: 'Ditado' }),
      h('p', { class: 'muted', texto: 'Ouça a frase e digite palavra por palavra. A próxima palavra só aparece quando a atual estiver certa.' }),
      contador, area,
      h('div', { class: 'linha' }, h('button', { id: 'ouvir-de-novo', class: 'btn sec', type: 'button', texto: 'Ouvir de novo', onclick: ler })));
    mostrar('ditado', cabecalho(), cartao,
      h('nav', { class: 'rodape' }, h('button', { id: 'voltar', class: 'btn sec peq', type: 'button', texto: 'Voltar ao início', onclick: () => { plat.pararFala(); carregarInicio(); } })));

    async function concluir() {
      const ids = reg.presentes && reg.presentes.length ? reg.presentes : turma.alunos.map((a) => a.id);
      for (const id of ids) reg.tarefa.feito[id] = true;
      cartao.replaceChildren(h('div', { class: 'carimbo', 'aria-hidden': 'true', texto: '✓' }), h('h1', { texto: 'Ditado feito!' }),
        h('p', { class: 'muted', texto: 'A tarefa ficou marcada como feita.' }));
      try { await dados.salvarAula(reg); } catch (e) {
        cartao.append(h('p', { class: 'erro-texto', texto: 'Não consegui marcar a tarefa; marque "feito" no início.' }));
      }
    }
    function proxima() {
      if (!area.isConnected) return;
      if (i >= frases.length) return concluir();
      contador.textContent = `Frase ${i + 1} de ${frases.length}`;
      const linha = Ditado.linhaDigitavel(area, frases[i], { proporcao: 1, aoTerminar: () => { i += 1; proxima(); } });
      linha.foco();
      ler();
    }
    reg.tarefa.feito = reg.tarefa.feito || {};
    if (!frases.length) return concluir();
    proxima();
  }

  // ---------- progresso ----------
  const NOMES_ERRO = { verbo: 'verbos', genero: 'gênero', falso_amigo: 'falsos amigos', vocabulario: 'vocabulário', ortografia: 'ortografia', ordem: 'ordem das palavras', preposicao: 'preposições', pronuncia: 'pronúncia', outro: 'outros' };
  const dataBr = (d) => String(d).split('-').reverse().join('/');
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

  function diasSeguidos(dias, dia) {
    const tem = new Set(dias || []);
    let d = tem.has(dia) ? dia : SRS.somarDias(dia, -1);
    let n = 0;
    while (tem.has(d)) { n += 1; d = SRS.somarDias(d, -1); }
    return n;
  }

  function telaProgresso() {
    const dia = hoje();
    const cartoes = turma.alunos.map((t) => {
      const a = alunos[t.id] || alunoNovo(t);
      let onde = 'Ainda sem unidade: a primeira aula decide por onde começar.';
      if (a.concluido) onde = 'B2 concluído. ¡Enhorabuena!';
      else if (a.unidade) onde = ondeEsta(a.unidade);
      const nivel = a.unidade && Programa.NIVEIS.find((n) => n.sigla === Programa.nivelDe(a.unidade));
      const aulas = a.aulas || 0;
      const seguidos = diasSeguidos(a.dias, dia);
      const feitas = a.concluido ? Programa.UNIDADES.length : (a.unidade ? Programa.posicao(a.unidade) - 1 : 0);
      const vencem = (preparo.itens[t.id] || []).filter((i) => i.proximo <= dia).length;
      const erros = Object.entries(a.erros || {}).sort((x, y) => y[1] - x[1]).slice(0, 3);
      const checagens = a.checagens || [];
      return h('section', { class: 'cartao aluno-prog' },
        h('h2', { texto: t.nome }),
        h('p', { class: 'onde', texto: onde }),
        nivel && nivel.nome ? h('p', { class: 'muted peq', texto: `Nível ${nivel.sigla}: ${nivel.nome}` }) : null,
        h('ul', { class: 'numeros' },
          h('li', {}, h('strong', { texto: plural(aulas, 'aula', 'aulas') })),
          h('li', {}, h('strong', { texto: plural(seguidos, 'dia seguido', 'dias seguidos') })),
          h('li', {}, h('strong', { texto: plural(feitas, 'unidade feita', 'unidades feitas') })),
          h('li', {}, h('strong', { texto: plural(vencem, 'item para revisar hoje', 'itens para revisar hoje') }))),
        h('p', {}, h('strong', { texto: 'Erros que mais se repetem: ' }), erros.length ? erros.map(([k, n]) => `${NOMES_ERRO[k] || k} (${n})`).join(', ') : 'nenhum ainda.'),
        checagens.length ? h('p', {}, h('strong', { texto: 'Checagens de nível: ' }),
          checagens.map((c) => `${c.nivel}: ${c.resultado === 'passou' ? 'passou' : 'reforçar'} (${dataBr(c.data)})`).join('; ')) : null);
    });
    mostrar('progresso', cabecalho(), h('h1', { texto: 'Progresso' }), h('div', { class: 'grade' }, cartoes),
      h('nav', { class: 'rodape' }, h('button', { id: 'voltar', class: 'btn sec', type: 'button', texto: 'Voltar ao início', onclick: telaInicio })));
  }

  // ---------- ajustes ----------
  function telaAjustes() {
    const form = formularioTurma({ nomes: turma.alunos.map((a) => a.nome), voz: turma.voz, velocidade: turma.velocidade }, 'Salvar', async (v) => {
      const t = { ...turma, alunos: turma.alunos.map((a, i) => ({ id: a.id, nome: v.nomes[i] })), voz: v.voz, velocidade: v.velocidade };
      await dados.salvarTurma(t);
      for (const a of t.alunos) {
        const atual = alunos[a.id] || alunoNovo(a);
        if (atual.nome !== a.nome) await dados.salvarAluno({ ...atual, nome: a.nome });
      }
      await carregarInicio();
    });
    mostrar('ajustes', cabecalho(), h('section', { class: 'cartao' }, h('h1', { texto: 'Ajustes' }), form),
      h('nav', { class: 'rodape' }, h('button', { id: 'voltar', class: 'btn sec', type: 'button', texto: 'Voltar ao início', onclick: telaInicio })));
  }

  iniciar();
})();
