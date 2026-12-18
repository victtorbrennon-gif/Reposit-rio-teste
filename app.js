'use strict';

// ---------- Estado e armazenamento ----------
const KEY = 'minha-rotina-v1';
const APP_VERSION = '9.2';
// Aba Estudo religada em 17/12/2026 (trilha de tráfego pago). Para pausar: false. Os dados do estudo ficam guardados.
const STUDY_ON = true;
// Dentro do Claude (artifact) os dados ficam online no banco do artifact; fora dele, só no aparelho.
const IN_CLAUDE = !!(window.claude && typeof window.claude.use === 'function');
const NEW_APP_URL = 'https://claude.ai/artifact/AJ2totqj2CjhetECE5RrwH'; // endereço do app novo (artifact)
const ICS_BASE = 'victtorbrennon-gif.github.io/Reposit-rio-teste/';
const CONFIG_FIELDS = ['items', 'presetVersion', 'loads', 'body', 'shop', 'waterGoal', 'startDate', 'skin', 'glass', 'study', 'esp', 'layout', 'layoutV', 'seenLvl', 'retroSeen'];
const PERIODS = { manha: '🌅 Manhã', tarde: '☀️ Tarde', noite: '🌙 Noite' };
const DAY_NAMES = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

const uid = () => Math.random().toString(36).slice(2, 10);

const DEFAULT_STATE = {
  items: presetItems(),
  presetVersion: 0, // versão da rotina sugerida (plan.js) já aplicada ou recusada
  wk: {},     // { 'AAAA-MM-DD': [índices dos exercícios feitos] }
  sets: {},   // { 'AAAA-MM-DD': { índiceDoExercício: [{ r: repetições, kg }] } }
  sleep: {}, // { 'AAAA-MM-DD' (dia da noite): { bed: 'HH:MM', wake: 'HH:MM' } } placar de sono
  custom: {}, // { 'AAAA-MM-DD': { title, ex } } treino trocado só naquele dia (vale no lugar do treino da semana)
  check: {},  // { 'AAAA-MM-DD': { sleep: 'ruim'|'ok'|'bom', energy: 'baixa'|'ok'|'alta', sore: [músculos doloridos] } }
  loads: {},  // { 'nome do exercício': 'carga' }
  body: [],   // [{ d: 'AAAA-MM-DD', kg, cm }]
  shop: {},   // { 'item da lista de compras': true }
  esp: {},    // { 'AAAA-MM:posição': 'AAAA-MM-DD' em que foi feita } (plano Espanha, plan.js)
  study: {},  // { 'semana-tarefa': 'AAAA-MM-DD' em que foi feita, 'dia-AAAA-MM-DD': prática do dia } (trilha de estudo, plan.js)
  done: {},   // { 'AAAA-MM-DD': [ids] }
  water: {},  // { 'AAAA-MM-DD': n }
  notes: {},  // { 'AAAA-MM-DD': texto }
  waterGoal: 3, // garrafas de 1 L por dia
  skin: 'floresta', // tema: floresta | vinho | amanhecer | rubronegro
  layout: null, // modelo de layout: arena | zen | bento | brutal | painel | original (null = ainda não escolheu)
  glass: false, // modo Vidro (efeito liquid glass em CSS, por cima de qualquer tema)
  startDate: null, // primeiro dia de uso; dias anteriores não contam nas estatísticas
};

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...structuredClone(DEFAULT_STATE), ...JSON.parse(raw) };
  } catch (e) { /* armazenamento indisponível */ }
  return { ...structuredClone(DEFAULT_STATE), presetVersion: PRESET_VERSION };
}
function saveLocal() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignora */ }
}

// ---------- Sincronização com o banco do artifact ----------
// app/config guarda a configuração; days/AAAA-MM-DD guarda o que foi feito em cada dia.
let db = null;
let dbReady = false;
let saveTimer = null;
let writing = false;
let pendingSave = false;
let written = {}; // caminho -> JSON já gravado, pra só escrever o que mudou
// Para reconhecer confirmações atrasadas do banco: a última versão que este aparelho gravou
// em cada documento e as anteriores. Se chegar uma versão anterior, ela é velha e é ignorada.
const lastWrite = {};
const oldWrites = {};
function stable(v) {
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
  return JSON.stringify(v ?? null);
}
const isStale = (path, body) => {
  const s = stable(body);
  return s !== lastWrite[path] && (oldWrites[path] || []).includes(s);
};
let remoteConfig;  // undefined: ainda não chegou; null: não existe
let remoteDays = {};

function save() {
  saveLocal();
  setTimeout(renderGameChip); // XP novo aparece no topo na hora
  if (db && dbReady) {
    clearTimeout(saveTimer);
    setSync('saving');
    saveTimer = setTimeout(() => { saveTimer = null; flush(); }, 500);
  }
}

function docsFromState() {
  const out = { 'app/config': Object.fromEntries(CONFIG_FIELDS.map((f) => [f, state[f] ?? null])) };
  const keys = new Set([...Object.keys(state.done), ...Object.keys(state.water), ...Object.keys(state.notes), ...Object.keys(state.wk), ...Object.keys(state.sets), ...Object.keys(state.check || {}), ...Object.keys(state.custom || {}), ...Object.keys(state.sleep || {})]);
  for (const k of keys) {
    out['days/' + k] = { done: state.done[k] || [], water: state.water[k] || 0, note: state.notes[k] || '', wk: state.wk[k] || [], sets: state.sets[k] || {}, check: (state.check || {})[k] || {} };
    if ((state.custom || {})[k]) out['days/' + k].custom = state.custom[k];
    if ((state.sleep || {})[k]) out['days/' + k].sleep = state.sleep[k];
  }
  return out;
}

async function flush() {
  if (writing) { pendingSave = true; return; }
  writing = true;
  setSync('saving');
  try {
    for (const [path, body] of Object.entries(docsFromState())) {
      const json = JSON.stringify(body);
      if (written[path] === json) continue;
      await db.doc(path).set(body);
      written[path] = json;
      if (lastWrite[path]) oldWrites[path] = [...(oldWrites[path] || []), lastWrite[path]].slice(-20);
      lastWrite[path] = stable(body);
    }
    setSync('ok');
  } catch (e) {
    setSync(e && e.code === 'quota_exceeded' ? 'full' : 'error');
  }
  writing = false;
  if (pendingSave) { pendingSave = false; flush(); }
}

function applyRemote() {
  if (saveTimer || writing || !remoteConfig) return; // edição local em andamento tem prioridade
  const next = { ...structuredClone(DEFAULT_STATE), done: {}, water: {}, notes: {}, wk: {}, sets: {}, check: {}, custom: {}, sleep: {} };
  const cfgBody = Object.fromEntries(CONFIG_FIELDS.map((f) => [f, remoteConfig[f] ?? null]));
  const cfgSrc = isStale('app/config', cfgBody) ? state : remoteConfig; // confirmação velha: fica o que está no aparelho
  for (const f of CONFIG_FIELDS) if (cfgSrc[f] != null) next[f] = structuredClone(cfgSrc[f]);
  const days = { ...remoteDays };
  for (const [k, d] of Object.entries(days)) {
    const body = { done: d.done || [], water: d.water || 0, note: d.note || '', wk: d.wk || [], sets: d.sets || {}, check: d.check || {} };
    if (d.custom) body.custom = d.custom;
    if (d.sleep) body.sleep = d.sleep;
    if (isStale('days/' + k, body)) days[k] = { done: state.done[k], water: state.water[k], note: state.notes[k], wk: state.wk[k], sets: state.sets[k], check: (state.check || {})[k], custom: (state.custom || {})[k], sleep: (state.sleep || {})[k] };
  }
  // dia que este aparelho já gravou mas a lista do banco ainda não trouxe
  for (const p of Object.keys(lastWrite)) {
    const k = p.startsWith('days/') ? p.slice(5) : null;
    if (k && !(k in days)) days[k] = { done: state.done[k], water: state.water[k], note: state.notes[k], wk: state.wk[k], sets: state.sets[k], check: (state.check || {})[k], custom: (state.custom || {})[k], sleep: (state.sleep || {})[k] };
  }
  for (const [k, d] of Object.entries(days)) {
    if (d.done && d.done.length) next.done[k] = [...d.done];
    if (d.water) next.water[k] = d.water;
    if (d.note) next.notes[k] = d.note;
    if (d.wk && d.wk.length) next.wk[k] = [...d.wk];
    if (d.sets && Object.keys(d.sets).length) next.sets[k] = structuredClone(d.sets);
    if (d.check && Object.keys(d.check).length) next.check[k] = structuredClone(d.check);
    if (d.custom && Array.isArray(d.custom.ex) && d.custom.ex.length) next.custom[k] = structuredClone(d.custom);
    if (d.sleep && (d.sleep.bed || d.sleep.wake)) next.sleep[k] = { ...d.sleep };
  }
  if (!next.startDate) next.startDate = todayKey();
  state = next;
  applySkin(state.skin);
  written = Object.fromEntries(Object.entries(docsFromState()).map(([p, b]) => [p, JSON.stringify(b)]));
  saveLocal();
  renderAll();
}

const SYNC_TEXT = {
  loading: 'Conectando…', saving: 'Salvando…', ok: '☁️ Salvo online',
  offline: '⚠️ Sem conexão: mostrando dados salvos neste aparelho',
  error: '⚠️ Não consegui salvar. Tente de novo em instantes.',
  full: '⚠️ Espaço do app cheio. Avise o Claude.',
  nodb: '⚠️ Entre na sua conta do Claude para salvar online.',
};
function setSync(s) {
  const n = document.getElementById('sync');
  if (!n || !IN_CLAUDE) return;
  n.textContent = SYNC_TEXT[s] || '';
  n.dataset.state = s;
}

async function connectDb() {
  setSync('loading');
  const timer = setTimeout(() => { if (!dbReady) setSync('offline'); }, 10000);
  try { db = await window.claude.use('db'); } catch (e) { db = null; }
  if (!db) { clearTimeout(timer); setSync('nodb'); finStatus = 'nodb'; return; }
  connectFinance();
  let gotConfig = false;
  let gotDays = false;
  const update = () => {
    if (gotConfig && gotDays && !dbReady) { dbReady = true; clearTimeout(timer); setSync('ok'); }
    if (gotConfig && remoteConfig === null) showOnboarding();
    else if (remoteConfig) { hideOnboarding(); applyRemote(); }
    renderGameChip();
  };
  const onErr = () => { clearTimeout(timer); setSync('offline'); };
  db.doc('app/config').onSnapshot((snap) => {
    remoteConfig = snap.exists ? snap.data() : null;
    if (!snap.metadata.fromCache) gotConfig = true;
    update();
  }, onErr);
  db.collection('days').onSnapshot((snap) => {
    remoteDays = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
    if (!snap.metadata.fromCache) gotDays = true;
    update();
  }, onErr);
}

// Primeiro acesso ao app novo: começar do zero ou trazer os dados do app antigo
function showOnboarding() {
  const box = $('#onboarding');
  if (!box || !box.hidden) return;
  box.hidden = false;
  $('#today-list').hidden = true;
}
function hideOnboarding() {
  const box = $('#onboarding');
  if (box) box.hidden = true;
  $('#today-list').hidden = false;
}
function startFresh(data) {
  state = data ? { ...structuredClone(DEFAULT_STATE), ...data } : { ...structuredClone(DEFAULT_STATE), presetVersion: PRESET_VERSION };
  if (!state.startDate) state.startDate = todayKey();
  remoteConfig = Object.fromEntries(CONFIG_FIELDS.map((f) => [f, state[f]]));
  dbReady = true;
  hideOnboarding();
  saveLocal();
  flush();
  renderAll();
}
function parseBackup(txt) {
  const data = JSON.parse(txt);
  if (!data || !Array.isArray(data.items)) throw new Error('formato inválido');
  return data;
}

// ---------- Finanças ----------
// Ficam em data/users/<id>/finance: área privada de cada pessoa, que nem quem tem o link consegue ler.
// Nenhum valor fica no código do app.
let fin = null;
let finRef = null;
let finStatus = IN_CLAUDE ? 'loading' : 'web'; // loading | ok | empty | nodb | noid | error | web
let finWriting = false;
let finPending = false;

async function connectFinance() {
  let user = null;
  try { user = await window.claude.use('user'); } catch (e) { user = null; }
  const id = user ? await user.id() : null;
  if (!id) { finStatus = 'noid'; if (currentView === 'financas') renderFinance(); return; }
  finRef = db.doc(`data/users/${id}/finance`);
  finRef.onSnapshot((snap) => {
    if (finWriting || finPending) return; // edição local em andamento
    fin = snap.exists ? structuredClone(snap.data()) : null;
    finStatus = fin ? 'ok' : (snap.metadata.fromCache ? 'loading' : 'empty');
    if (currentView === 'financas') renderFinance();
    if (currentView === 'espanha') renderEspanha();
    if (currentView === 'dicas') renderMarket();
    if (currentView === 'gastos') renderGastos();
    if (currentView === 'hoje' && !document.querySelector('#spend-sheet')) renderToday();
    renderGameChip();
  }, () => { finStatus = 'error'; if (currentView === 'financas') renderFinance(); });
}

async function saveFin() {
  if (!finRef || !fin) return;
  if (finWriting) { finPending = true; return; }
  finWriting = true;
  try { await finRef.set(fin); } catch (e) { toast('Não consegui salvar. Tente de novo em instantes.'); }
  finWriting = false;
  if (finPending) { finPending = false; saveFin(); }
}

// Lê valores como 500, 500,50, 1.250,50 ou 500.50
function parseMoney(s) {
  let t = String(s).replace(/[R$\s]/g, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  return parseFloat(t);
}
const brl = (n) => (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const monthKey = () => todayKey().slice(0, 7);
// O mês das contas: o atual, ou o mês cadastrado se for mais à frente (contas de dezembro cadastradas em novembro)
const finMonth = () => (fin && fin.month && fin.month > monthKey() ? fin.month : monthKey());
const monthName = () => new Date(finMonth() + '-15T12:00:00').toLocaleDateString('pt-BR', { month: 'long' });

// Cartão de uma meta de dinheiro (Finanças e aba Espanha). Salvar atualiza fin e redesenha a aba atual.
function goalCard(g) {
  const saved = +g.saved || 0;
  const pct = Math.min(100, Math.round((saved / g.target) * 100));
  const mk = monthKey();
  const nowMonthly = goalMonthlyAt(g, mk) || +((goalSchedule(g, mk)[0] || {}).monthly) || 0;
  // Meta sem depósito fixo (Espanha: só o dinheiro do tráfego pago) não tem previsão de meses
  const monthsLeft = nowMonthly ? goalMonthsLeft(g, mk) : 0;
  const inp = el('input', { inputmode: 'decimal', placeholder: 'R$ guardado', 'aria-label': `Quanto já tem guardado: ${g.name || 'meta'}` });
  inp.value = saved ? String(saved).replace('.', ',') : '';
  return el('div', { class: 'card fin-goal' },
    el('h2', {}, `🎯 ${g.name || 'Meta'}`),
    el('p', { class: 'fin-goal-rule' }, nowMonthly ? `Guarde ${brl(nowMonthly)} todo mês` : 'Sem valor fixo por mês', el('small', {}, g.rule || 'No dia do salário, antes de qualquer gasto.')),
    el('div', { class: 'fin-bar' }, el('div', { style: `width:${pct}%` })),
    el('p', { class: 'small' }, `${brl(saved)} de ${brl(g.target)} (${pct}%)` + (monthsLeft ? ` · faltam uns ${monthsLeft} meses` : saved >= g.target ? ' · meta batida! 🎉' : '')),
    el('form', { class: 'row', onsubmit: (e) => {
      e.preventDefault();
      const v = parseMoney(inp.value);
      if (!Number.isFinite(v) || v < 0) { toast('Digite só o valor, por exemplo 500'); return; }
      g.saved = v; g.savedAt = todayKey();
      saveFin(); renderAll(); toast(`${g.name || 'Meta'} atualizada ✓`);
    } }, inp, el('button', { class: 'btn', type: 'submit' }, 'Atualizar')),
    g.note ? el('p', { class: 'muted small' }, g.note) : null);
}

function renderFinance() {
  const box = $('#fin');
  box.innerHTML = '';
  const msg = {
    web: 'As finanças só aparecem no app novo, dentro da sua conta do Claude.',
    loading: 'Carregando suas finanças…',
    empty: 'Suas finanças ainda não foram cadastradas. Mande seus ganhos e gastos para o Claude na conversa.',
    nodb: 'Entre na sua conta do Claude para ver suas finanças.',
    noid: 'Entre na sua conta do Claude para ver suas finanças.',
    error: 'Não consegui carregar suas finanças agora. Tente de novo em instantes.',
  }[finStatus];
  if (finStatus !== 'ok' || !fin) { box.append(el('div', { class: 'card empty' }, msg)); return; }

  const income = fin.income || [];
  const bills = fin.bills || [];
  const debts = fin.debts || [];
  const cashIn = income.filter((i) => i.kind !== 'voucher').reduce((s, i) => s + (+i.amount || 0), 0);
  const billsTotal = bills.reduce((s, b) => s + (+b.amount || 0), 0);
  // Folga do dia a dia: dinheiro que fica na conta até o próximo salário (lanche na rua, imprevisto)
  const buf = fin.buffer && +fin.buffer.amount ? fin.buffer : null;
  const left = cashIn - billsTotal - (buf ? +buf.amount : 0);
  let bufDays = null;
  if (buf && buf.until) {
    const ms = new Date(buf.until + 'T12:00:00') - daysAgo(0);
    bufDays = Math.max(1, Math.round(ms / 86400000));
  }
  const mk = finMonth();
  fin.paid = fin.paid || {};
  const paidNow = fin.paid[mk] || [];

  // Gastos do dia a dia
  const spMonth = spends().filter((x) => x.d.startsWith(monthKey()));
  box.append(el('div', { class: 'card spend-link' },
    el('div', { class: 'water-top' }, el('b', {}, '💸 Gastos do dia a dia'), el('span', { class: 'muted small' }, spMonth.length ? `${brl(sumV(spMonth))} no mês` : 'anote cada gasto'),
      el('div', { class: 'water-btns' }, el('button', { class: 'btn ghost', type: 'button', onclick: () => show('gastos') }, 'Análise'), el('button', { class: 'btn', type: 'button', onclick: openSpendSheet }, '+ gasto')))));

  // Próximo passo do plano
  const plan = fin.plan || [];
  fin.planDone = fin.planDone || [];
  const nextStep = plan.find((p) => !fin.planDone.includes(p));
  if (plan.length) {
    box.append(el('div', { class: 'card banner fin-next' },
      el('small', {}, nextStep ? `Próximo passo · ${plan.indexOf(nextStep) + 1} de ${plan.length}` : 'Plano do mês'),
      el('b', {}, nextStep || 'Tudo feito este mês! 🎉'),
      nextStep ? el('button', { class: 'btn', type: 'button', onclick: () => {
        fin.planDone = [...fin.planDone, nextStep];
        saveFin(); renderFinance(); toast('Passo feito ✓');
      } }, '✔ Fiz este passo') : null));
  }

  // Natal: de onde vem o dinheiro, para onde vai e quanto fica livre (fin.christmas, área privada)
  const xm = fin.christmas;
  if (xm && (xm.sources || []).length) {
    const sum = (arr) => arr.reduce((s, x) => s + (+x.amount || 0), 0);
    const src = xm.sources, uses = xm.uses || [];
    const total = sum(src), spent = sum(uses), free = total - spent;
    const inBox = sum(src.filter((s) => s.done)) - sum(uses.filter((u) => u.done));
    const line = (x, i, kind) => {
      const id = `xm-${kind}-${i}`;
      const cb = el('input', { type: 'checkbox', id, onchange: (e) => { x.done = e.target.checked; saveFin(); renderFinance(); } });
      cb.checked = !!x.done;
      return el('label', { class: 'shop-item starter fin-item' + (x.done ? ' got' : ''), for: id }, cb,
        el('span', {}, el('span', { class: 'nm' }, `${x.name}: ${brl(x.amount)}${x.estimate ? ' (estimativa)' : ''}`),
          x.note ? el('small', { class: 'why' }, x.note) : null));
    };
    box.append(el('div', { class: 'card xmas' },
      el('h2', {}, `🎄 ${xm.title || 'Natal'}`),
      el('div', { class: 'fin-sum' },
        el('div', {}, el('small', {}, 'Total'), el('b', { class: 'pos' }, brl(total))),
        el('div', {}, el('small', {}, 'Já combinado'), el('b', {}, brl(spent))),
        el('div', {}, el('small', {}, 'Livre'), el('b', { class: 'pos' }, brl(free)))),
      el('p', { class: 'small' }, `Na Caixinha agora: ${brl(inBox)}`),
      el('h3', {}, 'De onde vem (marque quando guardar)'), src.map((s, i) => line(s, i, 's')),
      uses.length ? el('h3', {}, 'Para onde vai (marque quando pagar)') : null, uses.map((u, i) => line(u, i, 'u')),
      xm.note ? el('p', { class: 'muted small' }, xm.note) : null));
  }

  // Metas: reserva de emergência, apartamento e Espanha
  if (fin.goal && fin.goal.target) box.append(goalCard(fin.goal));
  if (fin.home && fin.home.target) box.append(goalCard(fin.home));
  if (fin.trip && fin.trip.target) box.append(goalCard(fin.trip));

  // Resumo
  box.append(el('div', { class: 'card' },
    el('h2', {}, `💰 Dinheiro de ${monthName()}`),
    el('div', { class: 'fin-sum' },
      el('div', {}, el('small', {}, 'Entra'), el('b', { class: 'pos' }, brl(cashIn))),
      el('div', {}, el('small', {}, 'Contas e parcelas'), el('b', {}, brl(billsTotal))),
      el('div', {}, el('small', {}, buf ? 'Para guardar' : 'Sobra'), el('b', { class: left >= 0 ? 'pos' : 'neg' }, brl(left)))),
    buf ? el('div', { class: 'fin-buffer' },
      el('b', {}, `🪙 Folga do dia a dia: ${brl(buf.amount)}`),
      el('small', {}, (bufDays ? `até o dia ${buf.until.slice(8, 10)}/${buf.until.slice(5, 7)} · uns ${brl(buf.amount / bufDays)} por dia. ` : '') + (buf.note || 'Fica na conta para lanche na rua e imprevisto.'))) : null,
    el('ul', { class: 'fin-lines' }, income.map((i) => el('li', {},
      el('span', {}, i.name, i.note ? el('small', {}, i.note) : null),
      el('span', { class: i.kind === 'voucher' ? 'muted' : '' }, brl(i.amount) + (i.kind === 'voucher' ? ' *' : ''))))),
    income.some((i) => i.kind === 'voucher') ? el('p', { class: 'muted small' }, '* Vale: só serve para comida ou gasolina, não entra na sobra.') : null,
    fin.note ? el('p', { class: 'small fin-note' }, fin.note) : null));

  // Limpar o nome
  if (debts.length) {
    const orig = debts.reduce((s, d) => s + (+d.original || 0), 0);
    const offer = debts.reduce((s, d) => s + (+d.offer || 0), 0);
    const cleaned = debts.filter((d) => d.paid).reduce((s, d) => s + (+d.original || 0), 0);
    const pct = orig ? Math.round((cleaned / orig) * 100) : 0;
    box.append(el('div', { class: 'card' },
      el('h2', {}, '🧹 Limpar o nome'),
      el('p', { class: 'small' }, `${brl(orig)} em dívidas saem por ${brl(offer)} à vista nas ofertas de agora.`),
      el('div', { class: 'fin-bar', 'aria-label': `${pct}% limpo` }, el('div', { style: `width:${pct}%` })),
      el('p', { class: 'muted small' }, `${brl(cleaned)} de dívida já quitada (${pct}%).`),
      debts.map((d, idx) => {
        const id = 'debt-' + idx;
        const cb = el('input', { type: 'checkbox', id, onchange: (e) => {
          d.paid = e.target.checked;
          if (d.paid) d.paidAt = todayKey(); else delete d.paidAt;
          saveFin(); renderFinance();
          if (d.paid) toast(`${d.name} quitada ✓ Guarde o comprovante.`);
        } });
        cb.checked = !!d.paid;
        const off = d.original ? Math.round((1 - d.offer / d.original) * 100) : 0;
        return el('label', { class: 'shop-item starter fin-item' + (d.paid ? ' got' : ''), for: id }, cb,
          el('span', {}, el('span', { class: 'nm' }, `${idx + 1}. ${d.name}`),
            el('small', { class: 'why' }, `de ${brl(d.original)} por ${brl(d.offer)}${off > 0 ? ` (−${off}%)` : ''}`),
            d.note ? el('small', { class: 'why alt' }, d.note) : null));
      }),
      el('p', { class: 'muted small' }, 'Negocie só pelo app oficial da Serasa ou do banco. Nunca pague boleto que chegou por WhatsApp ou SMS.')));
    const dt = debtTimeline(debts, left);
    if (dt) box.append(dt);
  }

  // Contas do mês
  if (bills.length) {
    const paidSum = bills.filter((b) => paidNow.includes(b.id)).reduce((s, b) => s + (+b.amount || 0), 0);
    box.append(el('div', { class: 'card' },
      el('h2', {}, `🧾 Contas de ${monthName()}`),
      el('p', { class: 'muted small' }, `Pago: ${brl(paidSum)} · Falta: ${brl(billsTotal - paidSum)}`),
      bills.map((b) => {
        const id = 'bill-' + b.id;
        const on = paidNow.includes(b.id);
        const cb = el('input', { type: 'checkbox', id, onchange: (e) => {
          const cur = fin.paid[mk] || [];
          fin.paid[mk] = e.target.checked ? [...cur, b.id] : cur.filter((x) => x !== b.id);
          saveFin(); renderFinance();
        } });
        cb.checked = on;
        const meta = [brl(b.amount), b.due ? `vence dia ${b.due}` : null, b.left ? `faltam ${b.left} parcela${b.left > 1 ? 's' : ''}` : null].filter(Boolean).join(' · ');
        return el('label', { class: 'shop-item starter fin-item' + (on ? ' got' : ''), for: id }, cb,
          el('span', {}, el('span', { class: 'nm' }, b.name), el('small', { class: 'why' }, meta), b.note ? el('small', { class: 'why' }, b.note) : null));
      })));
  }

  // Plano e perguntas
  if (plan.length) {
    const doneN = plan.filter((p) => fin.planDone.includes(p)).length;
    box.append(el('div', { class: 'card' }, el('h2', {}, `🗺️ Passo a passo (${doneN}/${plan.length})`),
      plan.map((p, i) => {
        const id = 'step-' + i;
        const on = fin.planDone.includes(p);
        const cb = el('input', { type: 'checkbox', id, onchange: (e) => {
          fin.planDone = e.target.checked ? [...fin.planDone, p] : fin.planDone.filter((x) => x !== p);
          saveFin(); renderFinance();
        } });
        cb.checked = on;
        return el('label', { class: 'shop-item starter fin-item' + (on ? ' got' : '') + (p === nextStep ? ' next' : ''), for: id }, cb,
          el('span', {}, el('span', { class: 'nm' }, `${i + 1}. ${p}`)));
      })));
  }
  if ((fin.questions || []).length) {
    box.append(el('div', { class: 'card' }, el('h2', {}, '❓ Para confirmar com o Claude'),
      el('ul', { class: 'fin-plan' }, fin.questions.map((q) => el('li', {}, q)))));
  }
  if (fin.updated) box.append(el('p', { class: 'muted small', style: 'text-align:center' }, `Atualizado em ${fin.updated.split('-').reverse().join('/')}`));
}

// ---------- Diálogos dentro da página ----------
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { t.hidden = true; }, 3000);
}
function ask(msg, okLabel = 'Confirmar') {
  return new Promise((resolve) => {
    const box = $('#ask');
    $('#ask-text').textContent = msg;
    $('#ask-ok').textContent = okLabel;
    box.hidden = false;
    $('#ask-ok').focus();
    const done = (v) => { box.hidden = true; $('#ask-ok').onclick = $('#ask-cancel').onclick = null; resolve(v); };
    $('#ask-ok').onclick = () => done(true);
    $('#ask-cancel').onclick = () => done(false);
  });
}

let state = load();

// ---------- Datas ----------
const pad = (n) => String(n).padStart(2, '0');
const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const daysAgo = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d; };
const todayKey = () => dateKey(new Date());
if (!state.startDate) state.startDate = todayKey();

function itemsFor(date) {
  const wd = date.getDay();
  return state.items
    .filter((i) => i.days.includes(wd))
    .sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
}

function dayRatio(date) {
  if (dateKey(date) < state.startDate) return null;
  const items = itemsFor(date);
  if (!items.length) return null;
  const done = state.done[dateKey(date)] || [];
  return items.filter((i) => done.includes(i.id)).length / items.length;
}

// ---------- Utilidades de DOM ----------
const $ = (s) => document.querySelector(s);
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k === 'style') node.style.cssText = v;
    else node.setAttribute(k, v);
  }
  for (const c of children.flat()) if (c != null) node.append(c);
  return node;
}

