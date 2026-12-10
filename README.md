# Minha Rotina

App pessoal para acompanhar a rotina diária.

**App atual:** https://claude.ai/artifact/AJ2totqj2CjhetECE5RrwH, publicado como artifact do Claude. Os dados ficam salvos online, no banco do artifact (`app/config` e `days/AAAA-MM-DD`), e o Claude consegue ler para as revisões semanais. Para gerar o arquivo publicado: `node tools/build-artifact.js` (sai em `artifact/minha-rotina.html`).

A versão do GitHub Pages (PWA, dados só no aparelho) continua no ar só para mover os dados para o app novo e para servir os calendários `.ics`.

## O que tem

- **Hoje**: checklist das atividades do dia, separadas em manhã, tarde e noite, com anel de progresso; contador de copos de água; nota do dia.
- **Plano**: treino de cada dia da semana (musculação + cardio), com séries, repetições, carga, sugestão de peso e cronômetro de descanso. Um modelo anatômico 3D real (Three.js; BodyParts3D + Z-Anatomy, créditos em `models/ATTRIBUTION.md`; desenho 2D de reserva) mostra os músculos do exercício atual: o principal em laranja forte e os que ajudam em laranja claro. O 👁 de cada exercício mostra os músculos dele.
- **Dicas**: lista "Antes de começar", lista de compras e guias de suplementos, alimentação, marmitas, sono, pele, trajeto, moto e renda extra (conteúdo em `plan.js`).
- **Finanças**: resumo do mês, dívidas, contas, passo a passo e meta de reserva. Os valores ficam só no banco do artifact, na área privada do usuário (`data/users/<id>/finance`); nada disso vai para o código.
- **Mais**: progresso, edição da rotina (atividades, horários e dias), tema (Floresta, o padrão: 60% preto grafite, 30% verde-floresta e 10% âmbar; Vinho; Amanhecer; Rubro-negro), lembretes e ajustes.
- **Progresso** (dentro de Mais): sequência de dias com 80% ou mais, média dos últimos 7 dias, gráfico da semana, mapa dos últimos 30 dias, desempenho por atividade e registro semanal de peso e cintura. Também tem backup (exportar e importar JSON) e a meta de água.

## Como rodar

```bash
python3 -m http.server 8000
# abra http://localhost:8000
```

Para usar no celular, publique a pasta em qualquer hospedagem estática (por exemplo, GitHub Pages) e, no navegador do celular, use "Adicionar à tela inicial".

## Modelo dos músculos

`models/musculos.json` é gerado por `tools/gerar-musculos.mjs` (instruções no topo do arquivo). Ao publicar o artifact, envie esse arquivo junto, no mesmo caminho.

## Lembretes (calendário)

`rotina.ics` e `agua.ics` são gerados a partir de `plan.js`. O app oferece assinar esses calendários pelo link `webcal://`, e o iPhone avisa em cada horário. Sempre que mudar `PRESET_ITEMS` ou `WATER_TIMES`, rode:

```bash
node tools/gerar-calendario.js
```


---

# Passaporte (espanhol e inglês)

App separado, na pasta `idiomas/`, com aulas interativas de espanhol da Espanha (vocabulário, "vosotros", euros, voz es-ES) e inglês para quem fala português. O espanhol vem primeiro. No GitHub Pages fica em `https://victtorbrennon-gif.github.io/Reposit-rio-teste/idiomas/` e pode ser instalado no computador (Chrome ou Edge: ícone de instalar na barra de endereço) e no celular. Os dados ficam só no aparelho; o Perfil tem backup para copiar e colar.

## O que tem

