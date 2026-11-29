// Итоговые строки дня из листа и резерв по предоплате. Запуск: node tests/day-stats-reserve.test.js
const fs = require('fs');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const src = fs.readFileSync(__dirname + '/../apps-script/WebApp.gs', 'utf8');
function fn(name) {   // текст функции по имени (до закрывающей скобки на нулевом отступе)
  const a = src.indexOf('function ' + name + '('); const b = src.indexOf('\n}\n', a);
  if (a < 0 || b < 0) throw new Error('нет функции ' + name);
  return src.slice(a, b + 3);
}
let store = {};
global.PropertiesService = { getScriptProperties: () => ({ getProperty: k => store[k] || null, setProperty: (k, v) => { store[k] = v; } }) };
global.APP_CM = '— ';
const code = ['appNum_', 'appReserves_', 'appReservesSave_', 'appApplyReserve_', 'appParseSales_'].map(fn).join('\n') +
  '\nfunction appDay_(d){ return d.toISOString().slice(0,10); }\nfunction appIsWo_(p){ return false; }\nglobalThis.T={appApplyReserve_,appReservesSave_,appParseSales_};';
eval(code);

// резерв: позиция уходит из остатка, пока не снят
const data = { items: [{ k: '195/65/15|||АТТАР', o: 53 }, { k: '225/55/18|||САННИ', o: 80 }] };
ok(T.appApplyReserve_(data).items[0].o === 53 && !T.appApplyReserve_(data).items[0].rs, 'без резерва остаток прежний');
T.appReservesSave_({ 100: { k: '195/65/15|||АТТАР', q: 4, d: '2026-11-29' }, 101: { k: '195/65/15|||АТТАР', q: 2, d: '2026-11-29' } });
const r = T.appApplyReserve_(data);
ok(r.items[0].o === 47 && r.items[0].rs === 6, 'два резерва по 4 и 2 шт: 53 → 47');
ok(r.items[1].o === 80, 'другая позиция не меняется');
ok(data.items[0].o === 53, 'кэш индекса не портится');
T.appReservesSave_({ 100: { k: '225/55/18|||САННИ', q: 99, d: 'x' } });
ok(T.appApplyReserve_(data).items[1].o === 0, 'остаток не уходит в минус');

// итоговые строки дня читаются из колонки ЦЕНА
const D1 = new Date('2026-11-27T00:00:00Z');
const v = [
  [D1, 'пт', '', '', '', '', '', ''],
  ['195/65/15', 'АТТАР', 25900, 4, '', 103600, 80000, 23600],
  ['процентное соотношение дня к обороту', '', 0.2306, 181, '', 5830600, 4596617, 1344383],
  ['процентное соотношение дня к себестоимости', '', 0.2925, '', '', '', '', ''],
  ['маржа на 1 шт (день)', '', 7428, '', '', '', '', '']
];
const out = [];
T.appParseSales_(v, 4, 'x', { size: 1, brand: 2, qty: 4 }, 3, { marja: 8, sebes: 7 }, out);
ok(out.length === 1, 'итоговые строки не считаются продажами');
const st = out.stats && out.stats['2026-11-27'];
ok(st && st.turn === 0.2306 && st.cost === 0.2925 && st.unit === 7428, 'значения дня найдены: ' + JSON.stringify(st));
process.exit(fails ? 1 : 0);
