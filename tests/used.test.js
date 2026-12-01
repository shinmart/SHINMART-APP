// Продажа б/у: строка в ПРОДАЖИ, формулы СЕБЕС/МАРЖА, отказы. Запуск: node tests/used.test.js
// Модель, а не настоящая таблица (LESSONS L-015).
const fs = require('fs');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const cells = {};   // 'r,c' -> {v,f}
const rng = (r, c) => ({ setValue(x) { (cells[r + ',' + c] = cells[r + ',' + c] || {}).v = x; return this; }, setFormula(f) { (cells[r + ',' + c] = cells[r + ',' + c] || {}).f = f; return this; },
  getValue() { return (cells[r + ',' + c] || {}).v; }, setNumberFormat() { return this; } });
const ps = { getRange: (r, c) => rng(r, c) };
const colL = n => String.fromCharCode(64 + n);
global.normKeyText = v => String(v).replace(/\s+/g, ' ').trim();
global.appNum_ = v => { const n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? n : 0; };
global.APP_PAYS = ['нал', 'QR', 'Kaspi', 'рассрочка'];
global.SHEETS = { PRODAJI: 'ПРОДАЖИ' };
global.PRODAJI_HEADERS = {};
global.DATA_START_ROW = 4;
global.APP_PH_EXTRA = {};
const logs = []; let rebuild = 0;
global.appGuard_ = (p, w, fn) => { try { return fn('owner@x.kz'); } catch (e) { return { ok: false, error: e.message }; } };
global.getSS_ = () => ({ getSpreadsheetTimeZone: () => 'Asia/Almaty', getSheetByName: () => ps });
global.Utilities = { parseDate: s => new Date(s + 'T00:00:00') };
global.getHeaderMap = () => ({});
global.resolveCols = () => ({ size: 1, brand: 2, qty: 4 });
global.findProdajiPriceCol = () => 3;
global.appCols_ = () => ({ sum: 6, sebes: 7, marja: 8 });
global.appToday_ = () => '2026-12-01';
global.colLetter = colL;
global.appPlaceSaleRow_ = () => 10;
global.appWriteSaleCells_ = (sh, row, ph, pc, px, v) => { sh.getRange(row, ph.size).setValue(v.size); sh.getRange(row, ph.brand).setValue(v.name); sh.getRange(row, pc).setValue(v.price); sh.getRange(row, ph.qty).setValue(v.qty); };
global.appLog_ = (...a) => logs.push(a);
global.appTodayPack_ = d => ({ sales: { date: d, rows: [] } });
global.PropertiesService = { getScriptProperties: () => ({ setProperty: () => { rebuild++; } }) };
eval(fs.readFileSync(__dirname + '/../apps-script/Used.gs', 'utf8') + '\nglobalThis.T={appAddUsedSale,usedName_};');

ok(T.usedName_('Бриджстоун') === 'Б/У Бриджстоун', 'к названию добавляется «Б/У »');
ok(T.usedName_('б/у Кама') === 'б/у Кама', 'уже есть «б/у» — второй раз не добавляем');
const r = T.appAddUsedSale({ size: '205/55/16', name: 'Michelin', qty: 4, price: 12000, cost: 8000, pay: 'нал', date: '2026-12-01' });
ok(r.ok && r.row === 10, 'строка записана: ' + JSON.stringify(r));
ok(cells['10,1'].v === '205/55/16' && cells['10,2'].v === 'Б/У Michelin' && cells['10,4'].v === 4 && cells['10,3'].v === 12000, 'размер, название, штуки, цена в строке');
ok(cells['10,7'].f === '=8000*D10', 'СЕБЕС = купил за × штуки (формула): ' + cells['10,7'].f);
ok(cells['10,8'].f === '=F10-G10', 'МАРЖА = СУММА − СЕБЕС (формула): ' + cells['10,8'].f);
ok(logs.length === 1 && logs[0][1] === 'ПРОДАЖА' && logs[0][4] === '205/55/16|||Б/У Michelin', 'в журнал действий пишется как обычная продажа (работает «Отменить»)');
ok(rebuild === 1, 'флаг пересчёта выставлен');
const r2 = T.appAddUsedSale({ size: '195/65/15', name: 'Кама', qty: 2, price: 5000 });
ok(r2.ok && cells['10,7'].f === '=0*D10', 'без «купил за» себестоимость 0');
ok(!T.appAddUsedSale({ size: 'шина', name: 'x', qty: 1, price: 1 }).ok, 'размер без «/» не принимается');
ok(!T.appAddUsedSale({ size: '1/1', name: '', qty: 1, price: 1 }).ok, 'пустое название не принимается');
ok(!T.appAddUsedSale({ size: '1/1', name: 'x', qty: 0, price: 1 }).ok, 'нулевые штуки не принимаются');
ok(!T.appAddUsedSale({ size: '1/1', name: 'x', qty: 1, price: 0 }).ok, 'нулевая цена не принимается');
ok(!T.appAddUsedSale({ size: '1/1', name: '=1+1', qty: 1, price: 5 }).ok, 'название со знаком = не принимается');
process.exit(fails ? 1 : 0);
