# Plano Espanha: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** colocar o Plano Espanha dentro do app Minha Rotina: uma aba "Espanha" com contagem regressiva, tarefas por fase e meta de dinheiro; a meta "Espanha" nas Finanças; a rotina com tráfego pago e espanhol; a trilha de tráfego pago no Estudo; e o avanço na revisão semanal.

**Architecture:** segue o padrão do app. O conteúdo e as funções puras ficam em `plan.js`; a tela fica em `app.js`, `index.html` e `style.css`. O progresso das tarefas fica em `state.esp`, um campo novo de `app/config`, igual a `state.study`. A trilha de tráfego pago usa `state.study` com chaves que começam com `t`. Os valores de dinheiro ficam só no documento privado `data/users/<id>/finance`, no campo `trip`.

**Tech Stack:** JavaScript puro, sem dependências. Testes com `node --test` (Node 22). Teste de fumaça com o Playwright já instalado (Chromium em `/opt/pw-browsers`).

**Spec:** `docs/superpowers/specs/2026-12-07-plano-espanha-design.md`

## Global Constraints

- O repositório é público. Nenhum nome, valor em reais, dívida ou dado de família entra no código, nos testes ou nos documentos commitados. Os valores pessoais vão só para o banco do artifact (`data/users/<id>/finance`) e para o documento privado do plano.
- Os textos da interface ficam em português do Brasil, no tom do app (fala com "você").
- Nada de dependência nova nem etapa de build nova. `plan.js` e `app.js` não podem conter `</script` (por causa de `tools/build-artifact.js`).
- As chaves de progresso dependem da posição das tarefas. Não reordenar tarefas existentes; só acrescentar no fim de cada fase ou semana.
- Datas do plano: `move: '2029-09-01'`, `check: '2029-03-01'`, `fallback: '2030-09-01'`, `reserve: '2031-09-01'`.
- Quem faz a tarefa: `v` = "Você", `e` = "Ela", `d` = "Os dois".
- Testes: `node --test tests/`. Fumaça: `node tools/smoke.js`.

## Review Focus

- Finanças fora do ar, vazias ou sem `trip` (versão web, sem login, documento antigo): a aba Espanha mostra a contagem e as tarefas, e o cartão do dinheiro mostra um aviso curto, sem quebrar.
- Datas depois de `check` e de `move`: o cartão do ponto de decisão muda de texto e a contagem diz que o mês chegou, sem dias negativos. A fase atual nunca passa da última.
- `state.esp` ausente ou `null` (config antiga vinda do banco): conta como `{}`.
- 7 abas numa tela de 360 px: os rótulos não vazam nem quebram linha.
- Atualização da rotina (`PRESET_VERSION` 4): as atividades que não mudaram mantêm o id e o histórico; a de renda extra sai; "Agora não" continua funcionando.

---

### Task 1: Conteúdo e funções puras da Espanha

**Files:**
- Modify: `plan.js` (bloco novo no fim, antes do mapa de músculos)
- Create: `tests/helpers.js`, `tests/espanha.test.js`

**Interfaces:**
- Produces (em `plan.js`):
  - `ESP_DATES`, `ESP_WHO` (valores em Global Constraints).
  - `ESP_STAGES: Array<{ n, from: 'AAAA-MM', why }>`: Base `2026-12`, Crescer `2028-01`, Preparar `2029-01`, Mudança `2029-09`.
  - `ESP_MONTHS: Array<{ m: 'AAAA-MM', k: Array<[who, texto, url?]> }>`: um item por mês, de `2026-12` a `2029-11`, sem pular nenhum mês. O primeiro item de `2026-12` é `['e', 'Confirmar que topa terminar a engenharia na Espanha']`.
  - `ESP_HABITS: Array<[who, texto]>`: os hábitos de todo mês (depósito no dia do salário, todo o dinheiro do tráfego para a Caixinha, atualizar o valor nas Finanças, espanhol todo dia, tráfego pago de segunda a sexta, nada de dívida nova nem de investimento de risco).
  - `espKey(m, i) -> 'AAAA-MM:i'`.
  - `espMonthAt(dayKey) -> number`: índice do mês de `dayKey` em `ESP_MONTHS`, preso entre 0 e o último.
  - `espStageOf(m) -> number`: última etapa com `from <= m`.
  - `espDaysUntil(fromKey, toKey) -> number`: dias inteiros (pode ser negativo, com `Date.UTC`).
  - `espCount(done) -> { done, total }`.
  - `espNext(done) -> { mi, i, t } | null`: a primeira tarefa não feita, do mês mais antigo para o mais novo.
  - `espLate(done, dayKey) -> number`: tarefas não feitas de meses anteriores ao mês de `dayKey`.
  - `espSummaryLines(done, fromKey, toKey, todayKey) -> string[]`.
  - `done` pode ser `null` em todas.
