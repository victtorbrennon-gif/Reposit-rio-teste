# Plano Espanha: design

Aprovado em 07/12/2026. A rota mudou no mesmo dia: ela termina a engenharia na Espanha (seção 4).

> Este repositório é **público**. Este documento não traz nomes, salários, dívidas nem dados da família. Os valores pessoais ficam só no banco do artifact, na área privada das Finanças, e no documento privado do plano (item 1 de "O que vai ser construído"), como o README já manda.

## 1. Intenção e porquê

Um casal de Manaus quer se mudar para a Europa **para mudar de vida** e ter, enfim, **uma casa que seja deles**. Hoje moram com a mãe dele. Eles querem fazer **do jeito certo**: com visto, sem entrar como turista para ficar irregular.

O destino é a **Espanha**. O app Minha Rotina já é usado todo dia, então o plano precisa morar lá dentro, junto da rotina e das Finanças, para virar hábito e não ficar esquecido num documento.

**Sucesso significa:**
- Os dois morando legalmente na Espanha, cada um com o próprio visto, trabalhando e numa casa alugada só deles.
- Depois, visto de residência e trabalho e, por fim, a cidadania espanhola.

## 2. Objetivos, não objetivos e anti-objetivos

**Objetivos**
- Uma rota de visto que deixe os **dois** trabalharem desde o primeiro mês.
- Uma meta de dinheiro realista e um ritmo para chegar nela.
- Uma lista, por ano, de tudo o que precisa ser feito: documentos, idioma, cursos e renda.
- Renda extra que comece no Brasil e continue na Espanha.
- Ver o avanço todo dia no app.

**Não objetivos**
- Comprar apartamento no Brasil antes da mudança. Ele disputa o mesmo dinheiro (entrada mais parcela). Fica para depois.
- Cidadania por descendência. Foi conferida e descartada: não há pai, mãe ou avós europeus nas duas famílias.
- Outros países. Portugal, Alemanha e Irlanda ficam só como plano B (veja a seção 4).

**Anti-objetivos (se acontecer, o plano falhou, mesmo que "funcione")**
- Entrar como turista e ficar irregular.
- Um dos dois ir como "familiar de estudante": essa autorização **não permite trabalhar**.
- Pôr o dinheiro da mudança em risco: cripto, ações, "trader", promessa de tantos % por mês.
- Fazer dívida nova.
- Ficarem anos separados.
- Expor dados pessoais no repositório público.

## 3. Restrições e fatos que sustentam o plano

Fatos de dezembro de 2026. Tudo o que é número de lei ou de dinheiro precisa ser conferido de novo no ano da mudança.

- **Regulamento de estrangeiros (Real Decreto 1155/2024, em vigor desde 20/05/2025):**
  - Estudante de ensino superior pode trabalhar até **30h por semana**, por conta própria ou como empregado. Isso inclui o técnico superior (FP de grado superior).
  - O "familiar de estudante" (art. 56) **não pode trabalhar**.
  - Quem se forma na Espanha tem caminho facilitado para residência e trabalho.
- **Prova de dinheiro para o visto:** 100% do IPREM, que em 2026 é **€ 600 por mês** (€ 7.200 por ano), para cada estudante.
- **Cidadania:** para brasileiros, bastam **2 anos de residência legal** (Código Civil, art. 22). Mas o tempo como estudante **em geral não conta**: a contagem começa quando a pessoa passa para a residência de trabalho.
- **Portugal (comparação):** a lei de estrangeiros de outubro de 2025 acabou com o visto de procura de trabalho e com a regularização de quem entra como turista, e restringiu o reagrupamento familiar. A Lei Orgânica 1/2026 subiu a cidadania para **7 anos** para brasileiros.
- **Faculdade pela metade:** quem tem curso superior estrangeiro incompleto pode continuar o curso numa universidade espanhola se ela reconhecer **pelo menos 30 créditos** (Real Decreto 534/2024, art. 7). Depois do reconhecimento, ainda é preciso pedir a vaga (traslado), que depende de haver lugar. Quem se forma lá recebe **diploma espanhol** e não precisa validar diploma nenhum para trabalhar.
- **Diploma de engenharia (plano reserva):** para entrar num mestrado, a universidade espanhola confere o nível do diploma, sem precisar validar. Para exercer como engenheira com assinatura, precisa da validação oficial (homologação), que é demorada.
- **Ensino médio dele:** para o técnico superior, é preciso validar o ensino médio como Bachillerato espanhol. É um processo de meses, com apostila e tradução.
- **Gatos:** não vão junto (decisão do casal). O plano só precisa combinar com quem eles ficam.
- **Faculdade dela:** está no 1º período (dezembro de 2026). Pela grade brasileira, as aulas acabariam no meio de 2030 e a formatura seria no fim de 2030.
- **App:** JavaScript puro, publicado como artifact com `tools/build-artifact.js`. Hoje tem 6 abas na barra de baixo e é feito para celular.

## 4. Abordagens consideradas

