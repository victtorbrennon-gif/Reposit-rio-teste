// Programa do A1 ao B2, espanhol da Espanha. Cada unidade: objetivo ("consigo..."), gramática, cena e falsos amigos.
// O A1 e o A2 seguem os temas de idiomas/curso.js (Passaporte).
(function () {
  // [id, título, consigo..., gramática, cena, falsos amigos]
  const DADOS = {
    A1: ['Iniciante', [
      ['a1-01', 'Saludos', 'cumprimentar e me despedir', 'tú e usted; ¿qué tal?; vale', 'encontro com o vizinho no portal do prédio', ['apellido', 'sobrenombre']],
      ['a1-02', 'Presentarse', 'dizer nome, de onde sou e onde moro', 'ser, llamarse, vivir; vosotros', 'festa de amigos em Madri', ['apellido', 'oficina']],
      ['a1-03', 'Números y datos', 'dar idade, telefone e preços em euros', 'números 0–100; tener', 'trocar contatos no bar', ['largo', 'firma']],
      ['a1-04', 'La familia', 'falar da minha família', 'possessivos (mi, tu, su, nuestro, vuestro)', 'mostrar fotos da família', ['novio', 'embarazada', 'rubio']],
      ['a1-05', 'En el bar', 'pedir comida e bebida', 'me pone, quisiera; artigos', 'pedir tapas e una caña', ['exquisito', 'vaso', 'propina']],
      ['a1-06', 'Días y horas', 'dizer as horas e combinar horários', '¿qué hora es?; a las...; dias da semana', 'marcar um encontro', ['rato', 'todavía']],
      ['a1-07', 'Ser y estar', 'descrever pessoas e estados', 'ser e estar; gênero e número', 'falar de um colega novo', ['pelado', 'zurdo']],
      ['a1-08', 'Mi rutina', 'contar meu dia a dia', 'reflexivos; e>ie, o>ue', 'comparar rotinas', ['acordarse', 'oficina']],
      ['a1-09', 'Preguntas', 'pedir informações', 'interrogativos; hay e está', 'perguntar na recepção', ['sitio', 'contestar']],
      ['a1-10', 'De viaje', 'me virar no aeroporto, hotel e transporte', 'ir a / en; billete', 'check-in no hotel', ['cola', 'sótano']],
      ['a1-11', 'De compras', 'comprar roupa e comida', 'este, ese, aquel; me queda', 'loja de roupa', ['salsa', 'aceite', 'presunto']],
      ['a1-12', 'Por la ciudad', 'perguntar e explicar o caminho', 'imperativo de usted; todo recto', 'perdidos no centro', ['taller', 'tirar']]
    ]],
    A2: ['Básico', [
      ['a2-01', 'Lo que he hecho hoy', 'contar o que fiz hoje ou nesta semana', 'pretérito perfecto', 'fim do dia em casa', ['borrar', 'ultimar']],
      ['a2-02', 'Ayer y el año pasado', 'contar um passado terminado', 'indefinido regular; ir, ser, hacer', 'volta das férias', ['ligar', 'pegar']],
      ['a2-03', 'Planes', 'fazer planos e convites', 'ir a + infinitivo; quedar; ¿te apetece?', 'planejar o fim de semana', ['cena']],
      ['a2-04', 'La salud', 'explicar o que sinto', 'doler; tener que', 'na farmácia', ['embarazada', 'latir']],
      ['a2-05', 'El trabajo', 'falar do meu trabalho', 'estar + gerúndio; soler', 'conversa com um colega', ['oficina', 'despedir', 'jubilación']],
      ['a2-06', 'Gustos', 'falar do que gosto e do que não gosto', 'gustar, encantar, preferir', 'escolher um plano em casal', ['exquisito', 'pastel']],
      ['a2-07', 'La casa', 'descrever uma casa e alugar um piso', 'preposições de lugar; hay e está', 'visita a um piso', ['sótano', 'ratón', 'polvo']],
      ['a2-08', 'Hace frío', 'falar do tempo e comparar lugares', 'hace, está, hay com o clima; comparativos', 'escolher para onde viajar', ['largo', 'rato']],
      ['a2-09', 'Por teléfono', 'ligar, reservar e deixar recado', '¿diga?; pronomes lo, la, le', 'reservar mesa por telefone', ['contestar', 'apellido']],
      ['a2-10', 'Cuando era pequeño', 'descrever minha infância', 'pretérito imperfecto', 'fotos antigas', ['cachorro', 'oso', 'pastel']]
    ]],
    B1: ['Intermediário', [
      ['b1-01', 'Contar historias', 'contar uma história com cenário e ação', 'indefinido e imperfecto juntos', 'um susto de viagem', ['rato', 'pegar']],
      ['b1-02', 'Experiencias', 'falar de experiências de vida', 'perfecto com ya, todavía, nunca', '"¿alguna vez...?"', ['todavía', 'acordarse']],
      ['b1-03', 'Opinar', 'dar opinião, concordar e discordar', 'creo que / no creo que + subjuntivo', 'morar fora: sim ou não', ['contestar', 'largo']],
      ['b1-04', 'Deseos y consejos', 'pedir, desejar e aconselhar', 'presente de subjuntivo', 'aconselhar um amigo', ['ligar', 'novio']],
      ['b1-05', 'El futuro', 'prever e prometer', 'futuro simple; cuando + subjuntivo', 'nós daqui a 5 anos', ['jubilación', 'ganancia']],
      ['b1-06', 'Por favor', 'pedir favores com educação', 'condicional', 'pedir ajuda ao vizinho', ['prender', 'tirar']],
      ['b1-07', 'Quejas', 'reclamar e resolver problemas', 'es necesario que + subjuntivo', 'reclamar no hotel', ['cola', 'firma']],
      ['b1-08', 'Noticias', 'contar o que os outros disseram', 'estilo indireto', 'comentar as notícias', ['presunto', 'firma']],
      ['b1-09', 'Entrevista', 'falar de mim profissionalmente', 'llevar + gerúndio; acabar de', 'entrevista de emprego', ['oficina', 'taller', 'despedir']],
      ['b1-10', 'Fiestas', 'explicar costumes e festas', 'se impessoal', 'explicar o Carnaval a um espanhol', ['pastel', 'cena']]
    ]],
    B2: ['Intermediário avançado', [
      ['b2-01', 'Si yo fuera...', 'levantar hipóteses irreais', 'imperfecto de subjuntivo + condicional', 'se ganhássemos na loteria', ['ganancia']],
      ['b2-02', 'Si hubiera...', 'falar do que poderia ter sido', 'pluscuamperfecto de subjuntivo', 'decisões da vida', ['ultimar', 'borrar']],
      ['b2-03', 'Argumentar', 'defender um ponto de vista', 'sin embargo, aunque, por lo tanto', 'debate em casal', ['exprimir', 'presunto']],
      ['b2-04', 'Formal', 'falar e escrever com formalidade', 'usted; cortesia; e-mail formal', 'e-mail para a imobiliária', ['firma', 'apellido']],
      ['b2-05', 'Coloquial', 'entender o espanhol das ruas', 'molar, flipar, currar, guay, tío', 'conversa de bar com amigos', ['ligar', 'pelado', 'rubio']],
      ['b2-06', 'Series', 'comentar séries e filmes', 'subjuntivo em relativas', 'comentar um episódio', ['cena']],
      ['b2-07', 'Negociar', 'negociar e chegar a acordos', 'si + presente / imperfecto', 'negociar o aluguel', ['ganancia', 'ultimar']],
      ['b2-08', 'Emociones', 'expressar emoções e reações', 'me alegra que, me molesta que', 'reagir a novidades', ['embarazada', 'exquisito']],
      ['b2-09', 'Sociedad', 'discutir temas da sociedade', 'passiva; se pasiva', 'debate sobre trabalho remoto', ['jubilación', 'guardería']],
      ['b2-10', 'Contar con estilo', 'contar histórias com humor', 'todos os passados; indireto no passado', 'a melhor história da viagem', ['rato', 'polvo', 'zurdo']]
    ]]
  };

  const NIVEIS = Object.entries(DADOS).map(([sigla, [nome, lista]]) => ({
    sigla, nome,
    unidades: lista.map(([id, titulo, consigo, gramatica, cena, falsosAmigos]) => ({ id, titulo, consigo, gramatica, cena, falsosAmigos }))
  }));
  const UNIDADES = NIVEIS.flatMap((n) => n.unidades);
  const SIGLAS = NIVEIS.map((n) => n.sigla);

  const posicao = (id) => UNIDADES.findIndex((u) => u.id === id) + 1;
  const unidadePorId = (id) => UNIDADES.find((u) => u.id === id) || null;
  const nivelDe = (id) => (NIVEIS.find((n) => n.unidades.some((u) => u.id === id)) || {}).sigla || null;
  const nivelObj = (sigla) => NIVEIS.find((n) => n.sigla === sigla) || null;

  function ultimaDoNivel(id) {
    const n = nivelObj(nivelDe(id));
    return !!n && n.unidades[n.unidades.length - 1].id === id;
  }
  const primeiraDoNivel = (sigla) => { const n = nivelObj(sigla); return n ? n.unidades[0].id : null; };
  const proximoNivel = (sigla) => { const i = SIGLAS.indexOf(sigla); return i >= 0 && i < SIGLAS.length - 1 ? SIGLAS[i + 1] : null; };

  function proximaUnidade(id) {
    const n = nivelObj(nivelDe(id));
    if (!n) return null;
    const i = n.unidades.findIndex((u) => u.id === id);
    return i < n.unidades.length - 1 ? n.unidades[i + 1].id : null;
  }

  function unidadeDaAula(alunos) {
    const com = (alunos || []).map((a) => a && a.unidade).filter((u) => u && posicao(u) > 0);
    if (!com.length) return null;
    return com.reduce((menor, u) => (posicao(u) < posicao(menor) ? u : menor));
  }

  const deveAvancar = ({ sinal, acertos, tentativas, aulasNaUnidade }) =>
    !!sinal && aulasNaUnidade >= 2 && tentativas > 0 && acertos / tentativas >= 0.7;

  // Séries famosas da Espanha, fáceis de achar (pedido dos alunos: nada de série que ninguém viu).
  const SERIES = ['La casa de papel', 'Vis a vis', 'Élite', 'Las chicas del cable', 'Sky Rojo', 'Alta mar', 'Berlín'];
  const ARTISTAS = ['Pablo Alborán', 'Alejandro Sanz', 'Amaral', 'La Oreja de Van Gogh'];

  const Programa = {
    NIVEIS, UNIDADES, SERIES, ARTISTAS, posicao, unidadePorId, nivelDe, ultimaDoNivel, primeiraDoNivel,
    proximoNivel, proximaUnidade, unidadeDaAula, deveAvancar
  };
  if (typeof module === 'object' && module.exports) module.exports = Programa; else window.Programa = Programa;
})();
