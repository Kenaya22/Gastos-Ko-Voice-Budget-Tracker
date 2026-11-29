/* Gastos Ko — app logic. Data lives in localStorage on this device. */
(function () {
  const { parse, CATEGORIES, toISODate } = window.GastosParser;
  const KEY = 'gastosko.v1';
  const $ = id => document.getElementById(id);
  const peso = n => '₱' + Number(n).toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const catOf = id => CATEGORIES.find(c => c.id === id) || CATEGORIES.find(c => c.id === 'iba');

  // ---------- storage ----------
  let state = { tx: [], budgets: {}, defaultBudget: 0, lang: 'fil-PH' };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.tx)) state = Object.assign(state, s); } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { toast('Hindi ma-save sa device'); } }

  // ---------- month picker ----------
  const thisMonth = toISODate(new Date()).slice(0, 7);
  let month = thisMonth;
  function monthLabel(m) {
    const [y, mo] = m.split('-').map(Number);
    return new Date(y, mo - 1, 1).toLocaleDateString('fil-PH', { month: 'long', year: 'numeric' });
  }
  function renderMonths() {
    const set = new Set([thisMonth, ...state.tx.map(t => t.date.slice(0, 7))]);
    const months = [...set].sort().reverse();
    $('month').innerHTML = months.map(m => `<option value="${m}" ${m === month ? 'selected' : ''}>${monthLabel(m)}</option>`).join('');
  }
  $('month').onchange = e => { month = e.target.value; render(); };

  const budgetFor = m => state.budgets[m] ?? state.defaultBudget ?? 0;

  // ---------- render ----------
  function render() {
    renderMonths();
    const txs = state.tx.filter(t => t.date.startsWith(month));
    const spent = txs.filter(t => t.type === 'expense').reduce((a, t) => a + t.amount, 0);
    const income = txs.filter(t => t.type === 'income').reduce((a, t) => a + t.amount, 0);
    const budget = budgetFor(month);
    const left = budget - spent;

    $('remaining').textContent = budget ? peso(left) : peso(-spent);
    $('remaining').style.color = budget && left < 0 ? 'var(--danger)' : '';
    $('sBudget').textContent = budget ? peso(budget) : '—';
    $('sSpent').textContent = peso(spent);

    // daily allowance for the rest of the month
    const [y, mo] = month.split('-').map(Number);
    const daysInMonth = new Date(y, mo, 0).getDate();
    const today = new Date();
    const daysLeft = month === thisMonth ? daysInMonth - today.getDate() + 1 : (month > thisMonth ? daysInMonth : 0);
    $('sDaily').textContent = budget && daysLeft > 0 ? peso(Math.max(0, left) / daysLeft) : '—';

    const pct = budget ? Math.min(100, (spent / budget) * 100) : 0;
    const bar = $('budgetBar');
    bar.style.width = pct + '%';
    bar.className = pct >= 100 ? 'over' : pct >= 80 ? 'warn' : '';
    $('incomeLine').textContent = income ? `Kita ngayong buwan: ${peso(income)} · Net: ${peso(income - spent)}` : '';

    // categories
    const byCat = {};
    txs.filter(t => t.type === 'expense').forEach(t => byCat[t.category] = (byCat[t.category] || 0) + t.amount);
    const rows = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    const max = rows.length ? rows[0][1] : 1;
    $('cats').innerHTML = rows.length ? rows.map(([id, v]) => {
      const c = catOf(id);
      return `<div class="cat"><div class="row between"><span>${c.icon} ${c.name}</span><span class="amt">${peso(v)} <span class="muted">${spent ? Math.round(v / spent * 100) : 0}%</span></span></div><div class="bar"><i style="width:${v / max * 100}%"></i></div></div>`;
    }).join('') : '<div class="empty">Wala pang gastos ngayong buwan.</div>';

    // list grouped by day
    const sorted = [...txs].sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created);
    let html = '', lastDay = '';
    for (const t of sorted) {
      if (t.date !== lastDay) {
        lastDay = t.date;
        const d = new Date(t.date + 'T00:00');
        const label = t.date === toISODate(new Date()) ? 'Ngayon' : d.toLocaleDateString('fil-PH', { weekday: 'short', month: 'short', day: 'numeric' });
        html += `<li class="day">${label}</li>`;
      }
      const c = catOf(t.category);
      html += `<li class="item" data-id="${t.id}">
        <div class="ico">${c.icon}</div>
        <div class="desc"><div>${esc(t.desc)}</div><div class="muted">${c.name}</div></div>
        <div class="amt ${t.type === 'income' ? 'inc' : ''}">${t.type === 'income' ? '+' : '−'}${peso(t.amount)}</div>
        <button class="del" data-del="${t.id}" aria-label="Burahin">✕</button></li>`;
    }
    $('list').innerHTML = html || '<li class="empty">Pindutin ang mic para magsimula 🎤</li>';
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- add / edit / delete ----------
  function addFromText(text) {
    const r = parse(text);
    if (!r) { toast('Walang halaga na narinig. Subukan: "kape 120"'); return false; }
    const t = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), created: Date.now(), ...r };
    state.tx.push(t); save();
    month = t.date.slice(0, 7);
    render();
    toast(`${t.type === 'income' ? '💰 Kita' : catOf(t.category).icon} ${t.desc} · ${peso(t.amount)} — tap para i-edit`);
    lastAdded = t.id;
    checkBudget();
    return true;
  }
  let lastAdded = null;

  function checkBudget() {
    const budget = budgetFor(month);
    if (!budget) return;
    const spent = state.tx.filter(t => t.date.startsWith(month) && t.type === 'expense').reduce((a, t) => a + t.amount, 0);
    if (spent > budget) setTimeout(() => toast('⚠️ Lampas ka na sa budget!'), 2600);
    else if (spent > budget * 0.8) setTimeout(() => toast('⚠️ 80% na ng budget ang nagastos'), 2600);
  }

  $('list').addEventListener('click', e => {
    const del = e.target.closest('[data-del]');
    if (del) {
      const id = del.dataset.del;
      const t = state.tx.find(x => x.id === id);
      if (t && confirm(`Burahin ang "${t.desc}" (${peso(t.amount)})?`)) {
        state.tx = state.tx.filter(x => x.id !== id); save(); render();
      }
      return;
    }
    const item = e.target.closest('.item');
    if (item) openEdit(item.dataset.id);
  });

  $('fCat').innerHTML = CATEGORIES.map(c => `<option value="${c.id}">${c.icon} ${c.name}</option>`).join('');
  let editing = null;
  function openEdit(id) {
    const t = state.tx.find(x => x.id === id); if (!t) return;
    editing = id;
    $('fDesc').value = t.desc; $('fAmt').value = t.amount; $('fCat').value = t.category;
    $('fType').value = t.type; $('fDate').value = t.date;
    $('dlg').showModal();
  }
  $('dlg').addEventListener('close', () => {
    if ($('dlg').returnValue !== 'save' || !editing) return;
    const t = state.tx.find(x => x.id === editing);
    if (t) {
      t.desc = $('fDesc').value.trim() || t.desc;
      t.amount = Math.max(0, parseFloat($('fAmt').value) || 0);
      t.type = $('fType').value;
      t.category = t.type === 'income' ? 'kita' : ($('fCat').value === 'kita' ? 'iba' : $('fCat').value);
      t.date = $('fDate').value || t.date;
      save(); month = t.date.slice(0, 7); render();
    }
    editing = null;
  });

  $('editBudget').onclick = () => { $('bAmt').value = budgetFor(month) || ''; $('budgetDlg').showModal(); };
  $('budgetDlg').addEventListener('close', () => {
    if ($('budgetDlg').returnValue !== 'save') return;
    const v = Math.max(0, parseFloat($('bAmt').value) || 0);
    state.budgets[month] = v; state.defaultBudget = v; save(); render();
  });

  $('typeForm').onsubmit = e => {
    e.preventDefault();
    if (addFromText($('typed').value)) $('typed').value = '';
  };

  // ---------- voice ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const mic = $('mic'), heard = $('heard');
  $('lang').value = state.lang;
  $('lang').onchange = e => { state.lang = e.target.value; save(); };
  let rec = null, listening = false;

  if (!SR) {
    heard.textContent = 'Walang voice sa browser na ito — gamitin ang Chrome o i-type na lang.';
    mic.disabled = true; mic.style.opacity = .5;
  } else {
    mic.onclick = () => {
      if (listening) { rec && rec.stop(); return; }
      rec = new SR();
      rec.lang = state.lang;
      rec.interimResults = true;
      rec.maxAlternatives = 3;
      let finalText = '';
      rec.onstart = () => { listening = true; mic.classList.add('listening'); heard.textContent = 'Nakikinig…'; };
      rec.onresult = ev => {
        let interim = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const res = ev.results[i];
          if (res.isFinal) {
            // prefer an alternative that actually contains an amount
            let pick = res[0].transcript;
            for (let a = 0; a < res.length; a++) if (parse(res[a].transcript)) { pick = res[a].transcript; break; }
            finalText += pick + ' ';
          } else interim += res[0].transcript;
        }
        heard.textContent = '“' + (finalText + interim).trim() + '”';
      };
      rec.onerror = ev => {
        const msg = { 'not-allowed': 'Payagan ang mic sa browser settings.', 'no-speech': 'Walang narinig. Subukan ulit.', 'network': 'Kailangan ng internet para sa voice.' }[ev.error];
        heard.textContent = msg || ('Error: ' + ev.error);
      };
      rec.onend = () => {
        listening = false; mic.classList.remove('listening');
        if (finalText.trim()) addFromText(finalText.trim());
      };
      try { rec.start(); } catch (e) { heard.textContent = 'Hindi masimulan ang mic.'; }
    };
  }

  // ---------- toast ----------
  let toastTimer;
  function toast(msg) {
    const el = $('toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
  }
  $('toast').onclick = () => { if (lastAdded) openEdit(lastAdded); };

  // ---------- export / import ----------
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
    download(`gastos-ko-${toISODate(new Date())}.csv`, '﻿' + lines.join('\n'), 'text/csv');
  };
  $('exportJson').onclick = () => download(`gastos-ko-backup-${toISODate(new Date())}.json`, JSON.stringify(state, null, 2), 'application/json');
  $('importJson').onclick = () => $('importFile').click();
  $('importFile').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!Array.isArray(data.tx)) throw 0;
      if (!confirm(`Palitan ang data ng backup (${data.tx.length} transaksyon)?`)) return;
      state = Object.assign({ tx: [], budgets: {}, defaultBudget: 0, lang: 'fil-PH' }, data);
      save(); render(); toast('Na-restore ang backup ✅');
    } catch (err) { toast('Hindi valid ang backup file'); }
    e.target.value = '';
  };

  // ---------- install (PWA) ----------
  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; $('install').hidden = false; });
  $('install').onclick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; $('install').hidden = true;
  };
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  render();
})();