- `tests/helpers.js` exporta `loadPlan()`, que roda `plan.js` num `vm` com `uid` falso (como `tools/gerar-calendario.js`) e devolve o contexto.

- [ ] **Step 1: Escrever os testes que falham** (`tests/espanha.test.js`):
  - `ESP_MONTHS` vai de `2026-12` a `2029-11` sem pular mês, e todo mês tem pelo menos 1 tarefa.
  - Todo `who` está em `ESP_WHO`.
  - Nenhum texto de `ESP_MONTHS` ou `ESP_HABITS` tem `R$`.
  - `espMonthAt('2026-12-07') === 0`, `espMonthAt('2020-01-01') === 0`, `espMonthAt('2035-01-01') === ESP_MONTHS.length - 1`, e `ESP_MONTHS[espMonthAt('2029-03-15')].m === '2029-03'`.
  - `espStageOf('2027-06') === 0`, `espStageOf('2029-09') === 3`.
  - `espDaysUntil('2029-08-31', '2029-09-01') === 1`, `espDaysUntil('2029-09-02', '2029-09-01') === -1`.
  - `espCount(null).done === 0`, e `total` é igual à soma dos `k.length`.
  - `espNext({})` devolve `{ mi: 0, i: 0 }`; com `{ '2026-12:0': 'x' }`, devolve `{ mi: 0, i: 1 }`; com tudo marcado, `null`.
  - `espLate({}, '2027-02-10')` é igual ao número de tarefas de `2026-12` mais as de `2027-01`.
  - `espSummaryLines({ '2026-12:0': '2026-12-08' }, '2026-12-07', '2026-12-13', '2026-12-13')` tem uma linha com `1/`, uma com o texto da tarefa e uma que começa com `Próxima:`.
- [ ] **Step 2:** Rodar `node --test tests/`. Esperado: FAIL (`ESP_MONTHS is not defined`).
- [ ] **Step 3: Implementar** as constantes e funções acima em `plan.js`, com o texto das tarefas tirado do spec (links: DELE `https://examenes.cervantes.es`, SIELE `https://siele.org`, Meta Blueprint `https://www.facebook.com/business/learn`, Google Skillshop `https://skillshop.withgoogle.com`, Wise `https://wise.com`).
- [ ] **Step 4:** Rodar `node --test tests/`. Esperado: PASS.
- [ ] **Step 5:** Commit: `Espanha: conteúdo das fases e funções puras, com testes`.

### Task 2: Aba Espanha

**Files:**
- Modify: `index.html` (botão `<button data-view="espanha"><span>🇪🇸</span>Espanha</button>` depois de Estudo; `<section class="view" id="view-espanha" hidden><div id="esp"></div></section>`)
- Modify: `app.js`:
  - `CONFIG_FIELDS` e `DEFAULT_STATE` com `esp: {}`;
  - `renderEspanha()` e `toggleEsp(key, on)`;
  - `renderAll` chama `renderEspanha` quando `currentView === 'espanha'`;
  - `connectFinance` também redesenha quando `currentView === 'espanha'`.
- Modify: `style.css` (chip de quem faz; rótulos das abas em 360 px)
- Create: `tools/smoke.js`

**Interfaces:**
- Consumes: Task 1 (`ESP_*`, `espKey`, `espMonthAt`, `espStageOf`, `espDaysUntil`, `espCount`, `espNext`, `espLate`).
- Consumes da Task 3: `goalCard(g)`. Enquanto a Task 3 não existir, o cartão do dinheiro mostra o aviso.
- Produces: `renderEspanha()` e `toggleEsp(key: string, on: boolean)` (grava `todayKey()` ou apaga a chave, chama `save()` e `renderAll()`, igual a `toggleStudy`).

