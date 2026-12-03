/**
 * DataSense — Google Apps Script รับข้อมูลจากเว็บลง Google Sheets (3 ชีต)
 *   Progress : การเข้าเรียน/เวลา/แบบฝึกหัดรายคาบ (อัปเดตแถวเดิมถ้า uid + คาบ ซ้ำ)
 *   Tests    : ผลแบบทดสอบก่อน/หลังเรียน (1 แถวต่อ 1 ครั้งที่ส่ง; id ซ้ำจะไม่เพิ่ม)
 *   Survey   : แบบประเมินความพึงพอใจ (1 แถวต่อ 1 ครั้งที่ส่ง)
 * วิธีติดตั้งดูที่ docs/คู่มือติดตั้ง-GoogleSheets.md
 *
 * เว็บส่งข้อมูลแบบ POST (text/plain) ที่มีฟิลด์ type = 'progress' (หรือไม่มี) | 'test' | 'survey'
 * ครูดึงข้อมูลกลับด้วย GET ?action=read&tk=<TEACHER_KEY> (ต้องตั้ง TEACHER_KEY ก่อน)
 * หรือเข้าสู่ระบบด้วย Google ด้วยอีเมลครู: ตั้ง Script property ชื่อ TEACHER_EMAILS (คั่นด้วยจุลภาค) ใน Project Settings ของ Apps Script
 * (เก็บอีเมลไว้ตรงนั้น ไม่เขียนลงในโค้ด เพราะโค้ดชุดนี้เผยแพร่สาธารณะ)
 */
var SECRET_KEY = '';      // ใส่รหัสเดียวกับ key ใน js/config.js (ว่างไว้ = ไม่ตรวจ)
var CLASS_PUBLIC = true;  // true = หน้า "ข้อมูลของห้องเรา" ดึงข้อมูลห้องแบบไม่ระบุชื่อได้ (ไม่มี uid/ชื่อ) · false = ปิด
var BOARD_PUBLIC = true;  // true = หน้า "ตารางคะแนนประจำสัปดาห์" ดึงอันดับได้ (เฉพาะชื่อเล่น ห้อง XP ของคนที่สมัครใจ) · false = ปิด
var TEACHER_KEY = '';     // รหัสสำหรับให้หน้าครูดึงข้อมูล (ว่างไว้ = ปิดการดึงข้อมูล ปลอดภัยที่สุด)
var GOOGLE_CLIENT_ID = ''; // เข้าสู่ระบบด้วย Google: ใส่ค่าเดียวกับ googleClientId ใน js/config.js (ว่างไว้ = ไม่บังคับ login)
var ALLOWED_DOMAINS = [];  // จำกัดโดเมนอีเมล เช่น ['school.ac.th'] · ว่าง [] = บัญชี Google ใดก็ได้
var SESSION_HOURS = 12;    // หลัง login ใช้งานได้กี่ชั่วโมง
var STATE_CHUNK = 45000;   // ความก้าวหน้าข้ามเครื่อง: ช่องหนึ่งของ Sheets เก็บได้ไม่เกิน 50,000 ตัวอักษร
var STATE_DEVICES = 8;     // เก็บสำเนาได้กี่เครื่องต่อ 1 บัญชี (เกินแล้วลบเครื่องที่ไม่ได้ใช้นานสุด)

