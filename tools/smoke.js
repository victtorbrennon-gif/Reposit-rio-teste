// Teste de fumaça: abre o app num navegador de verdade (versão web, dados só no aparelho),
// passa por todas as abas e confere se nada quebrou.
// Uso: node tools/smoke.js   (captura em $SMOKE_OUT, padrão /tmp)
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
const OUT = process.env.SMOKE_OUT || '/tmp';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };

function serve() {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    const file = path.join(root, url === '/' ? 'index.html' : url);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

(async () => {
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const errors = [];
  const fail = (msg) => errors.push(msg);
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', (e) => fail('pageerror: ' + e.message));
    page.on('console', (m) => {
      if (m.type() !== 'error') return;
      const loc = (m.location() && m.location().url) || '';
      if (/Failed to load resource/.test(m.text()) && !loc.startsWith(base)) return; // CDN fora do ar no teste
      fail('console: ' + m.text());
    });
    await page.goto(base + 'index.html');
    await page.waitForSelector('.tabs button');

    // Todas as abas abrem sem erro
    for (const view of await page.$$eval('.tabs button', (bs) => bs.map((b) => b.dataset.view))) {
      await page.click(`.tabs button[data-view="${view}"]`);
      await page.waitForTimeout(150);
    }

    // Aba Espanha
    if (!(await page.$('.tabs button[data-view="espanha"]'))) fail('sem a aba Espanha');
    else {
      await page.click('.tabs button[data-view="espanha"]');
      const cards = await page.$$eval('#esp .card', (c) => c.length);
      if (!cards) fail('#esp sem cartões');
      const txt = await page.textContent('#esp');
      if (!txt.includes('setembro de 2029')) fail('#esp não fala de setembro de 2029');
      await page.screenshot({ path: path.join(OUT, 'smoke-espanha.png'), fullPage: true });
    }

    // Estudo: trilha de tráfego pago primeiro, e dá para trocar para a do Claude
    await page.click('.tabs button[data-view="estudo"]');
    if (!(await page.textContent('#study')).includes('Trilha Tráfego pago')) fail('Estudo não abre na trilha de tráfego pago');
    const toClaude = await page.$('#study .study-switch button:nth-child(2)');
    if (!toClaude) fail('Estudo sem a escolha de trilha');
    else {
      await toClaude.click();
      if (!(await page.textContent('#study')).includes('Trilha Mestre no Claude')) fail('a troca para a trilha do Claude não funcionou');
    }

    // Metas de dinheiro com Finanças de mentira (a versão web não tem banco)
    await page.evaluate(() => {
      fin = { income: [], bills: [], debts: [],
        goal: { name: 'Reserva', target: 1000, saved: 100, schedule: [{ from: '2027-01', monthly: 100 }] },
        trip: { name: 'Espanha', target: 5000, saved: 0, schedule: [{ from: '2027-03', monthly: 200 }] } };
      finStatus = 'ok';
      show('financas');
    });
    const finGoals = await page.$$eval('#fin .fin-goal h2', (h) => h.map((x) => x.textContent));
    if (finGoals.length !== 2 || !finGoals[1].includes('Espanha')) fail('Finanças sem as duas metas: ' + JSON.stringify(finGoals));
    await page.evaluate(() => show('espanha'));
    if (!(await page.$('#esp .fin-goal'))) fail('aba Espanha sem a meta de dinheiro');
    else {
      await page.fill('#esp .fin-goal input', '300');
      await page.click('#esp .fin-goal button[type="submit"]');
      const after = await page.textContent('#esp .fin-goal');
      if (!/300/.test(after)) fail('salvar a meta na aba Espanha não atualizou o valor');
    }

    // Resumo da semana (o mesmo texto que o botão de Mais copia) traz a Espanha e o tráfego pago
    const summary = await page.evaluate(() => weeklySummary());
    if (!summary.includes('ESPANHA')) fail('resumo da semana sem a Espanha');
    if (!summary.includes('TRÁFEGO PAGO')) fail('resumo da semana sem a trilha de tráfego pago');

    // 7 abas numa tela de 360 px
    await page.setViewportSize({ width: 360, height: 780 });
    const over = await page.$$eval('.tabs button', (bs) => bs.filter((b) => b.scrollWidth > b.clientWidth).map((b) => b.dataset.view));
    if (over.length) fail('rótulo vazando na aba: ' + over.join(', '));
  } finally {
    await browser.close();
    server.close();
  }
  if (errors.length) { console.error('FALHOU:\n- ' + errors.join('\n- ')); process.exit(1); }
  console.log('smoke ok');
})().catch((e) => { console.error(e); process.exit(1); });
