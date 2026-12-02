// Страница «Дни»: appDaysSummary. Запуск: node tests/days.test.js
const fs = require('fs');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const src = fs.readFileSync(__dirname + '/../apps-script/WebApp.gs', 'utf8');
const a = src.indexOf('function appDaysSummary('); const b = src.indexOf('\n}\n', a);
if (a < 0) throw new Error('нет appDaysSummary');
const asked = [];
global.appGuard_ = (p, w, fn) => fn('x@x');
global.appToday_ = () => '2026-12-02';
global.getSS_ = () => ({ getSpreadsheetTimeZone: () => 'Asia/Almaty' });
global.appSalesOfDay_ = day => {
  asked.push(day);
  if (day === '2026-11-30') throw new Error('битый блок');
  if (day === '2026-12-02') return { date: day, qty: 3, sum: 30000, margin: 6000, rows: [{ q: 3, pr: 10000, y: 'нал', m: 6000, n: 'лишнее', s: 'лишнее' }], exp: [{ k: 'exp', sum: 1000, text: 'лишнее' }] };
  return { date: day, qty: 0, sum: 0, margin: 0, rows: [], exp: [] };
};
eval(src.slice(a, b + 3) + '\nglobalThis.appDaysSummary=appDaysSummary;');
const r = appDaysSummary({ n: 3 });
ok(r.ok && r.days.length === 3, 'три дня по запросу');
ok(asked.join() === '2026-12-02,2026-12-01,2026-11-30', 'свежие сверху, шаг в один день: ' + asked.join());
ok(r.days[0].sum === 30000 && r.days[0].rows.length === 1 && Object.keys(r.days[0].rows[0]).sort().join() === 'm,pr,q,ret,y', 'строки урезаны до нужных полей');
ok(Object.keys(r.days[0].exp[0]).sort().join() === 'k,sum', 'расходы урезаны');
ok(r.days[2].err === 1 && r.days[2].rows.length === 0, 'битый день не ломает список');
ok(appDaysSummary({ n: 500 }).days.length === 31, 'не больше 31 дня за запрос');
ok(appDaysSummary({}).days.length === 14, 'по умолчанию 14 дней');
const c = appDaysSummary({ to: '2026-03-01', n: 2 });
ok(c.days[1].date === '2026-02-28', 'переход через месяц: ' + c.days[1].date);
process.exit(fails ? 1 : 0);
