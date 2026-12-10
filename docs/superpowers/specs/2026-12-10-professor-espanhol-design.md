# Professor de Espanhol: projeto

Data: 10/12/2026. Situação: aprovado pelo Victor, com a tarefa de casa acrescentada a pedido dele.

## Por que existe

O Victor e a esposa precisam aprender espanhol (da Espanha) e querem chegar pelo menos ao B2. O app Passaporte (`idiomas/`) ficou bom como treino, mas eles disseram com todas as letras que não querem "um Duolingo da vida": querem **alguém ensinando de verdade**, com um método que tenha base científica.

O plano é dar a eles um **professor**: o Claude dando uma aula de 20 minutos por dia, para os dois juntos, no computador de casa. Ele fala com voz, ouve as respostas pelo microfone, entende qualquer resposta, corrige, explica e lembra o que cada um errou.

## Metas

- Aula diária de 20 minutos, os dois juntos, com o professor conduzindo do começo ao fim.
- Um programa do A1 ao B2, com o espanhol da Espanha (vocabulário, "vosotros", voz es-ES).
- Seguir o que a pesquisa mostra que funciona (detalhes em "Método").
- Cada aluno tem o próprio registro: nível, erros, o que precisa revisar e quando.
- O Claude (eu, numa conversa) consegue ler o progresso salvo para ajustar o programa.
- Estimativa combinada com eles: B2 em 1 a 1,5 ano, se juntarem a aula com cerca de 30 minutos por dia de série em espanhol. Com só a aula, de 2 a 3 anos.

## O que não é (agora)

- Não é para o celular. A aula é no computador (Chrome ou app do Claude para desktop).
- O app do Professor não toca YouTube (o artifact bloqueia). As músicas continuam no Passaporte (GitHub Pages), e o professor as passa como tarefa de casa.
- Inglês fica para depois. O programa é só de espanhol por enquanto.
- Não substitui o Passaporte. Os dois convivem; aposentar ou juntar fica para outra conversa.

## O que seria um fracasso, mesmo funcionando

- Virar um joguinho de exercícios com um chat colado do lado.
- Um professor que só bate papo sem programa: as aulas não avançam, não revisam o que eles erraram e não levam ao B2.
- Ensinar espanhol latino-americano sem avisar, ou corrigir errado.
- Aula com mais de 20 minutos sem eles pedirem, ou que precisa de configuração toda vez.
- O professor falar demais: monólogo em português, com os alunos só ouvindo.
- Tratar os dois como um só: só um responde, ou os erros de um viram os do outro.

## Restrições do ambiente (artifact do Claude)

Tudo confirmado na documentação do runtime (contrato 0.2.109):

- **Pedir ao Claude (`sample`)**: não tem memória. Cada pedido precisa levar as instruções, o contexto da aula e o formato da resposta. Na primeira vez pede consentimento. Pode recusar por `rate_limited` (o app espera e avisa, nunca repete em loop) e por `not_granted` (o app explica e para). Aceita `tools` (funções da página que o Claude chama), `sample.json` para respostas estruturadas e `modelTier` quick, default ou complex.
- **Voz (`tts`)**: até 2.000 caracteres por fala, com idioma por fala (`language: "es"` ou `"pt-BR"`), vozes `buttery`, `airy`, `glassy` e `rounded`, e ritmo de 0,7 a 1,5. A documentação avisa que, fora do inglês, as vozes podem soar parecidas. **Não está testado o quão bem ela fala espanhol da Espanha: é o primeiro risco a verificar.** Plano B: a voz do navegador (`speechSynthesis`, es-ES).
- **Microfone (`dictation`)**: só funciona no Chrome e no app do Claude para desktop, e só para quem é da organização dona do artifact. Devolve texto, não áudio: o professor não avalia o sotaque no detalhe, só o que foi entendido. Sem microfone, os alunos digitam.
- **Dados (`db`)**: guarda dados online. Os dois usam a mesma conta no mesmo computador, então os dois alunos ficam dentro dos dados dessa conta, não um por usuário.
- **Página**: a política de segurança bloqueia iframes de outros sites, `fetch` para outros endereços, `alert` e `confirm`. O `localStorage` não é confiável. Fontes só do Google Fonts ou de CDNs permitidas.
- **App de desktop (`desktop`)**: a página pode ser instalada como app pelo app do Claude para desktop.

## Formas de construir