**A rota**
- **A: ele vai na frente (2029) e ela vai depois.** Cumpria 2029 e espalhava os custos. Mas o mais provável eram uns 2 anos separados. **O casal recusou.**
- **B: os dois vão juntos depois que ela se forma no Brasil; ela faz mestrado lá.** Uma mudança só e ela leva o diploma. Mas a mudança só sai em setembro de 2031, e o diploma brasileiro precisa ser validado para ela assinar como engenheira. **Era a escolhida; virou o plano reserva.**
- **C: ela larga a engenharia e vão juntos em 2029.** Descartada: o diploma dela é o maior trunfo do casal.
- **D: os dois vão juntos antes da formatura; ela continua a engenharia numa universidade espanhola, aproveitando os créditos.** Encurta 1 a 2 anos (meta setembro de 2029, no máximo 2030) e ela se forma com diploma espanhol. Riscos: não dá para saber antes quantas matérias serão aproveitadas, a vaga depende de lugar, ela precisa de espanhol B2, e o dinheiro de 2029 fica apertado. **Escolhida pelo casal**, depois que ele perguntou como encurtar o tempo.

**O país**
- **Espanha:** cidadania em 2 anos, idioma parecido com o português, 30h de trabalho para estudante, falta de gente na construção. **Escolhida.**
- **Portugal:** mesma língua, mas fechou portas em 2025 e a cidadania agora leva 7 anos. Salários baixos.
- **Alemanha:** curso técnico pago (Ausbildung) e salários melhores, mas exige alemão intermediário, que leva anos do zero. Fica como plano B de longo prazo.
- **Irlanda:** exige inglês e o aluguel é dos mais caros da Europa.

**A renda extra**
- **Tráfego pago** (gerenciar anúncios para negócios): quase sem custo para começar, combina com quem já é vendedor, o primeiro cliente pode ser a loja onde ele trabalha e o trabalho vai junto para a Espanha. **Recomendado.**
- **Shopee:** precisa de estoque (sai do dinheiro da mudança), o frete saindo de Manaus atrapalha, a margem é pequena, seria conflito com o emprego e não vai junto.
- **Aplicar o dinheiro:** só em renda fixa segura. Rende uns R$ 6 a 12 mil a mais até a mudança. Ajuda, mas não substitui renda nova.

## 5. O plano decidido

### Rota
- **Ela:** continua a Engenharia Civil numa universidade pública espanhola (Grado en Ingeniería Civil ou parecido), com os créditos do Brasil reconhecidos. Primeiro passo: ela confirmar que topa.
- **Ele:** técnico superior de 2 anos (FP de grado superior) na área de academia e treino, como Acondicionamiento Físico.
- Os dois com visto de estudante próprio, trabalhando até 30h por semana.
- Quando cada um termina o curso: residência e trabalho. Dois anos depois: pedido de cidadania.
- Pedir o reconhecimento de créditos em 2 ou 3 universidades, e ele se inscrever em 2 ou 3 escolas, para não depender de uma só.
- Escolher universidades e cidades com menos procura e aluguel mais barato, longe de Madri e Barcelona.
- **Plano reserva:** se a transferência não der certo, volta a rota B (ela se forma aqui e faz mestrado lá em 2031).

### Data da mudança (decidida pelo casal)
- **Meta: setembro de 2029.**
- **Ponto de decisão em março de 2029.** A mudança sai em 2029 só se:
  - o dinheiro tiver chegado ao piso da meta;
  - os pedidos de reconhecimento de créditos dela tiverem sido enviados (de preferência já com resposta);
  - ela tiver espanhol B2 e ele, B1;
  - o pedido de validação do ensino médio dele estiver feito.
- **Confirmação final em junho de 2029:** a vaga dela e o curso dele garantidos. Só então pedir os vistos e comprar as passagens.
- Se faltar qualquer um desses, a mudança vai para **setembro de 2030**, pelo mesmo caminho. Com mais um ano de faculdade aqui, ela leva ainda mais créditos.
- Se a transferência não der certo de jeito nenhum: plano reserva, setembro de 2031.

### Fases

No app, as fases viram um calendário **mês a mês**, de dezembro de 2026 até novembro de 2029 (pedido do casal). Cada mês tem as suas tarefas, e um cartão "todo mês" guarda os hábitos fixos (depósito no dia do salário, espanhol e tráfego pago).

- **2027, base:**
  - ela confirma que topa terminar a engenharia na Espanha;
  - nome limpo e reserva de emergência pronta;
  - abrir a Caixinha "Espanha";
  - tráfego pago já em janeiro: certificados gratuitos (Meta Blueprint e Google Skillshop) e o primeiro cliente;
  - ela termina a matéria que falta do técnico e procura vaga de técnica de segurança do trabalho;
  - espanhol começa (30 min por dia, os dois);
  - ela guarda, semestre a semestre, o plano de ensino (ementa) de cada matéria, assinado pela faculdade. É o que a universidade espanhola usa para reconhecer os créditos.
