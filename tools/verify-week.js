/* ตรวจสรุปประจำสัปดาห์: การจดข้อ การนับสัปดาห์ การรวมข้อมูลสองเครื่อง และการต่อไฟล์ — node tools/verify-week.js */
const fs = require('fs');
const path = require('path');
const R = path.join(__dirname, '..');
const W = require(R + '/js/week.js');
const { merge, stable } = require(R + '/js/sync.js');

let n = 0, bad = 0;
const check = (ok, msg) => { n++; if (!ok) { bad++; console.log('ผิด: ' + msg); } };
const same = (a, b) => stable(a) === stable(b);

/* ---------- วันและสัปดาห์ ---------- */
check(W.shift('2026-12-31', 1) === '2027-01-01' && W.shift('2027-03-01', -1) === '2027-02-28' && W.shift('2028-03-01', -1) === '2028-02-29', 'บวกลบวันข้ามเดือนข้ามปี');
check(W.monday('2026-12-07') === '2026-12-07', 'จันทร์ → ตัวเอง');
check(W.monday('2026-12-13') === '2026-12-07', 'อาทิตย์ → จันทร์ก่อนหน้า');
check(W.monday('2026-12-09') === '2026-12-07' && W.monday('2027-01-01') === '2026-12-28', 'กลางสัปดาห์และข้ามปี');
check(same(W.daysOf('2026-12-07'), ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13']), 'เจ็ดวัน');
check(W.dayOf(new Date(2026, 11, 7, 23, 59)) === '2026-12-07' && W.dayOf(new Date(2026, 0, 5)) === '2026-01-05', 'dayOf ใช้เวลาเครื่อง');

/* ---------- record ---------- */
let log = {};
const L1 = W.record(log, '2026-12-07', { kind: 'practice', ok: true });
check(L1 !== log && !Object.keys(log).length, 'ไม่แก้ข้อมูลเดิม');
let L = W.record(L1, '2026-12-07', { kind: 'quiz', ok: false });
L = W.record(L, '2026-12-07', { kind: 'drill', ok: true });
check(L['2026-12-07'].q === 3 && L['2026-12-07'].ok === 2, 'นับครั้งและถูก ' + JSON.stringify(L));
L = W.record(L, '2026-12-07', { kind: 'quizAll', right: 7, total: 10 });
check(L['2026-12-07'].q === 13 && L['2026-12-07'].ok === 9, 'quizAll ' + JSON.stringify(L));
L = W.record(L, '2026-12-07', { kind: 'quizAll', right: 99, total: 3 });
check(L['2026-12-07'].ok <= L['2026-12-07'].q, 'ถูกต้องไม่เกินที่ตอบ');
const keep = L;
check(W.record(L, '2026-12-07', { kind: 'pet' }) === keep && W.record(L, '2026-12-07', undefined) === keep && W.record(L, '2026-12-07', {}) === keep, 'เหตุการณ์อื่นไม่จด');
L = W.record(L, '2026-12-08', { kind: 'done' }, 5);
L = W.record(L, '2026-12-08', { kind: 'done' }, 5);
L = W.record(L, '2026-12-08', { kind: 'done' }, 7);
check(same(L['2026-12-08'].done, [5, 7]), 'คาบที่จบไม่ซ้ำ');
check(W.record({}, '2026-12-08', { kind: 'done' }, 0)['2026-12-08'] === undefined, 'ไม่มีเลขคาบ → ไม่จด');
let big = {};
for (let i = 0; i < 200; i++) big = W.record(big, W.shift('2026-01-01', i), { kind: 'practice', ok: true });
check(Object.keys(big).length === W.KEEP_DAYS && big[W.shift('2026-01-01', 199)] && !big['2026-01-01'], 'เก็บแค่ ' + W.KEEP_DAYS + ' วันล่าสุด');

/* ---------- summary ---------- */
const src = {
  log: { '2026-11-30': { q: 4, ok: 2, done: [3] }, '2026-12-07': { q: 10, ok: 8, done: [5] }, '2026-12-13': { q: 5, ok: 5, done: [6, 5] }, '2026-12-14': { q: 99, ok: 99, done: [9] } },
  acts: { 'visit:2026-11-30': 5, 'visit:2026-12-01': 5, 'visit:2026-12-07': 5, 'visit:2026-12-09': 5, 'visit:2026-12-13': 5, 'visit:2026-12-14': 5, 'read:5:2026-12-08': 5 },
  daily: { days: ['2026-12-01', '2026-12-07', '2026-12-08', '2026-12-14'] },
  badges: { first: new Date(2026, 11, 9, 10).toISOString(), old: new Date(2026, 10, 1).toISOString(), next: new Date(2026, 11, 14, 1).toISOString(), bad: 'x' },
  goal: { n: 3, t: 1 }
};
const S = W.summary(src, '2026-12-10');
check(S.cur.mon === '2026-12-07' && S.prev.mon === '2026-11-30', 'ต้นสัปดาห์ ' + S.cur.mon + ' ' + S.prev.mon);
check(S.cur.studyDays === 3 && S.prev.studyDays === 2, 'วันเข้าเรียน (นับเฉพาะ visit:) ' + S.cur.studyDays + '/' + S.prev.studyDays);
check(S.cur.q === 15 && S.cur.ok === 13 && S.cur.pct === 87, 'ตอบ ' + S.cur.q + ' ถูก ' + S.cur.ok + ' ' + S.cur.pct);
check(same(S.cur.done, [5, 6]) && same(S.prev.done, [3]), 'คาบที่จบ ไม่นับวันอื่นและไม่ซ้ำ');
check(S.cur.missions === 2 && S.prev.missions === 1, 'ภารกิจครบ ' + S.cur.missions + '/' + S.prev.missions);
check(same(S.cur.badges, ['first']) && S.prev.badges.length === 0, 'เหรียญของสัปดาห์นี้ ' + S.cur.badges);
check(S.since === '2026-11-30', 'since = วันแรกที่มีบันทึก');
check(S.goal === 3 && S.goalMet === true, 'ครบเป้า (3 วัน)');
const none = W.summary({}, '2026-12-10');
check(none.cur.q === 0 && none.cur.pct === null && none.cur.done.length === 0 && none.goal === null && none.since === null, 'ไม่มีข้อมูลเลย');
check(W.summary({ goal: { n: 6 } }, '2026-12-10').goal === null, 'เป้าที่ไม่อยู่ในรายการถูกมองข้าม');
check(W.summary(src, '2026-12-14').cur.studyDays === 1 && W.summary(src, '2026-12-14').cur.mon === '2026-12-14', 'วันจันทร์ขึ้นสัปดาห์ใหม่');
check(W.summary(src, '2026-12-13').cur.mon === '2026-12-07' && W.summary(src, '2026-12-13').cur.studyDays === 3, 'วันอาทิตย์ยังอยู่สัปดาห์เดิม');
check(/ตั้งเป้าหมาย/.test(W.note(W.summary(Object.assign({}, src, { goal: null, log: {} , acts: { 'visit:2026-12-07': 5, 'visit:2026-11-30': 5 } }), '2026-12-10'))), 'ข้อความชวนตั้งเป้า');
check(/ยังไม่ได้เข้าเรียน/.test(W.note(none)), 'ข้อความเมื่อยังไม่เข้า');
check(/ครบเป้าหมาย/.test(W.note(S)), 'ข้อความครบเป้า');
check(/อีก 1 วัน/.test(W.note(W.summary(Object.assign({}, src, { goal: { n: 4, t: 1 } }), '2026-12-10'))), 'ข้อความเหลืออีก 1 วัน');

/* ---------- รวมข้อมูลสองเครื่อง ---------- */
const A = { weeklog: { d1: { q: 3, ok: 2, done: [1] }, d2: { q: 1, ok: 1, done: [] } }, weekGoal: { n: 3, t: 10 } };
const B = { weeklog: { d1: { q: 5, ok: 4, done: [2] }, d3: { q: 2, ok: 0, done: [] } }, weekGoal: { n: 5, t: 20 } };
const m = merge(A, B);
check(m.weeklog.d1.q === 5 && m.weeklog.d1.ok === 4 && same(m.weeklog.d1.done, [1, 2]), 'รวมวันเดียวกัน ' + JSON.stringify(m.weeklog.d1));
check(!!m.weeklog.d2 && !!m.weeklog.d3, 'รวมคนละวัน');
check(m.weekGoal.n === 5, 'เป้าล่าสุดชนะ');
check(same(merge(A, B), merge(B, A)), 'สลับลำดับได้ผลเท่ากัน');
check(same(merge(m, A), m) && same(merge(m, m), m), 'รวมซ้ำได้ผลเดิม');
check(same(merge(merge(A, B), { weeklog: { d1: { q: 4, ok: 1, done: [9] } } }), merge(A, merge(B, { weeklog: { d1: { q: 4, ok: 1, done: [9] } } }))), 'จัดกลุ่มต่างกันได้ผลเท่ากัน');
check(merge({}, {}).weeklog === undefined && merge({}, {}).weekGoal === undefined, 'ไม่มีข้อมูล → ไม่สร้างคีย์');
check(merge(A, {}).weekGoal.n === 3 && same(merge(A, {}).weeklog, A.weeklog), 'ฝั่งเดียว');
check(merge({ weeklog: { d: { q: 2, ok: 5, done: [] } } }, { weeklog: { d: { q: 1, ok: 0, done: [] } } }).weeklog.d.ok <= 2, 'ถูกไม่เกินที่ตอบหลังรวม');

/* ---------- การต่อไฟล์ ---------- */
const read = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const html = read('week.html'), idx = read('index.html'), app = read('js/app.js'), auth = read('js/auth.js'), sync = read('js/sync.js');
check(/data-page="week"/.test(html) && /id="wk-root"/.test(html) && /js\/week\.js/.test(html) && /js\/rewards\.js/.test(html) && /css\/daily\.css/.test(html), 'week.html ครบ');
check(html.indexOf('js/app.js') < html.indexOf('js/week.js'), 'app.js ต้องมาก่อน week.js');
check(/href="week\.html"/.test(idx) && /week\.html">สรุปประจำสัปดาห์/.test(app), 'ลิงก์หน้าแรกและท้ายเว็บ');
check(/js\/week\.js/.test(app) && /!== 'teacher'/.test(app.slice(app.indexOf('js/week.js') - 200, app.indexOf('js/week.js') + 50)), 'app.js โหลด week.js ยกเว้นหน้าครู');
check(/'weeklog', 'weekGoal'/.test(auth) && /'weeklog', 'weekGoal'/.test(sync), 'weeklog/weekGoal อยู่ใน USER_KEYS และ PLAIN');
check(!/week/i.test(read('teacher.html')), 'หน้าครูไม่เกี่ยวข้อง');
check(/\.wk-days|\.wk-goal/.test(read('css/daily.css')), 'สไตล์ wk');

console.log('ตรวจ ' + n + ' รายการ, ผิด ' + bad);
process.exit(bad ? 1 : 0);
