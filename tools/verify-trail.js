/* ตรวจแผนที่ผจญภัย (js/trail.js) กับข้อมูลบทเรียนจริง
   วิธีใช้: node tools/verify-trail.js */
const T = require('../js/trail.js');
const data = require('../data/lessons.json');
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('ผิด:', m); } };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const count = (s, re) => (s.match(re) || []).length;

ok(T.stars({}) === 0 && T.stars({ quiz: { score: 0, total: 4 } }) === 1 && T.stars({ quiz: { score: 2, total: 4 } }) === 2 &&
  T.stars({ quiz: { score: 3, total: 4 } }) === 2 && T.stars({ quiz: { score: 4, total: 4 } }) === 3, 'จำนวนดาว');
const L = { no: 1, status: 'ready' };
ok(T.state(L, {}, 2) === 'todo' && T.state(L, { visited: true }, 2) === 'doing' && T.state(L, {}, 1) === 'next' &&
  T.state(L, { done: true }, 1) === 'done' && T.state({ no: 1, status: 'soon' }, { done: true }, 1) === 'soon', 'สถานะด่าน');

data.chapters.forEach((c) => {
  const groups = data.groups.filter((g) => g.chapter === c.no);
  let covered = 0;
  groups.forEach((g, gi) => {
    const ls = data.lessons.filter((l) => l.chapter === c.no && l.group === g.id);
    covered += ls.length;
    [0, 1, ls.length].forEach((k) => {                       // ยังไม่เรียน · จบ 1 ด่าน · จบครบ
      const progress = (no) => ls.findIndex((l) => l.no === no) < k ? { done: true, quiz: { score: 4, total: 4 } } : {};
      const next = ls[k] ? ls[k].no : null;
      const out = T.html(ls, { chapter: c.no, nextNo: next, last: gi === groups.length - 1, progress, url: (no) => 'lessons/lesson-' + no + '.html', title: (l) => l.title.replace(/\*/g, ''), esc });
      const id = g.id + ' จบ ' + k;
      ok(count(out, /<li class="stop/g) === ls.length + 1, id + ' จำนวนด่าน');
      ok(ls.every((l) => l.status !== 'ready' || out.includes('href="lessons/lesson-' + l.no + '.html"')), id + ' ลิงก์ครบ');
      ok(count(out, /<li class="stop is-done/g) === k, id + ' ด่านที่สว่าง');
      ok(count(out, /class="way lit"/g) === k, id + ' เส้นทางที่สว่าง');
      ok(count(out, /<li class="stop is-next/g) === (next ? 1 : 0), id + ' ธงด่านต่อไป');
      ok(out.includes('ผ่านครบทุกด่านแล้ว') === (k === ls.length), id + ' หีบสมบัติ');
      ok(!/undefined|NaN/.test(out), id + ' ไม่มีค่าเสีย');
      ok(count(out, /<li/g) === count(out, /<\/li>/g) && count(out, /<a /g) === count(out, /<\/a>/g) && count(out, /<span/g) === count(out, /<\/span>/g), id + ' แท็กปิดครบ');
    });
  });
  ok(covered === data.lessons.filter((l) => l.chapter === c.no).length, 'บท ' + c.no + ' ทุกคาบอยู่ในกลุ่ม');
});
console.log('ตรวจ ' + n + ' รายการ, ผิด ' + bad);
process.exit(bad ? 1 : 0);
