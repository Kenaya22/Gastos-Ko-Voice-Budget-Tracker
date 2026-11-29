/* Gastos Ko v2 — pages (Loading, Setup, Home, Developer), voice setup wizard, voice commands. */
(function () {
  const P = window.GastosParser, V = window.Voice;
  const { CATEGORIES, toISODate } = P;
  const VERSION = '2.0';
  const KEY = 'gastosko.v1';
  const $ = id => document.getElementById(id);
  const peso = n => '₱' + Number(n).toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const say$ = n => Math.round(n) + ' pesos';
  const catOf = id => CATEGORIES.find(c => c.id === id) || CATEGORIES.find(c => c.id === 'iba');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const todayISO = () => toISODate(new Date());

  // ================= storage =================
  const fresh = () => ({ tx: [], plan: null, plans: [], lang: 'fil-PH', speak: true, rate: 1 });
  let state = fresh();
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && Array.isArray(s.tx)) state = Object.assign(fresh(), s);
  } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { toast('Hindi ma-save sa device'); } }
  V.lang = state.lang; V.muted = !state.speak; V.rate = state.rate || 1;

  // ================= plan math =================
  function stats() {
    const p = state.plan;
    const today = todayISO();
    if (!p) return null;
    const inPlan = state.tx.filter(t => t.date >= p.start && t.date <= p.end);
    const exp = inPlan.filter(t => t.type === 'expense');
    const spent = exp.reduce((a, t) => a + t.amount, 0);
    const spentToday = exp.filter(t => t.date === today).reduce((a, t) => a + t.amount, 0);
    const spentBefore = spent - spentToday;
    const income = inPlan.filter(t => t.type === 'income').reduce((a, t) => a + t.amount, 0);
    const remaining = p.amount - spent;
    const ended = today > p.end;
    const daysLeft = ended ? 0 : P.daysBetween(new Date(Math.max(Date.now(), new Date(p.start + 'T00:00').getTime())), new Date(p.end + 'T00:00'));
    const daily = daysLeft > 0 ? Math.max(0, p.amount - spentBefore) / daysLeft : 0;
    const todayLeft = daily - spentToday;
    const byCat = {};
    exp.forEach(t => byCat[t.category] = (byCat[t.category] || 0) + t.amount);
    return { p, inPlan, spent, spentToday, income, remaining, ended, daysLeft, daily, todayLeft, byCat };
  }

  // ================= router =================
  let current = 'loading';
  function go(view) {
    if (view === 'mic') { go('home'); homeListen(); return; }
    V.abort(); V.stopSpeaking(); setListening(false);
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'v-' + view));
    current = view;
    $('tabbar').hidden = view === 'loading' || view === 'setup';
    $('tab-home').classList.toggle('on', view === 'home');
    $('tab-dev').classList.toggle('on', view === 'dev');
    if (view === 'home') renderHome();
    if (view === 'dev') renderDev();
    if (view === 'setup') wizReset();
    if (location.hash !== '#' + view && view !== 'loading') history.replaceState(null, '', '#' + view);
    window.scrollTo(0, 0);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-go]');
    if (b) go(b.dataset.go);
  });

  // ================= LOADING PAGE =================
  function boot() {
    const steps = [
      [20, 'Binubuksan ang wallet…'],
      [45, 'Inihahanda ang mikropono…'],
      [70, 'Kinukuha ang mga boses…'],
      [90, 'Kinakarga ang mga gastos mo…'],
      [100, 'Handa na!'],
    ];
    let i = 0;
    const tick = () => {
      const [pct, msg] = steps[i];
      $('loadBar').style.width = pct + '%';
      $('loadText').textContent = msg;
      if (++i < steps.length) setTimeout(tick, 320);
      else setTimeout(() => go(state.plan ? (location.hash === '#dev' ? 'dev' : 'home') : 'setup'), 380);
    };
    tick();
    // tap to skip
    $('v-loading').addEventListener('click', () => { if (current === 'loading') i = steps.length - 1; }, { once: true });
  }

  // ================= SETUP WIZARD (voice) =================
  const wiz = { step: 0, data: {}, token: 0, voice: false };
  const STEPS = [
    {
      q: () => 'Magkano ang budget mo?',
      chips: ['₱500', '₱1,000', '₱5,000', '₱10,000'],
      handle(text) {
        const a = P.extractAmount(P.norm(text));
        if (!a || !(a.value > 0)) return 'Hindi ko nakuha ang halaga. Halimbawa: "limang libo" o "5000".';
        wiz.data.amount = Math.round(a.value * 100) / 100;
        return true;
      },
    },
    {
      q: () => `${peso(wiz.data.amount)}. Gaano katagal mo ito gagamitin? Halimbawa: isang linggo, labinlimang araw, o hanggang sweldo.`,
      chips: ['1 linggo', '15 araw', 'Hanggang sweldo', '1 buwan'],
      handle(text) {
        const d = P.parseDuration(text);
        if (!d) return 'Hindi ko naintindihan. Sabihin: "isang linggo", "15 araw", o "hanggang sweldo".';
        wiz.data.days = d.days; wiz.data.durationLabel = d.label;
        return true;
      },
      echo: () => `${wiz.data.days} araw`,
    },
    {
      q: () => 'Para saan ang budget na ito? Halimbawa: allowance, pang-bahay, o grocery. Pwede ring sabihin "skip".',
      chips: ['Allowance', 'Pang-bahay', 'Pang-araw-araw', 'Skip'],
      handle(text) {
        let t = text.trim().replace(/^(para sa|para|pang|for)\s+/i, '');
        if (!t || /^(skip|wala|none|ewan|basta|kahit ano)$/i.test(P.norm(t))) t = 'Budget ko';
        wiz.data.label = t.charAt(0).toUpperCase() + t.slice(1, 40);
        return true;
      },
    },
    {
      q: () => {
        const d = wiz.data, daily = d.amount / d.days;
        return `Sige! ${peso(d.amount)} para sa ${d.days} araw — ${d.label}. Mga ${peso(Math.floor(daily))} kada araw. Tama ba? Sabihin "oo" o "hindi".`;
      },
      chips: ['Oo, tama', 'Hindi, ulitin'],
      handle(text) {
        const yn = P.parseYesNo(text);
        if (yn === null) return 'Sabihin lang "oo" kung tama, o "hindi" para ulitin.';
        if (yn === false) { wiz.step = -1; wiz.data = {}; return 'restart'; }
        finishSetup();
        return 'done';
      },
    },
  ];

  function wizReset() {
    wiz.step = 0; wiz.data = {}; wiz.token++; wiz.voice = false;
    $('wizIntro').hidden = false; $('wizChat').hidden = true;
    $('chat').innerHTML = '';
    $('wizCancel').hidden = !state.plan;
    renderDots();
  }
  function renderDots() {
    $('wizDots').innerHTML = STEPS.map((_, i) => `<i class="${i <= wiz.step ? 'on' : ''}"></i>`).join('');
  }
  function bubble(text, who) {
    const b = document.createElement('div');
    b.className = 'bubble ' + who; b.textContent = text;
    $('chat').appendChild(b);
    b.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function startWizard(voice) {
    wiz.voice = voice && V.canListen;
    if (voice && !V.canListen) toast('Walang voice input sa browser na ito — i-type na lang.');
    $('wizIntro').hidden = true; $('wizChat').hidden = false;
    $('wizMic').disabled = !V.canListen;
    const hello = state.plan ? 'Gumawa tayo ng bagong budget.' : 'Hi! Ako si Gastos Ko, ang budget assistant mo.';
    wizAsk(hello);
  }
  async function wizAsk(prefix) {
    const s = STEPS[wiz.step];
    renderDots();
    const q = (prefix ? prefix + ' ' : '') + s.q();
    bubble(q, 'bot');
    $('wizChips').innerHTML = s.chips.map(c => `<button type="button">${esc(c)}</button>`).join('');
    $('wizHeard').textContent = ' ';
    const my = ++wiz.token;
    $('wizMic').classList.add('speaking');
    await V.speak(q);
    $('wizMic').classList.remove('speaking');
    if (my !== wiz.token || current !== 'setup') return;
    if (wiz.voice) wizListen();
    else $('wizInput').focus({ preventScroll: true });
  }
  async function wizListen() {
    const my = ++wiz.token;
    V.stopSpeaking();
    let err = null;
    const text = await V.listen({
      prefer: t => STEPS[wiz.step] && STEPS[wiz.step].handle === STEPS[0].handle ? !!P.extractAmount(P.norm(t)) : true,
      onStart: () => setWizMic(true),
      onInterim: t => $('wizHeard').textContent = '“' + t + '”',
      onEnd: e => { err = e; setWizMic(false); },
    });
    if (my !== wiz.token) return;
    if (text) wizAnswer(text);
    else $('wizHeard').textContent = V.errorText(err) || 'Pindutin ang mic para sumagot.';
  }
  function setWizMic(on) { $('wizMic').classList.toggle('listening', on); }
  function wizAnswer(text) {
    wiz.token++; V.abort(); V.stopSpeaking();
    bubble(text, 'me');
    $('wizHeard').textContent = ' ';
    const s = STEPS[wiz.step];
    const r = s.handle(text);
    if (r === 'done') return;
    if (r === true) { wiz.step++; return wizAsk(s.echo ? 'Okay, ' + s.echo() + '.' : ''); }
    if (r === 'restart') { wiz.step = 0; return wizAsk('Sige, ulitin natin.'); }
    wizAsk(r); // retry same step with the hint
  }
  async function finishSetup() {
    const d = wiz.data;
    const start = new Date();
    const end = P.addDays(start, d.days - 1);
    state.plan = { id: Date.now().toString(36), amount: d.amount, days: d.days, label: d.label, start: toISODate(start), end: toISODate(end), created: Date.now() };
    state.plans.push(state.plan);
    save();
    const msg = 'Ayos! Handa na ang budget mo. Pindutin ang mic at sabihin ang gastos mo, gaya ng "kape, 120".';
    bubble(msg, 'bot');
    $('wizChips').innerHTML = '';
    wiz.token++;
    await V.speak(msg);
    if (current === 'setup') go('home');
  }
  $('wizStartVoice').onclick = () => startWizard(true);
  $('wizStartType').onclick = () => startWizard(false);
  $('wizMic').onclick = () => { if (V.listening) V.stop(); else { wiz.voice = true; wizListen(); } };
  $('wizChips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) wizAnswer(b.textContent); });
  $('wizForm').onsubmit = e => { e.preventDefault(); const v = $('wizInput').value.trim(); if (v) { $('wizInput').value = ''; wizAnswer(v); } };
  $('wizCancel').onclick = () => go('home');

  // ================= HOME PAGE =================
  function greeting() {
    const h = new Date().getHours();
    return h < 12 ? 'Magandang umaga! ☀️' : h < 18 ? 'Magandang hapon! 🌤️' : 'Magandang gabi! 🌙';
  }
  function renderHome() {
    const s = stats();
    if (!s) return;
    $('greet').textContent = greeting();
    $('muteBtn').textContent = V.muted ? '🔇' : '🔊';
    $('planLabel').textContent = s.p.label;
    $('planDays').textContent = s.ended ? 'Tapos na' : `${s.daysLeft} araw na lang`;
    $('endedBanner').hidden = !s.ended;
    $('remaining').textContent = peso(s.remaining);
    $('remaining').style.color = s.remaining < 0 ? 'var(--danger)' : '';
    $('planTotal').textContent = peso(s.p.amount) + ` · ${fmtDate(s.p.start)} – ${fmtDate(s.p.end)}`;
    const pct = s.p.amount ? Math.min(100, s.spent / s.p.amount * 100) : 0;
    setBar($('budgetBar'), pct);
    $('sDaily').textContent = s.ended ? '—' : peso(Math.floor(s.daily));
    $('sToday').textContent = peso(s.spentToday);
    $('sSpent').textContent = peso(s.spent);
    $('todayLeft').textContent = s.ended ? '—' : peso(Math.floor(s.todayLeft));
    $('todayLeft').style.color = s.todayLeft < 0 ? 'var(--danger)' : '';
    setBar($('todayBar'), s.daily ? Math.min(100, s.spentToday / s.daily * 100) : 0);
    $('incomeLine').textContent = s.income ? `Kita sa period na ito: ${peso(s.income)}` : '';

    const rows = Object.entries(s.byCat).sort((a, b) => b[1] - a[1]);
    const max = rows.length ? rows[0][1] : 1;
    $('cats').innerHTML = rows.length ? rows.map(([id, v]) => {
      const c = catOf(id);
      return `<div class="cat"><div class="row between"><span>${c.icon} ${c.name}</span><span class="amt">${peso(v)} <span class="muted">${s.spent ? Math.round(v / s.spent * 100) : 0}%</span></span></div><div class="bar"><i style="width:${v / max * 100}%"></i></div></div>`;
    }).join('') : '<div class="empty">Wala pang gastos. Sabihin: "pamasahe 25" 🎤</div>';

    const txs = $('range').value === 'all' ? state.tx : s.inPlan;
    const sorted = [...txs].sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created);
    let html = '', lastDay = '';
    for (const t of sorted.slice(0, 200)) {
      if (t.date !== lastDay) {
        lastDay = t.date;
        html += `<li class="day">${t.date === todayISO() ? 'Ngayon' : fmtDate(t.date, true)}</li>`;
      }
      const c = catOf(t.category);
      html += `<li class="item" data-id="${t.id}"><div class="ico">${c.icon}</div>
        <div class="desc"><div>${esc(t.desc)}</div><div class="muted">${c.name}</div></div>
        <div class="amt ${t.type === 'income' ? 'inc' : ''}">${t.type === 'income' ? '+' : '−'}${peso(t.amount)}</div></li>`;
    }
    $('list').innerHTML = html || '<li class="empty">Wala pang transaksyon.</li>';
  }
  function setBar(el, pct) { el.style.width = pct + '%'; el.className = pct >= 100 ? 'over' : pct >= 80 ? 'warn' : ''; }
  function fmtDate(iso, weekday) {
    return new Date(iso + 'T00:00').toLocaleDateString('fil-PH', weekday ? { weekday: 'short', month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric' });
  }
  $('range').onchange = renderHome;

  // ---------- voice on home ----------
  function setListening(on) {
    $('mic').classList.toggle('listening', on);
    document.querySelector('.mic-tab').classList.toggle('listening', on);
  }
  async function homeListen() {
    if (!V.canListen) { toast('Walang voice sa browser na ito — gamitin ang Chrome o i-type.'); $('typed').focus(); return; }
    if (V.listening) { V.stop(); return; }
    V.stopSpeaking();
    $('reply').textContent = '';
    let err = null;
    const text = await V.listen({
      prefer: t => !!P.extractAmount(P.norm(t)),
      onStart: () => { setListening(true); $('heard').textContent = 'Nakikinig…'; },
      onInterim: t => $('heard').textContent = '“' + t + '”',
      onEnd: e => { err = e; setListening(false); },
    });
    if (text) runCommand(text);
    else $('heard').textContent = V.errorText(err) || 'Pindutin at magsalita';
  }
  $('mic').onclick = homeListen;
  $('cmdChips').addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) { $('heard').textContent = '“' + b.dataset.say + '”'; runCommand(b.dataset.say); } });
  $('typeForm').onsubmit = e => { e.preventDefault(); const v = $('typed').value.trim(); if (v) { $('typed').value = ''; $('heard').textContent = '“' + v + '”'; runCommand(v); } };
  $('muteBtn').onclick = () => setMuted(!V.muted);
  function setMuted(m) { V.muted = m; state.speak = !m; save(); if (m) V.stopSpeaking(); $('muteBtn').textContent = m ? '🔇' : '🔊'; $('speakToggle').checked = !m; }

  function respond(text, short) {
    $('reply').textContent = short || text;
    if (current !== 'home') toast(short || text);
    V.speak(text);
  }

  function runCommand(text) {
    const c = P.parseCommand(text);
    const s = stats();
    switch (c.cmd) {
      case 'add': {
        const t = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), created: Date.now(), ...c.tx };
        state.tx.push(t); save(); renderHome();
        const n = stats();
        const what = t.type === 'income' ? `Kita: ${t.desc}, ${say$(t.amount)}.` : `${t.desc}, ${say$(t.amount)}.`;
        let extra = '';
        if (t.type === 'expense' && n && !n.ended) {
          extra = n.remaining < 0 ? ` Lampas ka na sa budget ng ${say$(-n.remaining)}!`
            : ` Natitira: ${say$(n.remaining)}.` + (n.todayLeft < 0 ? ' Lampas ka na sa pang-araw-araw mo.' : '');
        }
        respond('Nai-save. ' + what + extra, `✅ ${catOf(t.category).icon} ${t.desc} · ${peso(t.amount)}`);
        return;
      }
      case 'balance':
        if (!s) return go('setup');
        if (s.ended) return respond(`Tapos na ang budget period mo. Natira: ${say$(s.remaining)}. Sabihin "bagong budget" para gumawa ng bago.`);
        return respond(`May natitira kang ${say$(s.remaining)} para sa ${s.daysLeft} araw. Mga ${say$(Math.floor(s.daily))} kada araw. Pwede ka pang gumastos ng ${say$(Math.max(0, Math.floor(s.todayLeft)))} ngayong araw.`,
          `💬 ${peso(s.remaining)} natitira · ${peso(Math.floor(s.daily))}/araw`);
      case 'today':
        if (!s) return go('setup');
        return respond(`Ngayong araw, nakagastos ka ng ${say$(s.spentToday)}.` + (s.todayLeft >= 0 ? ` Pwede ka pang gumastos ng ${say$(Math.floor(s.todayLeft))}.` : ` Lampas ka ng ${say$(-s.todayLeft)} sa pang-araw-araw mo.`),
          `📅 Ngayon: ${peso(s.spentToday)}`);
      case 'summary': {
        if (!s) return go('setup');
        const rows = Object.entries(s.byCat).sort((a, b) => b[1] - a[1]).slice(0, 3);
        if (!rows.length) return respond('Wala ka pang gastos sa budget na ito.');
        return respond('Pinakamalaki mong gastos: ' + rows.map(([id, v]) => `${catOf(id).name}, ${say$(v)}`).join('; ') + '.',
          '📊 ' + rows.map(([id, v]) => `${catOf(id).icon} ${peso(v)}`).join(' · '));
      }
      case 'undo': {
        if (!state.tx.length) return respond('Wala pang maa-undo.');
        const last = state.tx.reduce((a, b) => (b.created > a.created ? b : a));
        state.tx = state.tx.filter(t => t !== last); save(); renderHome();
        return respond(`Binura ko ang ${last.desc}, ${say$(last.amount)}.`, `↩️ Binura: ${last.desc}`);
      }
      case 'addBudget':
        if (!s) return go('setup');
        state.plan.amount += c.amount; syncPlan(); save(); renderHome();
        return respond(`Nadagdagan ng ${say$(c.amount)}. Budget mo ngayon: ${say$(state.plan.amount)}.`, `➕ Budget: ${peso(state.plan.amount)}`);
      case 'setup': return go('setup');
      case 'dev': go('dev'); return V.speak('Developer page.');
      case 'home': return go('home');
      case 'mute': respond('Sige, tatahimik na ako.'); setTimeout(() => setMuted(true), 1500); return;
      case 'unmute': setMuted(false); return respond('Okay, magsasalita na ulit ako.');
      case 'help':
        return respond('Pwede mong sabihin: "kape 120" para magdagdag ng gastos; "magkano pa natitira"; "magkano nagastos ko ngayon"; "saan napunta"; "undo"; "dagdag budget 500"; o "bagong budget".',
          '❓ Subukan: "kape 120" · "magkano pa?" · "undo"');
      default:
        return respond('Hindi ko naintindihan. Sabihin ang gastos at halaga, gaya ng "pamasahe 25". O sabihin "tulong".', '🤔 Hindi naintindihan. Subukan: "pamasahe 25"');
    }
  }
  function syncPlan() { const i = state.plans.findIndex(p => p.id === state.plan.id); if (i >= 0) state.plans[i] = state.plan; }

  // ---------- edit / delete ----------
  $('fCat').innerHTML = CATEGORIES.map(c => `<option value="${c.id}">${c.icon} ${c.name}</option>`).join('');
  let editing = null;
  $('list').addEventListener('click', e => {
    const item = e.target.closest('.item'); if (!item) return;
    const t = state.tx.find(x => x.id === item.dataset.id); if (!t) return;
    editing = t.id;
    $('fDesc').value = t.desc; $('fAmt').value = t.amount; $('fCat').value = t.category; $('fType').value = t.type; $('fDate').value = t.date;
    $('dlg').showModal();
  });
  $('dlg').addEventListener('close', () => {
    const rv = $('dlg').returnValue, t = state.tx.find(x => x.id === editing);
    editing = null;
    if (!t) return;
    if (rv === 'delete') { state.tx = state.tx.filter(x => x !== t); save(); renderHome(); toast('Binura ✅'); return; }
    if (rv !== 'save') return;
    t.desc = $('fDesc').value.trim() || t.desc;
    t.amount = Math.max(0, parseFloat($('fAmt').value) || 0);
    t.type = $('fType').value;
    t.category = t.type === 'income' ? 'kita' : ($('fCat').value === 'kita' ? 'iba' : $('fCat').value);
    t.date = $('fDate').value || t.date;
    save(); renderHome();
  });

  // ================= DEVELOPER PAGE =================
  function renderDev() {
    $('appVersion').textContent = VERSION;
    $('lang').value = state.lang;
    $('rate').value = V.rate; $('rateVal').textContent = Number(V.rate).toFixed(1);
    $('speakToggle').checked = !V.muted;
    let bytes = 0; try { bytes = (localStorage.getItem(KEY) || '').length; } catch (e) {}
    const yes = b => b ? '✅ Meron' : '❌ Wala';
    const rows = [
      ['Voice input', yes(V.canListen) + (V.canListen ? '' : ' (gamitin ang Chrome)')],
      ['Voice output', yes(V.canSpeak)],
      ['Offline mode', yes('serviceWorker' in navigator)],
      ['Naka-install', window.matchMedia('(display-mode: standalone)').matches ? '✅ Oo' : 'Hindi pa'],
      ['Transaksyon', state.tx.length],
      ['Mga budget', state.plans.length],
      ['Storage', (bytes / 1024).toFixed(1) + ' KB'],
    ];
    $('diag').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
  }
  $('lang').onchange = e => { state.lang = V.lang = e.target.value; save(); };
  $('rate').oninput = e => { V.rate = state.rate = parseFloat(e.target.value); $('rateVal').textContent = V.rate.toFixed(1); save(); };
  $('speakToggle').onchange = e => setMuted(!e.target.checked);
  $('testVoice').onclick = () => { const m = V.muted; V.muted = false; V.speak('Kumusta! Ako si Gastos Ko. Sabihin mo lang ang gastos mo.').then(() => V.muted = m); };
  $('resetAll').onclick = () => {
    if (!confirm('Burahin LAHAT ng data? Hindi na ito maibabalik.')) return;
    state = fresh(); save(); V.lang = state.lang; go('setup');
  };

  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  $('exportCsv').onclick = () => {
    const q = s => '"' + String(s).replace(/"/g, '""') + '"';
    const lines = [['Petsa', 'Uri', 'Kategorya', 'Ano', 'Halaga'].join(',')]
      .concat([...state.tx].sort((a, b) => a.date.localeCompare(b.date))
        .map(t => [t.date, t.type === 'income' ? 'Kita' : 'Gastos', catOf(t.category).name, q(t.desc), t.amount].join(',')));
    download(`gastos-ko-${todayISO()}.csv`, '﻿' + lines.join('\n'), 'text/csv');
  };
  $('exportJson').onclick = () => download(`gastos-ko-backup-${todayISO()}.json`, JSON.stringify(state, null, 2), 'application/json');
  $('importJson').onclick = () => $('importFile').click();
  $('importFile').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!Array.isArray(data.tx)) throw 0;
      if (!confirm(`Palitan ang data ng backup (${data.tx.length} transaksyon)?`)) return;
      state = Object.assign(fresh(), data); save(); V.lang = state.lang;
      toast('Na-restore ang backup ✅'); go(state.plan ? 'home' : 'setup');
    } catch (err) { toast('Hindi valid ang backup file'); }
    e.target.value = '';
  };

  // ================= misc =================
  let toastTimer;
  function toast(msg) {
    const el = $('toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; $('install').hidden = false; });
  $('install').onclick = async () => { if (!deferredPrompt) return; deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; $('install').hidden = true; };
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});

  // refresh numbers when the day changes / app comes back
  document.addEventListener('visibilitychange', () => { if (!document.hidden && current === 'home') renderHome(); });

  window.GastosApp = { runCommand, go, get state() { return state; } }; // for testing
  boot();
})();