var SHEETS = {
  Students: ['uid', 'อีเมล', 'ชื่อ', 'เลขที่', 'ห้อง', 'เข้าครั้งแรก', 'เข้าล่าสุด'],
  State: ['uid', 'เครื่อง', 'บันทึกล่าสุด', 'ข้อมูล 1', 'ข้อมูล 2', 'ข้อมูล 3', 'ข้อมูล 4'],
  Progress: ['uid', 'ชื่อ', 'เลขที่', 'ห้อง', 'คาบ (0=หน้าแรก)', 'เวลาเรียน (วินาที)', 'เวลาเรียน (นาที)',
    'จำนวนครั้งที่เข้า', 'ลองทำเองถูก', 'ลองทำเองทั้งหมด', 'คะแนนเช็กความเข้าใจ', 'เต็มเช็กความเข้าใจ', 'เรียนจบ (1=จบ)', 'บันทึกล่าสุด', 'ฝึกเพิ่มถูก', 'ฝึกเพิ่มทั้งหมด'],
  Tests: ['id', 'เวลาส่ง', 'uid', 'ชื่อ', 'เลขที่', 'ห้อง', 'ชนิด (pre/post)', 'คะแนน', 'เต็ม', 'คำตอบ (A-D)', 'เวลาที่ใช้ (วินาที)', 'รายหัวข้อ (JSON)'],
  ClassData: ['uid', 'เวลา', 'ห้อง', 'ส่วนสูง (ซม.)', 'เวลานอน (ชม.)', 'เวลาหน้าจอ (ชม.)', 'เวลาเดินทาง (นาที)', 'ค่าใช้จ่ายต่อวัน (บาท)'],
  Weekly: ['uid', 'สัปดาห์ (วันจันทร์)', 'ชื่อเล่น', 'ห้อง', 'XP สัปดาห์นี้', 'XP รวม', 'ระดับ', 'อัปเดตล่าสุด', 'อวตาร'],
  Confused: ['uid', 'คาบ', 'ตัวอย่าง (id)', 'ขั้นที่', 'ชื่อขั้น', 'ติดอยู่ (1/0)', 'อัปเดตล่าสุด'],
  Survey: ['id', 'เวลาส่ง', 'uid', 'ชื่อ', 'เลขที่', 'ห้อง', 'ค่าเฉลี่ย', 'คะแนนรายข้อ (JSON)', 'สิ่งที่ชอบ', 'สิ่งที่ควรปรับปรุง']
};

function getSheet_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    var h = SHEETS[name];
    sh.appendRow(h);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, h.length).setFontWeight('bold').setBackground('#dbeafe');
  }
  textFormat_(sh, name);
  return sh;
}

// Google Sheets แปลงข้อความอย่าง "6/9" เป็นวันที่ให้เอง (ห้อง 6/9 → 5 ก.ย.) จึงตั้งคอลัมน์ที่เป็นข้อความให้เป็น "ข้อความธรรมดา" (ทำครั้งเดียวต่อแผ่น)
var TEXT_COLS = ['uid', 'อีเมล', 'เลขที่', 'id', 'ชื่อ', 'ห้อง', 'ชื่อเล่น', 'ตัวอย่าง (id)', 'ชื่อขั้น', 'เครื่อง', 'ข้อมูล 1', 'ข้อมูล 2', 'ข้อมูล 3', 'ข้อมูล 4'];
// ค่าที่หน้าตาเหมือนวันที่/ตัวเลข (เช่น ห้อง 6/9) ใส่เครื่องหมาย ' นำหน้า เพื่อบังคับให้ Sheets เก็บเป็นข้อความ
function t_(v) {
  v = String(v === undefined || v === null ? '' : v);
  return /^[0-9/.:-]+$/.test(v) ? "'" + v : v;
}
function clean_(v, max) {
  v = String(v === undefined || v === null ? '' : v).replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}
function textFormat_(sh, name) {
  var props = PropertiesService.getScriptProperties(), k = 'fmt1_' + name;
  if (props.getProperty(k)) return;
  SHEETS[name].forEach(function (c, i) {
    if (TEXT_COLS.indexOf(c) >= 0) sh.getRange(1, i + 1, sh.getMaxRows(), 1).setNumberFormat('@');
  });
  props.setProperty(k, '1');
}

