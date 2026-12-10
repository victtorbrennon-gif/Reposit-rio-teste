// Controle da aula: blocos com tempo, conversa com o Claude por bloco, vez de cada aluno,
// retomada depois de fechar a página, e a consolidação do resultado no fim.
(function () {
  const Pr = () => globalThis.Prompts;
  const Pt = () => globalThis.Protocolo;
  const S = () => globalThis.SRS;
  const G = () => globalThis.Programa;
  const copia = (v) => JSON.parse(JSON.stringify(v));

  const ROTULO_AJUDA = { 'nao-entendi': 'não entendeu', 'em-portugues': 'pediu em português', passo: 'passou a vez' };

  class Aula {
    constructor(ctx, deps) {
      this.ctx = ctx;
      this.deps = deps;
      this.blocos = Pr().BLOCOS[ctx.tipo].map(([b, m]) => [b, m]);
      this.indice = 0;
      this.vez = null;
      this.esperando = false;
      this.terminada = false;
      this.ultimaResposta = null;
      this.ultimoAluno = null;
      this.transcricao = [];
      this.resultado = { certos: [], erros: [], novos: [], historia: '', resumo: '', tarefa: null, avanca: {}, nivel: {}, checagem: {} };
      this.abertura = null;
      this.mensagens = [];
      this.blocoIniciado = false;
      this.inicioMs = 0;
      this.usadoAntes = 0;
    }

    get bloco() { return this.blocos[this.indice] ? this.blocos[this.indice][0] : null; }
    get tier() { return Pr().tierDe(this.ctx.tipo); }

    nomeDe(id) {
      if (id === 'todos') return 'Todos';
      const p = this.ctx.presentes.find((x) => x.id === id);
      return p ? p.nome : 'Aluno';
    }

    segundosUsados() {
      return this.blocoIniciado ? this.usadoAntes + (this.deps.agora() - this.inicioMs) / 1000 : 0;
    }

    segundosRestantes() {
      const b = this.blocos[this.indice];
      if (!b) return 0;
      return Math.ceil(b[1] * 60 - this.segundosUsados());
    }

    maisCinco() {
      if (this.blocos[this.indice]) this.blocos[this.indice][1] += 5;
    }

    async iniciarBloco({ aoTexto } = {}) {
      const [bloco, minutos] = this.blocos[this.indice];
      const aprendidoHoje = this.resultado.novos.map((n) => ({ es: n.es, pt: n.pt }));
      const abertura = {
        role: 'user',
        content: Pr().instrucoes({ ...this.ctx, bloco, minutos, aprendidoHoje }) + '\n\n' + Pr().abrirBloco(bloco)
      };
      const texto = await this.deps.perguntar([abertura], { aoTexto, tier: this.tier });
      this.abertura = abertura;
      this.mensagens = [{ role: 'assistant', content: texto }];
      this.blocoIniciado = true;
      this.inicioMs = this.deps.agora();
      this.usadoAntes = 0;
      return this.aplicar(texto);
    }

    async responder(alunoId, texto, { aoTexto } = {}) {
      let content = Pr().mensagemAluno(this.nomeDe(alunoId), texto);
      if (this.segundosRestantes() <= 0) content += '\n' + Pr().AVISO_TEMPO;
      return this.turno({ role: 'user', content }, alunoId, { quem: alunoId, texto }, aoTexto);
    }

    async ajuda(tipo, alunoId, { aoTexto } = {}) {
      const nome = this.nomeDe(alunoId);
      const content = Pr().mensagemAjuda(tipo, nome);
      return this.turno({ role: 'user', content }, alunoId, { quem: 'sistema', texto: `${nome} ${ROTULO_AJUDA[tipo] || tipo}.` }, aoTexto);
    }

    async turno(msg, alunoId, entrada, aoTexto) {
      const texto = await this.deps.perguntar([this.abertura, ...this.mensagens, msg], { aoTexto, tier: this.tier });
      this.mensagens.push(msg, { role: 'assistant', content: texto });
      this.transcricao.push(entrada);
      if (alunoId && alunoId !== 'todos') this.ultimoAluno = alunoId;
      return this.aplicar(texto);
    }

    proximoAluno() {
      const ids = this.ctx.presentes.map((p) => p.id);
      if (!ids.length) return null;
      const i = ids.indexOf(this.ultimoAluno);
      return i < 0 ? ids[0] : ids[(i + 1) % ids.length];
    }

    aplicar(texto) {
      const r = Pt().lerResposta(texto, this.ctx.presentes);
      this.ultimaResposta = r;
      for (const f of r.falas) this.transcricao.push({ quem: 'professor', texto: f.texto, idioma: f.idioma });
      const res = this.resultado;
      res.certos.push(...r.certos);
      res.erros.push(...r.erros);
      res.novos.push(...r.novos);
      if (r.historia) res.historia = r.historia;
      if (r.resumo) res.resumo = r.resumo;
      if (r.tarefa) res.tarefa = r.tarefa;
      Object.assign(res.avanca, r.avanca);
      Object.assign(res.nivel, r.nivel);
      Object.assign(res.checagem, r.checagem);
      if (r.fim) {
        this.indice += 1;
        this.blocoIniciado = false;
        this.abertura = null;
        this.mensagens = [];
        this.vez = null;
        this.esperando = false;
        if (this.indice >= this.blocos.length) this.terminada = true;
      } else {
        this.esperando = r.espera;
        this.vez = r.vez || this.proximoAluno();
      }
      return r;
    }

    serializar() {
      return copia({
        ctx: this.ctx, blocos: this.blocos, indice: this.indice, vez: this.vez, esperando: this.esperando,
        terminada: this.terminada, ultimaResposta: this.ultimaResposta, ultimoAluno: this.ultimoAluno,
        transcricao: this.transcricao, resultado: this.resultado, abertura: this.abertura, mensagens: this.mensagens,
        blocoIniciado: this.blocoIniciado, usado: this.segundosUsados()
      });
    }

    static restaurar(obj, deps) {
      const a = new Aula(obj.ctx, deps);
      for (const k of ['blocos', 'indice', 'vez', 'esperando', 'terminada', 'ultimaResposta', 'ultimoAluno', 'transcricao', 'resultado', 'abertura', 'mensagens', 'blocoIniciado']) {
        if (obj[k] !== undefined) a[k] = copia(obj[k]);
      }
      a.usadoAntes = obj.usado || 0;
      a.inicioMs = deps.agora();
      return a;
    }
  }

  // Aplica o resultado da aula aos alunos presentes e aos itens de revisão. Quem faltou não muda.
  function consolidar({ aula, presentes, alunos, itens, hoje, unidadeAula }) {
    const s = S();
    const g = G();
    const out = {};
    for (const [id, a] of Object.entries(alunos)) out[id] = copia(a);
    const estao = new Set(presentes);
    const existentes = new Map();
    for (const id of presentes) for (const it of (itens[id] || [])) existentes.set(it.id, it);
    const mudados = new Map();
    const atual = (id) => mudados.get(id) || existentes.get(id) || null;

    const erros = (aula.erros || []).filter((e) => estao.has(e.aluno));
    const certos = (aula.certos || []).filter((c) => estao.has(c.aluno));

    const comErro = new Set();
    for (const e of erros) {
      const al = out[e.aluno];
      al.erros = al.erros || {};
      al.erros[e.tipo] = (al.erros[e.tipo] || 0) + 1;
      const id = s.idItem(e.aluno, e.certo);
      if (!e.certo || comErro.has(id)) continue;
      comErro.add(id);
      const it = atual(id) || s.novoItem({ aluno: e.aluno, es: e.certo, pt: e.nota }, hoje);
      mudados.set(id, s.agendar(it, false, hoje));
    }

    const comAcerto = new Set();
    for (const c of certos) {
      const id = s.idItem(c.aluno, c.es);
      if (comErro.has(id) || comAcerto.has(id)) continue;
      comAcerto.add(id);
      const it = existentes.get(id);
      if (it && it.proximo <= hoje) mudados.set(id, s.agendar(it, true, hoje));
    }

    for (const n of (aula.novos || [])) {
      const alvos = n.aluno === 'todos' ? presentes : (estao.has(n.aluno) ? [n.aluno] : []);
      for (const al of alvos) {
        const id = s.idItem(al, n.es);
        if (!atual(id)) mudados.set(id, s.novoItem({ aluno: al, es: n.es, pt: n.pt }, hoje));
      }
    }

    for (const id of presentes) {
      const a = out[id];
      if (!a) continue;
      a.aulas = (a.aulas || 0) + 1;
      a.dias = [...new Set([...(a.dias || []), hoje])].sort().slice(-60);
      a.aulasNaUnidade = a.aulasNaUnidade || 0;
      if (a.unidade === unidadeAula) a.aulasNaUnidade += 1;

      const ch = aula.checagem && aula.checagem[id];
      const nv = aula.nivel && aula.nivel[id];
      if (nv) {
        a.unidade = g.unidadePorId(nv) ? nv : 'a1-01';
        a.aulasNaUnidade = 0;
        a.checagemPendente = null;
      } else if (ch) {
        const nivel = a.checagemPendente || g.nivelDe(a.unidade);
        a.checagens = [...(a.checagens || []), { nivel, resultado: ch.resultado, comentario: ch.comentario || '', data: hoje }];
        a.checagemPendente = null;
        a.aulasNaUnidade = 0;
        if (ch.resultado === 'passou') {
          const prox = g.proximoNivel(nivel);
          if (prox) a.unidade = g.primeiraDoNivel(prox);
          else a.concluido = true;
        }
      } else if (a.unidade && a.unidade === unidadeAula && !a.checagemPendente) {
        const acertos = certos.filter((c) => c.aluno === id).length;
        const tentativas = acertos + erros.filter((e) => e.aluno === id).length;
        if (g.deveAvancar({ sinal: !!(aula.avanca && aula.avanca[id]), acertos, tentativas, aulasNaUnidade: a.aulasNaUnidade })) {
          if (g.ultimaDoNivel(a.unidade)) a.checagemPendente = g.nivelDe(a.unidade);
          else { a.unidade = g.proximaUnidade(a.unidade); a.aulasNaUnidade = 0; }
        }
      }
    }
    return { alunos: out, itens: [...mudados.values()] };
  }

  const AulaMod = { Aula, consolidar };
  if (typeof module === 'object' && module.exports) module.exports = AulaMod; else window.AulaMod = AulaMod;
})();
