'use strict';
// Plano personalizado: rotina da semana, treinos e guias.
// Ao mudar a rotina sugerida, aumente PRESET_VERSION para o app oferecer a atualização.

const PRESET_VERSION = 4;
const WEEKDAYS = [1, 2, 3, 4, 5];

// [horário, período, título, dias]
const PRESET_ITEMS = [
  // Segunda a sexta
  ['06:00', 'manha', 'Acordar + 1 copo d’água + encher a garrafa 1', WEEKDAYS],
  ['06:10', 'manha', 'Café da manhã + creatina (5 g)', WEEKDAYS],
  ['06:35', 'manha', 'Café/pré-treino e sair pra levar a esposa (Santa Etelvina)', WEEKDAYS],
  ['07:45', 'manha', 'Treino na Live Academia (aba Plano)', WEEKDAYS],
  ['09:00', 'manha', 'Pós-treino: whey ou refeição com proteína', WEEKDAYS],
  ['09:20', 'manha', 'Banho + rosto + protetor solar', WEEKDAYS],
  ['09:45', 'manha', 'Tráfego pago: 1h (aba Estudo)', WEEKDAYS],
  ['10:45', 'manha', 'Espanhol: 20 min (passou da hora? 10 min no intervalo das 14h)', WEEKDAYS],
  ['11:10', 'manha', '📖 Leitura: 15 min de livro', WEEKDAYS],
  ['11:30', 'manha', 'Almoço', WEEKDAYS],
  ['12:15', 'tarde', 'Mochila: marmita (intervalo das 14h), lanche, gelo, garrafa 2, protetor', WEEKDAYS],
  ['12:35', 'tarde', 'Sair pro trabalho (Coroado)', WEEKDAYS],
  ['14:00', 'tarde', 'Intervalo: esquentar a marmita no micro-ondas e comer sem pressa', WEEKDAYS],
  ['18:00', 'noite', 'Lanche rápido no posto (banana, ovos ou castanhas) + começar a garrafa 3', WEEKDAYS],
  ['22:30', 'noite', 'Ceia leve com proteína', WEEKDAYS],
  ['22:40', 'noite', 'Lavar o rosto + hidratante', WEEKDAYS],
  ['22:45', 'noite', 'Fechar o dia no app: marcar tarde, noite e água (1 min)', WEEKDAYS],
  ['23:00', 'noite', 'Dormir (celular longe 15 min antes)', WEEKDAYS],

  // Sábado (turno alternado: 8h–12h ou 11h–15h)
  ['07:00', 'manha', 'Acordar + café da manhã + creatina', [6]],
  ['', 'manha', 'Trabalho de sábado (4h, ver o turno)', [6]],
  ['', 'tarde', 'Cardio + abdômen 30–40 min (antes ou depois do turno)', [6]],
  ['', 'tarde', 'Tempo com a esposa ou amigos', [6]],
  ['19:30', 'noite', 'Jantar leve antes da live + garrafa d’água', [6]],
  ['20:00', 'noite', 'Live (20h–0h)', [6]],
  ['', 'noite', 'Depois da live: rosto + dormir até 00:30', [6]],

  // Domingo
  ['08:00', 'manha', 'Acordar + creatina', [0]],
  ['08:15', 'manha', 'Pesar e medir a cintura, em jejum (aba Progresso)', [0]],
  ['09:30', 'manha', 'Lavar e revisar a moto (pneus, corrente, óleo, luzes)', [0]],
  ['10:30', 'manha', 'Preparar as marmitas da semana', [0]],
  ['', 'tarde', 'Tempo com a esposa, família ou amigos', [0]],
  ['16:00', 'tarde', '15 min de dinheiro: gastos da semana, Caixinhas e Finanças', [0]],
  ['22:40', 'noite', 'Rosto + dormir às 23h (segunda começa às 6h)', [0]],
];

// Lembretes de água (calendário agua.ics): [dias, horários]. Evita o horário do treino e da moto.
const WATER_TIMES = [
  [WEEKDAYS, ['08:30', '10:30', '12:00', '14:00', '15:30', '17:00', '18:30', '20:00', '21:30']],
  [[0, 6], ['09:00', '11:00', '13:00', '15:00', '17:00', '19:00', '21:00']],
];

function presetItems() {
  return PRESET_ITEMS.map(([time, period, title, days]) => ({ id: uid(), title, period, time, days }));
}
// Reaplica a rotina sugerida reaproveitando o id de quem tem o mesmo título e dias,
// pra não perder o histórico das atividades que continuam iguais.
function presetItemsKeeping(old) {
  return presetItems().map((n) => {
    const m = old.find((o) => o.title === n.title && String(o.days) === String(n.days));
    return m ? { ...n, id: m.id } : n;
  });
}

// Treinos por dia da semana (0 = domingo). [exercício, séries×reps, descanso]
const WORKOUTS = {
  1: { title: 'Peito, ombro e tríceps', ex: [
    ['Supino reto (barra ou halter)', '4 × 6–8', '2 min'],
    ['Supino inclinado com halter', '3 × 8–10', '90 s'],
    ['Desenvolvimento com halter sentado', '3 × 8–10', '90 s'],
    ['Elevação lateral', '4 × 12–15', '60 s'],
    ['Crucifixo ou peck deck', '3 × 12', '60 s'],
    ['Tríceps na polia com corda', '3 × 10–12', '60 s'],
    ['Tríceps francês', '2 × 10–12', '60 s'],
    ['Cardio: esteira inclinada, ritmo de caminhada', '15 min', ''],
  ] },
  2: { title: 'Costas e bíceps', ex: [
    ['Puxada frente (ou barra fixa)', '4 × 8–10', '90 s'],
    ['Remada curvada com barra', '4 × 8', '2 min'],
    ['Remada unilateral (serrote)', '3 × 10 cada lado', '60 s'],
    ['Face pull na polia', '3 × 12–15', '60 s'],
    ['Rosca direta', '3 × 8–10', '60 s'],
    ['Rosca martelo', '3 × 10–12', '60 s'],
    ['Cardio: bicicleta moderada', '15 min', ''],
  ] },
  3: { title: 'Pernas (foco em quadríceps)', ex: [
    ['Agachamento livre ou hack', '4 × 6–8', '2–3 min'],
    ['Leg press', '3 × 10–12', '2 min'],
    ['Cadeira extensora', '3 × 12–15', '60 s'],
    ['Stiff', '3 × 8–10', '90 s'],
    ['Panturrilha em pé', '4 × 12–15', '60 s'],
    ['Prancha', '3 × 40 s', '45 s'],
    ['Cardio: caminhada leve', '10 min', ''],
  ] },
  4: { title: 'Superior (volume)', ex: [
    ['Supino inclinado com barra', '3 × 8', '2 min'],
    ['Puxada com pegada fechada', '3 × 8–10', '90 s'],
    ['Remada na máquina', '3 × 10', '90 s'],
    ['Desenvolvimento na máquina', '3 × 10', '90 s'],
    ['Elevação lateral', '3 × 15', '60 s'],
    ['Rosca + tríceps na polia (em sequência)', '3 × 12', '60 s'],
    ['Cardio HIIT na bike: 30 s forte / 60 s leve', '10 min', ''],
  ] },
  5: { title: 'Inferior (posterior e glúteo)', ex: [
    ['Leg press com pés altos e afastados (posterior e glúteo)', '4 × 10–12', '2 min'],
    ['Agachamento búlgaro', '3 × 10 cada perna', '90 s'],
    ['Mesa flexora', '3 × 10–12', '60 s'],
    ['Elevação pélvica', '3 × 10', '90 s'],
    ['Cadeira abdutora', '2 × 15', '60 s'],
    ['Panturrilha sentado', '3 × 15', '60 s'],
    ['Cardio: esteira inclinada', '15 min', ''],
  ] },
  6: { title: 'Cardio + abdômen (horário livre)', ex: [
    ['Caminhada rápida, bike, pelada ou natação', '30–40 min', ''],
    ['Prancha', '3 × 45 s', '45 s'],
    ['Abdominal infra (elevação de pernas)', '3 × 12', '45 s'],
    ['Prancha lateral', '2 × 30 s cada lado', '30 s'],
  ] },
  0: { title: 'Descanso', ex: [
    ['Caminhada leve (opcional)', '20–30 min', ''],
    ['Alongamento / mobilidade', '10 min', ''],
  ] },
};

const TRAINING_TIPS = `
<p><b>Como progredir:</b> use uma carga em que você chegue ao fim da faixa de repetições com 1–2 repetições ainda "sobrando". Quando fizer o número máximo de repetições em <b>todas</b> as séries, aumente a carga na próxima vez (2–5 kg nas pernas, 1–2 kg nos braços). Anote a carga no campo "kg".</p>
<p><b>Aquecimento:</b> 5 min de bike e 2 × 15 leves no primeiro exercício. Ele tem um botão próprio, <b>🔥 Aquecer</b>, que não conta nas séries de trabalho. As séries de trabalho começam na carga de verdade.</p>
<p><b>A cada 6–8 semanas:</b> faça uma semana mais leve (metade das séries) para recuperar.</p>
<p><b>Tempo total:</b> cerca de 60 min de musculação + 10–15 min de cardio. Termina perto das 9h.</p>`;

// Trajetos (calculados no OpenStreetMap; o tempo real já tem a margem do trânsito)
const ROUTES = [
  { title: 'Casa → Santa Etelvina (levar a esposa)', info: '15,6 km · 30–40 min de manhã', dest: 'Santa Etelvina, Manaus - AM', steps: [
    'Saia de casa pelo seu caminho de sempre até a <b>Av. Autaz Mirim</b> (Grande Circular).',
    'Siga pela Autaz Mirim no sentido da Cidade de Deus / Rei Pelé · 1,6 km.',
    'Na rotatória, pegue a 2ª saída e continue na avenida, que vira <b>Av. Nossa Senhora da Conceição</b> · 2 km.',
    'Na próxima rotatória, pegue a 2ª saída na <b>Av. Margarita</b>, que continua como Av. Arquiteto José Henriques Bento Rodrigues · 1,3 km.',
    'Vire à <b>direita</b> na <b>Rua Campos Sales</b> · 1,2 km.',
    'Vire à <b>esquerda</b> na <b>Rua 1º de Janeiro</b>. Você já está no Santa Etelvina; siga até o trabalho dela.',
  ] },
  { title: 'Santa Etelvina → Live Academia', info: '14,4 km · 25–30 min', dest: 'Live Academia Autaz Mirim, Manaus', steps: [
    'Saia pela <b>Rua Vicente Martins</b> e vire à <b>direita</b> na <b>Av. 7 de Maio</b> · 1,1 km.',
    'Siga em frente: a avenida continua como <b>Av. das Flores</b> · 4,9 km.',
    'No fim, siga pela <b>Rua Fênix</b> e vire à <b>direita</b> na <b>Av. Rouxinol</b> · 350 m.',
    'Vire à <b>esquerda</b> na <b>Av. Noel Nutels</b> · 1 km.',
    'Na rotatória, pegue a <b>3ª saída</b> na <b>Av. Camapuã</b>.',
    'Mantenha-se à <b>direita</b> e entre na <b>Av. Autaz Mirim</b> descendo · 850 m. A academia (estacionamento do Vitória, antigo Rodrigues) fica do seu lado. <b>Não precisa fazer o retorno.</b>',
  ] },
  { title: 'Casa → Live Academia (sábado e dias saindo de casa)', info: '~3,4 km · 7–10 min', dest: 'Live Academia Autaz Mirim, Manaus', steps: [
    'Saia de casa pelo seu caminho de sempre até a <b>Av. Autaz Mirim</b>.',
    'Na Autaz Mirim, a academia fica do outro lado. Siga até perto da <b>Av. Rei Pelé</b>.',
    'Faça o <b>retorno em frente à delegacia</b>.',
    'Desça a Autaz Mirim até a academia, que fica do seu lado direito.',
  ] },
  { title: 'Live Academia → casa', info: '~1,8 km · 3–5 min', dest: 'HOME', steps: [
    'Saia do estacionamento virando à <b>direita</b> na <b>Av. Autaz Mirim</b> · 1,2 km.',
    'Entre no bairro à direita pelo seu caminho de sempre até em casa.',
  ] },
  { title: 'Casa → trabalho (Coroado)', info: '7,6 km · 15–20 min', dest: 'Coroado, Manaus - AM', steps: [
    'Saia do bairro até a <b>Av. Autaz Mirim</b>.',
    'Vire à <b>esquerda</b> na Autaz Mirim, no sentido Coroado · 2,3 km.',
    'Siga em frente: a avenida continua como <b>Av. Cosme Ferreira</b> · 3,7 km.',
    'Já no Coroado, vire à <b>direita</b> na <b>Rua Ouro Preto</b> e siga até o trabalho.',
  ] },
  { title: 'Trabalho (Coroado) → casa, às 22h', info: '7,1 km · 10–12 min', dest: 'HOME', steps: [
    'Saia pela <b>Rua Ouro Preto</b> até a <b>Av. Cosme Ferreira</b>.',
    'Siga pela Cosme Ferreira no sentido Grande Circular · 3 km.',
    'Passe pelo complexo viário e continue na <b>Av. Autaz Mirim</b> · 2,2 km.',
    'Entre no bairro à direita até em casa.',
  ] },
];

