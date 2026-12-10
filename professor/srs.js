// Revisão espaçada: cada item volta depois de 1, 3, 7, 16, 35 e 90 dias; um erro faz voltar em 1 dia.
(function () {
  const INTERVALOS = [1, 3, 7, 16, 35, 90];

  const dois = (n) => String(n).padStart(2, '0');
  const formatar = (d) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;

  function somarDias(data, n) {
    const [y, m, d] = data.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + n);
    return formatar(dt);
  }

  const hojeLocal = (agora = new Date()) => formatar(agora);

  function idItem(alunoId, es) {
    const slug = String(es).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
    return `${alunoId}__${slug}`;
  }

  function novoItem({ aluno, es, pt }, hoje) {
    return { id: idItem(aluno, es), aluno, es, pt, etapa: 0, proximo: somarDias(hoje, INTERVALOS[0]), acertos: 0, erros: 0 };
  }

  function agendar(item, acertou, hoje) {
    if (acertou) {
      const etapa = Math.min(item.etapa + 1, INTERVALOS.length - 1);
      return { ...item, etapa, proximo: somarDias(hoje, INTERVALOS[etapa]), acertos: item.acertos + 1 };
    }
    return { ...item, etapa: 0, proximo: somarDias(hoje, INTERVALOS[0]), erros: item.erros + 1 };
  }

  function vencidos(itens, hoje, max = 6) {
    return itens.filter((i) => i.proximo <= hoje)
      .sort((a, b) => (a.proximo < b.proximo ? -1 : a.proximo > b.proximo ? 1 : b.erros - a.erros))
      .slice(0, max);
  }

  const SRS = { INTERVALOS, somarDias, hojeLocal, idItem, novoItem, agendar, vencidos };
  if (typeof module === 'object' && module.exports) module.exports = SRS; else window.SRS = SRS;
})();
