// Robô de memecoins — Fase 1: scanner + paper trading (DINHEIRO FICTÍCIO).
// Uso:  node index.js            -> dados reais da pump.fun
//       node index.js --demo     -> dados inventados, para testar
//       node index.js --reset    -> apaga o histórico e começa do zero
import { rmSync } from 'node:fs';
import config from './src/config.js';
import { Engine } from './src/engine.js';
import { SolanaLogsFeed } from './src/feed/solana.js';
import { DemoFeed } from './src/feed/demo.js';
import { startServer } from './src/server.js';

const args = process.argv.slice(2);
const demo = args.includes('--demo');
const dataDir = new URL(demo ? './data/demo' : './data/live', import.meta.url).pathname;

if (args.includes('--reset')) {
  rmSync(dataDir, { recursive: true, force: true });
  console.log('Histórico apagado.');
}

function liveFeed() {
  if (config.HELIUS_API_KEY) {
    return new SolanaLogsFeed(`wss://mainnet.helius-rpc.com/?api-key=${encodeURIComponent(config.HELIUS_API_KEY)}`, 'Helius');
  }
  return new SolanaLogsFeed(config.RPC_WS_URL, 'RPC público da Solana');
}

const feed = (demo ? new DemoFeed() : liveFeed()).start();
const engine = new Engine(config, feed, { dataDir });
startServer(engine, config.PORT);

console.log(`\n  Robô rodando em modo ${feed.mode}`);
console.log('  PAPER TRADING: nenhum dinheiro de verdade é usado.');
console.log(`  Painel: http://localhost:${config.PORT}\n`);

setInterval(() => {
  const s = engine.snapshot();
  const st = s.stats;
  console.log(`[${new Date().toLocaleTimeString('pt-BR')}] ${s.feedStatus} | vistos ${s.counters.seen} | analisados ${s.counters.analyzed} | aprovados ${s.counters.approved} | abertas ${s.positions.length} | ${st.trades} trades (${st.wins}V/${st.losses}D) | patrimônio ${st.equity.toFixed(4)} SOL (${st.pnlPct >= 0 ? '+' : ''}${st.pnlPct.toFixed(1)}%)`);
}, 30_000);

const shutdown = () => { engine.stop(); feed.stop(); process.exit(0); };
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
