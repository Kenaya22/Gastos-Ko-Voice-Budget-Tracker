// Quick parser tests: run with `node test.js`
const assert = require('assert');
const { parse } = require('./parser.js');
const cases = [
  ['Jollibee 180', 180, 'pagkain', 'expense'],
  ['pamasahe 25 pesos', 25, 'transpo', 'expense'],
  ['kuryente 1,500', 1500, 'bills', 'expense'],
  ['sweldo 15000', 15000, 'kita', 'income'],
  ['kape sa starbucks 165.50', 165.5, 'pagkain', 'expense'],
  ['grocery sa puregold 2.5k', 2500, 'grocery', 'expense'],
  ['isang libo limang daan para sa upa', 1500, 'bills', 'expense'],
  ['dalawang daan at limampu pamasahe sa grab', 250, 'transpo', 'expense'],
  ['300 sa gamot kahapon', 300, 'health', 'expense'],
];
for (const [text, amount, category, type] of cases) {
  const r = parse(text);
  assert.ok(r, text);
  assert.strictEqual(r.amount, amount, text);
  assert.strictEqual(r.category, category, text);
  assert.strictEqual(r.type, type, text);
}
assert.strictEqual(parse('hello'), null);

// budget duration
const { parseDuration, parseYesNo, parseCommand } = require('./parser.js');
const now = new Date(2026, 10, 10).getTime(); // Nov 10
const durations = [['isang linggo', 7], ['15 araw', 15], ['dalawang linggo', 14], ['isang buwan', 30], ['two weeks', 14], ['hanggang sweldo', 6], ['hanggang katapusan', 21]];
for (const [text, days] of durations) assert.strictEqual(parseDuration(text, now).days, days, text);
assert.strictEqual(parseDuration('blah', now), null);

// yes / no
assert.strictEqual(parseYesNo('oo tama'), true);
assert.strictEqual(parseYesNo('hindi, ulitin'), false);
assert.strictEqual(parseYesNo('ewan'), null);

// voice commands
const cmds = [['magkano pa natitira', 'balance'], ['how much is left', 'balance'], ['magkano nagastos ko ngayon', 'today'],
  ['bagong budget', 'setup'], ['dagdag budget 500', 'addBudget'], ['undo', 'undo'], ['burahin yung huli', 'undo'],
  ['saan napunta', 'summary'], ['tulong', 'help'], ['Jollibee 180', 'add'], ['developer', 'dev'], ['asdf', 'unknown']];
for (const [text, cmd] of cmds) assert.strictEqual(parseCommand(text).cmd, cmd, text);

// dates, times, notes (Sunday Nov 29 2026, 2:05 pm)
const sun = new Date(2026, 10, 29, 14, 5).getTime();
const rich = [
  ['breakfast silog on Tuesday 910 am is 150', { amount: 150, category: 'pagkain', desc: 'Breakfast silog', date: '2026-11-24', time: '09:10' }],
  ['breakfast silog on Tuesday 9:10 a.m. is 150', { amount: 150, date: '2026-11-24', time: '09:10' }],
  ['lunch noong Martes alas dose y media 200 note with officemates', { amount: 200, desc: 'Lunch', time: '12:30', note: 'With officemates' }],
  ['dinner kahapon 7 pm 350', { amount: 350, date: '2026-11-28', time: '19:00' }],
  ['merienda 3 ng hapon 60', { amount: 60, time: '15:00' }],
  ['grab November 25 8:30 pm 245 note pauwi', { amount: 245, category: 'transpo', date: '2026-11-25', time: '20:30', note: 'Pauwi' }],
  ['load last friday 100', { amount: 100, date: '2026-11-27', time: null }],
  ['kape 250.50', { amount: 250.5, date: '2026-11-29', time: '14:05' }],
];
for (const [text, want] of rich) {
  const r = parse(text, sun);
  for (const k of Object.keys(want)) assert.strictEqual(r[k], want[k], text + ' -> ' + k);
}
const budgetCmds = [['budget 5000', 'setBudget'], ['budget ko 5000 para sa isang linggo', 'setBudget'], ['set budget to 8000 for 2 weeks', 'setBudget'], ['kalendaryo', 'calendar']];
for (const [text, cmd] of budgetCmds) assert.strictEqual(parseCommand(text, sun).cmd, cmd, text);
assert.strictEqual(parseCommand('budget ko 5000 para sa isang linggo', sun).duration.days, 7);
assert.strictEqual(parseCommand('magkano nagastos ko noong Tuesday', sun).date, '2026-11-24');

console.log(`All ${cases.length + 1 + durations.length + 4 + cmds.length + rich.length + budgetCmds.length + 2} tests passed ✅`);