A aba, de cima para baixo:
1. **Contagem:** "Faltam N dias para setembro de 2029" (ou "Chegou o mês da mudança! 🇪🇸" quando `N <= 0`). Embaixo, a etapa atual e a porcentagem de `espCount`; se `espLate > 0`, "N tarefas atrasadas".
2. **Próxima tarefa:** como `studyNextCard`, com o chip de quem faz, o mês e o botão "✔ Feito".
3. **Este mês:** as tarefas do mês atual, com checkbox.
4. **Dinheiro:** `goalCard(fin.trip)` quando `finStatus === 'ok' && fin.trip`. Senão, um aviso curto conforme o `finStatus`.
5. **Ponto de decisão:** antes de `check`, "Em março de 2029 vocês decidem: setembro de 2029 ou 2030", com as 4 condições. Entre `check` e junho, "Confirmação final em junho". Depois de `move`, nada.
6. **Todo mês:** a lista `ESP_HABITS`.
7. **Calendário:** um bloco por etapa; dentro, um `<details>` por mês (o mês atual aberto e destacado, os meses passados com o que ficou faltando), barra de progresso e tarefas com checkbox, no visual da trilha do Estudo.

- [ ] **Step 1: Escrever `tools/smoke.js`** (CommonJS, `require('playwright')`):
  - sobe um servidor estático em Node na raiz e abre `index.html` em 390×844;
  - junta `pageerror` e `console.error`;
  - clica em cada `.tabs button`;
  - confere que `#esp` tem pelo menos um `.card` e o texto `setembro de 2029`;
  - em 360×780, confere que nenhum `.tabs button` tem `scrollWidth > clientWidth`;
  - salva uma captura da aba Espanha no diretório indicado em `SMOKE_OUT` (padrão: `/tmp`);
  - termina com código 1 se houve erro.
- [ ] **Step 2:** Rodar `node tools/smoke.js`. Esperado: FAIL (não acha `data-view="espanha"`).
- [ ] **Step 3: Implementar** a aba como descrito acima.
- [ ] **Step 4:** Rodar `node tools/smoke.js` e `node --test tests/`. Esperado: os dois passam. Olhar a captura: contagem, próxima tarefa, aviso do dinheiro (na versão web as Finanças não carregam) e as fases.
- [ ] **Step 5:** Commit: `Espanha: aba com contagem, próxima tarefa, ponto de decisão e fases`.

### Task 3: Meta "Espanha" nas Finanças

**Files:**
- Modify: `app.js` (o bloco "Meta fixa de reserva" de `renderFinance` vira `goalCard(g)`)
- Modify: `plan.js` (função pura `goalMonthsLeft(g, nowMonthKey) -> number | null`, tirada do laço que já existe)
- Test: `tests/goal.test.js`

**Interfaces:**
- Produces:
  - `goalCard(g) -> HTMLElement`: o mesmo cartão de hoje (título `🎯 ${g.name}`, regra, barra, "faltam uns N meses", formulário). O aviso depois de salvar passa a ser `` `${g.name || 'Meta'} atualizada ✓` ``.
  - `goalMonthsLeft(g, mk)`: a conta de meses que já existe, sem DOM. `null` se passar de 240 meses ou se a meta já foi batida.
- `renderFinance` chama `goalCard(fin.goal)` e, logo abaixo, `goalCard(fin.trip)` quando `fin.trip` existir. A aba Espanha (Task 2) chama `goalCard(fin.trip)`.

- [ ] **Step 1: Testes** (`tests/goal.test.js`):
  - meta 100, guardado 0, `schedule [{ from: '2027-01', monthly: 10 }]`, em `'2027-01'` → 10;
  - mesma meta com `schedule [{ from: '2027-01', monthly: 10 }, { from: '2027-03', monthly: 40 }]` → 4 (10 + 10 + 40 + 40);
  - guardado ≥ meta → `null`;
  - `monthly` 0 → `null`.