1. **App "Professor" no Claude, com programa estruturado (escolhida pelo Victor).** Um artifact com sample, tts, dictation e db. O professor segue um programa A1 a B2 escrito antes, com a revisão espaçada guardada nos dados de cada aluno. O Claude gera a aula na hora a partir do programa e dos erros registrados. Ganha em interação de verdade e garantia de revisão. Perde por usar o limite da conta e por funcionar só no computador.
2. **Projeto no Claude com o modo de voz.** Instruções e programa num projeto, com a conversa no app do Claude. Fica pronto rápido e a voz é natural. Perde porque a revisão e o avanço dependem do Claude lembrar das aulas, não há progresso visível nem dados que eu possa ler.
3. **Professor gravado no Passaporte, sem IA.** Descartada: não entende respostas livres nem conversa, que é o centro do pedido.

## Método (o que cada parte da aula aplica)

| Princípio | Base | Como aparece |
|---|---|---|
| Puxar da memória (efeito de testagem) | Roediger e Karpicke, 2006 | A revisão pergunta sem mostrar a resposta antes. |
| Revisão espaçada | Cepeda et al., 2006 (meta-análise) | Cada item volta em intervalos crescentes; um erro faz o item recomeçar. |
| Input compreensível, um pouco acima do nível | Krashen; pesquisa sobre leitura e escuta extensiva | A história da escuta é feita no nível do aluno, com no máximo umas 5% de palavras novas. |
| Produção com correção | Hipótese do output (Swain); meta-análises sobre feedback corretivo (ex.: Lyster e Saito, 2010) | Cada aluno fala ou escreve em todo bloco; o professor corrige na hora. Primeiro reformula a frase do aluno do jeito certo; se o erro se repetir, explica. |
| Usar a língua materna como ponte | Transferência entre línguas próximas; português e espanhol têm vocabulário cerca de 89% parecido | Regras de conversão (-ção → -ción, -dade → -dad), lista viva de falsos amigos e alerta de "portunhol". |
| Construir frases, não decorar listas | Ensino guiado por produção | No bloco de coisa nova, os alunos montam frases cada vez maiores com o que acabaram de aprender. |
| Menos português com o tempo | Mais exposição à língua-alvo | No A1 o professor explica em português e pratica em espanhol; no A2, metade e metade; do B1 em diante, quase tudo em espanhol. |

## A aula de 20 minutos

| Tempo | Bloco | O que acontece |
|---|---|---|
| 0–4 | Revisão | Começa pela tarefa de casa de ontem (em espanhol); depois os itens vencidos de cada aluno (palavras, estruturas, erros anteriores), um de cada vez, sem consulta. |
| 4–10 | Coisa nova | Uma ideia do programa por aula, explicada com a ponte do português; os alunos montam frases na hora. |
| 10–14 | Escuta | História curta em espanhol, na voz do professor, no nível dos alunos; perguntas sobre ela. |
| 14–19 | Conversa | Uma cena da unidade (bar em Madri, imigração, médico...), cada aluno com o seu papel, corrigida na hora. |
| 19–20 | Fechamento | Resumo do que aprenderam; o que cada um errou entra na revisão; tarefa de casa para amanhã. |

Regras da aula:

- O professor fala com **um aluno de cada vez, pelo nome**, alternando. A tela mostra de quem é a vez.
- Os alunos respondem falando (microfone) ou digitando. Botões sempre à mão: "Repete", "Mais devagar", "Não entendi" (explica de outro jeito), "Em português" (traduz a última fala) e "Passo" (passa a vez sem punição).
- Tudo que o professor fala também aparece escrito.
- Um relógio mostra o tempo de cada bloco. O professor fecha no horário; vocês podem pedir "mais 5 minutos".
- Se a aula for interrompida (fechar a página, cair a internet), ela continua de onde parou no mesmo dia.

## Tarefa de casa (pedido do Victor)

No fechamento de cada aula o professor passa **uma tarefa curta** para o dia seguinte, do tamanho do tempo que eles têm. No dia seguinte, a revisão começa por ela.

Tipos de tarefa, escolhidos conforme a unidade e o nível:

