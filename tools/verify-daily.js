/* ตรวจภารกิจประจำวัน: เลือกข้อ นับวันติดกัน การรวมข้อมูลสองเครื่อง และการต่อไฟล์ — node tools/verify-daily.js */
const fs = require('fs');
const path = require('path');
const R = path.join(__dirname, '..');
const D = require(R + '/js/daily.js');
const { merge, stable } = require(R + '/js/sync.js');
const data = require(R + '/data/lessons.json');

let n = 0, bad = 0;
const check = (ok, msg) => { n++; if (!ok) { bad++; console.log('ผิด: ' + msg); } };
const same = (a, b) => stable(a) === stable(b);

const ready = data.lessons.filter((l) => l.status === 'ready' && (l.quiz || []).length);
const where = new Map();
data.lessons.forEach((l) => (l.quiz || []).forEach((q) => { check(!where.has(q.id), 'รหัสข้อซ้ำ ' + q.id); where.set(q.id, l.no); }));
const valid = (ids, msg) => check(ids.length === D.SIZE && new Set(ids).size === D.SIZE && ids.every((id) => where.has(id)), msg + ' → ' + ids.join(' '));

/* ---------- เลือกข้อ ---------- */
ready.forEach((l) => {
  const only = { [l.no]: { visited: true } };
  const ids = D.pick(data, only, {}, {}, '2026-12-07', 1);
  valid(ids, 'เรียนคาบ ' + l.no + ' คาบเดียว');
  check(ids.every((id) => where.get(id) === l.no), 'ต้องใช้เฉพาะข้อของคาบที่เรียน ' + l.no);
  check(same(ids, D.pick(data, only, {}, {}, '2026-12-07', 1)), 'วันเดียวกันต้องได้ชุดเดิม ' + l.no);
  const fresh = D.pick(data, {}, {}, {}, '2026-12-07', l.no);
  valid(fresh, 'ผู้ใช้ใหม่ คาบตั้งต้น ' + l.no);
  check(fresh.every((id) => where.get(id) === l.no), 'ผู้ใช้ใหม่ได้ข้อจากคาบตั้งต้น ' + l.no);
});
valid(D.pick(data, {}, {}, {}, '2026-12-07', undefined), 'ไม่มีคาบตั้งต้น');
const many = { 401: { visited: true }, 405: { done: true }, 1: { quiz: { score: 1, total: 3 } }, 101: { practice: { x: true } } };
const spread = D.pick(data, many, {}, {}, '2026-12-07', 1);
valid(spread, 'หลายคาบ');
check(new Set(spread.map((id) => where.get(id))).size === 3 && spread.every((id) => many[where.get(id)]), 'หลายคาบ: ข้อละคาบ จากคาบที่เรียนเท่านั้น');
// ข้อที่เคยผิด
const miss = ready.find((l) => l.no === 405).quiz;
const wrong = D.pick(data, many, { [miss[0].id]: { n: 1, cleared: false }, [miss[1].id]: { n: 5, cleared: false }, [miss[2].id]: { n: 9, cleared: true } }, {}, '2026-12-07', 1);
check(wrong[0] === miss[1].id && !wrong.includes(miss[0].id), 'ข้อที่ผิดบ่อยสุดและยังไม่แก้มาก่อน 1 ข้อ → ' + wrong.join(' '));
// ข้อที่ยังไม่เคยเจอมาก่อนข้อที่เพิ่งเจอ
let seen = {}, got = new Set(), day = '2026-12-07';
const two = { 405: { done: true }, 406: { done: true } };
const total = ready.filter((l) => two[l.no]).reduce((t, l) => t + l.quiz.length, 0);
for (let i = 0; i < Math.floor(total / D.SIZE); i++) {
  const ids = D.pick(data, two, {}, seen, day, 1);
  check(ids.every((id) => !got.has(id)), 'ยังมีข้อใหม่ ต้องไม่ซ้ำข้อเก่า วันที่ ' + day);
  ids.forEach((id) => { got.add(id); seen[id] = day; });
  day = new Date(Date.parse(day + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10);
}
valid(D.pick(data, two, {}, seen, day, 1), 'วนครบแล้วยังได้ครบ 3 ข้อ');

/* ---------- นับวัน ---------- */
check(D.before('2027-01-01') === '2026-12-31' && D.before('2026-03-01') === '2026-02-28' && D.before('2028-03-01') === '2028-02-29', 'วันก่อนหน้าข้ามเดือน/ปี');
check(D.streak([], '2026-12-07') === 0, 'ยังไม่เคยทำ');
check(D.streak(['2026-12-05', '2026-12-06'], '2026-12-07') === 2, 'วันนี้ยังไม่ทำ นับถึงเมื่อวาน');
check(D.streak(['2026-12-05', '2026-12-06', '2026-12-07'], '2026-12-07') === 3, 'รวมวันนี้');
check(D.streak(['2026-12-04', '2026-12-05'], '2026-12-07') === 0, 'ขาดไปหนึ่งวัน นับใหม่');
check(D.streak(['2026-12-30', '2026-12-31', '2027-01-01'], '2027-01-01') === 3, 'ข้ามปี');
let st = { days: [], best: 0 };
['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-05'].forEach((d) => { st = D.complete(st, d); });
check(st.best === 3 && st.days.length === 4 && D.streak(st.days, '2026-12-05') === 1, 'สถิติดีที่สุดคงอยู่หลังขาดวัน');
check(same(D.complete(st, '2026-12-05'), st), 'บันทึกซ้ำไม่เปลี่ยน');
check(D.allDone({ ids: ['a', 'b'], ok: { a: true, b: true } }) && !D.allDone({ ids: ['a', 'b'], ok: { a: true } }) && !D.allDone({}) && !D.allDone({ ids: [], ok: {} }), 'ครบทุกข้อ');

/* ---------- รวมข้อมูลสองเครื่อง ---------- */
const ids = ['a', 'b', 'c'];
const states = [
  { day: '2026-12-07', ids: ids, ok: { a: true }, days: ['2026-12-05'], best: 1, seen: { a: '2026-12-07' } },
  { day: '2026-12-07', ids: ids, ok: { b: true, c: true }, days: ['2026-12-06'], best: 1, seen: { b: '2026-12-07' } },
  { day: '2026-12-07', ids: ['d', 'e', 'f'], ok: {}, days: [], best: 0, seen: { a: '2026-12-01', d: '2026-12-07' } },
  { day: '2026-12-06', ids: ['g', 'h', 'i'], ok: { g: true, h: true, i: true }, days: ['2026-12-04', '2026-12-06'], best: 5, seen: {} }
];
states.forEach((a, i) => states.forEach((b, j) => {
  const m = merge({ daily: a }, { daily: b });
  check(same(m, merge({ daily: b }, { daily: a })), 'สลับลำดับ ' + i + ',' + j);
  check(same(merge(m, { daily: a }), m) && same(merge(m, { daily: b }), m) && same(merge(m, m), m), 'รวมซ้ำ ' + i + ',' + j);
  check([].concat(a.days, b.days).every((d) => m.daily.days.includes(d)) && m.daily.best >= Math.max(a.best, b.best), 'วันที่ทำครบและสถิติไม่หาย ' + i + ',' + j);
}));
const m01 = merge({ daily: states[0] }, { daily: states[1] }).daily;
check(D.allDone(m01) && m01.best === 2, 'ชุดเดียวกันรวมข้อที่ถูก และนับวันติดกันจากสองเครื่อง');
check(merge({ daily: states[3] }, { daily: states[0] }).daily.day === '2026-12-07', 'วันล่าสุดชนะ');
check(!merge({ daily: states[0] }, { daily: states[3] }).daily.ok.g, 'ข้อที่ถูกของวันเก่าไม่ปนวันใหม่');
check(same(merge({}, { daily: states[0] }).daily, states[0]) && merge({}, {}).daily === undefined, 'ฝั่งเดียวหรือว่าง');

/* ---------- การต่อไฟล์ ---------- */
const read = (f) => fs.readFileSync(R + '/' + f, 'utf8');
const home = read('index.html'), page = read('daily.html');
[home, page].forEach((h, i) => {
  const name = i ? 'daily.html' : 'index.html';
  check(h.includes('css/daily.css'), name + ' ขาด css');
  check(h.indexOf('js/rewards.js') > 0 && h.indexOf('js/rewards.js') < h.indexOf('js/continue.js') && h.indexOf('js/continue.js') < h.indexOf('js/daily.js'), name + ' ลำดับสคริปต์');
});
check(page.includes('data-page="daily"') && page.includes('id="dy-root"') && page.includes('js/srcnum.js') && page.includes('js/sync.js') && page.includes('js/auth.js'), 'daily.html ส่วนประกอบ');
[...page.matchAll(/(?:src|href)="((?:js|css|assets)\/[^"]+)"/g)].forEach((m) => check(fs.existsSync(R + '/' + m[1]), 'ไม่มีไฟล์ ' + m[1]));
check(read('js/continue.js').includes('root.DSContinue'), 'continue.js ต้องเปิดให้ daily.js ใช้');
check(read('js/app.js').includes('daily.html'), 'ลิงก์ท้ายเว็บ');
check(/USER_KEYS = \[[^\]]*'daily'/.test(read('js/auth.js')), 'ภารกิจต้องแยกตามผู้ใช้');
check(/PLAIN = \[[^\]]*'daily'/.test(read('js/sync.js')), 'ภารกิจต้องซิงก์');
const rw = read('js/rewards.js');
check(rw.includes("'day3'") && rw.includes("'day7'") && rw.includes('f.dayBest') && rw.includes('ภารกิจประจำวัน: ตอบถูก'), 'เหรียญและตาราง XP');

console.log('ตรวจ ' + n + ' รายการ, ผิด ' + bad);
process.exit(bad ? 1 : 0);
