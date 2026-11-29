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
console.log(`All ${cases.length + 1} parser tests passed ✅`);
