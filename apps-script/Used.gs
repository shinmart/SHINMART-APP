// ================================================================
// ПРОДАЖА Б/У ШИН: обычная строка продажи дня с пометкой «Б/У», без прихода и склада.
// СЕБЕС = «купил за» × штуки, МАРЖА = СУММА − СЕБЕС (формулы, английский синтаксис).
// Старый пересчёт FIFO такие строки не трогает: партии в ЗАКУПКИ нет.
// Сценарий: docs/business/used.md. Контракт: docs/api/SPEC_APP.md.
// ================================================================

function usedName_(name) {
  const n = normKeyText(name || '');
  return /^Б\s*\/\s*У(\s|$)/i.test(n) ? n : 'Б/У ' + n;
}

function appAddUsedSale(p) {
  return appGuard_(p, true, email => {
    const size = normKeyText(p.size || '');
    const name0 = normKeyText(p.name || '');
    const qty = Math.round(appNum_(p.qty));
    const price = appNum_(p.price);
    const cost = Math.max(0, appNum_(p.cost));
    if (!size || size.indexOf('/') === -1) throw new Error('Укажите размер с косой чертой, например 205/55/16.');
    if (!name0) throw new Error('Напишите название: бренд и модель.');
    if (/^[=+\-@]/.test(name0) || /^[=+\-@]/.test(size)) throw new Error('Текст не должен начинаться со знака = + - @.');
    if (!(qty > 0)) throw new Error('Количество должно быть больше нуля.');
    if (!(price > 0)) throw new Error('Укажите цену продажи.');
    const name = usedName_(name0).slice(0, 120);
    const pay = APP_PAYS.indexOf(p.pay) !== -1 ? p.pay : 'нал';
    const ss = getSS_();
    const tz = ss.getSpreadsheetTimeZone();
    const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(p.date || '') ? p.date : appToday_();
    const dateObj = Utilities.parseDate(dateStr, tz, 'yyyy-MM-dd');
    const ps = ss.getSheetByName(SHEETS.PRODAJI);
    const map = getHeaderMap(ps);
    const ph = resolveCols(map, PRODAJI_HEADERS, SHEETS.PRODAJI, ['size', 'brand', 'qty']);
    const priceCol = findProdajiPriceCol(ps);
    if (!priceCol) throw new Error('На листе ' + SHEETS.PRODAJI + ' не найдена колонка ЦЕНА.');
    const px = appCols_(map, APP_PH_EXTRA);
    if (!px.sum || !px.sebes || !px.marja) throw new Error('На листе ПРОДАЖИ не найдены колонки СУММА, СЕБЕС, МАРЖА.');
    const r = appPlaceSaleRow_(ps, tz, dateStr, 1);
    appWriteSaleCells_(ps, r, ph, priceCol, px, { size: size, name: name, qty: qty, price: price, pay: pay }, email, dateObj);
    ps.getRange(r, px.sebes).setFormula('=' + String(cost) + '*' + colLetter(ph.qty) + r);
    ps.getRange(r, px.marja).setFormula('=' + colLetter(px.sum) + r + '-' + colLetter(px.sebes) + r);
    appLog_(email, 'ПРОДАЖА', SHEETS.PRODAJI, r, size + '|||' + name, qty, price, [size, name, qty, price].join('|'));
    try { PropertiesService.getScriptProperties().setProperty('needsRebuild', 'true'); } catch (e) { console.error(e); }
    return Object.assign({ ok: true, row: r }, appTodayPack_(dateStr));
  });
}
