// Feed de DEMONSTRAÇÃO: inventa tokens e trades para testar o robô e o painel sem internet.
// Tem de tudo: rug do dev, baleias, snipers, moedas boas e moedas mortas.
// Os números daqui NÃO dizem nada sobre o mercado real.
import { EventEmitter } from 'node:events';
import { tokensForSol, solForTokens } from '../curve.js';

const NAMES = ['PEPE', 'DOGE', 'CAT', 'MOON', 'BONK', 'FROG', 'WIF', 'SHIB', 'GROK', 'APE', 'BLIPZ', 'QUAKKA', 'ZORKLE', 'SNOOP', 'GRIZZO', 'FLUMPY', 'NOODL', 'TURBO'];
const ARCHETYPES = [
  ['rug', 20], ['baleias', 15], ['snipers', 15], ['bom', 20], ['meh', 20], ['morto', 10],
];

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const id = () => Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12);

function pickArchetype() {
  let r = Math.random() * 100;
  for (const [name, w] of ARCHETYPES) { if ((r -= w) < 0) return name; }
  return 'meh';
}

export class DemoFeed extends EventEmitter {
  mode = 'demonstração (dados inventados)';
  #subs = new Set();
  #sims = new Map();
  #timers = [];

  start() {
    setTimeout(() => this.emit('status', 'conectado'), 10);
    this.#timers.push(setInterval(() => this.#spawn(), 2500));
    this.#timers.push(setInterval(() => this.#step(), 250));
    return this;
  }

  stop() { this.#timers.forEach(clearInterval); }
  subscribeTrades(m) { m.forEach((x) => this.#subs.add(x)); }
  unsubscribeTrades(m) { m.forEach((x) => this.#subs.delete(x)); }

  #spawn() {
    const kind = pickArchetype();
    const mint = id() + 'pump';
    const dev = id();
    const sim = {
      kind, mint, dev, born: Date.now(), vSol: 30, vTokens: 1_073_000_000,
      holders: new Map(), wallets: [], rugAt: rand(35, 120) * 1000, rugged: false,
      peakPhase: rand(60, 240) * 1000,
    };
    const devBuySol = kind === 'rug' ? rand(1, 3) : kind === 'baleias' ? rand(0.5, 1.5) : rand(0, 0.4);
    const devTokens = this.#buy(sim, dev, devBuySol, true);
    this.#sims.set(mint, sim);
    const sym = pick(NAMES) + (Math.random() < 0.5 ? '' : pick(['', 'AI', 'INU', 'X', '2']));
    this.emit('create', {
      txType: 'create', mint, traderPublicKey: dev, name: sym.toLowerCase(), symbol: sym,
      initialBuy: devTokens, solAmount: devBuySol,
      vSolInBondingCurve: sim.vSol, vTokensInBondingCurve: sim.vTokens, marketCapSol: this.#mcap(sim),
    });
    if (kind === 'snipers') {
      for (let i = 0; i < 12; i++) setTimeout(() => this.#trade(sim, this.#newWallet(sim), 'buy', rand(0.8, 2)), rand(50, 900));
    }
    if (kind === 'baleias') {
      for (let i = 0; i < 4; i++) setTimeout(() => this.#trade(sim, this.#newWallet(sim), 'buy', rand(4, 9)), rand(3000, 15000));
    }
  }

  #mcap(s) { return (s.vSol / s.vTokens) * 1_000_000_000; }
  #newWallet(s) { const w = id(); s.wallets.push(w); return w; }

  #buy(s, who, sol) {
    const tokens = tokensForSol(s.vSol, s.vTokens, sol * 0.99);
    s.vSol += sol * 0.99; s.vTokens -= tokens;
    s.holders.set(who, (s.holders.get(who) || 0) + tokens);
    return tokens;
  }

  #sell(s, who, tokens) {
    const sol = solForTokens(s.vSol, s.vTokens, tokens);
    s.vSol -= sol; s.vTokens += tokens;
    const left = (s.holders.get(who) || 0) - tokens;
    if (left <= 1) s.holders.delete(who); else s.holders.set(who, left);
    return sol * 0.99;
  }

  #trade(s, who, type, amount) {
    let tokenAmount, solAmount;
    if (type === 'buy') { solAmount = amount; tokenAmount = this.#buy(s, who, amount); }
    else { tokenAmount = amount; solAmount = this.#sell(s, who, amount); }
    if (!this.#subs.has(s.mint)) return;
    this.emit('trade', {
      txType: type, mint: s.mint, traderPublicKey: who, tokenAmount, solAmount,
      vSolInBondingCurve: s.vSol, vTokensInBondingCurve: s.vTokens, marketCapSol: this.#mcap(s),
    });
  }

  #step() {
    const now = Date.now();
    for (const s of this.#sims.values()) {
      const age = now - s.born;
      if (age > 8 * 60_000) { this.#sims.delete(s.mint); continue; }

      // o golpe: o dev despeja tudo
      if (s.kind === 'rug' && !s.rugged && age > s.rugAt) {
        s.rugged = true;
        const t = s.holders.get(s.dev);
        if (t) this.#trade(s, s.dev, 'sell', t);
        continue;
      }

      const activity = { morto: 0.08, meh: 0.5, bom: 0.7, rug: 0.6, baleias: 0.5, snipers: 0.6 }[s.kind];
      if (Math.random() > activity) continue;

      let buyBias = { morto: 0.4, meh: 0.5, bom: 0.62, rug: 0.6, baleias: 0.52, snipers: 0.5 }[s.kind];
      if (age > s.peakPhase) buyBias -= 0.2;            // toda moeda uma hora cansa
      if (s.rugged) buyBias = 0.15;                      // pânico depois do rug

      const holders = [...s.holders.keys()].filter((w) => w !== s.dev);
      if (Math.random() < buyBias || holders.length === 0) {
        const who = Math.random() < 0.7 || s.wallets.length === 0 ? this.#newWallet(s) : pick(s.wallets);
        this.#trade(s, who, 'buy', rand(0.05, 0.8));
      } else {
        const who = pick(holders);
        const has = s.holders.get(who);
        this.#trade(s, who, 'sell', has * (Math.random() < 0.6 ? 1 : rand(0.2, 0.7)));
      }
    }
  }
}
