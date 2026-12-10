# Professor de Espanhol: plano de construção

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Um artifact do Claude em que o Claude dá uma aula diária de espanhol (da Espanha) de 20 minutos para dois alunos no computador, com voz, microfone, correção, revisão espaçada, programa A1–B2 e tarefa de casa.

**Architecture:** Página de vários arquivos em `professor/`, publicada com `publish_files`. A lógica pura fica em módulos sem DOM, testados com `node --test`: revisão espaçada, protocolo de resposta do professor, programa, instruções, dados e controle da aula. A camada `plataforma.js` embrulha `claude.use()` (sample, tts, dictation, db, desktop). A tela (`app.js`) só desenha e liga eventos e é testada no Playwright com um `window.claude` falso.

**Tech Stack:** JavaScript puro (scripts clássicos, sem build nem biblioteca), runtime de artifacts contrato 0.2.109, Node 22 (`node:test`), Playwright 1.63 (já instalado; `require('playwright')`), Python `http.server` para servir nos testes.

**Spec:** `docs/superpowers/specs/2026-12-10-professor-espanhol-design.md`

## Global Constraints

- Espanhol da Espanha em tudo que o professor ensina; "vosotros" desde o A1; vocabulário da Espanha (móvil, coche, ordenador, piso, vale).
- Toda a interface em português do Brasil.
- Aula normal = 20 minutos em 5 blocos: revisão 4, coisa nova 6, escuta 4, conversa 5, fechamento 1 (minutos).
- Revisão espaçada: intervalos de 1, 3, 7, 16, 35 e 90 dias; erro volta para 1 dia.
- Uso do português por nível: no A1, explica em português e pratica em espanhol; no A2, metade e metade; do B1 em diante, quase tudo em espanhol (português só se pedirem).
- A história da escuta tem no máximo umas 5% de palavras desconhecidas para o nível.
- Botões de ajuda, com estes textos exatos: "Repete", "Mais devagar", "Não entendi", "Em português", "Passo". Botão "+5 minutos".
- Tudo o que o professor fala também aparece escrito.
- Texto vindo do Claude, do db ou do aluno nunca vira HTML: sempre `textContent`.
- `sample(entrada, opts)` resolve `{text, truncated}` e rejeita `{code, message}`. `rate_limited` → avisar e oferecer "Tentar de novo", nunca repetir sozinho; `not_granted` → explicar e parar. O primeiro pedido sai de um clique ("Começar a aula de hoje"), porque ele pede consentimento.
- `tts`: até 2.000 caracteres por linha; linhas `{text, voice, language, rate}`, com `language` `"es"` ou `"pt-BR"`; `rate` de 0,7 a 1,5; vozes `buttery`, `airy`, `glassy`, `rounded`. `speak()` rejeita `busy` enquanto o microfone está ligado: desligar o microfone antes de o professor falar. Sem `tts` → voz do navegador (es-ES / pt-BR); sem nenhuma → só texto.
- `dictation` nulo → só digitação. `d.start()` sai direto do clique, sem nada esperado antes. `not_granted` → esconder o microfone e não pedir de novo.
- Dados só no `db`, nunca no `localStorage`. Tudo sob `professor/`, com a regra `{path: "professor", read: "owner", write: "owner"}`: só o dono lê e escreve, e o Claude dele também, numa conversa. Nunca gravar nada ao carregar: só quando a pessoa confirma a configuração ou começa a aula. Documento que não existe só vale como "vazio" com `metadata.fromCache === false`. Leitura com prazo de 10 s. Uma escrita por vez em cada documento.
- Tarefa de casa: tipos `serie`, `musica`, `ditado`, `producao`. Fica na tela inicial com "Feito" por aluno. A revisão da aula seguinte começa por ela, e tarefa não feita não é punida.
- Séries citadas (atualizado a pedido dos alunos: só séries famosas): *La casa de papel*, *Vis a vis*, *Élite*, *Las chicas del cable*, *Sky Rojo*, *Alta mar* e *Berlín*, em qualquer nível. Artistas: Pablo Alborán, Alejandro Sanz, Amaral, La Oreja de Van Gogh. O app nunca guarda nem mostra letras de música.
- Visual na linha do Passaporte: vermelho #c8102e, Baloo 2 para títulos, Nunito para texto, carimbos de passaporte.
- Módulos puros terminam com `if (typeof module === 'object' && module.exports) module.exports = X; else window.X = X;` e leem os outros módulos de `globalThis` (no Node, o teste os põe lá).

## Review Focus

1. **O Claude responde fora do protocolo** (texto corrido, markdown, etiqueta inventada, sem `@vez`): o texto vira fala em português, a vez passa para o próximo aluno presente e a aula nunca trava. → testes em Task 2 (`resposta sem etiquetas`, `etiqueta desconhecida`) e Task 6 (`resposta sem vez alterna`).
2. **Limite de uso do Claude no meio da aula** (`rate_limited`) ou queda de internet: aparece "O professor precisa de um minuto." com "Tentar de novo"; o estado da aula fica intacto; nada repete sozinho. → testes em Task 6 (`erro mantém estado`) e Task 8 (e2e `limite de uso`).
3. **Microfone entende errado ou nada**: o texto ditado cai na caixa editável; "Enviar" fica desligado com a caixa vazia. → teste em Task 8 (e2e `ditado editável`).
4. **Página fechada no meio da aula**: no mesmo dia aparece "Continuar a aula de hoje", no mesmo bloco e com a conversa na tela; no dia seguinte começa uma aula nova. Uma leitura do cache sem o documento nunca faz começar uma aula por cima da de hoje. → testes em Task 5 (`sem certeza`), Task 6 (`serializar/restaurar`), Task 8 (e2e `recarregar`) e Task 9 (e2e `dia seguinte`).
5. **Só um aluno, ou alunos em unidades diferentes**: a unidade da aula é a de quem está mais atrás; a revisão e os erros de quem faltou não mudam; "aulas na unidade" só conta para quem está na unidade da aula. → testes em Task 3 (`unidadeDaAula`) e Task 6 (`consolidar com um ausente`).

---

### Task 1: Revisão espaçada (`srs.js`) e base de testes

**Files:**
- Create: `professor/srs.js`
- Create: `professor/testes/srs.test.js`
- Create: `professor/package.json` (só `{ "private": true, "scripts": { "test": "node --test testes/" } }`)

**Interfaces:**
- Produces (global `SRS`):
  - `INTERVALOS = [1, 3, 7, 16, 35, 90]`
  - `somarDias(data: 'AAAA-MM-DD', n: number) -> 'AAAA-MM-DD'` (data local, sem UTC)
  - `hojeLocal(agora: Date = new Date()) -> 'AAAA-MM-DD'`
  - `idItem(alunoId: string, es: string) -> string`: `${alunoId}__${slug}`, com o slug em minúsculas, sem acento, com o que não for letra ou número virando `-`, sem `-` nas pontas, até 60 caracteres
  - `novoItem({aluno, es, pt}, hoje) -> Item`, com `Item = {id, aluno, es, pt, etapa, proximo, acertos, erros}`
  - `agendar(item: Item, acertou: boolean, hoje) -> Item` (novo objeto)
  - `vencidos(itens: Item[], hoje, max = 6) -> Item[]`

- [ ] **Step 1: Write the failing test** `professor/testes/srs.test.js`

```js
const test = require('node:test'); const assert = require('node:assert');
const SRS = require('../srs.js');
test('novo item volta amanhã', () => {
  const it = SRS.novoItem({ aluno: 'a1', es: '¿Qué tal?', pt: 'Tudo bem?' }, '2026-12-31');
  assert.deepStrictEqual([it.id, it.etapa, it.proximo, it.acertos, it.erros], ['a1__que-tal', 0, '2027-01-01', 0, 0]);
});
test('acerto sobe de etapa', () => {
  const it = SRS.agendar(SRS.novoItem({ aluno: 'a', es: 'hola', pt: 'oi' }, '2026-12-10'), true, '2026-12-11');
  assert.deepStrictEqual([it.etapa, it.proximo, it.acertos], [1, '2026-12-14', 1]);
});
test('etapa máxima fica em 90 dias', () => {
  const it = SRS.agendar({ id: 'x', aluno: 'a', es: 'e', pt: 'p', etapa: 5, proximo: '2026-12-10', acertos: 5, erros: 0 }, true, '2026-12-10');
  assert.deepStrictEqual([it.etapa, it.proximo], [5, '2027-03-10']);
});
test('erro volta para 1 dia', () => {
  const it = SRS.agendar({ id: 'x', aluno: 'a', es: 'e', pt: 'p', etapa: 4, proximo: '2026-12-10', acertos: 4, erros: 1 }, false, '2026-12-10');
  assert.deepStrictEqual([it.etapa, it.proximo, it.erros], [0, '2026-12-11', 2]);
});
test('vencidos: só até hoje, mais antigos primeiro, depois mais erros, no máximo 6', () => {
  const mk = (id, proximo, erros) => ({ id, aluno: 'a', es: id, pt: id, etapa: 0, proximo, acertos: 0, erros });
  const r = SRS.vencidos([mk('c', '2026-12-10', 0), mk('a', '2026-12-09', 0), mk('b', '2026-12-10', 3), mk('z', '2026-12-11', 9)], '2026-12-10');
  assert.deepStrictEqual(r.map((i) => i.id), ['a', 'b', 'c']);
  const muitos = Array.from({ length: 9 }, (_, k) => mk('i' + k, '2026-12-01', 0));
  assert.strictEqual(SRS.vencidos(muitos, '2026-12-10').length, 6);
});
test('idItem limpa acentos e pontuação; hojeLocal', () => {
  assert.strictEqual(SRS.idItem('v1', '¡Buenos días, señor!'), 'v1__buenos-dias-senor');
  assert.strictEqual(SRS.hojeLocal(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd professor && node --test testes/srs.test.js`
