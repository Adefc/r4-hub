// Apps Script untuk Google Sheet "Fokus Kalender R4" (Beranda: Fokus Bulan Ini, sinkron antar perangkat).
// Pasang di sheet itu: Ekstensi > Apps Script, tempel, Deploy > Deployment baru > Aplikasi web,
// Jalankan sebagai: Saya, Yang memiliki akses: Siapa saja. Alamat /exec masuk ke sync/data/sync.json (terkunci).
const SHEET = 'fokus';
function rows_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET);
  const d = (x) => (x instanceof Date ? Utilities.formatDate(x, 'Asia/Makassar', 'yyyy-MM-dd') : String(x));
  return sh.getDataRange().getValues().slice(1).filter((r) => r[0] && r[1])
    .map((r) => ({ start: d(r[0]), end: d(r[1]), op: String(r[2]), label: String(r[3]), color: String(r[4]) }));
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doGet() { return out_({ ok: true, list: rows_() }); }
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const list = JSON.parse(e.postData.contents).list;
    if (!Array.isArray(list) || list.length > 200) return out_({ ok: false });
    const day = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s);
    const rows = list.filter((f) => f && day(f.start) && day(f.end)).map((f) => [f.start, f.end,
      String(f.op || '').slice(0, 20), String(f.label || '').slice(0, 40), /^#[0-9a-f]{6}$/i.test(f.color) ? f.color : '']);
    const sh = SpreadsheetApp.getActive().getSheetByName(SHEET);
    if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 5).clearContent();
    if (rows.length) sh.getRange(2, 1, rows.length, 5).setNumberFormat('@').setValues(rows);
    return out_({ ok: true, list: rows_() });
  } finally { lock.releaseLock(); }
}