// 'HOME' usa o endereço de Casa salvo no próprio Waze (nenhum endereço fica no código)
const mapsLink = (dest) => dest === 'HOME'
  ? 'https://waze.com/ul?favorite=home&navigate=yes'
  : 'https://waze.com/ul?navigate=yes&q=' + encodeURIComponent(dest);

const ROUTES_HTML = `
<p class="muted">O botão abre o Waze já navegando, saindo de onde você estiver, com o trânsito do momento.</p>
${ROUTES.map((r) => `
<div class="route">
  <p><b>${r.title}</b><br><span class="muted">${r.info}</span></p>
  <ol>${r.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
  <a class="btn ghost maps" href="${mapsLink(r.dest)}" target="_blank" rel="noopener">🚦 Abrir no Waze</a>
</div>`).join('')}
<p class="muted small">Os trajetos para casa usam o endereço de <b>Casa</b> salvo no seu Waze: no Waze, toque em Pesquisar → Casa e salve o seu endereço uma vez.</p>`;

// Frases da capa: uma por dia, em sequência
const QUOTES = [
  'Ninguém muda de vida num dia. Muda num dia de cada vez, e hoje é um deles.',
  'Você acorda às 6h por quem você ama. Agora acorde também por quem você vai ser.',
  'O corpo que você quer está do outro lado das manhãs que você não pulou.',
  'Disciplina é lembrar do que você quer quando a cama parece mais importante.',
  'Quem planta treino, sono e água colhe o espelho. Só não colhe no dia seguinte.',
  'O cansaço passa. A vergonha de ter desistido fica.',
  'Uma série a mais, um copo a mais, uma hora de sono a mais. A virada é feita de "a mais".',
  'Você não precisa de motivação todo dia. Precisa de rotina nos dias sem motivação.',
  'Seu salário paga as contas. Seu tempo livre decide se você sai delas.',
  'Cada marmita pronta no domingo é dinheiro que fica e gordura que vai.',
  'Ninguém vai fazer por você. E essa é a melhor notícia: só depende de você.',
  'Você daqui a um ano está torcendo pelo que você faz hoje.',
  'Constância bate talento quando o talento falta no treino.',
  'Força não é levantar mais peso. É voltar amanhã depois de um dia ruim.',
  'Você aguenta 9 horas de trabalho. Aguenta 60 minutos de treino.',
  'Pequenas vitórias todo dia valem mais do que uma grande promessa na segunda.',
  'A live acaba à meia-noite. O sono começa logo depois, e o músculo agradece.',
  'O que você faz quando ninguém está vendo aparece no espelho de quem está.',
  'Dinheiro curto pede plano longo. Comece pelo que está na sua mão hoje.',
  'Não compare seu dia 10 com o dia 1000 de ninguém.',
  'Sua família não precisa de um herói. Precisa de alguém presente, forte e em paz.',
  'Errou ontem? Hoje o placar zerou. Joga de novo.',
  'Cuidar da pele, do sono e do corpo também é respeito por você.',
  'A mudança assusta. Ficar igual deveria assustar mais.',
  'Os dias são longos, mas as semanas passam voando. Faça elas contarem.',
  'Treino feito é treino que ninguém tira de você.',
  'Quem controla a manhã controla o dia. Quem controla o dia muda a vida.',
  'Seja o cara que cumpre o que combinou consigo mesmo.',
  'A meta não é ser perfeito. É ser melhor do que na semana passada.',
  'Você já começou. Agora o único jeito de perder é parar.',
];

// Lista de compras do mês: 3 pessoas, do dia 1 ao dia 20 (quando o vale acaba).
// [grupo, renova todo mês?, itens]. Item: [o que e quanto, explicação].
const SHOPPING = [
  ['🏬 Atacarejo, dia 1 (Assaí ou Atacadão da Autaz Mirim)', true, [
    ['Café em pó: 4 pacotes de 500 g (2 kg)', 'Vocês tomam muito café: isso dá uns 100 g por dia para a casa. O pacote de 500 g a vácuo sai mais barato por quilo que o de 250 g. Pegue a marca tradicional mais barata, não a gourmet.'],
    ['Açúcar: 3 kg', 'Muito café pede mais açúcar. O pacote de 5 kg às vezes sai mais barato: compare o preço por quilo.'],
    ['Filtro de papel nº 103: 1 caixa (ou um coador de pano)', 'O coador de pano custa pouco, dura meses e corta essa compra.'],
    ['Arroz tipo 1: 1 pacote de 5 kg + 1 de 2 kg', 'Uns 120 g cru por pessoa por dia. O pacote de 5 kg é o mais barato por quilo.'],
    ['Feijão: 3 kg', 'Com o arroz, é a base do prato e da marmita.'],
    ['Ovos: 2 bandejas de 30', 'A proteína mais barata que existe. Uma bandeja a cada 10 dias.'],
    ['Leite: 6 caixas de 1 L', 'Se o fardo de 12 estiver mais barato por litro, leve o fardo: o leite de caixa dura meses fechado.'],
    ['Macarrão: 4 pacotes de 500 g', 'Refeição rápida e barata quando o arroz acabar ou faltar tempo.'],
    ['Farinha de mandioca: 1 kg', ''],
    ['Óleo: 2 garrafas de 900 ml', ''],
    ['Aveia em flocos: 500 g', 'Com leite e banana vira lanche e café da manhã.'],
    ['Sardinha em lata: 4', 'Lanche rápido com proteína para levar no trabalho.'],
    ['Sal, colorau e temperos', 'Só o que acabou.'],
    ['Cebola 1 kg, alho e tomate 1 kg', 'No hortifruti do próprio atacarejo.'],
    ['Banana: 2 pencas', 'Pré-treino e lanche das 18h.'],
  ]],
  ['🥩 Açougue, dia 1 (Baratão da Carne, na Autaz Mirim)', true, [
    ['Coxa ou sobrecoxa de frango: 5 kg', 'Bem mais em conta que o peito. Em casa, divida em porções de 500 g e congele.'],
    ['Carne moída (acém ou músculo): 2 kg', 'Mais em conta que o patinho. Também em porções no congelador.'],
  ]],
  ['🥬 Feira, por volta do dia 10', true, [
    ['Jaraqui: 2 kg', 'O peixe mais em conta. Para o almoço em casa, não para a marmita.'],
    ['Macaxeira: 2 kg', ''],
    ['Verdura (couve, cheiro-verde) e fruta (mamão)', ''],
    ['Tomate e cebola para repor', ''],
  ]],
  ['🥖 No caminho, quando acabar (padaria ou mercadinho)', true, [
    ['Pão', 'Compre só o do dia. É aqui que o dinheiro escapa sem perceber.'],
    ['Leite extra, se acabar antes do dia 20', ''],
  ]],
  ['🧴 Limpeza e higiene (com dinheiro, não com o Caju)', true, [
    ['Detergente, sabão, papel higiênico e pasta de dente', 'O vale é para comida. Isso sai da reserva de mercado e farmácia.'],
  ]],
  ['💊 Suplementos', false, [
    ['Creatina', '✅ Você já tem. 5 g todo dia.'],
    ['Whey concentrado: 900 g', 'Só depois de limpar o nome. Ovos e frango já dão conta.'],
  ]],
];

const SHOPPING_TIPS = 'Para 3 pessoas, do dia 1 ao dia 20. Pague com o Caju primeiro, faça uma compra grande só e compare o preço por quilo na etiqueta. No começo do mês, toque em "Recomeçar a lista do mês".';

// Cardápio por dia da semana (0 = domingo). work = true leva marmita pro trabalho.
const WEEK_MENU = {
  1: { work: true,  almoco: 'frango grelhado, arroz, feijão e salada de tomate e pepino', jantar: 'carne moída com macaxeira e couve refogada', lanche: '3 ovos cozidos + banana' },
  2: { work: true,  almoco: 'peixe assado (jaraqui ou tambaqui), arroz e legumes', jantar: 'frango desfiado, arroz, feijão e cenoura', lanche: 'iogurte com aveia + banana' },
  3: { work: true,  almoco: 'carne moída com batata-doce e salada', jantar: 'frango com macaxeira e legumes refogados', lanche: 'tapioca com 2 ovos' },
  4: { work: true,  almoco: 'omelete de 4 ovos com tomate, arroz e feijão', jantar: 'carne moída, arroz, feijão e couve (marmita que estava congelada, descongelada na geladeira)', lanche: 'pão com frango desfiado + fruta' },
  5: { work: true,  almoco: 'peixe cozido com macaxeira e salada', jantar: 'frango com batata-doce e cenoura (marmita que estava congelada, descongelada na geladeira)', lanche: '3 ovos cozidos + banana' },
  6: { work: false, almoco: 'se o turno for às 11h, coma antes de sair; se for às 8h, almoce em casa depois', jantar: 'jantar leve antes da live (19:30): frango ou ovos com arroz ou macaxeira, pouco volume', lanche: 'iogurte + banana antes do turno' },
  0: { work: false, almoco: 'almoço em família: metade do prato de salada e uma boa porção de proteína', jantar: 'jantar leve: ovos mexidos com tapioca (live opcional das 18h às 22h)', lanche: 'fruta com iogurte' },
};

// Dica do momento, mostrada na tela Hoje
function mealTip(now) {
  const m = WEEK_MENU[now.getDay()];
  const h = now.getHours() + now.getMinutes() / 60;
  if (h < 9.5) return ['☕ Café da manhã', 'Pão ou tapioca com 2–3 ovos, banana e café. Coma leve: você vai de moto e treina logo depois.'];
  if (h < 11) return ['🥤 Pós-treino', 'Whey com água ou leite, se você já tiver. Se não, 3 ovos mais uma banana. Beba água.'];
  if (h < 13.5) return ['🍽️ Almoço', `Hoje: ${m.almoco}.` + (m.work ? ` Antes de sair, pegue: a marmita do intervalo das 14h (${m.jantar}), o lanche (${m.lanche}), a garrafa de água e o gelo.` : '')];
  if (h < 15) return m.work
    ? ['🍱 Intervalo das 14h', `Sua marmita de hoje: ${m.jantar}. Esquente no micro-ondas e coma devagar, sem celular na mão.`]
    : ['🍎 Lanche', `Hoje: ${m.lanche}.`];
  if (h < 19) return ['🍎 Lanche rápido', `Hoje: ${m.lanche}.${m.work ? ' Dá pra comer no posto, sem precisar de pausa.' : ''}`];
  if (h < 21) return m.work
    ? ['💧 Reta final', 'Falta pouco pra sair. Beba água. Em casa, ceia leve e cama no horário.']
    : ['🍽️ Jantar', `Hoje: ${m.jantar}. Beba água junto.`];
  return ['🌙 Ceia leve', 'Iogurte com aveia, ou 2 ovos. Pouco volume, pra dormir bem às 23h.'];
}

// "Antes de começar": o que comprar e por quê. [nome, por quê, improviso]
const STARTER = [
  ['🔴 Compre antes de começar', [
    ['Potes de marmita com tampa: 6 a 8 (vidro ou plástico próprio para micro-ondas)',
     'Cada marmita pronta no domingo é uma refeição que você não compra na rua. São 5 marmitas para o intervalo das 14h, mais os lanches, então comece com 6.',
     'Enquanto não compra: potes de vidro de conserva bem lavados, ou marmitex descartável. Não esquente pote de sorvete ou margarina no micro-ondas.'],
    ['Gelos reutilizáveis: 2 (a bolsa térmica você já tem ✅)',
     'Você sai às 12:35 e come a marmita às 14h, e o lanche só às 18h. Com o gelo dentro da bolsa, a comida chega boa até a hora de comer.',
     'Enquanto não compra: garrafa PET de água congelada junto da marmita e do lanche.'],
    ['Garrafa de água de 1 L ou mais', 'A meta é cerca de 3,5 L por dia. Com a garrafa na mão, você vê quanto já bebeu.', ''],
    ['Café em pó', 'Um café coado forte antes de sair faz quase o mesmo que o pré-treino e custa muito menos.', ''],
    ['Protetor solar facial FPS 50, toque seco',
     'Moto e sol de Manaus todo dia. É o cuidado de pele que mais faz diferença: evita mancha e envelhecimento.', ''],
    ['Sabonete facial em gel',
     'Suor e sujeira do capacete entopem os poros e causam espinha. Sabonete de corpo resseca o rosto e piora a oleosidade.', ''],
  ]],
  ['🟡 Pode esperar 1 ou 2 semanas', [
    ['Hidratante facial em gel, oil-free',
     'Pele limpa sem hidratante compensa produzindo mais óleo. É importante, mas vem depois do sabonete e do protetor.', ''],
    ['Balaclava para o capacete: 2 (uma para lavar)',
     'O forro do capacete absorve suor e gordura e encosta no seu rosto por horas. A balaclava segura isso e lava fácil. Ela evita espinha na testa e no queixo.',
     'Enquanto não compra: lave o forro do capacete a cada 15 dias e use uma bandana de algodão limpa por baixo.'],
    ['Whey concentrado, 900 g',
     'Só ajuda a bater a meta de proteína. Com ovos, frango e iogurte, você chega lá sem ele. Compre depois de limpar o nome.', ''],
    ['Caneta e fita para escrever a data nas marmitas', 'Você vê o que está há mais de 3 dias na geladeira e descarta.', ''],
    ['Lubrificante de corrente e shampoo automotivo', 'Para o domingo da moto. Pode comprar no mês que vem.', ''],
  ]],
];

const MEALS_HTML = `
<p><b>Como montar a marmita:</b> 1 proteína (uns 150 g cozida) + 1 carboidrato (1 concha de arroz ou 1 pedaço de macaxeira ou batata-doce) + feijão ou legume. Isso dá uns 35–40 g de proteína em cada uma.</p>
<p><b>O que você come em cada hora:</b></p>
<ul>
<li><b>Almoço (11:30, em casa):</b> comida fresca do dia. Aqui entra o peixe, que não vai bem na marmita.</li>
<li><b>Marmita (14h, intervalo):</b> a do domingo, esquentada no micro-ondas. É a sua refeição principal no trabalho.</li>
<li><b>Lanche (18h, no posto):</b> algo que não precisa de pausa e não estraga: ovos cozidos, banana, castanhas, pão com frango.</li>
<li><b>Ceia (22:30, em casa):</b> leve, para dormir bem.</li>
</ul>
<p><b>Cardápio da semana:</b></p>
<ul>
${[1, 2, 3, 4, 5].map((d) => {
  const n = ['', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex'][d];
  const m = WEEK_MENU[d];
  return `<li><b>${n}:</b> almoço, ${m.almoco}. Marmita: ${m.jantar}; lanche, ${m.lanche}.</li>`;
}).join('')}
</ul>
<p><b>Preparo de domingo (10:30, cerca de 2 horas):</b></p>
<ol>
<li>Ponha arroz e feijão para cozinhar.</li>
<li>Cozinhe 1,5 kg de frango e desfie ou corte em cubos.</li>
<li>Refogue 1 kg de carne moída com cebola, alho e tomate.</li>
<li>Cozinhe macaxeira e batata-doce, e 12 ovos.</li>
<li>Deixe esfriar uns 30 minutos antes de fechar os potes. Fechar quente cria vapor e estraga mais rápido.</li>
<li>Monte 5 marmitas. Deixe 3 na geladeira (segunda a quarta) e <b>congele 2</b> (quinta e sexta).</li>
<li>Na noite anterior, passe a marmita congelada do congelador para a geladeira. Ela amanhece descongelada, pronta pro micro-ondas.</li>
</ol>
<p><b>Segurança:</b> comida cozida dura até 3 dias na geladeira. Leve a marmita na bolsa térmica com gelo e esquente bem, até ficar quente no meio, que é o que mata os germes. Se sobrar, não guarde para o dia seguinte: descarte.</p>
<p><b>Se o trabalho tiver geladeira:</b> guarde a bolsa lá logo que chegar. Se tiver, me conte para eu ajustar.</p>`;

// Mercado do mês com o vale-alimentação: onde comprar e o que levar.
// O valor do orçamento vem da área privada (finanças); aqui ficam só as proporções.
const MARKET_SPLIT = [
  ['🏬 Compra grande no atacarejo (dia 1)', 0.53],
  ['🥩 Carnes no açougue (dia 1)', 0.27],
  ['🥬 Feira e peixe (por volta do dia 10)', 0.13],
  ['🥖 Pão e leite no caminho', 0.07],
];

const MARKET_HTML = `
<p><b>Onde comprar (perto de casa, na Autaz Mirim):</b></p>
<ul>
<li><b>Atacarejo (Assaí ou Atacadão da Autaz Mirim):</b> a compra grande do mês, de uma vez, no dia que o vale cai. Arroz, feijão, ovos, óleo, café e o que dura. Leve a lista e compare o preço por quilo nas etiquetas: no atacarejo, o fardo ou o pacote grande costuma sair mais barato.</li>
<li><b>Açougue (Baratão da Carne, na Autaz Mirim):</b> frango e carne moída. Compre de uma vez, divida em porções e congele.</li>
<li><b>Feira:</b> peixe (jaraqui), macaxeira, verdura e fruta, por volta do dia 10. Pergunte se passa o vale; se não passar, compre no hortifruti do atacarejo.</li>
<li><b>Mercadinho do bairro:</b> só para emergência (pão, leite). É prático, mas costuma ser o mais caro.</li>
</ul>
<p><b>Rede mais barata em Manaus:</b> nas pesquisas de cesta básica do Procon Manaus em 2026, quem mais apareceu com o menor preço foi o <b>DB</b> (Hiper DB) e o <b>Nova Era</b>, na Av. Max Teixeira (Zona Norte). Se passar por lá, vale a compra grande lá. Não vale ir só para isso: a gasolina come a economia.</p>
<p><b>O vale passa?</b> O Caju funciona na bandeira Visa em supermercado, atacarejo, açougue e padaria. Antes de encher o carrinho, confira no app do Caju ou pergunte no caixa. Produto de limpeza e higiene não é comida: pague com o dinheiro da reserva de mercado.</p>
<p><b>A lista completa,</b> com quantidades, onde comprar e o porquê de cada item, está na <b>🛒 Lista de compras</b>, aqui na aba Dicas, com caixinhas para marcar no mercado.</p>
<p><b>Regras para durar até o dia 20:</b></p>
<ol>
<li>Uma compra grande no dia 1, com lista. Ir ao mercado toda hora é o que mais faz o vale sumir.</li>
<li>Primeiro o básico (arroz, feijão, ovos, frango); só depois o resto.</li>
<li>Marmitas no domingo: comida pronta evita iFood e lanche na rua.</li>
<li>Guarde a nota da compra grande e me mande o total. Com o preço real, eu ajusto a lista do mês seguinte.</li>
</ol>`;

// Guias (conteúdo fixo do app)
const GUIDES = [
  ['💊 Suplementos', `
<p><b>Ordem de prioridade (pra gastar bem):</b></p>
<ol>
<li><b>Creatina:</b> a mais estudada e a mais barata. <b>3–5 g todo dia</b>, inclusive nos dias sem treino, em qualquer horário (deixei no café da manhã). Não precisa fazer "saturação". Pode inchar um pouco no começo, porque é água dentro do músculo.</li>
<li><b>Whey:</b> não é obrigatório. Serve para bater a meta de proteína quando a comida não alcança. 1 dose (≈25–30 g de proteína) no pós-treino ou no lanche das 18h. Compre só depois de limpar o nome.</li>
<li><b>Cafeína:</b> um <b>café coado forte</b> faz quase o mesmo que o pré-treino e custa bem menos. Tome por volta de 06:35, antes de sair: o efeito chega no treino das 07:40. Fique em 150–200 mg nessa dose e não passe de 400 mg no dia todo.</li>
</ol>
<p><b>Sem cafeína depois das 15h:</b> você dorme às 23h e ela atrapalha o sono por muitas horas. No trabalho à noite, prefira água, chá sem cafeína ou café descafeinado.</p>
<p>Se você tiver pressão alta, problema no coração ou nos rins, ou tomar algum remédio, confirme com um médico antes de usar pré-treino ou creatina.</p>`],

  ['🍽️ Alimentação', `
<p><b>Objetivo:</b> perder gordura sem perder músculo. Isso pede um déficit pequeno (comer um pouco menos do que gasta) e <b>proteína alta</b>.</p>
<ul>
<li><b>Proteína:</b> cerca de <b>180 g por dia</b>, divididos em 5 refeições de 30–40 g. Fontes: ovos, frango, peixe (jaraqui, tambaqui, matrinxã), carne magra, iogurte, whey.</li>
<li><b>Prato do almoço e da marmita:</b> metade de salada ou legumes, um quarto de proteína, um quarto de arroz, macaxeira, batata ou feijão.</li>
<li><b>Café da manhã (06:10):</b> algo leve antes da moto e do treino, como pão ou tapioca com 2–3 ovos, banana e café.</li>
<li><b>Ceia (22:30):</b> leve e com proteína: ovos, iogurte, whey com leite. Evite fritura e muito volume à noite, porque atrapalham o sono.</li>
<li><b>Corte primeiro:</b> refrigerante, suco de caixinha, lanche da rua à noite e açaí com açúcar ou leite condensado.</li>
<li><b>Marmitas no domingo:</b> economizam dinheiro e evitam comida de rua no trabalho.</li>
</ul>
<p><b>Como saber se está funcionando:</b> pese e meça a cintura todo domingo. Se a cintura cai e a força no treino se mantém ou sobe, está certo. Se nada mudou em 3 semanas, diminua um pouco o carboidrato da noite.</p>
<p><b>Água:</b> com 100 kg, calor de Manaus e treino, a meta é <b>3 garrafas de 1 L</b> por dia: a 1ª até sair pro trabalho, a 2ª até o lanche das 18h e a 3ª até chegar em casa. Com a água do café e da comida, passa de 3,5 L.</p>`],

  ['🛒 Mercado do mês: onde comprar e o que levar', MARKET_HTML],

  ['🍱 Marmitas: o que levar e como preparar', MEALS_HTML],

  ['😴 Sono', `
<p>Dormindo às 23h e acordando às 6h, você tem <b>7 horas</b>. É o mínimo para ganhar músculo e perder gordura, então cada minuto conta.</p>
<ul>
<li><b>Horário fixo</b> nos dias de semana. No fim de semana, o horário segue as lives (veja abaixo).</li>
<li><b>Live de sábado (20h–0h):</b> dormir até 00:30 e acordar 08:00 no domingo dá 7h30. Tudo certo.</li>
<li><b>Domingo à noite:</b> sem live. Dormir às 23h garante 7 horas antes da segunda às 6h.</li>
<li><b>Ao chegar do trabalho:</b> ceia leve, banho morno, quarto escuro e fresco (ar ou ventilador).</li>
<li><b>Celular fora da cama</b> 15 min antes de dormir. Se precisar, use o modo noturno.</li>
<li><b>Nada de cafeína depois das 15h.</b></li>
<li><b>Se estiver muito cansado:</b> um cochilo de 20 min por volta das 11h, antes do almoço, ajuda. Mais que isso atrapalha a noite.</li>
<li><b>Ronco forte ou acordar cansado mesmo dormindo bem:</b> vale falar com um médico, porque é comum com peso alto e prejudica tudo.</li>
</ul>`],

  ['🧴 Pele', `
<p>Moto, sol forte, capacete e suor são os maiores inimigos da pele aqui.</p>
<ul>
<li><b>Manhã (depois do banho das 09:20):</b> lave o rosto com sabonete facial suave e passe <b>protetor solar FPS 50</b>. Reaplique antes de sair às 12:35, porque são vários minutos de sol na moto.</li>
<li><b>Noite (22:40):</b> lave o rosto para tirar o suor e a sujeira do capacete, e passe um hidratante leve (oil-free).</li>
<li><b>Capacete:</b> lave o forro ou use balaclava e lave toda semana.</li>
<li><b>Fronha:</b> troque 2× por semana.</li>
<li><b>Ajudam muito:</b> água, sono e menos açúcar.</li>
<li><b>Acne, manchas ou espinhas que não passam:</b> procure um dermatologista. Dá para conseguir pelo SUS.</li>
</ul>`],

  ['🛵 Trajeto passo a passo', ROUTES_HTML],

  ['🔧 Moto (domingo, 09:30)', `
<ul>
<li><b>Pneus:</b> calibre toda semana e veja se há desgaste ou prego.</li>
<li><b>Corrente:</b> limpe e lubrifique a cada ~500 km ou depois de pegar chuva.</li>
<li><b>Óleo:</b> confira o nível e troque no prazo do manual.</li>
<li><b>Luzes, freios e buzina:</b> teste tudo.</li>
<li><b>Lavagem:</b> uma vez por semana, ou a cada 15 dias se estiver sem tempo.</li>
</ul>`],

  ['💰 Renda extra', `
<p>De segunda a sexta, de manhã: <b>09:45–10:45, tráfego pago</b> (aba Estudo) e <b>10:45–11:05, espanhol</b>. Se passar a hora do espanhol, faça 10 minutos no intervalo das 14h.</p>
<p>O tráfego pago é a renda extra. O primeiro cliente pode ser a própria loja, sempre conversando com o dono antes. Todo o dinheiro que entrar daí vai para a Caixinha "Espanha": os salários pagam o apartamento, e a renda extra paga a Espanha.</p>
<p>As lives de games no TikTok ainda não dão dinheiro: são lazer. Ficam só no sábado (20h–0h); o domingo à noite é descanso.</p>`],
];

// ---------- Estudo: trilha "Mestre no Claude" ----------
// Feita para quem não programa: níveis 1 e 2 não usam código; o nível 3 ensina o básico
// construindo coisas; o nível 4 (desenvolvedor) é opcional e não conta na porcentagem.
// Cada tarefa é [tipo, texto, link opcional]; tipo 'c' = estudo, 'p' = prática.
// O progresso fica em state.study, com a chave 'semana-tarefa' (ex.: '0-2') e a data em que foi feita.
// Não mude a ordem das tarefas já existentes: a chave é a posição. Para acrescentar, ponha no fim da semana.
const ACADEMY = 'https://anthropic.skilljar.com';
const HELP = 'https://support.claude.com';
const FCC = 'https://www.freecodecamp.org/portuguese/learn';
const STUDY_LEVELS = [
  ['Usar bem', 'Pedir bem e conferir o que o Claude entrega. Sem programação.'],
  ['Dominar as ferramentas', 'Um recurso do Claude por semana, sempre numa coisa útil para você.'],
  ['Construir coisas', 'Claude Code no seu próprio app e o básico de lógica, para entender o que ele escreve.'],
  ['Desenvolvedor (opcional)', 'API, MCP e agentes. Só vale depois do nível 3. Não conta na porcentagem.'],
];
const STUDY = [
  // Nível 1: usar bem
  { lv: 0, n: 'Primeiros passos', h: '3 h', why: 'Os dois cursos que todo mundo deveria fazer, feitos para quem não programa.', k: [
    ['c', 'Fazer o curso Claude 101 na Anthropic Academy', ACADEMY],
    ['c', 'Fazer o curso AI Fluency: Framework & Foundations (ensina os 4 Ds: delegar, descrever, discernir e usar com responsabilidade)', ACADEMY],
    ['c', 'Baixar o certificado de cada curso e guardar num lugar só'],
    ['p', 'Fazer a prática do dia (aba Hoje) em pelo menos 5 dias desta semana'],
  ] },
  { lv: 0, n: 'Pedir bem', h: '3 h', why: 'Os três hábitos que mais mudam a qualidade das respostas.', k: [
    ['c', 'Ler na Central de Ajuda do Claude os artigos sobre como escrever bons pedidos', HELP],
    ['p', 'Hábito 1: começar os pedidos com contexto (quem você é, o que quer e para quê)'],
    ['p', 'Hábito 2: mostrar um exemplo do que você quer (um roteiro, uma legenda, uma mensagem)'],
    ['p', 'Hábito 3: pedir "me faça perguntas antes de responder" em 3 pedidos da semana'],
    ['p', 'Corrigir uma resposta ruim dizendo por que não serviu, até ela ficar boa'],
    ['c', 'Pôr os cursos no LinkedIn e no currículo com o nome exato (ex.: "Claude 101, Anthropic Academy, 2026")'],
  ] },
  // Nível 2: dominar as ferramentas
  { lv: 1, n: 'Projetos', h: '3 h', why: 'Guardar informações suas para não repetir o contexto toda vez.', k: [
    ['c', 'Ler na Central de Ajuda como funcionam os Projetos', HELP],
    ['p', 'Criar o projeto "Minhas lives" com seu estilo, seus jogos e seu público'],
    ['p', 'Pedir nesse projeto 5 ideias de live e 1 roteiro de abertura de 30 segundos'],
    ['p', 'Criar o projeto "Minha vida" com rotina, trabalho e metas'],
  ] },
  { lv: 1, n: 'Artifacts', h: '3 h', why: 'Criar apps e páginas como este app da Rotina, só conversando.', k: [
    ['c', 'Ler na Central de Ajuda sobre Artifacts', HELP],
    ['p', 'Pedir um app simples de controle das lives (data, jogo, duração, seguidores ganhos)'],
    ['p', 'Melhorar esse app em 3 pedidos seguidos, testando no celular a cada mudança'],
    ['c', 'Aprender a compartilhar um artifact e a voltar para uma versão anterior'],
  ] },
  { lv: 1, n: 'Pesquisa', h: '3 h', why: 'Buscar informação com fontes e saber conferir.', k: [
    ['c', 'Ler na Central de Ajuda sobre pesquisa e busca na web', HELP],
    ['p', 'Pesquisar com o Claude o que faz uma live de games crescer no TikTok, pedindo as fontes'],
    ['p', 'Abrir 2 fontes que ele trouxe e conferir se dizem mesmo aquilo'],
    ['p', 'Checar um post viral sobre IA, como fizemos com o do Atal'],
  ] },
  { lv: 1, n: 'Skills e conectores', h: '3 h', why: 'Ensinar tarefas repetidas e ligar o Claude aos seus apps.', k: [
    ['c', 'Ler na Central de Ajuda sobre Skills e conectores', HELP],
    ['p', 'Se usar Google Agenda ou Drive, conectar e pedir um resumo da sua semana'],
    ['p', 'Criar uma skill com o seu jeito de escrever legendas para os cortes das lives'],
    ['p', 'Revisar os 4 Ds e anotar em qual você ainda erra mais'],
  ] },
  // Nível 3: construir coisas
  { lv: 2, n: 'Claude Code', h: '4 h', why: 'Começar a mexer no seu próprio app com o Claude Code.', k: [
    ['c', 'Fazer o curso Claude Code in Action', ACADEMY],
    ['c', 'Ler na documentação a visão geral e os fluxos comuns', 'https://code.claude.com/docs/en/overview'],
    ['p', 'Neste app (Minha Rotina), rodar /init e ler o CLAUDE.md que ele cria'],
  ] },
  { lv: 2, n: 'Mudanças no seu app', h: '4 h', why: 'Pedir, conferir e entender cada mudança.', k: [
    ['p', 'Pedir uma mudança pequena no app, pedindo um plano antes de ele editar'],
    ['p', 'Pedir ao Claude para explicar, parte por parte, o que ele mudou'],
    ['c', 'Praticar /clear, /compact, as permissões e os commits feitos pelo Claude'],
  ] },
  { lv: 2, n: 'Lógica 1', h: '4 h', why: 'O básico de JavaScript, 30 minutos por dia.', k: [
    ['c', 'freeCodeCamp: variáveis e tipos de dados em JavaScript', FCC],
    ['c', 'freeCodeCamp: funções', FCC],
    ['p', 'Achar uma função no app.js e explicar com suas palavras o que ela faz (o Claude confere)'],
  ] },
  { lv: 2, n: 'Lógica 2', h: '4 h', why: 'Decisões, repetições e listas.', k: [
    ['c', 'freeCodeCamp: condições (if) e laços (for)', FCC],
    ['c', 'freeCodeCamp: arrays e objetos', FCC],
    ['p', 'Achar no plan.js a lista do treino e mudar um exercício você mesmo, sem o Claude escrever'],
  ] },
  { lv: 2, n: 'Lógica 3', h: '4 h', why: 'Juntar tudo e mexer no app com as próprias mãos.', k: [
    ['c', 'freeCodeCamp: fazer um mini projeto completo', FCC],
    ['p', 'Explicar ao Claude como o app salva os seus dados e pedir para ele corrigir a sua explicação'],
    ['p', 'Fazer sozinho uma mudança pequena no app e pedir uma revisão ao Claude'],
  ] },
  { lv: 2, n: 'Projeto final', h: '4 h', why: 'Um app seu, do zero, para mostrar.', k: [
    ['p', 'Construir com o Claude Code um app novo do zero para as lives'],
    ['p', 'Pôr no currículo uma linha sobre os apps que você criou com IA'],
    ['c', 'Decidir: seguir para o nível 4 (desenvolvedor) ou focar em renda com o que já sabe'],
  ] },
  // Nível 4: desenvolvedor (opcional)
  { lv: 3, opt: true, n: 'Desenvolvedor', h: '6 h/sem', why: 'O caminho até a prova Claude Certified Developer. Leva umas 5 semanas.', k: [
    ['c', 'Fazer o curso Building with the Claude API', ACADEMY],
    ['c', 'Fazer os cursos Introduction to MCP e MCP: Advanced Topics', ACADEMY],
    ['c', 'Ler o artigo Building effective agents', 'https://www.anthropic.com/engineering/building-effective-agents'],
    ['c', 'Ler na documentação da API: modelos, tool use e Agent SDK', 'https://platform.claude.com/docs/en/home'],
    ['c', 'Ler o guia oficial do exame e ver preço e requisitos (link no post do Atal)', 'https://x.com/ZabihullahAtal/status/2128454376448544799'],
  ] },
];
// Prática do dia (aba Hoje): uma por dia, em rodízio. Uns 10 minutos, sem programação.
const STUDY_PRACTICE = [
  'Peça ao Claude um roteiro de abertura de 30 segundos para a próxima live, contando o jogo e quem assiste.',
  'Cole uma mensagem que você precisa mandar e peça 3 versões: mais curta, mais gentil e mais firme.',
  'Peça para o Claude te fazer 5 perguntas antes de montar o cardápio das marmitas da semana.',
  'Pegue uma resposta de ontem e diga ao Claude o que não serviu. Veja se a nova fica melhor.',
  'Peça a explicação de um assunto que você não entende e depois peça de novo "como para uma criança de 10 anos".',
  'Mostre uma legenda que você gosta e peça 5 no mesmo estilo para cortes da live.',
  'Peça ao Claude para fazer uma conta do mês passo a passo, e confira você também.',
  'Pergunte algo que você já sabe e veja se o Claude erra. Se errar, corrija e veja como ele reage.',
  'Peça um plano de 3 passos para um problema real seu desta semana.',
  'Conte uma ideia sua e peça para o Claude criticar sem passar a mão na cabeça.',
  'Cole uma anotação bagunçada e peça para virar uma lista organizada.',
  'Peça 10 títulos para a live e escolha um pelos motivos que ele der.',
  'Numa resposta do Claude, pergunte "por que você fez assim?" e veja o raciocínio.',
  'Peça uma tabela comparando duas opções de compra: preço, vantagens e desvantagens.',
];
// Lembretes fixos da aba Estudo
const STUDY_HABITS = [
  ['Dê contexto', 'Quem você é, o que quer e para quê. Ex.: "sou motoboy, trabalho das 12h às 22h, quero..."'],
  ['Mostre um exemplo', 'Cole algo parecido com o que você quer. Ele copia o estilo.'],
  ['Deixe ele perguntar', '"Me faça perguntas antes de responder" evita respostas genéricas.'],
  ['Corrija, não desista', 'Resposta ruim? Diga o que não serviu e por quê. É isso que separa quem usa de quem domina.'],
  ['Confira', 'O Claude pode errar fatos e contas. Peça as fontes e confira o que importa.'],
];
const STUDY_LINKS = [
  ['Anthropic Academy', 'Cursos gratuitos, com certificado', ACADEMY],
  ['Central de Ajuda do Claude', 'Como usar Projetos, Artifacts, Pesquisa, Skills e conectores', HELP],
  ['freeCodeCamp em português', 'Lógica e JavaScript do zero, grátis', FCC],
  ['Documentação do Claude Code', 'Para o nível 3', 'https://code.claude.com/docs/en/overview'],
];

// ---------- Trilha "Tráfego pago" (aba Estudo) ----------
// O progresso fica em state.study, com a chave 't' + 'semana-tarefa' (ex.: 't0-2'), para não misturar com a trilha do Claude.
// Não mude a ordem das tarefas já existentes: a chave é a posição. Para acrescentar, ponha no fim da semana.
const CANVA = 'https://www.canva.com';
const TRAF_LEVELS = [
  ['Aprender', 'Os cursos gratuitos da Meta e do Google, 1 hora por dia.'],
  ['Primeiro cliente', 'A loja onde você trabalha, sempre conversando com o dono antes.'],
  ['3 clientes', 'Negócios de Manaus, com contrato e nota.'],
  ['Levar para a Espanha', 'Atender tudo online e continuar lá como autônomo.'],
];
const TRAFEGO = [
  // Nível 1: aprender
  { lv: 0, n: 'Primeiros passos', h: '5 h', why: 'Entender como funciona um anúncio no Instagram e no Facebook.', k: [
    ['c', 'Fazer o curso de introdução a anúncios do Meta Blueprint', 'https://www.facebook.com/business/learn'],
    ['p', 'Criar a sua conta no Meta Business e abrir o Gerenciador de Anúncios'],
    ['c', 'Aprender a diferença entre campanha, conjunto de anúncios e anúncio'],
    ['p', 'Anotar 3 anúncios que te fizeram parar no Instagram e o que cada um fez certo'],
  ] },
  { lv: 0, n: 'Públicos e criativos', h: '5 h', why: 'Quem vê o anúncio e o que faz a pessoa parar de rolar a tela.', k: [
    ['c', 'Fazer o curso de públicos (segmentação) do Meta Blueprint', 'https://www.facebook.com/business/learn'],
    ['p', 'Fazer com o Claude 5 textos de anúncio para a loja, com um começo forte'],
    ['p', 'Montar 3 artes no Canva para esses textos', CANVA],
    ['c', 'Aprender o que é público personalizado e público semelhante'],
  ] },
  { lv: 0, n: 'Google', h: '5 h', why: 'Aparecer para quem já está procurando no Google.', k: [
    ['c', 'Fazer a certificação de Google Ads (Rede de Pesquisa) no Skillshop', 'https://skillshop.withgoogle.com'],
    ['p', 'Listar 20 palavras que alguém digitaria para achar a loja'],
    ['c', 'Guardar o certificado e pôr no LinkedIn e no currículo'],
  ] },
  { lv: 0, n: 'Medir', h: '5 h', why: 'Saber se o anúncio está dando resultado ou queimando dinheiro.', k: [
    ['c', 'Aprender o que são CPM, CPC, CTR e custo por conversa'],
    ['p', 'Montar com o Claude uma planilha de resultados: gasto, conversas, vendas e custo por conversa'],
    ['p', 'Escrever um modelo de relatório semanal de 5 linhas'],
  ] },
  // Nível 2: primeiro cliente
  { lv: 1, n: 'Proposta para a loja', h: '5 h', why: 'O primeiro cliente, com quem já confia em você.', k: [
    ['p', 'Conversar com o dono antes e propor um teste de 30 dias com anúncios (a verba é da loja)'],
    ['p', 'Combinar o objetivo: conversas no WhatsApp da loja'],
    ['p', 'Combinar a verba por dia e quem paga a fatura dos anúncios'],
  ] },
  { lv: 1, n: 'Rodar e relatar', h: '5 h', why: 'Subir a campanha, acompanhar e ajustar toda semana.', k: [
    ['p', 'Subir a primeira campanha'],
    ['p', 'Mandar o relatório toda semana, sempre no mesmo dia'],
    ['p', 'Trocar a arte que estiver pior e anotar o que mudou'],
  ] },
  { lv: 1, n: 'Caso de sucesso', h: '4 h', why: 'O resultado da loja vira a sua vitrine.', k: [
    ['p', 'Fechar os 30 dias com os números e propor continuar como serviço pago'],
    ['p', 'Pedir um depoimento ao dono e guardar prints dos resultados (com autorização)'],
    ['p', 'Montar um portfólio simples (PDF ou destaque no Instagram)'],
  ] },
  // Nível 3: 3 clientes
  { lv: 2, n: 'Prospectar', h: '5 h', why: 'Achar os negócios que precisam de você.', k: [
    ['p', 'Fazer uma lista de 30 negócios de Manaus que anunciam mal (academias, clínicas, lojas, restaurantes)'],
    ['p', 'Escrever com o Claude uma mensagem de abordagem curta, mostrando o caso da loja'],
    ['p', 'Mandar para 10 negócios por semana e anotar quem respondeu'],
  ] },
  { lv: 2, n: 'Contrato e nota', h: '4 h', why: 'Fazer do jeito certo desde o começo.', k: [
    ['p', 'Fazer com o Claude um contrato simples: serviço, preço por mês, prazo e quem paga os anúncios'],
    ['c', 'Conversar com um contador sobre a melhor forma de emitir nota'],
    ['p', 'Formalizar a emissão de nota'],
  ] },
  { lv: 2, n: 'Rotina de entrega', h: '5 h', why: 'Cliente bem atendido continua e indica.', k: [
    ['p', 'Um relatório por semana para cada cliente, sempre no mesmo dia'],
    ['p', 'Uma conversa rápida por mês com cada cliente'],
    ['p', 'Pedir indicação a quem está satisfeito'],
    ['p', 'Chegar a 3 clientes'],
  ] },
  // Nível 4: levar para a Espanha
  { lv: 3, n: 'Atender de longe', h: '4 h', why: 'Os clientes de Manaus continuam com você na Espanha.', k: [
    ['p', 'Passar todos os clientes para atendimento online (reunião por vídeo, relatório pelo WhatsApp)'],
    ['p', 'Avisar os clientes da mudança com antecedência'],
    ['p', 'Fazer o seu perfil e o portfólio em espanhol'],
  ] },
  { lv: 3, n: 'Trabalhar lá', h: '4 h', why: 'Continuar o serviço dentro das regras do visto.', k: [
    ['c', 'Pesquisar vagas e agências de "gestor de tráfico" e "trafficker" na cidade escolhida'],
    ['c', 'Ver como se registrar como autônomo na Espanha com visto de estudante (até 30h por semana)'],
    ['p', 'Conseguir o primeiro cliente espanhol'],
  ] },
];
const trafKey = (w, i) => `t${w}-${i}`;
// Funções das trilhas (Claude e tráfego): weeks no formato de STUDY, done = state.study, keyFn = (semana, tarefa) => chave
function trackWeekDone(weeks, done, keyFn, w) {
  const d = done || {};
  return weeks[w].k.filter((_, i) => d[keyFn(w, i)]).length;
}
function trackNext(weeks, done, keyFn) {
  const d = done || {};
  for (let w = 0; w < weeks.length; w++) {
    for (let i = 0; i < weeks[w].k.length; i++) if (!d[keyFn(w, i)]) return { w, i, t: weeks[w].k[i] };
  }
  return null;
}

// ---------- Metas de dinheiro (Finanças) ----------
// schedule: [{ from: 'AAAA-MM', monthly }] — o valor do mês vale a partir de 'from'.
function goalMonthlyAt(g, mk) {
  const sched = goalSchedule(g, mk);
  let v = 0;
  for (const s of sched) if (s.from <= mk) v = +s.monthly || 0;
  return v;
}
function goalSchedule(g, mk) {
  return (g.schedule && g.schedule.length ? g.schedule : [{ from: mk, monthly: g.monthly }])
    .slice().sort((x, y) => x.from.localeCompare(y.from));
}
// Meses até bater a meta, a partir do mês mk (ou do começo do schedule, se for depois). null se já bateu ou passa de 240.
function goalMonthsLeft(g, mk) {
  const saved = +g.saved || 0;
  if (saved >= g.target) return null;
  const sched = goalSchedule(g, mk);
  let total = saved, n = 0;
  let [y, m] = (mk > sched[0].from ? mk : sched[0].from).split('-').map(Number);
  while (total < g.target && n < 240) {
    total += goalMonthlyAt(g, `${y}-${String(m).padStart(2, '0')}`); n++;
    m++; if (m > 12) { m = 1; y++; }
  }
  return n < 240 ? n : null;
}

// ---------- Plano Espanha: calendário mês a mês (aba Espanha) ----------
// O progresso fica em state.esp, com a chave 'AAAA-MM:posição' e a data em que foi feita.
// Não mude a ordem das tarefas de um mês: a chave é a posição. Para acrescentar, ponha no fim do mês.
// Repositório público: nada de valores em reais aqui. Os valores ficam nas Finanças (área privada).
const ESP_DATES = { move: '2029-09-01', check: '2029-03-01', fallback: '2030-09-01', reserve: '2031-09-01' };
const ESP_WHO = { v: 'Você', e: 'Ela', d: 'Os dois' };
const BLUEPRINT = 'https://www.facebook.com/business/learn';
const SKILLSHOP = 'https://skillshop.withgoogle.com';
const DELE = 'https://examenes.cervantes.es';
const SIELE = 'https://siele.org';
const WISE = 'https://wise.com';
const PF_PASS = 'https://www.gov.br/pf/pt-br/assuntos/passaporte';
const ESP_STAGES = [
  { n: 'Base', from: '2026-12', why: 'Nome limpo, reserva pronta, primeiros clientes de tráfego pago e espanhol todo dia.' },
  { n: 'Crescer', from: '2028-01', why: 'Mais clientes, espanhol forte, passaportes, cidades escolhidas e documentos encaminhados.' },
  { n: 'Preparar', from: '2029-01', why: 'Prova de espanhol, ponto de decisão em março, vaga, vistos e passagens.' },
  { n: 'Mudança', from: '2029-09', why: 'Chegar, se registrar, trabalhar até 30h por semana e achar a casa de vocês.' },
];
// [quem, tarefa, link opcional] — quem: v = você, e = ela, d = os dois
const ESP_MONTHS = [
  { m: '2026-12', k: [
    ['e', 'Confirmar que topa terminar a engenharia na Espanha'],
    ['d', 'Escolher como vão estudar espanhol (app + vídeos) e fazer a primeira semana'],
    ['e', 'Pedir na faculdade o plano de ensino (ementa) das matérias deste semestre e criar a pasta "Espanha"'],
  ] },
  // 2027: base
  { m: '2027-01', k: [
    ['v', 'Pagar as dívidas de janeiro pelo app da Serasa e guardar os comprovantes'],
    ['v', 'Tráfego pago: fazer o curso de introdução do Meta Blueprint', BLUEPRINT],
    ['v', 'Criar a sua conta no Meta Business e conhecer o Gerenciador de Anúncios'],
    ['e', 'Fazer a matéria que falta do técnico de segurança do trabalho'],
  ] },
  { m: '2027-02', k: [
    ['v', 'Pagar as últimas dívidas e conferir na Serasa que o seu nome ficou limpo'],
    ['e', 'Conferir o CPF dela na Serasa e limpar o que tiver pendente'],
    ['v', 'Tráfego pago: curso de públicos e criativos do Blueprint', BLUEPRINT],
    ['v', 'Fazer com o Claude 5 textos de anúncio para a loja (para praticar)'],
  ] },
  { m: '2027-03', k: [
    ['d', 'Abrir a Caixinha "Espanha" e fazer o primeiro depósito (valor nas Finanças)'],
    ['v', 'Fazer a certificação de Google Ads (Rede de Pesquisa) no Skillshop', SKILLSHOP],
    ['v', 'Conversar com o dono da loja e propor um teste de 30 dias com anúncios (a verba é da loja)'],
    ['d', 'Espanhol: fechar o A1 (presente dos verbos, rotina, comida, compras)'],
  ] },
  { m: '2027-04', k: [
    ['v', 'Subir a primeira campanha da loja, com o objetivo de gerar conversas no WhatsApp'],
    ['v', 'Mandar o primeiro relatório semanal para o dono: quanto gastou, quantas conversas e o que vai ajustar'],
    ['e', 'Montar o currículo de técnica de segurança do trabalho'],
    ['d', 'Espanhol: assistir a um vídeo por dia em espanhol, com legenda em espanhol'],
  ] },
  { m: '2027-05', k: [
    ['v', 'Fechar o teste de 30 dias com os números e propor continuar como serviço pago'],
    ['v', 'Pedir um depoimento ao dono e guardar prints dos resultados (com autorização)'],
    ['e', 'Começar a procurar vagas de técnica de segurança (o estágio continua até achar)'],
    ['d', 'Espanhol: começar o A2 (passado)'],
  ] },
  { m: '2027-06', k: [
    ['e', 'Guardar na pasta "Espanha" o histórico e as ementas do semestre, assinados pela faculdade'],
    ['e', 'Com o técnico concluído, pedir o registro profissional de técnica de segurança do trabalho'],
    ['v', 'Montar um portfólio simples (PDF ou destaque no Instagram) com o caso da loja'],
    ['d', 'Revisão do semestre com o Claude: dinheiro guardado, clientes e espanhol'],
  ] },
  { m: '2027-07', k: [
    ['v', 'Fazer uma lista de 30 negócios de Manaus que anunciam mal (academias, clínicas, lojas, restaurantes)'],
    ['v', 'Escrever com o Claude a mensagem de abordagem e mandar para os 10 primeiros da lista'],
    ['e', 'Mandar currículo para construtoras e indústrias do Distrito Industrial'],
    ['d', 'Espanhol: 15 minutos de conversa por semana, só em espanhol, entre vocês dois'],
  ] },
  { m: '2027-08', k: [
    ['v', 'Fechar o segundo cliente, com preço por mês e um contrato simples'],
    ['v', 'Mandar a abordagem para os outros 20 negócios da lista'],
    ['d', 'Espanhol: futuro e pretérito imperfeito'],
  ] },
  { m: '2027-09', k: [
    ['v', 'Criar a rotina de entrega: um relatório por semana para cada cliente, sempre no mesmo dia'],
    ['e', 'Se conseguir a vaga de técnica, avisar o Claude para ajustar as Finanças e o depósito da Espanha'],
    ['d', 'Espanhol: ler uma notícia simples por dia'],
  ] },
  { m: '2027-10', k: [
    ['v', 'Pedir indicação aos clientes atuais'],
    ['d', 'Assistir a vídeos de brasileiros que moram em cidades médias da Espanha (custo de vida e trabalho)'],
    ['d', 'Espanhol: fechar o A2'],
  ] },
  { m: '2027-11', k: [
    ['v', 'Fechar o terceiro cliente'],
    ['d', 'Juntar na pasta "Espanha" os documentos: RG, CPF, certidões de nascimento e de casamento, diploma do ensino médio dele e do técnico dela'],
  ] },
  { m: '2027-12', k: [
    ['e', 'Guardar na pasta "Espanha" o histórico e as ementas do semestre, assinados'],
    ['d', 'Revisão do ano com o Claude: dinheiro, clientes e espanhol, e ajustar o plano de 2028'],
    ['d', 'Conferir se a reserva de emergência está quase completa (fecha em fevereiro)'],
  ] },
  // 2028: crescer
  { m: '2028-01', k: [
    ['d', 'Espanhol: começar o B1 (se der, ela faz aula em grupo para acelerar)'],
    ['v', 'Conversar com um contador sobre a melhor forma de emitir nota para os clientes'],
    ['d', 'Pesquisar 5 cidades médias e mais baratas da Espanha que tenham universidade pública com Engenharia Civil'],
  ] },
  { m: '2028-02', k: [
    ['d', 'Reserva de emergência completa: a partir de março, todo o valor do mês vai para a Caixinha "Espanha"'],
    ['v', 'Formalizar a emissão de nota (MEI ou o que o contador indicar)'],
    ['e', 'Em cada cidade da lista, ver se a universidade tem Grado en Ingeniería Civil e como pede o reconhecimento de créditos de estrangeiro'],
  ] },
  { m: '2028-03', k: [
    ['v', 'Nas mesmas cidades, ver se tem instituto público com FP de Técnico Superior en Acondicionamiento Físico'],
    ['d', 'Agendar os passaportes na Polícia Federal', PF_PASS],
    ['v', 'Quarto cliente, ou subir o preço dos atuais'],
  ] },
  { m: '2028-04', k: [
    ['d', 'Tirar os passaportes'],
    ['v', 'Pedir na escola o histórico e o certificado de conclusão do ensino médio (originais)'],
    ['e', 'Espanhol: assistir a aulas de cálculo, física e engenharia em espanhol no YouTube'],
  ] },
  { m: '2028-05', k: [
    ['v', 'Apostilar no cartório o histórico e o certificado do ensino médio'],
    ['v', 'Ver no site do Ministério de Educação da Espanha os documentos para validar o ensino médio (homologação ao Bachillerato)'],
    ['d', 'Escolher as 3 cidades finalistas: universidade dela, FP dele e aluguel mais barato'],
  ] },
  { m: '2028-06', k: [
    ['e', 'Guardar na pasta "Espanha" o histórico e as ementas do semestre, assinados'],
    ['v', 'Fazer a tradução juramentada dos documentos do ensino médio, se o ministério pedir'],
    ['d', 'Revisão do semestre com o Claude: dinheiro, clientes e espanhol (meta: ela no B1, você no A2)'],
  ] },
  { m: '2028-07', k: [
    ['v', 'Pedir a homologação do ensino médio pela sede eletrônica e guardar o comprovante (o "volante")'],
    ['e', 'Ver em cada universidade finalista o prazo e os documentos do pedido de reconhecimento de créditos (e se aceita em português)'],
  ] },
  { m: '2028-08', k: [
    ['e', 'Comparar a grade dela com a grade de cada universidade e ver quais matérias podem ser aproveitadas (o Claude ajuda)'],
    ['d', 'Descobrir qual consulado da Espanha atende o Amazonas e como se agenda o visto de estudante'],
    ['d', 'Abrir uma conta internacional (Wise ou Nomad)', WISE],
  ] },
  { m: '2028-09', k: [
    ['d', 'Começar a comprar um pouco de euro todo mês'],
    ['e', 'Pedir na faculdade o histórico completo, a declaração de matrícula e as ementas de todas as matérias já cursadas'],
    ['d', 'Ver onde fazer a prova oficial de espanhol (DELE ou SIELE), em Manaus ou online, e as datas', DELE],
  ] },
  { m: '2028-10', k: [
    ['e', 'Apostilar o histórico e as ementas no cartório (e traduzir, se a universidade pedir)'],
    ['d', 'Inscrever-se na prova de espanhol: ela no B2, você no B1', SIELE],
    ['d', 'Pesquisar seguros de saúde espanhóis para estudante, sem coparticipação'],
  ] },
  { m: '2028-11', k: [
    ['e', 'Enviar o pedido de reconhecimento de créditos para 2 ou 3 universidades, assim que abrir o prazo'],
    ['d', 'Fazer a prova oficial de espanhol'],
  ] },
  { m: '2028-12', k: [
    ['e', 'Guardar o histórico e as ementas do semestre (e mandar para as universidades, se ainda der tempo)'],
    ['v', 'Avisar os clientes que, a partir de setembro de 2029, o atendimento vai ser todo online'],
    ['d', 'Revisão do ano com o Claude: dinheiro perto do piso? Espanhol, documentos e clientes'],
  ] },
  // 2029: preparar
  { m: '2029-01', k: [
    ['v', 'Escolher uma escola particular de FP como reserva, além do instituto público, e ver o prazo de admissão'],
    ['e', 'Acompanhar os pedidos de reconhecimento de créditos e responder o que as universidades pedirem'],
    ['d', 'Conferir com o Claude o dinheiro guardado contra a prova de meios (€ 7.200 por pessoa) e o que falta'],
  ] },
  { m: '2029-02', k: [
    ['d', 'Ver o resultado da prova de espanhol: ela B2 e você B1? Se não, nova prova em maio'],
    ['v', 'Conferir o andamento da homologação do ensino médio'],
  ] },
  { m: '2029-03', k: [
    ['d', 'Ponto de decisão: dinheiro no piso, espanhol, pedidos de créditos enviados e homologação pedida? Se sim, segue para setembro de 2029; se não, vira setembro de 2030'],
    ['d', 'Contar a decisão para o Claude, que ajusta o plano'],
    ['v', 'Pedir admissão na escola particular de FP (reserva)'],
  ] },
  { m: '2029-04', k: [
    ['e', 'Com 30 créditos ou mais reconhecidos, pedir a vaga (traslado) na universidade'],
    ['v', 'Ver as datas de inscrição do FP público na comunidade escolhida'],
  ] },
  { m: '2029-05', k: [
    ['d', 'Escolher a cidade definitiva'],
    ['d', 'Deixar o dinheiro da prova de meios na conta de cada um, para os extratos'],
    ['d', 'Separar a lista de documentos do visto de estudante no site do consulado'],
  ] },
  { m: '2029-06', k: [
    ['v', 'Fazer a inscrição no FP público (e manter a vaga da escola particular como reserva)'],
    ['e', 'Com a vaga aprovada, pedir a carta de admissão da universidade'],
    ['d', 'Confirmação final: vaga dela e curso dele garantidos? Se sim, segue; se não, vira setembro de 2030'],
    ['d', 'Tirar as certidões de antecedentes criminais da Polícia Federal e apostilar (valem 3 meses)'],
    ['d', 'Fazer o atestado médico do visto e apostilar'],
  ] },
  { m: '2029-07', k: [
    ['d', 'Contratar o seguro de saúde sem coparticipação, começando no dia da viagem'],
    ['d', 'Pedir os vistos de estudante no consulado, cada um o seu, com todos os documentos'],
    ['d', 'Reservar moradia temporária para as primeiras semanas (quarto ou residência)'],
    ['d', 'Com os vistos aprovados, comprar as passagens'],
  ] },
  { m: '2029-08', k: [
    ['v', 'Pedir demissão com o aviso de 30 dias'],
    ['e', 'Encerrar o trabalho e pedir na faculdade o trancamento ou a transferência'],
    ['d', 'Deixar combinado com quem os gatos vão ficar'],
    ['d', 'Despedida da família e dos amigos 🎉'],
  ] },
  // Mudança
  { m: '2029-09', k: [
    ['d', 'Viajar para a Espanha 🇪🇸'],
    ['d', 'Fazer o empadronamiento (registro na prefeitura) no endereço onde estiverem'],
    ['d', 'Pedir a cita do TIE (cartão de estrangeiro) ainda no primeiro mês'],
    ['d', 'Fazer na Receita Federal a Comunicação de Saída Definitiva do País, com a data da viagem'],
    ['d', 'Fazer as matrículas e começar as aulas'],
  ] },
  { m: '2029-10', k: [
    ['d', 'Abrir conta num banco espanhol e ter um número de celular de lá'],
    ['d', 'Pedir o número da Seguridad Social para poder trabalhar'],
    ['d', 'Procurar trabalho de até 30h por semana'],
    ['v', 'Ver como se registrar como autônomo para continuar com os clientes de tráfego pago'],
    ['d', 'Fazer o registro no consulado do Brasil'],
  ] },
  { m: '2029-11', k: [
    ['d', 'Procurar a casa definitiva de vocês 🏠'],
    ['d', 'Revisão com o Claude: como foram os primeiros meses e o plano do primeiro ano'],
    ['d', 'Anotar: em abril de 2030, entregar a Declaração de Saída Definitiva do País'],
  ] },
];
// Hábitos de todo mês (cartão fixo da aba Espanha)
const ESP_HABITS = [
  ['d', 'No dia do salário, antes de qualquer gasto: depositar na Reserva e na Caixinha "Apê" o valor do mês (Finanças)'],
  ['v', 'Todo o dinheiro do tráfego pago vai para a Caixinha "Espanha"'],
  ['d', 'Depois de cada depósito, atualizar o valor guardado nas Finanças'],
  ['d', 'Espanhol todo dia: 30 minutos no mínimo'],
  ['v', 'Tráfego pago: 1 hora de segunda a sexta (bloco das 9h45)'],
  ['d', 'Nada de dívida nova, empréstimo ou investimento de risco com o dinheiro da mudança'],
];
const ESP_MONTH_NAMES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const espKey = (m, i) => `${m}:${i}`;
const espMonthName = (m) => `${ESP_MONTH_NAMES[+m.slice(5, 7) - 1]} de ${m.slice(0, 4)}`;
function espMonthAt(dayKey) {
  const m = dayKey.slice(0, 7);
  let idx = 0;
  ESP_MONTHS.forEach((x, i) => { if (x.m <= m) idx = i; });
  return idx;
}
function espStageOf(m) {
  let idx = 0;
  ESP_STAGES.forEach((s, i) => { if (s.from <= m) idx = i; });
  return idx;
}
function espDaysUntil(fromKey, toKey) {
  const utc = (k) => Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10));
  return Math.round((utc(toKey) - utc(fromKey)) / 86400000);
}
function espCount(done) {
  const d = done || {};
  let n = 0, total = 0;
  for (const x of ESP_MONTHS) x.k.forEach((_, i) => { total++; if (d[espKey(x.m, i)]) n++; });
  return { done: n, total };
}
function espNext(done) {
  const d = done || {};
  for (let mi = 0; mi < ESP_MONTHS.length; mi++) {
    const x = ESP_MONTHS[mi];
    for (let i = 0; i < x.k.length; i++) if (!d[espKey(x.m, i)]) return { mi, i, t: x.k[i] };
  }
  return null;
}
function espLate(done, dayKey) {
  const d = done || {};
  const m = dayKey.slice(0, 7);
  let n = 0;
  for (const x of ESP_MONTHS) if (x.m < m) x.k.forEach((_, i) => { if (!d[espKey(x.m, i)]) n++; });
  return n;
}
// Linhas da revisão de segunda
function espSummaryLines(done, fromKey, toKey, todayKey) {
  const d = done || {};
  const c = espCount(d), days = espDaysUntil(todayKey, ESP_DATES.move), late = espLate(d, todayKey);
  const week = [];
  for (const x of ESP_MONTHS) x.k.forEach((t, i) => { const v = d[espKey(x.m, i)]; if (v && v >= fromKey && v <= toKey) week.push(`- ${ESP_WHO[t[0]]}: ${t[1]}`); });
  const nx = espNext(d);
  return [`ESPANHA (sem data fixa, revisão em dezembro de 2027): ${c.done}/${c.total} tarefas${late ? ` · ${late} atrasadas` : ''}`,
    ...(week.length ? ['Feito na semana:', ...week] : ['Nenhuma tarefa da Espanha feita na semana.']),
    nx ? `Próxima: ${espMonthName(ESP_MONTHS[nx.mi].m)} · ${ESP_WHO[nx.t[0]]}: ${nx.t[1]}` : 'Plano da Espanha completo.'];
}