Expected: FAIL with "Cannot find module '../srs.js'"

- [ ] **Step 3: Implement `professor/srs.js`** with the interfaces above. `somarDias` parses `AAAA-MM-DD` into a local `Date(y, m-1, d)`, uses `setDate(getDate()+n)` and formats it back.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd professor && node --test testes/srs.test.js`
Expected: PASS (6 tests)

- [ ] **Step 5: Commit**

```bash
git add professor/srs.js professor/testes/srs.test.js professor/package.json
git commit -m "Professor: revisão espaçada"
```

---

### Task 2: Protocolo de resposta do professor (`protocolo.js`)

O professor responde em linhas com etiqueta. Assim a resposta pode ser lida enquanto chega: cada linha completa de fala já vai para a voz.

| Etiqueta | Formato | Significado |
|---|---|---|
| `@pt` | `@pt <texto>` | fala em português (voz pt-BR) |
| `@es` | `@es <texto>` | fala em espanhol (voz es) |
| `@vez` | `@vez <Nome>\|todos` | quem responde agora |
| `@modelo` | `@modelo <texto>` | resposta modelo (mostrada no "Passo") |
| `@certo` | `@certo <Nome> \| <espanhol>` | aluno acertou esse item |
| `@erro` | `@erro <Nome> \| <tipo> \| <o que disse> \| <forma certa> \| <explicação>` | tipo ∈ `verbo, genero, falso_amigo, vocabulario, ortografia, ordem, preposicao, pronuncia, outro` |
| `@novo` | `@novo <Nome>\|todos \| <espanhol> \| <português>` | item novo para a revisão |
| `@historia` | `@historia <texto>` | história inteira da escuta (para o ditado) |
| `@resumo` | `@resumo <texto>` | resumo da aula, com o que ficou pendente |
| `@tarefa` | `@tarefa <tipo> \| <texto>` | tipo ∈ `serie, musica, ditado, producao` |
| `@avanca` | `@avanca <Nome> \| sim\|nao` | se o aluno dominou a unidade |
| `@nivel` | `@nivel <Nome> \| <unidadeId>` | resultado do diagnóstico |
| `@checagem` | `@checagem <Nome> \| passou\|reforcar \| <comentário>` | resultado da checagem de nível |
| `@fim` | `@fim` | fim do bloco |

**Files:**
- Create: `professor/protocolo.js`
- Create: `professor/testes/protocolo.test.js`

**Interfaces:**
- Produces (global `Protocolo`):
  - `TIPOS_ERRO = ['verbo', 'genero', 'falso_amigo', 'vocabulario', 'ortografia', 'ordem', 'preposicao', 'pronuncia', 'outro']`
  - `lerResposta(texto: string, alunos: {id, nome}[]) -> Resposta`, onde `Resposta = {falas: {idioma: 'pt-BR'|'es', texto}[], vez: alunoId|'todos'|null, espera: boolean, modelo: string, certos: {aluno, es}[], erros: {aluno, tipo, disse, certo, nota}[], novos: {aluno: alunoId|'todos', es, pt}[], historia: string, resumo: string, tarefa: {tipo, texto}|null, avanca: {[alunoId]: boolean}, nivel: {[alunoId]: string}, checagem: {[alunoId]: {resultado: 'passou'|'reforcar', comentario}}, fim: boolean}`
  - `falasCompletas(textoParcial: string) -> {idioma, texto}[]`: as falas só das linhas já terminadas em `\n`, para a voz em streaming
- Rules:
  - Names match `nome` ignoring case and accents. A line with an unknown name is ignored, except `@vez`, which becomes `null`.
  - A line with an unknown `@etiqueta` is ignored.
  - A line without an etiqueta continues the previous fala, or becomes a new `@pt` fala if none came before.
  - Strip `*`, `_`, `#` and backticks from falas.
  - `espera = !fim`.
  - A `@erro` tipo outside `TIPOS_ERRO` becomes `outro`. A `@tarefa` tipo outside the four becomes `producao`. Several `@tarefa` lines: the last wins.

- [ ] **Step 1: Write the failing test** `professor/testes/protocolo.test.js`

```js
const test = require('node:test'); const assert = require('node:assert');
const P = require('../protocolo.js');
const AL = [{ id: 'v', nome: 'Victor' }, { id: 'm', nome: 'Márcia' }];
test('lê falas e vez', () => {
  const r = P.lerResposta('@pt Vamos lá.\n@es ¿Qué tal, Victor?\n@vez victor', AL);
  assert.deepStrictEqual(r.falas, [{ idioma: 'pt-BR', texto: 'Vamos lá.' }, { idioma: 'es', texto: '¿Qué tal, Victor?' }]);
  assert.deepStrictEqual([r.vez, r.espera, r.fim], ['v', true, false]);
});
test('avaliações com nome sem acento e tipo desconhecido', () => {
  const r = P.lerResposta('@certo Marcia | buenos días\n@erro Victor | tempo | tengo hambre | tenemos hambre | nós = tenemos\n@novo todos | el móvil | o celular', AL);
  assert.deepStrictEqual(r.certos, [{ aluno: 'm', es: 'buenos días' }]);
  assert.deepStrictEqual(r.erros, [{ aluno: 'v', tipo: 'outro', disse: 'tengo hambre', certo: 'tenemos hambre', nota: 'nós = tenemos' }]);
  assert.deepStrictEqual(r.novos, [{ aluno: 'todos', es: 'el móvil', pt: 'o celular' }]);
});
test('nome desconhecido é ignorado', () => {
  const r = P.lerResposta('@certo Pedro | hola\n@vez Pedro', AL);
  assert.deepStrictEqual([r.certos, r.vez], [[], null]);
});
test('etiqueta desconhecida é ignorada', () => {
  const r = P.lerResposta('@espera sim\n@es Hola.', AL);
  assert.deepStrictEqual(r.falas, [{ idioma: 'es', texto: 'Hola.' }]);
});
test('resposta sem etiquetas vira fala em português', () => {
  const r = P.lerResposta('**Muito bem!** Agora\nvamos para a próxima.', AL);
  assert.deepStrictEqual(r.falas, [{ idioma: 'pt-BR', texto: 'Muito bem! Agora vamos para a próxima.' }]);
  assert.deepStrictEqual([r.vez, r.espera], [null, true]);
});
test('fechamento', () => {
  const r = P.lerResposta('@resumo Hoje: saludos.\n@tarefa serie | Ver 15 min de Valeria\n@avanca Victor | sim\n@avanca Márcia | nao\n@fim', AL);
  assert.deepStrictEqual([r.resumo, r.tarefa, r.avanca, r.fim, r.espera], ['Hoje: saludos.', { tipo: 'serie', texto: 'Ver 15 min de Valeria' }, { v: true, m: false }, true, false]);
});
test('diagnóstico e checagem', () => {
  const r = P.lerResposta('@nivel Victor | a1-05\n@checagem Márcia | passou | falou bem', AL);
  assert.deepStrictEqual([r.nivel, r.checagem], [{ v: 'a1-05' }, { m: { resultado: 'passou', comentario: 'falou bem' } }]);
});
test('falasCompletas só pega linhas terminadas', () => {
  assert.deepStrictEqual(P.falasCompletas('@pt Olá.\n@es ¿Qué'), [{ idioma: 'pt-BR', texto: 'Olá.' }]);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd professor && node --test testes/protocolo.test.js`
Expected: FAIL with "Cannot find module '../protocolo.js'"