- [ ] **Step 2:** `node --test tests/`. Esperado: FAIL.
- [ ] **Step 3:** Implementar `goalMonthsLeft` e `goalCard` e trocar o bloco antigo por eles.
- [ ] **Step 4:** `node --test tests/` e `node tools/smoke.js`. Esperado: PASS.
- [ ] **Step 5:** Commit: `Finanças: cartão de meta reutilizável e meta da Espanha`.

### Task 4: Rotina com tráfego pago e espanhol

**Files:**
- Modify: `plan.js`:
  - `PRESET_VERSION = 4`;
  - em `PRESET_ITEMS`, a linha `'Renda extra: bloco de foco (1h30)'` vira `['09:45', 'manha', 'Tráfego pago: 1h (aba Estudo)', WEEKDAYS]` mais `['10:45', 'manha', 'Espanhol: 30 min', WEEKDAYS]`;
  - o guia `'💰 Renda extra'` passa a explicar o bloco novo (tráfego pago de segunda a sexta, espanhol logo depois, lives no fim de semana como estão).
- Regenerate: `rotina.ics` (`node tools/gerar-calendario.js`)
- Test: `tests/rotina.test.js`

- [ ] **Step 1: Testes:**
  - `PRESET_VERSION === 4`;
  - `PRESET_ITEMS` tem `Tráfego pago` às `09:45` e `Espanhol` às `10:45`, nos `WEEKDAYS`, e não tem mais `Renda extra`;
  - `presetItemsKeeping([{ id: 'abc', title: 'Almoço', days: [1, 2, 3, 4, 5] }])` devolve o item `Almoço` com `id === 'abc'`.
- [ ] **Step 2:** `node --test tests/`. Esperado: FAIL.
- [ ] **Step 3:** Fazer as mudanças em `plan.js` e rodar `node tools/gerar-calendario.js`.
- [ ] **Step 4:** `node --test tests/`. Esperado: PASS. `git diff --stat` mostra `rotina.ics` alterado.
- [ ] **Step 5:** Commit: `Rotina: tráfego pago e espanhol no bloco das 9h45`.

### Task 5: Trilha "Tráfego pago" no Estudo

**Files:**
- Modify: `plan.js`:
  - `TRAF_LEVELS` e `TRAFEGO`, no mesmo formato de `STUDY_LEVELS` e `STUDY`;
  - funções puras `trackNext(weeks, done, keyFn)` e `trackWeekDone(weeks, done, keyFn, w)`;
  - `trafKey(w, i) -> 't' + w + '-' + i`.
- Modify: `app.js`:
  - `studyNext` e `studyWeekDone` passam a usar as funções genéricas;
  - o mapa e as semanas de `renderStudy` saem para `renderTrack(box, cfg)`;
  - no topo do Estudo, uma escolha "📣 Tráfego pago | 🤖 Claude", guardada em `studyTrack` (padrão `'trafego'`).
- Modify: `index.html` (o título fixo "Estudo: Mestre no Claude" sai; cada trilha mostra o próprio título)
- Test: `tests/trilha.test.js`

**Interfaces:**
- `cfg = { title, levels, weeks, keyFn, note }`. `renderTrack` desenha o mapa por nível e os `<details>` por semana, com checkbox via `toggleStudy(cfg.keyFn(w, i), on)`.
- A trilha do Claude continua com as chaves `'w-i'` e mantém a prática do dia, os hábitos e os links.

Conteúdo de `TRAFEGO` (1h por dia, de segunda a sexta), em 4 níveis:
- **Aprender (grátis):**
  - Primeiros passos: curso de introdução do Meta Blueprint e criar a própria conta no Meta Business;
  - Públicos e criativos: o curso de públicos, 5 textos de anúncio para a loja feitos com o Claude e 3 artes no Canva;
  - Google: certificação de Google Ads (Rede de Pesquisa) no Skillshop;
  - Medir: CPM, CPC, CTR e custo por conversa, e uma planilha de resultados.
- **Primeiro cliente:**
  - Proposta para a loja: falar com o dono antes e oferecer um teste de 30 dias com verba pequena paga pela loja, com o objetivo de gerar conversas no WhatsApp;
  - Rodar e relatar: relatório semanal e ajustes;
  - Caso de sucesso: prints com autorização, depoimento e portfólio.
