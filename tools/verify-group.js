/* ตรวจใบกิจกรรมกลุ่ม (data/group-*.js, group.html)
   วิธีใช้: node tools/verify-group.js */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const GP = require(path.join(root, 'js', 'group.js'));
const S = require(path.join(root, 'js', 'stats.js'));
const lessons = JSON.parse(read('data/lessons.json')).lessons;
const FILES = ['t2a', 't2b', 't1a', 't1b', 't1c', 't1d'].map((k) => 'data/group-' + k + '.js');
const G = {};
let count = 0, fail = 0;
const ok = (cond, msg) => { count++; if (!cond) { fail++; if (fail <= 40) console.log('ผิด: ' + msg); } };
for (const f of FILES) {
  const part = require(path.join(root, f));
  for (const k of Object.keys(part)) { ok(!G[k], 'คาบซ้ำ ' + k); G[k] = part[k]; }
}

/* ครบทุกคาบเนื้อหา */
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const need = [].concat(range(101, 106), range(201, 204), range(1, 12), range(401, 418), range(501, 530));
ok(need.length === 70 && Object.keys(G).length === 70, 'จำนวนใบกิจกรรม ' + Object.keys(G).length);
for (const no of need) ok(G[no] && lessons.some((l) => l.no === no), 'ไม่มีใบกิจกรรมคาบ ' + no);
for (const l of lessons) ok(GP.hasSheet(G, l.no) === (need.includes(l.no) || l.no === 13 || l.no === 14), 'รายการคาบ ' + l.no);

/* ปุ่มในหน้าคาบตรงกับข้อมูล */
const m = read('js/drill-ui.js').match(/const hasGroup = (.*);/);
ok(Boolean(m), 'ไม่พบเงื่อนไขปุ่มใบกิจกรรมกลุ่ม');
if (m) { const f = new Function('no', 'return ' + m[1]); for (const l of lessons) ok(f(l.no) === Boolean(G[l.no]), 'ปุ่มคาบ ' + l.no); }

/* โครงสร้างและการคำนวณ */
const env = {
  sum: (a) => a.reduce((x, y) => x + y, 0), mean: (a) => S.describe(a).mean, median: (a) => S.describe(a).median,
  sdP: (a) => S.describe(a).sdP, sdS: (a) => S.describe(a).sdS, q: (a, r) => S.quartile(a.slice().sort((x, y) => x - y), r),
  seqsum: (f, a, b) => { let s = 0; for (let n = a; n <= b; n++) s += f(n); return s; },
  d: (f, x) => (f(x + 1e-5) - f(x - 1e-5)) / 2e-5,
  lim: (f, a) => (f(a - 1e-6) + f(a + 1e-6)) / 2,
  limfar: (f) => f(1e7),
  I: (f, a, b) => { const n = 2000, h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return s * h / 3; }
};
let checks = 0;
for (const [no, A] of Object.entries(G)) {
  ok(A.t && A.s && A.tip && Array.isArray(A.q) && A.q.length >= 3 && A.q.length <= 6, 'โครงสร้างคาบ ' + no);
  A.q.forEach((q, i) => ok(q.length === 3 && q[0] && q[1] && q[2] >= 1 && q[2] <= 12, 'ข้อ ' + no + '/' + (i + 1)));
  if (A.tb) ok(A.tb.length >= 2 && A.tb.every((r) => r.length === A.tb[0].length), 'ตาราง ' + no);
  const text = JSON.stringify(A);
  ok(!/\$|\\|undefined|NaN/.test(text), 'อักขระต้องห้าม ' + no);
  for (const [expr, want] of A.c || []) {
    checks++;
    let got;
    try { got = new Function(...Object.keys(env), 'return ' + expr)(...Object.values(env)); } catch (e) { got = e.message; }
    const dp = (String(want).split('.')[1] || '').length;
    ok(typeof got === 'number' && Math.abs(got - want) <= 0.5 * Math.pow(10, -dp) + 1e-4, 'คำนวณคาบ ' + no + ': ' + expr + ' ได้ ' + got + ' ต้องการ ' + want);
  }
}

/* หน้าเว็บ */
const page = read('group.html');
for (const f of FILES.concat(['js/group.js', 'css/group.css', 'css/worksheet.css', 'css/worksheet-all.css'])) ok(page.includes(f), 'group.html ไม่โหลด ' + f);
for (const f of Object.values(GP.OLD)) ok(fs.existsSync(path.join(root, f)), 'ไม่พบ ' + f);
ok(GP.readOptions('?no=401&key=1', G, 1).no === 401 && GP.readOptions('?no=401&key=1', G, 1).key === true, 'พารามิเตอร์');
ok(GP.readOptions('?no=13', G, 1).no === 1 && GP.readOptions('?no=<x>', G, 2).no === 2 && !GP.readOptions('', G, 2).key, 'ค่าเริ่มต้น');

console.log('ตรวจ ' + count + ' รายการ (คำนวณ ' + checks + '), ผิด ' + fail);
process.exit(fail ? 1 : 0);