- [ ] **Step 3: Implement `professor/protocolo.js`** with the interfaces and rules above. Split each line at the first space after the etiqueta, and the fields at `|` with the spaces around trimmed.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd professor && node --test testes/protocolo.test.js`
Expected: PASS (8 tests)

- [ ] **Step 5: Commit**

```bash
git add professor/protocolo.js professor/testes/protocolo.test.js
git commit -m "Professor: protocolo de resposta"
```

---

### Task 3: Programa A1–B2 (`programa.js`)

**Files:**
- Create: `professor/programa.js`
- Create: `professor/testes/programa.test.js`

**Interfaces:**
- Produces (global `Programa`):
  - `NIVEIS: {sigla: 'A1'|'A2'|'B1'|'B2', nome, unidades: Unidade[]}[]`, onde `Unidade = {id, titulo, consigo, gramatica, cena, falsosAmigos: string[]}`
  - `UNIDADES: Unidade[]` (lista plana, em ordem)
  - `unidadePorId(id) -> Unidade|null`; `posicao(id) -> number` (1 a 42; 0 se não existe); `nivelDe(id) -> 'A1'|'A2'|'B1'|'B2'|null`
  - `ultimaDoNivel(id) -> boolean`; `primeiraDoNivel(sigla) -> id|null`; `proximoNivel(sigla) -> sigla|null`
  - `proximaUnidade(id) -> id|null` (dentro do mesmo nível; `null` na última)
  - `unidadeDaAula(alunos: {unidade: string|null}[]) -> id|null`: a de menor posição entre os que têm unidade
  - `deveAvancar({sinal, acertos, tentativas, aulasNaUnidade}) -> boolean`: verdadeiro só se `sinal && aulasNaUnidade >= 2 && tentativas > 0 && acertos / tentativas >= 0.7`
  - `SERIES = {inicial: ['Paquita Salas', 'Valeria'], seguinte: ['La casa de papel', 'Élite', 'Las chicas del cable']}`; `ARTISTAS = ['Pablo Alborán', 'Alejandro Sanz', 'Amaral', 'La Oreja de Van Gogh']`

Unidades (o título fica em espanhol; "consigo", gramática e cena em português; a cena sempre se passa na Espanha). O A1 e o A2 seguem os temas de `idiomas/curso.js`:

| id | título | consigo... | gramática | cena |
|---|---|---|---|---|
| a1-01 | Saludos | cumprimentar e me despedir | tú e usted; ¿qué tal?; vale | encontro com o vizinho no portal do prédio |
| a1-02 | Presentarse | dizer nome, de onde sou e onde moro | ser, llamarse, vivir; vosotros | festa de amigos em Madri |
| a1-03 | Números y datos | dar idade, telefone e preços em euros | números 0–100; tener | trocar contatos no bar |
| a1-04 | La familia | falar da minha família | possessivos (mi, tu, su, nuestro, vuestro) | mostrar fotos da família |
| a1-05 | En el bar | pedir comida e bebida | me pone, quisiera; artigos | pedir tapas e una caña |
| a1-06 | Días y horas | dizer as horas e combinar horários | ¿qué hora es?; a las...; dias da semana | marcar um encontro |
| a1-07 | Ser y estar | descrever pessoas e estados | ser e estar; gênero e número | falar de um colega novo |
| a1-08 | Mi rutina | contar meu dia a dia | reflexivos; e>ie, o>ue | comparar rotinas |
| a1-09 | Preguntas | pedir informações | interrogativos; hay e está | perguntar na recepção |
| a1-10 | De viaje | me virar no aeroporto, hotel e transporte | ir a / en; billete | check-in no hotel |
| a1-11 | De compras | comprar roupa e comida | este, ese, aquel; me queda | loja de roupa |
| a1-12 | Por la ciudad | perguntar e explicar o caminho | imperativo de usted; todo recto | perdidos no centro |
| a2-01 | Lo que he hecho hoy | contar o que fiz hoje ou nesta semana | pretérito perfecto | fim do dia em casa |
| a2-02 | Ayer y el año pasado | contar um passado terminado | indefinido regular; ir, ser, hacer | volta das férias |
| a2-03 | Planes | fazer planos e convites | ir a + infinitivo; quedar; ¿te apetece? | planejar o fim de semana |
| a2-04 | La salud | explicar o que sinto | doler; tener que | na farmácia |
| a2-05 | El trabajo | falar do meu trabalho | estar + gerúndio; soler | conversa com um colega |
| a2-06 | Gustos | falar do que gosto e do que não gosto | gustar, encantar, preferir | escolher um plano em casal |
| a2-07 | La casa | descrever uma casa e alugar um piso | preposições de lugar; hay e está | visita a um piso |
| a2-08 | Hace frío | falar do tempo e comparar lugares | hace, está, hay com o clima; comparativos | escolher para onde viajar |
| a2-09 | Por teléfono | ligar, reservar e deixar recado | ¿diga?; pronomes lo, la, le | reservar mesa por telefone |
| a2-10 | Cuando era pequeño | descrever minha infância | pretérito imperfecto | fotos antigas |
| b1-01 | Contar historias | contar uma história com cenário e ação | indefinido e imperfecto juntos | um susto de viagem |
| b1-02 | Experiencias | falar de experiências de vida | perfecto com ya, todavía, nunca | "¿alguna vez...?" |
| b1-03 | Opinar | dar opinião, concordar e discordar | creo que / no creo que + subjuntivo | morar fora: sim ou não |
| b1-04 | Deseos y consejos | pedir, desejar e aconselhar | presente de subjuntivo | aconselhar um amigo |
| b1-05 | El futuro | prever e prometer | futuro simple; cuando + subjuntivo | nós daqui a 5 anos |
| b1-06 | Por favor | pedir favores com educação | condicional | pedir ajuda ao vizinho |
| b1-07 | Quejas | reclamar e resolver problemas | es necesario que + subjuntivo | reclamar no hotel |
| b1-08 | Noticias | contar o que os outros disseram | estilo indireto | comentar as notícias |
| b1-09 | Entrevista | falar de mim profissionalmente | llevar + gerúndio; acabar de | entrevista de emprego |
| b1-10 | Fiestas | explicar costumes e festas | se impessoal | explicar o Carnaval a um espanhol |
| b2-01 | Si yo fuera... | levantar hipóteses irreais | imperfecto de subjuntivo + condicional | se ganhássemos na loteria |
| b2-02 | Si hubiera... | falar do que poderia ter sido | pluscuamperfecto de subjuntivo | decisões da vida |
| b2-03 | Argumentar | defender um ponto de vista | sin embargo, aunque, por lo tanto | debate em casal |
| b2-04 | Formal | falar e escrever com formalidade | usted; cortesia; e-mail formal | e-mail para a imobiliária |
| b2-05 | Coloquial | entender o espanhol das ruas | molar, flipar, currar, guay, tío | conversa de bar com amigos |
| b2-06 | Series | comentar séries e filmes | subjuntivo em relativas | comentar um episódio |
| b2-07 | Negociar | negociar e chegar a acordos | si + presente / imperfecto | negociar o aluguel |
| b2-08 | Emociones | expressar emoções e reações | me alegra que, me molesta que | reagir a novidades |
| b2-09 | Sociedad | discutir temas da sociedade | passiva; se pasiva | debate sobre trabalho remoto |
| b2-10 | Contar con estilo | contar histórias com humor | todos os passados; indireto no passado | a melhor história da viagem |

`falsosAmigos`: de 1 a 3 por unidade, ligados ao tema, escolhidos destes: exquisito, embarazada, oficina, polvo, rato, salsa, borrar, latir, apellido, cena, pelado, propina, largo, presunto, rubio, taller, vaso, zurdo, exprimir, aceite, acordarse, contestar, cola, cachorro, sobrenombre, sitio, firma, despedir, ganancia, guardería, jubilación, ligar, novio, oso, pastel, pegar, prender, ratón, sótano, tirar, todavía, ultimar.

- [ ] **Step 1: Write the failing test** `professor/testes/programa.test.js`

```js
const test = require('node:test'); const assert = require('node:assert');
const G = require('../programa.js');
test('42 unidades, ids únicos, campos preenchidos', () => {
  assert.strictEqual(G.UNIDADES.length, 42);
  assert.strictEqual(new Set(G.UNIDADES.map((u) => u.id)).size, 42);
  for (const u of G.UNIDADES) {
    for (const k of ['titulo', 'consigo', 'gramatica', 'cena']) assert.ok(u[k] && u[k].trim(), `${u.id} sem ${k}`);
    assert.ok(u.falsosAmigos.length >= 1 && u.falsosAmigos.length <= 3, `${u.id} falsos amigos`);
  }
  assert.deepStrictEqual(G.NIVEIS.map((n) => [n.sigla, n.unidades.length]), [['A1', 12], ['A2', 10], ['B1', 10], ['B2', 10]]);
});
test('navegação', () => {
  assert.strictEqual(G.proximaUnidade('a1-01'), 'a1-02');
  assert.strictEqual(G.proximaUnidade('a1-12'), null);
  assert.strictEqual(G.ultimaDoNivel('a1-12'), true);
  assert.strictEqual(G.primeiraDoNivel('A2'), 'a2-01');
  assert.strictEqual(G.proximoNivel('B2'), null);
  assert.strictEqual(G.nivelDe('b1-03'), 'B1');
  assert.deepStrictEqual([G.posicao('a1-01'), G.posicao('b2-10'), G.posicao('x')], [1, 42, 0]);
});
test('unidadeDaAula pega quem está mais atrás e ignora sem unidade', () => {
  assert.strictEqual(G.unidadeDaAula([{ unidade: 'a1-05' }, { unidade: 'a1-03' }]), 'a1-03');
  assert.strictEqual(G.unidadeDaAula([{ unidade: null }, { unidade: 'a2-01' }]), 'a2-01');
  assert.strictEqual(G.unidadeDaAula([{ unidade: null }]), null);
});
test('deveAvancar', () => {
  assert.strictEqual(G.deveAvancar({ sinal: true, acertos: 7, tentativas: 10, aulasNaUnidade: 2 }), true);
  assert.strictEqual(G.deveAvancar({ sinal: true, acertos: 6, tentativas: 10, aulasNaUnidade: 5 }), false);
  assert.strictEqual(G.deveAvancar({ sinal: true, acertos: 9, tentativas: 10, aulasNaUnidade: 1 }), false);
  assert.strictEqual(G.deveAvancar({ sinal: false, acertos: 10, tentativas: 10, aulasNaUnidade: 3 }), false);
  assert.strictEqual(G.deveAvancar({ sinal: true, acertos: 0, tentativas: 0, aulasNaUnidade: 3 }), false);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd professor && node --test testes/programa.test.js`
Expected: FAIL with "Cannot find module '../programa.js'"

- [ ] **Step 3: Implement `professor/programa.js`** with the table above as data and the helpers.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd professor && node --test testes/programa.test.js`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add professor/programa.js professor/testes/programa.test.js
git commit -m "Professor: programa A1-B2"
```

---

### Task 4: Instruções para o Claude (`prompts.js`)

**Files:**
- Create: `professor/prompts.js`
- Create: `professor/testes/prompts.test.js`

**Interfaces:**
- Consumes: `Programa.unidadePorId`, `Programa.nivelDe`, `Programa.UNIDADES`, `Programa.SERIES`, `Programa.ARTISTAS`, `Protocolo.TIPOS_ERRO`
- Produces (global `Prompts`):
  - `BLOCOS = {normal: [['revisao', 4], ['nova', 6], ['escuta', 4], ['conversa', 5], ['fechamento', 1]], diagnostico: [['conversa', 15], ['fechamento', 2]], checagem: [['revisao', 3], ['conversa', 14], ['fechamento', 3]]}` (minutos)
  - `NOMES_BLOCO = {revisao: 'revisão', nova: 'coisa nova', escuta: 'escuta', conversa: 'conversa', fechamento: 'fechamento'}`
  - `instrucoes(ctx) -> string`, com `ctx = {tipo: 'normal'|'diagnostico'|'checagem', bloco: string, minutos: number, presentes: {id, nome}[], unidadeId: string|null, vencidos: {[alunoId]: {es, pt}[]}, tarefaAnterior: Tarefa|null, aprendidoHoje: {es, pt}[], tarefasRecentes: string[], checagemDe: {nome, nivel}|null}`, onde `Tarefa = {tipo, texto, feito: {[alunoId]: boolean}, producao: {[alunoId]: string}}`
  - `abrirBloco(bloco) -> string`: `[Comece o bloco: ${NOMES_BLOCO[bloco]}]`
  - `mensagemAluno(nome, texto) -> string`: `[${nome} responde]: ${texto}`
  - `mensagemAjuda(tipo, nome) -> string`, com estes textos:
    - `'nao-entendi'` → `[${nome} não entendeu: explique de outro jeito, mais simples, e pergunte de novo.]`
    - `'em-portugues'` → `[${nome} pediu: traduza para o português a sua última fala e repita a pergunta em espanhol.]`
    - `'passo'` → `[${nome} passou a vez: dê a resposta modelo sem cobrar e siga com o próximo aluno.]`
  - `AVISO_TEMPO = '[O tempo deste bloco acabou: feche o bloco nesta fala e escreva @fim.]'`
  - `tierDe(tipo) -> 'default'|'complex'`: `complex` para `diagnostico` e `checagem`, `default` para o resto. Não usar `quick`: corrigir errado é uma das falhas do projeto.

The `instrucoes` text, in Portuguese, has these parts in this order:
1. **Papel:** professor de espanhol da Espanha, dos alunos presentes por nome. Usa "vosotros" e vocabulário da Espanha (móvil, coche, ordenador, piso, vale).
2. **Método:**
   - fala com um aluno de cada vez, pelo nome, alternando; cada aluno fala ou escreve em todo bloco;
   - no máximo 3 frases por fala; pergunta mais do que explica;
   - corrige reformulando a frase certa e só explica se o erro se repetir;
   - usa o português como ponte: regras de conversão (-ção → -ción, -dade → -dad), falsos amigos e alerta de "portunhol";
   - nunca mostra a resposta antes de pedir para lembrar.
3. **Português pelo nível da unidade**, com uma destas três frases exatas: A1 (ou diagnóstico): `No A1, explique em português e pratique em espanhol.`; A2: `No A2, fale metade em português, metade em espanhol.`; B1 e B2: `Do B1 em diante, fale quase tudo em espanhol; português só se pedirem.`
4. **Protocolo:** a tabela da Task 2 em texto, mais "Cada linha começa com uma etiqueta. Sem markdown. Toda fala termina com @vez (quem responde agora) ou com @fim (fim do bloco)." Os tipos de erro vêm de `Protocolo.TIPOS_ERRO`.
5. **Instruções do bloco:**
   - **revisao:** começa pela tarefa anterior, se houver: pergunta em espanhol sobre ela, corrige a produção escrita de cada aluno (que vai no contexto) e, se alguém não fez, não cobra e segue. Depois, os itens vencidos de cada aluno, sem mostrar a resposta, marcando `@certo` e `@erro`.
   - **nova:** o ponto da unidade ("consigo", gramática, falsos amigos); frases cada vez maiores; um `@novo` por item ensinado.
   - **escuta:** história de 80 a 150 palavras no nível, com no máximo umas 5% de palavras desconhecidas, falada em `@es` e repetida inteira numa linha `@historia`; depois 2 a 3 perguntas.
   - **conversa:** a cena da unidade, cada aluno com um papel, correção na hora.
   - **fechamento:** `@resumo` (com o que ficou pendente), uma `@tarefa` e um `@avanca` por aluno presente. A tarefa varia de tipo em relação a `tarefasRecentes`; séries e artistas vêm das listas, pelo nível; a de série avisa que depende do streaming deles; a de música é no Passaporte e cita só o artista e a música, nunca a letra.
   - **diagnóstico (bloco conversa):** contém a frase exata `Converse para descobrir em que unidade cada um começa.`, mais a lista de unidades (id e título); no fechamento, um `@nivel` por aluno.
   - **checagem (bloco conversa):** conversa contra os objetivos ("consigo") do nível de `checagemDe`; no fechamento, `@checagem` para esse aluno.
6. **Contexto:**
   - unidade (id, título, "consigo", gramática, cena, falsos amigos);
   - itens vencidos por aluno;
   - tarefa anterior, com quem marcou feito e as produções escritas;
   - o que já foi ensinado hoje;
   - minutos do bloco.

- [ ] **Step 1: Write the failing test** `professor/testes/prompts.test.js`

```js
const test = require('node:test'); const assert = require('node:assert');
global.Programa = require('../programa.js'); global.Protocolo = require('../protocolo.js');
const Pr = require('../prompts.js');
const base = { tipo: 'normal', bloco: 'revisao', minutos: 4, presentes: [{ id: 'v', nome: 'Victor' }, { id: 'm', nome: 'Márcia' }],
  unidadeId: 'a1-05', vencidos: { v: [{ es: 'una caña', pt: 'um chope' }], m: [] },
  tarefaAnterior: { tipo: 'producao', texto: 'Escrevam 3 frases', feito: { v: true, m: false }, producao: { v: 'Yo como en el bar.' } },
  aprendidoHoje: [], tarefasRecentes: [], checagemDe: null };
test('papel, Espanha, alunos, protocolo, contexto', () => {
  const t = Pr.instrucoes(base);
  for (const s of ['Victor', 'Márcia', 'Espanha', 'vosotros', '@vez', '@fim', 'Sem markdown', 'una caña', 'Escrevam 3 frases', 'Yo como en el bar.', 'En el bar', 'pronuncia']) assert.ok(t.includes(s), s);
});
test('português pelo nível', () => {
  assert.ok(Pr.instrucoes(base).includes('No A1, explique em português e pratique em espanhol.'));
  assert.ok(Pr.instrucoes({ ...base, unidadeId: 'a2-03' }).includes('No A2, fale metade em português, metade em espanhol.'));
  assert.ok(Pr.instrucoes({ ...base, unidadeId: 'b2-01' }).includes('Do B1 em diante, fale quase tudo em espanhol'));
});
test('escuta pede história e @historia', () => {
  const t = Pr.instrucoes({ ...base, bloco: 'escuta' });
  assert.ok(t.includes('@historia') && t.includes('80 a 150 palavras') && t.includes('5%'));
});
test('fechamento pede tarefa, avanço e cita séries', () => {
  const t = Pr.instrucoes({ ...base, bloco: 'fechamento', tarefasRecentes: ['serie'] });
  for (const s of ['@tarefa', '@avanca', '@resumo', 'Paquita Salas', 'Pablo Alborán']) assert.ok(t.includes(s), s);
});
test('diagnóstico', () => {
  const t = Pr.instrucoes({ ...base, tipo: 'diagnostico', bloco: 'conversa', unidadeId: null, minutos: 15 });
  assert.ok(t.includes('Converse para descobrir em que unidade cada um começa.') && t.includes('a2-01'));
});
test('mensagens', () => {
  assert.strictEqual(Pr.mensagemAluno('Victor', 'hola'), '[Victor responde]: hola');
  assert.strictEqual(Pr.abrirBloco('nova'), '[Comece o bloco: coisa nova]');
  assert.strictEqual(Pr.BLOCOS.normal.reduce((s, b) => s + b[1], 0), 20);
  assert.deepStrictEqual([Pr.tierDe('diagnostico'), Pr.tierDe('normal')], ['complex', 'default']);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd professor && node --test testes/prompts.test.js`
Expected: FAIL with "Cannot find module '../prompts.js'"

- [ ] **Step 3: Implement `professor/prompts.js`** following the parts above.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd professor && node --test testes/prompts.test.js`
Expected: PASS (6 tests)

- [ ] **Step 5: Commit**

```bash
git add professor/prompts.js professor/testes/prompts.test.js
git commit -m "Professor: instruções para o Claude"
```

---

### Task 5: Dados no `db` (`dados.js`)

**Files:**
- Create: `professor/dados.js`
- Create: `professor/testes/db-falso.js` (fake db; Task 8 loads it in the browser too)
- Create: `professor/testes/dados.test.js`

**Interfaces:**
- Produces (global `Dados`):
  - `criarDados(db, {prazoMs = 10000, raiz = 'professor'} = {}) -> Repositorio`
  - Documentos:
    - `professor/turma`: `{alunos: [{id, nome}], voz: 'buttery'|'airy'|'glassy'|'rounded'|null, velocidade: number, vozNavegador: boolean, criado}`. Os ids dos alunos são `aluno1` e `aluno2`, fixos, para o nome poder mudar.
    - `professor/turma/alunos/<id>`: `Aluno = {id, nome, unidade: string|null, aulasNaUnidade, checagemPendente: null|'A1'|'A2'|'B1'|'B2', concluido: boolean, erros: {[tipo]: number}, aulas: number, dias: string[] (últimos 60), checagens: {nivel, resultado, comentario, data}[]}`
    - `professor/turma/itens/<Item.id>`: o `Item` da Task 1
    - `professor/turma/aulas/<AAAA-MM-DD>`: `{data, tipo, presentes: string[], unidade, terminada: boolean, estado: object|null (Aula.serializar(), null depois de terminada), resumo, erros, novos, tarefa: Tarefa|null, historia}`, com `Tarefa` como na Task 4
  - `Repositorio`:
    - `lerTurma()`, `lerAluno(id)`, `lerAula(data)`: resolvem o documento (uma cópia editável) ou `null`. `null` só quando o snapshot não existe e `metadata.fromCache === false`; não existindo e vindo do cache, rejeitam com `{code: 'sem-certeza'}`. Depois de `prazoMs`, rejeitam com `{code: 'prazo'}`.
    - `salvarTurma(t)`, `salvarAluno(a)`, `salvarItem(i)`, `salvarAula(a)`: `set` do documento inteiro
    - `lerItens(alunoId) -> Promise<Item[]>`: `collection('professor/turma/itens').where('aluno', '==', alunoId)`
    - `ultimasAulas(n) -> Promise<aula[]>`: `orderBy('data', 'desc').limit(n)`
  - Writes: one at a time per document (a write waits for the previous one to the same path).
- `testes/db-falso.js` exports `criarDbFalso({atrasoMs = 0, atrasoEscrita = null, vazioDoCache = false} = {})` (`atrasoEscrita(n)` gives the delay of the n-th write, from 1). It works as a CommonJS module and as a browser script (`window.criarDbFalso`). It implements:
  - `doc(path).get/set/update/delete`, `collection(path).doc(id)`, `.where(campo, '==', v)`, `.orderBy(campo, 'desc'|'asc')`, `.limit(n)` and `.get()`;
  - snapshots `{exists, data(), metadata: {fromCache}}`, where `data()` returns a frozen copy, and `{docs}`;
  - `.dump()`, with everything saved, by path.

- [ ] **Step 1: Write the failing test** `professor/testes/dados.test.js`

```js
const test = require('node:test'); const assert = require('node:assert');
const { criarDbFalso } = require('./db-falso.js');
const D = require('../dados.js');
test('turma vazia lida do servidor é null', async () => {
  assert.strictEqual(await D.criarDados(criarDbFalso()).lerTurma(), null);
});
test('sem certeza: vazio vindo do cache rejeita', async () => {
  const r = D.criarDados(criarDbFalso({ vazioDoCache: true }));
  await assert.rejects(r.lerTurma(), { code: 'sem-certeza' });
  await assert.rejects(r.lerAula('2026-12-10'), { code: 'sem-certeza' });
});
test('prazo de leitura', async () => {
  await assert.rejects(D.criarDados(criarDbFalso({ atrasoMs: 50 }), { prazoMs: 10 }).lerTurma(), { code: 'prazo' });
});
test('documento lido é editável e caminhos ficam sob professor/', async () => {
  const db = criarDbFalso(); const r = D.criarDados(db);
  await r.salvarTurma({ alunos: [{ id: 'aluno1', nome: 'Victor' }] });
  const t = await r.lerTurma(); t.alunos.push({ id: 'aluno2', nome: 'X' });
  assert.ok('professor/turma' in db.dump());
});
test('itens por aluno e últimas aulas', async () => {
  const db = criarDbFalso(); const r = D.criarDados(db);
  await r.salvarItem({ id: 'v__hola', aluno: 'v', es: 'hola', pt: 'oi', etapa: 0, proximo: '2026-12-11', acertos: 0, erros: 0 });
  await r.salvarItem({ id: 'm__hola', aluno: 'm', es: 'hola', pt: 'oi', etapa: 0, proximo: '2026-12-11', acertos: 0, erros: 0 });
  assert.deepStrictEqual((await r.lerItens('v')).map((i) => i.id), ['v__hola']);
  await r.salvarAula({ data: '2026-12-09', terminada: true }); await r.salvarAula({ data: '2026-12-10', terminada: false });
  assert.deepStrictEqual((await r.ultimasAulas(2)).map((a) => a.data), ['2026-12-10', '2026-12-09']);
  assert.ok('professor/turma/aulas/2026-12-10' in db.dump());
});
test('escritas no mesmo documento saem em ordem', async () => {
  const db = criarDbFalso({ atrasoEscrita: (n) => (n === 1 ? 20 : 1) }); const r = D.criarDados(db);
  await Promise.all([r.salvarAluno({ id: 'v', aulas: 1 }), r.salvarAluno({ id: 'v', aulas: 2 })]);
  assert.strictEqual(db.dump()['professor/turma/alunos/v'].aulas, 2);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd professor && node --test testes/dados.test.js`
Expected: FAIL with "Cannot find module '../dados.js'"

- [ ] **Step 3: Implement `professor/testes/db-falso.js` and `professor/dados.js`** with the interfaces above. The deadline is `Promise.race` with a timer that is cleared when the read answers.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd professor && node --test testes/dados.test.js`
Expected: PASS (6 tests)

- [ ] **Step 5: Commit**

```bash
git add professor/dados.js professor/testes/db-falso.js professor/testes/dados.test.js
git commit -m "Professor: dados no db"
```

---

### Task 6: Controle da aula e consolidação (`aula.js`)

**Files:**
- Create: `professor/aula.js`
- Create: `professor/testes/aula.test.js`

**Interfaces:**
- Consumes: `Prompts.*` (Task 4), `Protocolo.lerResposta`, `SRS.novoItem`, `SRS.agendar`, `SRS.idItem`, `Programa.*`
- Produces (global `AulaMod`):
  - `class Aula`:
    - `constructor(ctx, deps)`:
      - `ctx = {tipo, data, presentes: {id, nome}[], unidadeId, vencidos, tarefaAnterior, tarefasRecentes, checagemDe}` (os campos de `instrucoes`, menos `bloco`, `minutos` e `aprendidoHoje`, que a aula preenche)
      - `deps = {perguntar(mensagens: {role, content}[], {aoTexto, tier}) -> Promise<string>, agora() -> ms}`
    - `blocos` (cópia de `Prompts.BLOCOS[tipo]`); `indice` (bloco atual); `vez` (alunoId|'todos'|null); `esperando`; `terminada`; `ultimaResposta` (a `Resposta` mais recente); `ultimoAluno` (quem respondeu por último)
    - `transcricao: {quem: 'professor'|alunoId|'sistema', texto, idioma?}[]`
    - `resultado: {certos, erros, novos, historia, resumo, tarefa: {tipo, texto}|null, avanca, nivel, checagem}`, com os campos na forma da `Resposta` da Task 2
    - `iniciarBloco({aoTexto}) -> Promise<Resposta>`
    - `responder(alunoId, texto, {aoTexto}) -> Promise<Resposta>`
    - `ajuda(tipo: 'nao-entendi'|'em-portugues'|'passo', alunoId, {aoTexto}) -> Promise<Resposta>`
    - `maisCinco()`: soma 5 minutos ao bloco atual; `segundosRestantes() -> number`
    - `serializar() -> object` (JSON puro); `static restaurar(obj, deps) -> Aula`
  - `consolidar({aula: Aula.resultado, presentes: string[], alunos: {[id]: Aluno}, itens: {[alunoId]: Item[]}, hoje, unidadeAula}) -> {alunos: {[id]: Aluno} (todos, mudados ou não), itens: Item[] (só os mudados)}`
- Behavior:
  - Each request sends `{role: 'user', content: instrucoes({...ctx, bloco, minutos, aprendidoHoje}) + '\n\n' + abrirBloco(bloco)}`, followed by this block's turns: the teacher's raw replies as `assistant`, and the students and help requests as `user`. `aprendidoHoje` comes from `resultado.novos`. `tier` comes from `Prompts.tierDe(tipo)`.
  - Every reply goes into `resultado` (lists appended; `tarefa`, `historia`, `resumo` replaced when present), its falas into `transcricao`, and `vez` and `esperando` are updated.
  - A reply with `espera` true and no `vez`: `vez` becomes the next present student after `ultimoAluno`, or the first present student if nobody answered yet.
  - When `fim` arrives: next block; after the last block, `terminada = true`.
  - Block time counts from `iniciarBloco`. `serializar` keeps the seconds already used, and `restaurar` counts on from there.
  - When `segundosRestantes() <= 0`, the next student message gets `\n` + `AVISO_TEMPO` appended.
  - An error from `perguntar` rejects without changing anything: not `indice`, `transcricao` or the message history. So "Tentar de novo" repeats exactly the same call.
- `consolidar` rules:
  - Each item counts once per class; if an item has both `@certo` and `@erro`, the error wins.
  - `certos` → `agendar(item, true)`, only for existing items that were due (`proximo <= hoje`).
  - `erros` → item `idItem(aluno, certo)` with `es = certo` and `pt = nota`: `agendar(false)` if it exists, or `novoItem` if not; and `aluno.erros[tipo]++` for each error.
  - `novos` → `novoItem` if it does not exist yet; `todos` → one for each present student.
  - For each present student: `aulas++`, today goes into `dias` (unique, last 60), and `aulasNaUnidade++` only if `aluno.unidade === unidadeAula`. Then advancing uses `deveAvancar` with `acertos` = the number of that student's `@certo` lines and `tentativas` = `@certo` + `@erro` lines (counted as lines, before the once-per-item rule). If the unit is the last of the level → `checagemPendente = nivel`; otherwise → next unit with `aulasNaUnidade = 0`.
  - `checagem` → a record in `checagens` and `checagemPendente = null`. With `passou`: first unit of the next level and `aulasNaUnidade = 0`; at the end of B2, `concluido = true`. With `reforcar`: same unit, `aulasNaUnidade = 0`.
  - `nivel` (diagnóstico) → `unidade` = that id if it exists, otherwise `a1-01`; `aulasNaUnidade = 0`.
  - An absent student is not changed.

- [ ] **Step 1: Write the failing test** `professor/testes/aula.test.js`

```js
const test = require('node:test'); const assert = require('node:assert');
Object.assign(global, { Programa: require('../programa.js'), Protocolo: require('../protocolo.js'), SRS: require('../srs.js') });
global.Prompts = require('../prompts.js');
const { Aula, consolidar } = require('../aula.js');
const P2 = [{ id: 'v', nome: 'Victor' }, { id: 'm', nome: 'Márcia' }];
const ctx = { tipo: 'normal', data: '2026-12-10', presentes: P2, unidadeId: 'a1-01', vencidos: { v: [], m: [] }, tarefaAnterior: null, tarefasRecentes: [], checagemDe: null };
const roteiro = (respostas) => { const chamadas = []; return { chamadas, perguntar: async (msgs) => { chamadas.push(msgs); const r = respostas.shift(); if (r instanceof Error) throw r; return r; } }; };
const alunoBase = (id, unidade, extra = {}) => ({ id, nome: id, unidade, aulasNaUnidade: 0, checagemPendente: null, concluido: false, erros: {}, aulas: 0, dias: [], checagens: [], ...extra });
const vazio = { certos: [], erros: [], novos: [], avanca: {}, nivel: {}, checagem: {} };
test('bloco abre, aluno responde, fim passa de bloco', async () => {
  const r = roteiro(['@es ¡Hola! ¿Qué tal?\n@vez Victor', '@certo Victor | ¿qué tal?\n@es ¡Muy bien!\n@fim']);
  const a = new Aula(ctx, { perguntar: r.perguntar, agora: () => 0 });
  await a.iniciarBloco({}); assert.strictEqual(a.vez, 'v');
  await a.responder('v', 'Bien, ¿y tú?', {});
  assert.strictEqual(a.indice, 1);
  assert.deepStrictEqual(r.chamadas[1].slice(-1)[0], { role: 'user', content: '[Victor responde]: Bien, ¿y tú?' });
  assert.deepStrictEqual(r.chamadas[1][1], { role: 'assistant', content: '@es ¡Hola! ¿Qué tal?\n@vez Victor' });
  assert.deepStrictEqual(a.resultado.certos, [{ aluno: 'v', es: '¿qué tal?' }]);
});
test('resposta sem vez alterna para o outro aluno', async () => {
  const r = roteiro(['@es Hola.\n@vez Victor', '@es Muy bien. Y ahora...']);
  const a = new Aula(ctx, { perguntar: r.perguntar, agora: () => 0 });
  await a.iniciarBloco({}); await a.responder('v', 'hola', {});
  assert.deepStrictEqual([a.vez, a.esperando], ['m', true]);
});
test('tempo acabou anexa aviso; +5 minutos', async () => {
  let t = 0; const r = roteiro(['@es Hola.\n@vez Victor', '@fim']);
  const a = new Aula(ctx, { perguntar: r.perguntar, agora: () => t });
  await a.iniciarBloco({}); assert.strictEqual(a.segundosRestantes(), 240);
  a.maisCinco(); assert.strictEqual(a.segundosRestantes(), 540);
  t = 9 * 60 * 1000 + 1;
  await a.responder('v', 'hola', {});
  assert.ok(r.chamadas[1].slice(-1)[0].content.endsWith(Prompts.AVISO_TEMPO));
});
test('erro mantém estado e permite tentar de novo', async () => {
  const e = Object.assign(new Error('limite'), { code: 'rate_limited' });
  const r = roteiro(['@es Hola.\n@vez Victor', e, '@es Bien.\n@vez Márcia']);
  const a = new Aula(ctx, { perguntar: r.perguntar, agora: () => 0 });
  await a.iniciarBloco({});
  const antes = JSON.stringify(a.serializar());
  await assert.rejects(a.responder('v', 'hola', {}), { code: 'rate_limited' });
  assert.strictEqual(JSON.stringify(a.serializar()), antes);
  await a.responder('v', 'hola', {}); assert.strictEqual(a.vez, 'm');
  assert.deepStrictEqual(r.chamadas[1], r.chamadas[2]);
});
test('serializar/restaurar continua no mesmo bloco e com o tempo usado', async () => {
  let t = 0; const r = roteiro(['@es Hola.\n@vez Victor', '@fim', '@es Nuevo bloque.\n@vez Márcia']);
  const a = new Aula(ctx, { perguntar: r.perguntar, agora: () => t });
  await a.iniciarBloco({}); t = 60000;
  const b = Aula.restaurar(JSON.parse(JSON.stringify(a.serializar())), { perguntar: r.perguntar, agora: () => 500000 });
  assert.deepStrictEqual([b.indice, b.vez, b.segundosRestantes(), b.transcricao.length], [0, 'v', 180, 1]);
  await b.responder('v', 'hola', {}); assert.strictEqual(b.indice, 1);
  await b.iniciarBloco({}); assert.strictEqual(b.vez, 'm');
});
test('consolidar com um ausente', () => {
  const alunos = { v: alunoBase('v', 'a1-01', { aulasNaUnidade: 1, aulas: 3 }), m: alunoBase('m', 'a1-02', { aulas: 2 }) };
  const itens = { v: [{ id: 'v__hola', aluno: 'v', es: 'hola', pt: 'oi', etapa: 1, proximo: '2026-12-10', acertos: 1, erros: 0 }], m: [] };
  const res = { ...vazio, certos: Array(7).fill({ aluno: 'v', es: 'hola' }), erros: [{ aluno: 'v', tipo: 'verbo', disse: 'tengo', certo: 'tenemos', nota: 'nós' }], novos: [{ aluno: 'todos', es: 'vale', pt: 'ok' }], avanca: { v: true } };
  const out = consolidar({ aula: res, presentes: ['v'], alunos, itens, hoje: '2026-12-10', unidadeAula: 'a1-01' });
  assert.deepStrictEqual([out.alunos.v.unidade, out.alunos.v.aulasNaUnidade, out.alunos.v.aulas, out.alunos.v.erros.verbo, out.alunos.v.dias], ['a1-02', 0, 4, 1, ['2026-12-10']]);
  assert.deepStrictEqual(out.alunos.m, alunos.m);
  assert.ok(out.itens.every((i) => i.aluno === 'v'));
  assert.deepStrictEqual(out.itens.find((i) => i.id === 'v__hola').etapa, 2);
  assert.ok(out.itens.some((i) => i.id === 'v__tenemos' && i.etapa === 0 && i.proximo === '2026-12-11'));
  assert.ok(out.itens.some((i) => i.id === 'v__vale'));
});
test('última unidade do nível vira checagem; checagem aprovada passa de nível', () => {
  const base = alunoBase('v', 'a1-12', { aulasNaUnidade: 2, aulas: 9 });
  const a = consolidar({ aula: { ...vazio, certos: Array(8).fill({ aluno: 'v', es: 'x' }), avanca: { v: true } }, presentes: ['v'], alunos: { v: base }, itens: { v: [] }, hoje: '2026-12-10', unidadeAula: 'a1-12' }).alunos.v;
  assert.deepStrictEqual([a.unidade, a.checagemPendente], ['a1-12', 'A1']);
  const b = consolidar({ aula: { ...vazio, checagem: { v: { resultado: 'passou', comentario: '' } } }, presentes: ['v'], alunos: { v: a }, itens: { v: [] }, hoje: '2026-12-11', unidadeAula: 'a1-12' }).alunos.v;
  assert.deepStrictEqual([b.unidade, b.checagemPendente, b.checagens.length, b.aulasNaUnidade], ['a2-01', null, 1, 0]);
});
test('diagnóstico define a unidade', () => {
  const out = consolidar({ aula: { ...vazio, nivel: { v: 'a1-05', m: 'zz-99' } }, presentes: ['v', 'm'], alunos: { v: alunoBase('v', null), m: alunoBase('m', null) }, itens: { v: [], m: [] }, hoje: '2026-12-10', unidadeAula: null });
  assert.deepStrictEqual([out.alunos.v.unidade, out.alunos.m.unidade, out.alunos.v.aulas], ['a1-05', 'a1-01', 1]);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd professor && node --test testes/aula.test.js`
Expected: FAIL with "Cannot find module '../aula.js'"

- [ ] **Step 3: Implement `professor/aula.js`** with the interfaces and behavior above.

- [ ] **Step 4: Run all unit tests**

Run: `cd professor && node --test testes/`
Expected: PASS (all Task 1–6 tests)

- [ ] **Step 5: Commit**

```bash
git add professor/aula.js professor/testes/aula.test.js
git commit -m "Professor: controle da aula e consolidação"
```

---

### Task 7: Plataforma (`plataforma.js`) e ditado (`ditado.js`)

**Files:**
- Create: `professor/plataforma.js`
- Create: `professor/ditado.js`
- Create: `professor/testes/plataforma.test.js`

**Interfaces:**
- Produces (global `Plataforma`):
  - `dividirFala(texto, max = 2000) -> string[]`: pure; cuts at sentence ends (`. ! ? …`), and at spaces when a sentence alone is longer than `max`
  - `criarPlataforma(claude = window.claude) -> Promise<Plat>`: resolves `sample`, `tts`, `dictation`, `db`, `desktop` once each, in parallel, each with a 10 s deadline (missing or late → `null`)
  - `Plat.tem = {professor, vozClaude, microfone, dados}` (booleans, from `sample`, `tts`, `dictation`, `db`)
  - `Plat.perguntar(mensagens, {aoTexto, tier}) -> Promise<string>`: `sample(mensagens, {onText: ({text}) => aoTexto && aoTexto(text), modelTier: tier, cache: false})` and resolves `.text`. A rejection is re-thrown as `{code}` with `code` ∈ `rate_limited`, `not_granted`, `erro` (anything else becomes `erro`).
  - `Plat.falar(falas: {idioma, texto}[], {voz, velocidade, navegador}) -> Promise<void>`:
    - with `tts` and `!navegador`: `tts.speak(linhas)`, one line per piece of `dividirFala`, as `{text, language: idioma === 'es' ? 'es' : 'pt-BR', voice: voz || undefined, rate: velocidade}`;
    - otherwise: `speechSynthesis`, with `lang` `es-ES` or `pt-BR` (picking a voice whose `lang` starts with it, if any) and `rate`;
    - with neither, it resolves right away.
    - A `tts` rejection with `not_granted` turns `vozClaude` off for the session and speaks with the browser; any other rejection resolves quietly (the text is on screen).
  - `Plat.adicionarFala(fala, opcoes)`: the same, appended to what is playing (`tts.add(linhas)` or the browser queue); used while the reply streams
  - `Plat.pararFala()`
  - `Plat.ouvir({aoParcial, aoFinal, aoEstado}) -> Promise<void>`: calls `dictation.start()` first, without awaiting anything before it; the handlers are registered once; a `not_granted` rejection turns `microfone` off
  - `Plat.pararOuvir() -> Promise<void>`: `await dictation.stop()` if listening
  - `Plat.desktop() -> Promise<'available'|'installed'|null>` (`desktop?.install?.state()`); `Plat.instalar()` (`install.request()`)
  - `Plat.db` (the `db` namespace or `null`)
- Produces (global `Ditado`): `linhaDigitavel(el, texto, {proporcao, aoTerminar, rotulo}) -> {foco(), pularTudo()}` and `chaveP(w)`, copied from `idiomas/app.js` (lines 46–56 and 353–413), with a comment pointing to the source. The Passaporte is not changed (spec: "O Passaporte continua como está").

- [ ] **Step 1: Write the failing test** `professor/testes/plataforma.test.js`

```js
const test = require('node:test'); const assert = require('node:assert');
const Pl = require('../plataforma.js');
test('dividirFala respeita 2000 e corta em fim de frase', () => {
  const partes = Pl.dividirFala('Hola, ¿qué tal estáis hoy? '.repeat(150));
  assert.ok(partes.length >= 2 && partes.every((p) => p.length <= 2000));
  assert.ok(partes.every((p) => /[?.!…]$/.test(p.trim())));
  assert.deepStrictEqual(Pl.dividirFala('curta'), ['curta']);
});
test('criarPlataforma sem claude: tudo desligado', async () => {
  const p = await Pl.criarPlataforma(null);
  assert.deepStrictEqual(p.tem, { professor: false, vozClaude: false, microfone: false, dados: false });
});
test('perguntar repassa streaming e código de erro', async () => {
  const sample = async (m, o) => { o.onText({ text: '@pt Oi' }); return { text: '@pt Oi\n', truncated: false }; };
  const p = await Pl.criarPlataforma({ use: async (n) => (n === 'sample' ? sample : null) });
  let visto = ''; assert.strictEqual(await p.perguntar([{ role: 'user', content: 'x' }], { aoTexto: (t) => { visto = t; } }), '@pt Oi\n');
  assert.strictEqual(visto, '@pt Oi');
  const ruim = await Pl.criarPlataforma({ use: async (n) => (n === 'sample' ? async () => { throw { code: 'rate_limited' }; } : null) });
  await assert.rejects(ruim.perguntar([], {}), { code: 'rate_limited' });
});
test('falar manda linhas com idioma, voz e ritmo', async () => {
  const ditas = []; const tts = { speak: async (l) => { ditas.push(l); }, add: async () => {}, stop() {}, onState() {} };
  const p = await Pl.criarPlataforma({ use: async (n) => (n === 'tts' ? tts : null) });
  await p.falar([{ idioma: 'es', texto: 'Hola.' }, { idioma: 'pt-BR', texto: 'Oi.' }], { voz: 'airy', velocidade: 0.9, navegador: false });
  assert.deepStrictEqual(ditas[0], [{ text: 'Hola.', language: 'es', voice: 'airy', rate: 0.9 }, { text: 'Oi.', language: 'pt-BR', voice: 'airy', rate: 0.9 }]);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd professor && node --test testes/plataforma.test.js`
Expected: FAIL with "Cannot find module '../plataforma.js'"

- [ ] **Step 3: Implement `professor/plataforma.js` and `professor/ditado.js`** with the interfaces above.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd professor && node --test testes/`
Expected: PASS (all unit tests)

- [ ] **Step 5: Commit**

```bash
git add professor/plataforma.js professor/ditado.js professor/testes/plataforma.test.js
git commit -m "Professor: plataforma (Claude, voz, microfone) e ditado"
```

---

### Task 8: Telas da aula (`index.html`, `style.css`, `app.js`) e e2e da aula

**Files:**
- Create: `professor/index.html`: `<title>Professor de Espanhol</title>`, viewport, Google Fonts (Baloo 2 e Nunito), `style.css`, scripts nesta ordem: `srs.js`, `protocolo.js`, `programa.js`, `prompts.js`, `dados.js`, `aula.js`, `plataforma.js`, `ditado.js`, `app.js`
- Create: `professor/style.css`: comentário de cinco linhas no topo (VOICE, IDEA, PICTURE, COLOUR and TYPE, LAYOUT); claro e escuro
- Create: `professor/app.js`
- Create: `professor/testes/claude-falso.js`
- Create: `professor/testes/e2e.js`

**Interfaces:**
- Consumes: everything from Tasks 1–7.
- `testes/claude-falso.js` (browser script, loaded before the page with `addInitScript`, after `db-falso.js`):
  - `window.claude = {use}` with fakes for `sample`, `tts`, `dictation`, `db` (`criarDbFalso()`, kept in `sessionStorage` so it survives a reload), `user` and `desktop` (`install.state()` → `'available'`).
  - The fake `sample` takes the next item of `window.__roteiro`: a string, or `{partes: string[]}`, which it sends through `onText` one piece at a time, 50 ms apart. It records every input in `window.__chamadas`. If `window.__falhar` is set, it rejects with that `code` once and clears it.
  - The fake `tts` records each `speak`/`add` line in `window.__falas`, with `Date.now()`.
  - The fake `dictation` exposes `window.__ditar(texto)`, which fires `onFinal({text})`.
- Screens (`#tela` changes by state; every text from data goes in with `textContent`):
  - **carregando**
  - **sem professor** (`tem.professor` false): "Este app precisa ser aberto dentro do Claude, no computador (Chrome ou app do Claude)."
  - **sem dados** (`tem.dados` false, or a `prazo`/`sem-certeza` read): "Não consegui ler os dados das aulas." with "Tentar de novo" (it reads again; it never writes).
  - **configurar** (`lerTurma()` → `null`): names of the two students (`aluno1`, `aluno2`), teacher voice (the 4 voices plus "Voz do navegador") with a "Testar voz" button that speaks `¡Hola! Soy vuestro profesor de español.` in that voice, and speed (0,8 / 1 / 1,2). "Salvar" writes `professor/turma` and the two `alunos/<id>` with `unidade: null`. Nothing is written before "Salvar".
  - **início**:
    - greeting with the students' names;
    - "Quem está na aula hoje?": one checkbox per student, both checked;
    - "Começar a aula de hoje", or "Continuar a aula de hoje" if `aulas/<hoje>` exists with `terminada === false`;
    - links to Progresso and Ajustes; "Instalar como app" when `desktop()` is `'available'`;
    - (the homework card comes in Task 9).
  - **Starting a class** (click on "Começar"):
    - type: `diagnostico` if any present student has `unidade === null`; else `checagem` if any has `checagemPendente` (`checagemDe` = that student's name and level); else `normal`;
    - `unidadeId = Programa.unidadeDaAula(presentes)`;
    - `vencidos` = `SRS.vencidos(lerItens(id), hoje)` per present student;
    - from `ultimasAulas(4)`: `tarefaAnterior` = the `tarefa` of the most recent class before today; `tarefasRecentes` = the tipos of the last 3 tarefas;
    - write `aulas/<hoje>` (`terminada: false`, `estado`), then `iniciarBloco`.
  - **aula**:
    - top: block name (`NOMES_BLOCO`), time left (mm:ss, every second), "+5 minutos", "Sair" (saves and goes back to início);
    - transcript: teacher bubbles (one per fala, Spanish ones marked "ES") and student bubbles;
    - "Vez de: <Nome>" (or "Vez de: todos");
    - text box, mic button (only with `tem.microfone`; disabled while the teacher talks or thinks; partial text shows in the box, final text is appended to it, and it stays editable), "Enviar" (disabled while the box is empty or the teacher is thinking; Enter sends; it awaits `pararOuvir()` before sending);
    - while the reply streams, `aoTexto(texto)` → `Protocolo.falasCompletas(texto)`: each fala beyond the ones already handled goes to `Plat.adicionarFala` and to the transcript; when the reply ends, the remaining falas from `lerResposta` too;
    - help buttons: "Repete" (speaks `ultimaResposta.falas` again), "Mais devagar" (the same at 0,75), "Não entendi", "Em português", "Passo" (shows `ultimaResposta.modelo` as a "sistema" bubble when there is one, then sends the help);
    - when a reply has `fim` and the class goes on, the next block starts right away; when `terminada`, go to **fim** (Task 9);
    - `rate_limited` or `erro`: a band "O professor precisa de um minuto." with "Tentar de novo", which repeats the same call; `not_granted`: "Sem permissão para o professor falar com o Claude. Permita e recarregue a página.";
    - save `aulas/<hoje>` (with `estado`) after every reply.

- [ ] **Step 1: Write the e2e test** `professor/testes/e2e.js`
  - Serves `professor/` with `python3 -m http.server 8790` and stops it at the end.
  - `page.addInitScript({path: 'testes/db-falso.js'})`, then `page.addInitScript({path: 'testes/claude-falso.js'})`, and `page.clock.install({time: new Date('2026-12-10T19:00:00')})`.
  - Prints `✓`/`x` per check, then "TUDO CERTO" or exits with code 1. Checks:
    1. With an empty db, configurar appears and nothing under `professor/` is written; after filling "Victor" and "Márcia" and "Salvar", `professor/turma` has `aluno1` Victor and `aluno2` Márcia.
    2. Início shows "Quem está na aula hoje?" with both checked and "Começar a aula de hoje".
    3. Começar: the first sample input contains `Converse para descobrir em que unidade cada um começa.` (type `diagnostico`).
    4. The first reply is `{partes: ['@pt <b>Olá</b>\n', '@es ¿Qué tal?\n@vez Victor']}`: the first fala reaches `__falas` before the second piece is sent; the bubble shows `<b>Olá</b>` literally; "Vez de: Victor" appears.
    5. **Ditado editável**: `__ditar('ola que tal')` → the box holds `ola que tal` and can be edited; after clearing it, "Enviar" is disabled.
    6. **Limite de uso**: `__falhar = 'rate_limited'`, then send → the band "O professor precisa de um minuto." appears; "Tentar de novo" makes a call equal to the failed one and the class goes on.
    7. "Passo" with a `@modelo` in the last reply shows the model answer; "Em português" sends `[Victor pediu: traduza para o português ...]`.
    8. "+5 minutos": the timer goes up by 5:00.
    9. **Recarregar** in the middle: início shows "Continuar a aula de hoje"; it returns to the same block with the transcript on screen.
    10. `__falhar = 'not_granted'` → the "Sem permissão..." message appears.
    11. No errors in the browser console.

- [ ] **Step 2: Run it to verify it fails**

Run: `cd professor && node testes/e2e.js`
Expected: FAIL at check 1 (no screens yet)

- [ ] **Step 3: Implement `index.html`, `style.css`, `app.js`, `testes/claude-falso.js`** with the screens above.

- [ ] **Step 4: Run all tests**

Run: `cd professor && node --test testes/ && node testes/e2e.js`
Expected: unit tests PASS; e2e prints 11 ✓ and "TUDO CERTO"

- [ ] **Step 5: Commit**

```bash
git add professor/index.html professor/style.css professor/app.js professor/testes/claude-falso.js professor/testes/e2e.js
git commit -m "Professor: telas da aula"
```

---

### Task 9: Fim da aula, tarefa de casa, progresso e ajustes

**Files:**
- Modify: `professor/app.js`, `professor/style.css`
- Modify: `professor/testes/e2e.js` (checks 12–18)

**Interfaces:**
- Consumes: `AulaMod.consolidar`, `Dados.*`, `Ditado.linhaDigitavel`, `Programa.posicao`, `Programa.unidadePorId`
- Screens:
  - **fim**: runs `consolidar` and saves the changed students and items, then `aulas/<hoje>` with `terminada: true`, `estado: null`, `resumo`, `erros`, `novos`, `historia` and `tarefa: {tipo, texto, feito: {}, producao: {}}`. Shows the summary, the homework, and who moved to a new unit or level, or has a level check next ("Próxima aula: checagem do A1").
  - **Homework card on início**: the `tarefa` of the most recent finished class.
    - a "Feito" toggle per student (saves `tarefa.feito[id]`);
    - `ditado` → a "Fazer o ditado" button;
    - `producao` → a text box per student (with the mic when there is one) and "Guardar", which saves `tarefa.producao[id]` and marks it done;
    - `musica` → the text and a link "Abrir o Passaporte" to `https://victtorbrennon-gif.github.io/Reposit-rio-teste/idiomas/`;
    - `serie` → the text only.
  - **ditado**: the `historia` of that class split into sentences; for each sentence the teacher's voice reads it and `linhaDigitavel` (proportion 1) waits for the typing; "Ouvir de novo" repeats the sentence; at the end, "Ditado feito!" and every present student of that class is marked done.
  - **progresso**: per student:
    - level and unit, as "A1 · Unidade 3 de 42: Números y datos";
    - classes taken and days in a row (from `dias`);
    - the 3 most common error types, in Portuguese (verbo → "verbos", genero → "gênero", falso_amigo → "falsos amigos", vocabulario → "vocabulário", ortografia → "ortografia", ordem → "ordem das palavras", preposicao → "preposições", pronuncia → "pronúncia", outro → "outros");
    - items due today; level checks done.
  - **ajustes**: the configurar fields filled with the saved values, plus "Testar voz"; "Salvar" writes `professor/turma` and renames the students in `alunos/<id>`.

- [ ] **Step 1: Add the failing checks** to `professor/testes/e2e.js`, continuing the same run:
    12. Finish the diagnostic: the conversa block gets a reply ending in `@fim`; the fechamento block then gets `@nivel Victor | a1-03\n@nivel Márcia | a1-01\n@resumo Hoje conversamos.\n@historia Ana vive en Madrid. Trabaja en un bar.\n@tarefa ditado | Façam o ditado da história.\n@fim`. The fim screen shows "Hoje conversamos." and the homework; `alunos/aluno1.unidade === 'a1-03'`; `aulas/2026-12-10` has `terminada: true` and `estado: null`.
    13. Início shows the homework card; "Feito" for Victor saves `tarefa.feito.aluno1 === true`.
    14. "Fazer o ditado": `__falas` gets "Ana vive en Madrid."; typing both sentences shows "Ditado feito!".
    15. Progresso shows "Unidade 3 de 42: Números y datos" for Victor and "1 aula" for each student.
    16. Ajustes: speed 1,2 and "Salvar" → `professor/turma.velocidade === 1.2`.
    17. **Dia seguinte**: move the clock to 2026-12-11 and reload; start the class: the first sample input contains `Façam o ditado da história.` and `No A1, explique em português` (type `normal`, unit a1-01). After the first reply, move the clock to 2026-12-12 and reload: início shows "Começar a aula de hoje", not "Continuar" (the class of 12-11 was left unfinished).
    18. **Produção**: write (through the fake db) a finished `aulas/2026-12-11` whose tarefa is `{tipo: 'producao', texto: 'Escrevam 3 frases.', feito: {}, producao: {}}` and reload: the card shows a box per student; "Guardar" for Victor saves `tarefa.producao.aluno1`, and the next class's first sample input contains that text.

- [ ] **Step 2: Run it to verify the new checks fail**

Run: `cd professor && node testes/e2e.js`
Expected: checks 1–11 ✓, check 12 x (no fim screen yet)

- [ ] **Step 3: Implement** the screens above in `app.js` and `style.css`.

- [ ] **Step 4: Run all tests**

Run: `cd professor && node --test testes/ && node testes/e2e.js`
Expected: unit tests PASS; e2e prints 18 ✓ and "TUDO CERTO"

- [ ] **Step 5: Commit**

```bash
git add professor/app.js professor/style.css professor/testes/e2e.js
git commit -m "Professor: fim da aula, tarefa de casa, progresso e ajustes"
```

---

### Task 10: Publicar, declarar capacidades, conferir e documentar

**Files:**
- Modify: `README.md`: nova seção "Professor de Espanhol" (o que é, o link do artifact, como rodar os testes, onde ficam o programa e as instruções)

**Interfaces:**
- Consumes: a pasta `professor/` inteira, menos `testes/` e `package.json`.

- [ ] **Step 1: Publish** with `mcp__claude-artifacts__publish_files`:
  - files: `index.html`, `style.css` and the eight `.js` files of `professor/` (not `testes/`), at the same paths;
  - title "Professor de Espanhol", icon "book".
  - Keep the `slug` it returns.
- [ ] **Step 2: Declare the capabilities** with `mcp__claude-artifacts__declare_capabilities`: `slug` and `capabilities: {db: {rules: [{path: 'professor', read: 'owner', write: 'owner'}]}, user: {}, sample: {}, tts: {}, dictation: {}, desktop: {}, ui: {claims: 'all'}}`. Then `read_declaration` must show those 7. If the rule is refused, declare `db: {}` and tell the Victor that anyone the artifact is shared with could read the class data.
- [ ] **Step 3: Check how it looks** with the `anthropic-skills:artifact-emulator` skill (plain page, `--source` = a scratch copy of `professor/` without `testes/` and `package.json`), in light and dark. Expected: a `ready` mark, no errors from the artifact, and the configurar screen (or the "sem professor" message) drawn without overlaps. If the check does not run, say so in one sentence and carry on.
- [ ] **Step 4: Write the README section**, then commit and push

```bash
git add README.md
git commit -m "Professor: publicado como artifact"
git push -u origin claude/dreamy-mendel-ev2sx1
```

- [ ] **Step 5: Tell the Victor** the link, and that the first time the Claude will ask permission for the teacher, and the browser for the microphone. Ask him to try "Testar voz" in Ajustes and say whether the Claude voice speaks Spain Spanish well, or whether "Voz do navegador" sounds better: that is the open risk in the spec.