// ---------- Temas ----------
const SKINS = {
  floresta: { name: 'Floresta', sub: 'grafite, verde e âmbar (60-30-10)', dots: ['#0d0f0e', '#14382b', '#f5a524'] },
  vinho: { name: 'Vinho', sub: 'preto, vinho e dourado (60-30-10)', dots: ['#0b0809', '#6e1a32', '#e6b54a'] },
  amanhecer: { name: 'Amanhecer', sub: 'azul e laranja', dots: ['#1b2a4a', '#c2410c', '#fbbf24'] },
  rubronegro: { name: 'Rubro-negro', sub: 'preto e vermelho', dots: ['#000000', '#b00000', '#ff2e2e'] },
};
function applySkin(skin) {
  const s = SKINS[skin] ? skin : 'floresta';
  document.documentElement.dataset.skin = s;
  document.documentElement.toggleAttribute('data-glass', !!state.glass);
  applyLayout(state.layout);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', s === 'rubronegro' ? '#000000' : s === 'vinho' ? '#0b0809' : s === 'floresta' ? '#0d0f0e' : '#4f46e5');
  syncRealGlass();
}

// ---------- Vidro de verdade (WebGL2, glass.js) ----------
// Com o Modo Vidro ligado, a barra de abas vira vidro que entorta o que passa por baixo e a aba
// escolhida vira uma lente que desliza até a próxima. Sem WebGL2 (ou sem glass.js) fica o visual em CSS.
let realGlass = null;
function placeTabHighlight() {
  const nav = $('.tabs');
  nav.querySelectorAll('[data-glass-highlight]').forEach((h) => h.remove());
  nav.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(b.classList.contains('active'))));
  const on = nav.querySelector('button.active');
  if (on) on.prepend(el('span', { class: 'tab-hl', 'data-glass-highlight': '', 'aria-hidden': 'true' }));
}
// Cartões de vidro: cada cartão na tela ganha o vidro do GlassCard, na cor do tema. As listas são
// redesenhadas a cada toque, então um observador monta o vidro nos cartões novos e solta o dos que
// saíram. Atrás de tudo fica um fundo de luzes (.glass-bg) que rola com a página: é ele que a borda
// dos cartões entorta. Rolando junto, o vidro não precisa redesenhar enquanto a página rola.
const GLASS_CARDS = '.card:not(.ask), .task, .exc, .stat, .skin, .glass-toggle';
// Vidro leve: se a rolagem ficar lenta neste aparelho, as linhas (tarefas e exercícios) voltam para o
// vidro em CSS e só os cartões grandes continuam com o vidro de verdade. Fica guardado só neste aparelho.
const GLASS_LITE_CARDS = '.card:not(.ask), .stat, .skin, .glass-toggle';
const GLASS_LITE_KEY = 'minha-rotina-vidro-leve';
let glassLite = (() => { try { return localStorage.getItem(GLASS_LITE_KEY) === '1'; } catch (e) { return false; } })();
function glassCards() {
  const mounted = new Map(); // host -> instância
  const cs = getComputedStyle(document.documentElement);
  const tintColor = cs.getPropertyValue('--card').trim() || undefined;
  const dark = cs.colorScheme.includes('dark');
  const bg = el('div', { class: 'glass-bg', 'aria-hidden': 'true' });
  document.body.prepend(bg);
  const ORB_COLORS = ['--hero-dawn', '--accent', '--mu-s', '--hero-sun'];
  let orbsFor = 0;
  function layoutOrbs() {
    const h = Math.max(document.body.scrollHeight, innerHeight);
    if (Math.abs(h - orbsFor) < 200) return;
    orbsFor = h;
    bg.innerHTML = '';
    // Luzes espalhadas pela página toda, sempre nas mesmas posições (sem sorteio): nas cores do tema.
    for (let i = 0, y = 40; y < h; i++, y += 260) {
      const size = 150 + ((i * 53) % 110);
      const left = [6, 58, 22, 70, 2, 44][i % 6];
      bg.append(el('i', { style: `top:${y}px;left:${left}%;width:${size}px;height:${size}px;background:radial-gradient(circle, var(${ORB_COLORS[i % ORB_COLORS.length]}) 0%, var(${ORB_COLORS[i % ORB_COLORS.length]}) 52%, transparent 71%)` }));
    }
  }
  function scan() {
    layoutOrbs();
    const wanted = glassLite ? GLASS_LITE_CARDS : GLASS_CARDS;
    for (const [host, inst] of mounted) {
      if (!host.isConnected || !inst.canvas || inst.canvas.parentElement !== host || !host.matches(wanted)) {
        inst.destroy(); mounted.delete(host); host.removeAttribute('data-glass-host');
      }
    }
    for (const host of document.querySelectorAll(wanted)) {
      if (mounted.has(host) || host.closest('.tabs')) continue;
      // Vidro dentro de vidro não: só o cartão de fora.
      const outer = host.parentElement && host.parentElement.closest(GLASS_CARDS);
      if (outer) continue;
      host.setAttribute('data-glass-host', '');
      mounted.set(host, window.LiquidGlass.card(host, { tintColor, darkTint: dark ? 0.7 : undefined, tint: dark ? undefined : 0.75 }));
    }
  }
  let queued = 0;
  const mo = new MutationObserver(() => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; scan(); }); });
  mo.observe(document.querySelector('main'), { childList: true, subtree: true });
  const ro = new ResizeObserver(() => layoutOrbs());
  ro.observe(document.body);
  // Mede a rolagem: com a mediana dos quadros acima de 25 ms (menos de 40 por segundo), passa para o vidro leve.
  let lastScroll = 0, watching = false, samples = [], judged = glassLite;
  const onScroll = () => {
    lastScroll = performance.now();
    if (judged || watching) return;
    watching = true;
    let prev = 0;
    const tick = (t) => {
      if (prev) samples.push(t - prev);
      prev = t;
      if (samples.length >= 45) {
        judged = true; watching = false;
        const sorted = samples.slice().sort((a, b) => a - b);
        if (sorted[Math.floor(sorted.length / 2)] > 25) {
          glassLite = true;
          try { localStorage.setItem(GLASS_LITE_KEY, '1'); } catch (e) { /* ignora */ }
          scan();
          toast('Vidro leve neste aparelho: as tarefas usam o vidro simples para a rolagem não travar');
        }
        return;
      }
      // Segue medindo até 600 ms depois da última rolagem: num aparelho lento um quadro passa de 200 ms.
      if (performance.now() - lastScroll < 600) requestAnimationFrame(tick);
      else watching = false;
    };
    requestAnimationFrame(tick);
  };
  addEventListener('scroll', onScroll, { passive: true });
  scan();
  return {
    stop() {
      removeEventListener('scroll', onScroll);
      mo.disconnect(); ro.disconnect(); cancelAnimationFrame(queued);
      for (const [host, inst] of mounted) { inst.destroy(); host.removeAttribute('data-glass-host'); }
      mounted.clear(); bg.remove();
    },
  };
}
function syncRealGlass() {
  const want = !!state.glass && !!window.LiquidGlass;
  const skin = document.documentElement.dataset.skin;
  if (realGlass && (!want || realGlass.skin !== skin)) {
    realGlass.layer.destroy(); realGlass.lens.destroy(); realGlass.cards.stop(); realGlass = null;
    const nav = $('.tabs');
    nav.querySelectorAll('[data-glass-highlight]').forEach((h) => h.remove());
    nav.removeAttribute('data-glass-host');
    delete document.documentElement.dataset.realGlass;
  }
  if (!want || realGlass) return;
  try {
    if (!window.LiquidGlass.supported()) return;
    const nav = $('.tabs');
    nav.setAttribute('role', 'tablist');
    nav.setAttribute('data-glass-host', '');
    nav.querySelectorAll('button').forEach((b) => b.setAttribute('role', 'tab'));
    placeTabHighlight();
    realGlass = {
      skin,
      layer: window.LiquidGlass.layer(nav, { material: 'clear', swell: false, pull: false, tint: 0.3, blur: 2, except: 'main canvas' }),
      lens: window.LiquidGlass.lens(nav, { value: currentView }),
      cards: glassCards(),
    };
    document.documentElement.dataset.realGlass = '';
  } catch (e) {
    console.warn('vidro WebGL indisponível', e);
    realGlass = null;
  }
}
// ---------- Modelos de layout (mudam a estrutura; as cores vêm do tema) ----------
const LAYOUTS = {
  jogo: { name: 'Jogo', sub: 'o app vira um game: HUD, base com o boneco, arena de chefões e menu de jogo', font: 'Chakra+Petch:wght@400;600;700' },
  arena: { name: 'Arena', sub: 'cara de jogo: painel de HUD, cantos cortados, letras de game', font: 'Chakra+Petch:wght@400;600;700' },
  zen: { name: 'Zen', sub: 'minimalista: sem caixas, linhas finas, muito respiro', font: 'Inter:wght@300;400;500;600;700' },
  bento: { name: 'Bento', sub: 'blocos bem redondos, missões lado a lado, abas numa ilha flutuante', font: 'Space+Grotesk:wght@400;500;700' },
  brutal: { name: 'Brutal', sub: 'bordas grossas, sombra dura, tudo em caixa alta', font: 'Archivo:wght@400;600;800;900' },
  painel: { name: 'Painel', sub: 'compacto: abas no topo e mais coisa na tela de uma vez', font: 'IBM+Plex+Sans:wght@400;500;600;700' },
  original: { name: 'Original', sub: 'o layout de antes', font: null },
};
function applyLayout(l) {
  const key = LAYOUTS[l] ? l : 'original';
  if (key === 'original') delete document.documentElement.dataset.layout; else document.documentElement.dataset.layout = key;
  const f = LAYOUTS[key].font;
  let link = document.getElementById('layout-font');
  if (!f) { link?.remove(); return; }
  const href = `https://fonts.googleapis.com/css2?family=${f}&display=swap`;
  if (!link) { link = document.createElement('link'); link.id = 'layout-font'; link.rel = 'stylesheet'; document.head.append(link); }
  if (link.getAttribute('href') !== href) link.setAttribute('href', href);
}
function layoutPreview(key) {
  const i = (c) => el('i', { class: c });
  const parts = key === 'painel' ? [i('h'), i('t'), i('c'), i('c'), i('c s'), i('c')] : key === 'bento' ? [i('h'), i('c'), i('c'), i('c'), i('c'), i('n')] : [i('h'), i('c'), i('c s'), i('c'), i('n')];
  return el('div', { class: `lp lp-${key}`, 'aria-hidden': 'true' }, parts);
}
function layoutGrid(onPick, cur = state.layout || 'original') {
  return el('div', { class: 'layouts' }, Object.entries(LAYOUTS).map(([key, l]) => el('button', {
    type: 'button', class: 'layout-opt' + (cur === key ? ' on' : ''), 'aria-pressed': String(cur === key), onclick: () => onPick(key),
  }, layoutPreview(key), el('b', {}, l.name), el('small', {}, l.sub))));
}
function setLayout(key) {
  state.layout = key; applyLayout(key); save(); renderAll();
  if (realGlass) { try { placeTabHighlight(); } catch (e) { /* ignora */ } }
  toast(`Layout ${LAYOUTS[key].name} ✓`);
}
function renderLayouts() {
  const box = $('#layouts');
  if (!box) return;
  box.innerHTML = '';
  box.append(layoutGrid((key) => { setLayout(key); renderLayouts(); }));
}
function renderSkins() {
  renderLayouts();
  const box = $('#skins');
  if (!box) return;
  box.innerHTML = '';
  for (const [key, s] of Object.entries(SKINS)) {
    const on = (state.skin || 'floresta') === key;
    box.append(el('button', { type: 'button', class: 'skin' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => {
      state.skin = key; applySkin(key); save(); renderSkins(); toast(`Tema ${s.name} ✓`);
    } },
      el('span', { class: 'skin-dots' }, s.dots.map((c) => el('i', { style: `background:${c}` }))),
      el('b', {}, s.name), el('small', {}, s.sub)));
  }
  const g = $('#glass-toggle');
  if (g) {
    g.setAttribute('aria-pressed', String(!!state.glass));
    g.onclick = () => {
      state.glass = !state.glass;
      // Religar o vidro mede a rolagem de novo (o vidro leve pode ter sido escolhido num momento ruim).
      if (state.glass) { glassLite = false; try { localStorage.removeItem(GLASS_LITE_KEY); } catch (e) { /* ignora */ } }
      applySkin(state.skin); save(); renderSkins();
      toast(state.glass ? 'Modo Vidro ligado ✓' : 'Modo Vidro desligado');
    };
  }
}

// ---------- Aba Hoje ----------
function renderHeader() {
  const now = new Date();
  const h = now.getHours();
  $('#greeting').textContent = h < 12 ? 'Bom dia ☀️' : h < 18 ? 'Boa tarde 🌤️' : 'Boa noite 🌙';
  const start = new Date((state.startDate || todayKey()) + 'T12:00:00');
  const dayN = Math.max(1, Math.round((daysAgo(0) - start) / 86400000) + 1);
  $('#hero-day').textContent = `Dia ${dayN} da virada`;
  $('#quote').textContent = QUOTES[(dayN - 1) % QUOTES.length];
  const label = now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  $('#today-label').textContent = label.charAt(0).toUpperCase() + label.slice(1);
  const r = dayRatio(now);
  const pct = Math.round((r ?? 0) * 100);
  $('#ring-fg').style.strokeDashoffset = 100 - pct;
  $('#ring-text').textContent = `${pct}%`;
  renderGameChip();
}

// "Agora": a atividade pendente do momento (a mais recente que já passou da hora ou a próxima)
let nowId = null;
function renderNow(items, done) {
  const box = $('#now');
  const d = new Date();
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const pending = items.filter((i) => i.time && !done.includes(i.id));
  const late = pending.filter((i) => i.time <= hm);
  const next = pending.filter((i) => i.time > hm);
  const cur = late.length ? late[late.length - 1] : next[0];
  const after = cur ? pending.find((i) => i.time > cur.time && i.id !== cur.id) : null;
  nowId = cur ? cur.id : null;
  box.innerHTML = '';
  box.hidden = !items.length;
  if (!items.length) return;
  if (!cur) {
    box.append(el('b', {}, 'Tudo com horário de hoje está feito 🎉'), el('p', { class: 'muted small' }, 'Confira se faltou algo sem horário na lista.'));
    return;
  }
  box.append(
    el('small', { class: 'now-label' }, cur.time <= hm ? `Agora · ${cur.time}` : `Próximo · ${cur.time}`),
    el('div', { class: 'now-row' },
      el('b', {}, cur.title),
      el('button', { class: 'btn', type: 'button', onclick: () => toggleDone(cur.id) }, '✔ Feito')),
    after ? el('p', { class: 'muted small' }, `Depois: ${after.time} · ${after.title}`) : '',
    late.length > 1 ? el('p', { class: 'muted small' }, `${late.length - 1} atividade(s) atrasada(s) mais cedo na lista.`) : '');
}

function toggleDone(id) {
  const k = todayKey();
  const list = state.done[k] || [];
  const was = list.includes(id);
  state.done[k] = was ? list.filter((x) => x !== id) : [...list, id];
  save();
  renderToday();
  if (was) sfx('undo');
  else { fxBurst(lastPt.x, lastPt.y); fxFly(`+${XP.task} XP`, lastPt.x, lastPt.y); sfx('tick'); buzz(15); }
}

function renderToday() {
  renderHeader();
  const wrap = $('#today-list');
  wrap.innerHTML = '';
  if ((state.presetVersion || 0) < PRESET_VERSION) {
    wrap.append(el('div', { class: 'card banner' },
      el('b', {}, '✨ Sua rotina personalizada está pronta'),
      el('p', { class: 'muted small' }, 'Troca as atividades atuais pela rotina sugerida, agora com o intervalo das 14h e o micro-ondas. Se você editou alguma atividade, ela volta ao padrão. O histórico das atividades que continuam iguais é mantido.'),
      el('div', { class: 'row' },
        el('button', { class: 'btn ghost', onclick: () => { state.presetVersion = PRESET_VERSION; save(); renderToday(); } }, 'Agora não'),
        el('button', { class: 'btn grow', onclick: () => {
          state.items = presetItemsKeeping(state.items);
          state.presetVersion = PRESET_VERSION;
          save(); renderToday();
        } }, 'Aplicar rotina'),
      ),
    ));
  }
  const [tipTitle, tipText] = mealTip(new Date());
  wrap.append(el('div', { class: 'card tip' }, el('b', {}, tipTitle), el('p', {}, tipText)));
  wrap.append(el('div', { id: 'missions' }));
  const g0 = gameStats();
  renderMissions(g0);
  const sc = sleepCard(); if (sc) wrap.append(sc);
  const gc = ghostCard(g0); if (gc) wrap.append(gc);
  const sp = spendTodayCard(); if (sp) wrap.append(sp);
  const items = itemsFor(new Date());
  const done = state.done[todayKey()] || [];
  if (!items.length) {
    wrap.append(el('div', { class: 'empty' }, 'Nada programado pra hoje. Adicione atividades em Mais → Editar rotina 🗓️'));
  }
  renderNow(items, done);
  for (const [p, label] of Object.entries(PERIODS)) {
    const group = items.filter((i) => i.period === p);
    if (!group.length) continue;
    const g = group.filter((i) => done.includes(i.id)).length;
    wrap.append(el('h3', { class: 'period' }, label, el('span', { class: g === group.length ? 'pc full' : 'pc' }, `${g}/${group.length}`)));
    for (const it of group) {
      const isDone = done.includes(it.id);
      wrap.append(el('div', {
        class: 'task' + (isDone ? ' done' : '') + (it.id === nowId ? ' is-now' : ''), role: 'checkbox', 'aria-checked': String(isDone), tabindex: '0',
        onclick: () => toggleDone(it.id),
        onkeydown: (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggleDone(it.id); } },
      },
        el('span', { class: 'check' }, isDone ? '✓' : ''),
        el('span', { class: 't-title' }, it.title),
        it.time ? el('span', { class: 't-time' }, it.time) : null,
      ));
    }
  }
  if (STUDY_ON) wrap.append(trafNextCard());

  // água
  const n = state.water[todayKey()] || 0;
  const goal = state.waterGoal;
  $('#water-label').textContent = `${n} / ${goal} garrafa${goal > 1 ? 's' : ''} de 1 L`;
  const w = $('#water');
  w.innerHTML = '';
  for (let i = 0; i < Math.max(goal, n); i++) w.append(el('i', { class: i < n ? 'full' : '' }));

  // nota
  const note = $('#note');
  if (document.activeElement !== note) note.value = state.notes[todayKey()] || '';
}

function changeWater(delta) {
  const k = todayKey();
  state.water[k] = Math.max(0, (state.water[k] || 0) + delta);
  save();
  renderToday();
  if (delta > 0) { fxBurst(lastPt.x, lastPt.y, 10, ['#38bdf8', '#7dd3fc', '#fff']); fxFly(`+${XP.water} XP`, lastPt.x, lastPt.y); sfx('pop'); buzz(12); }
}

let noteTimer;
function onNoteInput(e) {
  clearTimeout(noteTimer);
  $('#note-saved').textContent = '…';
  noteTimer = setTimeout(() => {
    const v = e.target.value.trim();
    if (v) state.notes[todayKey()] = e.target.value; else delete state.notes[todayKey()];
    save();
    $('#note-saved').textContent = 'salvo ✓';
  }, 400);
}

// ---------- Aba Rotina ----------
let formDays = new Set(ALL_DAYS);

function renderDayPicker() {
  const wrap = $('#f-days');
  wrap.innerHTML = '';
  DAY_NAMES.forEach((name, i) => {
    wrap.append(el('button', {
      type: 'button', class: formDays.has(i) ? 'on' : '', 'aria-pressed': String(formDays.has(i)),
      onclick: () => { formDays.has(i) ? formDays.delete(i) : formDays.add(i); renderDayPicker(); },
    }, name));
  });
}

function describeDays(days) {
  if (days.length === 7) return 'Todos os dias';
  const s = [...days].sort().join(',');
  if (s === '1,2,3,4,5') return 'Seg a sex';
  if (s === '0,6') return 'Fim de semana';
  const full = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  return [...days].sort().map((d) => full[d]).join(', ');
}

function resetForm() {
  $('#item-form').reset();
  $('#f-id').value = '';
  formDays = new Set(ALL_DAYS);
  $('#form-title').textContent = 'Nova atividade';
  $('#f-submit').textContent = 'Adicionar';
  $('#f-cancel').hidden = true;
  renderDayPicker();
}

function editItem(it) {
  $('#f-id').value = it.id;
  $('#f-title').value = it.title;
  $('#f-period').value = it.period;
  $('#f-time').value = it.time || '';
  formDays = new Set(it.days);
  $('#form-title').textContent = 'Editar atividade';
  $('#f-submit').textContent = 'Salvar';
  $('#f-cancel').hidden = false;
  renderDayPicker();
  const box = $('#rotina-box'); if (box) box.open = true;
  $('#item-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
  $('#f-title').focus();
}

function onSubmit(e) {
  e.preventDefault();
  const title = $('#f-title').value.trim();
  if (!title) return;
  if (!formDays.size) { toast('Escolha pelo menos um dia.'); return; }
  const data = { title, period: $('#f-period').value, time: $('#f-time').value, days: [...formDays].sort() };
  const id = $('#f-id').value;
  if (id) Object.assign(state.items.find((i) => i.id === id), data);
  else state.items.push({ id: uid(), ...data });
  save();
  resetForm();
  renderManage();
}

async function deleteItem(it) {
  if (!(await ask(`Remover "${it.title}"?`, 'Remover'))) return;
  state.items = state.items.filter((i) => i.id !== it.id);
  save();
  renderManage();
}

function renderManage() {
  const wrap = $('#manage-list');
  wrap.innerHTML = '';
  for (const [p, label] of Object.entries(PERIODS)) {
    const group = state.items.filter((i) => i.period === p)
      .sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
    if (!group.length) continue;
    wrap.append(el('h3', {}, label));
    for (const it of group) {
      wrap.append(el('div', { class: 'manage-item' },
        el('div', { class: 'info' },
          el('div', {}, it.title),
          el('small', {}, [it.time, describeDays(it.days)].filter(Boolean).join(' · ')),
        ),
        el('button', { class: 'icon-btn', 'aria-label': 'Editar', onclick: () => editItem(it) }, '✏️'),
        el('button', { class: 'icon-btn', 'aria-label': 'Remover', onclick: () => deleteItem(it) }, '🗑️'),
      ));
    }
  }
  if (!state.items.length) wrap.append(el('div', { class: 'empty' }, 'Nenhuma atividade ainda.'));
}

// ---------- Aba Plano ----------
// ---------- Treino: séries, repetições e cronômetro ----------
const repDraft = {}; // repetições digitadas por exercício, ainda não marcadas
const kgDraft = {};  // carga digitada por exercício, guardada a cada tecla

function parseEx(spec, rest) {
  const secs = (s) => {
    const m = String(s || '').match(/(\d+)(?:\s*[–-]\s*\d+)?\s*(min|s)\b/);
    return m ? (m[2] === 'min' ? +m[1] * 60 : +m[1]) : 0;
  };
  let m;
  if ((m = spec.match(/^(\d+)\s*×\s*(\d+)\s*s\b/))) return { kind: 'hold', n: +m[1], hold: +m[2], rest: secs(rest) };
  if ((m = spec.match(/^(\d+)\s*×\s*(\d+)/))) return { kind: 'sets', n: +m[1], reps: +m[2], rest: secs(rest) };
  if (/min\b/.test(spec)) return { kind: 'timed', secs: secs(spec) };
  return { kind: 'check' };
}

function markSet(i, ex, name) {
  ensureAudio();
  const k = todayKey();
  const day = (state.sets[k] = state.sets[k] || {});
  const rows = (day[i] = [...(day[i] || [])]);
  // Sem número digitado, vale o que o campo mostra: as repetições da série anterior (ou o início da faixa).
  // Antes gravava sempre o início da faixa, mesmo com o campo mostrando outro número.
  const shown = repDraft[i] ?? (rows.length ? rows[rows.length - 1].r : ex.reps);
  const reps = parseInt(shown, 10);
  if (kgDraft[name] != null) { // carga digitada e ainda não confirmada pelo campo
    const v = String(kgDraft[name]).trim();
    if (v) state.loads[name] = v; else delete state.loads[name];
    delete kgDraft[name];
  }
  const kg = parseFloat(String(state.loads[name] || '').replace(',', '.'));
  const prevBest = ex.kind === 'hold' || !Number.isFinite(kg) ? 0 : bestKgBefore(name);
  rows.push({ r: ex.kind === 'hold' ? ex.hold : (Number.isFinite(reps) ? reps : ex.reps), kg: ex.kind === 'hold' || !Number.isFinite(kg) ? null : kg });
  delete repDraft[i];
  const finished = rows.length >= ex.n;
  if (finished) {
    const cur = state.wk[k] || [];
    if (!cur.includes(i)) state.wk[k] = [...cur, i];
  }
  save();
  renderPlan();
  fxBurst(lastPt.x, lastPt.y, 10); fxFly(`+${XP.set} XP`, lastPt.x, lastPt.y); sfx('tick'); buzz(15);
  if (prevBest > 0 && kg > prevBest) setTimeout(() => recordFlash(name, kg, prevBest), 250);
  if (finished && rows.length === ex.n) toast(`${name}: ${ex.n} séries ✓`);
  if (ex.rest) startTimer(ex.rest, `Descanso · ${name}`);
}

// Aquecimento do primeiro exercício: séries leves que não contam como séries de trabalho.
// Ficam em state.sets[dia]['<índice>w'], com carga própria em state.loads['<exercício> · aquecimento'].
const WARM_SETS = 2;
const WARM_REPS = 15;
const warmKey = (name) => `${name} · aquecimento`;
function markWarm(i, name) {
  ensureAudio();
  const k = todayKey();
  const key = warmKey(name);
  if (kgDraft[key] != null) {
    const v = String(kgDraft[key]).trim();
    if (v) state.loads[key] = v; else delete state.loads[key];
    delete kgDraft[key];
  }
  const kg = parseFloat(String(state.loads[key] || '').replace(',', '.'));
  const day = (state.sets[k] = state.sets[k] || {});
  day[i + 'w'] = [...(day[i + 'w'] || []), { r: WARM_REPS, kg: Number.isFinite(kg) ? kg : null }];
  save();
  renderPlan();
  startTimer(60, `Descanso · aquecimento`);
}
// ---------- Sugestão de carga ----------
// Olha a última vez que o exercício foi feito (antes de hoje) e aplica a dupla progressão:
// fechou o topo da faixa em todas as séries de trabalho -> sobe; ficou bem abaixo -> baixa; senão mantém.
// Treino de um dia: o trocado só para aquela data, se houver; senão, o da semana.
function workoutFor(k) {
  const c = (state.custom || {})[k];
  return c && Array.isArray(c.ex) && c.ex.length ? c : WORKOUTS[new Date(k + 'T12:00:00').getDay()];
}
function exHistory(name) {
  const today = todayKey();
  let best = null;
  for (const [k, day] of Object.entries(state.sets || {})) {
    if (k >= today) continue;
    const w = workoutFor(k);
    for (const [i, rows] of Object.entries(day)) {
      if (String(i).endsWith('w') || !rows.length) continue;
      const ex = w.ex[+i];
      if (ex && ex[0] === name && (!best || k > best.date)) best = { date: k, rows };
    }
  }
  return best;
}
const kgStep = (kg) => (kg >= 30 ? 5 : 2);
const fmtKg = (kg) => String(Math.round(kg * 10) / 10).replace('.', ',');
function loadSuggestion(name, spec, ex) {
  const m = spec.match(/×\s*(\d+)(?:\s*[–-]\s*(\d+))?/);
  const low = m ? +m[1] : ex.reps, high = m && m[2] ? +m[2] : low;
  const h = exHistory(name);
  if (!h) return { text: `Primeira vez: escolha um peso que dê ${low === high ? low : `${low} a ${high}`} repetições com 1 ou 2 sobrando.` };
  const [y, mo, d] = h.date.split('-');
  const last = `Última vez (${d}/${mo}): ` + h.rows.map((r) => `${r.r}${r.kg != null ? ' × ' + fmtKg(r.kg) + ' kg' : ''}`).join(', ');
  const withKg = h.rows.filter((r) => r.kg != null);
  if (!withKg.length) return { last, text: `Registre a carga desta vez para eu sugerir a próxima.` };
  const top = Math.max(...withKg.map((r) => r.kg));
  const reps = withKg.filter((r) => r.kg === top).map((r) => r.r);
  const avg = reps.reduce((s, r) => s + r, 0) / reps.length;
  if (reps.length >= ex.n && reps.every((r) => r >= high)) {
    const kg = top + kgStep(top);
    return { last, kg, text: `Fechou ${high} em todas: suba para ${fmtKg(kg)} kg e busque ${low}.` };
  }
  if (avg < low - 1) {
    const kg = Math.max(0, top - kgStep(top));
    return { last, kg, text: `Ficou abaixo da faixa: baixe para ${fmtKg(kg)} kg e busque ${low} a ${high}.` };
  }
  return { last, kg: top, text: `Mantenha ${fmtKg(top)} kg e busque ${high} em todas as séries.` };
}

function undoWarm(i) {
  const k = todayKey();
  const rows = ((state.sets[k] || {})[i + 'w'] || []).slice(0, -1);
  if (rows.length) state.sets[k][i + 'w'] = rows;
  else if (state.sets[k]) { delete state.sets[k][i + 'w']; if (!Object.keys(state.sets[k]).length) delete state.sets[k]; }
  stopTimer();
  save();
  renderPlan();
}

function undoSet(i, ex) {
  const k = todayKey();
  const rows = ((state.sets[k] || {})[i] || []).slice(0, -1);
  if (rows.length) state.sets[k][i] = rows;
  else if (state.sets[k]) { delete state.sets[k][i]; if (!Object.keys(state.sets[k]).length) delete state.sets[k]; }
  if (rows.length < ex.n) state.wk[k] = (state.wk[k] || []).filter((x) => x !== i);
  stopTimer();
  save();
  renderPlan();
}

// Cronômetro: guarda a hora de término (não conta ticks), então não atrasa com a tela bloqueada
let timer = null;
let tickId = null;
let audioCtx = null;
let wake = null;

const fmtTime = (s) => `${s < 0 ? '+' : ''}${Math.floor(Math.abs(s) / 60)}:${String(Math.abs(s) % 60).padStart(2, '0')}`;

function ensureAudio() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) { /* sem som */ }
}
function beep() {
  try {
    if (!audioCtx) return;
    [0, 0.28, 0.56].forEach((t) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(audioCtx.destination);
      const now = audioCtx.currentTime + t;
      g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.4, now + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
      o.start(now); o.stop(now + 0.22);
    });
  } catch (e) { /* sem som */ }
  try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) { /* sem vibração */ }
}
async function lockScreen() {
  try {
    if (navigator.wakeLock && !wake) {
      wake = await navigator.wakeLock.request('screen');
      wake.addEventListener('release', () => { wake = null; });
    }
  } catch (e) { /* tela pode apagar, o cronômetro segue pela hora */ }
}
function unlockScreen() { try { if (wake) wake.release(); } catch (e) { /* ignora */ } wake = null; }