// ---------- Mapa de recuperação: músculos, exercícios e o desenho do corpo ----------
const MUSCLES = {
  peito: 'Peito', ombro: 'Ombro', biceps: 'Bíceps', triceps: 'Tríceps', antebraco: 'Antebraço', abdomen: 'Abdômen',
  costas: 'Costas', trapezio: 'Trapézio', quadriceps: 'Quadríceps', posterior: 'Posterior', gluteo: 'Glúteo', panturrilha: 'Panturrilha',
};
// [padrão no nome do exercício, músculos principais, secundários]. A ordem importa: o primeiro que bater vale.
const MUSCLE_RULES = [
  [/pés altos/i, ['posterior', 'gluteo'], ['quadriceps']],
  [/supino/i, ['peito'], ['triceps', 'ombro']],
  [/desenvolvimento/i, ['ombro'], ['triceps']],
  [/elevação lateral/i, ['ombro'], []],
  [/crucifixo|peck/i, ['peito'], []],
  [/rosca \+ tríceps/i, ['biceps', 'triceps'], []],
  [/tríceps/i, ['triceps'], []],
  [/puxada|barra fixa/i, ['costas'], ['biceps']],
  [/remada/i, ['costas'], ['biceps', 'trapezio']],
  [/face pull/i, ['ombro'], ['trapezio']],
  [/rosca/i, ['biceps'], ['antebraco']],
  [/agachamento búlgaro/i, ['quadriceps', 'gluteo'], []],
  [/agachamento|leg press/i, ['quadriceps'], ['gluteo']],
  [/extensora/i, ['quadriceps'], []],
  [/stiff|terra/i, ['posterior'], ['gluteo', 'costas']],
  [/flexora/i, ['posterior'], []],
  [/elevação pélvica/i, ['gluteo'], ['posterior']],
  [/abdutora/i, ['gluteo'], []],
  [/panturrilha/i, ['panturrilha'], []],
  [/prancha|abdominal/i, ['abdomen'], []],
];
function musclesFor(name) {
  const r = MUSCLE_RULES.find(([re]) => re.test(name));
  return r ? { p: r[1], s: r[2] } : { p: [], s: [] };
}
// Desenho simples do corpo (viewBox 200 x 400): contorno e músculos de frente e de costas.
const BODY_BASE = [
  ['circle', { cx: 100, cy: 36, r: 20 }],
  ['rect', { x: 91, y: 54, width: 18, height: 16, rx: 6 }],
  ['path', { d: 'M60 72 Q100 62 140 72 L148 150 Q142 200 130 222 L70 222 Q58 200 52 150 Z' }],
  ['ellipse', { cx: 44, cy: 120, rx: 12, ry: 42 }], ['ellipse', { cx: 156, cy: 120, rx: 12, ry: 42 }],
  ['ellipse', { cx: 37, cy: 192, rx: 10, ry: 34 }], ['ellipse', { cx: 163, cy: 192, rx: 10, ry: 34 }],
  ['circle', { cx: 35, cy: 233, r: 8 }], ['circle', { cx: 165, cy: 233, r: 8 }],
  ['ellipse', { cx: 81, cy: 272, rx: 19, ry: 52 }], ['ellipse', { cx: 119, cy: 272, rx: 19, ry: 52 }],
  ['ellipse', { cx: 79, cy: 352, rx: 13, ry: 38 }], ['ellipse', { cx: 121, cy: 352, rx: 13, ry: 38 }],
];
const BODY_MAP = {
  front: [
    ['ombro', 'circle', { cx: 60, cy: 82, r: 13 }], ['ombro', 'circle', { cx: 140, cy: 82, r: 13 }],
    ['peito', 'ellipse', { cx: 83, cy: 102, rx: 18, ry: 14 }], ['peito', 'ellipse', { cx: 117, cy: 102, rx: 18, ry: 14 }],
    ['biceps', 'ellipse', { cx: 44, cy: 122, rx: 9, ry: 24 }], ['biceps', 'ellipse', { cx: 156, cy: 122, rx: 9, ry: 24 }],
    ['antebraco', 'ellipse', { cx: 37, cy: 192, rx: 8, ry: 26 }], ['antebraco', 'ellipse', { cx: 163, cy: 192, rx: 8, ry: 26 }],
    ['abdomen', 'rect', { x: 86, y: 122, width: 28, height: 70, rx: 9 }],
    ['quadriceps', 'ellipse', { cx: 81, cy: 268, rx: 15, ry: 44 }], ['quadriceps', 'ellipse', { cx: 119, cy: 268, rx: 15, ry: 44 }],
    ['panturrilha', 'ellipse', { cx: 79, cy: 350, rx: 8, ry: 27 }], ['panturrilha', 'ellipse', { cx: 121, cy: 350, rx: 8, ry: 27 }],
  ],
  back: [
    ['trapezio', 'path', { d: 'M82 62 L118 62 L132 84 L100 104 L68 84 Z' }],
    ['ombro', 'circle', { cx: 60, cy: 84, r: 13 }], ['ombro', 'circle', { cx: 140, cy: 84, r: 13 }],
    ['costas', 'path', { d: 'M70 96 L130 96 L137 140 L112 192 L88 192 L63 140 Z' }],
    ['triceps', 'ellipse', { cx: 44, cy: 124, rx: 9, ry: 24 }], ['triceps', 'ellipse', { cx: 156, cy: 124, rx: 9, ry: 24 }],
    ['antebraco', 'ellipse', { cx: 37, cy: 192, rx: 8, ry: 26 }], ['antebraco', 'ellipse', { cx: 163, cy: 192, rx: 8, ry: 26 }],
    ['gluteo', 'ellipse', { cx: 86, cy: 214, rx: 16, ry: 15 }], ['gluteo', 'ellipse', { cx: 114, cy: 214, rx: 16, ry: 15 }],
    ['posterior', 'ellipse', { cx: 81, cy: 272, rx: 15, ry: 40 }], ['posterior', 'ellipse', { cx: 119, cy: 272, rx: 15, ry: 40 }],
    ['panturrilha', 'ellipse', { cx: 79, cy: 346, rx: 12, ry: 30 }], ['panturrilha', 'ellipse', { cx: 121, cy: 346, rx: 12, ry: 30 }],
  ],
};


