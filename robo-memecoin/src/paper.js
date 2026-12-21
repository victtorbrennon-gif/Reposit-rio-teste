// Carteira de mentira: compra e vende usando os preços reais da curva,
// descontando taxa, prioridade e um slippage extra pelo atraso.
import { tokensForSol, solForTokens } from './curve.js';

export function createPortfolio(startBalance) {
  return { startBalance, balance: startBalance, positions: new Map(), closed: [] };
}

export function simulateBuy(cfg, vSol, vTokens, stake) {
  const solIn = stake * (1 - cfg.FEE_PCT / 100);
  const tokens = tokensForSol(vSol, vTokens, solIn) * (1 - cfg.EXTRA_SLIPPAGE_PCT / 100);
  return { tokens, cost: stake + cfg.PRIORITY_FEE_SOL };
}

export function simulateSell(cfg, vSol, vTokens, tokens) {
  const gross = solForTokens(vSol, vTokens, tokens);
  const net = gross * (1 - cfg.FEE_PCT / 100) * (1 - cfg.EXTRA_SLIPPAGE_PCT / 100) - cfg.PRIORITY_FEE_SOL;
  return Math.max(0, net);
}

export function openPosition(pf, cfg, token, now) {
  const { tokens, cost } = simulateBuy(cfg, token.vSol, token.vTokens, cfg.STAKE_SOL);
  if (cost > pf.balance || tokens <= 0) return null;
  pf.balance -= cost;
  const pos = {
    mint: token.mint, symbol: token.symbol, name: token.name,
    tokens, cost, openedAt: now,
    entryMcap: token.mcapSol, value: 0, pnlPct: 0, peakPnlPct: 0,
  };
  markPosition(pf, cfg, pos, token);
  pf.positions.set(token.mint, pos);
  return pos;
}

export function markPosition(pf, cfg, pos, token) {
  pos.value = simulateSell(cfg, token.vSol, token.vTokens, pos.tokens);
  pos.pnlPct = ((pos.value - pos.cost) / pos.cost) * 100;
  pos.mcapSol = token.mcapSol;
  if (pos.pnlPct > pos.peakPnlPct) pos.peakPnlPct = pos.pnlPct;
}

/** Decide se deve sair. Devolve o motivo ou null. */
export function exitReason(cfg, pos, now, devSold) {
  if (devSold && cfg.EXIT_ON_DEV_SELL) return 'dev vendeu';
  if (pos.pnlPct >= cfg.TAKE_PROFIT_PCT) return 'alvo de lucro';
  if (pos.pnlPct <= -cfg.STOP_LOSS_PCT) return 'stop loss';
  if (pos.peakPnlPct >= cfg.TRAILING_PCT && pos.pnlPct <= pos.peakPnlPct - cfg.TRAILING_PCT) return 'trailing stop';
  if (now - pos.openedAt >= cfg.MAX_HOLD_SECONDS * 1000) return 'tempo máximo';
  return null;
}

export function closePosition(pf, cfg, pos, token, now, reason) {
  markPosition(pf, cfg, pos, token);
  pf.balance += pos.value;
  pf.positions.delete(pos.mint);
  const trade = {
    mint: pos.mint, symbol: pos.symbol, name: pos.name,
    openedAt: pos.openedAt, closedAt: now,
    cost: pos.cost, proceeds: pos.value,
    pnlSol: pos.value - pos.cost, pnlPct: pos.pnlPct,
    entryMcap: pos.entryMcap, exitMcap: token.mcapSol, reason,
  };
  pf.closed.push(trade);
  return trade;
}

export function stats(pf) {
  const c = pf.closed;
  const wins = c.filter((t) => t.pnlSol > 0);
  const openValue = [...pf.positions.values()].reduce((s, p) => s + p.value, 0);
  const equity = pf.balance + openValue;
  return {
    balance: pf.balance,
    equity,
    pnlSol: equity - pf.startBalance,
    pnlPct: ((equity - pf.startBalance) / pf.startBalance) * 100,
    trades: c.length,
    wins: wins.length,
    losses: c.length - wins.length,
    winRate: c.length ? (wins.length / c.length) * 100 : 0,
    best: c.length ? Math.max(...c.map((t) => t.pnlSol)) : 0,
    worst: c.length ? Math.min(...c.map((t) => t.pnlSol)) : 0,
  };
}