function startTimer(secs, label, onEnd) {
  stopTimer();
  timer = { endAt: Date.now() + secs * 1000, label, onEnd, fired: false };
  $('#timer-label').textContent = label;
  $('#timer').hidden = false;
  document.body.classList.add('has-timer');
  clearInterval(tickId);
  tickId = setInterval(updateTimer, 250);
  lockScreen();
  updateTimer();
}
function stopTimer() {
  clearInterval(tickId); tickId = null; timer = null;
  const t = $('#timer'); if (t) { t.hidden = true; t.classList.remove('over'); }
  document.body.classList.remove('has-timer');
  unlockScreen();
}
function updateTimer() {
  if (!timer) return;
  const rem = Math.ceil((timer.endAt - Date.now()) / 1000);
  $('#timer-time').textContent = fmtTime(rem);
  $('#timer').classList.toggle('over', rem <= 0);
  if (rem > 0 && rem <= 3 && timer.tick !== rem) { timer.tick = rem; sfx('count'); }
  if (rem <= 0 && !timer.fired) {
    timer.fired = true;
    beep();
    $('#timer-label').textContent = 'Bora! ' + timer.label;
    const cb = timer.onEnd;
    if (cb) cb();
  }
  if (rem <= -600) stopTimer(); // esqueceu aberto: some depois de 10 min
}

let planDay = new Date().getDay();

// ---------- Músculos trabalhados (boneco 3D, com desenho 2D de reserva) ----------
// Mostra os músculos de um exercício (principal forte, os que ajudam mais claro) ou do treino do dia inteiro.
const BACK_MUSCLES = ['costas', 'trapezio', 'triceps', 'gluteo', 'posterior', 'panturrilha'];
// níveis: { músculo: 'p' (principal) | 's' (ajuda) }
function levelsForExercise(name) {
  const { p, s } = musclesFor(name);
  const lv = {};
  s.forEach((m) => { lv[m] = 's'; });
  p.forEach((m) => { lv[m] = 'p'; });
  return lv;
}
const byOrder = (lv, l) => Object.keys(MUSCLES).filter((m) => lv[m] === l);
function levelsForDay(w) {
  const lv = {};
  w.ex.forEach(([name]) => Object.entries(levelsForExercise(name)).forEach(([m, l]) => { if (lv[m] !== 'p') lv[m] = l; }));
  return lv;
}
const facingFor = (lv) => {
  const p = Object.keys(lv).filter((m) => lv[m] === 'p');
  const back = p.filter((m) => BACK_MUSCLES.includes(m)).length;
  return p.length && back > p.length - back ? 'back' : 'front';
};
function musclesCaption(lv) {
  const names = (l) => byOrder(lv, l).map((m) => MUSCLES[m]);
  const p = names('p'), s = names('s');
  if (!p.length) return 'Cardio: coração e pulmão 🫀';
  return `Trabalha: ${p.join(', ')}` + (s.length ? ` · ajudam: ${s.join(', ')}` : '');
}

const SVGNS = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs = {}, ...kids) {
  const n = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v);
  }
  kids.flat().forEach((c) => c != null && n.append(c));
  return n;
}
function bodySvg(view, lv) {
  const svg = svgEl('svg', { viewBox: '0 0 200 400', class: 'body-svg', role: 'img', 'aria-label': view === 'front' ? 'Corpo de frente' : 'Corpo de costas' });
  BODY_BASE.forEach(([tag, attrs]) => svg.append(svgEl(tag, { ...attrs, class: 'body-base' })));
  BODY_MAP[view].forEach(([m, tag, attrs]) => svg.append(svgEl(tag, { ...attrs, class: `mu lv-${lv[m] || 'o'}` }, svgEl('title', {}, MUSCLES[m]))));
  return svg;
}

// ---------- Corpo 3D (Three.js, carregado só quando a aba Plano abre) ----------
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js';
let threeP = null;
function loadThree() {
  if (window.THREE) return Promise.resolve(window.THREE);
  if (!threeP) {
    threeP = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = THREE_URL;
      s.onload = () => (window.THREE ? res(window.THREE) : rej(new Error('sem THREE')));
      s.onerror = () => { threeP = null; rej(new Error('não carregou')); };
      document.head.append(s);
    });
  }
  return threeP;
}
let body3d = null; // instância única: o mesmo canvas vai para o cartão que estiver mostrando o boneco
let body3dFailed = false;
function prefer3d() { try { return localStorage.getItem('minha-rotina-3d') !== 'off'; } catch (e) { return true; } }
function setPrefer3d(on) { try { localStorage.setItem('minha-rotina-3d', on ? 'on' : 'off'); } catch (e) { /* ignora */ } }

// Modelo anatômico real: BodyParts3D (DBCLS, CC BY 4.0) + Z-Anatomy (CC BY-SA 4.0), reduzido por tools/gerar-musculos.mjs
const MODEL_URL = 'models/musculos.json';
let modelP = null;
function loadModel() {
  if (!modelP) {
    modelP = fetch(MODEL_URL).then((r) => { if (!r.ok) throw new Error('modelo ' + r.status); return r.json(); })
      .then((j) => { const s = atob(j.base64), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer; })
      .catch((e) => { modelP = null; throw e; });
  }
  return modelP;
}
// cores do boneco: principal e ajuda vêm do tema (--mu-p, --mu-s); o resto do corpo fica cinza
function levelColors() {
  const css = getComputedStyle(document.documentElement);
  const hex = (v, d) => parseInt((css.getPropertyValue(v).trim() || d).replace('#', ''), 16);
  return { p: hex('--mu-p', '#ff4d12'), s: hex('--mu-s', '#ffa040'), o: 0x8a93a3, ring: hex('--accent', '#38bdf8') };
}

// Quanto cada grupo cresce no boneco 3D (metros): deixa o modelo anatômico com cara de quem treina.
const BULK = { peito: 0.011, ombro: 0.012, biceps: 0.009, triceps: 0.009, trapezio: 0.010, costas: 0.010,
  quadriceps: 0.010, posterior: 0.007, gluteo: 0.007, panturrilha: 0.008, antebraco: 0.005, abdomen: 0.004, outros: 0.002 };
// opts.view: aba onde ele aparece; opts.spin: gira sem parar e sem anel (carta do jogador)
function createBody3d(THREE, buf, opts = {}) {
  const VIEW = opts.view || 'plano';
  const wrap = el('div', { class: 'body3d' });
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  wrap.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 20);
  // na carta: enquadra da cabeça até a coxa, como a foto de uma carta FIFA
  if (opts.spin && !opts.full) { camera.position.set(0, 1.36, 2.35); camera.lookAt(0, 1.3, 0); }
  else { camera.position.set(0, 0.92, 3.9); camera.lookAt(0, 0.86, 0); }
  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x1a1410, 0.75));
  const key = new THREE.DirectionalLight(0xffffff, 0.9); key.position.set(1.5, 2.5, 3); scene.add(key);
  const back = new THREE.DirectionalLight(0xffffff, 0.55); back.position.set(-1.5, 2, -3); scene.add(back);
  const rim = new THREE.DirectionalLight(0x7dd3fc, 0.45); rim.position.set(-3, 1, 0.5); scene.add(rim);

  // lê o arquivo: [tamanho do cabeçalho][cabeçalho JSON][posições Int16 + índices por grupo]
  const hl = new DataView(buf).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl)));
  const data = 4 + hl;
  const body = new THREE.Group();
  scene.add(body);
  const parts = [];
  head.groups.forEach((g) => {
    const q = new Int16Array(buf, data + g.p, g.vc * 3);
    const pos = new Float32Array(g.vc * 3);
    for (let i = 0; i < g.vc; i++) {
      const x = head.min[0] + ((q[i * 3] + 32768) / 65535) * (head.max[0] - head.min[0]);
      const y = head.min[1] + ((q[i * 3 + 1] + 32768) / 65535) * (head.max[1] - head.min[1]);
      const z = head.min[2] + ((q[i * 3 + 2] + 32768) / 65535) * (head.max[2] - head.min[2]);
      // milímetros com Z para cima -> metros com Y para cima, de frente para a câmera
      pos[i * 3] = x / 1000; pos[i * 3 + 1] = (z - head.min[2]) / 1000; pos[i * 3 + 2] = -(y + 100) / 1000;
    }
    const idx = g.i32 ? new Uint32Array(buf, data + g.i, g.ic) : new Uint16Array(buf, data + g.i, g.ic);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setIndex(new THREE.BufferAttribute(g.i32 ? new Uint32Array(idx) : new Uint16Array(idx), 1));
    geo.computeVertexNormals();
    // versão mais forte: cada músculo cresce para fora (em metros), mais no peito, ombros, braços, costas e coxas
    const grow = (BULK[g.key] || 0) * bulkScale();
    if (grow) {
      const nr = geo.getAttribute('normal').array;
      for (let i = 0; i < pos.length; i++) pos[i] += nr[i] * grow;
      geo.computeVertexNormals();
    }
    const bone = g.key === 'osso';
    const mat = new THREE.MeshPhongMaterial(bone
      ? { color: 0xc9bfae, emissive: 0x000000, shininess: 15 }
      : { color: 0x8a93a3, emissive: 0x000000, shininess: 30 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.m = bone || g.key === 'outros' ? null : g.key;
    body.add(mesh);
    if (mesh.userData.m) parts.push(mesh);
  });
  // linha alba: a faixa de tendão no meio do abdômen (fecha a fresta entre os dois lados)
  const alba = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.34, 0.03), new THREE.MeshPhongMaterial({ color: 0x9aa2b0, shininess: 20 }));
  alba.position.set(0, 1.07, 0.084 + BULK.abdomen * bulkScale()); body.add(alba);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.38, 48), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = -0.01; if (!opts.spin || opts.full) scene.add(ring);

  // arrastar gira; toque mostra o nome do músculo
  let drag = null, idleUntil = 0, target = 0, levels = {};
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, rot: body.rotation.y, moved: false }; });
  cv.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 6) drag.moved = true;
    if (drag.moved) { body.rotation.y = drag.rot + dx * 0.012; idleUntil = performance.now() + 5000; }
  });
  cv.addEventListener('pointerup', (e) => {
    if (!drag) return;
    const tap = !drag.moved;
    drag = null;
    if (!tap) return;
    const r = cv.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(body.children, false)[0];
    const m = hit && hit.object.userData.m;
    if (m) {
      const l = levels[m];
      toast(`${MUSCLES[m]}${l === 'p' ? ': principal neste exercício' : l === 's' ? ': ajuda neste exercício' : ''}`);
    }
  });
  cv.addEventListener('pointercancel', () => { drag = null; });

  const resize = () => {
    const w = wrap.clientWidth || 300, h = Math.round(w * 1.1);
    renderer.setSize(w, h, false);
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  if (window.ResizeObserver) new ResizeObserver(resize).observe(wrap);
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const loop = (t) => {
    requestAnimationFrame(loop);
    if (!wrap.isConnected || document.hidden || currentView !== VIEW) return;
    if (!reduce) {
      if (opts.spin && !drag) body.rotation.y += 0.012;
      else if (!drag && t > idleUntil) {
        // vira para o lado dos músculos e balança devagar para mostrar o volume
        let d = (target + Math.sin(t / 1600) * 0.45) - body.rotation.y;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        body.rotation.y += d * 0.05;
      }
      parts.forEach((p) => { if (levels[p.userData.m] === 'p') p.material.emissiveIntensity = 0.8 + Math.sin(t / 300) * 0.35; });
      ring.material.opacity = 0.35 + Math.sin(t / 700) * 0.15;
    } else body.rotation.y = target;
    renderer.render(scene, camera);
  };
  resize();
  requestAnimationFrame(loop);
  return {
    el: wrap,
    update(lv, facing) {
      levels = lv;
      target = facing === 'back' ? Math.PI : 0;
      const col = levelColors();
      ring.material.color.setHex(col.ring);
      parts.forEach((p) => {
        const l = lv[p.userData.m] || 'o';
        p.material.color.setHex(col[l]);
        p.material.emissive.setHex(col[l]).multiplyScalar(l === 'p' ? 0.22 : l === 's' ? 0.15 : 0);
        p.material.emissiveIntensity = l === 'p' ? 0.8 : 0.5;
      });
      requestAnimationFrame(resize);
    },
  };
}
// Coloca o boneco (3D, ou 2D se o 3D não carregar) num espaço da página, mostrando estes músculos
function bodyView(lv) {
  const use3d = prefer3d() && !body3dFailed;
  const box = el('div', { class: 'muscle-view' });
  const toggle = el('button', { type: 'button', class: 'ck view-toggle', onclick: () => { setPrefer3d(!use3d); renderPlan(); } }, use3d ? 'Ver em 2D' : 'Ver em 3D');
  if (use3d) {
    const slot = el('div', { class: 'body3d-slot' });
    if (body3d) { slot.append(body3d.el); body3d.update(lv, facingFor(lv)); } else {
      slot.append(el('p', { class: 'muted small body3d-msg' }, 'Carregando o corpo 3D…'));
      Promise.all([loadThree(), loadModel()]).then(([THREE, buf]) => {
        try { body3d = createBody3d(THREE, buf); } catch (e) { body3dFailed = true; }
        if (currentView === 'plano') renderPlan();
      }).catch(() => { body3dFailed = true; if (currentView === 'plano') renderPlan(); });
    }
    box.append(slot, el('p', { class: 'credit' }, 'Modelo anatômico: BodyParts3D (DBCLS, CC BY 4.0) e Z-Anatomy (CC BY-SA 4.0)'));
  } else {
    box.append(el('div', { class: 'body-views' },
      el('figure', {}, bodySvg('front', lv), el('figcaption', {}, 'Frente')),
      el('figure', {}, bodySvg('back', lv), el('figcaption', {}, 'Costas'))));
  }
  box.append(
    el('p', { class: 'muscle-cap' }, musclesCaption(lv)),
    el('div', { class: 'view-row' },
      el('span', { class: 'legend' }, el('span', {}, el('i', { class: 'lg p' }), 'principal'), el('span', {}, el('i', { class: 'lg s' }), 'ajuda')),
      body3dFailed ? el('span', { class: 'muted small' }, 'Sem 3D neste aparelho') : toggle));
  return box;
}

// Qual exercício mostra o boneco: o escolhido no 👁, ou o primeiro que falta fazer hoje. -1 = o dia inteiro.
let planFocus = null; // { day, i }
function activeExercise(w, isToday, doneList) {
  if (planFocus && planFocus.day === planDay) return planFocus.i;
  if (!isToday) return -1;
  const i = w.ex.findIndex(([name], idx) => !doneList.includes(idx) && musclesFor(name).p.length);
  return i;
}
function focusButton(i, active) {
  return el('button', {
    type: 'button', class: 'eye' + (active ? ' on' : ''), 'aria-pressed': String(active), 'aria-label': active ? 'Esconder os músculos' : 'Ver os músculos deste exercício',
    onclick: (e) => { e.stopPropagation(); planFocus = { day: planDay, i: active ? -1 : i }; renderPlan(); },
  }, '👁');
}
// Botão "como fazer": aparelho, passo a passo, erro comum e links pro boneco 3D e pro vídeo
function howButton(name) {
  return el('button', { type: 'button', class: 'eye how', 'aria-label': `Como fazer: ${name}`,
    onclick: (e) => { e.stopPropagation(); openHow(name); } }, '🎬');
}
function openHow(name) {
  $('#how-sheet')?.remove();
  const g = EX_GUIDE[name] || null;
  const yt = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(name.replace(/^Cardio:\s*/, '').replace(/\s*\(.*?\)/g, '').split(/[:/]/)[0].trim() + ' execução correta');
  const close = () => box.remove();
  const box = el('div', { class: 'gmenu', id: 'how-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': `Como fazer: ${name}`, onclick: (e) => { if (e.target === box) close(); } },
    el('div', { class: 'gmenu-sheet how-sheet' },
      el('b', { class: 'gmenu-title' }, 'COMO FAZER'),
      el('h3', { class: 'how-name' }, name),
      g ? el('p', { class: 'how-maq' }, el('span', {}, '🏋️ Aparelho'), el('b', {}, g.maq)) : null,
      g && g.passos.length ? el('ol', { class: 'how-steps' }, g.passos.map((t) => el('li', {}, t))) : null,
      g && g.erro ? el('p', { class: 'how-err' }, '⚠️ ', el('b', {}, 'Erro comum: '), g.erro) : null,
      el('div', { class: 'how-links' },
        g && g.mw ? el('a', { class: 'btn', href: MW + g.mw, target: '_blank', rel: 'noopener' }, '🧍 Ver o boneco 3D') : null,
        el('a', { class: 'btn' + (g && g.mw ? ' ghost' : ''), href: yt, target: '_blank', rel: 'noopener' }, '▶ Vídeo no YouTube')),
      g && g.mw ? el('small', { class: 'muted how-note' }, 'O boneco 3D é do site MuscleWiki (em inglês): mostra o movimento de frente e de lado, com os músculos marcados.') : null,
      el('button', { type: 'button', class: 'btn ghost', onclick: close }, 'Fechar')));
  document.body.append(box);
  sfx('menu');
}
function renderDayMuscles(w, active) {
  const box = $('#recovery');
  if (!box) return;
  box.innerHTML = '';
  const lv = levelsForDay(w);
  const prim = byOrder(lv, 'p');
  if (!prim.length) return;
  const card = el('div', { class: 'card day-muscles' },
    el('div', { class: 'card-head' }, el('h2', {}, '🧍 Músculos do treino'), active >= 0
      ? el('button', { type: 'button', class: 'ck', onclick: () => { planFocus = { day: planDay, i: -1 }; renderPlan(); } }, 'Ver o dia todo') : null),
    el('div', { class: 'chips' }, prim.map((m) => el('span', { class: 'chip' }, MUSCLES[m]))));
  if (active < 0) card.append(bodyView(lv));
  else card.append(el('p', { class: 'muted small' }, `O boneco está no exercício ${active + 1}, ${w.ex[active][0]}, aqui embaixo. Toque no 👁 de qualquer exercício para ver os músculos dele.`));
  box.append(card);
}

function renderPlan() {
  const chips = $('#plan-days');
  chips.innerHTML = '';
  const names = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  [1, 2, 3, 4, 5, 6, 0].forEach((d) => {
    chips.append(el('button', {
      type: 'button', class: d === planDay ? 'on' : '', 'aria-pressed': String(d === planDay),
      onclick: () => { planDay = d; planFocus = null; renderPlan(); },
    }, names[d]));
  });

  const isToday = planDay === new Date().getDay();
  const k = todayKey();
  const w = isToday ? workoutFor(k) : WORKOUTS[planDay];
  const doneList = (isToday && state.wk[k]) || [];
  $('#plan-title').textContent = w.title;
  const swapped = isToday && w !== WORKOUTS[planDay];
  $('#plan-sub').textContent = isToday ? `${swapped ? 'Trocado só hoje' : 'Hoje'} · ${doneList.length}/${w.ex.length} feitos` : 'Toque em hoje para marcar';

  const active = activeExercise(w, isToday, doneList);
  renderDayMuscles(w, active);
  const list = $('#plan-list');
  list.innerHTML = '';
  if (swapped && w.note) list.append(el('p', { class: 'swap-note' }, '🔁 ', w.note));
  const firstStrength = w.ex.findIndex(([, spec, rest]) => parseEx(spec, rest).kind === 'sets');
  w.ex.forEach(([name, spec, rest], i) => {
    const ex = parseEx(spec, rest);
    const specText = [spec, rest && `descanso ${rest}`].filter(Boolean).join(' · ');
    const rows = (isToday && (state.sets[k] || {})[i]) || [];
    const done = doneList.includes(i);
    const loadInput = (cls) => {
      const inp = el('input', {
        class: cls, inputmode: 'decimal', placeholder: 'kg', 'aria-label': `Carga de ${name}`,
        onclick: (e) => e.stopPropagation(),
        oninput: (e) => { kgDraft[name] = e.target.value; },
        onchange: (e) => { const v = e.target.value.trim(); if (v) state.loads[name] = v; else delete state.loads[name]; delete kgDraft[name]; save(); },
      });
      inp.value = kgDraft[name] ?? state.loads[name] ?? '';
      return inp;
    };

    // Musculação e prancha: séries registradas uma a uma, com repetições separadas
    if (isToday && (ex.kind === 'sets' || ex.kind === 'hold')) {
      const hold = ex.kind === 'hold';
      const chips = rows.map((r, j) => el('span', { class: 'chip' },
        `${j + 1}ª: ${hold ? r.r + ' s' : `${r.r ?? '–'} reps${r.kg != null ? ' · ' + String(r.kg).replace('.', ',') + ' kg' : ''}`}`));
      const reps = el('input', {
        class: 'reps', inputmode: 'numeric', placeholder: 'reps', 'aria-label': `Repetições de ${name}`,
        oninput: (e) => { repDraft[i] = e.target.value; },
      });
      reps.value = repDraft[i] ?? (rows.length ? rows[rows.length - 1].r : ex.reps) ?? '';
      const label = hold ? `▶ Segurar ${ex.hold} s`
        : rows.length < ex.n ? `✔ Série ${rows.length + 1} de ${ex.n}` : '＋ Série extra';
      const sug = hold ? null : loadSuggestion(name, spec, ex);
      const sugRow = sug ? el('div', { class: 'sug' },
        sug.last ? el('small', {}, sug.last) : null,
        el('b', {}, '📈 ' + sug.text),
        sug.kg != null && String(sug.kg) !== String(kgDraft[name] ?? state.loads[name] ?? '')
          ? el('button', { class: 'btn ghost sug-btn', type: 'button', onclick: () => {
              state.loads[name] = String(sug.kg); delete kgDraft[name]; save(); renderPlan(); toast(`Carga: ${fmtKg(sug.kg)} kg`);
            } }, `Usar ${fmtKg(sug.kg)} kg`) : null) : null;
      let warmRow = null;
      if (!hold && i === firstStrength) {
        const wrows = (state.sets[k] || {})[i + 'w'] || [];
        const wk = warmKey(name);
        const wInp = el('input', {
          class: 'load', inputmode: 'decimal', placeholder: 'kg', 'aria-label': `Carga do aquecimento de ${name}`,
          oninput: (e) => { kgDraft[wk] = e.target.value; },
          onchange: (e) => { const v = e.target.value.trim(); if (v) state.loads[wk] = v; else delete state.loads[wk]; delete kgDraft[wk]; save(); },
        });
        wInp.value = kgDraft[wk] ?? state.loads[wk] ?? '';
        warmRow = el('div', { class: 'warm' },
          el('div', { class: 'warm-head' }, el('b', {}, `🔥 Aquecimento ${WARM_SETS} × ${WARM_REPS}`), el('small', {}, sug && sug.kg && !(kgDraft[warmKey(name)] ?? state.loads[warmKey(name)]) ? `sugestão: uns ${fmtKg(Math.round(sug.kg * 0.5))} kg (metade da carga), não conta nas séries` : 'carga leve, não conta nas séries')),
          wrows.length ? el('div', { class: 'chips' }, wrows.map((r, j) => el('span', { class: 'chip warm-chip' },
            `${j + 1}º: ${r.r} reps${r.kg != null ? ' · ' + String(r.kg).replace('.', ',') + ' kg' : ''}`))) : null,
          el('div', { class: 'exc-controls' },
            el('label', { class: 'fld' }, 'kg', wInp),
            el('button', { class: 'btn ghost setbtn', type: 'button', onclick: () => markWarm(i, name) },
              wrows.length < WARM_SETS ? `🔥 Aquecer ${wrows.length + 1} de ${WARM_SETS}` : '🔥 Mais um aquecimento'),
            wrows.length ? el('button', { class: 'undo', type: 'button', onclick: () => undoWarm(i) }, '↩︎ desfazer') : null));
      }
      list.append(el('div', { class: 'exc' + (done ? ' done' : '') + (i === active ? ' is-active' : '') },
        el('div', { class: 'exc-head' },
          el('span', { class: 'check' }, done ? '✓' : ''),
          el('span', { class: 't-title' }, name, el('small', {}, specText)),
          howButton(name),
          focusButton(i, i === active)),
        i === active ? bodyView(levelsForExercise(name)) : null,
        sugRow,
        warmRow,
        chips.length ? el('div', { class: 'chips' }, chips) : null,
        el('div', { class: 'exc-controls' },
          hold ? null : el('label', { class: 'fld' }, 'reps', reps),
          hold ? null : el('label', { class: 'fld' }, 'kg', loadInput('load')),
          el('button', { class: 'btn setbtn', type: 'button', onclick: () => hold
            ? (ensureAudio(), startTimer(ex.hold, `Segure · ${name}`, () => markSet(i, ex, name)))
            : markSet(i, ex, name) }, label),
          rows.length ? el('button', { class: 'undo', type: 'button', onclick: () => undoSet(i, ex) }, '↩︎ desfazer') : null)));
      return;
    }

    // Cardio e alongamento: cronômetro do tempo da atividade
    const toggle = () => {
      if (!isToday) return;
      const cur = state.wk[k] || [];
      state.wk[k] = cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i];
      save(); renderPlan();
    };
    const isCardio = ex.kind === 'timed' || ex.kind === 'check';
    list.append(el('div', {
      class: 'task ex' + (done ? ' done' : '') + (isToday ? '' : ' readonly'),
      role: 'checkbox', 'aria-checked': String(done), tabindex: isToday ? '0' : '-1',
      onclick: toggle,
      onkeydown: (e) => { if (e.target === e.currentTarget && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); toggle(); } },
    },
      el('span', { class: 'check' }, done ? '✓' : ''),
      el('span', { class: 't-title' }, name, el('small', {}, specText)),
      isToday && ex.kind === 'timed' && !done
        ? el('button', { class: 'btn ghost tbtn', type: 'button', 'aria-label': `Iniciar ${name}`,
            onclick: (e) => { e.stopPropagation(); ensureAudio(); startTimer(ex.secs, name, () => {
              const cur = state.wk[k] || [];
              if (!cur.includes(i)) state.wk[k] = [...cur, i];
              save(); renderPlan(); toast(`${name} concluído ✓`);
            }); } }, `▶ ${Math.round(ex.secs / 60)} min`)
        : (!isCardio ? loadInput('load') : null),
      howButton(name),
      musclesFor(name).p.length ? focusButton(i, i === active) : null,
    ));
    if (i === active && musclesFor(name).p.length) list.append(el('div', { class: 'card muscle-card' }, bodyView(levelsForExercise(name))));
  });

}

// ---------- Aba Dicas ----------
// Orçamento do mercado: o valor vem da área privada (fin.market); o código só tem as proporções
function renderMarket() {
  const box = $('#market');
  if (!box) return;
  box.innerHTML = '';
  const m = fin && fin.market;
  if (!m || !m.budget) return;
  let rest = m.budget;
  const parts = MARKET_SPLIT.map(([label, pct], i) => {
    const v = i === MARKET_SPLIT.length - 1 ? rest : Math.round((m.budget * pct) / 10) * 10;
    rest -= v;
    return [label, v];
  });
  const perDay = m.days ? m.budget / m.days : null;
  box.append(el('div', { class: 'card banner' },
    el('b', {}, `🛒 Mercado: ${brl(m.budget)}${m.people ? ` para ${m.people} pessoas` : ''}${m.until ? ` até o dia ${m.until}` : ''}`),
    perDay ? el('p', { class: 'muted small' }, `Dá ${brl(perDay)} por dia${m.people ? ` (${brl(perDay / m.people)} por pessoa)` : ''}. A lista e os lugares estão no guia "Mercado do mês", aqui embaixo.`) : null,
    el('ul', { class: 'fin-lines' }, parts.map(([label, v]) => el('li', {}, el('span', {}, label), el('span', {}, brl(v)))))));
}

function renderTips() {
  renderMarket();
  renderStarter();
  renderShopping();
  const g = $('#guides');
  if (!g.childElementCount) {
    const tips = el('details', { class: 'card guide' }, el('summary', {}, '🏋️ Como treinar e progredir'));
    tips.insertAdjacentHTML('beforeend', TRAINING_TIPS);
    g.append(tips);
    for (const [title, html] of GUIDES) {
      const d = el('details', { class: 'card guide' }, el('summary', {}, title));
      d.insertAdjacentHTML('beforeend', html);
      g.append(d);
    }
  }
}

