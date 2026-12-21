// O cérebro: recebe os eventos do feed, observa cada token novo, chama a roda
// de agentes, abre e fecha posições de mentira e guarda o histórico.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createToken, applyTrade } from './tracker.js';
import { runAgents } from './agents.js';
import { createPortfolio, openPosition, markPosition, exitReason, closePosition, stats } from './paper.js';

const MAX_WATCHING = 60;     // tokens em observação ao mesmo tempo
const MAX_DECISIONS = 40;    // quantas decisões recentes mostrar no painel

export class Engine {
  constructor(cfg, feed, { dataDir, now = () => Date.now(), persist = true } = {}) {
    this.cfg = cfg;
    this.feed = feed;
    this.now = now;
    this.persist = persist;
    this.dataDir = dataDir;
    this.tokens = new Map();       // mint -> token (observando ou em posição)
    this.decisions = [];
    this.counters = { seen: 0, skipped: 0, analyzed: 0, approved: 0 };
    this.feedStatus = 'desconectado';
    this.pf = createPortfolio(cfg.START_BALANCE_SOL);
    this.startedAt = now();
    if (persist) this.load();

    feed.on('status', (s) => { this.feedStatus = s; });
    feed.on('create', (ev) => this.onCreate(ev));
    feed.on('trade', (ev) => this.onTrade(ev));
    this.timer = setInterval(() => this.tick(), 1000);
  }

  stop() { clearInterval(this.timer); this.save(); }

  onCreate(ev) {
    this.counters.seen++;
    if (!ev.mint || !ev.vSolInBondingCurve || !ev.vTokensInBondingCurve) return;
    const watching = [...this.tokens.values()].filter((t) => t.phase === 'observando').length;
    if (watching >= MAX_WATCHING) { this.counters.skipped++; return; }
    const t = createToken(ev, this.now(), this.cfg.SNIPER_WINDOW_SECONDS * 1000);
    t.phase = 'observando';
    this.tokens.set(t.mint, t);
    this.feed.subscribeTrades([t.mint]);
  }

  onTrade(ev) {
    const t = this.tokens.get(ev.mint);
    if (!t) return;
    const devSold = applyTrade(t, ev, this.now());
    const pos = this.pf.positions.get(t.mint);
    if (pos) {
      markPosition(this.pf, this.cfg, pos, t);
      const reason = exitReason(this.cfg, pos, this.now(), devSold);
      if (reason) this.close(pos, t, reason);
    }
  }

  tick() {
    const now = this.now();
    for (const t of this.tokens.values()) {
      if (t.phase === 'observando' && now - t.createdAt >= this.cfg.OBSERVE_SECONDS * 1000) this.decide(t);
    }
    for (const pos of [...this.pf.positions.values()]) {
      const t = this.tokens.get(pos.mint);
      if (!t) continue;
      const reason = exitReason(this.cfg, pos, now, false);
      if (reason) this.close(pos, t, reason);
    }
  }

  decide(t) {
    this.counters.analyzed++;
    const r = runAgents(t, this.cfg);
    let action = r.approved ? 'comprou' : 'recusou';
    if (r.approved && this.pf.positions.size >= this.cfg.MAX_OPEN) action = 'aprovado, mas limite de posições';
    else if (r.approved) {
      const pos = openPosition(this.pf, this.cfg, t, this.now());
      if (!pos) action = 'aprovado, mas sem saldo';
    }
    if (r.approved) this.counters.approved++;

    this.decisions.unshift({
      at: this.now(), mint: t.mint, symbol: t.symbol, name: t.name, action,
      yes: r.yes, vetoedBy: r.vetoedBy,
      agents: r.agents.map(({ id, label, vote, veto, why }) => ({ id, label, vote, veto, why })),
      mcapSol: t.mcapSol,
    });
    this.decisions.length = Math.min(this.decisions.length, MAX_DECISIONS);

    if (this.pf.positions.has(t.mint)) t.phase = 'posicao';
    else this.forget(t);
  }

  close(pos, t, reason) {
    const trade = closePosition(this.pf, this.cfg, pos, t, this.now(), reason);
    this.forget(t);
    if (this.persist) {
      appendFileSync(`${this.dataDir}/trades.jsonl`, JSON.stringify(trade) + '\n');
      this.save();
    }
  }

  forget(t) {
    this.tokens.delete(t.mint);
    this.feed.unsubscribeTrades([t.mint]);
  }

  snapshot() {
    return {
      mode: this.feed.mode,
      feedStatus: this.feedStatus,
      startedAt: this.startedAt,
      now: this.now(),
      config: this.cfg,
      counters: { ...this.counters, watching: [...this.tokens.values()].filter((t) => t.phase === 'observando').length },
      stats: stats(this.pf),
      positions: [...this.pf.positions.values()],
      decisions: this.decisions,
      closed: this.pf.closed.slice(-50).reverse(),
    };
  }

  // ---- guardar e carregar (para continuar depois de fechar o programa) ----
  save() {
    if (!this.persist) return;
    mkdirSync(this.dataDir, { recursive: true });
    // posições abertas não são salvas: ao reiniciar, o valor delas volta ao saldo pelo último preço
    const openValue = [...this.pf.positions.values()].reduce((s, p) => s + p.value, 0);
    writeFileSync(`${this.dataDir}/state.json`, JSON.stringify({
      startBalance: this.pf.startBalance,
      balance: this.pf.balance + openValue,
      closed: this.pf.closed,
    }, null, 2));
  }

  load() {
    mkdirSync(this.dataDir, { recursive: true });
    const f = `${this.dataDir}/state.json`;
    if (!existsSync(f)) return;
    const s = JSON.parse(readFileSync(f, 'utf8'));
    this.pf.startBalance = s.startBalance;
    this.pf.balance = s.balance;
    this.pf.closed = s.closed || [];
  }
}
