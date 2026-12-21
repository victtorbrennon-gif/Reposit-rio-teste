// Feed direto da blockchain: assina os logs do programa da pump.fun num nó RPC da Solana
// e decodifica os eventos de criação (CreateEvent) e de compra/venda (TradeEvent).
// Funciona com o RPC público (grátis, mas limitado) ou com uma chave grátis da Helius.
import { EventEmitter } from 'node:events';
import { createHash } from 'node:crypto';

export const PUMP_PROGRAM = '6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P';
const LAMPORTS = 1e9;
const TOKEN_DECIMALS = 1e6;
const INITIAL_VSOL = 30;
const INITIAL_VTOKENS = 1_073_000_000;

const disc = (name) => createHash('sha256').update(`event:${name}`).digest().subarray(0, 8);
const CREATE_DISC = disc('CreateEvent');
const TRADE_DISC = disc('TradeEvent');

const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export function base58(buf) {
  let n = BigInt('0x' + (buf.toString('hex') || '0'));
  let out = '';
  while (n > 0n) { out = B58[Number(n % 58n)] + out; n /= 58n; }
  for (const b of buf) { if (b === 0) out = '1' + out; else break; }
  return out;
}

class Reader {
  constructor(buf, off = 8) { this.b = buf; this.o = off; }
  u8() { return this.b.readUInt8(this.o++); }
  u64() { const v = this.b.readBigUInt64LE(this.o); this.o += 8; return Number(v); }
  i64() { const v = this.b.readBigInt64LE(this.o); this.o += 8; return Number(v); }
  key() { const k = base58(this.b.subarray(this.o, this.o + 32)); this.o += 32; return k; }
  str() { const n = this.b.readUInt32LE(this.o); this.o += 4; const s = this.b.toString('utf8', this.o, this.o + n); this.o += n; return s; }
}

/** Transforma uma linha "Program data: ..." num evento no formato que o resto do robô usa. */
export function decodeEvent(base64) {
  const buf = Buffer.from(base64, 'base64');
  if (buf.length < 8) return null;
  const d = buf.subarray(0, 8);
  try {
    if (d.equals(CREATE_DISC)) {
      const r = new Reader(buf);
      const name = r.str(), symbol = r.str(), uri = r.str();
      const mint = r.key(); r.key(); /* bonding curve */ const user = r.key();
      return {
        txType: 'create', mint, traderPublicKey: user, name, symbol, uri, initialBuy: 0,
        vSolInBondingCurve: INITIAL_VSOL, vTokensInBondingCurve: INITIAL_VTOKENS,
        marketCapSol: (INITIAL_VSOL / INITIAL_VTOKENS) * 1e9,
      };
    }
    if (d.equals(TRADE_DISC)) {
      const r = new Reader(buf);
      const mint = r.key();
      const solAmount = r.u64() / LAMPORTS;
      const tokenAmount = r.u64() / TOKEN_DECIMALS;
      const isBuy = r.u8() === 1;
      const user = r.key();
      r.i64(); // timestamp
      const vSol = r.u64() / LAMPORTS;
      const vTokens = r.u64() / TOKEN_DECIMALS;
      return {
        txType: isBuy ? 'buy' : 'sell', mint, traderPublicKey: user, solAmount, tokenAmount,
        vSolInBondingCurve: vSol, vTokensInBondingCurve: vTokens, marketCapSol: (vSol / vTokens) * 1e9,
      };
    }
  } catch { return null; }
  return null;
}

export class SolanaLogsFeed extends EventEmitter {
  #ws = null;
  #subs = new Set();
  #retry = 0;
  #closed = false;
  #lastMsg = 0;
  #watchdog = null;
  #seen = new Set();

  constructor(url, label) {
    super();
    this.url = url;
    this.mode = `ao vivo (pump.fun via ${label})`;
  }

  start() {
    this.#connect();
    // se o nó parar de mandar dados sem fechar a conexão, reconecta
    this.#watchdog = setInterval(() => {
      if (this.#ws && Date.now() - this.#lastMsg > 60_000) this.#ws.close();
    }, 15_000);
    return this;
  }

  stop() { this.#closed = true; clearInterval(this.#watchdog); this.#ws?.close(); }

  #connect() {
    this.emit('status', 'conectando');
    const ws = new WebSocket(this.url);
    this.#ws = ws;
    this.#lastMsg = Date.now();
    ws.addEventListener('open', () => {
      this.#retry = 0;
      ws.send(JSON.stringify({
        jsonrpc: '2.0', id: 1, method: 'logsSubscribe',
        params: [{ mentions: [PUMP_PROGRAM] }, { commitment: 'processed' }],
      }));
    });
    ws.addEventListener('message', (msg) => {
      this.#lastMsg = Date.now();
      let m;
      try { m = JSON.parse(msg.data); } catch { return; }
      if (m.id === 1) {
        if (m.error) { this.emit('status', `erro do RPC: ${m.error.message}`); return; }
        this.emit('status', 'conectado');
        return;
      }
      const v = m.params?.result?.value;
      if (!v || v.err) return;
      // a mesma transação pode chegar mais de uma vez, e o mesmo evento pode aparecer
      // repetido nos logs: conta cada um só uma vez
      if (this.#seen.has(v.signature)) return;
      this.#seen.add(v.signature);
      if (this.#seen.size > 50_000) this.#seen = new Set([...this.#seen].slice(-25_000));
      const lines = new Set((v.logs || []).filter((l) => l.startsWith('Program data: ')));
      for (const line of lines) {
        const ev = decodeEvent(line.slice(14));
        if (!ev) continue;
        ev.signature = v.signature;
        if (ev.txType === 'create') this.emit('create', ev);
        else if (this.#subs.has(ev.mint)) this.emit('trade', ev);
      }
    });
    ws.addEventListener('close', () => {
      if (this.#closed) return;
      this.emit('status', 'reconectando');
      const wait = Math.min(30_000, 1000 * 2 ** this.#retry++);
      setTimeout(() => this.#connect(), wait);
    });
    ws.addEventListener('error', () => {});
  }

  subscribeTrades(mints) { mints.forEach((m) => this.#subs.add(m)); }
  unsubscribeTrades(mints) { mints.forEach((m) => this.#subs.delete(m)); }
}
