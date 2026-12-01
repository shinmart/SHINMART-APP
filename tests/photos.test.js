// Фото позиций: разбор ссылки, ключи, карта из БАЗА. Запуск: node tests/photos.test.js
const fs = require('fs');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
global.normKeyText = v => String(v).replace(/\s+/g, ' ').trim();
global.appKey_ = (s, n) => String(s).toUpperCase() + '|||' + String(n).toUpperCase();
global.BAZA_HEADERS = { art: 'АРТИКУЛ ТОВАРА', size: 'РАЗМЕР', name: 'НАИМЕНОВАНИЕ ДЛЯ ПРАЙСА' };
global.SHEETS = { BAZA: 'БАЗА' };
// модель листа БАЗА
const grid = [['АРТИКУЛ ТОВАРА', 'РАЗМЕР', 'НАИМЕНОВАНИЕ ДЛЯ ПРАЙСА', 'ФОТО', 'ФОТО ПРИЛОЖЕНИЕ'],
  ['A1', '195/65/15', 'АТТАР', 'https://github.com/x/y/blob/main/a.png', 'https://drive.google.com/file/d/1AbCdEfGhIjKlMn/view?usp=drivesdk'],
  ['A2', '205/55/16', 'КАМА  ЕВРО', '', '']];
const sheet = { getLastRow: () => grid.length, getLastColumn: () => grid[0].length,
  getRange: (r, c, nr, nc) => ({ getValues: () => { const o = []; for (let i = 0; i < (nr || 1); i++) { const row = []; for (let j = 0; j < (nc || 1); j++) row.push((grid[r - 1 + i] || [])[c - 1 + j]); o.push(row); } return o; } }) };
global.getHeaderMap = sh => { const m = {}; grid[0].forEach((h, i) => { m[String(h).trim().toUpperCase()] = i + 1; }); return m; };
global.getSS_ = () => ({ getSheetByName: () => sheet });
const src = fs.readFileSync(__dirname + '/../apps-script/Photos.gs', 'utf8');
eval(src + '\nglobalThis.T={photoIdFromUrl_,photoKey_,photoMap_,photoCols_};');

ok(T.photoIdFromUrl_('https://drive.google.com/file/d/1AbCdEfGhIjKlMn/view?usp=drivesdk') === '1AbCdEfGhIjKlMn', 'id из ссылки /d/');
ok(T.photoIdFromUrl_('https://drive.google.com/open?id=1AbCdEfGhIjKlMn') === '1AbCdEfGhIjKlMn', 'id из ссылки ?id=');
ok(T.photoIdFromUrl_('https://github.com/x/y/blob/main/a.png') === '', 'ссылка не с Drive не считается фото приложения');
ok(T.photoKey_('195/65/15|||аттар') === '195/65/15|||АТТАР', 'ключ позиции без учёта регистра');
const m = T.photoMap_();
ok(m['195/65/15|||АТТАР'] === '1AbCdEfGhIjKlMn', 'карта: найден файл позиции');
ok(!m['205/55/16|||КАМА ЕВРО'], 'карта: у позиции без фото записи нет');
ok(T.photoCols_(sheet, false).ph === 5, 'столбец ФОТО ПРИЛОЖЕНИЕ найден, ФОТО не путается с ним');
process.exit(fails ? 1 : 0);
