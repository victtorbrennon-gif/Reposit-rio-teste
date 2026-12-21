import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { tokensForSol, solForTokens } from '../src/curve.js';
import { createToken, applyTrade, metrics } from '../src/tracker.js';
import { runAgents } from '../src/agents.js';
import { createPortfolio, openPosition, exitReason } from '../src/paper.js';
import { Engine } from '../src/engine.js';

const cfg = {
  START_BALANCE_SOL: 1, STAKE_SOL: 0.02, MAX_OPEN: 5, OBSERVE_SECONDS: 25, MIN_YES_VOTES: 8,
  TAKE_PROFIT_PCT: 60, STOP_LOSS_PCT: 25, TRAILING_PCT: 25, MAX_HOLD_SECONDS: 600, EXIT_ON_DEV_SELL: true,
  FEE_PCT: 1, PRIORITY_FEE_SOL: 0.0002, EXTRA_SLIPPAGE_PCT: 3,
  MAX_DEV_SUPPLY_PCT: 8, MAX_TOP10_PCT: 30, MAX_SNIPER_COUNT: 6, MAX_SNIPER_SUPPLY_PCT: 15,
  SNIPER_WINDOW_SECONDS: 2, MIN_UNIQUE_BUYERS: 12, MIN_TRADES: 20, MIN_MCAP_SOL: 30, MAX_MCAP_SOL: 250,
};

// Mercado de mentirinha que mantém as reservas da curva coerentes.
function market(devBuySol = 0.2) {
  const m = { vSol: 30, vTokens: 1_073_000_000 };
  const devTokens = tokensForSol(m.vSol, m.vTokens, devBuySol);
  m.vSol += devBuySol; m.vTokens -= devTokens;
  const ev = (o) => ({ ...o, vSolInBondingCurve: m.vSol, vTokensInBondingCurve: m.vTokens, marketCapSol: (m.vSol / m.vTokens) * 1e9 });
  return {
    create: ev({ txType: 'create', mint: 'MINT', traderPublicKey: 'DEV', name: 'teste', symbol: 'TST', initialBuy: devTokens }),
    buy(who, sol) { const t = tokensForSol(m.vSol, m.vTokens, sol); m.vSol += sol; m.vTokens -= t; return ev({ txType: 'buy', mint: 'MINT', traderPublicKey: who, tokenAmount: t, solAmount: sol }); },
    sell(who, tokens) { const s = solForTokens(m.vSol, m.vTokens, tokens); m.vSol -= s; m.vTokens += tokens; return ev({ txType: 'sell', mint: 'MINT', traderPublicKey: who, tokenAmount: tokens, solAmount: s }); },
  };
}

// Token saudável: muitos compradores pequenos, alguém vendeu, sem snipers.
function healthyToken() {
  const mk = market();
  const t = createToken(mk.create, 0, 2000);
  let now = 3000;
  const holdings = {};
  for (let i = 0; i < 30; i++) {
    const e = mk.buy(`w${i}`, 0.25); holdings[`w${i}`] = e.tokenAmount;
    applyTrade(t, e, now += 300);
  }
  applyTrade(t, mk.sell('w0', holdings.w0 / 2), now += 300);
  return { t, mk, now };
}

test('curva: comprar e vender de volta devolve o mesmo SOL (sem taxas)', () => {
  const tokens = tokensForSol(30, 1_073_000_000, 1);
  const back = solForTokens(31, 1_073_000_000 - tokens, tokens);
  assert.ok(Math.abs(back - 1) < 1e-9);
});

test('token saudável é aprovado pela roda', () => {
  const { t } = healthyToken();
  const r = runAgents(t, cfg);
  assert.deepEqual(r.vetoedBy, []);
  assert.ok(r.approved, JSON.stringify(r.agents.filter((a) => !a.vote)));
});

test('dev que vendeu é vetado', () => {
  const { t, mk, now } = healthyToken();
  applyTrade(t, mk.sell('DEV', t.devInitial * 0.37), now + 100);
  const r = runAgents(t, cfg);
  assert.ok(!r.approved);
  assert.ok(r.vetoedBy.includes('Dev não vendeu'));
});

test('lançamento snipeado é vetado', () => {
  const mk = market();
  const t = createToken(mk.create, 0, 2000);
  for (let i = 0; i < 12; i++) applyTrade(t, mk.buy(`s${i}`, 1), 100 + i * 50);
  assert.equal(metrics(t).sniperCount, 12);
  assert.ok(runAgents(t, cfg).vetoedBy.includes('Sem snipers'));
});

