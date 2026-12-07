# Minha Rotina

App pessoal para acompanhar a rotina diária.

**App atual:** https://claude.ai/artifact/AJ2totqj2CjhetECE5RrwH, publicado como artifact do Claude. Os dados ficam salvos online, no banco do artifact (`app/config` e `days/AAAA-MM-DD`), e o Claude consegue ler para as revisões semanais. Para gerar o arquivo publicado: `node tools/build-artifact.js` (sai em `artifact/minha-rotina.html`).

A versão do GitHub Pages (PWA, dados só no aparelho) continua no ar só para mover os dados para o app novo e para servir os calendários `.ics`.

## O que tem

- **Hoje**: checklist das atividades do dia, separadas em manhã, tarde e noite, com anel de progresso; contador de copos de água; nota do dia.
- **Plano**: treino de cada dia da semana (musculação + cardio), com séries, repetições, carga, sugestão de peso e cronômetro de descanso. Um modelo anatômico 3D real (Three.js; BodyParts3D + Z-Anatomy, créditos em `models/ATTRIBUTION.md`; desenho 2D de reserva) mostra os músculos do exercício atual: o principal em laranja forte e os que ajudam em laranja claro. O 👁 de cada exercício mostra os músculos dele.
- **Estudo**: duas trilhas com checkbox, a de **tráfego pago** (a renda extra do plano Espanha: cursos gratuitos da Meta e do Google, primeiro cliente, 3 clientes e levar o serviço para a Espanha) e a **Mestre no Claude**. Um botão no topo troca de trilha.
- **Espanha**: o plano para morar na Espanha em setembro de 2029, mês a mês de dezembro de 2026 a novembro de 2029, com quem faz cada tarefa (você, ela ou os dois), contagem regressiva, tarefas atrasadas, a meta de dinheiro (a mesma das Finanças) e os hábitos de todo mês. O conteúdo está em `plan.js` (`ESP_MONTHS`); o progresso fica em `app/config` (`esp`).
- **Dicas**: lista "Antes de começar", lista de compras e guias de suplementos, alimentação, marmitas, sono, pele, trajeto, moto e renda extra (conteúdo em `plan.js`).
- **Finanças**: resumo do mês, dívidas, contas, passo a passo, meta de reserva e meta Espanha. Os valores ficam só no banco do artifact, na área privada do usuário (`data/users/<id>/finance`); nada disso vai para o código.
- **Mais**: progresso, edição da rotina (atividades, horários e dias), tema (Floresta, o padrão: 60% preto grafite, 30% verde-floresta e 10% âmbar; Vinho; Amanhecer; Rubro-negro), lembretes e ajustes.
- **Progresso** (dentro de Mais): sequência de dias com 80% ou mais, média dos últimos 7 dias, gráfico da semana, mapa dos últimos 30 dias, desempenho por atividade e registro semanal de peso e cintura. Também tem backup (exportar e importar JSON) e a meta de água.

## Como rodar

```bash
python3 -m http.server 8000
# abra http://localhost:8000
```

Para usar no celular, publique a pasta em qualquer hospedagem estática (por exemplo, GitHub Pages) e, no navegador do celular, use "Adicionar à tela inicial".

## Testes

```bash
node --test tests/*.test.js   # funções puras de plan.js
node tools/smoke.js           # abre o app no Chromium e confere as abas
```

## Modelo dos músculos

`models/musculos.json` é gerado por `tools/gerar-musculos.mjs` (instruções no topo do arquivo). Ao publicar o artifact, envie esse arquivo junto, no mesmo caminho.

## Lembretes (calendário)

`rotina.ics` e `agua.ics` são gerados a partir de `plan.js`. O app oferece assinar esses calendários pelo link `webcal://`, e o iPhone avisa em cada horário. Sempre que mudar `PRESET_ITEMS` ou `WATER_TIMES`, rode:

```bash
node tools/gerar-calendario.js
```