// ---------- Como fazer cada exercício ----------
// maq: o aparelho como chamam na academia. passos: execução. erro: o erro mais comum.
// mw: página do MuscleWiki (boneco 3D em vídeo, de frente e de lado). Sem mw, só o vídeo do YouTube.
const MW = 'https://musclewiki.com/exercise/';
const EX_GUIDE = {
  'Supino reto (barra ou halter)': { maq: 'Banco reto com suporte de barra (ou banco reto + halteres)', mw: 'barbell-bench-press',
    passos: ['Deite com os olhos embaixo da barra, pés firmes no chão e escápulas juntas.', 'Pegada um pouco mais aberta que os ombros.', 'Desça a barra controlando até encostar no meio do peito.', 'Empurre pra cima sem travar o cotovelo lá no alto.'],
    erro: 'Tirar o quadril do banco ou quicar a barra no peito.' },
  'Supino inclinado com halter': { maq: 'Banco inclinado (regulado em uns 30°) + halteres', mw: 'dumbbell-incline-bench-press',
    passos: ['Regule o banco em uns 30°. Mais que isso vira exercício de ombro.', 'Halteres na linha do peito, cotovelos uns 45° do corpo.', 'Desça até sentir o peito alongar.', 'Suba juntando os halteres por cima do peito.'],
    erro: 'Banco inclinado demais e cotovelo aberto a 90°.' },
  'Supino inclinado com barra': { maq: 'Banco inclinado com suporte de barra (ou Smith)', mw: 'barbell-incline-bench-press',
    passos: ['Banco entre 30° e 45°, escápulas juntas.', 'Pegada um pouco mais aberta que os ombros.', 'Desça a barra até a parte de cima do peito.', 'Empurre pra cima e um pouco pra trás.'],
    erro: 'Descer a barra no pescoço ou na barriga.' },
  'Desenvolvimento com halter sentado': { maq: 'Banco com encosto em pé (90°) + halteres', mw: 'dumbbell-seated-overhead-press',
    passos: ['Costas coladas no encosto o tempo todo.', 'Halteres na altura das orelhas, palmas pra frente.', 'Empurre pra cima até quase esticar os braços.', 'Desça devagar até a altura das orelhas.'],
    erro: 'Arquear a lombar pra conseguir subir o peso.' },
  'Desenvolvimento na máquina': { maq: 'Máquina de desenvolvimento (shoulder press)', mw: null,
    passos: ['Regule o banco: as pegadas ficam na altura dos ombros.', 'Costas coladas no encosto.', 'Empurre pra cima sem travar o cotovelo.', 'Volte devagar até a altura dos ombros.'],
    erro: 'Banco baixo demais, forçando o ombro lá embaixo.' },
  'Elevação lateral': { maq: 'Halteres (ou polia baixa)', mw: 'dumbbell-lateral-raise',
    passos: ['Em pé, halteres do lado do corpo, cotovelo levemente dobrado.', 'Suba os braços abrindo pro lado até a altura dos ombros.', 'Segure 1 segundo lá em cima.', 'Desça devagar.'],
    erro: 'Balançar o corpo e subir acima da linha do ombro.' },
  'Crucifixo ou peck deck': { maq: 'Peck deck (voador) ou banco reto + halteres', mw: 'machine-pec-fly',
    passos: ['Regule o banco: as pegadas ficam na altura do peito.', 'Cotovelos levemente dobrados e parados nessa posição.', 'Feche os braços na frente apertando o peito.', 'Abra devagar até sentir o peito alongar.'],
    erro: 'Abrir demais e sentir no ombro em vez do peito.' },
  'Tríceps na polia com corda': { maq: 'Polia alta (crossover) com corda', mw: 'cable-rope-pushdown',
    passos: ['Polia lá em cima, corda encaixada.', 'Cotovelos colados do lado do corpo, parados.', 'Empurre a corda pra baixo e abra as pontas no final.', 'Volte devagar até o antebraço ficar paralelo ao chão.'],
    erro: 'Mexer o cotovelo e jogar o corpo por cima do peso.' },
  'Tríceps francês': { maq: 'Halter (sentado em banco com encosto)', mw: 'dumbbell-overhead-tricep-extension',
    passos: ['Segure um halter com as duas mãos acima da cabeça.', 'Cotovelos apontando pra frente e perto da cabeça.', 'Desça o halter atrás da cabeça dobrando só o cotovelo.', 'Estique os braços de novo.'],
    erro: 'Abrir os cotovelos pros lados.' },
  'Puxada frente (ou barra fixa)': { maq: 'Puxador alto (pulley) com barra longa', mw: 'machine-pulldown',
    passos: ['Joelhos presos embaixo do apoio, pegada aberta.', 'Incline o tronco um pouco pra trás.', 'Puxe a barra até a parte de cima do peito, juntando as escápulas.', 'Suba devagar até esticar os braços.'],
    erro: 'Puxar atrás da nuca ou balançar o tronco.' },
  'Puxada com pegada fechada': { maq: 'Puxador alto com triângulo (ou barra fechada)', mw: 'narrow-pulldown',
    passos: ['Encaixe o triângulo, joelhos presos no apoio.', 'Peito pra fora, tronco levemente pra trás.', 'Puxe até o triângulo chegar no peito, cotovelos rentes ao corpo.', 'Volte devagar esticando os braços.'],
    erro: 'Puxar com os braços em vez das costas.' },
  'Remada curvada com barra': { maq: 'Barra livre com anilhas', mw: 'barbell-bent-over-row',
    passos: ['Pegada na largura dos ombros, joelhos levemente dobrados.', 'Incline o tronco pra frente com as costas retas.', 'Puxe a barra até a parte de cima da barriga.', 'Desça controlando, sem mudar a posição do tronco.'],
    erro: 'Arredondar a coluna ou levantar o tronco pra puxar.' },
  'Remada unilateral (serrote)': { maq: 'Banco reto + halter', mw: 'dumbbell-single-arm-row-knee',
    passos: ['Um joelho e uma mão no banco, costas retas.', 'O outro braço segura o halter esticado.', 'Puxe o halter até o quadril, cotovelo rente ao corpo.', 'Desça devagar até esticar o braço.'],
    erro: 'Girar o tronco pra subir o peso.' },
  'Remada na máquina': { maq: 'Remada sentada (polia baixa ou máquina de remada)', mw: 'machine-seated-cable-row',
    passos: ['Peito apoiado (ou tronco reto), pés firmes.', 'Puxe as pegadas até a barriga juntando as escápulas.', 'Segure 1 segundo.', 'Volte devagar esticando os braços.'],
    erro: 'Jogar o tronco pra trás pra ajudar.' },
  'Face pull na polia': { maq: 'Polia alta (crossover) com corda', mw: 'machine-face-pulls',
    passos: ['Polia na altura do rosto, corda encaixada.', 'Puxe a corda na direção da testa abrindo os cotovelos.', 'No final, as mãos ficam do lado das orelhas.', 'Volte devagar.'],
    erro: 'Usar peso demais e puxar com a lombar.' },
  'Rosca direta': { maq: 'Barra reta ou W', mw: 'barbell-curl',
    passos: ['Em pé, pegada na largura dos ombros, palmas pra cima.', 'Cotovelos colados no corpo.', 'Suba a barra dobrando só o cotovelo.', 'Desça devagar até quase esticar.'],
    erro: 'Balançar o corpo pra subir.' },
  'Rosca martelo': { maq: 'Halteres', mw: 'dumbbell-hammer-curl',
    passos: ['Em pé, halteres com as palmas viradas uma pra outra.', 'Cotovelos colados no corpo.', 'Suba até a altura do peito.', 'Desça devagar.'],
    erro: 'Mexer o ombro e o cotovelo pra frente.' },
  'Rosca + tríceps na polia (em sequência)': { maq: 'Polia baixa com barra (rosca) e polia alta com corda (tríceps)', mw: 'cable-rope-pushdown',
    passos: ['Faça a série de rosca na polia baixa, cotovelos colados.', 'Sem descanso, vá pra polia alta e faça o tríceps.', 'Descanse só depois das duas.', 'O link abre o tríceps. Pra rosca, use o vídeo.'],
    erro: 'Correr na execução pra terminar rápido.' },
  'Agachamento livre ou hack': { maq: 'Gaiola de agachamento (rack) ou máquina hack', mw: 'barbell-squat',
    passos: ['Barra nas costas (no trapézio), pés na largura dos ombros.', 'Peito aberto, olhar pra frente.', 'Desça como se fosse sentar, até a coxa passar do paralelo.', 'Suba empurrando o chão, joelhos na direção dos pés.'],
    erro: 'Joelho entrando pra dentro ou calcanhar saindo do chão.' },
  'Leg press': { maq: 'Leg press 45°', mw: 'machine-leg-press',
    passos: ['Costas e quadril colados no banco.', 'Pés na largura dos ombros, no meio da plataforma.', 'Desça até o joelho fazer uns 90°.', 'Empurre sem travar o joelho lá em cima.'],
    erro: 'Descer demais e tirar o quadril do banco.' },
  'Leg press com pés altos e afastados (posterior e glúteo)': { maq: 'Leg press 45°', mw: 'machine-leg-press',
    passos: ['Pés na parte de cima da plataforma, mais afastados que os ombros.', 'Quadril colado no banco.', 'Desça até o joelho fazer uns 90°.', 'Empurre com o calcanhar, sem travar o joelho.'],
    erro: 'Tirar o quadril do banco no final da descida.' },
  'Cadeira extensora': { maq: 'Cadeira extensora', mw: 'machine-leg-extension',
    passos: ['Regule o encosto: o joelho fica na linha do eixo da máquina.', 'Rolo em cima do tornozelo.', 'Estique as pernas e segure 1 segundo.', 'Desça devagar.'],
    erro: 'Chutar o peso e deixar cair na descida.' },
  'Stiff': { maq: 'Barra livre (ou halteres)', mw: 'barbell-stiff-leg-deadlifts',
    passos: ['Em pé, barra na frente da coxa, joelhos quase esticados.', 'Empurre o quadril pra trás descendo a barra rente às pernas.', 'Desça até sentir a parte de trás da coxa esticar.', 'Suba apertando o glúteo.'],
    erro: 'Arredondar as costas pra descer mais.' },
  'Panturrilha em pé': { maq: 'Máquina de panturrilha em pé (ou Smith com degrau)', mw: 'machine-standing-calf-raises',
    passos: ['Ombros embaixo do apoio, ponta dos pés no degrau.', 'Desça o calcanhar até alongar bem.', 'Suba o máximo que der na ponta dos pés.', 'Segure 1 segundo lá em cima.'],
    erro: 'Fazer rápido e curto, sem alongar embaixo.' },
  'Panturrilha sentado': { maq: 'Máquina de panturrilha sentado (gêmeos sentado)', mw: 'machine-seated-calf-raises',
    passos: ['Sente com o apoio em cima da coxa, perto do joelho.', 'Ponta dos pés na plataforma.', 'Desça o calcanhar até alongar.', 'Suba o máximo e segure 1 segundo.'],
    erro: 'Quicar embaixo.' },
  'Agachamento búlgaro': { maq: 'Banco reto + halteres', mw: 'dumbbell-bulgarian-split-squat',
    passos: ['Peito do pé de trás apoiado no banco.', 'Pé da frente uns dois passos à frente do banco.', 'Desça reto até a coxa da frente ficar paralela ao chão.', 'Suba empurrando com o pé da frente.'],
    erro: 'Pé da frente perto demais do banco.' },
  'Mesa flexora': { maq: 'Mesa flexora (ou cadeira flexora)', mw: 'seated-leg-curl',
    passos: ['Regule: o joelho fica na linha do eixo da máquina.', 'Rolo logo acima do calcanhar.', 'Dobre as pernas trazendo o calcanhar pro glúteo.', 'Volte devagar sem deixar o peso bater.'],
    erro: 'Levantar o quadril pra ajudar.' },
  'Elevação pélvica': { maq: 'Banco reto + barra com protetor (ou máquina de glúteo)', mw: 'barbell-hip-thrust',
    passos: ['Costas apoiadas no banco, barra em cima do quadril.', 'Pés firmes, na largura do quadril.', 'Suba o quadril até o tronco ficar reto, apertando o glúteo.', 'Desça devagar.'],
    erro: 'Arquear a lombar lá em cima em vez de contrair o glúteo.' },
  'Cadeira abdutora': { maq: 'Cadeira abdutora', mw: null,
    passos: ['Sente com as costas no encosto, almofadas do lado de fora dos joelhos.', 'Abra as pernas pros lados.', 'Segure 1 segundo aberto.', 'Feche devagar.'],
    erro: 'Deixar o peso bater ao fechar.' },
  'Prancha': { maq: 'Colchonete', mw: 'forearm-plank',
    passos: ['Antebraços no chão, cotovelos embaixo dos ombros.', 'Corpo reto da cabeça ao calcanhar.', 'Aperte a barriga e o glúteo.', 'Respire normal até acabar o tempo.'],
    erro: 'Quadril caindo ou subindo demais.' },
  'Prancha lateral': { maq: 'Colchonete', mw: null,
    passos: ['Deite de lado com o antebraço no chão, embaixo do ombro.', 'Suba o quadril até o corpo ficar reto.', 'Segure o tempo todo sem deixar o quadril cair.', 'Troque de lado.'],
    erro: 'Quadril caindo pra trás.' },
  'Abdominal infra (elevação de pernas)': { maq: 'Colchonete (ou banco reto)', mw: 'laying-leg-raises',
    passos: ['Deitado, mãos do lado do corpo ou embaixo do quadril.', 'Pernas esticadas e juntas.', 'Suba as pernas até uns 90°.', 'Desça devagar sem encostar no chão.'],
    erro: 'Tirar a lombar do chão na descida.' },
  'Cardio: esteira inclinada, ritmo de caminhada': { maq: 'Esteira', mw: null,
    passos: ['Inclinação entre 8 e 12, velocidade entre 4,5 e 5,5 km/h.', 'Não segure nos apoios.', 'Passo firme, tronco reto.', 'Tem que dar pra falar, mas meio ofegante.'],
    erro: 'Segurar no apoio, que tira metade do esforço.' },
  'Cardio: esteira inclinada': { maq: 'Esteira', mw: null,
    passos: ['Inclinação entre 8 e 12, velocidade entre 4,5 e 5,5 km/h.', 'Não segure nos apoios.', 'Passo firme, tronco reto.', 'Tem que dar pra falar, mas meio ofegante.'],
    erro: 'Segurar no apoio, que tira metade do esforço.' },
  'Cardio: esteira inclinada ou bike': { maq: 'Esteira ou bicicleta ergométrica', mw: null,
    passos: ['Esteira: inclinação entre 8 e 12, de 4,5 a 5,5 km/h, sem segurar.', 'Bike: banco na altura do quadril, carga moderada.', 'Ritmo em que dá pra falar, meio ofegante.', 'Mantenha até acabar o tempo.'],
    erro: 'Ir leve demais e virar passeio.' },
  'Cardio: bicicleta moderada': { maq: 'Bicicleta ergométrica', mw: null,
    passos: ['Banco na altura do quadril: a perna quase estica embaixo.', 'Carga moderada, uns 70 a 90 giros por minuto.', 'Tronco firme, sem balançar.', 'Ritmo em que dá pra falar, meio ofegante.'],
    erro: 'Banco baixo demais, que força o joelho.' },
  'Cardio HIIT na bike: 30 s forte / 60 s leve': { maq: 'Bicicleta ergométrica', mw: null,
    passos: ['Aqueça 2 min leve.', '30 s pedalando o mais forte que der, com carga alta.', '60 s leve pra recuperar.', 'Repita até fechar os 10 min.'],
    erro: 'Ir forte demais no começo e não aguentar o resto.' },
  'Cardio: caminhada leve': { maq: 'Esteira ou rua', mw: null,
    passos: ['Ritmo confortável.', 'Serve pra soltar as pernas depois do treino.'], erro: '' },
  'Caminhada rápida, bike, pelada ou natação': { maq: 'Livre: rua, bike, quadra ou piscina', mw: null,
    passos: ['Escolha o que der vontade.', 'Mantenha um ritmo em que dá pra falar, meio ofegante, por 30 a 40 min.'], erro: '' },
  'Caminhada leve (opcional)': { maq: 'Rua ou esteira', mw: null, passos: ['Ritmo confortável, só pra mexer o corpo.'], erro: '' },
  'Alongamento / mobilidade': { maq: 'Colchonete', mw: null,
    passos: ['Segure cada alongamento 30 s, sem dor.', 'Foque em quadril, posterior da coxa, peito e ombros.'], erro: '' },
};
