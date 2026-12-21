// Todas as configurações do robô. Qualquer uma pode ser trocada por variável de ambiente
// (ex.: STAKE_SOL=0.05 node index.js) ou no arquivo config.local.json.
import { readFileSync, existsSync } from 'node:fs';

const defaults = {
  PORT: 3000,
  // De onde vêm os dados ao vivo. Com HELIUS_API_KEY (grátis em helius.dev) usa a Helius;
  // sem ela, usa o RPC público da Solana (grátis, mas pode cair ou limitar).
  HELIUS_API_KEY: '',
  RPC_WS_URL: 'wss://api.mainnet-beta.solana.com',

  START_BALANCE_SOL: 0.35,   // saldo fictício inicial (~US$50)
  STAKE_SOL: 0.02,           // quanto "compra" em cada operação
  MAX_OPEN: 5,               // máximo de posições abertas ao mesmo tempo
  OBSERVE_SECONDS: 25,       // quanto tempo observa um token novo antes de votar
  MIN_YES_VOTES: 8,          // dos 10 agentes, quantos precisam votar SIM

  // saída
  TAKE_PROFIT_PCT: 60,       // vende com +60%
  STOP_LOSS_PCT: 25,         // vende com -25%
  TRAILING_PCT: 25,          // depois de subir, vende se cair 25% a partir do topo
  MAX_HOLD_SECONDS: 600,     // vende depois de 10 min de qualquer jeito
  EXIT_ON_DEV_SELL: true,    // vende na hora se o dev vender qualquer quantidade

  // custos simulados (para não enganar a gente mesmo)
  FEE_PCT: 1,                // taxa da pump.fun por lado
  PRIORITY_FEE_SOL: 0.0002,  // taxa de prioridade/rede por transação
  EXTRA_SLIPPAGE_PCT: 3,     // atraso: chegamos depois dos robôs profissionais

  // limites dos agentes
  MAX_DEV_SUPPLY_PCT: 8,
  MAX_TOP10_PCT: 30,
  MAX_SNIPER_COUNT: 6,
  MAX_SNIPER_SUPPLY_PCT: 15,
  SNIPER_WINDOW_SECONDS: 2,
  MIN_UNIQUE_BUYERS: 12,
  MIN_TRADES: 20,
  MIN_MCAP_SOL: 30,
  MAX_MCAP_SOL: 250,
};

let local = {};
const localPath = new URL('../config.local.json', import.meta.url);
if (existsSync(localPath)) local = JSON.parse(readFileSync(localPath, 'utf8'));

const config = {};
for (const [k, v] of Object.entries(defaults)) {
  const raw = process.env[k] ?? local[k];
  if (raw === undefined) config[k] = v;
  else if (typeof v === 'string') config[k] = String(raw);
  else if (typeof v === 'boolean') config[k] = raw === true || raw === 'true' || raw === '1';
  else config[k] = Number(raw);
}
export default config;