- **Série em espanhol**: um episódio (ou um trecho de 10 a 20 minutos) de uma série da Espanha, com áudio e legenda em espanhol, e uma ou duas coisas para reparar ("contem quantas vezes aparece 'vale'"). O professor sugere pelo nome, de acordo com o nível. Exemplos: *Paquita Salas* e *Valeria* para os níveis iniciais; *La casa de papel*, *Élite* e *Las chicas del cable* a partir do A2/B1. Avisa que depende de estarem no streaming que eles têm.
- **Música com digitação** no Passaporte (o app do celular): o professor sugere uma música de artista da Espanha (ex.: Pablo Alborán, Alejandro Sanz, Amaral, La Oreja de Van Gogh), do nível certo, pelo nome; eles procuram o vídeo e a letra e fazem lá. O professor só sugere o nome: o app não guarda nem mostra letras.
- **Ditado da história** dentro do próprio app do Professor: a mesma mecânica da música (a frase toca e a próxima só vem quando a atual foi digitada), com a voz do professor lendo a história da aula. Funciona dentro do Claude, onde o YouTube não toca.
- **Pequena produção**: mandar por escrito ou gravar (pelo microfone) 3 a 5 frases sobre o próprio dia, usando o que aprenderam; o professor corrige no começo da aula seguinte.

Regras:

- A tarefa fica escrita na tela inicial do app até a próxima aula, com um "feito" para cada aluno.
- Na revisão do dia seguinte, o professor pergunta sobre a tarefa em espanhol ("¿Qué pasó en el episodio?"), o que vira escuta e fala de verdade, e corrige a produção escrita.
- Tarefa não feita não é punida: o professor só não conta com ela e segue.
- O app não confere sozinho o que foi feito fora dele (série, Passaporte). Ele acredita no "feito" e confirma conversando.

## Programa (A1 a B2)

- Organizado em **unidades**, cada uma com um objetivo de comunicação no estilo "consigo..." do Quadro Europeu (QECR), um tema de vocabulário, um ponto de gramática, falsos amigos e uma cena de conversa.
- As unidades do A1 e do A2 seguem os temas que já estão em `idiomas/curso.js` (cumprimentos, apresentações, restaurante...), para os dois apps conversarem.
- Cada unidade dura algumas aulas, até os alunos mostrarem que dão conta do objetivo. Avançar depende do desempenho na revisão e na conversa, não de um número fixo de aulas.
- **A cada fim de nível, uma aula de checagem**: uma conversa um pouco mais longa contra os objetivos do nível, que registra o resultado. É uma estimativa, não uma prova oficial (o exame oficial de espanhol é o DELE).
- **Primeira aula: diagnóstico.** Brasileiros entendem muito espanhol desde o início, então o professor conversa um pouco para ver em que unidade cada um começa.

## O que fica salvo (para os alunos e para mim)

- **A turma**: os dois alunos (nome, unidade atual, nível estimado) e as preferências (voz, velocidade).
- **Por aluno**:
  - itens de revisão, com o próximo dia de cada um e o histórico de acertos e erros;
  - erros recorrentes por tipo (gênero, verbo, falso amigo, pronúncia que o microfone não entendeu);
  - resultados das checagens de nível.
- **Por aula**: data, unidade, resumo, erros de cada aluno, o que ficou pendente e a tarefa de casa (com o "feito" de cada um).

Uma tela de **progresso** por aluno mostra o nível, a sequência de dias, as unidades feitas e os erros que mais se repetem. Eu leio esses dados numa conversa para ajustar o programa.

## Decisões minhas (confira e corrija)

- Espanhol da Espanha em tudo, e "vosotros" desde o A1.
- Programa escrito à mão por mim, com as aulas geradas pelo Claude a partir dele. Nada de aula 100% improvisada.
- Revisão espaçada com intervalos fixos de 1, 3, 7, 16, 35 e 90 dias, que recomeçam em 1 quando o aluno erra. Simples, e vale ajustar depois.
- A voz do professor é um teste logo no começo do trabalho. Se a voz do Claude em espanhol ficar ruim, uso a do navegador.
- O nome da esposa e a voz preferida são escolhidos no app, na primeira vez que ele abre. Não preciso perguntar agora.
- A aula começa com "Quem está na aula hoje?". Se um faltar, o outro faz a aula sozinho, e quem faltou só tem a própria revisão acumulada (nada se perde). A unidade é de cada aluno, então um pode ficar uma aula à frente; o professor nivela pela unidade de quem está mais atrás quando os dois estão juntos e dá a revisão de cada um separada.
- Cada fala do professor sai em streaming. A voz começa a falar assim que a primeira frase fica pronta, para a conversa não ter espera longa.
- O Passaporte continua como está, com as músicas e a revisão no celular.

## O que fica para quem construir

- A estrutura exata de cada pedido ao Claude: blocos, `tools` ou respostas em JSON.
- Qual `modelTier` usar em cada momento: rápido nas respostas da conversa, mais forte para montar a aula e para checar o nível.
- O tamanho de cada unidade e quantas unidades por nível.
- O visual, seguindo a linha do Passaporte: o mesmo "passaporte" e o vermelho da Espanha.
