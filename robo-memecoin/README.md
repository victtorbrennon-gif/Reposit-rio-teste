# Robô de memecoins — Fase 1 (paper trading)

O robô observa as moedas novas que nascem na **pump.fun** e passa cada uma por uma
"roda" de **10 agentes**. Se aprovar, ele faz uma **compra de mentira**. Depois vende
pelas regras de saída e anota o resultado.

> ⚠️ **Nenhum dinheiro de verdade é usado.** O robô não tem carteira e não pede chave
> privada. Ele só lê dados públicos. A ideia é rodar por alguns dias e ver se a
> estratégia daria lucro **antes** de pensar em usar dinheiro.

## Como rodar no seu PC

1. Instale o **Node.js 22 ou mais novo** em https://nodejs.org (botão "LTS").
2. Baixe este repositório: no GitHub, clique em **Code → Download ZIP** e descompacte.
   Ou use o `git clone`.
3. Abra o terminal (no Windows: PowerShell) **dentro da pasta `robo-memecoin`** e rode:

   ```
   node index.js --demo
   ```

   Esse é o modo **demonstração**, com moedas inventadas, para você ver o painel funcionando.
4. Abra **http://localhost:3000** no navegador.
5. Quando quiser os dados reais da pump.fun:

   ```
   node index.js
   ```

Para parar, aperte `Ctrl + C`. O histórico fica salvo em `data/` e continua de onde
parou na próxima vez. Para começar do zero, rode `node index.js --reset`.

Não precisa instalar nada além do Node. Os dados vêm **direto da blockchain da Solana**: o robô
lê os eventos do programa da pump.fun (criação de moeda, compra e venda).

### De onde vêm os dados

- **Sem configurar nada:** usa o RPC público da Solana. É grátis, mas às vezes limita
  ou cai. Se o painel ficar em "reconectando" com frequência, use a Helius.
- **Recomendado: chave grátis da Helius.** Crie uma conta em https://helius.dev, copie a
  API key e crie o arquivo `config.local.json` na pasta `robo-memecoin`:

  ```json
  { "HELIUS_API_KEY": "cole-sua-chave-aqui" }
  ```

  A chave grátis não exige SOL nem carteira. **Não compartilhe esse arquivo com ninguém.**

## Os 10 agentes da roda

Cada token é observado por 25 segundos depois de nascer. Aí cada agente vota.
Os marcados com **VETO** eliminam o token sozinhos.

| Agente | O que olha |
|---|---|
| Dev não vendeu (**VETO**) | O criador já vendeu alguma parte? |
| Dev com pouco | O criador tem mais de 8% do suprimento? |
| Sem baleias (**VETO**) | As 10 maiores carteiras têm mais de 30%? |
| Sem snipers (**VETO**) | Muitas carteiras compraram nos primeiros 2 segundos? |
| Dá pra vender (**VETO**) | Alguém já conseguiu vender (teste de honeypot)? |
| Gente comprando | Pelo menos 12 compradores diferentes |
| Movimento | Pelo menos 20 operações |
| Mais compra que venda | Volume de compra 30% maior que o de venda |
| Market cap na faixa | Entre 30 e 250 SOL |
| Não está despencando | Ainda está a pelo menos 80% do topo |

Para comprar, o token precisa de **nenhum veto e pelo menos 8 votos sim**.

## Regras de saída

O robô vende quando acontece a primeira destas coisas:
- **o dev vende qualquer quantidade** (sai na hora)
- o lucro chega a +60% (alvo)
- o prejuízo chega a −25% (stop loss)
- depois de subir, cai 25 pontos a partir do topo (trailing stop)
- passaram 10 minutos

## Custos simulados

Para o resultado não ficar bonito demais, cada operação desconta:
- a taxa de 1% da pump.fun em cada lado
- uma taxa de rede/prioridade
- **3% de slippage extra**, porque na vida real os robôs profissionais chegam antes

## Mudar as configurações

Crie um arquivo `config.local.json` dentro de `robo-memecoin`. Por exemplo:

```json
{ "STAKE_SOL": 0.01, "TAKE_PROFIT_PCT": 100, "MIN_YES_VOTES": 9 }
```

Todas as opções, com explicação, estão em `src/config.js`.

## Limitações (leia!)

- **Só pump.fun.** Quando uma moeda "forma" e migra para outra corretora, o robô pode
  parar de receber o preço dela. Aí ela é vendida pelo tempo máximo, usando o último preço visto.
- **Ele só enxerga compras e vendas.** Transferências entre carteiras não aparecem, então
  um dev pode esconder tokens em outras carteiras sem o robô perceber.
- **O paper trading é otimista.** Na vida real, numa queda forte, você pode não conseguir
  vender pelo preço que o robô anotou.
- **O modo demo não prova nada.** As moedas inventadas foram feitas só para testar o painel.
- O que vale é o resultado **com dados reais, depois de vários dias**. Se der prejuízo no
  paper trading, vai dar prejuízo com dinheiro de verdade.

## Testes

```
npm test
```
