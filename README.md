# Minha Rotina

App pessoal para acompanhar a rotina diária.

**App atual:** https://claude.ai/artifact/AJ2totqj2CjhetECE5RrwH, publicado como artifact do Claude. Os dados ficam salvos online, no banco do artifact (`app/config` e `days/AAAA-MM-DD`), e o Claude consegue ler para as revisões semanais. Para gerar o arquivo publicado: `npm install` (uma vez) e `npm run build`, ou só `node tools/build-artifact.js` se `glass/` não mudou (sai em `artifact/minha-rotina.html`). Antes de publicar, confira se o código aqui está igual ao publicado: mudanças feitas direto no artifact precisam ser trazidas para cá primeiro, senão somem.

A versão do GitHub Pages (PWA, dados só no aparelho) continua no ar só para mover os dados para o app novo e para servir os calendários `.ics`.

## O que tem

- **Hoje**: checklist das atividades do dia, separadas em manhã, tarde e noite, com anel de progresso; contador de copos de água; nota do dia.
- **Plano**: treino de cada dia da semana (musculação + cardio), com séries, repetições, carga, sugestão de peso e cronômetro de descanso. Um modelo anatômico 3D real (Three.js; BodyParts3D + Z-Anatomy, créditos em `models/ATTRIBUTION.md`; desenho 2D de reserva) mostra os músculos do exercício atual: o principal em laranja forte e os que ajudam em laranja claro. O 👁 de cada exercício mostra os músculos dele.
- **Dicas**: lista "Antes de começar", lista de compras e guias de suplementos, alimentação, marmitas, sono, pele, trajeto, moto e renda extra (conteúdo em `plan.js`).
- **Espanha**: calendário mês a mês do plano de mudança (setembro de 2029), com quem faz cada tarefa, hábitos de todo mês e progresso.
- **Finanças**: resumo do mês, dívidas, contas, passo a passo e meta de reserva. Os valores ficam só no banco do artifact, na área privada do usuário (`data/users/<id>/finance`); nada disso vai para o código.
- **Mais**: progresso, edição da rotina (atividades, horários e dias), tema (Floresta, o padrão: 60% preto grafite, 30% verde-floresta e 10% âmbar; Vinho; Amanhecer; Rubro-negro), Modo Vidro (por cima de qualquer tema: cartões de vidro em CSS e, com WebGL2, vidro de verdade: os cartões entortam as luzes do fundo na borda, e a barra de abas entorta o que passa por baixo, com a aba escolhida numa lente que desliza. Se a rolagem ficar lenta no aparelho, entra sozinho o "vidro leve" (as tarefas voltam para o vidro em CSS); desligar e ligar o Modo Vidro mede de novo; código em `glass/`, créditos em `glass/ATTRIBUTION.md`), lembretes e ajustes.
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