function doPost(e) {
  // อ่านความก้าวหน้า (ไม่เขียนชีต) ไม่ต้องรอคิว
  try {
    var q = JSON.parse(e.postData.contents);
    if (q.type === 'stateGet') return out_(SECRET_KEY && q.key !== SECRET_KEY ? { ok: false, error: 'bad key' } : stateGet_(q));
    if (q.type === 'teacherRead') return out_(SECRET_KEY && q.key !== SECRET_KEY ? { ok: false, error: 'bad key' } : teacherRead_(q));
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);                       // กันหลายคนเขียนพร้อมกันแล้วแถวซ้อน
  try {
    var d = JSON.parse(e.postData.contents);
    if (SECRET_KEY && d.key !== SECRET_KEY) return out_({ ok: false, error: 'bad key' });
    var type = d.type || 'progress';
    if (type === 'login') return out_(login_(d));
    if (type === 'profile') return out_(profile_(d));
    if (type === 'stateSave') return out_(stateSave_(d));
    // เมื่อเปิดระบบ login: ข้อมูลที่ระบุตัวนักเรียนต้องมี session และใช้ชื่อ/ห้องจากแผ่น Students (ไม่เชื่อค่าที่เครื่องส่งมา)
    if (GOOGLE_CLIENT_ID && (type === 'progress' || type === 'test' || type === 'survey')) {
      var me = who_(d.session);
      if (!me) return out_({ ok: false, error: 'login required' });
      d.uid = me.uid; d.name = me.name; d.number = me.number; d.room = me.room;
    }
    if (type === 'test') saveTest_(d);
    else if (type === 'survey') saveSurvey_(d);
    else if (type === 'classdata') saveClass_(d);
    else if (type === 'xp') saveXp_(d);
    else if (type === 'confused') saveConfused_(d);
    else saveProgress_(d);
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function saveProgress_(d) {
  var sh = getSheet_('Progress');
  var row = [d.uid, clean_(d.name, 80), t_(d.number), t_(d.room), d.lesson, d.seconds, Math.round(d.seconds / 6) / 10,
    d.visits, d.practiceCorrect, d.practiceTotal, d.quizScore, d.quizTotal, d.done, new Date(), d.drillCorrect || 0, d.drillTotal || 0];
  var last = sh.getLastRow(), target = 0;
  if (last > 1) {
    var keys = sh.getRange(2, 1, last - 1, 5).getValues();     // คอลัมน์ uid..คาบ
    for (var i = 0; i < keys.length; i++) {
      if (String(keys[i][0]) === String(d.uid) && Number(keys[i][4]) === Number(d.lesson)) { target = i + 2; break; }
    }
  }
  if (target && GOOGLE_CLIENT_ID) keepMax_(row, sh.getRange(target, 1, 1, row.length).getValues()[0]);
  if (target) sh.getRange(target, 1, 1, row.length).setValues([row]);
  else sh.appendRow(row);
}

// คอลัมน์สะสม (นับจาก 0): เวลาเรียน ครั้งที่เข้า ทำถูก ทั้งหมด คะแนน เรียนจบ ฝึกเพิ่ม
function keepMax_(row, old) {
  [5, 7, 8, 9, 10, 11, 12, 14, 15].forEach(function (i) {
    if (old[i] === '' || old[i] === undefined) return;
    if (row[i] === '' || row[i] === undefined || Number(old[i]) > Number(row[i])) row[i] = old[i];
  });
  row[6] = Math.round(Number(row[5]) / 6) / 10;
}

function hasId_(sh, id) {
  var last = sh.getLastRow();
  if (last < 2) return false;
  var ids = sh.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return true;
  return false;
}

function saveTest_(d) {
  var sh = getSheet_('Tests');
  if (hasId_(sh, d.id)) return;                                // ส่งซ้ำ (เช่น retry) ไม่เพิ่มแถว
  sh.appendRow([d.id, new Date(), d.uid, clean_(d.name, 80), t_(d.number), t_(d.room), d.mode, d.score, d.total, d.answers, d.seconds, JSON.stringify(d.topics || {})]);
}

// ข้อมูลของห้อง: ไม่เก็บชื่อ/เลขที่ มี uid สุ่มไว้เพื่ออัปเดตแถวเดิมเมื่อนักเรียนแก้ไข (1 คน = 1 แถว)
function saveClass_(d) {
  var sh = getSheet_('ClassData');
  var row = [d.uid, new Date(), t_(d.room), d.height === undefined ? '' : d.height, d.sleep === undefined ? '' : d.sleep, d.screen === undefined ? '' : d.screen,
    d.commute === undefined ? '' : d.commute, d.spend === undefined ? '' : d.spend];
  var last = sh.getLastRow(), target = 0;
  if (last > 1) {
    var ids = sh.getRange(2, 1, last - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(d.uid)) { target = i + 2; break; }
  }
  if (target) sh.getRange(target, 1, 1, row.length).setValues([row]);
  else sh.appendRow(row);
}

// ตารางคะแนนรายสัปดาห์: 1 แถวต่อ 1 คนต่อ 1 สัปดาห์ (uid + week) ส่ง hide = ลบแถวทั้งหมดของ uid นี้ (เมื่อนักเรียนเลิกเข้าร่วม)
function saveXp_(d) {
  var sh = getSheet_('Weekly');
  var last = sh.getLastRow(), keys = last > 1 ? sh.getRange(2, 1, last - 1, 2).getValues() : [];
  if (d.hide) {
    for (var i = keys.length - 1; i >= 0; i--) if (String(keys[i][0]) === String(d.uid)) sh.deleteRow(i + 2);
    return;
  }
  var nick = clean_(d.nick, 20);
  var avatar = /^a\d{1,2}-\d{1,2}-\d{1,2}$/.test(String(d.avatar)) ? String(d.avatar) : '';
  var head = SHEETS.Weekly.length;                          // แผ่นที่สร้างไว้ก่อนยังไม่มีหัวคอลัมน์อวตาร
  if (sh.getRange(1, head).getValues()[0][0] !== 'อวตาร') sh.getRange(1, head).setValue('อวตาร');
  var wx = Math.max(0, Number(d.weekXp) || 0), tx = Math.max(0, Number(d.totalXp) || 0);
  if (!nick || !/^\d{4}-\d{2}-\d{2}$/.test(String(d.week))) return;
  var row = [d.uid, String(d.week), nick, t_(String(d.room || '').slice(0, 10)), wx, tx, clean_(d.level, 30), new Date(), avatar], target = 0;
  for (var j = 0; j < keys.length; j++) {
    if (String(keys[j][0]) === String(d.uid) && wk_(keys[j][1]) === String(d.week)) { target = j + 2; break; }
  }
  if (target) sh.getRange(target, 1, 1, row.length).setValues([row]);
  else sh.appendRow(row);
}

// ปุ่ม "ไม่เข้าใจขั้นนี้" (ไม่ระบุชื่อ): 1 แถวต่อ 1 คนต่อ 1 ขั้น · flag 1 = ติดอยู่, 0 = ยกเลิก
function saveConfused_(d) {
  var sh = getSheet_('Confused');
  var lesson = Number(d.lesson) || 0, step = Number(d.step) || 0, ex = String(d.ex || '').slice(0, 20);
  if (!lesson || !step || !ex) return;
  var last = sh.getLastRow(), keys = last > 1 ? sh.getRange(2, 1, last - 1, 4).getValues() : [];
  var row = [d.uid, lesson, ex, step, String(d.title || '').replace(/[\r\n]/g, ' ').slice(0, 80), d.flag ? 1 : 0, new Date()], target = 0;
  for (var i = 0; i < keys.length; i++) {
    if (String(keys[i][0]) === String(d.uid) && Number(keys[i][1]) === lesson && String(keys[i][2]) === ex && Number(keys[i][3]) === step) { target = i + 2; break; }
  }
  if (target) sh.getRange(target, 1, 1, row.length).setValues([row]); else sh.appendRow(row);
}

function saveSurvey_(d) {
  var sh = getSheet_('Survey');
  if (hasId_(sh, d.id)) return;
  sh.appendRow([d.id, new Date(), d.uid, clean_(d.name, 80), t_(d.number), t_(d.room), d.mean, JSON.stringify(d.scores || []), clean_(d.liked, 1000), clean_(d.improve, 1000)]);
}

/* ---------- เข้าสู่ระบบด้วย Google ---------- */
// ให้ Google ตรวจ ID token แล้วเช็กว่าออกให้เว็บของเรา ยังไม่หมดอายุ และอีเมลยืนยันแล้ว
function verifyGoogle_(credential) {
  var res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(String(credential || '')), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) return null;
  var j = JSON.parse(res.getContentText());
  if (j.aud !== GOOGLE_CLIENT_ID) return null;
  if (j.iss !== 'accounts.google.com' && j.iss !== 'https://accounts.google.com') return null;
  if (!(Number(j.exp) * 1000 > Date.now())) return null;
  if (String(j.email_verified) !== 'true' || !j.sub || !j.email) return null;
  return j;
}
function hex_(bytes) { return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function secret_() {
  var props = PropertiesService.getScriptProperties(), s = props.getProperty('SESSION_SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); props.setProperty('SESSION_SECRET', s); }
  return s;
}
function sign_(text) { return hex_(Utilities.computeHmacSha256Signature(text, secret_())); }
function makeSession_(uid) {
  var exp = Date.now() + SESSION_HOURS * 3600000, body = uid + '.' + exp;
  return { token: body + '.' + sign_(body), exp: exp };
}
function sessionUid_(token) {
  var p = String(token || '').split('.');
  if (p.length !== 3 || !(Number(p[1]) > Date.now())) return null;
  return sign_(p[0] + '.' + p[1]) === p[2] ? p[0] : null;
}
function findStudent_(uid) {
  var sh = getSheet_('Students'), last = sh.getLastRow();
  if (last < 2) return null;
  var v = sh.getRange(2, 1, last - 1, SHEETS.Students.length).getValues();
  for (var i = 0; i < v.length; i++) {
    if (String(v[i][0]) === uid) return { row: i + 2, uid: uid, email: String(v[i][1]), name: String(v[i][2]), number: String(v[i][3]), room: String(v[i][4]) };
  }
  return null;
}
function who_(token) {
  var uid = sessionUid_(token);
  return uid ? findStudent_(uid) : null;
}
function reply_(st, session) {
  return { ok: true, sync: 1, teacher: isTeacher_(st.email) ? 1 : 0, uid: st.uid, email: st.email, name: st.name, number: st.number, room: st.room, session: session.token, exp: session.exp };
}
function login_(d) {
  if (!GOOGLE_CLIENT_ID) return { ok: false, error: 'login disabled' };
  var g = verifyGoogle_(d.credential);
  if (!g) return { ok: false, error: 'invalid google token' };
  var email = String(g.email).toLowerCase();
  if (ALLOWED_DOMAINS.length && ALLOWED_DOMAINS.indexOf(email.split('@')[1]) < 0) return { ok: false, error: 'domain not allowed' };
  var uid = 'g' + hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'ds6:' + g.sub)).slice(0, 16);
  var st = findStudent_(uid);
  if (st) getSheet_('Students').getRange(st.row, 7).setValue(new Date());
  else {
    st = { uid: uid, email: email, name: clean_(g.name || email, 80), number: '', room: '' };
    getSheet_('Students').appendRow([uid, email, st.name, '', '', new Date(), new Date()]);
  }
  return reply_(st, makeSession_(uid));
}
// นักเรียนยืนยันชื่อ เลขที่ ห้อง (อีเมลแก้ไม่ได้)
function profile_(d) {
  var st = who_(d.session);
  if (!st) return { ok: false, error: 'login required' };
  var name = clean_(d.name, 80), number = clean_(d.number, 5), room = clean_(d.room, 10);
  if (!name || !number || !room) return { ok: false, error: 'incomplete' };
  getSheet_('Students').getRange(st.row, 3, 1, 3).setValues([[name, t_(number), t_(room)]]);
  st.name = name; st.number = number; st.room = room;
  return reply_(st, { token: d.session, exp: Number(String(d.session).split('.')[1]) });
}

/* ---------- สิทธิ์ครูตามอีเมลของบัญชี Google ---------- */
function isTeacher_(email) {
  var list = String(PropertiesService.getScriptProperties().getProperty('TEACHER_EMAILS') || '').toLowerCase().split(/[\s,;]+/);
  email = String(email || '').toLowerCase();
  return !!email && list.indexOf(email) >= 0;
}
// ตรวจสิทธิ์ทุกครั้งที่ขอข้อมูล: อีเมลอ่านจากแผ่น Students ตาม session (ไม่เชื่อค่าที่เครื่องส่งมา) ถอดอีเมลออกจากรายการเมื่อใด สิทธิ์หมดทันที
function teacherRead_(d) {
  if (!GOOGLE_CLIENT_ID) return { ok: false, error: 'login disabled' };
  var me = who_(d.session);
  if (!me) return { ok: false, error: 'login required' };
  if (!isTeacher_(me.email)) return { ok: false, error: 'not teacher' };
  return readAll_();
}

/* ---------- ความก้าวหน้าข้ามเครื่อง ---------- */
// ทุกคำขอต้องมี session: uid มาจาก session เท่านั้น จึงอ่าน/เขียนได้เฉพาะของบัญชีตัวเอง
function stateSave_(d) {
  var me = who_(d.session);
  if (!me) return { ok: false, error: 'login required' };
  var device = String(d.device || ''), data = String(d.data || '');
  if (!/^d[a-z0-9]{6,20}$/.test(device)) return { ok: false, error: 'bad device' };
  if (data.length > STATE_CHUNK * 4) return { ok: false, error: 'too large' };
  if (data.charAt(0) !== '{') return { ok: false, error: 'bad data' };
  JSON.parse(data);                                            // ข้อมูลเสียจะ error ตรงนี้ ไม่ถูกบันทึก
  var row = [me.uid, device, new Date()];
  // ขึ้นต้นทุกช่องด้วย ~ กัน Sheets ตีความเป็นสูตร ตัวเลข หรือวันที่
  for (var c = 0; c < 4; c++) { var part = data.slice(c * STATE_CHUNK, (c + 1) * STATE_CHUNK); row.push(part ? '~' + part : ''); }
  var sh = getSheet_('State'), last = sh.getLastRow(), keys = last > 1 ? sh.getRange(2, 1, last - 1, 3).getValues() : [], mine = [];
  for (var i = 0; i < keys.length; i++) {
    if (String(keys[i][0]) !== me.uid) continue;
    if (String(keys[i][1]) === device) { sh.getRange(i + 2, 1, 1, row.length).setValues([row]); return { ok: true }; }
    mine.push({ row: i + 2, at: new Date(keys[i][2]).getTime() });
  }
  if (mine.length >= STATE_DEVICES) {
    mine.sort(function (a, b) { return a.at - b.at; });
    sh.deleteRow(mine[0].row);
  }
  sh.appendRow(row);
  return { ok: true };
}
function stateGet_(d) {
  if (!GOOGLE_CLIENT_ID) return { ok: false, error: 'login disabled' };
  var me = who_(d.session);
  if (!me) return { ok: false, error: 'login required' };
  var states = rows_('State').filter(function (r) { return String(r[0]) === me.uid; }).map(function (r) {
    return r.slice(3, 7).map(function (x) { return String(x).slice(1); }).join('');
  });
  return { ok: true, states: states };
}

/**
 * GET
 *  - ไม่มีพารามิเตอร์: ตรวจว่าสคริปต์ทำงาน (ไม่เปิดเผยข้อมูลนักเรียน)
 *  - ?action=read&tk=<TEACHER_KEY>: คืนข้อมูลทั้ง 3 ชีตเป็น JSON ให้หน้าครู (ต้องตั้ง TEACHER_KEY และรหัสตรงกัน)
 */
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === 'class') {                                  // ข้อมูลห้องแบบไม่ระบุชื่อ (เฉพาะตัวเลข)
    if (!CLASS_PUBLIC) return out_({ ok: false, error: 'disabled' });
    return out_({ ok: true, rows: rows_('ClassData').map(function (r) { return { room: r[2], height: r[3], sleep: r[4], screen: r[5], commute: r[6], spend: r[7] }; }) });
  }
  if (p.action === 'board') {                                  // อันดับ XP รายสัปดาห์ (ไม่มี uid)
    if (!BOARD_PUBLIC) return out_({ ok: false, error: 'disabled' });
    return out_({ ok: true, rows: rows_('Weekly').map(function (r) { return { week: wk_(r[1]), nick: r[2], room: r[3], weekXp: r[4], totalXp: r[5], level: r[6], avatar: r[8] }; }) });
  }
  if (p.action !== 'read') return out_({ ok: true, message: 'DataSense endpoint is running' });
  if (!TEACHER_KEY || p.tk !== TEACHER_KEY) return out_({ ok: false, error: 'unauthorized' });
  return out_(readAll_());
}

