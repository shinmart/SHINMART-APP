// Поиск по размеру: любые разделители и слитный набор
const fs = require('fs'), assert = require('assert');
const src = fs.readFileSync(__dirname + '/../apps-script/Index.html', 'utf8');
const a = src.indexOf('function parseQ('), b = src.indexOf('function sortItems(');
const { parseQ, matches } = new Function(src.slice(a, b) + '; return {parseQ, matches};')();
const items = [{ s: '215/55/17', n: 'Test', t: 'зима', br: 'Nokian' }, { s: '205/55/16', n: 'X', t: 'лето', br: '' }];
const f = q => items.filter(it => matches(it, parseQ(q))).map(it => it.s);
['215-55-17', '215/55/17', '215 55 17', '2155517', '215.55.17', '215x55R17', '215/55R17', '215,55,17', '21555517', '215-55-17 nokian', ' 215  55  17 '].forEach(q =>
  assert.deepStrictEqual(f(q), ['215/55/17'], q));
assert.deepStrictEqual(f('2055516'), ['205/55/16']);
assert.deepStrictEqual(f('2155'), ['215/55/17']);
assert.deepStrictEqual(f('nokian'), ['215/55/17']);
assert.deepStrictEqual(f('9999999'), []);
console.log('search ok');