// ---------- Antes de começar ----------
function renderStarter() {
  const box = $('#starter');
  const wasOpen = box.querySelector('details')?.open;
  box.innerHTML = '';
  state.shop = state.shop || {};
  const all = STARTER.flatMap(([, items]) => items);
  const got = all.filter(([n]) => state.shop[n]).length;
  const d = el('details', { class: 'card guide' }, el('summary', {}, `🚀 Antes de começar: o que comprar e por quê (${got}/${all.length})`));
  if (wasOpen) d.open = true;
  d.append(el('p', { class: 'muted small' }, 'Não precisa ter tudo para começar. Comece pelos itens vermelhos. Enquanto não compra, use o improviso que está embaixo de cada item.'));
  for (const [group, items] of STARTER) {
    d.append(el('h3', {}, group));
    for (const [name, why, alt] of items) {
      const id = 'st-' + name.replace(/\W+/g, '-').slice(0, 40);
      const cb = el('input', { type: 'checkbox', id, onchange: (e) => {
        if (e.target.checked) state.shop[name] = true; else delete state.shop[name];
        save(); renderStarter();
      } });
      cb.checked = !!state.shop[name];
      d.append(el('label', { class: 'shop-item starter' + (cb.checked ? ' got' : ''), for: id }, cb,
        el('span', {}, el('span', { class: 'nm' }, name), el('small', { class: 'why' }, why), alt ? el('small', { class: 'why alt' }, alt) : null)));
    }
  }
  box.append(d);
}

// ---------- Estudo (trilha "Mestre no Claude", conteúdo em plan.js) ----------
const studyKey = (w, i) => `${w}-${i}`;
const studyCore = () => STUDY.map((w, i) => i).filter((i) => !STUDY[i].opt); // semanas que contam na porcentagem
const studyWeekDone = (w) => trackWeekDone(STUDY, state.study, studyKey, w);
const studyTotal = () => studyCore().reduce((a, w) => a + STUDY[w].k.length, 0);
const studyDoneCount = () => studyCore().reduce((a, w) => a + studyWeekDone(w), 0);
// Próxima tarefa: a primeira não feita, em ordem (o nível opcional vem por último). null quando acabou tudo.
function studyNext() {
  return trackNext(STUDY, state.study, studyKey);
}
// Prática do dia: uma por dia, em rodízio; marcada em state.study['dia-AAAA-MM-DD']
const practiceKey = (k) => 'dia-' + k;
function practiceFor(d) {
  const n = Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000);
  return STUDY_PRACTICE[((n % STUDY_PRACTICE.length) + STUDY_PRACTICE.length) % STUDY_PRACTICE.length];
}
function toggleStudy(key, on) {
  state.study = { ...(state.study || {}) };
  if (on) state.study[key] = todayKey(); else delete state.study[key];
  save();
  renderAll();
}
const extLink = (href, cls, text) => el('a', { class: cls, href, target: '_blank', rel: 'noopener' }, text);
function studyTaskText(t) {
  return el('span', {},
    el('span', { class: 'nm' }, el('span', { class: 'study-tag' + (t[0] === 'p' ? ' proj' : '') }, t[0] === 'p' ? 'Prática' : 'Estudo'), t[1]),
    t[2] ? el('a', { class: 'why study-link', href: t[2], target: '_blank', rel: 'noopener', onclick: (e) => e.stopPropagation() }, 'Abrir link ↗') : null);
}
// Cartão do estudo: próxima tarefa + prática do dia. Na aba Estudo e, compacto, no fim da aba Hoje.
function studyNextCard(compact) {
  const nx = studyNext();
  const total = studyTotal(), dn = studyDoneCount();
  const pk = practiceKey(todayKey());
  const practiced = !!(state.study || {})[pk];
  const card = el('div', { class: 'card banner fin-next study-next' });
  if (nx) {
    const w = STUDY[nx.w];
    card.append(
      el('small', {}, `${compact ? '📚 Estudo · ' : 'Próxima tarefa · '}Semana ${nx.w + 1}: ${w.n}${w.opt ? ' (opcional)' : ` · ${dn} de ${total}`}`),
      el('b', {}, nx.t[1]),
      el('div', { class: 'row' },
        compact ? el('button', { class: 'btn ghost grow', type: 'button', onclick: () => { studyTrack = 'claude'; show('estudo'); } }, 'Ver trilha') : null,
        !compact && nx.t[2] ? extLink(nx.t[2], 'btn ghost grow', 'Abrir link ↗') : null,
        el('button', { class: 'btn grow', type: 'button', onclick: () => { toggleStudy(studyKey(nx.w, nx.i), true); toast('Tarefa de estudo feita ✓'); } }, '✔ Feito')));
  } else {
    card.append(el('small', {}, '📚 Trilha completa'), el('b', {}, 'Você terminou tudo, até o nível de desenvolvedor! 🎉'));
  }
  card.append(el('div', { class: 'study-practice' + (practiced ? ' got' : '') },
    el('small', {}, practiced ? 'Prática de hoje · feita ✓' : 'Prática de hoje · uns 10 min'),
    el('p', {}, practiceFor(new Date())),
    el('button', { class: 'btn ghost', type: 'button', 'aria-pressed': String(practiced), onclick: () => { toggleStudy(pk, !practiced); if (!practiced) toast('Prática feita ✓'); } },
      practiced ? 'Desfazer' : '✔ Pratiquei')));
  return card;
}
// Dias com prática nos últimos 7 dias (contando hoje)
const practiceWeek = () => [0, 1, 2, 3, 4, 5, 6].filter((n) => (state.study || {})[practiceKey(dateKey(daysAgo(n)))]).length;

// Trilha mostrada no Estudo: 'trafego' (padrão, é a renda extra do plano Espanha) ou 'claude'
let studyTrack = 'trafego';
// Mapa por nível + semanas com checkbox. cfg = { id, title, levels, weeks, keyFn, note }. Semanas com opt não contam na porcentagem.
function renderTrack(box, cfg, open, first) {
  const st = state.study || {};
  const nx = trackNext(cfg.weeks, st, cfg.keyFn);
  const cur = nx ? nx.w : cfg.weeks.length - 1;
  const core = cfg.weeks.map((_, i) => i).filter((i) => !cfg.weeks[i].opt);
  const total = core.reduce((a, w) => a + cfg.weeks[w].k.length, 0);
  const dn = core.reduce((a, w) => a + trackWeekDone(cfg.weeks, st, cfg.keyFn, w), 0);
  const wid = (i) => `${cfg.id}-${i}`;
  const goTo = (i) => { const d = box.querySelector(`details[data-w="${wid(i)}"]`); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } };

  box.append(el('div', { class: 'card' },
    el('div', { class: 'card-head' }, el('h2', {}, `🗺️ Trilha ${cfg.title}`), el('span', { class: 'chip' }, `${Math.round((dn / total) * 100)}%`)),
    cfg.levels.map(([name], lv) => el('div', { class: 'study-lv' },
      el('small', {}, `Nível ${lv + 1} · ${name}`),
      el('div', { class: 'study-map' }, cfg.weeks.map((w, i) => {
        if (w.lv !== lv) return null;
        const n = trackWeekDone(cfg.weeks, st, cfg.keyFn, i), full = n === w.k.length;
        return el('button', {
          type: 'button', class: 'study-stop' + (full ? ' full' : '') + (i === cur && !full ? ' cur' : '') + (w.opt ? ' opt' : ''),
          'aria-label': `Semana ${i + 1}: ${w.n}, ${n} de ${w.k.length}`, onclick: () => goTo(i),
        }, el('span', { class: 'study-dot', style: `--p:${(n / w.k.length) * 100}%` }, w.opt ? '★' : String(i + 1)), el('small', {}, w.n));
      })))),
    el('p', { class: 'muted small' }, cfg.note)));

  cfg.levels.forEach(([name, desc], lv) => {
    box.append(el('div', { class: 'card-head plan-head study-lv-head' }, el('h2', {}, `Nível ${lv + 1}: ${name}`), el('span', { class: 'muted small' }, desc)));
    cfg.weeks.forEach((w, wi) => {
      if (w.lv !== lv) return;
      const n = trackWeekDone(cfg.weeks, st, cfg.keyFn, wi);
      const d = el('details', { class: 'card guide study-week' + (wi === cur ? ' cur' : ''), 'data-w': wid(wi) },
        el('summary', {}, w.opt ? `${w.n} ` : `Semana ${wi + 1}: ${w.n} `, el('span', { class: 'muted small' }, `· ${w.h} · ${n}/${w.k.length}`)));
      d.open = open.has(wid(wi)) || (first && wi === cur);
      d.append(el('p', { class: 'muted small' }, w.why), el('div', { class: 'fin-bar' }, el('div', { style: `width:${(n / w.k.length) * 100}%` })));
      w.k.forEach((t, i) => {
        const key = cfg.keyFn(wi, i), id = 'sd-' + key;
        const cb = el('input', { type: 'checkbox', id, onchange: (e) => toggleStudy(key, e.target.checked) });
        cb.checked = !!st[key];
        const isNext = nx && nx.w === wi && nx.i === i;
        d.append(el('label', { class: 'shop-item starter fin-item' + (cb.checked ? ' got' : '') + (isNext ? ' next' : ''), for: id }, cb, studyTaskText(t)));
      });
      box.append(d);
    });
  });
}
// Próxima tarefa da trilha de tráfego pago
function trafNextCard() {
  const nx = trackNext(TRAFEGO, state.study, trafKey);
  const total = TRAFEGO.reduce((a, w) => a + w.k.length, 0);
  const dn = TRAFEGO.reduce((a, _, w) => a + trackWeekDone(TRAFEGO, state.study, trafKey, w), 0);
  const card = el('div', { class: 'card banner fin-next study-next' });
  if (nx) {
    card.append(
      el('small', {}, `📣 Tráfego pago · Semana ${nx.w + 1}: ${TRAFEGO[nx.w].n} · ${dn} de ${total}`),
      el('b', {}, nx.t[1]),
      el('div', { class: 'row' },
        nx.t[2] ? extLink(nx.t[2], 'btn ghost grow', 'Abrir link ↗') : null,
        el('button', { class: 'btn grow', type: 'button', onclick: () => { toggleStudy(trafKey(nx.w, nx.i), true); toast('Tarefa feita ✓'); } }, '✔ Feito')));
  } else {
    card.append(el('small', {}, '📣 Trilha completa'), el('b', {}, 'Você terminou a trilha de tráfego pago! 🎉'));
  }
  return card;
}
function renderStudy() {
  const box = $('#study');
  const open = new Set([...box.querySelectorAll('details[data-w]')].filter((d) => d.open).map((d) => d.dataset.w));
  const first = !box.querySelector(`details[data-w^="${studyTrack}-"]`);
  box.innerHTML = '';
  state.study = state.study || {};

  box.append(el('div', { class: 'row study-switch' }, [['trafego', '📣 Tráfego pago'], ['claude', '🤖 Claude']].map(([id, label]) =>
    el('button', { type: 'button', class: 'btn grow' + (studyTrack === id ? '' : ' ghost'), 'aria-pressed': String(studyTrack === id),
      onclick: () => { studyTrack = id; renderStudy(); window.scrollTo(0, 0); } }, label))));

  if (studyTrack === 'trafego') {
    box.append(trafNextCard());
    renderTrack(box, { id: 'trafego', title: 'Tráfego pago', levels: TRAF_LEVELS, weeks: TRAFEGO, keyFn: trafKey,
      note: '1 hora por dia, de segunda a sexta (bloco das 9h45). Os cursos são gratuitos. Todo o dinheiro dos clientes vai para a Caixinha "Espanha".' }, open, first);
    return;
  }

  box.append(studyNextCard(false));
  renderTrack(box, { id: 'claude', title: 'Mestre no Claude', levels: STUDY_LEVELS, weeks: STUDY, keyFn: studyKey,
    note: `Prática do dia feita em ${practiceWeek()} dos últimos 7 dias. Níveis 1 e 2: uns 30 min por dia, sem programação. Nível 3: uns 40 min por dia. Tudo gratuito.` }, open, first);

  box.append(el('div', { class: 'card' }, el('h2', {}, '🧠 Hábitos de quem domina'),
    el('ul', { class: 'fin-lines study-habits' }, STUDY_HABITS.map(([t, sub]) => el('li', {}, el('span', {}, el('b', {}, t), el('small', {}, sub)))))));

  box.append(el('div', { class: 'card' }, el('h2', {}, '🔗 Links'),
    el('ul', { class: 'fin-lines' }, STUDY_LINKS.map(([t, sub, url]) =>
      el('li', {}, el('span', {}, extLink(url, '', t), el('small', {}, sub)))))));
}

// Linhas do estudo no resumo da revisão de segunda
function studySummary(days) {
  const st = state.study || {};
  const from = dateKey(days[0]), to = dateKey(days[days.length - 1]);
  const week = [];
  STUDY.forEach((w, wi) => w.k.forEach((t, i) => { const d = st[studyKey(wi, i)]; if (d && d >= from && d <= to) week.push(`- Semana ${wi + 1}: ${t[1]}`); }));
  const practice = days.filter((d) => st[practiceKey(dateKey(d))]).length;
  const nx = studyNext();
  return ['', `ESTUDO (trilha Mestre no Claude): ${studyDoneCount()}/${studyTotal()} tarefas · prática do dia em ${practice}/7 dias`,
    ...(week.length ? ['Feito na semana:', ...week] : ['Nenhuma tarefa da trilha feita na semana.']),
    nx ? `Próxima: semana ${nx.w + 1} (${STUDY[nx.w].n}) · ${nx.t[1]}` : 'Trilha completa.'];
}
function trafSummary(days) {
  const st = state.study || {};
  const from = dateKey(days[0]), to = dateKey(days[days.length - 1]);
  const total = TRAFEGO.reduce((n, w) => n + w.k.length, 0);
  const dn = TRAFEGO.reduce((n, _, w) => n + trackWeekDone(TRAFEGO, st, trafKey, w), 0);
  const week = [];
  TRAFEGO.forEach((w, wi) => w.k.forEach((t, i) => { const d = st[trafKey(wi, i)]; if (d && d >= from && d <= to) week.push(`- Semana ${wi + 1}: ${t[1]}`); }));
  const nx = trackNext(TRAFEGO, st, trafKey);
  return ['', `TRÁFEGO PAGO (trilha do Estudo): ${dn}/${total} tarefas`,
    ...(week.length ? ['Feito na semana:', ...week] : ['Nenhuma tarefa da trilha feita na semana.']),
    nx ? `Próxima: semana ${nx.w + 1} (${TRAFEGO[nx.w].n}) · ${nx.t[1]}` : 'Trilha completa.'];
}

// ---------- Espanha (calendário mês a mês, conteúdo em plan.js) ----------
function toggleEsp(key, on) {
  state.esp = { ...(state.esp || {}) };
  if (on) state.esp[key] = todayKey(); else delete state.esp[key];
  save();
  renderAll();
}
const capFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const espWhoChip = (w) => el('span', { class: 'esp-who esp-who-' + w }, ESP_WHO[w]);
// Uma tarefa com checkbox. where separa os ids quando a mesma tarefa aparece em dois cartões.
function espTaskRow(m, i, t, isNext, where) {
  const key = espKey(m, i), id = `esp-${where}-${m}-${i}`;
  const on = !!(state.esp || {})[key];
  const cb = el('input', { type: 'checkbox', id, onchange: (e) => toggleEsp(key, e.target.checked) });
  cb.checked = on;
  return el('label', { class: 'shop-item starter fin-item' + (on ? ' got' : '') + (isNext ? ' next' : ''), for: id }, cb,
    el('span', {},
      el('span', { class: 'nm' }, espWhoChip(t[0]), t[1]),
      t[2] ? el('a', { class: 'why study-link', href: t[2], target: '_blank', rel: 'noopener', onclick: (e) => e.stopPropagation() }, 'Abrir link ↗') : null));
}
function espMoneyCard() {
  if (finStatus === 'ok' && fin && fin.trip && typeof goalCard === 'function') return goalCard(fin.trip);
  const msg = {
    web: 'A meta de dinheiro aparece no app novo, dentro da sua conta do Claude.',
    loading: 'Carregando a meta de dinheiro…',
    nodb: 'Entre na sua conta do Claude para ver a meta de dinheiro.',
    noid: 'Entre na sua conta do Claude para ver a meta de dinheiro.',
    error: 'Não consegui carregar a meta de dinheiro agora. Tente de novo em instantes.',
  }[finStatus] || 'A meta da Espanha ainda não está nas Finanças. Peça ao Claude para colocar.';
  return el('div', { class: 'card' }, el('h2', {}, '🎯 Dinheiro da Espanha'), el('p', { class: 'muted small' }, msg));
}
function renderEspanha() {
  const box = $('#esp');
  const open = new Set([...box.querySelectorAll('details[data-m]')].filter((x) => x.open).map((x) => x.dataset.m));
  const first = !box.childElementCount;
  box.innerHTML = '';
  const today = todayKey();
  const d = state.esp || {};
  const c = espCount(d), days = espDaysUntil(today, ESP_DATES.move), late = espLate(d, today);
  const cur = espMonthAt(today);
  const stage = ESP_STAGES[espStageOf(today.slice(0, 7))];
  const pct = Math.round((c.done / c.total) * 100);
  const nx = espNext(d);
  const monthDone = (x) => x.k.filter((_, i) => d[espKey(x.m, i)]).length;

  // Contagem
  box.append(el('div', { class: 'card esp-hero' },
    el('small', {}, '🇪🇸 Espanha · sem data fixa'),
    el('b', { class: 'esp-count' }, 'Primeiro o apê, depois a Espanha'),
    el('p', { class: 'small' }, 'Os salários pagam o apartamento (2027). Todo o dinheiro do tráfego pago vai para a Caixinha "Espanha", e é ele que decide a data. Revisão em dezembro de 2027.'),
    el('p', { class: 'muted small' }, 'O calendário abaixo foi feito para setembro de 2029. Use como lista do que fazer; as datas mudam na revisão.'),
    el('div', { class: 'fin-bar' }, el('div', { style: `width:${pct}%` })),
    el('p', { class: 'small' }, `${c.done} de ${c.total} tarefas (${pct}%)` + (late ? ` · ${late} atrasada${late > 1 ? 's' : ''}` : ''))));

  // Próxima tarefa
  const nc = el('div', { class: 'card banner fin-next' });
  if (nx) {
    const m = ESP_MONTHS[nx.mi].m;
    nc.append(
      el('small', {}, `Próxima tarefa · ${espMonthName(m)}${nx.mi < cur ? ' (atrasada)' : ''}`),
      el('b', {}, espWhoChip(nx.t[0]), nx.t[1]),
      el('div', { class: 'row' },
        nx.t[2] ? extLink(nx.t[2], 'btn ghost grow', 'Abrir link ↗') : null,
        el('button', { class: 'btn grow', type: 'button', onclick: () => { toggleEsp(espKey(m, nx.i), true); toast('Tarefa feita ✓'); } }, '✔ Feito')));
  } else {
    nc.append(el('small', {}, 'Plano completo'), el('b', {}, 'Vocês fizeram tudo! Bem-vindos à Espanha 🇪🇸'));
  }
  box.append(nc);

  // Este mês
  const cm = ESP_MONTHS[cur];
  box.append(el('div', { class: 'card' },
    el('div', { class: 'card-head' }, el('h2', {}, `📅 ${capFirst(espMonthName(cm.m))}`), el('span', { class: 'chip' }, `${monthDone(cm)}/${cm.k.length}`)),
    cm.k.map((t, i) => espTaskRow(cm.m, i, t, nx && nx.mi === cur && nx.i === i, 'mes'))));

  // Dinheiro
  box.append(espMoneyCard());

  // Ponto de decisão
  if (today < ESP_DATES.check) {
    box.append(el('div', { class: 'card' },
      el('h2', {}, '🧭 Quando sai a Espanha'),
      el('p', { class: 'small' }, 'Depende de quanto o tráfego pago render: quanto mais clientes, mais cedo. A conta de cada ritmo está na meta "Espanha", nas Finanças.'),
      el('ul', { class: 'fin-lines' }, ['2027: apartamento com os salários e os primeiros clientes de tráfego pago', 'Dezembro de 2027: revisão com o Claude e a data da mudança', 'Antes de ir: dinheiro no piso, espanhol (ela B2, você B1), créditos dela e o seu ensino médio validado']
        .map((s) => el('li', {}, el('span', {}, s)))),
      el('p', { class: 'muted small' }, 'Nada de dívida nova ou empréstimo para adiantar a mudança.')));
  } else if (today < '2029-07-01') {
    box.append(el('div', { class: 'card' },
      el('h2', {}, '🧭 Confirmação final: junho de 2029'),
      el('p', { class: 'small' }, 'Com a vaga dela e o curso dele garantidos, peçam os vistos. Se não, a nova data é setembro de 2030 (reserva: 2031).')));
  }

  // Todo mês
  box.append(el('div', { class: 'card' }, el('h2', {}, '🔁 Todo mês'),
    el('ul', { class: 'fin-lines esp-habits' }, ESP_HABITS.map(([w, s]) => el('li', {}, el('span', {}, espWhoChip(w), s))))));

  // Calendário: etapas e meses
  ESP_STAGES.forEach((s, si) => {
    box.append(el('div', { class: 'card-head plan-head study-lv-head' }, el('h2', {}, `${s.n}`), el('span', { class: 'muted small' }, s.why)));
    ESP_MONTHS.forEach((x, mi) => {
      if (espStageOf(x.m) !== si) return;
      const n = monthDone(x), miss = x.k.length - n;
      const det = el('details', { class: 'card guide study-week' + (mi === cur ? ' cur' : ''), 'data-m': x.m },
        el('summary', {}, `${capFirst(espMonthName(x.m))} `,
          el('span', { class: 'muted small' }, `· ${n}/${x.k.length}` + (mi < cur && miss ? ` · faltou ${miss}` : '') + (mi === cur ? ' · este mês' : ''))));
      det.open = open.has(x.m) || (first && mi === cur);
      det.append(el('div', { class: 'fin-bar' }, el('div', { style: `width:${(n / x.k.length) * 100}%` })));
      x.k.forEach((t, i) => det.append(espTaskRow(x.m, i, t, nx && nx.mi === mi && nx.i === i, 'cal')));
      box.append(det);
    });
  });
}

// ---------- Lista de compras ----------
function renderShopping() {
  const box = $('#shopping');
  const wasOpen = box.querySelector('details')?.open;
  box.innerHTML = '';
  state.shop = state.shop || {};
  const norm = (it) => (Array.isArray(it) ? it : [it, '']);
  const all = SHOPPING.flatMap(([, , items]) => items.map((it) => norm(it)[0]));
  const got = all.filter((n) => state.shop[n]).length;
  const d = el('details', { class: 'card guide' }, el('summary', {}, `🛒 Lista de compras do mês (${got}/${all.length})`));
  if (wasOpen) d.open = true;
  d.append(el('p', { class: 'muted small' }, SHOPPING_TIPS));
  for (const [group, , items] of SHOPPING) {
    d.append(el('h3', {}, group));
    for (const it of items) {
      const [name, why] = norm(it);
      const id = 'shop-' + name.replace(/\W+/g, '-').slice(0, 60);
      const cb = el('input', { type: 'checkbox', id, onchange: (e) => {
        if (e.target.checked) state.shop[name] = true; else delete state.shop[name];
        save(); renderShopping();
      } });
      cb.checked = !!state.shop[name];
      d.append(el('label', { class: 'shop-item starter' + (cb.checked ? ' got' : ''), for: id }, cb,
        el('span', {}, el('span', { class: 'nm' }, name), why ? el('small', { class: 'why' }, why) : null)));
    }
  }
  d.append(el('button', { class: 'btn ghost', type: 'button', style: 'width:100%;margin-top:12px', onclick: () => {
    for (const [, monthly, items] of SHOPPING) if (monthly) items.forEach((it) => delete state.shop[norm(it)[0]]);
    save(); renderShopping();
  } }, 'Recomeçar a lista do mês'));
  box.append(d);
}

// ---------- Peso e cintura ----------
function renderBody() {
  const list = $('#body-list');
  list.innerHTML = '';
  const rows = [...state.body].sort((a, b) => b.d.localeCompare(a.d)).slice(0, 8);
  if (!rows.length) list.append(el('p', { class: 'muted small' }, 'Nenhum registro ainda. Meça todo domingo, em jejum.'));
  rows.forEach((r, idx) => {
    const prev = rows[idx + 1];
    const diff = (v, p, unit) => (p == null || v == null ? '' : ` (${v - p > 0 ? '+' : ''}${(v - p).toFixed(1).replace('.', ',')}${unit})`);
    list.append(el('div', { class: 'body-row' },
      el('span', {}, r.d.split('-').reverse().slice(0, 2).join('/')),
      el('span', {}, r.kg != null ? `${String(r.kg).replace('.', ',')} kg${diff(r.kg, prev && prev.kg, '')}` : '–'),
      el('span', {}, r.cm != null ? `${String(r.cm).replace('.', ',')} cm${diff(r.cm, prev && prev.cm, '')}` : '–'),
      el('button', { class: 'icon-btn', 'aria-label': 'Apagar registro', onclick: async () => {
        if (!(await ask('Apagar este registro?', 'Apagar'))) return;
        state.body = state.body.filter((x) => x !== r); save(); renderBody();
      } }, '✕'),
    ));
  });
}

function onBodySubmit(e) {
  e.preventDefault();
  const num = (s) => { const v = parseFloat(String(s).replace(',', '.')); return Number.isFinite(v) ? v : null; };
  const kg = num($('#b-kg').value), cm = num($('#b-cm').value);
  if (kg == null && cm == null) return;
  const d = todayKey();
  state.body = state.body.filter((x) => x.d !== d);
  state.body.push({ d, kg, cm });
  save();
  e.target.reset();
  renderBody();
}

// ---------- Aba Progresso ----------
function renderProgress() {
  // sequência: dias consecutivos (contando de ontem, ou de hoje se já ≥80%) com ≥80%
  let streak = 0;
  const todayR = dayRatio(daysAgo(0));
  for (let i = todayR !== null && todayR >= 0.8 ? 0 : 1; i < 365; i++) {
    const r = dayRatio(daysAgo(i));
    if (r === null) continue; // dia sem atividades não quebra a sequência
    if (r >= 0.8) streak++; else break;
  }
  $('#st-streak').textContent = streak;

  const week = [];
  for (let i = 6; i >= 0; i--) week.push({ d: daysAgo(i), r: dayRatio(daysAgo(i)) });
  const valid = week.filter((x) => x.r !== null);
  const avg = valid.length ? valid.reduce((s, x) => s + x.r, 0) / valid.length : 0;
  $('#st-week').textContent = `${Math.round(avg * 100)}%`;

  let perfect = 0;
  for (let i = 0; i < 30; i++) if (dayRatio(daysAgo(i)) === 1) perfect++;
  $('#st-perfect').textContent = perfect;

  const bars = $('#bars');
  bars.innerHTML = '';
  for (const { d, r } of week) {
    const pct = Math.round((r ?? 0) * 100);
    bars.append(el('div', { class: 'bar', title: `${pct}%` },
      el('small', {}, r === null ? '–' : `${pct}%`),
      el('div', { class: 'fill', style: `height:${pct}%` }),
      el('small', {}, d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')),
    ));
  }

  const heat = $('#heat');
  heat.innerHTML = '';
  for (let i = 29; i >= 0; i--) {
    const d = daysAgo(i);
    const r = dayRatio(d);
    const cell = el('div', { title: `${d.toLocaleDateString('pt-BR')}: ${r === null ? 'sem atividades' : Math.round(r * 100) + '%'}` });
    if (r) cell.style.background = `color-mix(in srgb, var(--accent) ${Math.round(20 + r * 80)}%, transparent)`;
    heat.append(cell);
  }

  const per = $('#per-item');
  per.innerHTML = '';
  for (const it of state.items) {
    let total = 0, ok = 0;
    for (let i = 0; i < 30; i++) {
      const d = daysAgo(i);
      if (dateKey(d) < state.startDate || !it.days.includes(d.getDay())) continue;
      total++;
      if ((state.done[dateKey(d)] || []).includes(it.id)) ok++;
    }
    const pct = total ? Math.round((ok / total) * 100) : 0;
    per.append(el('div', { class: 'per-item' },
      el('div', { class: 'lbl' }, el('span', {}, it.title), el('span', { class: 'muted' }, `${ok}/${total}`)),
      el('div', { class: 'track' }, el('div', { style: `width:${pct}%` })),
    ));
  }
  if (!state.items.length) per.append(el('div', { class: 'empty' }, 'Sem atividades.'));

  $('#water-goal').value = state.waterGoal;
  renderBody();
}

// Resumo dos últimos 7 dias completos (até ontem), pra colar na conversa com o Claude
function weeklySummary() {
  const fmt = (d) => d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }).replace('.', '');
  const days = [];
  for (let i = 7; i >= 1; i--) days.push(daysAgo(i));
  const L = [`RESUMO DA SEMANA (${fmt(days[0])} a ${fmt(days[6])})`, ''];

  L.push('DIAS:');
  const ratios = [];
  for (const d of days) {
    const r = dayRatio(d);
    if (r !== null) ratios.push(r);
    const k = dateKey(d);
    const w = workoutFor(k);
    const wk = (state.wk[k] || []).length;
    L.push(`- ${fmt(d)}: ${r === null ? 'sem registro' : Math.round(r * 100) + '%'} · treino ${wk}/${w.ex.length} (${w.title}) · água ${state.water[k] || 0}/${state.waterGoal}`);
    const sets = Object.entries(state.sets[k] || {}).map(([i, rows]) => {
      const ex = w.ex[parseInt(i, 10)];
      if (!ex) return null;
      const hold = parseEx(ex[1], ex[2]).kind === 'hold';
      return `${ex[0]}${String(i).endsWith('w') ? ' (aquecimento)' : ''}: ` + rows.map((s) => hold ? `${s.r}s` : `${s.r}${s.kg != null ? '×' + s.kg + 'kg' : ''}`).join(', ');
    }).filter(Boolean);
    if (sets.length) L.push(`  séries: ${sets.join(' | ')}`);
  }
  if (ratios.length) L.push(`Média: ${Math.round(ratios.reduce((s, x) => s + x, 0) / ratios.length * 100)}%`);

  L.push('', 'POR ATIVIDADE (feito/programado):');
  const missed = [];
  for (const it of state.items) {
    let total = 0, ok = 0;
    for (const d of days) {
      if (dateKey(d) < state.startDate || !it.days.includes(d.getDay())) continue;
      total++;
      if ((state.done[dateKey(d)] || []).includes(it.id)) ok++;
    }
    if (!total) continue;
    L.push(`- ${it.title}${it.time ? ' (' + it.time + ')' : ''}: ${ok}/${total}`);
    if (ok / total < 0.5) missed.push(it.title);
  }
  if (missed.length) L.push('', 'MENOS DA METADE DAS VEZES:', ...missed.map((m) => '- ' + m));

  const loads = Object.entries(state.loads);
  if (loads.length) L.push('', 'CARGAS ATUAIS:', ...loads.map(([n, v]) => `- ${n}: ${v} kg`));

  const body = [...state.body].sort((x, y) => x.d.localeCompare(y.d)).slice(-4);
  if (body.length) L.push('', 'PESO/CINTURA (últimos registros):', ...body.map((b) => `- ${b.d.split('-').reverse().join('/')}: ${b.kg ?? '–'} kg · ${b.cm ?? '–'} cm`));

  const notes = days.filter((d) => state.notes[dateKey(d)]).map((d) => `- ${fmt(d)}: ${state.notes[dateKey(d)].trim().replace(/\s+/g, ' ')}`);
  if (notes.length) L.push('', 'NOTAS:', ...notes);

  if (STUDY_ON) { L.push(...studySummary(days)); L.push(...trafSummary(days)); }
  L.push('', ...espSummaryLines(state.esp, dateKey(days[0]), dateKey(days[days.length - 1]), todayKey()));

  L.push('', 'Como me senti na semana (sono, energia, dores, fome): ');
  return L.join('\n');
}

