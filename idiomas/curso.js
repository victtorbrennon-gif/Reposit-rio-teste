// Conteúdo do curso "Passaporte".
// Cada linha de palavras e frases tem 3 colunas separadas por " | ": português | espanhol (da Espanha) | inglês.
// Diálogos: "Quem fala: português | espanhol | inglês".
// Respostas alternativas aceitas ficam separadas por "~" (a primeira é a que aparece e é falada).
// Contrações do inglês (I'm, don't...) já são aceitas nas duas formas, não precisa listar.
'use strict';

function L(id, titulo, tema, palavras, frases, dica, dialogo) {
  const linhas = (t) => t.trim().split('\n').map((s) => s.trim()).filter(Boolean);
  return {
    id, titulo, tema, dica,
    palavras: linhas(palavras).map((s) => s.split(' | ')),
    frases: linhas(frases).map((s) => s.split(' | ')),
    dialogo: linhas(dialogo).map((s) => {
      const i = s.indexOf(': ');
      return [s.slice(0, i), ...s.slice(i + 2).split(' | ')];
    }),
  };
}

const NIVEIS = [
  {
    id: 'a1', sigla: 'A1', nome: 'Primeiros passos',
    desc: 'Cumprimentar, se apresentar, pedir comida, perguntar o caminho.',
    licoes: [
      L('a1-01', 'Oi, tudo bem?', 'Cumprimentos', `
        olá | hola | hello~hi
        tchau | adiós | goodbye~bye
        obrigado | gracias | thank you~thanks
        por favor | por favor | please
        sim | sí | yes
        não | no | no
        bom dia | buenos días | good morning
        boa tarde | buenas tardes | good afternoon
      `, `
        Oi, tudo bem? | Hola, ¿qué tal? | Hi, how are you?
        Tudo bem, obrigado. | Bien, gracias. | I'm fine, thank you.
        E você? | ¿Y tú? | And you?
        Muito obrigado! | ¡Muchas gracias! | Thank you very much!
        De nada. | De nada. | You're welcome.
        Até amanhã! | ¡Hasta mañana! | See you tomorrow!
      `, {
        es: 'Em espanhol, perguntas e exclamações abrem com o sinal de cabeça para baixo: ¿...? e ¡...!. No app você não precisa digitar esses sinais nem os acentos. Na Espanha, entre amigos, se cumprimenta com dois beijos (dos besos).',
        en: 'Em inglês, "How are you?" é mais um cumprimento do que uma pergunta de verdade. A resposta comum é curta: "Fine, thanks! And you?"',
      }, `
        Ana: Oi! Bom dia! | ¡Hola! ¡Buenos días! | Hi! Good morning!
        Léo: Bom dia! Tudo bem? | ¡Buenos días! ¿Qué tal? | Good morning! How are you?
        Ana: Tudo bem, obrigada. E você? | Bien, gracias. ¿Y tú? | I'm fine, thanks. And you?
        Léo: Muito bem! | ¡Muy bien! | Great!
        Ana: Tchau, até amanhã! | ¡Adiós, hasta mañana! | Bye, see you tomorrow!
        Léo: Até amanhã! | ¡Hasta mañana! | See you tomorrow!
      `),

      L('a1-02', 'Prazer!', 'Apresentações', `
        nome | nombre | name
        eu | yo | I
        você | tú | you
        ele | él | he
        ela | ella | she
        brasileiro | brasileño | Brazilian
        prazer | mucho gusto | nice to meet you
        marido | marido~esposo | husband
      `, `
        Meu nome é Ana. | Me llamo Ana.~Mi nombre es Ana. | My name is Ana.
        Como você se chama? | ¿Cómo te llamas? | What's your name?
        Eu sou do Brasil. | Soy de Brasil.~Yo soy de Brasil. | I'm from Brazil.
        De onde você é? | ¿De dónde eres? | Where are you from?
        Eu moro em São Paulo. | Vivo en São Paulo.~Yo vivo en São Paulo. | I live in São Paulo.
        Esta é a minha esposa. | Esta es mi mujer.~Esta es mi esposa.~Ella es mi mujer.~Ella es mi esposa. | This is my wife.
      `, {
        es: 'Em espanhol o "eu" (yo) quase sempre some: "Soy de Brasil" já quer dizer "Eu sou do Brasil". A forma do verbo mostra quem é. Na Espanha, para a esposa se diz muito "mi mujer", e para o marido, "mi marido".',
        en: 'Em inglês o sujeito nunca some: diga sempre "I am from Brazil", nunca só "am from Brazil". E o "I" (eu) é sempre maiúsculo.',
      }, `
        Ana: Olá! Como você se chama? | ¡Hola! ¿Cómo te llamas? | Hello! What's your name?
        Carlos: Eu me chamo Carlos. E você? | Me llamo Carlos. ¿Y tú? | My name is Carlos. And you?
        Ana: Meu nome é Ana. Prazer! | Me llamo Ana. ¡Mucho gusto! | My name is Ana. Nice to meet you!
        Carlos: De onde você é? | ¿De dónde eres? | Where are you from?
        Ana: Sou do Brasil. E você? | Soy de Brasil. ¿Y tú? | I'm from Brazil. And you?
        Carlos: Eu sou do Chile. | Yo soy de Chile. | I'm from Chile.
      `),

      L('a1-03', 'Um, dois, três', 'Números', `
        um | uno | one
        dois | dos | two
        três | tres | three
        quatro | cuatro | four
        cinco | cinco | five
        seis | seis | six
        sete | siete | seven
        oito | ocho | eight
        nove | nueve | nine
        dez | diez | ten
      `, `
        Quantos anos você tem? | ¿Cuántos años tienes? | How old are you?
        Eu tenho trinta anos. | Tengo treinta años. | I'm thirty years old.
        Qual é o seu telefone? | ¿Cuál es tu teléfono? | What's your phone number?
        Meu número é nove, oito, sete. | Mi número es nueve, ocho, siete. | My number is nine, eight, seven.
        Quanto custa? | ¿Cuánto cuesta? | How much is it?
        Custa dez euros. | Cuesta diez euros. | It costs ten euros.
      `, {
        es: 'Idade em espanhol usa "tener", igual ao português: "Tengo treinta años". Atenção à escrita: siete e nueve têm "ie" e "ue".',
        en: 'Idade em inglês usa "to be", não "to have": "I am thirty" (literalmente, eu SOU trinta). Nunca diga "I have thirty years".',
      }, `
        Ana: Quantos anos você tem? | ¿Cuántos años tienes? | How old are you?
        Léo: Tenho trinta. E você? | Tengo treinta. ¿Y tú? | I'm thirty. And you?
        Ana: Eu também tenho trinta! | ¡Yo también tengo treinta! | I'm thirty too!
        Léo: Qual é o seu telefone? | ¿Cuál es tu teléfono? | What's your phone number?
        Ana: É nove, oito, sete, seis. | Es nueve, ocho, siete, seis. | It's nine, eight, seven, six.
        Léo: Obrigado! | ¡Gracias! | Thanks!
      `),

      L('a1-04', 'Minha família', 'Família', `
        mãe | madre | mother
        pai | padre | father
        filho | hijo | son
        filha | hija | daughter
        irmão | hermano | brother
        irmã | hermana | sister
        família | familia | family
        esposa | mujer~esposa | wife
      `, `
        Eu tenho dois irmãos. | Tengo dos hermanos. | I have two brothers.
        Você tem filhos? | ¿Tienes hijos? | Do you have children?~Do you have kids?
        Minha mãe se chama Maria. | Mi madre se llama María. | My mother's name is Maria.
        Esta é a minha família. | Esta es mi familia. | This is my family.
        Nós somos casados. | Estamos casados. | We're married.
        Eu amo a minha família. | Amo a mi familia. | I love my family.
      `, {
        es: 'Em espanhol não se usa artigo antes do possessivo: "mi familia", nunca "la mi familia". E casado vai com "estar": "Estamos casados".',
        en: 'Em inglês o possessivo também vem sem artigo: "my family". E para perguntar, use "Do you...?": "Do you have children?".',
      }, `
        Ana: Você tem filhos? | ¿Tienes hijos? | Do you have children?
        Carlos: Sim, tenho uma filha. | Sí, tengo una hija. | Yes, I have a daughter.
        Ana: Como ela se chama? | ¿Cómo se llama? | What's her name?
        Carlos: Ela se chama Sofia. | Se llama Sofía. | Her name is Sofia.
        Ana: Que lindo! Eu tenho dois irmãos. | ¡Qué lindo! Tengo dos hermanos. | How nice! I have two brothers.
      `),

      L('a1-05', 'No restaurante', 'Comida e bebida', `
        água | agua | water
        café | café | coffee
        pão | pan | bread
        carne | carne | meat
        frango | pollo | chicken
        arroz | arroz | rice
        cerveja | cerveza | beer
        a conta | la cuenta | the check~the bill
      `, `
        Uma mesa para dois, por favor. | Una mesa para dos, por favor. | A table for two, please.
        Eu gostaria de um café, por favor. | Me gustaría un café, por favor.~¿Me pone un café, por favor? | I would like a coffee, please.
        O que você recomenda? | ¿Qué me recomienda? | What do you recommend?
        Sem gelo, por favor. | Sin hielo, por favor. | No ice, please.
        A conta, por favor. | La cuenta, por favor. | The check, please.~The bill, please.
        Estava delicioso! | ¡Estaba delicioso! | It was delicious!
      `, {
        es: 'Na Espanha o garçom (el camarero) costuma tratar o casal por "vosotros": "¿Qué vais a tomar?". Para pedir, além de "Me gustaría", se usa muito "¿Me pone un café?". E chope é "una caña".',
        en: '"I would like" (ou "I\'d like") é o jeito educado de pedir. "I want" soa direto demais com garçom.',
      }, `
        Garçom: Boa noite! Mesa para quantos? | ¡Buenas noches! ¿Mesa para cuántos? | Good evening! Table for how many?
        Léo: Para dois, por favor. | Para dos, por favor. | For two, please.
        Garçom: O que vão beber? | ¿Qué vais a tomar? | What would you like to drink?
        Léo: Uma água sem gelo e uma cerveja. | Un agua sin hielo y una cerveza. | A water with no ice and a beer.
        Garçom: E para comer? | ¿Y para comer? | And to eat?
        Léo: Frango com arroz, por favor. | Pollo con arroz, por favor. | Chicken with rice, please.
      `),

      L('a1-06', 'Que dia é hoje?', 'Dias e horas', `
        hoje | hoy | today
        amanhã | mañana | tomorrow
        ontem | ayer | yesterday
        semana | semana | week
        segunda-feira | lunes | Monday
        sábado | sábado | Saturday
        domingo | domingo | Sunday
        hora | hora | hour
      `, `
        Que horas são? | ¿Qué hora es? | What time is it?
        São três horas. | Son las tres. | It's three o'clock.
        Hoje é segunda-feira. | Hoy es lunes. | Today is Monday.
        Eu trabalho de segunda a sexta. | Trabajo de lunes a viernes. | I work from Monday to Friday.
        A que horas abre? | ¿A qué hora abre? | What time does it open?
        Até sábado! | ¡Hasta el sábado! | See you on Saturday!
      `, {
        es: 'Os dias da semana em espanhol são escritos com letra minúscula e usam artigo: "el lunes" (na segunda). Horas: "Es la una", "Son las dos".',
        en: 'Os dias da semana em inglês são sempre com letra maiúscula: Monday, Saturday. "On Monday" quer dizer "na segunda".',
      }, `
        Ana: Que horas são? | ¿Qué hora es? | What time is it?
        Léo: São quatro horas. | Son las cuatro. | It's four o'clock.
        Ana: A loja abre amanhã? | ¿La tienda abre mañana? | Is the store open tomorrow?
        Léo: Não, amanhã é domingo. | No, mañana es domingo. | No, tomorrow is Sunday.
        Ana: Então até segunda! | ¡Entonces hasta el lunes! | Then see you on Monday!
      `),

      L('a1-07', 'Como você está?', 'Ser e estar', `
        feliz | feliz | happy
        cansado | cansado | tired
        com fome | con hambre | hungry
        doente | enfermo | sick
        ocupado | ocupado | busy
        alto | alto | tall
        bonita | guapa | beautiful
        simpático | simpático | nice
      `, `
        Eu estou cansado. | Estoy cansado. | I'm tired.
        Ela é muito simpática. | Ella es muy simpática. | She's very nice.
        Nós estamos com fome. | Tenemos hambre. | We're hungry.
        Você está ocupado? | ¿Estás ocupado? | Are you busy?
        Ele é alto. | Él es alto. | He's tall.
        Estou feliz hoje. | Estoy feliz hoy. | I'm happy today.
      `, {
        es: 'O espanhol tem ser e estar como o português, com quase as mesmas regras. Mas fome vai com "tener": "Tengo hambre" (tenho fome).',
        en: 'O inglês tem um verbo só para ser e estar: "to be". I am, you are, he/she is, we are, they are.',
      }, `
        Ana: Oi! Você está bem? | ¡Hola! ¿Estás bien? | Hi! Are you okay?
        Léo: Estou cansado e com fome. | Estoy cansado y tengo hambre. | I'm tired and hungry.
        Ana: Quer comer alguma coisa? | ¿Quieres comer algo? | Do you want to eat something?
        Léo: Sim! Boa ideia. | ¡Sí! Buena idea. | Yes! Good idea.
        Ana: Eu conheço um restaurante bom. | Conozco un restaurante bueno. | I know a good restaurant.
      `),

      L('a1-08', 'Meu dia a dia', 'Rotina no presente', `
        acordar | despertarse | wake up
        trabalhar | trabajar | work
        comer | comer | eat
        dormir | dormir | sleep
        estudar | estudiar | study
        cozinhar | cocinar | cook
        tomar banho | ducharse | take a shower
        sempre | siempre | always
      `, `
        Eu acordo às seis. | Me despierto a las seis. | I wake up at six.
        Eu trabalho muito. | Trabajo mucho. | I work a lot.
        Nós jantamos às nove. | Cenamos a las nueve. | We have dinner at nine.
        Nós estudamos juntos à noite. | Estudiamos juntos por la noche. | We study together at night.
        Eu sempre tomo café de manhã. | Siempre tomo café por la mañana. | I always drink coffee in the morning.
        Ele cozinha muito bem. | Él cocina muy bien. | He cooks very well.
      `, {
        es: 'Os verbos mudam com a pessoa, como no português: yo trabajo, tú trabajas, él trabaja, nosotros trabajamos. Na Espanha existe mais um: vosotros trabajáis (vocês, entre amigos). E lá se janta tarde, às nove ou dez da noite.',
        en: 'No presente em inglês, só he, she e it ganham -s: I work, you work, he works. Bem mais simples que o português!',
      }, `
        Ana: A que horas você acorda? | ¿A qué hora te despiertas? | What time do you wake up?
        Léo: Acordo às seis e tomo banho. | Me despierto a las seis y me ducho. | I wake up at six and take a shower.
        Ana: Que cedo! Você trabalha hoje? | ¡Qué temprano! ¿Trabajas hoy? | So early! Do you work today?
        Léo: Sim, trabalho até as cinco. | Sí, trabajo hasta las cinco. | Yes, I work until five.
        Ana: E depois? | ¿Y después? | And after that?
        Léo: Depois eu cozinho e estudo. | Después cocino y estudio. | Then I cook and study.
      `),

      L('a1-09', 'Onde? Quando? Por quê?', 'Perguntas', `
        onde | dónde | where
        quando | cuándo | when
        quem | quién | who
        o que | qué | what
        por que | por qué | why
        como | cómo | how
        quanto | cuánto | how much
        qual | cuál | which
      `, `
        Onde fica o banheiro? | ¿Dónde está el baño?~¿Dónde están los servicios? | Where is the bathroom?
        Quando você chega? | ¿Cuándo llegas? | When do you arrive?
        Quem é ele? | ¿Quién es él? | Who is he?
        O que é isso? | ¿Qué es esto? | What is this?
        Por que você está triste? | ¿Por qué estás triste? | Why are you sad?
        Como se diz isso? | ¿Cómo se dice esto? | How do you say this?
      `, {
        es: 'Palavras de pergunta em espanhol levam acento: qué, dónde, cuándo. "Por qué" (separado) é a pergunta; "porque" (junto) é a resposta.',
        en: 'Perguntas em inglês costumam pedir um ajudante, "do" ou "does": Where do you live? What does he do?',
      }, `
        Ana: Com licença, onde fica o banheiro? | Disculpe, ¿dónde está el baño? | Excuse me, where is the bathroom?
        Moço: Ali, à direita. | Allí, a la derecha. | Over there, on the right.
        Ana: Obrigada. E quanto custa este café? | Gracias. ¿Y cuánto cuesta este café? | Thanks. And how much is this coffee?
        Moço: Cinco euros. | Cinco euros. | Five euros.
        Ana: Perfeito, obrigada! | ¡Perfecto, gracias! | Perfect, thank you!
      `),

      L('a1-10', 'Boa viagem!', 'Aeroporto e hotel', `
        passaporte | pasaporte | passport
        mala | maleta | suitcase
        voo | vuelo | flight
        aeroporto | aeropuerto | airport
        quarto | habitación | room
        chave | llave | key
        reserva | reserva | reservation
        passagem | billete | ticket
      `, `
        Aqui está o meu passaporte. | Aquí está mi pasaporte. | Here is my passport.
        Eu tenho uma reserva. | Tengo una reserva. | I have a reservation.
        Quanto tempo vai ficar? | ¿Cuánto tiempo se va a quedar? | How long are you staying?
        Vou ficar uma semana. | Me voy a quedar una semana. | I'm staying for a week.
        Onde é o portão sete? | ¿Dónde está la puerta siete? | Where is gate seven?
        O meu voo está atrasado. | Mi vuelo está retrasado. | My flight is delayed.
      `, {
        es: 'No hotel, quarto é "habitación". E a passagem de avião ou de trem, na Espanha, é "billete".',
        en: 'Na imigração, respostas curtas funcionam: "For a week", "On vacation" (de férias). Não precisa de frase longa.',
      }, `
        Recepção: Boa tarde! Posso ajudar? | ¡Buenas tardes! ¿En qué le puedo ayudar? | Good afternoon! How can I help you?
        Léo: Tenho uma reserva para dois. | Tengo una reserva para dos. | I have a reservation for two.
        Recepção: Seu passaporte, por favor. | Su pasaporte, por favor. | Your passport, please.
        Léo: Aqui está. | Aquí está. | Here it is.
        Recepção: Quarto doze. Aqui está a chave. | Habitación doce. Aquí tiene la llave. | Room twelve. Here is your key.
        Léo: Muito obrigado! | ¡Muchas gracias! | Thank you very much!
      `),

      L('a1-11', 'Quanto custa?', 'Compras', `
        loja | tienda | store~shop
        preço | precio | price
        barato | barato | cheap
        caro | caro | expensive
        dinheiro | dinero | money
        cartão | tarjeta | card
        camisa | camisa | shirt
        sapato | zapato | shoe
      `, `
        Quanto custa esta camisa? | ¿Cuánto cuesta esta camisa? | How much is this shirt?
        É muito caro. | Es muy caro. | It's very expensive.
        Tem um tamanho maior? | ¿Tiene una talla más grande? | Do you have a bigger size?
        Posso pagar com cartão? | ¿Puedo pagar con tarjeta? | Can I pay by card?
        Só estou olhando, obrigado. | Solo estoy mirando, gracias. | I'm just looking, thanks.
        Vou levar. | Me lo llevo. | I'll take it.
      `, {
        es: '"Tienda" é loja e "talla" é o tamanho da roupa. Para pedir desconto: "¿Me hace un descuento?".',
        en: '"Can I...?" serve para pedir quase tudo: Can I pay by card? Can I try it on? (posso experimentar?)',
      }, `
        Ana: Oi! Quanto custam estes sapatos? | ¡Hola! ¿Cuánto cuestan estos zapatos? | Hi! How much are these shoes?
        Vendedor: Cinquenta euros. | Cincuenta euros. | Fifty euros.
        Ana: É um pouco caro. Tem algo mais barato? | Es un poco caro. ¿Tiene algo más barato? | That's a bit expensive. Do you have anything cheaper?
        Vendedor: Estes custam trinta. | Estos cuestan treinta. | These are thirty.
        Ana: Perfeito, vou levar. Posso pagar com cartão? | Perfecto, me los llevo. ¿Puedo pagar con tarjeta? | Perfect, I'll take them. Can I pay by card?
        Vendedor: Claro! | ¡Claro! | Of course!
      `),

      L('a1-12', 'Estou perdido', 'Cidade e direções', `
        rua | calle | street
        esquerda | izquierda | left
        direita | derecha | right
        reto | recto | straight
        perto | cerca | near~close
        longe | lejos | far
        banco | banco | bank
        farmácia | farmacia | pharmacy
      `, `
        Onde fica a farmácia? | ¿Dónde está la farmacia? | Where is the pharmacy?
        Fica perto daqui? | ¿Está cerca de aquí? | Is it near here?~Is it close to here?
        Vire à esquerda. | Gire a la izquierda. | Turn left.
        Siga reto. | Siga todo recto. | Go straight ahead.~Go straight.
        É a segunda rua à direita. | Es la segunda calle a la derecha. | It's the second street on the right.
        Estou perdido. | Estoy perdido. | I'm lost.
      `, {
        es: 'Na Espanha, seguir em frente é "todo recto". Não confunda com "derecha", que é direita. E "cerca" quer dizer perto!',
        en: 'Para direções, use "turn": turn left, turn right. "Go straight" é seguir em frente.',
      }, `
        Ana: Com licença, estou perdida. | Disculpe, estoy perdida. | Excuse me, I'm lost.
        Moço: Para onde você vai? | ¿Adónde va? | Where are you going?
        Ana: Para o banco. É longe? | Al banco. ¿Está lejos? | To the bank. Is it far?
        Moço: Não, é perto. Siga reto e vire à direita. | No, está cerca. Siga todo recto y gire a la derecha. | No, it's near. Go straight and turn right.
        Ana: Muito obrigada! | ¡Muchas gracias! | Thank you so much!
      `),
    ],
  },
  {
    id: 'a2', sigla: 'A2', nome: 'Me viro bem',
    desc: 'Contar o que fez, fazer planos, ir ao médico, falar de trabalho e gostos.',
    licoes: [
      L('a2-01', 'O que você fez?', 'Passado', `
        semana passada | la semana pasada | last week
        ano passado | el año pasado | last year
        eu fui | fui | I went
        eu comi | comí | I ate
        eu vi | vi | I saw
        eu comprei | compré | I bought
        eu trabalhei | trabajé | I worked
        eu dormi | dormí | I slept
      `, `
        Ontem eu fui ao cinema. | Ayer fui al cine. | Yesterday I went to the movies.
        O que você fez no fim de semana? | ¿Qué hiciste el fin de semana? | What did you do on the weekend?
        Eu comprei um presente para ela. | Compré un regalo para ella. | I bought a gift for her.
        Nós viajamos no ano passado. | Viajamos el año pasado. | We traveled last year.
        Eu não dormi bem. | No dormí bien. | I didn't sleep well.
        Você viu o filme? | ¿Has visto la película?~¿Viste la película? | Did you see the movie?
      `, {
        es: 'O passado parece muito com o português: ayer hablé, ayer comí. Mas na Espanha, para coisas de hoje ou bem recentes, se usa "he" + particípio: "Hoy he comido paella", "¿Has visto la película?". Atenção ao acento: "hablo" é eu falo, "habló" é ele falou.',
        en: 'Passado em inglês: muitos verbos só ganham -ed (worked, traveled). Os irregulares são decorados: go → went, see → saw, eat → ate. Perguntas e negativas usam "did": Did you see? I didn\'t see.',
      }, `
        Ana: O que você fez no fim de semana? | ¿Qué hiciste el fin de semana? | What did you do on the weekend?
        Léo: Fui à praia com a minha esposa. | Fui a la playa con mi mujer. | I went to the beach with my wife.
        Ana: Que legal! Vocês comeram peixe? | ¡Qué bien! ¿Comisteis pescado? | Cool! Did you eat fish?
        Léo: Sim, comemos muito! | ¡Sí, comimos mucho! | Yes, we ate a lot!
        Ana: Eu fiquei em casa e dormi. | Yo me quedé en casa y dormí. | I stayed home and slept.
      `),

      L('a2-02', 'Vamos viajar!', 'Planos e futuro', `
        próximo | próximo | next
        férias | vacaciones | vacation
        viajar | viajar | travel
        visitar | visitar | visit
        praia | playa | beach
        montanha | montaña | mountain
        logo | pronto | soon
        avião | avión | plane
      `, `
        Vou viajar nas férias. | Voy a viajar en vacaciones. | I'm going to travel on vacation.
        O que você vai fazer amanhã? | ¿Qué vas a hacer mañana? | What are you going to do tomorrow?
        Nós vamos visitar a minha mãe. | Vamos a visitar a mi madre. | We're going to visit my mother.
        Ano que vem vamos viajar juntos. | El próximo año vamos a viajar juntos. | Next year we're going to travel together.
        Vai chover amanhã. | Va a llover mañana. | It's going to rain tomorrow.
        Até logo! | ¡Hasta pronto! | See you soon!
      `, {
        es: 'O futuro mais usado é igual ao português, com um "a" no meio: ir + a + verbo. "Voy a viajar" = vou viajar. E para "vocês", na Espanha: "¿Qué vais a hacer?".',
        en: 'Para planos, use "going to": I\'m going to travel. Para decisões na hora, use "will": I\'ll call you (eu te ligo).',
      }, `
        Ana: O que vocês vão fazer nas férias? | ¿Qué vais a hacer en vacaciones? | What are you going to do on vacation?
        Léo: Vamos viajar para a praia. | Vamos a viajar a la playa. | We're going to travel to the beach.
        Ana: Que ótimo! Quando? | ¡Qué bien! ¿Cuándo? | That's great! When?
        Léo: No próximo mês. | El próximo mes. | Next month.
        Ana: Vão de carro ou de avião? | ¿Vais en coche o en avión? | Are you going by car or by plane?
        Léo: De avião. Vou comprar as passagens hoje. | En avión. Voy a comprar los billetes hoy. | By plane. I'm going to buy the tickets today.
      `),

      L('a2-03', 'No médico', 'Saúde', `
        cabeça | cabeza | head
        dor | dolor | pain
        febre | fiebre | fever
        remédio | medicamento | medicine
        médico | médico | doctor
        estômago | estómago | stomach
        garganta | garganta | throat
        tosse | tos | cough
      `, `
        Estou com dor de cabeça. | Me duele la cabeza. | I have a headache.
        Preciso de um médico. | Necesito un médico. | I need a doctor.
        Estou com febre. | Tengo fiebre. | I have a fever.
        Onde tem uma farmácia? | ¿Dónde hay una farmacia? | Where can I find a pharmacy?
        Tome este remédio duas vezes por dia. | Tome este medicamento dos veces al día. | Take this medicine twice a day.
        Eu me sinto melhor. | Me siento mejor. | I feel better.
      `, {
        es: '"Me duele" é o jeito de dizer o que dói: me duele la cabeza, me duele el estómago. Se for mais de uma coisa: me duelen los pies.',
        en: 'Algumas dores em inglês viram "-ache": headache, stomachache, toothache. Para o resto: "My back hurts" (minhas costas doem).',
      }, `
        Médico: O que você está sentindo? | ¿Qué le pasa? | What seems to be the problem?
        Léo: Estou com dor de garganta e febre. | Me duele la garganta y tengo fiebre. | I have a sore throat and a fever.
        Médico: Desde quando? | ¿Desde cuándo? | Since when?
        Léo: Desde ontem. | Desde ayer. | Since yesterday.
        Médico: Tome este remédio e descanse. | Tome este medicamento y descanse. | Take this medicine and get some rest.
        Léo: Obrigado, doutor. | Gracias, doctor. | Thank you, doctor.
      `),

      L('a2-04', 'O que você faz?', 'Trabalho', `
        trabalho | trabajo | job
        empresa | empresa | company
        chefe | jefe | boss
        reunião | reunión | meeting
        salário | salario | salary
        colega | colega | coworker
        escritório | oficina | office
        entrevista | entrevista | interview
      `, `
        O que você faz? | ¿A qué te dedicas? | What do you do?
        Eu trabalho em uma empresa grande. | Trabajo en una empresa grande. | I work at a big company.
        Tenho uma reunião às dez. | Tengo una reunión a las diez. | I have a meeting at ten.
        Meu chefe é muito exigente. | Mi jefe es muy exigente. | My boss is very demanding.
        Eu trabalho de casa. | Trabajo desde casa. | I work from home.
        Estou procurando emprego. | Estoy buscando trabajo. | I'm looking for a job.
      `, {
        es: 'Falso amigo: "oficina" em espanhol é escritório! A oficina mecânica é "taller".',
        en: '"What do you do?" pergunta a profissão. Responda com "I am a..." e a profissão: I am a driver, I am a nurse. Sempre com "a" ou "an".',
      }, `
        Ana: O que você faz? | ¿A qué te dedicas? | What do you do?
        Léo: Sou motorista. E você? | Soy conductor. ¿Y tú? | I'm a driver. And you?
        Ana: Trabalho num escritório no centro. | Trabajo en una oficina en el centro. | I work in an office downtown.
        Léo: Você gosta do seu trabalho? | ¿Te gusta tu trabajo? | Do you like your job?
        Ana: Gosto, mas tenho muitas reuniões. | Sí, pero tengo muchas reuniones. | I do, but I have a lot of meetings.
      `),

      L('a2-05', 'Eu adoro!', 'Gostos', `
        gostar | gustar | like
        música | música | music
        filme | película | movie
        futebol | fútbol | soccer~football
        ler | leer | read
        dançar | bailar | dance
        odiar | odiar | hate
        preferir | preferir | prefer
      `, `
        Eu gosto de música. | Me gusta la música. | I like music.
        Você gosta de futebol? | ¿Te gusta el fútbol? | Do you like soccer?~Do you like football?
        Eu não gosto de acordar cedo. | No me gusta despertarme temprano. | I don't like waking up early.
        Nós adoramos dançar. | Nos encanta bailar. | We love dancing.~We love to dance.
        Qual é o seu filme favorito? | ¿Cuál es tu película favorita? | What's your favorite movie?
        Eu prefiro ficar em casa. | Prefiero quedarme en casa. | I prefer to stay home.~I prefer to stay at home.
      `, {
        es: '"Gustar" funciona ao contrário: "me gusta" quer dizer "(isso) me agrada". Por isso: me gusta el café, mas me gustan los libros (plural).',
        en: 'Depois de "like", "love" e "hate", o verbo costuma vir com -ing: I like reading, I love dancing.',
      }, `
        Ana: O que você gosta de fazer no fim de semana? | ¿Qué te gusta hacer el fin de semana? | What do you like to do on the weekend?
        Léo: Gosto de ver filmes e dançar. | Me gusta ver películas y bailar. | I like watching movies and dancing.
        Ana: Eu também! Você gosta de música latina? | ¡Yo también! ¿Te gusta la música latina? | Me too! Do you like Latin music?
        Léo: Adoro! | ¡Me encanta! | I love it!
        Ana: Vamos dançar no sábado? | ¿Vamos a bailar el sábado? | Do you want to go dancing on Saturday?
        Léo: Claro! | ¡Claro que sí! | Sure!
      `),

      L('a2-06', 'Bem-vindos!', 'A casa', `
        casa | casa | house
        cozinha | cocina | kitchen
        quarto | dormitorio | bedroom
        banheiro | baño | bathroom
        sala | sala | living room
        mesa | mesa | table
        cama | cama | bed
        janela | ventana | window
      `, `
        Minha casa tem dois quartos. | Mi casa tiene dos dormitorios. | My house has two bedrooms.
        A cozinha é pequena. | La cocina es pequeña. | The kitchen is small.
        Pode fechar a janela? | ¿Puedes cerrar la ventana? | Can you close the window?
        O controle está na mesa. | El mando está en la mesa. | The remote is on the table.
        Eu moro num apartamento. | Vivo en un piso.~Vivo en un apartamento. | I live in an apartment.
        Bem-vindos à nossa casa! | ¡Bienvenidos a nuestra casa! | Welcome to our home!
      `, {
        es: 'Na Espanha, apartamento é "piso" e o controle remoto é "el mando". "Cocina" é a cozinha e também o verbo: "él cocina" = ele cozinha.',
        en: 'Preposições de lugar: "in" (dentro: in the kitchen), "on" (em cima: on the table), "at" (num ponto: at home).',
      }, `
        Ana: Bem-vindos! Entrem, por favor. | ¡Bienvenidos! Pasad, por favor. | Welcome! Come in, please.
        Léo: Que casa bonita! | ¡Qué casa tan bonita! | What a beautiful house!
        Ana: Obrigada! Aqui é a sala e ali é a cozinha. | ¡Gracias! Aquí está la sala y allí la cocina. | Thanks! This is the living room and that's the kitchen.
        Léo: Onde fica o banheiro? | ¿Dónde está el baño? | Where is the bathroom?
        Ana: No final do corredor, à esquerda. | Al final del pasillo, a la izquierda. | At the end of the hall, on the left.
      `),

      L('a2-07', 'Faz frio?', 'Tempo e clima', `
        sol | sol | sun
        chuva | lluvia | rain
        frio | frío | cold
        calor | calor | heat
        vento | viento | wind
        neve | nieve | snow
        nuvem | nube | cloud
        verão | verano | summer
      `, `
        Como está o tempo? | ¿Qué tiempo hace? | What's the weather like?
        Hoje está fazendo calor. | Hoy hace calor. | It's hot today.
        Está chovendo muito. | Está lloviendo mucho. | It's raining a lot.
        Leve um casaco, está frio. | Lleva un abrigo, hace frío. | Take a jacket, it's cold.
        Eu adoro o verão. | Me encanta el verano. | I love summer.
        Amanhã vai fazer sol. | Mañana va a hacer sol. | Tomorrow it's going to be sunny.
      `, {
        es: 'Clima em espanhol usa "hacer", igual ao nosso "faz frio": hace frío, hace calor, hace sol.',
        en: 'Clima em inglês começa com "it": it\'s cold, it\'s sunny, it\'s raining. Nunca comece só com "is".',
      }, `
        Ana: Como está o tempo aí? | ¿Qué tiempo hace allí? | What's the weather like there?
        Léo: Está frio e chovendo. | Hace frío y está lloviendo. | It's cold and it's raining.
        Ana: Aqui está fazendo muito calor! | ¡Aquí hace mucho calor! | It's very hot here!
        Léo: Que inveja! Eu quero sol. | ¡Qué envidia! Quiero sol. | Lucky you! I want some sun.
        Ana: Venha nos visitar! | ¡Ven a visitarnos! | Come visit us!
      `),

      L('a2-08', 'Alô?', 'Ao telefone', `
        ligar | llamar | call
        mensagem | mensaje | message
        celular | móvil | cell phone~phone
        repetir | repetir | repeat
        devagar | despacio | slowly
        entender | entender | understand
        esperar | esperar | wait
        ajudar | ayudar | help
      `, `
        Pode repetir, por favor? | ¿Puede repetir, por favor? | Can you repeat that, please?
        Fale mais devagar, por favor. | Hable más despacio, por favor. | Please speak more slowly.
        Eu não entendi. | No entendí. | I didn't understand.
        Posso deixar uma mensagem? | ¿Puedo dejar un mensaje? | Can I leave a message?
        Te ligo mais tarde. | Te llamo más tarde. | I'll call you later.
        Um momento, por favor. | Un momento, por favor. | One moment, please.
      `, {
        es: 'Na Espanha se atende o telefone com "¿Diga?" ou "¿Sí?". E o celular lá se chama "móvil".',
        en: 'As duas frases mais úteis para quem está aprendendo: "Can you repeat that?" e "Can you speak more slowly?". Use sem vergonha!',
      }, `
        Ana: Alô? Quem fala? | ¿Diga? ¿Quién es? | Hello? Who is this?
        Bia: Oi, é a Bia. O Carlos está? | Hola, soy Bia. ¿Está Carlos? | Hi, it's Bia. Is Carlos there?
        Ana: Um momento, por favor. Ele não está. | Un momento, por favor. No está. | One moment, please. He's not here.
        Bia: Posso deixar uma mensagem? | ¿Puedo dejar un mensaje? | Can I leave a message?
        Ana: Claro. Pode falar mais devagar? | Claro. ¿Puede hablar más despacio? | Sure. Can you speak more slowly?
        Bia: Diga que eu ligo amanhã. | Dígale que le llamo mañana.~Dígale que lo llamo mañana. | Tell him I'll call tomorrow.
      `),
    ],
  },
  {
    id: 'b1', sigla: 'B1', nome: 'Conversa de verdade', emBreve: true,
    desc: 'Contar histórias, dar opinião, falar de experiências e lidar com imprevistos.',
    titulos: ['Era uma vez...', 'Na minha opinião', 'Já fez isso?', 'Conselhos', 'Comparando', 'Imprevistos na viagem', 'Entrevista de emprego', 'Notícias do dia'],
  },
  {
    id: 'b2', sigla: 'B2', nome: 'Sem legenda',
    emBreve: true,
    desc: 'Séries e músicas sem legenda, expressões do dia a dia, debates e e-mails.',
    titulos: ['Expressões que todo mundo usa', 'Se eu fosse você...', 'Debatendo', 'Formal e informal', 'Séries e filmes', 'Negociando', 'Escrevendo e-mails', 'Gírias'],
  },
  {
    id: 'c1', sigla: 'C1', nome: 'Fluência', emBreve: true,
    desc: 'Humor, sotaques, conversa livre sobre qualquer assunto.',
    titulos: ['Humor e ironia', 'Sotaques diferentes', 'Contando o que disseram', 'Apresentando ideias', 'Conversa livre'],
  },
];
