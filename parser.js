/* Gastos Ko — turns a spoken/typed phrase into a transaction.
   Works in the browser (window.GastosParser) and in Node (module.exports) for tests. */
(function (root) {
  const CATEGORIES = [
    { id: 'pagkain', name: 'Pagkain', icon: '🍚', words: ['pagkain','kain','kumain','almusal','tanghalian','hapunan','merienda','meryenda','lunch','dinner','breakfast','snack','food','kape','coffee','starbucks','jollibee','mcdo','mcdonalds','chowking','mang inasal','kfc','greenwich','pizza','burger','milk tea','milktea','ulam','kanin','tinapay','pandesal','softdrinks','tubig inumin','resto','restaurant','karinderya','turo-turo','fishball','isaw','foodpanda','grabfood','silog','tapsilog','longsilog','tocilog','hotsilog','bangsilog','adobo','sinigang','lugaw','goto','arroz caldo','siopao','siomai','shawarma','bbq','ihaw','mami','pancit','lomi','bulalo','kwek-kwek','taho','halo-halo','donut','bread','cake','rice meal','combo meal','fries'] },
    { id: 'transpo', name: 'Transportasyon', icon: '🚌', words: ['pamasahe','pasahe','fare','jeep','jeepney','tricycle','trike','bus','mrt','lrt','grab','angkas','joyride','move it','taxi','uber','gas','gasolina','diesel','parking','toll','beep','transpo','transport','barko','eroplano','flight'] },
    { id: 'bills', name: 'Bills', icon: '💡', words: ['kuryente','meralco','tubig','maynilad','manila water','internet','wifi','pldt','globe','smart','converge','load','postpaid','bill','bills','upa','renta','rent','dues','association','insurance','sss','philhealth','pag-ibig','pagibig','netflix','spotify','subscription','utang','loan','hulog','amortization'] },
    { id: 'grocery', name: 'Grocery', icon: '🛒', words: ['grocery','groceries','palengke','market','bigas','rice','gulay','karne','isda','manok','itlog','sm','puregold','savemore','robinsons','alfamart','7-eleven','seven eleven','711','sari-sari','sari sari','tindahan','supermarket'] },
    { id: 'shopping', name: 'Shopping', icon: '🛍️', words: ['shopping','damit','sapatos','shoes','shirt','pantalon','bag','shopee','lazada','tiktok shop','zalora','mall','gadget','cellphone','phone','regalo','gift','pabango','make up','makeup'] },
    { id: 'health', name: 'Kalusugan', icon: '💊', words: ['gamot','medicine','doktor','doctor','ospital','hospital','check up','checkup','dentista','dentist','vitamins','bitamina','mercury','watsons','botika','pharmacy','lab','laboratory'] },
    { id: 'saya', name: 'Libangan', icon: '🎉', words: ['sine','movie','cinema','gala','lakad','inom','beer','alak','bar','videoke','karaoke','games','game','steam','mobile legends','diamonds','concert','travel','bakasyon','resort','swimming','outing','date'] },
    { id: 'school', name: 'Edukasyon', icon: '📚', words: ['tuition','school','eskwela','paaralan','libro','book','notebook','ballpen','project','school supplies','baon','allowance','printing','print'] },
    { id: 'pamilya', name: 'Pamilya', icon: '👨‍👩‍👧', words: ['padala','remittance','nanay','tatay','mama','papa','anak','kapatid','lola','lolo','pamilya','family','abuloy','simbahan','church','tithe','donation','donasyon'] },
    { id: 'iba', name: 'Iba pa', icon: '📦', words: [] },
    { id: 'kita', name: 'Kita', icon: '💰', words: [] },
  ];

  const INCOME_WORDS = ['sweldo','suweldo','sahod','kita','kinita','income','salary','natanggap','tinanggap','bayad sa akin','binayaran ako','bonus','13th month','allowance ko','padala sa akin','benta','sales','tip','tips','refund','cashback','received','got paid'];

  // Tagalog + English number words
  const UNITS = {
    zero:0, isa:1, isang:1, one:1, dalawa:2, dalawang:2, two:2, tatlo:3, tatlong:3, three:3, apat:4, four:4,
    lima:5, limang:5, five:5, anim:6, six:6, pito:7, pitong:7, seven:7, walo:8, walong:8, eight:8, siyam:9, nine:9,
    sampu:10, sampung:10, ten:10, eleven:11, twelve:12, thirteen:13, fourteen:14, fifteen:15, sixteen:16,
    seventeen:17, eighteen:18, nineteen:19, twenty:20, thirty:30, forty:40, fifty:50, sixty:60, seventy:70,
    eighty:80, ninety:90,
    labing:10, // labing-isa = 11 etc. handled additively
    dalawampu:20, dalawampung:20, tatlumpu:30, tatlumpung:30, apatnapu:40, apatnapung:40, limampu:50, limampung:50,
    animnapu:60, animnapung:60, pitumpu:70, pitumpung:70, walumpu:80, walumpung:80, siyamnapu:90, siyamnapung:90,
  };
  const SCALES = { hundred:100, hundreds:100, daan:100, raan:100, daang:100, raang:100, thousand:1000, thousands:1000, libo:1000, libong:1000, k:1000, million:1e6, milyon:1e6, milyong:1e6 };
  const FILLER = new Set(['at','and','y','-']);

  function norm(s) {
    return (s || '').toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[₱]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }

  // Parse a run of number words, e.g. "isang libo limang daan" -> 1500
  function wordsToNumber(tokens) {
    let total = 0, current = 0, used = 0, seen = false;
    for (const raw of tokens) {
      let t = raw.replace(/^(ng|na)$/, '');
      if (t === '') { if (seen) { used++; continue; } else break; }
      // "labing-isa" style
      const lab = t.match(/^labing-?(\w+)$/);
      if (lab && UNITS[lab[1]] !== undefined) { current += 10 + UNITS[lab[1]]; used++; seen = true; continue; }
      // "dalawang-daan" style
      if (t.includes('-')) {
        const parts = t.split('-').filter(Boolean);
        if (parts.length && parts.every(p => UNITS[p] !== undefined || SCALES[p] !== undefined)) {
          const sub = wordsToNumber(parts);
          if (sub) { current += sub.value; used++; seen = true; continue; }
        }
      }
      if (UNITS[t] !== undefined) { current += UNITS[t]; used++; seen = true; continue; }
      if (SCALES[t] !== undefined) {
        const sc = SCALES[t];
        if (current === 0) current = 1;
        if (sc >= 1000) { total += current * sc; current = 0; } else { current *= sc; }
        used++; seen = true; continue;
      }
      if (seen && FILLER.has(t)) { used++; continue; }
      break;
    }
    if (!seen) return null;
    return { value: total + current, used };
  }

  function extractAmount(text) {
    // 1) digits: "1,500", "1.5k", "250.50", "15k"
    const m = text.match(/(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?\s*(k|thousand|libo|hundred|daan)?\b/);
    if (m) {
      let v = parseFloat(m[1].replace(/,/g, '') + (m[2] ? '.' + m[2] : ''));
      const sc = m[3];
      if (sc === 'k' || sc === 'thousand' || sc === 'libo') v *= 1000;
      else if (sc === 'hundred' || sc === 'daan') v *= 100;
      return { value: v, raw: m[0] };
    }
    // 2) number words
    const tokens = text.split(' ');
    for (let i = 0; i < tokens.length; i++) {
      const r = wordsToNumber(tokens.slice(i));
      if (r && r.value > 0) {
        return { value: r.value, raw: tokens.slice(i, i + r.used).join(' ') };
      }
    }
    return null;
  }

  function hasWord(text, w) {
    const esc = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp('(^|[^a-z0-9])' + esc + '($|[^a-z0-9])').test(text);
  }

  function detectCategory(text) {
    let best = null, bestLen = 0;
    for (const c of CATEGORIES) {
      for (const w of c.words) {
        if (w.length > bestLen && hasWord(text, w)) { best = c; bestLen = w.length; }
      }
    }
    return best ? best.id : 'iba';
  }

  // ---------- dates: "kahapon", "on Tuesday", "noong Martes", "November 25", "the 25th" ----------
  const WEEKDAYS = { sunday:0, linggo:0, domingo:0, monday:1, lunes:1, tuesday:2, martes:2, wednesday:3, miyerkules:3, miyerkoles:3,
    thursday:4, huwebes:4, friday:5, biyernes:5, byernes:5, saturday:6, sabado:6 };
  const MONTHS = { january:0, jan:0, enero:0, february:1, feb:1, pebrero:1, march:2, marso:2, april:3, apr:3, abril:3, may:4, mayo:4,
    june:5, hunyo:5, july:6, hulyo:6, august:7, aug:7, agosto:7, september:8, sept:8, sep:8, setyembre:8, october:9, oct:9, oktubre:9,
    november:10, nov:10, nobyembre:10, december:11, dec:11, disyembre:11 };
  const MON_RE = Object.keys(MONTHS).sort((a, b) => b.length - a.length).join('|');

  function extractDate(text, now) {
    const today = new Date(now);
    const cut = (m) => text.slice(0, m.index) + ' ' + text.slice(m.index + m[0].length);
    const fix = d => { // a month-day far in the future probably means last year
      if (d - today > 60 * 864e5) d.setFullYear(d.getFullYear() - 1);
      return d;
    };
    let m;
    if ((m = text.match(new RegExp('\\b(?:(?:on|noong|nung|sa)\\s+)?(' + MON_RE + ')\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b'))) && +m[2] >= 1 && +m[2] <= 31)
      return { date: fix(new Date(today.getFullYear(), MONTHS[m[1]], +m[2])), text: cut(m), explicit: true };
    if ((m = text.match(new RegExp('\\b(?:(?:on|noong|nung|sa)\\s+)?(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+|ng\\s+)?(' + MON_RE + ')\\b'))) && +m[1] >= 1 && +m[1] <= 31)
      return { date: fix(new Date(today.getFullYear(), MONTHS[m[2]], +m[1])), text: cut(m), explicit: true };
    if ((m = text.match(/\b(?:on\s+|noong\s+|nung\s+)?the\s+(\d{1,2})(st|nd|rd|th)\b|\b(?:on|noong|nung)\s+(\d{1,2})(st|nd|rd|th)\b/))) {
      const day = +(m[1] || m[3]);
      if (day >= 1 && day <= 31) {
        let d = new Date(today.getFullYear(), today.getMonth(), day);
        if (d > today) d = new Date(today.getFullYear(), today.getMonth() - 1, day);
        return { date: d, text: cut(m), explicit: true };
      }
    }
    if ((m = text.match(/\b(kamakalawa|day before yesterday)\b/))) return { date: addDays(today, -2), text: cut(m), explicit: true };
    if ((m = text.match(/\b(kahapon|yesterday)\b/))) return { date: addDays(today, -1), text: cut(m), explicit: true };
    if ((m = text.match(/\b(bukas|tomorrow)\b/))) return { date: addDays(today, 1), text: cut(m), explicit: true };
    const wdNames = Object.keys(WEEKDAYS).join('|');
    if ((m = text.match(new RegExp('\\b(?:(last|noong|nung|nakaraang|this|on|sa|nitong|itong|ngayong)\\s+)?(' + wdNames + ')\\b')))) {
      const prefix = m[1], name = m[2];
      if (!(name === 'linggo' && !prefix)) { // "isang linggo" = one week, "noong linggo" = Sunday
        let diff = (today.getDay() - WEEKDAYS[name] + 7) % 7;
        if (diff === 0 && (prefix === 'last' || prefix === 'nakaraang')) diff = 7;
        return { date: addDays(today, -diff), text: cut(m), explicit: true };
      }
    }
    if ((m = text.match(/\b(ngayong araw|ngayon|today|kanina|kaninang)\b/))) return { date: today, text: cut(m), explicit: false };
    return { date: today, text, explicit: false };
  }

  // ---------- time: "9:10 am", "910 am", "9 pm", "alas nuwebe ng umaga", "15:30" ----------
  const SPANISH = { una:1, dos:2, tres:3, kwatro:4, kuwatro:4, kuatro:4, singko:5, sinko:5, sais:6, siyete:7, syete:7, otso:8, nuwebe:9, nueve:9, diyes:10, dyes:10, onse:11, dose:12 };
  const AP = '(a\\.?\\s?m\\.?|p\\.?\\s?m\\.?)(?![a-z])';
  const PERIOD = /^\s*(?:ng\s+|in\s+the\s+|sa\s+)?(madaling araw|umaga|tanghali|hapon|gabi|morning|afternoon|evening|night)\b/;
  const TIME_PATTERNS = [
    [new RegExp('\\balas\\s+(\\d{1,2}|' + Object.keys(SPANISH).sort((a, b) => b.length - a.length).join('|') + ')(?::(\\d{2}))?(\\s+y\\s+medy?i?a)?(?:\\s*' + AP + ')?'),
      m => [/\d/.test(m[1]) ? +m[1] : SPANISH[m[1]], m[2] ? +m[2] : (m[3] ? 30 : 0), m[4]]],
    [new RegExp('\\b(\\d{1,2}):(\\d{2})(?:\\s*' + AP + ')?'), m => [+m[1], +m[2], m[3]]],
    [new RegExp('\\b(\\d{1,2})\\.(\\d{2})\\s*' + AP), m => [+m[1], +m[2], m[3]]],
    [new RegExp('\\b(\\d{1,2})(\\d{2})\\s*' + AP), m => [+m[1], +m[2], m[3]]],
    [new RegExp('\\b(\\d{1,2})\\s*' + AP), m => [+m[1], 0, m[2]]],
    // "3 ng hapon", "7:30 in the evening"
    [/\b(\d{1,2})(?::(\d{2}))?(?=\s+(?:ng\s+|in\s+the\s+|sa\s+)(?:madaling araw|umaga|tanghali|hapon|gabi|morning|afternoon|evening|night)\b)/, m => [+m[1], m[2] ? +m[2] : 0, null]],
  ];
  function extractTime(text) {
    for (const [re, get] of TIME_PATTERNS) {
      const m = text.match(re);
      if (!m) continue;
      let [h, min, ap] = get(m);
      if (!(h >= 0 && h <= 23 && min >= 0 && min <= 59)) continue;
      let end = m.index + m[0].length;
      const per = text.slice(end).match(PERIOD);
      if (ap) {
        if (ap[0] === 'p' && h < 12) h += 12;
        if (ap[0] === 'a' && h === 12) h = 0;
      } else if (per) {
        const p = per[1];
        if (/(hapon|gabi|afternoon|evening|night)/.test(p) && h < 12) h += 12;
        else if (p === 'tanghali' && h < 4) h += 12;
        else if (/(umaga|morning|madaling araw)/.test(p) && h === 12) h = 0;
      }
      if (per) end += per[0].length;
      const z = n => String(n).padStart(2, '0');
      return { time: z(h) + ':' + z(min), text: text.slice(0, m.index) + ' ' + text.slice(end) };
    }
    return { time: null, text };
  }

  const STRIP = /\b(gastos ko|gumastos ako( ng)?|nagbayad ako( ng)?( sa| para sa)?|bumili ako( ng)?|binili ko( ang)?|nag ?gastos|spent|i spent|paid|bought|for|para sa|sa|ng|ang|ko|ako|pesos?|piso|php|worth|halagang|nagkakahalaga|on|noong|nung|last|nakaraang|is|was|ay|at|around|mga|bandang|alas|costs?|cost me|price|presyo|amounting to)\b/g;

  function parse(input, now = Date.now()) {
    let original = (input || '').trim();
    // note: everything after "note / notes / tala / paalala / memo"
    let note = '';
    const nm = original.match(/\b(note|notes|tala|paalala|memo|remarks?)\b\s*[:\-]?\s*(.*)$/i);
    if (nm) { note = nm[2].trim(); original = original.slice(0, nm.index).trim(); }
    let text = norm(original).replace(/([a-z])'t\b/g, '$1 at');
    if (!text) return null;

    const d = extractDate(text, now); text = d.text;
    const tm = extractTime(text); text = tm.text;
    const amt = extractAmount(text);
    if (!amt || !(amt.value > 0)) return null;

    const isIncome = INCOME_WORDS.some(w => hasWord(text, w));
    const type = isIncome ? 'income' : 'expense';
    const category = isIncome ? 'kita' : detectCategory(text);

    let desc = text.replace(amt.raw, ' ').replace(STRIP, ' ').replace(/\b(umaga|tanghali|hapon|gabi|morning|afternoon|evening)\b/g, ' ')
      .replace(/[,.;:!?]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!desc) desc = CATEGORIES.find(c => c.id === category).name;
    desc = desc.charAt(0).toUpperCase() + desc.slice(1);

    // no time said: use the current time for today's entries
    let time = tm.time;
    if (!time && !d.explicit) { const n = new Date(now); time = String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0'); }
    if (note) note = note.charAt(0).toUpperCase() + note.slice(1);
    return { amount: Math.round(amt.value * 100) / 100, type, category, desc, date: toISODate(d.date), time, note };
  }

  function toISODate(d) {
    const z = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
  }


  // ---------- budget duration: "isang linggo", "15 araw", "hanggang sweldo", "a month" ----------
  function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function daysBetween(a, b) { // inclusive day count from a to b
    const A = new Date(a.getFullYear(), a.getMonth(), a.getDate());
    const B = new Date(b.getFullYear(), b.getMonth(), b.getDate());
    return Math.round((B - A) / 864e5) + 1;
  }
  function parseDuration(input, now = Date.now()) {
    const text = norm(input);
    if (!text) return null;
    const today = new Date(now);
    if (/(katapusan|end of (the )?month|hanggang (sa )?(dulo|katapusan))/.test(text)) {
      const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      return { days: daysBetween(today, end), label: 'hanggang katapusan' };
    }
    if (/(kinsenas|sweldo|suweldo|sahod|payday|pay day)/.test(text)) {
      // PH paydays: 15th and end of month
      let end = today.getDate() < 15 ? new Date(today.getFullYear(), today.getMonth(), 15)
                                     : new Date(today.getFullYear(), today.getMonth() + 1, 0);
      if (daysBetween(today, end) < 2) end = today.getDate() < 15 ? new Date(today.getFullYear(), today.getMonth() + 1, 0)
                                                                  : new Date(today.getFullYear(), today.getMonth() + 1, 15);
      return { days: daysBetween(today, end), label: 'hanggang sweldo' };
    }
    const amt = extractAmount(text);
    let n = amt ? amt.value : (/\b(a|an|one|isa|isang)\b/.test(text) || /(linggo|week|buwan|month|taon|year)/.test(text) ? 1 : null);
    if (/\b(half|kalahating?)\b/.test(text) && !amt) n = 0.5;
    if (n == null || !(n > 0)) return null;
    let unit = 1, word = 'araw';
    if (/(linggo|week)/.test(text)) { unit = 7; word = 'linggo'; }
    else if (/(buwan|month)/.test(text)) { unit = 30; word = 'buwan'; }
    else if (/(taon|year)/.test(text)) { unit = 365; word = 'taon'; }
    const days = Math.max(1, Math.min(366, Math.round(n * unit)));
    return { days, label: unit === 1 ? days + ' araw' : (n === 1 ? '1 ' + word : n + ' ' + word) };
  }

  const YES = /\b(oo|opo|oho|yes|yeah|yup|yep|tama|sige|okay|ok|correct|go|ayos|game|g)\b/;
  const NO = /\b(hindi|hinde|no|nope|mali|ulit|ulitin|wrong|change|palitan|cancel)\b/;
  function parseYesNo(input) {
    const t = norm(input);
    if (NO.test(t)) return false;
    if (YES.test(t)) return true;
    return null;
  }

  // ---------- voice commands ----------
  function parseCommand(input, now = Date.now()) {
    const t = norm(input).replace(/[?!.]/g, '');
    if (!t) return null;
    const amt = extractAmount(t);
    if (/(tulong|help|commands?|ano.*(pwede|puwede|kaya)|what can you do)/.test(t)) return { cmd: 'help' };
    if (/budget/.test(t) && amt && !/(dagdag|dagdagan|add|plus|bawas)/.test(t)) {
      const rest = t.replace(amt.raw, ' ');
      const dur = /(linggo|week|buwan|month|araw|day|sweldo|suweldo|sahod|kinsenas|katapusan|taon|year)/.test(rest) ? parseDuration(rest, now) : null;
      return { cmd: 'setBudget', amount: amt.value, duration: dur };
    }
    if (/^budget$|^(set|my) budget$|(bagong budget|new budget|panibagong budget|palitan.*budget|change.*budget|reset.*budget|set.*budget|budget ulit|ulitin.*budget|setup)/.test(t)) return { cmd: 'setup' };
    if (/(dagdag|dagdagan|add|plus).*budget|budget.*(dagdag|add)/.test(t) && amt) return { cmd: 'addBudget', amount: amt.value };
    if (/(undo|bawiin|burahin|bura|delete|tanggalin|alisin|remove).*(huli|last|yun|iyon|kanina)|^(undo|bawiin)$|mali yun/.test(t)) return { cmd: 'undo' };
    if (/(saan napunta|summary|buod|breakdown|report|ulat|saan ko ginastos|where did)/.test(t)) return { cmd: 'summary' };
    if (/(calendar|kalendaryo|kalendaryo)/.test(t) && !amt) return { cmd: 'calendar' };
    if (!amt && /(magkano|how much|ilan|what did|ano)/.test(t) && /(nagastos|gastos|ginastos|spent|spend|gumastos)/.test(t)) {
      const d = extractDate(t, now);
      return { cmd: 'today', date: toISODate(d.date) };
    }
    if (!amt && /(natitira|natira|balance|left|remaining|magkano pa|how much|budget ko|pera ko|kada araw|per day|daily)/.test(t)) return { cmd: 'balance' };
    if (/(developer|gumawa|about|tungkol)/.test(t) && !amt) return { cmd: 'dev' };
    if (/^(home|bahay|balik|back)$/.test(t)) return { cmd: 'home' };
    if (/(tumahimik|tahimik|mute|quiet|wag ka magsalita|huwag magsalita)/.test(t)) return { cmd: 'mute' };
    if (/(magsalita ka|unmute|speak)/.test(t)) return { cmd: 'unmute' };
    const tx = parse(input, now);
    if (tx) return { cmd: 'add', tx };
    return { cmd: 'unknown' };
  }

  const api = { parse, CATEGORIES, extractAmount, detectCategory, toISODate, parseDuration, parseYesNo, parseCommand, daysBetween, addDays, norm };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GastosParser = api;
})(typeof window !== 'undefined' ? window : globalThis);