async function shareSummary() {
  const text = weeklySummary();
  if (!IN_CLAUDE) {
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(text);
    toast('Resumo copiado ✓ Cole na conversa com o Claude.');
  } catch (e) {
    const box = $('#summary-box');
    box.hidden = false; box.value = text; box.focus(); box.select();
  }
}

function exportData() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = el('a', { href: URL.createObjectURL(blob), download: `minha-rotina-${todayKey()}.json` });
  document.body.append(a);
  a.click();
  a.remove();
}

function importData(e) {
  const file = e.target.files[0];
  if (!file) return;
  file.text().then(async (txt) => {
    const data = parseBackup(txt);
    if (!(await ask('Substituir os dados atuais pelos do arquivo?', 'Substituir'))) return;
    state = { ...structuredClone(DEFAULT_STATE), ...data };
    save();
    renderAll();
    toast('Dados importados ✓');
  }).catch(() => toast('Não consegui ler esse arquivo.'))
    .finally(() => { e.target.value = ''; });
}

async function copyText(text, okMsg, fallbackBox) {
  try {
    await navigator.clipboard.writeText(text);
    toast(okMsg);
  } catch (e) {
    if (fallbackBox) { fallbackBox.hidden = false; fallbackBox.value = text; fallbackBox.focus(); fallbackBox.select(); }
  }
}

// ---------- Navegação ----------
let currentView = 'hoje';
function show(view) {
  if (view === 'estudo' && !STUDY_ON) view = 'hoje';
  currentView = view;
  document.body.dataset.view = view;
  document.querySelectorAll('.view').forEach((v) => { v.hidden = v.id !== `view-${view}`; });
  document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
  if (realGlass) { placeTabHighlight(); realGlass.lens.update({ value: view }); }
  renderAll();
  window.scrollTo(0, 0);
}
function renderAll() {
  renderHeader();
  if (currentView === 'hoje') renderToday();
  if (currentView === 'plano') renderPlan();
  if (currentView === 'dicas') renderTips();
  if (currentView === 'financas') renderFinance();
  if (currentView === 'estudo') renderStudy();
  if (currentView === 'espanha') renderEspanha();
  if (currentView === 'rotina') renderManage();
  if (currentView === 'arena') renderArena();
  if (currentView === 'gastos') renderGastos();
  if (currentView === 'hoje') renderLobby();
  if (currentView === 'progresso') { renderGame(); renderProgress(); renderManage(); renderSkins(); }
}

// ---------- Jogo: XP, níveis, patentes e atributos ----------
// Tudo é calculado a partir do que já está salvo (tarefas, água, séries, finanças), então o histórico
// inteiro conta e nada novo vai para o banco. Só o último nível visto fica no aparelho, para a festa do LEVEL UP.
const ATTRS = [
  ['forca', '💪', 'Força', 'séries e treinos completos'],
  ['vigor', '🫀', 'Vigor', 'água, cardio, sono e medidas'],
  ['disciplina', '🧠', 'Disciplina', 'tarefas da rotina e dias 100%'],
  ['riqueza', '💰', 'Riqueza', 'contas pagas, dívidas e reserva'],
  ['sabedoria', '📖', 'Sabedoria', 'estudo, espanhol e plano Espanha'],
];
const RANKS = [[1, '🪵', 'Recruta'], [10, '🛡️', 'Guerreiro'], [20, '⚔️', 'Veterano'], [30, '🔥', 'Elite'], [40, '👑', 'Lenda']];
const XP = { task: 10, water: 10, study: 40, waterGoal: 20, set: 5, workout: 50, record: 75, perfect: 100, body: 30,
  bill: 20, plan: 150, debt: 500, esp: 40, mission: 50, missionsAll: 100, bossWeek: 200, bossBig: 1000, sleep: 20, spendLog: 5, coin: 30 };
const XP_RULES = [
  ['Tarefa da rotina', `+${XP.task}`], ['Garrafa d’água (1 L)', `+${XP.water}`], ['Meta de água do dia', `+${XP.waterGoal}`],
  ['Série do treino', `+${XP.set}`], ['Treino completo', `+${XP.workout}`], ['Recorde de carga', `+${XP.record}`],
  ['Dia 100%', `+${XP.perfect}`], ['Medir peso e cintura', `+${XP.body}`], ['Conta do mês paga', `+${XP.bill}`],
  ['Passo das finanças', `+${XP.plan}`], ['Dívida quitada', `+${XP.debt}`], ['Tarefa do plano Espanha', `+${XP.esp}`], ['Tarefa da trilha de estudo', `+${XP.study}`],
  ['Missão diária cumprida', `+${XP.mission}`], ['As 3 missões do dia', `+${XP.missionsAll}`],
  ['Chefão da semana derrotado', `+${XP.bossWeek}`], ['Chefão grande derrotado', `+${XP.bossBig}`],
  ['Dormir até 00:30', `+${XP.sleep}`], ['Gasto anotado', `+${XP.spendLog}`], ['Moeda: dia sem gasto por vontade', `+${XP.coin}`],
];
const levelOf = (xp) => Math.floor(Math.sqrt(Math.max(0, xp) / 100)) + 1;   // nível N começa em 100·(N−1)² XP
const levelStart = (n) => 100 * (n - 1) ** 2;
const attrLevelOf = (xp) => Math.floor(Math.sqrt(Math.max(0, xp) / 40)) + 1;
const attrStart = (n) => 40 * (n - 1) ** 2;
const rankOf = (lvl) => RANKS.filter(([from]) => lvl >= from).pop();
const comboOf = (streak) => Math.min(2, 1 + 0.1 * streak);
function taskAttr(title) {
  if (/treino|academia/i.test(title)) return 'forca';
  if (/água|agua|dormir|cardio|caminhada|bike/i.test(title)) return 'vigor';
  if (/espanhol|inglês|ler\b|leitura|livro|estud/i.test(title)) return 'sabedoria';
  return 'disciplina';
}
function gameStats() {
  const a = Object.fromEntries(ATTRS.map(([k]) => [k, 0]));
  const today = todayKey();
  const start = state.startDate || today;
  const keys = [...new Set([...Object.keys(state.done || {}), ...Object.keys(state.water || {}), ...Object.keys(state.sets || {}), ...Object.keys(state.notes || {}), ...Object.keys(state.sleep || {}), today])]
    .filter((k) => k >= start && k <= today).sort();
  const items = Object.fromEntries((state.items || []).map((i) => [i.id, i]));
  const best = {};
  const st = { workouts: 0, records: 0, perfect: 0, bestStreak: 0, waterDays: 0, nightDays: 0, maxKg: 0, weekFull: false, missions: 0, missionDays: 0, bossKills: 0 };
  const weekWk = {}, weekNight = {}, weekXp = {};
  const daily = {}, dayInfo = {};
  let missions = [];
  st.sleepOk = 0; st.coins = 0; st.ghostWins = 0;
  let streak = 0, combo = 1, prev = null;
  for (const k of keys) {
    // dias sem nada quebram o combo
    if (prev) { const gap = Math.round((new Date(k + 'T12:00:00') - new Date(prev + 'T12:00:00')) / 86400000); if (gap > 1) streak = 0; }
    combo = comboOf(streak);
    const d = { forca: 0, vigor: 0, disciplina: 0, sabedoria: 0, riqueza: 0 };
    for (const id of state.done[k] || []) if (items[id]) d[taskAttr(items[id].title)] += XP.task;
    const w = state.water[k] || 0;
    d.vigor += Math.min(w, state.waterGoal) * XP.water + (w >= state.waterGoal ? XP.waterGoal : 0);
    const wo = workoutFor(k);
    const cardio = /cardio/i.test(wo.title || '');
    const sets = state.sets[k] || {};
    const hasBest = wo.ex.some((ex) => best[ex[0]] != null); // antes de contar o dia, para a missão não mudar no meio dele
    const recDone = new Set();
    for (const [i, rows] of Object.entries(sets)) {
      if (String(i).endsWith('w')) continue;
      d[cardio ? 'vigor' : 'forca'] += rows.length * XP.set;
      const ex = wo.ex[+i]; if (!ex) continue;
      for (const r of rows) {
        if (r.kg == null) continue;
        if (best[ex[0]] != null && r.kg > best[ex[0]] && !recDone.has(ex[0])) { d.forca += XP.record; recDone.add(ex[0]); st.records++; }
        st.maxKg = Math.max(st.maxKg, r.kg);
        best[ex[0]] = Math.max(best[ex[0]] ?? 0, r.kg);
      }
    }
    const date = new Date(k + 'T12:00:00');
    const mon = new Date(date); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
    const wkey = dateKey(mon);
    if ((state.wk[k] || []).length >= wo.ex.length) {
      d[cardio ? 'vigor' : 'forca'] += XP.workout; st.workouts++;
      weekWk[wkey] = (weekWk[wkey] || 0) + 1;
      if (weekWk[wkey] >= 6) st.weekFull = true;
    }
    const ratio = dayRatio(date);
    if (ratio === 1) { d.disciplina += XP.perfect; st.perfect++; }
    if (w >= state.waterGoal) st.waterDays++;
    const night = itemsFor(date).filter((i) => i.period === 'noite');
    const dn = state.done[k] || [];
    const sl = (state.sleep || {})[k];
    const slept = bedOk(sl);
    if (slept) { d.vigor += XP.sleep; st.sleepOk++; }
    const nightDone = night.length && night.every((i) => dn.includes(i.id));
    if (date.getDay() >= 1 && date.getDay() <= 5 && (nightDone || slept)) { st.nightDays++; weekNight[wkey] = (weekNight[wkey] || 0) + 1; }
    // missões do dia
    const ms = dayMissions({ k, date, dow: date.getDay(), items: itemsFor(date), dn, w, wo, cardio, hasBest,
      sets: Object.entries(sets).filter(([i]) => !String(i).endsWith('w')).reduce((s, [, r]) => s + r.length, 0),
      wkDone: (state.wk[k] || []).length, recs: recDone.size, ratio: ratio || 0, note: (state.notes[k] || '').trim() });
    for (const m of ms) if (m.done) { d[m.attr] += XP.mission; st.missions++; }
    if (ms.length && ms.every((m) => m.done)) { d.disciplina += XP.missionsAll; st.missionDays++; }
    if (k === today) missions = ms;
    dayInfo[k] = { missions: ms.filter((m) => m.done).length, records: recDone.size, workout: (state.wk[k] || []).length >= wo.ex.length && wo.ex.length > 0 && !/descanso/i.test(wo.title || '') };
    let dayXp = 0;
    for (const key of Object.keys(d)) { const v = Math.round(d[key] * combo); a[key] += v; dayXp += v; }
    daily[k] = dayXp; weekXp[wkey] = (weekXp[wkey] || 0) + dayXp;
    if (k !== today || (ratio != null && ratio >= 0.8)) streak = ratio != null && ratio >= 0.8 ? streak + 1 : 0;
    st.bestStreak = Math.max(st.bestStreak, streak);
    if (k === today && ratio != null && ratio >= 0.8) streak--; // hoje ainda não conta para o combo
    prev = k;
  }
  // combo de hoje: vale a sequência até ontem
  if (prev && prev !== today) { const gap = Math.round((new Date(today + 'T12:00:00') - new Date(prev + 'T12:00:00')) / 86400000); if (gap > 1) streak = 0; }
  combo = comboOf(streak);
  // chefões da semana: cada semana vencida vale XP (a atual só quando cair)
  for (const n of Object.values(weekWk)) if (n >= BOSS_WEEK.preguica) { a.forca += XP.bossWeek; st.bossKills++; }
  for (const n of Object.values(weekNight)) if (n >= BOSS_WEEK.coruja) { a.vigor += XP.bossWeek; st.bossKills++; }
  // rival fantasma: semanas fechadas em que você fez mais XP que na anterior
  const curMon = (() => { const m = new Date(today + 'T12:00:00'); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return dateKey(m); })();
  for (const w of Object.keys(weekXp)) {
    if (w >= curMon) continue; // só semanas já fechadas
    const pm = new Date(w + 'T12:00:00'); pm.setDate(pm.getDate() - 7);
    const prevW = dateKey(pm);
    if (weekXp[prevW] != null && weekXp[w] > weekXp[prevW]) st.ghostWins++;
  }
  // trilha de tráfego pago concluída derruba o chefão Primeiro Cliente
  if (STUDY_ON && trafProgress().left === 0) { a.sabedoria += XP.bossBig; st.bossKills++; }
  if (waistNow() != null && waistNow() <= WAIST_GOAL && waistTop() > WAIST_GOAL) { a.vigor += XP.bossBig; st.bossKills++; }
  a.vigor += (state.body || []).length * XP.body;
  a.sabedoria += Object.keys(state.esp || {}).length * XP.esp;
  a.sabedoria += Object.keys(state.study || {}).length * XP.study;
  if (fin) {
    a.riqueza += Object.values(fin.paid || {}).reduce((s, ids) => s + (ids || []).length, 0) * XP.bill;
    a.riqueza += (fin.planDone || []).length * XP.plan;
    a.riqueza += (fin.debts || []).filter((x) => x.paid).length * XP.debt;
    a.riqueza += Math.floor(Number((fin.goal || {}).saved) || 0) / 10;
    if ((fin.debts || []).length && fin.debts.every((x) => x.paid)) { a.riqueza += XP.bossBig; st.bossKills++; }
    const goal = fin.goal || {};
    if (Number(goal.target) > 0 && Number(goal.saved) >= Number(goal.target)) { a.riqueza += XP.bossBig; st.bossKills++; }
    a.riqueza += (fin.spend || []).length * XP.spendLog;
    st.coins = spendCoins().length;
    a.riqueza += st.coins * XP.coin;
    st.spends = (fin.spend || []).length;
  }
  for (const k of Object.keys(a)) a[k] = Math.round(a[k]);
  const xp = Object.values(a).reduce((s, v) => s + v, 0);
  const thisWeek = (() => { const m = new Date(today + 'T12:00:00'); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return dateKey(m); })();
  return { xp, lvl: levelOf(xp), attrs: a, combo, streak, st, best, missions, daily, dayInfo, weekXp, week: { key: thisWeek, wk: weekWk[thisWeek] || 0, night: weekNight[thisWeek] || 0 } };
}
// boneco 3D cresce com o nível de Força
const bulkScale = () => { try { return Math.min(1.8, 0.6 + 0.05 * attrLevelOf(gameStats().attrs.forca)); } catch (e) { return 1; } };

const gameReady = () => !IN_CLAUDE || (dbReady && finStatus !== 'loading');
const GAME_KEY = 'minha-rotina-jogo';
let gameLast = null; // { xp, lvl } da última vez que desenhou
// O nível já visto fica salvo na conta (o celular pode apagar o armazenamento local a cada abertura).
function gameSeen() {
  if (state.seenLvl) return { lvl: state.seenLvl };
  try { return JSON.parse(localStorage.getItem(GAME_KEY) || 'null'); } catch (e) { return null; }
}
function gameSaveSeen(lvl) {
  try { localStorage.setItem(GAME_KEY, JSON.stringify({ lvl })); } catch (e) { /* sem armazenamento */ }
  if (state.seenLvl !== lvl) { state.seenLvl = lvl; save(); }
}

function xpBar(cur, from, to) {
  const pct = Math.max(0, Math.min(100, ((cur - from) / (to - from)) * 100));
  return el('div', { class: 'xp-bar' }, el('div', { style: `width:${pct}%` }));
}
function renderGameChip() {
  const box = $('#lvl-chip');
  if (!box) return;
  const g = gameStats();
  renderMissions(g);
  renderHud(g);
  renderDock(g);
  const [, icon, rank] = rankOf(g.lvl);
  [...box.children].forEach((c) => { if (!c.classList.contains('xp-pop')) c.remove(); }); // o +XP voando continua
  box.prepend(
    el('span', { class: 'lvl-top' }, el('b', {}, `Nv ${g.lvl}`), ` ${icon} ${rank}`, g.combo > 1 ? el('span', { class: 'combo' }, `🔥 ×${g.combo.toFixed(1)}`) : ''),
    xpBar(g.xp, levelStart(g.lvl), levelStart(g.lvl + 1)));
  if (!gameReady()) return;
  const seen = gameSeen();
  if (!seen) gameSaveSeen(g.lvl); // primeira vez: entra sem festa
  else if (g.lvl > seen.lvl) { gameSaveSeen(g.lvl); showLevelUp(g, seen.lvl); }
  checkTrophies(g);
  checkMissions(g);
  checkBosses(g);
  if ((state.layoutV || 0) < 8) { state.layoutV = 8; state.layout = 'jogo'; applyLayout('jogo'); save(); setTimeout(renderAll, 0); return; }
  maybeRetro();
  if (gameLast && g.xp > gameLast.xp) xpPop(g.xp - gameLast.xp);
  gameLast = { xp: g.xp, lvl: g.lvl };
}
function xpPop(n) {
  const chip = $('#lvl-chip');
  if (!chip) return;
  const p = el('span', { class: 'xp-pop', 'aria-hidden': 'true' }, `+${n} XP`);
  chip.append(p);
  setTimeout(() => p.remove(), 1200);
}
function fanfare() {
  try {
    ensureAudio(); if (!audioCtx) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, n) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'triangle'; o.frequency.value = f; o.connect(g); g.connect(audioCtx.destination);
      const t = audioCtx.currentTime + n * 0.12, len = n === 3 ? 0.6 : 0.16;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.start(t); o.stop(t + len + 0.02);
    });
  } catch (e) { /* sem som */ }
}
function showLevelUp(g, fromLvl) {
  $('#levelup')?.remove();
  const [, icon, rank] = rankOf(g.lvl);
  const newRank = fromLvl != null && rankOf(fromLvl)[2] !== rank;
  const colors = ['var(--accent)', 'var(--ok)', 'var(--hero-sun)', '#fff', 'var(--mu-s)'];
  const confetti = el('div', { class: 'confetti', 'aria-hidden': 'true' },
    ...Array.from({ length: 40 }, (_, i) => el('i', { style: `left:${(i * 37) % 100}%;background:${colors[i % colors.length]};animation-delay:${(i % 10) * 0.08}s;--dx:${((i * 53) % 60) - 30}px;--rot:${(i * 97) % 720}deg` })));
  const close = () => box.remove();
  const box = el('div', { class: 'levelup', id: 'levelup', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Subiu de nível', onclick: (e) => { if (e.target === box) close(); } },
    confetti,
    el('div', { class: 'levelup-card' },
      el('small', {}, fromLvl == null ? 'Bem-vindo ao jogo' : 'Level up!'),
      el('div', { class: 'levelup-num' }, String(g.lvl)),
      el('b', {}, `${icon} ${rank}`),
      newRank ? el('p', { class: 'levelup-rank' }, `Nova patente: ${icon} ${rank}`) : '',
      el('p', { class: 'muted small' }, fromLvl == null
        ? `Tudo o que você fez desde o primeiro dia virou XP: ${g.xp.toLocaleString('pt-BR')} XP. Cada tarefa, garrafa d’água e série daqui pra frente sobe o seu nível.`
        : `Faltam ${(levelStart(g.lvl + 1) - g.xp).toLocaleString('pt-BR')} XP para o nível ${g.lvl + 1}. Bora!`),
      el('button', { class: 'btn', type: 'button', onclick: close }, fromLvl == null ? 'Começar' : 'Bora!')));
  document.body.append(box);
  fanfare();
  try { if (navigator.vibrate) navigator.vibrate([60, 40, 120]); } catch (e) { /* sem vibração */ }
}
// ---------- Carta do jogador (estilo FIFA) e sala de troféus ----------
const ATTR_SHORT = { forca: 'FOR', vigor: 'VIG', disciplina: 'DIS', riqueza: 'RIQ', sabedoria: 'SAB' };
const TIERS = { Recruta: 'madeira', Guerreiro: 'bronze', Veterano: 'prata', Elite: 'ouro', Lenda: 'lenda' };
// nota de 40 a 99 por atributo, que sobe com o nível dele; o geral é a média
const attrRating = (xp) => Math.min(99, Math.round(38 + 3 * (Math.sqrt(Math.max(0, xp) / 40) + 1)));
let cardBody3d = null, cardFlipped = false;

function radarSvg(ratings) {
  const ns = 'http://www.w3.org/2000/svg', cx = 100, cy = 100, R = 70;
  const pt = (i, r) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
  const poly = (f) => ATTRS.map((_, i) => pt(i, f(i)).map((v) => v.toFixed(1)).join(',')).join(' ');
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 200 200'); svg.setAttribute('class', 'radar');
  const add = (tag, at) => { const n = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(at)) n.setAttribute(k, v); svg.append(n); return n; };
  [0.25, 0.5, 0.75, 1].forEach((f) => add('polygon', { points: poly(() => R * f), class: 'radar-grid' }));
  ATTRS.forEach((_, i) => { const [x, y] = pt(i, R); add('line', { x1: cx, y1: cy, x2: x, y2: y, class: 'radar-grid' }); });
  add('polygon', { points: poly((i) => (R * ratings[i]) / 99), class: 'radar-val' });
  ATTRS.forEach(([k], i) => {
    const [x, y] = pt(i, R + 18);
    const t = add('text', { x, y, class: 'radar-lbl', 'text-anchor': 'middle', 'dominant-baseline': 'middle' });
    t.textContent = `${ATTR_SHORT[k]} ${ratings[i]}`;
  });
  return svg;
}

function playerCard(g) {
  const [, icon, rank] = rankOf(g.lvl);
  const ratings = ATTRS.map(([k]) => attrRating(g.attrs[k]));
  const ovr = Math.round(ratings.reduce((s, v) => s + v, 0) / ratings.length);
  const recs = Object.entries(g.best).filter(([, kg]) => kg > 0).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const slot = el('div', { class: 'fut-3d' });
  const inner = el('div', { class: 'fut-inner' + (cardFlipped ? ' flipped' : '') },
    el('div', { class: 'fut-face fut-front' },
      el('div', { class: 'fut-shine' }),
      el('div', { class: 'fut-top' },
        el('b', { class: 'fut-ovr' }, String(ovr)),
        el('span', { class: 'fut-pos' }, icon),
        el('span', { class: 'fut-lv' }, `NV ${g.lvl}`)),
      slot,
      el('div', { class: 'fut-name' }, rank.toUpperCase()),
      el('div', { class: 'fut-stats' }, ATTRS.map(([k], i) => el('span', {}, el('b', {}, String(ratings[i])), ` ${ATTR_SHORT[k]}`))),
      el('small', { class: 'fut-hint' }, 'toque para virar')),
    el('div', { class: 'fut-face fut-back' },
      el('div', { class: 'fut-shine' }),
      el('b', { class: 'fut-back-title' }, 'Atributos'),
      radarSvg(ratings),
      el('b', { class: 'fut-back-title' }, '🏆 Recordes'),
      recs.length
        ? el('ul', { class: 'fut-recs' }, recs.map(([n, kg]) => el('li', {}, el('span', {}, n.replace(/\s*\(.*\)$/, '')), el('b', {}, `${fmtKg(kg)} kg`))))
        : el('p', { class: 'small' }, 'Registre as cargas no treino.'),
      el('small', { class: 'fut-hint' }, 'toque para virar')));
  const card = el('div', { class: 'fut', 'data-tier': TIERS[rank], role: 'button', tabindex: '0', 'aria-label': `Carta do jogador: geral ${ovr}, ${rank}, nível ${g.lvl}. Toque para virar.` }, inner);
  // inclina com o dedo e o brilho acompanha; toque rápido vira a carta
  let down = null;
  const tilt = (e) => {
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    card.style.setProperty('--rx', `${(0.5 - y) * 16}deg`); card.style.setProperty('--ry', `${(x - 0.5) * 18}deg`);
    card.style.setProperty('--sx', `${x * 100}%`); card.style.setProperty('--sy', `${y * 100}%`);
  };
  const flat = () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); };
  card.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; tilt(e); });
  card.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || down) tilt(e); });
  card.addEventListener('pointerleave', flat);
  card.addEventListener('pointercancel', () => { down = null; flat(); });
  card.addEventListener('pointerup', (e) => {
    const tap = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 10;
    down = null; flat();
    if (tap) { cardFlipped = !cardFlipped; inner.classList.toggle('flipped', cardFlipped); }
  });
  card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cardFlipped = !cardFlipped; inner.classList.toggle('flipped', cardFlipped); } });
  // boneco 3D girando dentro da carta (sem 3D, fica o emoji da patente)
  if (cardBody3d) slot.append(cardBody3d.el);
  else if (!body3dFailed && prefer3d()) {
    Promise.all([loadThree(), loadModel()]).then(([THREE, buf]) => {
      try { cardBody3d = createBody3d(THREE, buf, { view: 'progresso', spin: true }); cardBody3d.update({}, 'front'); } catch (e) { return; }
      if (slot.isConnected) slot.append(cardBody3d.el);
    }).catch(() => {});
  }
  if (!cardBody3d && (body3dFailed || !prefer3d())) slot.append(el('span', { class: 'fut-emoji' }, icon));
  return card;
}