// ข้อมูลทั้งหมดสำหรับหน้าครู (เรียกได้เฉพาะหลังตรวจรหัสครูหรืออีเมลครูแล้ว)
function readAll_() {
  var tests = rows_('Tests').map(function (r) {
    return { id: r[0], at: toIso_(r[1]), uid: r[2], name: r[3], number: r[4], room: r[5], mode: r[6], score: r[7], total: r[8], answers: r[9], seconds: r[10], topics: r[11] };
  });
  var surveys = rows_('Survey').map(function (r) {
    return { id: r[0], at: toIso_(r[1]), uid: r[2], name: r[3], number: r[4], room: r[5], mean: r[6], scores: r[7], liked: r[8], improve: r[9] };
  });
  var progress = rows_('Progress').map(function (r) {
    var o = {};
    SHEETS.Progress.forEach(function (h, i) { o[h] = r[i] instanceof Date ? toIso_(r[i]) : r[i]; });
    return o;
  });
  var confused = rows_('Confused').map(function (r) { return { uid: r[0], lesson: r[1], ex: r[2], step: r[3], title: r[4], flag: r[5] }; });
  var students = rows_('Students').map(function (r) { return { uid: r[0], email: r[1], name: r[2], number: r[3], room: r[4], first: toIso_(r[5]), last: toIso_(r[6]) }; });
  return { ok: true, tests: tests, surveys: surveys, progress: progress, confused: confused, students: students };
}

// Google Sheets แปลงข้อความรูปแบบ yyyy-mm-dd เป็นวันที่ให้เอง จึงแปลงกลับเป็นข้อความก่อนเทียบ/ส่งออก
function wk_(v) {
  return v instanceof Date ? Utilities.formatDate(v, SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(), 'yyyy-MM-dd') : String(v);
}

function rows_(name) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, SHEETS[name].length).getValues();
}
function toIso_(v) { return v instanceof Date ? v.toISOString() : String(v); }

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// ครูกด "เรียกใช้" ฟังก์ชันนี้ 1 ครั้งในหน้า Apps Script เพื่ออนุญาตสิทธิ์ติดต่อบริการภายนอก (ใช้ตรวจบัญชี Google)
function allowExternal() {
  UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=test', { muteHttpExceptions: true });
}
