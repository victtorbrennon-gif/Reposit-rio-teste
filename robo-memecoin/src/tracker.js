// Acompanha tudo o que acontece com um token desde que ele nasce:
// quem comprou, quem vendeu, quanto o dev tem, quem "snipou" o lançamento.
import { TOTAL_SUPPLY } from './curve.js';

export function createToken(ev, now, sniperWindowMs) {
  const t = {
    mint: ev.mint,
    name: ev.name || '?',
    symbol: ev.symbol || '?',
    dev: ev.traderPublicKey,
    createdAt: now,
    sniperWindowMs,
    holders: new Map(),
    snipers: new Set(),
    buyers: new Set(),
    successfulSellers: new Set(),
    devInitial: ev.initialBuy || 0,
    devSoldTokens: 0,
    devSells: 0,
    trades: 0,
    buyVolSol: 0,
    sellVolSol: 0,
    vSol: ev.vSolInBondingCurve,
    vTokens: ev.vTokensInBondingCurve,
    mcapSol: ev.marketCapSol,
    peakMcapSol: ev.marketCapSol,
    lastTradeAt: now,
  };
  if (t.devInitial > 0) t.holders.set(t.dev, t.devInitial);
  return t;
}

/** Aplica um trade ao token. Devolve true se foi uma venda do dev. */
export function applyTrade(t, ev, now) {
  const who = ev.traderPublicKey;
  const amount = ev.tokenAmount || 0;
  const isBuy = ev.txType === 'buy';
  t.trades++;
  t.lastTradeAt = now;
  if (ev.vSolInBondingCurve) t.vSol = ev.vSolInBondingCurve;
  if (ev.vTokensInBondingCurve) t.vTokens = ev.vTokensInBondingCurve;
  if (ev.marketCapSol) {
    t.mcapSol = ev.marketCapSol;
    if (t.mcapSol > t.peakMcapSol) t.peakMcapSol = t.mcapSol;
  }

  const prev = t.holders.get(who) || 0;
  let devSold = false;
  if (isBuy) {
    t.holders.set(who, prev + amount);
    t.buyVolSol += ev.solAmount || 0;
    // no feed da blockchain a compra inicial do dev chega como um trade normal
    if (who === t.dev && now - t.createdAt <= t.sniperWindowMs) t.devInitial += amount;
    if (who !== t.dev) {
      t.buyers.add(who);
      if (now - t.createdAt <= t.sniperWindowMs) t.snipers.add(who);
    }
  } else {
    const next = Math.max(0, prev - amount);
    if (next === 0) t.holders.delete(who); else t.holders.set(who, next);
    t.sellVolSol += ev.solAmount || 0;
    if (who === t.dev) {
      t.devSoldTokens += amount;
      t.devSells++;
      devSold = true;
    } else {
      t.successfulSellers.add(who);
    }
  }
  return devSold;
}

export const pctOfSupply = (tokens) => (tokens / TOTAL_SUPPLY) * 100;

export function metrics(t) {
  const balances = [...t.holders.values()].sort((a, b) => b - a);
  const top10 = balances.slice(0, 10).reduce((s, x) => s + x, 0);
  let sniperTokens = 0;
  for (const s of t.snipers) sniperTokens += t.holders.get(s) || 0;
  return {
    devPct: pctOfSupply(t.holders.get(t.dev) || 0),
    devSoldPct: t.devInitial > 0 ? (t.devSoldTokens / t.devInitial) * 100 : (t.devSells ? 100 : 0),
    top10Pct: pctOfSupply(top10),
    sniperCount: t.snipers.size,
    sniperPct: pctOfSupply(sniperTokens),
    uniqueBuyers: t.buyers.size,
    trades: t.trades,
    buyVolSol: t.buyVolSol,
    sellVolSol: t.sellVolSol,
    sellersOk: t.successfulSellers.size,
    mcapSol: t.mcapSol,
    peakMcapSol: t.peakMcapSol,
  };
}
