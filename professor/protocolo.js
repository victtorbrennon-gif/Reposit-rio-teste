// Lê a resposta do professor: uma etiqueta por linha (@pt, @es, @vez, @certo, @erro, @novo, ...).
// Tolerante: texto sem etiqueta vira fala em português; etiqueta ou nome desconhecido é ignorado.
(function () {
  const TIPOS_ERRO = ['verbo', 'genero', 'falso_amigo', 'vocabulario', 'ortografia', 'ordem', 'preposicao', 'pronuncia', 'outro'];
  const TIPOS_TAREFA = ['serie', 'musica', 'ditado', 'producao'];

  const chave = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const limpar = (s) => String(s || '').replace(/[*_#`]/g, '').replace(/\s+/g, ' ').trim();
  const campos = (s) => String(s || '').split('|').map((c) => c.trim());

  function lerResposta(texto, alunos) {
    const r = {
      falas: [], vez: null, espera: true, modelo: '', certos: [], erros: [], novos: [],
      historia: '', resumo: '', tarefa: null, avanca: {}, nivel: {}, checagem: {}, fim: false
    };
    const porNome = new Map((alunos || []).map((a) => [chave(a.nome), a.id]));
    const aluno = (nome) => porNome.get(chave(nome)) || null;
    let ultimaFoiFala = false;

    for (const bruta of String(texto || '').split('\n')) {
      const linha = bruta.trim();
      if (!linha) continue;
      const m = linha.match(/^@([a-zA-Z]+)\s*(.*)$/);
      if (!m) {
        const t = limpar(linha);
        if (!t) continue;
        if (ultimaFoiFala && r.falas.length) r.falas[r.falas.length - 1].texto += ' ' + t;
        else r.falas.push({ idioma: 'pt-BR', texto: t });
        ultimaFoiFala = true;
        continue;
      }
      const tag = m[1].toLowerCase();
      const resto = m[2];
      const f = campos(resto);
      ultimaFoiFala = false;
      switch (tag) {
        case 'pt':
        case 'es': {
          const t = limpar(resto);
          if (t) { r.falas.push({ idioma: tag === 'es' ? 'es' : 'pt-BR', texto: t }); ultimaFoiFala = true; }
          break;
        }
        case 'vez':
          r.vez = chave(resto) === 'todos' ? 'todos' : aluno(resto);
          break;
        case 'modelo': r.modelo = limpar(resto); break;
        case 'historia': r.historia = limpar(resto); break;
        case 'resumo': r.resumo = limpar(resto); break;
        case 'certo': {
          const id = aluno(f[0]);
          if (id && f[1]) r.certos.push({ aluno: id, es: f[1] });
          break;
        }
        case 'erro': {
          const id = aluno(f[0]);
          if (!id) break;
          const tipo = chave(f[1]).replace(/\s+/g, '_');
          r.erros.push({ aluno: id, tipo: TIPOS_ERRO.includes(tipo) ? tipo : 'outro', disse: f[2] || '', certo: f[3] || '', nota: f.slice(4).join(' | ') });
          break;
        }
        case 'novo': {
          const id = chave(f[0]) === 'todos' ? 'todos' : aluno(f[0]);
          if (id && f[1]) r.novos.push({ aluno: id, es: f[1], pt: f[2] || '' });
          break;
        }
        case 'tarefa': {
          const tipo = chave(f[0]);
          if (f.length === 1) r.tarefa = { tipo: 'producao', texto: limpar(f[0]) };
          else r.tarefa = { tipo: TIPOS_TAREFA.includes(tipo) ? tipo : 'producao', texto: limpar(f.slice(1).join(' | ')) };
          break;
        }
        case 'avanca': {
          const id = aluno(f[0]);
          if (id) r.avanca[id] = chave(f[1]).startsWith('s');
          break;
        }
        case 'nivel': {
          const id = aluno(f[0]);
          if (id && f[1]) { const k = chave(f[1]); const m = k.match(/\b([ab][12]-\d{2})\b/); r.nivel[id] = m ? m[1] : k; }
          break;
        }
        case 'checagem': {
          const id = aluno(f[0]);
          if (id) r.checagem[id] = { resultado: chave(f[1]).startsWith('pass') ? 'passou' : 'reforcar', comentario: f.slice(2).join(' | ') };
          break;
        }
        case 'fim': r.fim = true; break;
        default: break;
      }
    }
    r.espera = !r.fim;
    return r;
  }

  function falasCompletas(textoParcial) {
    const s = String(textoParcial || '');
    const fim = s.lastIndexOf('\n');
    return fim < 0 ? [] : lerResposta(s.slice(0, fim), []).falas;
  }

  const Protocolo = { TIPOS_ERRO, TIPOS_TAREFA, lerResposta, falasCompletas };
  if (typeof module === 'object' && module.exports) module.exports = Protocolo; else window.Protocolo = Protocolo;
})();