test('baleias concentradas são vetadas', () => {
  const { t, mk, now } = healthyToken();
  for (let i = 0; i < 3; i++) applyTrade(t, mk.buy(`whale${i}`, 15), now + i);
  assert.ok(metrics(t).top10Pct > 30);
  assert.ok(runAgents(t, cfg).vetoedBy.includes('Sem baleias'));
});

test('ninguém conseguiu vender = possível honeypot = vetado', () => {
  const mk = market();
  const t = createToken(mk.create, 0, 2000);
  for (let i = 0; i < 25; i++) applyTrade(t, mk.buy(`w${i}`, 0.25), 3000 + i);
  assert.ok(runAgents(t, cfg).vetoedBy.includes('Dá pra vender'));
});

test('compra simulada paga taxas: vender na hora dá prejuízo', () => {
  const { t } = healthyToken();
  const pf = createPortfolio(1);
  const pos = openPosition(pf, cfg, t, 0);
  assert.ok(pos.pnlPct < 0 && pos.pnlPct > -15, `pnl ${pos.pnlPct}`);
});

test('regras de saída', () => {
  const base = { openedAt: 0, pnlPct: 0, peakPnlPct: 0 };
  assert.equal(exitReason(cfg, { ...base }, 1000, true), 'dev vendeu');
  assert.equal(exitReason(cfg, { ...base, pnlPct: 70, peakPnlPct: 70 }, 1000, false), 'alvo de lucro');
  assert.equal(exitReason(cfg, { ...base, pnlPct: -30 }, 1000, false), 'stop loss');
  assert.equal(exitReason(cfg, { ...base, pnlPct: 10, peakPnlPct: 40 }, 1000, false), 'trailing stop');
  assert.equal(exitReason(cfg, { ...base }, 601_000, false), 'tempo máximo');
  assert.equal(exitReason(cfg, { ...base, pnlPct: 5, peakPnlPct: 10 }, 1000, false), null);
});

test('motor: compra token saudável e vende quando o dev vende', () => {
  const feed = new EventEmitter();
  feed.subscribeTrades = () => {}; feed.unsubscribeTrades = () => {}; feed.mode = 'teste';
  let now = 0;
  const eng = new Engine(cfg, feed, { now: () => now, persist: false });
  try {
    const mk = market();
    feed.emit('create', mk.create);
    for (let i = 0; i < 30; i++) { now = 3000 + i * 300; feed.emit('trade', mk.buy(`w${i}`, 0.25)); }
    feed.emit('trade', mk.sell('w1', 1_000_000));
    now = 26_000; eng.tick();
    assert.equal(eng.pf.positions.size, 1, JSON.stringify(eng.decisions[0]?.agents.filter((a) => !a.vote)));
    now = 30_000; feed.emit('trade', mk.sell('DEV', 1_000_000));
    assert.equal(eng.pf.positions.size, 0);
    assert.equal(eng.pf.closed[0].reason, 'dev vendeu');
  } finally { eng.stop(); }
});

test('decodifica TradeEvent e CreateEvent da pump.fun', async () => {
  const { createHash } = await import('node:crypto');
  const { decodeEvent, base58 } = await import('../src/feed/solana.js');
  const disc = (n) => createHash('sha256').update(`event:${n}`).digest().subarray(0, 8);
  const key = (b) => Buffer.alloc(32, b);
  const u64 = (n) => { const x = Buffer.alloc(8); x.writeBigUInt64LE(BigInt(n)); return x; };
  const str = (s) => { const b = Buffer.from(s); const l = Buffer.alloc(4); l.writeUInt32LE(b.length); return Buffer.concat([l, b]); };

  const trade = Buffer.concat([disc('TradeEvent'), key(7), u64(500_000_000), u64(17_000_000_000_000), Buffer.from([1]), key(9),
    u64(1_700_000_000), u64(35_000_000_000), u64(920_000_000_000_000), Buffer.alloc(40)]);
  const t = decodeEvent(trade.toString('base64'));
  assert.equal(t.txType, 'buy');
  assert.equal(t.mint, base58(key(7)));
  assert.equal(t.traderPublicKey, base58(key(9)));
  assert.equal(t.solAmount, 0.5);
  assert.equal(t.tokenAmount, 17_000_000);
  assert.ok(Math.abs(t.marketCapSol - (35 / 920_000_000) * 1e9) < 1e-9);

  const create = Buffer.concat([disc('CreateEvent'), str('Gato'), str('GATO'), str('https://x'), key(1), key(2), key(3), Buffer.alloc(64)]);
  const c = decodeEvent(create.toString('base64'));
  assert.equal(c.txType, 'create');
  assert.equal(c.symbol, 'GATO');
  assert.equal(c.mint, base58(key(1)));
  assert.equal(c.traderPublicKey, base58(key(3)));
  assert.equal(base58(Buffer.from([0, 0, 1])), '112');
});
