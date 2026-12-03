# Minha Rotina

App pessoal para acompanhar a rotina diária.

**App atual:** https://claude.ai/artifact/AJ2totqj2CjhetECE5RrwH, publicado como artifact do Claude. Os dados ficam salvos online, no banco do artifact (`app/config` e `days/AAAA-MM-DD`), e o Claude consegue ler para as revisões semanais. Para gerar o arquivo publicado: `node tools/build-artifact.js` (sai em `artifact/minha-rotina.html`).

A versão do GitHub Pages (PWA, dados só no aparelho) continua no ar só para mover os dados para o app novo e para servir os calendários `.ics`.

## O que tem

- **Hoje**: checklist das atividades do dia, separadas em manhã, tarde e noite, com anel de progresso; contador de copos de água; nota do dia.
- **Plano**: treino de cada dia da semana (musculação + cardio), com séries, repetições, carga e cronômetro de descanso.
- **Dicas**: lista "Antes de começar", lista de compras e guias de suplementos, alimentação, marmitas, sono, pele, trajeto, moto e renda extra (conteúdo em `plan.js`).
- **Estudo**: trilha "Mestre no Claude", gratuita e feita para quem não programa: nível 1 (usar bem), nível 2 (Projetos, Artifacts, Pesquisa, Skills e conectores), nível 3 (Claude Code e lógica básica com freeCodeCamp) e nível 4 opcional (desenvolvedor). Tem mapa das semanas, próxima tarefa e prática do dia (também no fim da aba Hoje) e hábitos. O conteúdo fica em `STUDY` e `STUDY_PRACTICE` no `plan.js`; o progresso vai em `app/config` (`study`) e entra no resumo da revisão de segunda.
- **Finanças**: resumo do mês, dívidas, contas, passo a passo e meta de reserva. Os valores ficam só no banco do artifact, na área privada do usuário (`data/users/<id>/finance`); nada disso vai para o código.
- **Mais**: progresso, edição da rotina (atividades, horários e dias), tema (Amanhecer ou Rubro-negro), lembretes e ajustes.
- **Progresso** (dentro de Mais): sequência de dias com 80% ou mais, média dos últimos 7 dias, gráfico da semana, mapa dos últimos 30 dias, desempenho por atividade e registro semanal de peso e cintura. Também tem backup (exportar e importar JSON) e a meta de água.

## Como rodar

```bash
python3 -m http.server 8000
# abra http://localhost:8000
```

Para usar no celular, publique a pasta em qualquer hospedagem estática (por exemplo, GitHub Pages) e, no navegador do celular, use "Adicionar à tela inicial".

## Lembretes (calendário)

`rotina.ics` e `agua.ics` são gerados a partir de `plan.js`. O app oferece assinar esses calendários pelo link `webcal://`, e o iPhone avisa em cada horário. Sempre que mudar `PRESET_ITEMS` ou `WATER_TIMES`, rode:

```bash
node tools/gerar-calendario.js
```

