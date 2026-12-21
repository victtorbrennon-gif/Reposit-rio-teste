// Feed real e gratuito: WebSocket público da PumpPortal com os tokens novos da pump.fun
// e os trades de cada token. Não precisa de chave e não pede carteira.
import { EventEmitter } from 'node:events';

const URL = 'wss://pumpportal.fun/api/data';

export class PumpPortalFeed extends EventEmitter {
  mode = 'ao vivo (pump.fun)';
  #ws = null;
  #subs = new Set();
  #retry = 0;
  #closed = false;

  start() { this.#connect(); return this; }

  stop() { this.#closed = true; this.#ws?.close(); }

  #connect() {
    this.emit('status', 'conectando');
    const ws = new WebSocket(URL);
    this.#ws = ws;
    ws.addEventListener('open', () => {
      this.#retry = 0;
      this.emit('status', 'conectado');
      this.#send({ method: 'subscribeNewToken' });
      if (this.#subs.size) this.#send({ method: 'subscribeTokenTrade', keys: [...this.#subs] });
    });
    ws.addEventListener('message', (msg) => {
      let ev;
      try { ev = JSON.parse(msg.data); } catch { return; }
      if (ev.txType === 'create') this.emit('create', ev);
      else if (ev.txType === 'buy' || ev.txType === 'sell') this.emit('trade', ev);
    });
    ws.addEventListener('close', () => {
      if (this.#closed) return;
      this.emit('status', 'reconectando');
      const wait = Math.min(30_000, 1000 * 2 ** this.#retry++);
      setTimeout(() => this.#connect(), wait);
    });
    ws.addEventListener('error', () => {}); // o 'close' cuida da reconexão
  }

  #send(obj) {
    if (this.#ws?.readyState === WebSocket.OPEN) this.#ws.send(JSON.stringify(obj));
  }

  subscribeTrades(mints) {
    const add = mints.filter((m) => !this.#subs.has(m));
    add.forEach((m) => this.#subs.add(m));
    if (add.length) this.#send({ method: 'subscribeTokenTrade', keys: add });
  }

  unsubscribeTrades(mints) {
    const del = mints.filter((m) => this.#subs.delete(m));
    if (del.length) this.#send({ method: 'unsubscribeTokenTrade', keys: del });
  }
}