- **3 clientes (2028):**
  - Prospectar: lista de 30 negócios locais e mensagem de abordagem;
  - Contrato e nota: contrato simples e conversar com um contador sobre a melhor forma de emitir nota;
  - Rotina de entrega: relatório semanal por cliente e pedir indicação.
- **Levar para a Espanha:**
  - atender tudo online;
  - perfil e portfólio em espanhol;
  - pesquisar "gestor de tráfico" na Espanha e como trabalhar como autônomo com visto de estudante.

Nenhum texto promete renda nem leva valor em reais.

- [ ] **Step 1: Testes:**
  - `trackNext(TRAFEGO, {}, trafKey)` devolve `{ w: 0, i: 0 }`;
  - com `{ 't0-0': '2027-01-05' }`, devolve `{ w: 0, i: 1 }`;
  - `trackWeekDone(TRAFEGO, { 't0-0': 'x', 't0-1': 'x' }, trafKey, 0) === 2`;
  - `trackNext(STUDY, {}, (w, i) => w + '-' + i)` é igual ao `studyNext` antigo: `{ w: 0, i: 0 }`;
  - nenhum texto de `TRAFEGO` tem `R$`.
- [ ] **Step 2:** `node --test tests/`. Esperado: FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `node --test tests/` e `node tools/smoke.js`. O smoke também confere se o Estudo mostra `Tráfego pago` e se, depois de clicar em "Claude", mostra `Trilha Mestre no Claude`. Esperado: PASS.
- [ ] **Step 5:** Commit: `Estudo: trilha de tráfego pago e escolha entre as trilhas`.

### Task 6: Revisão semanal

**Files:**
- Modify: `app.js` (`weeklySummary` ganha `L.push('', ...espSummaryLines(state.esp, dateKey(days[0]), dateKey(days[days.length - 1]), todayKey()))` e uma linha da trilha de tráfego: feitas/total e próxima)

- [ ] **Step 1:** Os testes de `espSummaryLines` (Task 1) já cobrem o texto. Acrescentar ao smoke: em Mais, clicar em "Copiar resumo da semana" e conferir se `#summary-box` (ou a área de transferência, se o navegador deixar) contém `ESPANHA`.
- [ ] **Step 2:** `node tools/smoke.js`. Esperado: FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `node tools/smoke.js` e `node --test tests/`. Esperado: PASS.
- [ ] **Step 5:** Commit: `Revisão de segunda: linhas da Espanha e do tráfego pago`.

### Task 7: Publicação e dados privados

**Files:**
- Modify:
  - `app.js` (`APP_VERSION = '5.3'`);
  - `sw.js` (`CACHE = 'minha-rotina-v37'`);
  - `README.md` (aba Espanha na lista, trilha de tráfego pago, `node --test tests/` e `node tools/smoke.js`).
- Regenerate: `artifact/minha-rotina.html` (`node tools/build-artifact.js`)

- [ ] **Step 1:** `node --test tests/ && node tools/smoke.js && node tools/build-artifact.js`. Esperado: tudo passa e o build mostra o tamanho em KB.
- [ ] **Step 2: Publicar o app.** Ler os tópicos `pages` e `design` do `guide`. Depois, `list_files` do artifact `AJ2totqj2CjhetECE5RrwH` e `publish_files` de `artifact/minha-rotina.html` como `index.html`. O artifact é público, então passar `shared_live: "public"` e o título atual. `models/musculos.json` continua como está.
- [ ] **Step 3: Gravar a meta nas Finanças** (`db_write` em `data/users/<id>/finance`). Acrescentar `trip = { name, target, saved: 0, schedule, rule, note }` com os valores combinados na conversa: piso da meta, valor por mês a partir de março de 2027 e o valor depois que a reserva fechar. Os valores não entram no repositório. Conferir com `db_get`.
- [ ] **Step 4: Documento privado do plano:** um artifact novo e privado, chamado "Plano Espanha", com o plano completo e os números pessoais, para ele compartilhar com a esposa.
- [ ] **Step 5:** Commit e push: `Plano Espanha: versão 5.3 publicada`.
