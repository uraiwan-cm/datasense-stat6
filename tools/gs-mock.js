/* ชีตจำลองสำหรับรัน apps-script/Code.gs ใน Node เพื่อทดสอบ (ไม่แตะ Google จริง) */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');

function load(config) {
  const sheets = {}, props = {};
  const sheet = () => {
    const rows = [];
    // เลียนแบบ Sheets: เครื่องหมาย ' นำหน้าหมายถึง "เป็นข้อความ" และไม่ถูกเก็บเป็นส่วนของค่า
    const keep = (v) => typeof v === 'string' && v.charAt(0) === "'" ? v.slice(1) : v;
    return {
      rows,
      getLastRow: () => rows.length,
      getMaxRows: () => 1000,
      appendRow: (r) => { rows.push(r.map(keep)); },
      deleteRow: (n) => { rows.splice(n - 1, 1); },
      setFrozenRows: () => {},
      getRange: (r, c, nr = 1, nc = 1) => {
        const range = {
          getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => { const v = (rows[r - 1 + i] || [])[c - 1 + j]; return v === undefined ? '' : v; })),
          setValues: (vals) => { vals.forEach((row, i) => row.forEach((v, j) => { rows[r - 1 + i][c - 1 + j] = keep(v); })); return range; },
          setValue: (v) => { rows[r - 1][c - 1] = keep(v); return range; },
          setFontWeight: () => range, setBackground: () => range, setNumberFormat: () => range
        };
        return range;
      }
    };
  };
  const signed = (buf) => Array.from(buf, (b) => (b > 127 ? b - 256 : b));   // Apps Script คืน byte แบบมีเครื่องหมาย
  const tokens = {};
  const ctx = {
    console, Date, JSON, String, Number, Math,
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: (n) => sheets[n] || null, insertSheet: (n) => (sheets[n] = sheet()), getSpreadsheetTimeZone: () => 'Asia/Bangkok' }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
    LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ text: t, setMimeType() { return this; } }) },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'sha256' },
      getUuid: () => crypto.randomUUID(),
      computeDigest: (a, t) => signed(crypto.createHash('sha256').update(t, 'utf8').digest()),
      computeHmacSha256Signature: (t, k) => signed(crypto.createHmac('sha256', k).update(t, 'utf8').digest()),
      formatDate: (d) => d.toISOString().slice(0, 10)
    },
    UrlFetchApp: {
      fetch: (url) => {
        const t = tokens[decodeURIComponent(url.split('id_token=')[1])];
        return { getResponseCode: () => (t ? 200 : 400), getContentText: () => JSON.stringify(t || {}) };
      }
    }
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Code.gs'), 'utf8'), ctx);
  Object.assign(ctx, config || {});
  return {
    ctx, sheets, tokens,
    post: (body) => JSON.parse(ctx.doPost({ postData: { contents: typeof body === 'string' ? body : JSON.stringify(body) } }).text),
    get: (parameter) => JSON.parse(ctx.doGet({ parameter }).text)
  };
}
/** ค่าที่ Google tokeninfo จะคืนสำหรับ token จำลอง */
const claims = (client, sub, email, name, extra) => Object.assign({ aud: client, iss: 'https://accounts.google.com', exp: String(Math.floor(Date.now() / 1000) + 3600), email_verified: 'true', sub, email, name }, extra || {});
module.exports = { load, claims };