- **Perfis**: cada pessoa tem o seu, com idioma, meta por dia e progresso separados. Na criação o app pergunta nome, idioma, quanto já sabe, tempo por dia e por que quer aprender.
- **Aulas**: 20 aulas prontas (A1 e A2), iguais nos dois idiomas, numa trilha de carimbos. Cada aula tem palavras novas com voz, múltipla escolha, ouvir e escolher, pares, dica de gramática, montar a frase, ditado, tradução, falar no microfone (Chrome e Edge) e, no fim, um diálogo para digitar: a pessoa escreve as palavras que faltam e, quando termina a frase, a próxima começa sozinha. Errou, o exercício volta no fim da aula.
- **Perguntas para melhorar as aulas**: no fim de cada aula, "Como foi?" (fácil demais, na medida, difícil) e um campo livre. A resposta muda as próximas aulas (mais digitação ou mais ajuda).
- **Treino**: 10 exercícios com o que a pessoa mais errou.
- **Música**: cole um link do YouTube e a letra; marque uma vez quando cada frase começa; depois o vídeo toca, pausa no fim de cada frase e espera a pessoa escrever (fácil, médio ou frase inteira). As letras ficam só no aparelho de quem colou.
- **Mandar meu progresso pro Claude** (Perfil): relatório com aulas feitas, erros mais comuns e opiniões, para colar na conversa e receber as próximas aulas (B1, B2 e C1 aparecem na trilha como "em breve").

## Como mexer

- Conteúdo das aulas: `idiomas/curso.js` (cada linha: `português | espanhol | inglês`; respostas alternativas separadas por `~`).
- Ao mudar arquivos do app, aumente a versão em `idiomas/sw.js` (`passaporte-vN`) para os aparelhos pegarem a versão nova.
- Para testar no computador: `python3 -m http.server 8000` na raiz e abra `http://localhost:8000/idiomas/`.


---

# Professor de Espanhol

App separado, na pasta `professor/`, publicado como artifact do Claude: **https://claude.ai/artifact/7Qh7g6DVncnDUnLTW3m4Ny**. É uma aula diária de 20 minutos de espanhol da Espanha para duas pessoas juntas no computador, com um professor que fala (voz do Claude ou do navegador), ouve pelo microfone, corrige na hora e lembra o que cada um errou. Abre no Chrome ou no app do Claude no computador, e pode ser instalado como app de desktop.

## Como funciona

- **Primeira aula**: diagnóstico. O professor conversa e decide em que unidade cada um começa.
- **Aula normal** (20 min): revisão (4), coisa nova (6), escuta (4), conversa (5) e fechamento (1). "+5 minutos" estica o bloco. Botões de ajuda: Repete, Mais devagar, Não entendi, Em português, Passo.
- **Método**: lembrar antes de ver a resposta, revisão espaçada (1, 3, 7, 16, 35 e 90 dias; um erro faz voltar em 1 dia), histórias com no máximo umas 5% de palavras novas, correção reformulando a frase, e o português como ponte, cada vez menos do A1 ao B2.
- **Checagem de nível**: no fim de cada nível, uma aula mais longa de conversa decide se passa ou reforça.
- **Tarefa de casa**: série da Espanha, música no Passaporte, ditado da história da aula ou produção escrita. Fica no início com "Feito" para cada um, e a aula seguinte começa por ela.
- **Progresso**: nível e unidade, aulas, dias seguidos, erros que mais se repetem e itens para revisar.

Os dados ficam no banco do artifact, em `professor/turma` (turma, alunos, itens de revisão e aulas), com a regra de que só o dono lê e escreve. O Claude consegue ler esse progresso numa conversa para ajustar o programa.

## Onde mexer

- Programa (42 unidades do A1 ao B2, falsos amigos, séries e artistas): `professor/programa.js`.
- O que o professor recebe a cada pedido (papel, método, protocolo das respostas, instruções de cada bloco): `professor/prompts.js`; o formato das respostas é lido em `professor/protocolo.js`.
- Revisão espaçada: `professor/srs.js`. Controle da aula e consolidação no fim: `professor/aula.js`. Telas: `professor/app.js` e `professor/style.css`.

## Testes

```bash
cd professor
npm test              # testes de unidade (node --test)
node testes/e2e.js    # a aula inteira no Chromium, com um Claude falso
```

Para publicar uma versão nova, envie `index.html`, `style.css` e os `.js` de `professor/` (sem `testes/` nem `package.json`) para o mesmo artifact.