- **2028, crescer:**
  - 3 clientes de tráfego pago e abrir um MEI para emitir nota;
  - espanhol: ela chega ao B1, ele ao A2;
  - tirar os passaportes;
  - escolher as cidades e 2 ou 3 universidades (para ela) e escolas (para ele);
  - ele pede a validação do ensino médio (demora meses);
  - no fim do ano: ela pede o reconhecimento de créditos nas universidades escolhidas (histórico e ementas apostilados; confirmar se aceitam em português ou se precisa de tradução juramentada, que pode sair caro);
  - começar a comprar euro todo mês (Wise ou Nomad).
- **2029:**
  - prova oficial de espanhol: ela B2, ele B1 (DELE ou SIELE);
  - ponto de decisão em março;
  - pedido de vaga (traslado) dela e inscrição dele no curso.
- **Do 12º ao último mês antes da mudança:**
  - matrículas (a vaga dela e o FP dele, que costuma ter inscrição de junho a julho);
  - apostilas e traduções juramentadas;
  - antecedentes criminais;
  - atestado médico;
  - seguro saúde sem coparticipação;
  - prova de dinheiro;
  - vistos, pedidos uns 3 meses antes;
  - combinar com quem os gatos vão ficar;
  - passagens e moradia temporária.
- **Chegada:**
  - registro na prefeitura (empadronamiento);
  - cartão de estrangeiro (TIE);
  - conta no banco;
  - trabalho até 30h;
  - procurar a casa definitiva.

### Dinheiro
- **Custo por pessoa no 1º ano** (euro a R$ 6,50, com folga):
  - prova de dinheiro de € 7.200 (uns R$ 47 mil), que é o dinheiro para viver no 1º ano;
  - curso: público, quase de graça; particular, € 3 a 5 mil;
  - passagem, documentos, seguro e primeiro aluguel: uns R$ 15 mil.
- **Meta do casal: R$ 125 mil (piso) a R$ 190 mil.** No ritmo de hoje, o piso fica perto de meados de 2030. Para 2029, o tráfego pago precisa render bem já em 2028.
- **Onde guardar:** Caixinha com 100% do CDI ou Tesouro Selic. Comprar euro aos poucos a partir de 2029.
- **Ritmo mensal:** a reserva de emergência vem primeiro e depois tudo vai para a Caixinha "Espanha". O valor de cada mês fica nas Finanças, que são privadas.
- **Regras:** nada de investimento de risco com esse dinheiro, nada de dívida nova, e a reserva de emergência fica separada (e vai junto na mudança).

### Moradia até a mudança
- O casal fica na casa da mãe dele até a mudança (decisão do casal). É isso que faz a meta de dinheiro caber.

### Rotina
- **Proposta:** o bloco de renda extra dos dias de semana (9h45 a 11h15) vira **tráfego pago (1h)** mais **espanhol (30 min)**.
- **Proposta:** as lives do fim de semana continuam como estão.

## 6. O que vai ser construído

1. **Documento privado do plano** (artifact privado, que ele pode compartilhar com a esposa): o plano completo com os números pessoais. Não vai para o repositório.
2. **Aba "Espanha" no app:**
   - contagem regressiva até a data da mudança;
   - fase atual;
   - lista de tarefas por fase, com quem faz cada uma ("você", "ela" ou "os dois"). O progresso fica salvo do mesmo jeito que a trilha do Estudo;
   - barra da meta de dinheiro. A meta e o valor guardado vêm das Finanças, privadas;
   - cartão do ponto de decisão de março de 2029.
3. **Finanças:** meta "Espanha" ao lado da reserva de emergência. Os dados ficam no banco do artifact, nunca no código.
4. **Rotina:** a troca do bloco das 9h45 e os calendários `.ics` gerados de novo.
5. **Estudo:** trilha "Tráfego pago", no mesmo formato da trilha do Claude.
6. **Revisão semanal:** uma linha com o avanço da Espanha.

## 7. Decisões que ficaram comigo (podem ser corrigidas)

- Só ele marca as tarefas no app. A esposa acompanha pelo documento compartilhado.
- O espanhol começa do zero, para os dois.
- A cidade fica em aberto até 2029. Escolhê-la é uma tarefa do plano.
- O modelo de dados das tarefas e o layout da aba ficam com quem construir. Se 7 abas não couberem na barra, encurtar os rótulos ou juntar "Dicas" em "Mais".

## 8. Respostas do casal

- **Rota:** ela termina a engenharia na Espanha (opção D). Ele aprovou; ela ainda precisa confirmar, e essa é a primeira tarefa do plano.
- **Data:** meta setembro de 2029, com ponto de decisão em março de 2029; senão setembro de 2030; plano reserva em 2031.
- **Gatos:** não vão junto.
- **Moradia:** ficam na casa da mãe dele até a mudança.
- **Renda extra:** deixaram a escolha comigo. Fica o tráfego pago, pelos motivos da seção 4.
