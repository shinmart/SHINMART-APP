// ================================================================
// ФОТО ПОЗИЦИЙ: файл в папке Drive, ссылка в БАЗА, столбец «ФОТО ПРИЛОЖЕНИЕ».
// Столбец «ФОТО» не трогаем: в нём ссылки для сайта.
// Сценарий: docs/business/photos.md. Контракт: docs/api/SPEC_APP.md.
// ================================================================

const PHOTO_HEADER = 'ФОТО ПРИЛОЖЕНИЕ';
const PHOTO_FOLDER_NAME = 'ШИНМАРТ фото шин';

function photoIdFromUrl_(u) {
  const s = String(u || '');
  const m = /\/d\/([\w-]{10,})/.exec(s) || /[?&]id=([\w-]{10,})/.exec(s);
  return m ? m[1] : '';
}

function photoFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('PHOTO_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { /* создадим заново */ } }
  const f = DriveApp.createFolder(PHOTO_FOLDER_NAME);
  props.setProperty('PHOTO_FOLDER_ID', f.getId());
  return f;
}

// Колонки БАЗА: размер, название, фото-приложения (создаёт заголовок справа, если create)
function photoCols_(bs, create) {
  const hm = getHeaderMap(bs);
  const size = hm[BAZA_HEADERS.size.toUpperCase()];
  const name = hm[BAZA_HEADERS.name.toUpperCase()];
  if (!size || !name) throw new Error('На листе БАЗА нет столбцов РАЗМЕР и НАИМЕНОВАНИЕ ДЛЯ ПРАЙСА.');
  let ph = hm[PHOTO_HEADER];
  if (!ph && create) {
    ph = Math.max(bs.getLastColumn(), 1) + 1;
    bs.getRange(1, ph).setValue(PHOTO_HEADER);
  }
  return { size: size, name: name, ph: ph || 0 };
}

// Ключ позиции приложения «размер|||название» → ключ для сравнения со строками БАЗА
function photoKey_(k) {
  const a = String(k || '').split('|||');
  return appKey_(normKeyText(a[0] || ''), normKeyText(a[1] || ''));
}

// Карта «ключ позиции → id файла» из БАЗА (для индекса). Пусто, если столбца ещё нет.
function photoMap_() {
  const bs = getSS_().getSheetByName(SHEETS.BAZA);
  if (!bs || bs.getLastRow() < 2) return {};
  const c = photoCols_(bs, false);
  if (!c.ph) return {};
  const n = bs.getLastRow() - 1;
  const col = x => bs.getRange(2, x, n, 1).getValues();
  const sz = col(c.size), nm = col(c.name), ph = col(c.ph);
  const out = {};
  for (let i = 0; i < n; i++) {
    const id = photoIdFromUrl_(ph[i][0]);
    if (!id) continue;
    const s = normKeyText(sz[i][0] || ''), t = normKeyText(nm[i][0] || '');
    if (s && t) out[appKey_(s, t)] = id;
  }
  return out;
}

// Сохранить фото позиции. p.k — ключ позиции, p.b64 — картинка (уже уменьшенная на телефоне).
function appPhotoSave(p) {
  return appGuard_(p, true, email => {
    const b64 = String(p.b64 || '');
    if (!b64) throw new Error('Файл пустой.');
    if (b64.length > 4 * 1024 * 1024) throw new Error('Фото слишком большое. Сделайте поменьше.');
    const want = photoKey_(p.k);
    if (want === '|||') throw new Error('Не указана позиция.');
    const bs = getSS_().getSheetByName(SHEETS.BAZA);
    if (!bs || bs.getLastRow() < 2) throw new Error('Этой позиции нет в листе БАЗА, фото некуда привязать.');
    const c = photoCols_(bs, true);
    const n = bs.getLastRow() - 1;
    const sz = bs.getRange(2, c.size, n, 1).getValues();
    const nm = bs.getRange(2, c.name, n, 1).getValues();
    const rows = [];
    for (let i = 0; i < n; i++) {
      if (appKey_(normKeyText(sz[i][0] || ''), normKeyText(nm[i][0] || '')) === want) rows.push(i + 2);
    }
    if (!rows.length) throw new Error('Этой позиции нет в листе БАЗА, фото некуда привязать.');
    const mime = /^image\/(jpeg|png|webp)$/.test(p.mime) ? p.mime : 'image/jpeg';
    const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
    const title = String(p.k).replace(/\|\|\|/g, ' ').replace(/[\\/:*?"<>|]/g, '').slice(0, 80);
    const tz = getSS_().getSpreadsheetTimeZone();
    const stamp = Utilities.formatDate(new Date(), tz, 'yyyyMMdd_HHmmss');
    const file = photoFolder_().createFile(Utilities.newBlob(Utilities.base64Decode(b64), mime, title + ' ' + stamp + '.' + ext));
    APP_ALLOWED.forEach(a => {
      const m = String(a).toLowerCase();
      if (m === email) return;
      try { file.addViewer(m); } catch (e) { /* аккаунт не Google или нет прав — пропускаем */ }
    });
    const oldId = photoIdFromUrl_(bs.getRange(rows[0], c.ph).getValue());
    const url = file.getUrl();
    rows.forEach(r => bs.getRange(r, c.ph).setValue(url));
    if (oldId) { try { DriveApp.getFileById(oldId).setTrashed(true); } catch (e) { /* уже удалён */ } }
    appLog_(email, 'ФОТО', SHEETS.BAZA, rows[0], String(p.k), '', '', file.getId());
    return { ok: true, id: file.getId(), url: url };
  });
}

// Отдать фото картинкой (data-URL), чтобы не зависеть от входа в Google на телефоне.
function appPhotoGet(p) {
  return appGuard_(p, false, email => {
    const id = photoMap_()[photoKey_(p.k)];
    if (!id) throw new Error('У этой позиции пока нет фото.');
    const blob = DriveApp.getFileById(id).getBlob();
    return { ok: true, data: 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes()) };
  });
}
