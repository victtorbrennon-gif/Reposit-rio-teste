// Servidor do painel: entrega a página e manda o estado do robô a cada segundo (SSE).
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';

export function startServer(engine, port) {
  const html = () => readFileSync(new URL('../public/index.html', import.meta.url));
  const server = createServer((req, res) => {
    if (req.url === '/' || req.url === '/index.html') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return res.end(html());
    }
    if (req.url === '/api/state') {
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify(engine.snapshot()));
    }
    if (req.url === '/events') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' });
      const send = () => res.write(`data: ${JSON.stringify(engine.snapshot())}\n\n`);
      send();
      const t = setInterval(send, 1000);
      req.on('close', () => clearInterval(t));
      return;
    }
    res.writeHead(404); res.end('não encontrado');
  });
  // só no seu computador: ninguém de fora da sua máquina acessa o painel
  server.listen(port, '127.0.0.1');
  return server;
}