// Conquistas: [id, ícone, nome, como ganhar, nível do troféu, (g) => [atual, meta]]
const TROPHIES = [
  ['treino-1', '🏋️', 'Primeiro treino', 'Complete um treino inteiro', 'bronze', (g) => [g.st.workouts, 1]],
  ['treino-10', '💪', '10 treinos', 'Complete 10 treinos', 'prata', (g) => [g.st.workouts, 10]],
  ['treino-50', '🦾', '50 treinos', 'Complete 50 treinos', 'ouro', (g) => [g.st.workouts, 50]],
  ['semana', '📅', 'Semana cheia', 'Complete os treinos dos 6 dias de uma semana', 'ouro', (g) => [g.st.weekFull ? 1 : 0, 1]],
  ['recorde-1', '🏆', 'Primeiro recorde', 'Passe a sua maior carga num exercício', 'bronze', (g) => [g.st.records, 1]],
  ['recorde-10', '🥇', '10 recordes', 'Bata 10 recordes de carga', 'prata', (g) => [g.st.records, 10]],
  ['kg-80', '🔩', 'Clube dos 80', 'Levante 80 kg em algum exercício', 'prata', (g) => [g.st.maxKg, 80]],
  ['kg-100', '🏗️', 'Clube dos 100', 'Levante 100 kg em algum exercício', 'ouro', (g) => [g.st.maxKg, 100]],
  ['dia-100', '✅', 'Dia perfeito', 'Feche 100% das tarefas de um dia', 'bronze', (g) => [g.st.perfect, 1]],
  ['combo-3', '🔥', 'Em chamas', '3 dias seguidos acima de 80%', 'prata', (g) => [g.st.bestStreak, 3]],
  ['combo-7', '☄️', 'Imparável', '7 dias seguidos acima de 80%', 'ouro', (g) => [g.st.bestStreak, 7]],
  ['noite', '🌙', 'Noite completa', 'Marque todas as tarefas da noite num dia de semana', 'bronze', (g) => [g.st.nightDays, 1]],
  ['noite-5', '😴', 'Dorminhoco disciplinado', 'Noite completa em 5 dias', 'prata', (g) => [g.st.nightDays, 5]],
  ['agua-1', '💧', 'Hidratado', 'Bata a meta de água num dia', 'bronze', (g) => [g.st.waterDays, 1]],
  ['agua-7', '🌊', 'Camelo ao contrário', 'Meta de água em 7 dias', 'prata', (g) => [g.st.waterDays, 7]],
  ['medida', '📏', 'Primeira medida', 'Registre peso e cintura', 'bronze', () => [(state.body || []).length, 1]],
  ['cintura-1', '📉', 'Menos 1 cm', 'Diminua 1 cm de cintura', 'prata', () => [waistDrop(), 1]],
  ['cintura-94', '🎯', 'Cintura 94', 'Chegue a 94 cm de cintura', 'ouro', () => [waistNow() && waistNow() <= 94 ? 1 : 0, 1]],
  ['divida-1', '💸', 'Primeira dívida quitada', 'Quite uma dívida', 'bronze', () => [debtsPaid(), 1]],
  ['mes-em-dia', '🧾', 'Mês em dia', 'Pague todas as contas de um mês', 'prata', () => [monthAllPaid() ? 1 : 0, 1]],
  ['nome-limpo', '🧼', 'Nome limpo', 'Quite todas as dívidas', 'ouro', () => [debtsPaid(), Math.max(1, ((fin && fin.debts) || []).length)]],
  ['reserva', '🏦', 'Reserva iniciada', 'Faça o primeiro depósito na Reserva', 'bronze', () => [Number(((fin || {}).goal || {}).saved) > 0 ? 1 : 0, 1]],
  ['estudo-10', '📚', 'Estudioso', 'Conclua 10 tarefas de estudo', 'prata', () => [Object.keys(state.study || {}).length, 10]],
  ['espanha-10', '🇪🇸', 'Rumo à Espanha', 'Conclua 10 tarefas do plano Espanha', 'prata', () => [Object.keys(state.esp || {}).length, 10]],
  ['missao-dia', '🎯', 'Dia de herói', 'Cumpra as 3 missões de um dia', 'bronze', (g) => [g.st.missionDays, 1]],
  ['missao-50', '🗡️', 'Caçador de missões', 'Cumpra 50 missões', 'prata', (g) => [g.st.missions, 50]],
  ['chefe-1', '💀', 'Matador de chefão', 'Derrote um chefão', 'bronze', (g) => [g.st.bossKills, 1]],
  ['chefe-10', '⚰️', 'Exterminador', 'Derrote 10 chefões', 'ouro', (g) => [g.st.bossKills, 10]],
  ['sono-5', '😴', 'Sono de atleta', 'Durma até 00:30 em 5 noites', 'prata', (g) => [g.st.sleepOk, 5]],
  ['sono-20', '🌌', 'Relógio ajustado', 'Durma até 00:30 em 20 noites', 'ouro', (g) => [g.st.sleepOk, 20]],
  ['gasto-30', '🧾', 'Contador', 'Anote 30 gastos', 'bronze', (g) => [g.st.spends || 0, 30]],
  ['moeda-7', '🪙', 'Cofrinho', 'Junte 7 moedas (dias sem gasto por vontade)', 'prata', (g) => [g.st.coins, 7]],
  ['moeda-30', '💰', 'Tio Patinhas', 'Junte 30 moedas', 'ouro', (g) => [g.st.coins, 30]],
  ['fantasma', '👻', 'Caça-fantasma', 'Feche uma semana com mais XP que a anterior', 'prata', (g) => [g.st.ghostWins, 1]],
  ['guerreiro', '🛡️', 'Guerreiro', 'Chegue ao nível 10', 'bronze', (g) => [g.lvl, 10]],
  ['veterano', '⚔️', 'Veterano', 'Chegue ao nível 20', 'prata', (g) => [g.lvl, 20]],
  ['elite', '🔥', 'Elite', 'Chegue ao nível 30', 'ouro', (g) => [g.lvl, 30]],
  ['lenda', '👑', 'Lenda', 'Chegue ao nível 40', 'lenda', (g) => [g.lvl, 40]],
];
function waistNow() { const b = [...(state.body || [])].filter((x) => x.cm).sort((x, y) => x.d.localeCompare(y.d)); return b.length ? +b[b.length - 1].cm : null; }
function waistDrop() { const b = [...(state.body || [])].filter((x) => x.cm).sort((x, y) => x.d.localeCompare(y.d)); return b.length ? Math.max(0, Math.max(...b.map((x) => +x.cm)) - +b[b.length - 1].cm) : 0; }
function debtsPaid() { return ((fin && fin.debts) || []).filter((x) => x.paid).length; }
function monthAllPaid() {
  if (!fin || !(fin.bills || []).length) return false;
  const ids = fin.bills.map((b) => b.id);
  return Object.values(fin.paid || {}).some((list) => ids.every((id) => (list || []).includes(id)));
}
function trophyList(g) {
  return TROPHIES.map(([id, icon, name, desc, tier, fn]) => {
    let cur = 0, max = 1;
    try { [cur, max] = fn(g); } catch (e) { /* sem dado ainda */ }
    return { id, icon, name, desc, tier, cur: Math.min(cur, max), max, got: cur >= max };
  });
}
const TROPHY_KEY = 'minha-rotina-trofeus';
function checkTrophies(g) {
  let seen = null;
  try { seen = JSON.parse(localStorage.getItem(TROPHY_KEY) || 'null'); } catch (e) { /* sem armazenamento */ }
  const got = trophyList(g).filter((t) => t.got);
  try { localStorage.setItem(TROPHY_KEY, JSON.stringify(got.map((t) => t.id))); } catch (e) { /* sem armazenamento */ }
  if (!seen) return; // primeira vez: os troféus que já tinha entram sem festa
  got.filter((t) => !seen.includes(t.id)).forEach((t, n) => setTimeout(() => trophyBanner(t), 600 + n * 3200));
}
function trophyBanner(t) { gameBanner(t.icon, t.tier, 'Troféu desbloqueado!', t.name); }
let trophyOpen = null;
function trophyRoom(g) {
  const list = trophyList(g);
  const got = list.filter((t) => t.got).length;
  const detail = el('div', { class: 'trophy-detail', hidden: true });
  const showDetail = (t) => {
    trophyOpen = t.id;
    detail.hidden = false; detail.innerHTML = '';
    detail.append(
      el('span', { class: `medal sm t-${t.got ? t.tier : 'locked'}` }, t.got ? t.icon : '🔒'),
      el('div', {}, el('b', {}, t.got ? t.name : '🔒 Bloqueado'), el('p', { class: 'small' }, t.desc),
        t.got ? el('small', { class: 'trophy-tier' }, `Troféu de ${t.tier}`) : el('div', {}, xpBar(t.cur, 0, t.max), el('small', { class: 'muted' }, `${fmtKg(t.cur)} de ${fmtKg(t.max)}`))));
  };
  const grid = el('div', { class: 'trophies' }, list.map((t) => {
    const m = el('button', { type: 'button', class: `trophy${t.got ? ' got' : ''}`, 'aria-label': t.got ? t.name : `Bloqueado: ${t.desc}` },
      el('span', { class: `medal t-${t.got ? t.tier : 'locked'}` }, t.got ? t.icon : '🔒'),
      el('small', {}, t.got ? t.name : '???'));
    m.addEventListener('click', () => {
      const md = m.querySelector('.medal');
      md.classList.remove('spin'); void md.offsetWidth; md.classList.add('spin');
      showDetail(t);
    });
    return m;
  }));
  const open = list.find((t) => t.id === trophyOpen);
  if (open) showDetail(open);
  return el('div', { class: 'card trophy-room' },
    el('div', { class: 'card-head' }, el('h2', {}, '🏅 Sala de troféus'), el('span', { class: 'muted small' }, `${got} de ${list.length}`)),
    el('div', { class: 'fin-bar' }, el('div', { style: `width:${(got / list.length) * 100}%` })),
    grid, detail);
}

// ---------- Missões diárias ----------
// [id, ícone, texto, atributo, vale hoje? (c), progresso (c) => [atual, meta]]
const periodItems = (c, p) => c.items.filter((i) => i.period === p);
const periodDone = (c, p) => { const g = periodItems(c, p); return [g.filter((i) => c.dn.includes(i.id)).length, g.length]; };
const isTraining = (c) => c.wo.ex.length > 0 && !/descanso/i.test(c.wo.title || '');
const MISSIONS_V2 = '2026-12-18'; // missões novas só a partir daqui: os dias antigos mantêm as missões que tiveram
const MISSIONS = [
  ['agua', '💧', 'Bater a meta de água', 'vigor', () => true, (c) => [Math.min(c.w, state.waterGoal), state.waterGoal]],
  ['manha', '🌅', 'Fechar todas as tarefas da manhã', 'disciplina', (c) => periodItems(c, 'manha').length > 1, (c) => periodDone(c, 'manha')],
  ['tarde', '☀️', 'Fechar todas as tarefas da tarde', 'disciplina', (c) => periodItems(c, 'tarde').length > 1, (c) => periodDone(c, 'tarde')],
  ['noite', '🌙', 'Fechar todas as tarefas da noite', 'vigor', (c) => periodItems(c, 'noite').length > 1, (c) => periodDone(c, 'noite')],
  ['treino', '🏋️', 'Completar o treino do dia', 'forca', isTraining, (c) => [Math.min(c.wkDone, c.wo.ex.length), c.wo.ex.length]],
  ['series', '💪', 'Registrar 12 séries com carga', 'forca', (c) => isTraining(c) && !c.cardio, (c) => [Math.min(c.sets, 12), 12]],
  ['recorde', '🏆', 'Bater um recorde de carga', 'forca', (c) => isTraining(c) && !c.cardio && c.hasBest, (c) => [Math.min(c.recs, 1), 1]],
  ['dia80', '📈', 'Fechar 80% do dia', 'disciplina', (c) => c.items.length > 0, (c) => [Math.min(80, Math.round(c.ratio * 100)), 80]],
  ['nota', '📝', 'Escrever a nota do dia', 'sabedoria', () => true, (c) => [c.note ? 1 : 0, 1]],
  ['dormir', '😴', 'Deitar até 00:30 (marque "Fui dormir")', 'vigor', (c) => c.k >= MISSIONS_V2, (c) => [bedOk((state.sleep || {})[c.k]) ? 1 : 0, 1]],
  ['gastos', '💸', 'Anotar os gastos do dia (ou "não gastei")', 'riqueza', (c) => c.k >= MISSIONS_V2, (c) => [fin && (spendOn(c.k).length || (fin.noSpend || {})[c.k]) ? 1 : 0, 1]],
  ['mente', '📚', 'Fazer uma tarefa de estudo ou idioma', 'sabedoria', (c) => c.items.some((i) => taskAttr(i.title) === 'sabedoria'),
    (c) => [Math.min(1, c.items.filter((i) => taskAttr(i.title) === 'sabedoria' && c.dn.includes(i.id)).length), 1]],
];
function seeded(str) { // número pseudoaleatório fixo para cada dia
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}
function dayMissions(c) {
  const pool = MISSIONS.filter((m) => { try { return m[4](c); } catch (e) { return false; } });
  const rnd = seeded('missao-' + c.k);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  // no máximo uma de treino por dia, para não depender só da academia
  const pick = [];
  for (const m of pool) {
    if (pick.length === 3) break;
    if (['treino', 'series', 'recorde'].includes(m[0]) && pick.some((p) => ['treino', 'series', 'recorde'].includes(p[0]))) continue;
    pick.push(m);
  }
  return pick.map(([id, icon, text, attr, , prog]) => {
    let cur = 0, max = 1;
    try { [cur, max] = prog(c); } catch (e) { /* sem dado */ }
    return { id, icon, text, attr: id === 'treino' && c.cardio ? 'vigor' : attr, cur, max, done: max > 0 && cur >= max };
  });
}
function renderMissions(g) {
  const box = $('#missions');
  if (!box) return;
  g = g || gameStats();
  const ms = g.missions || [];
  box.innerHTML = '';
  if (!ms.length) return;
  const n = ms.filter((m) => m.done).length;
  const all = n === ms.length;
  box.append(el('div', { class: 'card missions' + (all ? ' all' : '') },
    el('div', { class: 'card-head' }, el('h2', {}, '🎯 Missões de hoje'), el('span', { class: 'pc' + (all ? ' full' : '') }, `${n}/${ms.length}`)),
    el('ul', { class: 'mission-list' }, ms.map((m) => el('li', { class: 'mission' + (m.done ? ' done' : '') },
      el('span', { class: 'mission-ic' }, m.done ? '✓' : m.icon),
      el('span', { class: 'mission-txt' }, el('b', {}, m.text),
        m.done ? el('small', {}, 'Cumprida!') : el('small', {}, m.id === 'dia80' ? `${m.cur}% de 80%` : `${m.cur} de ${m.max}`),
        m.done ? '' : xpBar(m.cur, 0, m.max)),
      el('span', { class: 'mission-xp' }, `+${XP.mission}`)))),
    el('p', { class: 'muted small' }, all ? `Dia de herói: +${XP.missionsAll} XP de bônus. Novas missões amanhã.` : `Cumpra as 3 para ganhar +${XP.missionsAll} XP de bônus. Missões novas todo dia.`)));
}
const MISSION_KEY = 'minha-rotina-missoes';
function checkMissions(g) {
  const k = todayKey();
  const done = (g.missions || []).filter((m) => m.done).map((m) => m.id);
  let seen = null;
  try { seen = JSON.parse(localStorage.getItem(MISSION_KEY) || 'null'); } catch (e) { /* sem armazenamento */ }
  try { localStorage.setItem(MISSION_KEY, JSON.stringify({ k, done })); } catch (e) { /* sem armazenamento */ }
  if (!seen || seen.k !== k) return; // dia novo ou primeira vez: sem festa
  const fresh = g.missions.filter((m) => m.done && !seen.done.includes(m.id));
  fresh.forEach((m, n) => setTimeout(() => gameBanner(m.icon, 'mission', 'Missão cumprida! +' + XP.mission + ' XP', m.text, 'hoje'), 400 + n * 3200));
  if (fresh.length && done.length === g.missions.length) setTimeout(() => gameBanner('🎯', 'mission', `Todas as missões! +${XP.missionsAll} XP`, 'Dia de herói', 'hoje'), 400 + fresh.length * 3200);
}
function gameBanner(icon, tier, label, title, view) {
  const b = el('div', { class: 'trophy-banner', role: 'status', onclick: () => { b.remove(); show(view || 'progresso'); } },
    el('span', { class: `medal sm t-${tier}` }, icon),
    el('span', {}, el('small', {}, label), el('b', {}, title)));
  document.querySelectorAll('.trophy-banner').forEach((x) => x.remove());
  document.body.append(b);
  fanfare();
  setTimeout(() => b.remove(), 3000);
}

// ---------- Chefões ----------
const BOSS_WEEK = { preguica: 6, coruja: 5 };
const WAIST_GOAL = 94;
function waistTop() { const b = (state.body || []).filter((x) => x.cm); return b.length ? Math.max(...b.map((x) => +x.cm)) : null; }
function bossList(g) {
  const list = [];
  list.push({ id: 'preguica', icon: '🦥', name: 'Preguiça da Semana', weekly: true, how: 'Cada treino completo tira 1 de vida. Volta toda segunda.',
    max: BOSS_WEEK.preguica, hp: Math.max(0, BOSS_WEEK.preguica - g.week.wk), unit: 'treino', reward: `+${XP.bossWeek} XP em Força` });
  list.push({ id: 'coruja', icon: '🦉', name: 'Coruja da Madrugada', weekly: true, how: 'Cada noite (seg a sex) dormindo até 00:30 ou com as tarefas da noite marcadas tira 1 de vida. Volta toda segunda.',
    max: BOSS_WEEK.coruja, hp: Math.max(0, BOSS_WEEK.coruja - g.week.night), unit: 'noite', reward: `+${XP.bossWeek} XP em Vigor` });
  const debts = (fin && fin.debts) || [];
  if (debts.length) {
    const val = (x) => Number(x.offer || x.original) || 0;
    const max = debts.reduce((s, x) => s + val(x), 0);
    list.push({ id: 'dragao', icon: '🐉', name: 'Dragão das Dívidas', how: 'Cada dívida quitada é um golpe. A vida dele é o que falta pagar.',
      max: max || debts.length, hp: max ? debts.filter((x) => !x.paid).reduce((s, x) => s + val(x), 0) : debts.filter((x) => !x.paid).length, unit: max ? 'brl' : 'dívida', reward: `+${XP.bossBig} XP em Riqueza` });
  }
  const top = waistTop(), now = waistNow();
  if (top != null && top > WAIST_GOAL) {
    list.push({ id: 'barrigao', icon: '🐷', name: 'Barrigão', how: `A vida dele é a cintura acima de ${WAIST_GOAL} cm. Meça todo domingo.`,
      max: top - WAIST_GOAL, hp: Math.max(0, Math.round((now - WAIST_GOAL) * 10) / 10), unit: 'cm', reward: `+${XP.bossBig} XP em Vigor` });
  }
  if (STUDY_ON) {
    const tp = trafProgress();
    if (tp.total) list.push({ id: 'cliente', icon: '🧑‍💼', name: 'Primeiro Cliente', how: 'Cada tarefa da trilha de tráfego pago (aba Estudo) é um golpe.',
      max: tp.total, hp: tp.left, unit: 'tarefa', reward: `+${XP.bossBig} XP em Sabedoria` });
  }
  const goal = (fin && fin.goal) || {};
  if (Number(goal.target) > 0) {
    list.push({ id: 'reserva', icon: '🏦', name: 'Guardião da Reserva', how: 'Cada depósito na reserva é um golpe.',
      max: Number(goal.target), hp: Math.max(0, Number(goal.target) - (Number(goal.saved) || 0)), unit: 'brl', reward: `+${XP.bossBig} XP em Riqueza` });
  }
  return list.map((b) => ({ ...b, dead: b.hp <= 0, key: b.weekly ? `${b.id}:${g.week.key}` : b.id }));
}
const hpText = (b, v) => b.unit === 'brl' ? brl(v) : b.unit === 'cm' ? `${fmtKg(v)} cm` : `${fmtKg(v)} ${b.unit}${v === 1 ? '' : 's'}`;
const BOSS_HP_KEY = 'minha-rotina-chefes', BOSS_KILL_KEY = 'minha-rotina-chefes-mortos';
function checkBosses(g) {
  const dead = bossList(g).filter((b) => b.dead);
  let seen = null;
  try { seen = JSON.parse(localStorage.getItem(BOSS_KILL_KEY) || 'null'); } catch (e) { /* sem armazenamento */ }
  const keep = [...new Set([...(seen || []), ...dead.map((b) => b.key)])].slice(-60);
  try { localStorage.setItem(BOSS_KILL_KEY, JSON.stringify(keep)); } catch (e) { /* sem armazenamento */ }
  if (!seen) return;
  dead.filter((b) => !seen.includes(b.key)).forEach((b, n) => setTimeout(() => { gameBanner('💀', 'boss', `Chefão no chão! ${b.reward}`, `${b.name}: dê o golpe final na Arena`, 'arena'); }, 900 + n * 3200));
}
function bossCard(g) {
  const list = bossList(g);
  let prev = {};
  try { prev = JSON.parse(localStorage.getItem(BOSS_HP_KEY) || '{}') || {}; } catch (e) { /* sem armazenamento */ }
  const now = {};
  const rows = list.map((b) => {
    now[b.key] = b.hp;
    const before = prev[b.key];
    const hit = before != null && b.hp < before;
    const face = el('span', { class: 'boss-face' + (hit ? ' hit' : '') }, b.icon);
    const pct = b.max ? Math.max(0, Math.min(100, (b.hp / b.max) * 100)) : 0;
    const bar = el('div', { class: 'hp-bar' }, el('div', { class: 'hp-lost', style: `width:${hit ? Math.min(100, (before / b.max) * 100) : pct}%` }), el('div', { class: 'hp-fill', style: `width:${hit ? Math.min(100, (before / b.max) * 100) : pct}%` }));
    if (hit) requestAnimationFrame(() => requestAnimationFrame(() => { bar.lastChild.style.width = pct + '%'; setTimeout(() => { bar.firstChild.style.width = pct + '%'; }, 450); }));
    return el('li', { class: 'boss' + (b.dead ? ' dead' : '') },
      el('div', { class: 'boss-avatar' }, face, b.dead ? el('span', { class: 'boss-ko' }, 'K.O.') : '', hit ? el('span', { class: 'boss-dmg', 'aria-hidden': 'true' }, `-${hpText(b, Math.round((before - b.hp) * 100) / 100)}`) : ''),
      el('div', { class: 'boss-info' },
        el('div', { class: 'attr-top' }, el('b', {}, b.name), b.weekly ? el('span', { class: 'boss-tag' }, 'semanal') : el('span', { class: 'boss-tag big' }, 'chefão')),
        bar,
        el('small', {}, b.dead ? (b.weekly ? `Derrotado! ${b.reward}. Volta segunda com vida cheia.` : `Derrotado! ${b.reward}.`) : `Vida: ${hpText(b, b.hp)}`),
        el('small', { class: 'muted' }, b.dead ? '' : `${b.how} Recompensa: ${b.reward}.`)));
  });
  if (currentView === 'progresso') { try { localStorage.setItem(BOSS_HP_KEY, JSON.stringify(now)); } catch (e) { /* sem armazenamento */ } }
  const kills = list.filter((b) => b.dead).length;
  return el('div', { class: 'card bosses' },
    el('div', { class: 'card-head' }, el('h2', {}, '👹 Chefões'), el('span', { class: 'muted small' }, `${g.st.bossKills} derrotado${g.st.bossKills === 1 ? '' : 's'} no total`)),
    el('ul', { class: 'boss-list' }, rows),
    el('button', { class: 'btn', type: 'button', style: 'width:100%;margin-top:6px', onclick: () => show('arena') }, '⚔️ Lutar na Arena'),
    kills === list.length ? el('p', { class: 'small' }, 'Todos no chão. Segunda os da semana voltam.') : '');
}

function renderGame() {
  const box = $('#game');
  if (!box) return;
  const g = gameStats();
  const next = RANKS.find(([from]) => from > g.lvl);
  box.innerHTML = '';
  box.append(
    el('div', { class: 'fut-stage' }, playerCard(g)),
    el('button', { class: 'btn retro-btn', type: 'button', onclick: () => showRetro(retroMonday()) }, '🎬 Retrospectiva da semana'),
    bossCard(g),
    sleepBoard(),
    el('div', { class: 'card game-card' },
      el('div', { class: 'attr-top' }, el('b', {}, `Nível ${g.lvl}`), el('span', { class: 'muted small' }, `${g.xp.toLocaleString('pt-BR')} XP`)),
      xpBar(g.xp, levelStart(g.lvl), levelStart(g.lvl + 1)),
      el('p', { class: 'muted small' }, `Faltam ${(levelStart(g.lvl + 1) - g.xp).toLocaleString('pt-BR')} XP para o nível ${g.lvl + 1}.` + (next ? ` Próxima patente: ${next[1]} ${next[2]} no nível ${next[0]}.` : '')),
      el('p', { class: 'game-combo' }, g.combo > 1
        ? `🔥 Combo ×${g.combo.toFixed(1)}: ${g.streak} dia(s) seguidos acima de 80%. Todo XP de hoje vale mais. Falhou um dia, volta para ×1.`
        : '🔥 Combo ×1. Feche 80% do dia para o XP de amanhã valer ×1,1, e vai subindo até ×2.'),
      el('div', { class: 'attrs' }, ATTRS.map(([k, ic, name, sub]) => {
        const xp = g.attrs[k], lv = attrLevelOf(xp);
        return el('div', { class: 'attr' },
          el('div', { class: 'attr-top' }, el('span', {}, `${ic} ${name}`), el('b', {}, `${attrRating(xp)} · Nv ${lv}`)),
          xpBar(xp, attrStart(lv), attrStart(lv + 1)),
          el('small', {}, `${xp.toLocaleString('pt-BR')} XP · ${sub}`));
      })),
      el('p', { class: 'muted small' }, 'O boneco 3D cresce com o seu nível de Força.'),
      el('details', { class: 'game-rules' }, el('summary', {}, 'Como ganhar XP'),
        el('ul', { class: 'fin-lines' }, XP_RULES.map(([t, v]) => el('li', {}, el('span', {}, t), el('b', {}, v)))))),
    trophyRoom(g));
}

