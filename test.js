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

console.log(`All ${cases.length + 1 + durations.length + 4 + cmds.length} tests passed ✅`);
