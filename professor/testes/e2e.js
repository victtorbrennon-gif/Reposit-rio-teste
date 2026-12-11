// Teste de ponta a ponta do Professor: serve a pasta, abre no Chromium com um Claude falso e confere as telas.
// Rodar: cd professor && node testes/e2e.js
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const http = require('http');
const path = require('path');

const RAIZ = path.resolve(__dirname, '..');
const PORTA = 8790;
const URL = `http://127.0.0.1:${PORTA}/index.html`;

const esperarServidor = () => new Promise((resolve, reject) => {
  let tentativas = 0;
  const tentar = () => {
    http.get(URL, (r) => { r.resume(); resolve(); }).on('error', () => {
      if (++tentativas > 50) reject(new Error('servidor não subiu')); else setTimeout(tentar, 100);
    });
  };
  tentar();
});

(async () => {
  const srv = spawn('python3', ['-m', 'http.server', String(PORTA), '--bind', '127.0.0.1'], { cwd: RAIZ, stdio: 'ignore' });
  let falhas = 0;
  const ok = (cond, nome, extra = '') => { console.log(`${cond ? '✓' : 'x'} ${nome}${cond || !extra ? '' : ' — ' + extra}`); if (!cond) falhas++; };
  const browser = await chromium.launch();
  const erros = [];
  try {
    await esperarServidor();
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 } });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    const page = await ctx.newPage();
    page.on('pageerror', (e) => erros.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') erros.push('console: ' + m.text()); });
    await page.clock.install({ time: new Date('2026-12-10T19:00:00') });
    await page.addInitScript({ path: path.join(__dirname, 'db-falso.js') });
    await page.addInitScript({ path: path.join(__dirname, 'claude-falso.js') });

    const tela = (nome) => page.waitForSelector(`#tela[data-tela="${nome}"]`, { timeout: 8000 });
    const dump = () => page.evaluate(() => window.__db.dump());
    const roteiro = (...itens) => page.evaluate((xs) => { window.__roteiro.push(...xs); }, itens);
    const chamadas = () => page.evaluate(() => window.__chamadas);
    const esperarChamadas = (n) => page.waitForFunction((k) => window.__chamadas.length >= k && document.body.dataset.pensando === '0', n, { timeout: 8000 });
    const texto = (sel) => page.textContent(sel);
    const segundos = (s) => { const [m, ss] = s.trim().split(':').map(Number); return m * 60 + ss; };

    // 1. configurar
    await page.goto(URL);
    await tela('configurar');
    ok(Object.keys(await dump()).every((k) => !k.startsWith('professor/')), '1a. nada é gravado antes de Salvar');
    await page.fill('#nome1', 'Victor');
    await page.fill('#nome2', 'Márcia');
    await page.click('#salvar');
    await tela('inicio');
    const turma = (await dump())['professor/turma'];
    ok(turma && JSON.stringify(turma.alunos) === JSON.stringify([{ id: 'aluno1', nome: 'Victor' }, { id: 'aluno2', nome: 'Márcia' }]), '1b. Salvar grava a turma com aluno1 e aluno2');

    // 2. início
    ok((await page.isVisible('text=Quem está na aula hoje?')) && (await page.isChecked('#presente-aluno1')) && (await page.isChecked('#presente-aluno2')), '2a. "Quem está na aula hoje?" com os dois marcados');
    ok((await texto('#comecar')).trim() === 'Começar a aula de hoje', '2b. botão "Começar a aula de hoje"');

    // 3. diagnóstico
    await roteiro({ partes: ['@pt <b>Olá</b>\n', '@es ¿Qué tal?\n@vez Victor'] });
    await page.click('#comecar');
    await tela('aula');
    await esperarChamadas(1);
    const c1 = await chamadas();
    ok(c1[0][0].content.includes('Converse para descobrir em que unidade cada um começa.'), '3. primeira aula é diagnóstico');

    // 4. streaming, texto puro e vez
    const log = await page.evaluate(() => window.__log);
    const iFala = log.findIndex((e) => e[0] === 'fala' && e[1] === '<b>Olá</b>');
    const iParte = log.findIndex((e) => e[0] === 'parte' && e[1] === 1);
    ok(iFala >= 0 && iFala < iParte, '4a. a primeira fala vai para a voz antes do resto chegar', JSON.stringify(log));
    const primeira = await page.textContent('#transcricao .fala.prof .txt');
    const temNegrito = await page.$('#transcricao b');
    ok(primeira === '<b>Olá</b>' && !temNegrito, '4b. texto do Claude aparece como texto, não HTML', primeira);
    ok((await texto('#vez')).trim() === 'Vez de: Victor', '4c. "Vez de: Victor"');

    // 5. ditado editável
    await page.click('#mic');
    await page.evaluate(() => window.__ditar('ola que tal'));
    ok((await page.inputValue('#caixa')) === 'ola que tal' && (await page.isEditable('#caixa')), '5a. texto ditado cai na caixa editável');
    await page.fill('#caixa', '');
    ok(await page.isDisabled('#enviar'), '5b. Enviar desligado com a caixa vazia');

    // 6. limite de uso
    await roteiro('@es ¡Muy bien!\n@vez Márcia');
    await page.evaluate(() => { window.__falhar = 'rate_limited'; });
    await page.fill('#caixa', 'Hola, ¿qué tal?');
    await page.click('#enviar');
    await page.waitForSelector('#aviso:not([hidden])', { timeout: 8000 });
    ok((await texto('#aviso')).includes('O professor precisa de um minuto.'), '6a. aviso de limite de uso');
    const n6 = (await chamadas()).length;
    await page.click('#tentar');
    await esperarChamadas(n6 + 1);
    const c6 = await chamadas();
    ok(JSON.stringify(c6[n6]) === JSON.stringify(c6[n6 - 1]), '6b. "Tentar de novo" repete a mesma chamada');
    ok((await texto('#vez')).trim() === 'Vez de: Márcia' && (await page.isHidden('#aviso')), '6c. a aula continua');

    // 7. Passo e Em português
    await roteiro('@es ¿Cómo te llamas?\n@modelo Me llamo Márcia.\n@vez Márcia');
    await page.fill('#caixa', 'Bien');
    await page.click('#enviar');
    await esperarChamadas(n6 + 2);
    await roteiro('@es Vale.\n@vez Márcia');
    await page.click('#passo');
    await esperarChamadas(n6 + 3);
    const sistema = await page.$$eval('#transcricao .fala.sistema', (els) => els.map((e) => e.textContent).join(' | '));
    ok(sistema.includes('Me llamo Márcia.'), '7a. "Passo" mostra a resposta modelo', sistema);
    await roteiro('@pt Tudo bem.\n@vez Márcia');
    await page.click('#em-portugues');
    await esperarChamadas(n6 + 4);
    const c7 = await chamadas();
    const ultimaMsg = c7[c7.length - 1].slice(-1)[0].content;
    ok(ultimaMsg.startsWith('[Márcia pediu: traduza para o português'), '7b. "Em português" pede a tradução', ultimaMsg);

    // 8. +5 minutos
    const antes = segundos(await texto('#relogio'));
    await page.click('#mais5');
    const depois = segundos(await texto('#relogio'));
    ok(depois - antes >= 297 && depois - antes <= 301, '8. "+5 minutos" soma 5:00 ao relógio', `${antes} -> ${depois}`);

    // 9. recarregar no meio
    const blocoAntes = (await texto('#bloco-nome')).trim();
    await page.reload();
    await tela('inicio');
    ok((await texto('#comecar')).trim() === 'Continuar a aula de hoje', '9a. "Continuar a aula de hoje" depois de recarregar');
    await page.click('#comecar');
    await tela('aula');
    const falasDepois = await page.$$eval('#transcricao .fala', (els) => els.length);
    ok((await texto('#bloco-nome')).trim() === blocoAntes && falasDepois > 3, '9b. volta ao mesmo bloco com a conversa na tela', `${blocoAntes} / ${falasDepois} falas`);

    // 10. sem permissão
    await page.evaluate(() => { window.__falhar = 'not_granted'; });
    await page.fill('#caixa', 'Hola');
    await page.click('#enviar');
    await page.waitForSelector('#aviso:not([hidden])', { timeout: 8000 });
    ok((await texto('#aviso')).includes('Sem permissão para o professor falar com o Claude.'), '10. aviso de falta de permissão');

    // 11. console limpo
    ok(erros.length === 0, '11. nenhum erro no console', erros.join(' || '));

    const esperarDb = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 5000 }).then(() => true, () => false);

    // 12. fim do diagnóstico
    await roteiro('@pt Pronto, já sei por onde cada um começa.\n@fim',
      '@pt Victor começa na unidade 3 e Márcia na 1.\n@nivel Victor | a1-03\n@nivel Márcia | a1-01\n@resumo Hoje conversamos.\n@historia Ana vive en Madrid. Trabaja en un bar.\n@tarefa ditado | Façam o ditado da história.\n@fim');
    await page.fill('#caixa', 'Vale');
    await page.click('#enviar');
    await tela('fim');
    const fimTxt = await texto('#tela');
    ok(fimTxt.includes('Hoje conversamos.') && fimTxt.includes('Façam o ditado da história.'), '12a. a tela de fim mostra o resumo e a tarefa', fimTxt);
    const d12 = await dump();
    const aula12 = d12['professor/turma/aulas/2026-12-10'];
    ok(d12['professor/turma/alunos/aluno1'].unidade === 'a1-03' && aula12.terminada === true && aula12.estado === null, '12b. Victor vai para a1-03 e a aula fica terminada', JSON.stringify(aula12).slice(0, 200));

    // 13. cartão da tarefa e "Feito"
    await page.click('#voltar');
    await tela('inicio');
    ok((await page.isVisible('#tarefa')) && (await texto('#tarefa')).includes('Façam o ditado da história.'), '13a. o início mostra a tarefa de casa');
    await page.click('#feito-aluno1');
    ok(await esperarDb(() => { const a = window.__db.dump()['professor/turma/aulas/2026-12-10']; return a.tarefa.feito.aluno1 === true; }), '13b. "Feito" do Victor fica gravado');

    // 14. ditado
    await page.click('#fazer-ditado');
    await tela('ditado');
    const leu1 = await esperarDb(() => window.__falas.some((f) => f.text === 'Ana vive en Madrid.'));
    ok(leu1, '14a. a voz lê "Ana vive en Madrid."');
    for (const w of ['Ana', 'vive', 'en', 'Madrid']) await page.fill('.digita', w);
    await esperarDb(() => window.__falas.some((f) => f.text === 'Trabaja en un bar.'));
    for (const w of ['Trabaja', 'en', 'un', 'bar']) await page.fill('.digita', w);
    const feito14 = await page.waitForSelector('text=Ditado feito!', { timeout: 5000 }).then(() => true, () => false);
    const gravou14 = await esperarDb(() => { const a = window.__db.dump()['professor/turma/aulas/2026-12-10']; return a.tarefa.feito.aluno2 === true; });
    ok(feito14 && gravou14, '14b. "Ditado feito!" e a tarefa marcada para os dois');

    // 15. progresso
    await page.click('#voltar');
    await tela('inicio');
    await page.click('#ir-progresso');
    await tela('progresso');
    const cartoes = await page.$$eval('.aluno-prog', (els) => els.map((e) => e.innerText));
    ok(cartoes.length === 2 && cartoes[0].includes('Unidade 3 de 42: Números y datos') && cartoes.every((c) => /(^|\D)1 aula\b/.test(c)), '15. progresso com unidade e "1 aula"', cartoes.join(' || '));

    // 16. ajustes
    await page.click('#voltar');
    await tela('inicio');
    await page.click('#ir-ajustes');
    await tela('ajustes');
    const preenchido = (await page.inputValue('#nome1')) === 'Victor' && (await page.inputValue('#nome2')) === 'Márcia';
    const nFalas = await page.evaluate(() => window.__falas.length);
    await page.click('#testar-voz');
    await page.waitForFunction((n) => window.__falas.length >= n + 2, nFalas, { timeout: 5000 }).catch(() => {});
    const teste = await page.evaluate((n) => window.__falas.slice(n).map((f) => f.language), nFalas);
    ok(teste.includes('pt-BR') && teste.includes('es'), '16a. "Testar voz" toca a voz do português e a do espanhol', JSON.stringify(teste));
    await page.selectOption('#velocidade', '1.2');
    await page.click('#salvar');
    await tela('inicio');
    ok(preenchido && (await dump())['professor/turma'].velocidade === 1.2, '16. Ajustes vem preenchido e grava a velocidade 1,2');

    // 17. dia seguinte
    await page.clock.setSystemTime(new Date('2026-12-11T19:00:00'));
    await page.reload();
    await tela('inicio');
    await page.click('#comecar');
    await tela('aula');
    await esperarChamadas(1);
    const p17 = (await chamadas())[0][0].content;
    ok(p17.includes('Façam o ditado da história.') && p17.includes('No A1, explique em português'), '17a. aula normal no dia seguinte, com a tarefa anterior');
    await page.clock.setSystemTime(new Date('2026-12-12T19:00:00'));
    await page.reload();
    await tela('inicio');
    ok((await texto('#comecar')).trim() === 'Começar a aula de hoje', '17b. a aula de ontem que ficou pela metade não vira "Continuar"');

    // 18. produção escrita
    await page.evaluate(() => window.__db.doc('professor/turma/aulas/2026-12-11').set({
      data: '2026-12-11', terminada: true, estado: null, presentes: ['aluno1', 'aluno2'],
      tarefa: { tipo: 'producao', texto: 'Escrevam 3 frases.', feito: {}, producao: {} }
    }));
    await page.reload();
    await tela('inicio');
    ok((await page.isVisible('#producao-aluno1')) && (await page.isVisible('#producao-aluno2')), '18a. uma caixa de produção para cada aluno');
    const frase18 = 'Hoy he estudiado español con Márcia.';
    await page.fill('#producao-aluno1', frase18);
    await page.click('#guardar-aluno1');
    ok(await esperarDb((f) => { const t = window.__db.dump()['professor/turma/aulas/2026-12-11'].tarefa; return t.producao.aluno1 === f && t.feito.aluno1 === true; }, frase18), '18b. "Guardar" grava a produção do Victor');
    await page.click('#comecar');
    await esperarChamadas(1);
    ok((await chamadas())[0][0].content.includes(frase18), '18c. a aula seguinte recebe a produção escrita');

    ok(erros.length === 0, '18d. nenhum erro no console até o fim', erros.join(' || '));

    // 19. tema escolhido no Claude (data-theme na raiz) vence o tema do sistema
    const fundo = (tema) => page.evaluate((t) => { document.documentElement.dataset.theme = t; return getComputedStyle(document.body).backgroundColor; }, tema);
    await page.emulateMedia({ colorScheme: 'light' });
    const escuro = await fundo('dark');
    await page.emulateMedia({ colorScheme: 'dark' });
    const claro = await fundo('light');
    ok(escuro === 'rgb(20, 18, 16)' && claro === 'rgb(251, 248, 243)', '19. o tema do Claude (data-theme) vale nos dois sentidos', `${escuro} / ${claro}`);

    // 20. app aberto de um dia para o outro
    await page.click('#sair');
    await tela('inicio');
    const antes20 = JSON.stringify((await dump())['professor/turma/aulas/2026-12-12']);
    await page.clock.setSystemTime(new Date('2026-12-13T08:00:00'));
    const n20 = (await chamadas()).length;
    await page.click('#comecar');
    const virou = await page.waitForFunction(() => { const b = document.querySelector('#tela[data-tela="inicio"] #comecar'); return b && b.textContent.trim() === 'Começar a aula de hoje'; }, null, { timeout: 5000 }).then(() => true, () => false);
    ok(virou && (await chamadas()).length === n20 && JSON.stringify((await dump())['professor/turma/aulas/2026-12-12']) === antes20,
      '20a. "Continuar" de ontem, clicado hoje, não continua a aula de ontem: o início se atualiza');
    await page.evaluate(() => window.__db.doc('professor/turma/aulas/2026-12-13').set({ data: '2026-12-13', terminada: true, estado: null, presentes: ['aluno1', 'aluno2'], tarefa: null }));
    await page.reload();
    await tela('inicio');
    const feitaHoje = await page.isVisible('text=A aula de hoje está feita.');
    await page.clock.setSystemTime(new Date('2026-12-14T08:00:00'));
    await page.clock.runFor(61000);
    const voltou = await page.waitForSelector('#comecar', { timeout: 5000 }).then(() => true, () => false);
    ok(feitaHoje && voltou, '20b. o início aberto passa da meia-noite e oferece a aula do novo dia');
    ok(erros.length === 0, '20c. nenhum erro no console', erros.join(' || '));

    // 21. abertura sem a voz do Claude: Ajustes não troca a voz salva, e a aula avisa
    await page.evaluate(() => sessionStorage.setItem('sem-tts', '1'));
    await page.reload();
    await tela('inicio');
    await page.click('#ir-ajustes');
    await tela('ajustes');
    const vozMostrada = await page.inputValue('#voz');
    await page.click('#salvar');
    await tela('inicio');
    const vozSalva = (await dump())['professor/turma'].voz;
    ok(vozMostrada === 'buttery' && vozSalva === 'buttery', '21a. sem a voz do Claude nesta abertura, Ajustes mantém a voz escolhida', `${vozMostrada} / ${vozSalva}`);
    await page.click('#comecar');
    await tela('aula');
    ok(await page.isVisible('text=A voz do Claude não está disponível agora'), '21b. a aula avisa que está usando a voz do navegador');
    await page.evaluate(() => sessionStorage.removeItem('sem-tts'));
    ok(erros.length === 0, '21c. nenhum erro no console', erros.join(' || '));

    // 22. escolher de ouvido uma voz do navegador: Ajustes lista as vozes de espanhol, testa e guarda a escolhida
    await page.evaluate(() => sessionStorage.setItem('vozes-falsas', '1'));
    await page.click('#sair').catch(() => {});
    await page.reload();
    await tela('inicio');
    await page.click('#ir-ajustes');
    await tela('ajustes');
    const helena = 'navegador:Microsoft Helena - Spanish (Spain)';
    await page.waitForSelector(`#voz option[value="${helena}"]`, { state: 'attached', timeout: 5000 });
    const opcoes = await page.$$eval('#voz option', (os) => os.map((o) => o.value));
    ok(opcoes.indexOf('navegador:Google español') >= 0 && opcoes.indexOf('navegador:Google español') < opcoes.indexOf(helena) && opcoes.includes('buttery'),
      '22a. Ajustes lista as vozes do Claude e cada voz de espanhol do navegador, a mais natural primeiro', opcoes.join(' | '));
    await page.selectOption('#voz', helena);
    await page.waitForFunction(() => /Helena/.test(document.querySelector('#vozes-usadas').textContent), null, { timeout: 5000 });
    ok(/Maria/.test(await page.textContent('#vozes-usadas')), '22b. mostra a voz de espanhol escolhida e a de português da mesma família');
    await page.click('#testar-voz');
    await page.waitForFunction(() => window.__faladasNavegador.length >= 2, null, { timeout: 5000 });
    const faladas22 = await page.evaluate(() => window.__faladasNavegador.map((f) => f[0]));
    ok(faladas22.includes('Microsoft Helena - Spanish (Spain)') && faladas22.includes('Microsoft Maria - Portuguese (Brazil)'), '22c. o teste fala com a voz escolhida', faladas22.join(' | '));
    await page.waitForTimeout(300);
    const diag = (await dump())['professor/diagnostico'] || null;
    ok(diag && diag.vozes.length === 5 && diag.vozes.some((v) => v.nome === 'Google español' && v.lang === 'es-ES') && diag.vozClaude === true && diag.estadoVozClaude && diag.estadoVozClaude.resultado === 'na hora' && diag.teste.voz === 'navegador:Microsoft Helena - Spanish (Spain)' && typeof diag.navegador === 'string',
      '22f. Ajustes anota no db as vozes do computador e o resultado do teste de voz', JSON.stringify(diag));
    await page.click('#salvar');
    await tela('inicio');
    const salva22 = (await dump())['professor/turma'].voz;
    await page.click('#ir-ajustes');
    await tela('ajustes');
    await page.waitForSelector(`#voz option[value="${helena}"]`, { state: 'attached', timeout: 5000 });
    ok(salva22 === helena && (await page.inputValue('#voz')) === helena, '22d. a voz escolhida fica guardada', `${salva22} / ${await page.inputValue('#voz')}`);
    await page.evaluate(() => sessionStorage.removeItem('vozes-falsas'));
    ok(erros.length === 0, '22e. nenhum erro no console', erros.join(' || '));
  } catch (e) {
    console.log('x erro no teste:', e.message.split('\n')[0]);
    falhas++;
  } finally {
    await browser.close();
    srv.kill();
  }
  if (falhas) { console.log(`${falhas} falha(s)`); process.exit(1); }
  console.log('TUDO CERTO');
})();
