// Сводка дня: нал в кассе. Запуск: node tests/day-cash.test.js
const fs = require('fs');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const src = fs.readFileSync(__dirname + '/../apps-script/Index.html', 'utf8');
const a = src.indexOf('function dayCash(s){'); const b = src.indexOf('\nfunction dayCashHtml', a);
if (a < 0 || b < 0) throw new Error('нет dayCash');
eval(src.slice(a, b) + '\nglobalThis.dayCash=dayCash;');
const s = {
  rows: [
    { q: 4, pr: 10000, y: 'нал' }, { q: 2, pr: 20000, y: 'Kaspi' }, { q: 1, pr: 5000, y: '' },
    { q: 1, pr: 7000, y: 'СПИСАНИЕ' }, { q: 1, pr: 3000, y: 'ВОЗВРАТ', ret: 1 }
  ],
  exp: [{ k: 'exp', sum: 6000 }, { k: 'rent', sum: 15000 }, { k: 'pre', sum: 20000 }]
};
const c = dayCash(s);
ok(c.cash === 40000 + 15000 + 20000 - 6000, 'нал в кассе = нал + аренда + предоплаты − расходы: ' + c.cash);
ok(c.exp === 6000, 'расходы только красные строки');
ok(c.nopay === 5000, 'продажи без способа оплаты считаются отдельно');
const e = dayCash({ rows: [], exp: [] });
ok(e.cash === 0 && e.exp === 0 && e.nopay === 0, 'пустой день — нули');
process.exit(fails ? 1 : 0);