// ---------- Placar de sono ----------
// A noite pertence ao dia em que ela começa: deitar 00:20 de terça conta como a noite de segunda.
const SLEEP_LIMIT = 24 * 60 + 30; // 00:30
const hm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
function nightKey(now = new Date()) { const d = new Date(now); if (d.getHours() < 12) d.setDate(d.getDate() - 1); return dateKey(d); }
function bedMin(t) { const [h, m] = String(t).split(':').map(Number); return (h < 12 ? h + 24 : h) * 60 + (m || 0); }
function bedOk(s) { return !!(s && s.bed && bedMin(s.bed) <= SLEEP_LIMIT); }
function sleepHours(s) {
  if (!s || !s.bed || !s.wake) return null;
  const [wh, wm] = s.wake.split(':').map(Number);
  const h = ((wh + 24) * 60 + wm - bedMin(s.bed)) / 60;
  return h > 0 && h < 16 ? h : null;
}
const fmtH = (h) => `${Math.floor(h)}h${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
function logSleep(kind, time) {
  const k = nightKey();
  state.sleep = state.sleep || {};
  state.sleep[k] = { ...(state.sleep[k] || {}), [kind]: time || hm(new Date()) };
  save(); renderAll();
  if (kind === 'bed') {
    const ok = bedOk(state.sleep[k]);
    fxBurst(lastPt.x, lastPt.y, 12, ok ? ['#a5b4fc', '#fde68a', '#fff'] : ['#94a3b8']);
    if (ok) { fxFly(`+${XP.sleep} XP`, lastPt.x, lastPt.y); sfx('tick'); toast('Boa noite! 🦉 A Coruja levou um golpe.'); }
    else toast('Anotado. Passou de 00:30: hoje a Coruja escapou.');
  } else { const h = sleepHours(state.sleep[k]); toast(h ? `Bom dia! Você dormiu ${fmtH(h)} ☀️` : 'Bom dia! ☀️'); sfx('pop'); }
}
function sleepCard() {
  const now = new Date(), H = now.getHours();
  const k = nightKey(now);
  const s = (state.sleep || {})[k] || {};
  const timeIn = (kind, val) => {
    const i = el('input', { type: 'time', value: val || '', 'aria-label': kind === 'bed' ? 'Hora que deitou' : 'Hora que acordou', class: 'sleep-time' });
    i.addEventListener('change', () => { if (i.value) logSleep(kind, i.value); });
    return i;
  };
  if (H >= 18 || H < 4) {
    if (s.bed) return el('div', { class: 'card sleep-card' + (bedOk(s) ? ' ok' : '') }, el('div', { class: 'sleep-row' },
      el('span', { class: 'sleep-ic' }, bedOk(s) ? '😴' : '🦉'),
      el('span', { class: 'grow' }, el('b', {}, `Deitou às ${s.bed}`), el('small', {}, bedOk(s) ? 'Dentro da meta. Boa noite!' : 'Depois de 00:30. Amanhã a gente pega ela.')),
      timeIn('bed', s.bed)));
    const left = SLEEP_LIMIT - bedMin(hm(now));
    return el('div', { class: 'card sleep-card night' },
      el('div', { class: 'sleep-row' }, el('span', { class: 'sleep-ic' }, '🌙'),
        el('span', { class: 'grow' }, el('b', {}, 'Hora de dormir'),
          el('small', {}, left > 0 ? `Faltam ${left >= 60 ? `${Math.floor(left / 60)}h${String(left % 60).padStart(2, '0')}` : `${left} min`} pra 00:30. Deitar até lá dá +${XP.sleep} XP e um golpe na Coruja.` : 'Já passou de 00:30, mas marca mesmo assim: o placar é seu.'))),
      el('button', { class: 'btn', type: 'button', style: 'width:100%', onclick: () => logSleep('bed') }, '😴 Fui dormir agora'));
  }
  if (H < 14) {
    const h = sleepHours(s);
    if (!s.bed && !s.wake) return el('div', { class: 'card sleep-card' }, el('div', { class: 'sleep-row' }, el('span', { class: 'sleep-ic' }, '☀️'),
      el('span', { class: 'grow' }, el('b', {}, 'Que horas você deitou ontem?'), el('small', {}, 'Esqueceu de marcar? Coloca aqui.')), timeIn('bed', '')));
    return el('div', { class: 'card sleep-card' + (bedOk(s) ? ' ok' : '') }, el('div', { class: 'sleep-row' },
      el('span', { class: 'sleep-ic' }, '☀️'),
      el('span', { class: 'grow' }, el('b', {}, h ? `Você dormiu ${fmtH(h)}` : s.bed ? `Deitou às ${s.bed}` : 'Bom dia!'),
        el('small', {}, s.wake ? `Acordou às ${s.wake}` : 'Marque quando levantar pra ver quantas horas dormiu.')),
      s.wake ? timeIn('wake', s.wake) : el('button', { class: 'btn', type: 'button', onclick: () => logSleep('wake') }, 'Acordei')));
  }
  return null;
}
function sleepBoard() {
  const days = Array.from({ length: 7 }, (_, i) => daysAgo(7 - i));
  const rows = days.map((d) => { const k = dateKey(d); const s = (state.sleep || {})[k]; return { d, s, h: sleepHours(s), ok: bedOk(s) }; });
  const hs = rows.filter((r) => r.h).map((r) => r.h);
  const avg = hs.length ? hs.reduce((a, b) => a + b, 0) / hs.length : null;
  const okN = rows.filter((r) => r.ok).length;
  return el('div', { class: 'card sleep-board' },
    el('div', { class: 'card-head' }, el('h2', {}, '😴 Placar de sono'), el('span', { class: 'muted small' }, `${okN} de 7 até 00:30`)),
    el('div', { class: 'sleep-bars' }, rows.map((r) => {
      const label = r.d.toLocaleDateString('pt-BR', { weekday: 'short' }).slice(0, 3);
      const mins = r.s && r.s.bed ? bedMin(r.s.bed) : null; // 21:00 (1260) a 03:00 (1620)
      const pos = mins != null ? Math.max(0, Math.min(100, ((mins - 1260) / 360) * 100)) : null;
      return el('div', { class: 'sleep-col' + (r.ok ? ' ok' : mins != null ? ' late' : '') },
        el('div', { class: 'sleep-track' }, el('i', { class: 'sleep-goal' }), pos != null ? el('b', { style: `top:${pos}%` }, r.s.bed) : el('small', {}, '—')),
        el('small', {}, r.h ? fmtH(r.h) : ''), el('span', {}, label));
    })),
    el('p', { class: 'muted small' }, (avg ? `Média: ${fmtH(avg)} por noite. ` : '') + 'A linha é 00:30. Ponto acima dela = deitou antes. Cada noite assim (seg a sex) tira 1 de vida da Coruja.'));
}

// ---------- Rival fantasma: você contra você da semana passada ----------
function ghostRace(g) {
  const now = new Date();
  const today = new Date(todayKey() + 'T12:00:00');
  const dow = (today.getDay() + 6) % 7;
  const frac = Math.max(0, Math.min(1, (now.getHours() + now.getMinutes() / 60 - 6) / 18)); // o fantasma de hoje anda com o relógio
  let me = 0, ghost = 0;
  for (let i = 0; i <= dow; i++) {
    const a = new Date(today); a.setDate(a.getDate() - dow + i);
    const b = new Date(a); b.setDate(b.getDate() - 7);
    me += g.daily[dateKey(a)] || 0;
    ghost += (g.daily[dateKey(b)] || 0) * (i === dow ? frac : 1);
  }
  return { me: Math.round(me), ghost: Math.round(ghost), dow };
}
function ghostCard(g) {
  const r = ghostRace(g);
  if (!r.ghost && !r.me) return null;
  const max = Math.max(r.me, r.ghost, 1);
  const lead = r.me - r.ghost;
  const DAYS = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
  return el('div', { class: 'card ghost-card' + (lead >= 0 ? ' win' : ' lose') },
    el('div', { class: 'card-head' }, el('h2', {}, '👻 Rival fantasma'), el('span', { class: 'muted small' }, `seg até ${DAYS[r.dow]}, no mesmo horário`)),
    el('div', { class: 'race' },
      el('div', { class: 'lane me' }, el('span', { class: 'lane-name' }, 'Você'), el('div', { class: 'lane-track' }, el('i', { style: `width:${(r.me / max) * 100}%` }), el('span', { class: 'runner', style: `left:${(r.me / max) * 100}%` }, '🏃')), el('b', {}, r.me.toLocaleString('pt-BR'))),
      el('div', { class: 'lane ghost' }, el('span', { class: 'lane-name' }, 'Você de 7 dias atrás'), el('div', { class: 'lane-track' }, el('i', { style: `width:${(r.ghost / max) * 100}%` }), el('span', { class: 'runner', style: `left:${(r.ghost / max) * 100}%` }, '👻')), el('b', {}, r.ghost.toLocaleString('pt-BR')))),
    el('p', { class: 'small' }, lead >= 0 ? `Você está ${lead.toLocaleString('pt-BR')} XP na frente. Não deixa ele encostar!` : `O fantasma está ${(-lead).toLocaleString('pt-BR')} XP na frente. Uma tarefa vale +${XP.task}, uma missão +${XP.mission}.`));
}

// ---------- Trilha de renda extra como chefão ----------
function trafProgress() {
  try {
    const total = TRAFEGO.reduce((a, w) => a + w.k.length, 0);
    const done = TRAFEGO.reduce((a, _, w) => a + trackWeekDone(TRAFEGO, state.study || {}, trafKey, w), 0);
    return { total, done, left: Math.max(0, total - done) };
  } catch (e) { return { total: 0, done: 0, left: 1 }; }
}

// ---------- Gastos do dia a dia (área privada das finanças) ----------
const SPEND_CATS = [['comida', '🍔', 'Comida fora'], ['mercado', '🛒', 'Mercado'], ['transporte', '⛽', 'Transporte'], ['casa', '🏠', 'Casa e contas'],
  ['saude', '💊', 'Saúde'], ['lazer', '🎮', 'Lazer'], ['cuidados', '🧴', 'Roupa e cuidados'], ['assinatura', '📱', 'Assinaturas'], ['presente', '🎁', 'Presentes'], ['outros', '📦', 'Outros']];
const CAT = Object.fromEntries(SPEND_CATS.map(([id, ic, n]) => [id, { ic, n }]));
const PAYS = [['pix', 'Pix/débito'], ['credito', 'Crédito'], ['vale', 'Vale'], ['dinheiro', 'Dinheiro']];
const spends = () => ((fin && fin.spend) || []);
const spendOn = (k) => spends().filter((x) => x.d === k);
const sumV = (arr) => arr.reduce((s, x) => s + (+x.v || 0), 0);
function dailyAllowance() {
  const buf = fin && fin.buffer && +fin.buffer.amount ? fin.buffer : null;
  if (!buf || !buf.until) return null;
  const days = Math.max(1, Math.round((new Date(buf.until + 'T12:00:00') - new Date((buf.from || todayKey()) + 'T12:00:00')) / 86400000));
  return +buf.amount / days;
}
// moeda: dia já fechado em que você anotou (ou marcou "não gastei") e não teve gasto por vontade
function spendCoins() {
  if (!fin) return [];
  const list = spends();
  const marked = new Set([...list.map((x) => x.d), ...Object.keys(fin.noSpend || {})]);
  const today = todayKey();
  return [...marked].filter((k) => k < today && !list.some((x) => x.d === k && x.w)).sort();
}
function spendReady() {
  if (fin) return true;
  if (finRef && finStatus === 'empty') { fin = {}; return true; }
  toast(finStatus === 'loading' ? 'Carregando suas finanças, tenta de novo em instantes.' : 'As finanças só funcionam dentro da sua conta do Claude.');
  return false;
}
function openSpendSheet() {
  if (!spendReady()) return;
  $('#spend-sheet')?.remove();
  let cat = null, want = 0, pay = 'pix';
  const amt = el('input', { class: 'spend-amt', inputmode: 'decimal', placeholder: '0,00', 'aria-label': 'Valor do gasto' });
  const note = el('input', { placeholder: 'O que foi? (opcional)', 'aria-label': 'Descrição', maxlength: '60' });
  const cats = el('div', { class: 'spend-cats' });
  const drawCats = () => { cats.innerHTML = ''; SPEND_CATS.forEach(([id, ic, n]) => cats.append(el('button', { type: 'button', class: 'spend-cat' + (cat === id ? ' on' : ''), onclick: () => { cat = id; drawCats(); sfx('menu'); } }, el('span', {}, ic), el('small', {}, n)))); };
  const wantRow = el('div', { class: 'seg' });
  const drawWant = () => { wantRow.innerHTML = ''; [[0, '✅ Precisava'], [1, '😋 Foi vontade']].forEach(([v, t]) => wantRow.append(el('button', { type: 'button', class: want === v ? 'on' : '', onclick: () => { want = v; drawWant(); } }, t))); };
  const payRow = el('div', { class: 'seg small' });
  const drawPay = () => { payRow.innerHTML = ''; PAYS.forEach(([v, t]) => payRow.append(el('button', { type: 'button', class: pay === v ? 'on' : '', onclick: () => { pay = v; drawPay(); } }, t))); };
  drawCats(); drawWant(); drawPay();
  const close = () => box.remove();
  const box = el('div', { class: 'gmenu', id: 'spend-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Anotar gasto', onclick: (e) => { if (e.target === box) close(); } },
    el('form', { class: 'gmenu-sheet spend-form', onsubmit: (e) => {
      e.preventDefault();
      const v = parseMoney(amt.value);
      if (!Number.isFinite(v) || v <= 0) { toast('Digite o valor, por exemplo 12,50'); amt.focus(); return; }
      if (!cat) { toast('Escolha o tipo do gasto'); return; }
      const now = new Date();
      fin.spend = [...spends(), { id: uid(), d: todayKey(), t: hm(now), v: Math.round(v * 100) / 100, c: cat, w: want, p: pay, ...(note.value.trim() ? { n: note.value.trim().slice(0, 60) } : {}) }];
      if (fin.noSpend) delete fin.noSpend[todayKey()];
      saveFin(); close(); renderAll();
      fxBurst(lastPt.x, lastPt.y, 10, ['#4ade80', '#fde68a', '#fff']); fxFly(`+${XP.spendLog} XP`, lastPt.x, lastPt.y); sfx('pop'); buzz(15);
      const allow = dailyAllowance(), tot = sumV(spendOn(todayKey()));
      toast(allow && tot > allow ? `Anotado. Hoje já foi ${brl(tot)}, acima da folga de ${brl(allow)} por dia.` : `Anotado: ${brl(v)} ✓`);
    } },
      el('b', { class: 'gmenu-title' }, 'ANOTAR GASTO'),
      el('label', { class: 'spend-amt-wrap' }, el('span', {}, 'R$'), amt),
      cats, wantRow, payRow, note,
      el('button', { class: 'btn', type: 'submit' }, 'Salvar gasto')));
  document.body.append(box);
  setTimeout(() => amt.focus(), 60);
}
function markNoSpend() {
  if (!spendReady()) return;
  fin.noSpend = { ...(fin.noSpend || {}), [todayKey()]: true };
  saveFin(); renderAll(); sfx('tick'); toast('Dia sem gasto anotado ✓ Amanhã vira moeda 🪙');
}
function spendTodayCard() {
  if (!IN_CLAUDE && !fin) return null;
  const k = todayKey();
  const list = spendOn(k);
  const tot = sumV(list);
  const allow = fin ? dailyAllowance() : null;
  const no = fin && fin.noSpend && fin.noSpend[k];
  return el('div', { class: 'card spend-today' },
    el('div', { class: 'water-top' },
      el('b', {}, '💸 Gastos de hoje'),
      el('span', { class: 'muted small' }, list.length ? `${brl(tot)}${allow ? ` de ${brl(allow)}` : ''}` : no ? 'nada hoje 🪙' : 'nada anotado'),
      el('div', { class: 'water-btns' }, el('button', { class: 'btn', type: 'button', onclick: openSpendSheet }, '+ gasto'))),
    allow && list.length ? el('div', { class: 'fin-bar spend-bar' + (tot > allow ? ' over' : '') }, el('div', { style: `width:${Math.min(100, (tot / allow) * 100)}%` })) : null,
    el('div', { class: 'row spend-links' },
      !list.length && !no ? el('button', { class: 'undo', type: 'button', onclick: markNoSpend }, 'Hoje não gastei nada') : null,
      el('button', { class: 'undo', type: 'button', onclick: () => show('gastos') }, 'Ver análise →')));
}
const WD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
function spendStats(list) {
  const byCat = {}, byWd = Array(7).fill(0), byPart = { 'Manhã (até 12h)': 0, 'Tarde (12h–18h)': 0, 'Noite (18h–23h)': 0, 'Madrugada': 0 }, byPay = {};
  let want = 0, small = 0, smallN = 0;
  for (const x of list) {
    const v = +x.v || 0;
    byCat[x.c] = byCat[x.c] || { v: 0, n: 0 }; byCat[x.c].v += v; byCat[x.c].n++;
    byWd[new Date(x.d + 'T12:00:00').getDay()] += v;
    const h = +String(x.t || '12').slice(0, 2);
    byPart[h < 5 ? 'Madrugada' : h < 12 ? 'Manhã (até 12h)' : h < 18 ? 'Tarde (12h–18h)' : h < 23 ? 'Noite (18h–23h)' : 'Madrugada'] += v;
    byPay[x.p || 'pix'] = (byPay[x.p || 'pix'] || 0) + v;
    if (x.w) want += v;
    if (v <= 20) { small += v; smallN++; }
  }
  return { total: sumV(list), n: list.length, byCat, byWd, byPart, byPay, want, small, smallN };
}
function spendInsights(list, monthDays) {
  const s = spendStats(list);
  const out = [];
  if (s.n < 5) return ['Anote pelo menos 5 gastos pra eu começar a ler o seu estilo. Quanto mais anotar, melhor a análise.'];
  const cats = Object.entries(s.byCat).sort((a, b) => b[1].v - a[1].v);
  const [tc, tv] = cats[0];
  out.push(`${CAT[tc].ic} ${CAT[tc].n} é onde mais vai dinheiro: ${brl(tv.v)} (${Math.round((tv.v / s.total) * 100)}%) em ${tv.n} vez${tv.n > 1 ? 'es' : ''}, média de ${brl(tv.v / tv.n)}.`);
  if (s.want > 0) out.push(`😋 ${Math.round((s.want / s.total) * 100)}% foi por vontade (${brl(s.want)}). Cortar metade disso põe uns ${brl((s.want / 2) * (30 / Math.max(1, monthDays)))} por mês na reserva.`);
  if (s.smallN >= 5) out.push(`🕳️ Vazamento: ${s.smallN} gastos pequenos (até R$ 20) somam ${brl(s.small)}. É o tipo de gasto que some sem perceber.`);
  const wd = s.byWd.map((v, i) => [i, v]).sort((a, b) => b[1] - a[1])[0];
  if (wd[1] > 0) out.push(`📅 Seu dia mais caro é ${['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][wd[0]]}: ${brl(wd[1])} no período.`);
  const part = Object.entries(s.byPart).sort((a, b) => b[1] - a[1])[0];
  if (part[1] > 0) out.push(`🕐 ${part[0].replace(/ \(.*\)/, '')} é quando você mais gasta (${Math.round((part[1] / s.total) * 100)}%).`);
  const food = s.byCat.comida;
  if (food && food.n >= 4) out.push(`🍱 Comida fora ${food.n} vezes, média de ${brl(food.v / food.n)}. Trocar 3 por semana por marmita ou lanche de casa economiza uns ${brl((food.v / food.n) * 3 * 4)} por mês.`);
  if (s.byPay.credito && s.byPay.credito / s.total > 0.3) out.push(`💳 ${Math.round((s.byPay.credito / s.total) * 100)}% no crédito. Cuidado: é dinheiro do mês que vem.`);
  const allow = dailyAllowance();
  if (allow && monthDays) { const pace = s.total / monthDays; out.push(pace > allow ? `⚠️ No ritmo atual você gasta ${brl(pace)} por dia, acima da folga de ${brl(allow)}.` : `✅ Ritmo de ${brl(pace)} por dia, dentro da folga de ${brl(allow)}.`); }
  return out;
}
let aiBusy = false;
async function askSpendAI(btn, out) {
  if (aiBusy) return;
  let sample = null;
  try { sample = await window.claude.use('sample'); } catch (e) { sample = null; }
  if (!sample) { toast('A análise do Claude não está disponível aqui.'); return; }
  aiBusy = true; btn.disabled = true; out.hidden = false; out.textContent = 'Pensando…';
  const mk = monthKey();
  const list = spends().filter((x) => x.d.startsWith(mk));
  const prev = spends().filter((x) => x.d < mk + '-01' && x.d >= dateKey(daysAgo(60)));
  const st = spendStats(list);
  const data = {
    mes: mk, dias_do_mes_ate_hoje: +todayKey().slice(8, 10), folga_por_dia: dailyAllowance(),
    total: st.total, gastos: st.n, por_categoria: Object.fromEntries(Object.entries(st.byCat).map(([c, v]) => [CAT[c] ? CAT[c].n : c, { total: Math.round(v.v * 100) / 100, vezes: v.n }])),
    por_vontade: Math.round(st.want * 100) / 100, por_dia_da_semana: Object.fromEntries(st.byWd.map((v, i) => [WD[i], Math.round(v * 100) / 100])),
    por_periodo: st.byPart, por_pagamento: st.byPay, pequenos_ate_20: { total: st.small, vezes: st.smallN },
    ultimos_gastos: list.slice(-40).map((x) => ({ dia: x.d, hora: x.t, valor: x.v, tipo: CAT[x.c] ? CAT[x.c].n : x.c, vontade: !!x.w, pagamento: x.p, obs: x.n || '' })),
    total_dos_2_meses_anteriores: Math.round(sumV(prev) * 100) / 100,
  };
  const prompt = `Você é um coach financeiro direto e amigável, falando português do Brasil, para um rapaz de Manaus que está limpando o nome, montando uma reserva de emergência e quer gastar melhor. Analise os gastos do dia a dia dele (JSON abaixo, valores em reais) e responda em texto simples, sem markdown, em no máximo 170 palavras, com:\n1) O estilo de gasto dele em 2 frases (o padrão que aparece nos dados).\n2) Três ações concretas pra semana que vem, cada uma com quanto ela economiza por mês.\n3) Um desafio da semana, curto, em tom de jogo.\nUse só os números do JSON e não invente gastos.\n\n${JSON.stringify(data)}`;
  try {
    const r = await sample(prompt, { onText: ({ text }) => { out.textContent = text; } });
    out.textContent = r.text;
    fin.spendAI = { at: todayKey(), text: r.text.slice(0, 2000) };
    saveFin();
  } catch (e) {
    out.textContent = e && e.code === 'not_granted' ? 'Sem permissão para pedir a análise ao Claude.' : e && e.code === 'rate_limited' ? 'Muitos pedidos agora. Tenta de novo daqui a pouco.' : 'Não consegui analisar agora. Tenta de novo em instantes.';
  }
  aiBusy = false; btn.disabled = false;
}
function renderGastos() {
  const box = $('#gastos');
  if (!box) return;
  box.innerHTML = '';
  box.append(el('div', { class: 'arena-head' }, el('h2', {}, '💸 Gastos'), el('small', { class: 'muted' }, 'Anote cada gasto, até a bala do posto. O app lê o seu jeito de gastar.')));
  if (!fin) {
    box.append(el('div', { class: 'card empty' }, finStatus === 'loading' ? 'Carregando suas finanças…' : finStatus === 'empty' ? 'Toque em + gasto pra começar.' : 'Os gastos só aparecem dentro da sua conta do Claude.'));
    if (finStatus === 'empty') box.append(el('button', { class: 'btn', type: 'button', style: 'width:100%', onclick: openSpendSheet }, '+ Anotar gasto'));
    return;
  }
  const k = todayKey(), mk = monthKey();
  const today = spendOn(k);
  const allow = dailyAllowance();
  const del = (x) => { fin.spend = spends().filter((y) => y.id !== x.id); saveFin(); renderAll(); sfx('undo'); toast('Gasto apagado'); };
  const row = (x) => el('li', { class: 'spend-row' },
    el('span', { class: 'spend-ic' }, (CAT[x.c] || CAT.outros).ic),
    el('span', { class: 'grow' }, el('b', {}, x.n || (CAT[x.c] || CAT.outros).n), el('small', {}, `${x.t || ''}${x.w ? ' · 😋 vontade' : ''}${x.p === 'credito' ? ' · crédito' : x.p === 'vale' ? ' · vale' : ''}`)),
    el('b', {}, brl(x.v)),
    el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Apagar gasto', onclick: () => del(x) }, '×'));
  // hoje
  const tot = sumV(today);
  box.append(el('div', { class: 'card' },
    el('div', { class: 'card-head' }, el('h2', {}, 'Hoje'), el('b', { class: allow && tot > allow ? 'neg' : '' }, brl(tot))),
    allow ? el('div', { class: 'fin-bar spend-bar' + (tot > allow ? ' over' : '') }, el('div', { style: `width:${Math.min(100, (tot / allow) * 100)}%` })) : null,
    allow ? el('p', { class: 'muted small' }, tot > allow ? `Passou ${brl(tot - allow)} da folga de ${brl(allow)} por dia.` : `Ainda cabem ${brl(allow - tot)} na folga de hoje.`) : null,
    today.length ? el('ul', { class: 'spend-list' }, [...today].reverse().map(row)) : el('p', { class: 'muted small' }, fin.noSpend && fin.noSpend[k] ? 'Marcado: hoje não gastou nada 🪙' : 'Nada anotado hoje.'),
    el('div', { class: 'row' },
      el('button', { class: 'btn grow', type: 'button', onclick: openSpendSheet }, '+ Anotar gasto'),
      !today.length && !(fin.noSpend && fin.noSpend[k]) ? el('button', { class: 'btn ghost grow', type: 'button', onclick: markNoSpend }, 'Não gastei') : null)));
  // moedas
  const coins = spendCoins();
  box.append(el('div', { class: 'card coin-card' },
    el('div', { class: 'card-head' }, el('h2', {}, '🪙 Mesada do jogo'), el('b', {}, `${coins.length} moeda${coins.length === 1 ? '' : 's'}`)),
    el('p', { class: 'muted small' }, `Cada dia fechado em que você anotou tudo (ou marcou "não gastei") sem nenhum gasto por vontade vira 1 moeda: +${XP.coin} XP em Riqueza.`),
    el('div', { class: 'coins' }, Array.from({ length: 7 }, (_, i) => { const d = dateKey(daysAgo(7 - i)); return el('span', { class: coins.includes(d) ? 'on' : '', title: d }, coins.includes(d) ? '🪙' : '·'); }))));
  // semana
  const week = Array.from({ length: 7 }, (_, i) => { const d = daysAgo(6 - i); const kk = dateKey(d); return { d, v: sumV(spendOn(kk)), w: sumV(spendOn(kk).filter((x) => x.w)) }; });
  const wmax = Math.max(allow || 0, ...week.map((x) => x.v), 1);
  box.append(el('div', { class: 'card' },
    el('div', { class: 'card-head' }, el('h2', {}, 'Últimos 7 dias'), el('b', {}, brl(sumV(week.map((x) => ({ v: x.v })))))),
    el('div', { class: 'bars spend-week' }, allow ? el('i', { class: 'allow-line', style: `bottom:${(allow / wmax) * 100}%` }) : null, week.map((x) => el('div', { class: 'bar' },
      el('small', {}, x.v ? String(Math.round(x.v)) : ''),
      el('div', { class: 'fill', style: `height:${(x.v / wmax) * 100}%` }, x.w ? el('i', { style: `height:${(x.w / Math.max(x.v, 1)) * 100}%` }) : null),
      el('small', {}, WD[x.d.getDay()])))),
    el('p', { class: 'muted small' }, (allow ? 'A linha é a folga por dia. ' : '') + 'A parte rosa de cada barra é o que foi por vontade.')));
  // mês
  const month = spends().filter((x) => x.d.startsWith(mk));
  const st = spendStats(month);
  const md = +k.slice(8, 10);
  if (month.length) {
    const cats = Object.entries(st.byCat).sort((a, b) => b[1].v - a[1].v);
    box.append(el('div', { class: 'card' },
      el('div', { class: 'card-head' }, el('h2', {}, `Mês de ${new Date(k + 'T12:00:00').toLocaleDateString('pt-BR', { month: 'long' })}`), el('b', {}, brl(st.total))),
      el('div', { class: 'need-split' }, el('i', { style: `width:${((st.total - st.want) / st.total) * 100}%` }), el('b', { style: `width:${(st.want / st.total) * 100}%` })),
      el('p', { class: 'small' }, `✅ Precisava: ${brl(st.total - st.want)} · 😋 Vontade: ${brl(st.want)}`),
      el('ul', { class: 'cat-bars' }, cats.map(([c, v]) => el('li', {},
        el('span', {}, `${(CAT[c] || CAT.outros).ic} ${(CAT[c] || CAT.outros).n}`), el('b', {}, brl(v.v)),
        el('div', { class: 'track' }, el('div', { style: `width:${(v.v / cats[0][1].v) * 100}%` })))))));
  }
  // estilo
  const recent = spends().filter((x) => x.d >= dateKey(daysAgo(29)));
  const firstD = recent.length ? recent.map((x) => x.d).sort()[0] : k;
  const span = Math.max(1, Math.round((new Date(k + 'T12:00:00') - new Date(firstD + 'T12:00:00')) / 86400000) + 1);
  const aiOut = el('p', { class: 'ai-out', hidden: !fin.spendAI }, fin.spendAI ? fin.spendAI.text : '');
  const aiBtn = el('button', { class: 'btn', type: 'button', style: 'width:100%' }, fin.spendAI ? '🧠 Analisar de novo com o Claude' : '🧠 Pedir análise ao Claude');
  aiBtn.addEventListener('click', () => askSpendAI(aiBtn, aiOut));
  box.append(el('div', { class: 'card style-card' },
    el('h2', {}, '🔎 Seu estilo de gasto'),
    el('ul', { class: 'insights' }, spendInsights(recent, span).map((t) => el('li', {}, t))),
    recent.length >= 5 ? aiBtn : null,
    fin.spendAI ? el('small', { class: 'muted' }, `Última análise: ${fin.spendAI.at.split('-').reverse().join('/')}`) : null,
    aiOut,
    el('p', { class: 'muted small' }, 'Na revisão de segunda eu também leio os seus gastos e ajusto o plano.')));
  // histórico
  const past = spends().filter((x) => x.d < k && x.d >= dateKey(daysAgo(30)));
  if (past.length) {
    const byDay = {};
    past.forEach((x) => { (byDay[x.d] = byDay[x.d] || []).push(x); });
    box.append(el('details', { class: 'card fold' }, el('summary', {}, el('h2', {}, 'Histórico (30 dias)')),
      Object.keys(byDay).sort().reverse().map((d) => el('div', {},
        el('h3', { class: 'period' }, new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }), el('span', { class: 'pc' }, brl(sumV(byDay[d])))),
        el('ul', { class: 'spend-list' }, byDay[d].map(row))))));
  }
}

// ---------- Linha do tempo das dívidas ----------
function debtTimeline(debts, sobra) {
  const open = debts.filter((d) => !d.paid).sort((a, b) => (+a.offer || 0) - (+b.offer || 0));
  if (!open.length) return null;
  const pace = +fin.debtPace || (sobra > 0 ? Math.round(sobra) : 0);
  const inp = el('input', { inputmode: 'decimal', placeholder: 'R$ por mês', 'aria-label': 'Quanto por mês dá pra separar para as dívidas' });
  inp.value = fin.debtPace ? String(fin.debtPace).replace('.', ',') : '';
  const form = el('form', { class: 'row', onsubmit: (e) => { e.preventDefault(); const v = parseMoney(inp.value); if (!Number.isFinite(v) || v <= 0) { toast('Digite só o valor, por exemplo 300'); return; } fin.debtPace = v; saveFin(); renderFinance(); toast('Ritmo atualizado ✓'); } },
    inp, el('button', { class: 'btn', type: 'submit' }, 'Usar'));
  if (!pace) return el('div', { class: 'card' }, el('h2', {}, '📅 Quando o nome fica limpo'), el('p', { class: 'small' }, 'Quanto por mês dá pra separar pras dívidas?'), form);
  let acc = 0;
  const base = new Date(todayKey().slice(0, 7) + '-15T12:00:00');
  const steps = open.map((d) => { acc += +d.offer || 0; const m = Math.max(0, Math.ceil(acc / pace) - 1); const when = new Date(base); when.setMonth(when.getMonth() + m); return { d, when }; });
  const fmt = (dt) => dt.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }).replace('.', '');
  return el('div', { class: 'card debt-time' },
    el('h2', {}, '📅 Quando o nome fica limpo'),
    el('p', { class: 'small' }, `Separando ${brl(pace)} por mês${fin.debtPace ? '' : ' (a sobra do mês)'}, pagando da menor para a maior:`),
    el('ol', { class: 'timeline' }, steps.map(({ d, when }) => el('li', {}, el('b', {}, fmt(when)), el('span', {}, `${d.name} · ${brl(d.offer)}`))),
      el('li', { class: 'end' }, el('b', {}, fmt(steps[steps.length - 1].when)), el('span', {}, '🧼 Nome limpo!'))),
    el('p', { class: 'muted small' }, 'É uma estimativa: as ofertas mudam. Mude o valor por mês se der pra separar mais ou menos.'), form);
}

// ---------- Treino: recorde na hora e contagem do descanso ----------
function bestKgBefore(name) {
  let best = 0;
  for (const [k, day] of Object.entries(state.sets || {})) {
    const w = workoutFor(k);
    for (const [i, rows] of Object.entries(day)) {
      if (String(i).endsWith('w')) continue;
      const ex = w.ex[+i];
      if (ex && ex[0] === name) for (const r of rows) if (r.kg != null && r.kg > best) best = r.kg;
    }
  }
  return best;
}
function recordFlash(name, kg, prev) {
  $('#rec-flash')?.remove();
  const b = el('div', { class: 'rec-flash', id: 'rec-flash', role: 'status' },
    el('small', {}, 'NOVO RECORDE!'), el('b', {}, `${fmtKg(kg)} kg`), el('span', {}, `${name.replace(/\s*\(.*\)$/, '')} · antes ${fmtKg(prev)} kg`));
  document.body.append(b);
  fanfare(); buzz([60, 40, 120]);
  fxBurst(innerWidth / 2, innerHeight / 2, 24, ['#fbbf24', '#fde68a', '#fff', '#f97316']);
  setTimeout(() => b.remove(), 2600);
}

