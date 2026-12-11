// Dados da turma no db do artifact, tudo sob professor/ (só o dono lê e escreve).
// Regras do db: leitura com prazo; vazio só vale como vazio se veio do servidor; uma escrita por vez em cada documento.
(function () {
  const copia = (v) => (v === undefined || v === null ? v : JSON.parse(JSON.stringify(v)));
  const erro = (code, msg) => Object.assign(new Error(msg || code), { code });

  function criarDados(db, { prazoMs = 10000, raiz = 'professor' } = {}) {
    const base = `${raiz}/turma`;
    const filas = new Map();

    const comPrazo = (promessa) => new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(erro('prazo', 'O db não respondeu a tempo.')), prazoMs);
      Promise.resolve(promessa).then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
    });

    async function lerDoc(path) {
      const s = await comPrazo(db.doc(path).get());
      if (s.exists) return copia(s.data());
      if (s.metadata && s.metadata.fromCache) throw erro('sem-certeza', 'Leitura do cache sem o documento.');
      return null;
    }

    function escrever(path, valor) {
      const antes = filas.get(path) || Promise.resolve();
      const agora = antes.catch(() => {}).then(() => db.doc(path).set(copia(valor)));
      filas.set(path, agora);
      return agora;
    }

    async function lerLista(consulta) {
      const s = await comPrazo(consulta.get());
      return s.docs.map((d) => copia(d.data()));
    }

    return {
      lerTurma: () => lerDoc(base),
      salvarTurma: (t) => escrever(base, t),
      // As vozes que o computador tem e o último teste de voz: o Claude lê isso para ajustar a voz de longe.
      salvarDiagnostico: (d) => escrever(`${raiz}/diagnostico`, d),
      lerAluno: (id) => lerDoc(`${base}/alunos/${id}`),
      salvarAluno: (a) => escrever(`${base}/alunos/${a.id}`, a),
      lerItens: (alunoId) => lerLista(db.collection(`${base}/itens`).where('aluno', '==', alunoId)),
      salvarItem: (i) => escrever(`${base}/itens/${i.id}`, i),
      lerAula: (data) => lerDoc(`${base}/aulas/${data}`),
      salvarAula: (a) => escrever(`${base}/aulas/${a.data}`, a),
      ultimasAulas: (n) => lerLista(db.collection(`${base}/aulas`).orderBy('data', 'desc').limit(n))
    };
  }

  const Dados = { criarDados };
  if (typeof module === 'object' && module.exports) module.exports = Dados; else window.Dados = Dados;
})();