// ---------- Retrospectiva da semana ----------
function weekRecap(g, mon) {
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(mon + 'T12:00:00'); d.setDate(d.getDate() + i); return dateKey(d); });
  const pm = new Date(mon + 'T12:00:00'); pm.setDate(pm.getDate() - 7);
  const xp = days.reduce((s, k) => s + (g.daily[k] || 0), 0);
  const prevXp = g.weekXp[dateKey(pm)] || 0;
  const info = days.map((k) => g.dayInfo[k] || {});
  const nightsOk = days.slice(0, 5).filter((k) => bedOk((state.sleep || {})[k])).length;
  const hrs = days.map((k) => sleepHours((state.sleep || {})[k])).filter(Boolean);
  const sp = spends().filter((x) => days.includes(x.d));
  return {
    mon, xp, prevXp, workouts: info.filter((x) => x.workout).length, records: info.reduce((s, x) => s + (x.records || 0), 0),
    missions: info.reduce((s, x) => s + (x.missions || 0), 0), nightsOk, sleepAvg: hrs.length ? hrs.reduce((a, b) => a + b, 0) / hrs.length : null,
    water: days.filter((k) => (state.water[k] || 0) >= state.waterGoal).length, spend: sumV(sp), want: sumV(sp.filter((x) => x.w)), spendN: sp.length,
  };
}
function showRetro(mon) {
  const g = gameStats();
  const r = weekRecap(g, mon);
  const end = new Date(mon + 'T12:00:00'); end.setDate(end.getDate() + 6);
  const fmt = (d) => d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '');
  const slides = [
    ['🎬', 'Sua semana', `${fmt(new Date(mon + 'T12:00:00'))} a ${fmt(end)}`, 'Bora ver como foi.'],
    ['⚡', `${r.xp.toLocaleString('pt-BR')} XP`, 'ganhos na semana', r.prevXp ? (r.xp >= r.prevXp ? `👻 Você venceu o fantasma por ${(r.xp - r.prevXp).toLocaleString('pt-BR')} XP!` : `👻 O fantasma ganhou por ${(r.prevXp - r.xp).toLocaleString('pt-BR')} XP. Revanche essa semana.`) : 'Primeira semana no placar.'],
    ['🏋️', `${r.workouts} treino${r.workouts === 1 ? '' : 's'}`, r.records ? `e ${r.records} recorde${r.records > 1 ? 's' : ''} de carga 🏆` : 'completos', r.workouts >= 6 ? 'Semana cheia: a Preguiça caiu!' : `Faltaram ${Math.max(0, 6 - r.workouts)} pra derrubar a Preguiça.`],
    ['😴', `${r.nightsOk} de 5 noites`, 'dormindo até 00:30', r.sleepAvg ? `Média de ${fmtH(r.sleepAvg)} por noite.` : 'Marque "Fui dormir" pra ver suas horas de sono.'],
    ['🎯', `${r.missions} missões`, `e ${r.water} dia${r.water === 1 ? '' : 's'} com a meta de água`, r.missions >= 15 ? 'Caçador de missões!' : 'Cada missão vale +50 XP.'],
    ['💸', r.spendN ? brl(r.spend) : 'Sem gastos anotados', r.spendN ? `em ${r.spendN} gasto${r.spendN > 1 ? 's' : ''} anotado${r.spendN > 1 ? 's' : ''}` : 'na semana', r.spendN ? (r.want ? `😋 ${brl(r.want)} foi por vontade.` : 'Nenhum gasto por vontade. Respeito! 🪙') : 'Anote seus gastos pra eu ler o seu estilo.'],
    ['🔥', 'Próxima semana', 'os chefões voltam com vida cheia', 'Bora pra cima deles!'],
  ];
  $('#retro')?.remove();
  let i = 0, timer = null;
  const bars = el('div', { class: 'retro-bars' }, slides.map(() => el('i', {}, el('i'))));
  const stage = el('div', { class: 'retro-stage' });
  const close = () => { clearTimeout(timer); box.remove(); };
  const go = (n) => {
    if (n >= slides.length) { close(); return; }
    i = Math.max(0, n);
    [...bars.children].forEach((b, j) => { b.className = j < i ? 'done' : j === i ? 'now' : ''; });
    const [ic, big, sub, foot] = slides[i];
    stage.innerHTML = '';
    stage.append(el('span', { class: 'retro-ic' }, ic), el('b', { class: 'retro-big' }, big), el('span', { class: 'retro-sub' }, sub), el('p', { class: 'retro-foot' }, foot));
    sfx('menu');
    clearTimeout(timer); timer = setTimeout(() => go(i + 1), 4200);
  };
  const box = el('div', { class: 'retro', id: 'retro', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Retrospectiva da semana' },
    bars,
    el('button', { class: 'retro-x', type: 'button', 'aria-label': 'Fechar', onclick: close }, '×'),
    stage,
    el('small', { class: 'retro-hint' }, 'toque pra avançar · tira um print pra postar'));
  box.addEventListener('click', (e) => { if (e.target.closest('.retro-x')) return; go(e.clientX < innerWidth * 0.3 ? i - 1 : i + 1); });
  document.body.append(box);
  go(0);
}
function retroMonday() {
  const d = new Date(todayKey() + 'T12:00:00');
  const dow = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dow - (dow <= 1 ? 7 : 0)); // seg/ter: semana passada; depois, a semana atual
  return dateKey(d);
}

// ---------- Modo Jogo: HUD, base, arena, tela de início e efeitos ----------
const isGame = () => document.documentElement.dataset.layout === 'jogo';
const reduceMotion = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const SOUND_KEY = 'minha-rotina-som';
const soundOn = () => { try { return localStorage.getItem(SOUND_KEY) !== 'off'; } catch (e) { return true; } };
let lastPt = { x: 195, y: 300 };
document.addEventListener('pointerdown', (e) => { lastPt = { x: e.clientX, y: e.clientY }; }, true);

function fxLayer() {
  let l = document.getElementById('fx');
  if (!l) { l = el('div', { id: 'fx', 'aria-hidden': 'true' }); document.body.append(l); }
  return l;
}
function fxBurst(x, y, n = 14, cols = ['var(--accent)', 'var(--ok)', 'var(--hero-sun)', '#fff']) {
  if (reduceMotion()) return;
  const l = fxLayer();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.5, d = 38 + Math.random() * 46;
    const p = el('i', { class: 'fx-p', style: `left:${x}px;top:${y}px;background:${cols[i % cols.length]};--dx:${(Math.cos(a) * d).toFixed(0)}px;--dy:${(Math.sin(a) * d).toFixed(0)}px` });
    l.append(p); setTimeout(() => p.remove(), 800);
  }
}
function fxFly(text, x, y) {
  const l = fxLayer();
  const target = () => { const h = document.querySelector('#hud .hud-bar'); if (h) return h; const c = $('#lvl-chip'); return c && c.offsetParent ? c : null; };
  const t = target();
  const s = el('span', { class: 'fx-fly', style: `left:${x}px;top:${y}px` }, text);
  l.append(s);
  if (!t || reduceMotion() || !s.animate) { s.classList.add('fx-fade'); setTimeout(() => s.remove(), 900); return; }
  const r = t.getBoundingClientRect();
  const tx = r.left + r.width * 0.5 - x, ty = r.top + r.height / 2 - y;
  const an = s.animate([
    { transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 },
    { transform: 'translate(-50%,-160%) scale(1.25)', opacity: 1, offset: 0.25 },
    { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(.45)`, opacity: 0.85 },
  ], { duration: 950, easing: 'cubic-bezier(.5,0,.3,1)' });
  an.onfinish = () => { s.remove(); const t2 = target(); if (t2) { t2.classList.remove('gain'); void t2.offsetWidth; t2.classList.add('gain'); } };
}
function sfx(type) {
  if (!soundOn()) return;
  try {
    ensureAudio(); if (!audioCtx) return;
    const t0 = audioCtx.currentTime;
    const tone = (f, t, len, wave = 'square', vol = 0.1, f2) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = wave; o.frequency.setValueAtTime(f, t0 + t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + t + len);
      o.connect(g); g.connect(audioCtx.destination);
      g.gain.setValueAtTime(0.0001, t0 + t); g.gain.exponentialRampToValueAtTime(vol, t0 + t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + t + len);
      o.start(t0 + t); o.stop(t0 + t + len + 0.02);
    };
    const noise = (len, vol) => {
      const b = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * len), audioCtx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      const src = audioCtx.createBufferSource(), g = audioCtx.createGain(); src.buffer = b; g.gain.value = vol;
      src.connect(g); g.connect(audioCtx.destination); src.start(t0);
    };
    if (type === 'tick') { tone(880, 0, 0.07, 'square', 0.06); tone(1320, 0.06, 0.12, 'square', 0.06); }
    else if (type === 'pop') tone(320, 0, 0.16, 'sine', 0.22, 960);
    else if (type === 'undo') tone(520, 0, 0.12, 'triangle', 0.07, 260);
    else if (type === 'hit') { noise(0.14, 0.35); tone(190, 0, 0.2, 'sawtooth', 0.14, 55); }
    else if (type === 'ko') { noise(0.5, 0.3); tone(420, 0, 0.7, 'sawtooth', 0.14, 40); }
    else if (type === 'taunt') { tone(240, 0, 0.12, 'triangle', 0.09, 200); tone(190, 0.14, 0.18, 'triangle', 0.09, 150); }
    else if (type === 'menu') tone(660, 0, 0.06, 'square', 0.05);
    else if (type === 'count') tone(990, 0, 0.09, 'square', 0.12);
  } catch (e) { /* sem som */ }
}
function buzz(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* sem vibração */ } }

// HUD fixo no topo
function renderHud(g) {
  if (!isGame()) { $('#hud')?.remove(); return; }
  let hud = $('#hud');
  if (!hud) { hud = el('header', { id: 'hud', class: 'hud' }); document.body.prepend(hud); }
  const [, icon, rank] = rankOf(g.lvl);
  const pct = Math.round((dayRatio(new Date()) ?? 0) * 100);
  const w = state.water[todayKey()] || 0;
  const span = levelStart(g.lvl + 1) - levelStart(g.lvl), cur = g.xp - levelStart(g.lvl);
  const ms = g.missions || [];
  hud.innerHTML = '';
  hud.append(
    el('button', { class: 'hud-main', type: 'button', 'aria-label': `Nível ${g.lvl}, ${rank}. Abrir a carta`, onclick: () => { sfx('menu'); show('progresso'); } },
      el('span', { class: 'hud-lvl', 'data-tier': TIERS[rank] }, el('small', {}, 'NV'), el('b', {}, String(g.lvl))),
      el('span', { class: 'hud-info' },
        el('span', { class: 'hud-name' }, `${icon} ${rank.toUpperCase()}`, g.combo > 1 ? el('span', { class: 'hud-combo' }, `🔥 ×${g.combo.toFixed(1)}`) : ''),
        el('span', { class: 'hud-bar' }, el('i', { style: `width:${Math.max(2, (cur / span) * 100)}%` })),
        el('small', { class: 'hud-xp' }, `${cur.toLocaleString('pt-BR')} / ${span.toLocaleString('pt-BR')} XP`))),
    el('div', { class: 'hud-stats' },
      el('button', { type: 'button', class: 'hud-stat', 'aria-label': `Energia do dia ${pct}%`, onclick: () => show('hoje') }, el('span', {}, '⚡'), el('b', {}, `${pct}%`), el('i', { class: 'hud-mini' }, el('i', { style: `width:${pct}%` }))),
      el('button', { type: 'button', class: 'hud-stat', 'aria-label': `Água ${w} de ${state.waterGoal}`, onclick: () => { show('hoje'); setTimeout(() => $('.water-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50); } }, el('span', {}, '💧'), el('b', {}, `${w}/${state.waterGoal}`)),
      el('button', { type: 'button', class: 'hud-stat', 'aria-label': 'Gastos de hoje', onclick: () => openSpendSheet() }, el('span', {}, '💸'), el('b', {}, fin ? `${Math.round(sumV(spendOn(todayKey())))}` : '–')),
      el('button', { type: 'button', class: 'hud-stat', 'aria-label': 'Missões de hoje', onclick: () => { show('hoje'); setTimeout(() => $('#missions')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50); } }, el('span', {}, '🎯'), el('b', {}, `${ms.filter((m) => m.done).length}/${ms.length}`))));
}

// menu de jogo embaixo
const MENU_VIEWS = ['gastos', 'financas', 'espanha', 'estudo', 'dicas'];
const DOCK = [['hoje', '🏠', 'Base'], ['plano', '🏋️', 'Treino'], ['arena', '⚔️', 'Arena'], ['progresso', '🃏', 'Carta'], ['menu', '☰', 'Menu']];
function renderDock(g) {
  if (!isGame()) { $('#dock')?.remove(); return; }
  let d = $('#dock');
  if (!d) { d = el('nav', { id: 'dock', class: 'dock', 'aria-label': 'Menu do jogo' }); document.body.append(d); }
  const hits = arenaState(g).reduce((n, b) => n + b.hitsLeft, 0);
  d.innerHTML = '';
  for (const [v, ic, name] of DOCK) {
    const on = currentView === v || (v === 'menu' && MENU_VIEWS.includes(currentView));
    d.append(el('button', { type: 'button', class: 'dock-btn' + (v === 'arena' ? ' big' : '') + (on ? ' on' : ''), 'aria-current': on ? 'page' : 'false',
      onclick: () => { sfx('menu'); if (v === 'menu') openGameMenu(); else show(v); } },
      el('span', { class: 'dock-ic' }, ic), el('small', {}, name),
      v === 'arena' && hits ? el('em', { class: 'dock-badge' }, String(hits)) : ''));
  }
}
function openGameMenu() {
  $('#gmenu')?.remove();
  const close = () => box.remove();
  const go = (v) => { close(); show(v); };
  const items = [['gastos', '💸', 'Gastos', 'anotar e ver seu estilo'], ['financas', '💰', 'Finanças', 'contas, dívidas e reserva'], ['espanha', '🇪🇸', 'Espanha', 'plano da mudança'], ...(STUDY_ON ? [['estudo', '📚', 'Estudo', 'trilha de tráfego pago']] : []), ['dicas', '💡', 'Dicas', 'mercado, marmitas e lista']];
  const box = el('div', { class: 'gmenu', id: 'gmenu', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Menu', onclick: (e) => { if (e.target === box) close(); } },
    el('div', { class: 'gmenu-sheet' },
      el('b', { class: 'gmenu-title' }, 'MENU'),
      el('div', { class: 'gmenu-grid' }, items.map(([v, ic, name, sub]) => el('button', { type: 'button', class: 'gmenu-item', onclick: () => go(v) }, el('span', {}, ic), el('b', {}, name), el('small', {}, sub)))),
      el('div', { class: 'gmenu-row' },
        el('button', { type: 'button', class: 'btn ghost grow', onclick: () => { close(); show('progresso'); setTimeout(() => $('#layouts')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80); } }, '🧩 Trocar layout'),
        el('button', { type: 'button', class: 'btn ghost grow', onclick: (e) => {
          try { localStorage.setItem(SOUND_KEY, soundOn() ? 'off' : 'on'); } catch (er) { /* ignora */ }
          e.currentTarget.textContent = soundOn() ? '🔊 Som ligado' : '🔇 Som desligado'; sfx('menu');
        } }, soundOn() ? '🔊 Som ligado' : '🔇 Som desligado'))));
  document.body.append(box);
}

// Base (aba Hoje no modo jogo): o boneco 3D girando num palco
let lobbyBody3d = null;
function renderLobby() {
  const view = $('#view-hoje');
  let lob = $('#lobby');
  if (!isGame()) { lob?.remove(); return; }
  if (!lob) { lob = el('div', { id: 'lobby', class: 'lobby' }); view.prepend(lob); }
  const g = gameStats();
  const [, icon, rank] = rankOf(g.lvl);
  const start = new Date((state.startDate || todayKey()) + 'T12:00:00');
  const dayN = Math.max(1, Math.round((daysAgo(0) - start) / 86400000) + 1);
  const hits = arenaState(g).reduce((n, b) => n + b.hitsLeft, 0);
  const stage = el('div', { class: 'lobby-stage' });
  lob.innerHTML = '';
  lob.append(
    el('div', { class: 'lobby-top' }, el('span', { class: 'lobby-day' }, `DIA ${dayN}`), el('span', { class: 'lobby-date' }, $('#today-label')?.textContent || '')),
    stage,
    el('div', { class: 'lobby-plate' }, el('b', {}, `${icon} ${rank}`), el('small', {}, `Força nv ${attrLevelOf(g.attrs.forca)} · o boneco cresce com ela`)),
    el('p', { class: 'lobby-quote' }, $('#quote')?.textContent || ''),
    el('div', { class: 'lobby-actions' },
      el('button', { type: 'button', class: 'btn', onclick: () => show('arena') }, hits ? `⚔️ ${hits} golpe${hits > 1 ? 's' : ''} pronto${hits > 1 ? 's' : ''}` : '⚔️ Arena'),
      el('button', { type: 'button', class: 'btn ghost', onclick: () => show('plano') }, '🏋️ Treino de hoje')));
  if (lobbyBody3d) stage.append(lobbyBody3d.el);
  else if (!body3dFailed && prefer3d()) {
    stage.append(el('span', { class: 'lobby-emoji' }, icon));
    Promise.all([loadThree(), loadModel()]).then(([THREE, buf]) => {
      try { lobbyBody3d = createBody3d(THREE, buf, { view: 'hoje', spin: true, full: true }); lobbyBody3d.update({}, 'front'); } catch (e) { return; }
      const st = $('#lobby .lobby-stage'); if (st) { st.innerHTML = ''; st.append(lobbyBody3d.el); }
    }).catch(() => {});
  } else stage.append(el('span', { class: 'lobby-emoji' }, icon));
}

// Arena: o que você fez vira golpe; toque no chefão para bater
const ARENA_KEY = 'minha-rotina-arena';
const COUNT_UNITS = ['treino', 'noite', 'dívida', 'tarefa'];
const TAUNTS = {
  preguica: ['Zzz… treina amanhã 😴', 'O sofá tá tão bom…', 'Só mais 5 minutinhos.', 'Academia fecha cedo hoje, né?'],
  coruja: ['Hoo hoo! Mais um vídeo?', 'Dormir é pra fraco 🦉', 'Leva o celular pra cama, vai…', 'Amanhã você acorda bem…'],
  dragao: ['Meus juros agradecem 🔥', 'Parcela mínima é minha amiga!', 'Esse ouro é meu.', 'Vou crescer 10% ao mês!'],
  barrigao: ['Mais um pastel? 🥟', 'Refri de 2 litros, bora?', 'Cintura? Que cintura?', 'Hoje é dia do lixo!'],
  cliente: ['Anúncio? Nunca ouvi falar.', 'Meu sobrinho faz de graça 😏', 'Me mostra resultado primeiro!', 'Vou pensar e te aviso…'],
  reserva: ['Ninguém passa pelo cofre!', 'Cadê o depósito do mês?', 'Gastar é mais gostoso.', 'Emergência? Que emergência?'],
};
function arenaShown() { try { return JSON.parse(localStorage.getItem(ARENA_KEY) || '{}') || {}; } catch (e) { return {}; } }
function arenaSave(key, v) { const o = arenaShown(); o[key] = Math.round(v * 100) / 100; try { localStorage.setItem(ARENA_KEY, JSON.stringify(o)); } catch (e) { /* ignora */ } }
function arenaState(g) {
  const shown = arenaShown();
  return bossList(g).map((b) => {
    const s = shown[b.key];
    const disp = s == null ? b.max : Math.max(b.hp, Math.min(s, b.max)); // primeira vez: começa de vida cheia e o que já fez vira golpe
    const pending = Math.max(0, disp - b.hp);
    const count = COUNT_UNITS.includes(b.unit);
    const hitsLeft = pending <= 0.005 ? 0 : count ? Math.round(pending) : Math.max(1, Math.min(8, Math.ceil(pending / (b.max / 12))));
    return { ...b, disp, pending, count, hitsLeft };
  });
}
let arenaSel = null;
function renderArena() {
  const box = $('#arena');
  if (!box) return;
  const g = gameStats();
  const list = arenaState(g);
  if (!arenaSel || !list.some((b) => b.id === arenaSel)) arenaSel = (list.find((b) => b.hitsLeft) || list.find((b) => !b.dead) || list[0]).id;
  const b = list.find((x) => x.id === arenaSel);
  box.innerHTML = '';
  const pick = el('div', { class: 'arena-pick' }, list.map((x) => el('button', { type: 'button', class: 'arena-chip' + (x.id === b.id ? ' on' : '') + (x.disp <= 0.005 ? ' dead' : ''), onclick: () => { arenaSel = x.id; sfx('menu'); renderArena(); } },
    el('span', {}, x.disp <= 0.005 ? '💀' : x.icon), el('i', { class: 'arena-chip-hp' }, el('i', { style: `width:${x.max ? (x.disp / x.max) * 100 : 0}%` })),
    x.hitsLeft ? el('em', {}, String(x.hitsLeft)) : '')));
  const face = el('span', { class: 'arena-face' + (b.disp <= 0.005 ? ' ko' : '') }, b.icon);
  const bubble = el('span', { class: 'arena-bubble', hidden: true });
  const fill = el('i', { class: 'arena-hp-fill', style: `width:${(b.disp / b.max) * 100}%` });
  const lost = el('i', { class: 'arena-hp-lost', style: `width:${(b.disp / b.max) * 100}%` });
  const hpTxt = el('b', {}, hpText(b, Math.round(b.disp * 100) / 100));
  const info = el('p', { class: 'arena-info' });
  const setInfo = () => {
    info.innerHTML = '';
    if (b.disp <= 0.005) info.append(el('b', {}, 'K.O.! '), b.weekly ? `${b.reward}. Ele volta segunda com vida cheia.` : `${b.reward}.`);
    else if (b.hitsLeft) info.append(el('b', {}, `💥 ${b.hitsLeft} golpe${b.hitsLeft > 1 ? 's' : ''} pronto${b.hitsLeft > 1 ? 's' : ''}. `), 'Toque no chefão para bater!');
    else info.append(el('b', {}, 'Sem golpes agora. '), b.how);
  };
  setInfo();
  const stage = el('button', { type: 'button', class: 'arena-stage', 'aria-label': `${b.name}. Toque para bater` }, el('span', { class: 'arena-floor' }), face, bubble);
  stage.addEventListener('click', (e) => {
    const r = stage.getBoundingClientRect();
    const x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2;
    if (b.disp <= 0.005) { face.classList.remove('wobble'); void face.offsetWidth; face.classList.add('wobble'); return; }
    if (!b.hitsLeft) {
      const lines = TAUNTS[b.id] || ['…'];
      bubble.textContent = lines[Math.floor(Math.random() * lines.length)]; bubble.hidden = false;
      bubble.classList.remove('show'); void bubble.offsetWidth; bubble.classList.add('show');
      face.classList.remove('taunt'); void face.offsetWidth; face.classList.add('taunt'); sfx('taunt');
      return;
    }
    const dmg = b.count ? 1 : b.pending / b.hitsLeft;
    b.disp = Math.max(b.hp, b.disp - dmg); b.pending = Math.max(0, b.disp - b.hp); b.hitsLeft -= 1;
    if (b.hitsLeft === 0) b.disp = b.hp;
    arenaSave(b.key, b.disp);
    const pct = (b.disp / b.max) * 100;
    fill.style.width = pct + '%'; setTimeout(() => { lost.style.width = pct + '%'; }, 420);
    hpTxt.textContent = hpText(b, Math.round(b.disp * 100) / 100);
    face.classList.remove('hit'); void face.offsetWidth; face.classList.add('hit');
    stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake');
    const slash = el('i', { class: 'arena-slash', style: `left:${x - r.left}px;top:${y - r.top}px;--rot:${Math.round(Math.random() * 80 - 40)}deg` });
    const num = el('b', { class: 'arena-dmg', style: `left:${x - r.left}px;top:${y - r.top}px` }, `-${hpText(b, Math.round(dmg * 100) / 100)}`);
    stage.append(slash, num); setTimeout(() => { slash.remove(); num.remove(); }, 900);
    fxBurst(x, y, 12, ['#ef4444', '#fbbf24', '#fff']);
    sfx('hit'); buzz(35);
    bubble.hidden = true;
    setInfo();
    if (b.disp <= 0.005) setTimeout(() => arenaKO(stage, face, b), 350);
    renderDock(g);
  });
  box.append(
    el('div', { class: 'arena-head' }, el('h2', {}, '⚔️ Arena'), el('small', { class: 'muted' }, 'Treino, noite bem dormida e pagamento viram golpe.')),
    pick,
    el('div', { class: 'arena-card' },
      el('div', { class: 'arena-title' }, el('b', {}, b.name), el('span', { class: 'boss-tag' + (b.weekly ? '' : ' big') }, b.weekly ? 'semanal' : 'chefão')),
      stage,
      el('div', { class: 'arena-hp' }, lost, fill),
      el('div', { class: 'arena-hp-row' }, el('small', {}, '❤️ Vida'), hpTxt),
      info,
      el('small', { class: 'muted arena-reward' }, `Recompensa: ${b.reward}`)));
}
function arenaKO(stage, face, b) {
  face.classList.add('ko');
  sfx('ko'); buzz([80, 40, 160]);
  const colors = ['var(--accent)', 'var(--ok)', 'var(--hero-sun)', '#fff', '#ef4444'];
  stage.append(el('span', { class: 'arena-ko' }, 'K.O.!'),
    el('div', { class: 'confetti', 'aria-hidden': 'true' }, ...Array.from({ length: 30 }, (_, i) => el('i', { style: `left:${(i * 37) % 100}%;background:${colors[i % colors.length]};animation-delay:${(i % 10) * 0.06}s;--dx:${((i * 53) % 60) - 30}px;--rot:${(i * 97) % 720}deg` }))));
  setTimeout(fanfare, 500);
  setTimeout(() => { if (currentView === 'arena') renderArena(); }, 3200);
}

// Retrospectiva: abre sozinha uma vez na segunda (marcada na conta)
function maybeRetro() {
  if (!isGame() || new Date().getDay() !== 1 || $('#levelup') || $('#retro')) return;
  const rm = retroMonday();
  let seenR = null; try { seenR = localStorage.getItem('minha-rotina-retro'); } catch (er) { /* ignora */ }
  if (state.retroSeen === rm || seenR === rm) return;
  state.retroSeen = rm; save();
  try { localStorage.setItem('minha-rotina-retro', rm); } catch (er) { /* ignora */ }
  setTimeout(() => showRetro(rm), 700);
}
// ---------- Inicialização ----------
document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => show(b.dataset.view)));
$('#lvl-chip').addEventListener('click', () => show('progresso'));
$('#water-plus').addEventListener('click', () => changeWater(1));
$('#water-minus').addEventListener('click', () => changeWater(-1));
$('#note').addEventListener('input', onNoteInput);
$('#item-form').addEventListener('submit', onSubmit);
$('#f-cancel').addEventListener('click', resetForm);
$('#export').addEventListener('click', exportData);
$('#body-form').addEventListener('submit', onBodySubmit);
$('#share-summary').addEventListener('click', shareSummary);
$('#t-stop').addEventListener('click', stopTimer);
$('#t-plus').addEventListener('click', () => { if (timer) { timer.endAt += 15000; timer.fired = false; $('#timer-label').textContent = timer.label.replace(/^Bora! /, ''); updateTimer(); } });
$('#t-minus').addEventListener('click', () => { if (timer) { timer.endAt -= 15000; updateTimer(); } });
document.querySelectorAll('.cal-link').forEach((link) => { link.href = 'webcal://' + ICS_BASE + link.dataset.file; });
document.querySelectorAll('.cal-copy').forEach((b) => b.addEventListener('click', () =>
  copyText('https://' + ICS_BASE + b.dataset.file, 'Link copiado ✓', $('#cal-url-box'))));
$('#app-version').textContent = `Versão ${APP_VERSION}`;
$('#update-app').addEventListener('click', async () => {
  $('#update-app').textContent = 'Atualizando…';
  try {
    if ('serviceWorker' in navigator) {
      for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    }
    if (window.caches) for (const k of await caches.keys()) await caches.delete(k);
  } catch (e) { /* segue pro reload */ }
  location.reload();
});
$('#import').addEventListener('change', importData);
$('#ob-fresh').addEventListener('click', () => startFresh());
$('#ob-import').addEventListener('click', async () => {
  try {
    const data = parseBackup($('#ob-paste').value);
    if (!(await ask('Trazer estes dados para o app novo?', 'Trazer dados'))) return;
    startFresh(data);
    toast('Dados importados ✓');
  } catch (e) { toast('Não reconheci esse texto. Copie de novo no app antigo.'); }
});
$('#ob-file').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  file.text().then((txt) => { startFresh(parseBackup(txt)); toast('Dados importados ✓'); })
    .catch(() => toast('Não consegui ler esse arquivo.'))
    .finally(() => { e.target.value = ''; });
});
$('#move-copy').addEventListener('click', () =>
  copyText(JSON.stringify(state), 'Dados copiados ✓ Agora abra o app novo e cole.', $('#move-box')));
$('#move-link').href = NEW_APP_URL;
$('#move-url').textContent = NEW_APP_URL;
$('#water-goal').addEventListener('change', (e) => {
  state.waterGoal = Math.min(30, Math.max(1, parseInt(e.target.value, 10) || 3));
  save();
});

// Atualiza quando o dia vira ou o app volta ao primeiro plano
let lastDay = todayKey();
// (o Plano volta para o treino do dia novo, senão ficava no treino de ontem)
function checkNewDay() {
  if (todayKey() === lastDay) return false;
  lastDay = todayKey(); planDay = new Date().getDay(); planFocus = null;
  return true;
}
setInterval(() => { if (checkNewDay()) renderAll(); }, 60_000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { checkNewDay(); renderAll(); updateTimer(); if (timer) lockScreen(); } });

document.body.classList.toggle('in-claude', IN_CLAUDE);
if (!STUDY_ON) document.querySelectorAll('[data-view=estudo]').forEach((b) => { b.hidden = true; });
document.body.dataset.view = 'hoje';
applySkin(state.skin);
resetForm();
saveLocal();
renderAll();

if (IN_CLAUDE) {
  connectDb();
} else if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

