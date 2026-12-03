/* ตรวจน้องจุด (js/pet.js): บทพูด การตอบสนอง และหน้าที่เรียกใช้
   วิธีใช้: node tools/verify-pet.js */
const fs = require('fs');
const path = require('path');
const P = require('../js/pet.js');
const data = require('../data/lessons.json');
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('ผิด:', m); } };
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

data.groups.forEach((g) => {
  const own = P.TIPS[g.id] || [], list = P.tipsFor(g.chapter, g.id);
  ok(own.length >= 3 && own.every((t) => t.length <= 130 && !/[$\\]/.test(t)), 'เกร็ดกลุ่ม ' + g.id);   // ข้อความล้วน ไม่มีโค้ดสูตร
  ok(own.every((t, i) => list[i] === t), 'กลุ่มที่เรียนอยู่ต้องมาก่อน ' + g.id);
});
ok(Object.keys(P.TIPS).every((id) => data.groups.some((g) => g.id === id)), 'ไม่มีรหัสกลุ่มเกิน');
data.chapters.forEach((c) => {
  const mine = data.groups.filter((g) => g.chapter === c.no), all = [].concat(...mine.map((g) => P.TIPS[g.id])).sort();
  ok(JSON.stringify(P.tipsFor(c.no).slice().sort()) === JSON.stringify(all), 'เกร็ดรวมบท ' + c.no + ' ครบและไม่ปนบทอื่น');
  mine.forEach((g) => ok(JSON.stringify(P.tipsFor(c.no, g.id).slice().sort()) === JSON.stringify(all), 'เกร็ดคาบในกลุ่ม ' + g.id));
});
ok(new Set([].concat(...Object.values(P.TIPS))).size === [].concat(...Object.values(P.TIPS)).length, 'เกร็ดไม่ซ้ำกัน');
ok(read('js/garden.js').includes('Pet.tipsFor'), 'สวนข้อมูลใช้เกร็ดชุดเดียวกัน');
const d = (s) => new Date(s + 'T12:00:00');
[['2026-11-24', false], ['2026-11-25', true], ['2026-12-31', true], ['2027-01-05', true], ['2027-01-06', false]].forEach(([s, v]) => ok(P.hatFor(d(s)) === v, 'หมวก ' + s));

const st = { good: 0, bad: 0 };
const run = (ev) => P.react(st, ev);
ok(run({ kind: 'practice', ok: true }).mood === 'happy' && run({ kind: 'quiz', ok: true }).mood === 'happy', 'ตอบถูก');
ok(run({ kind: 'drill', ok: true }).mood === 'cheer' && st.good === 3, 'ถูกติดกัน 3 ข้อ');
ok(run({ kind: 'practice', ok: false, hint: true }).mood === 'think' && st.good === 0, 'ตอบผิดล้างตัวนับถูก');
ok(run({ kind: 'practice', ok: false, hint: true }).text.includes('ขอคำใบ้'), 'ผิดติดกันและมีคำใบ้');
ok(!run({ kind: 'practice', ok: false, hint: false }).text.includes('คำใบ้'), 'ไม่มีคำใบ้ต้องไม่ชวนกด');
ok(run({ kind: 'drill', ok: false }).text.includes('วิธีคิด'), 'ผิดติดกันในโจทย์ฝึก');
[[4, 4, 'cheer'], [3, 4, 'happy'], [2, 4, 'happy'], [1, 4, 'think'], [0, 4, 'think']].forEach(([r, t, m]) => {
  const x = run({ kind: 'quizAll', right: r, total: t }); ok(x.mood === m && x.text.includes(r + ' / ' + t), 'สรุปคะแนน ' + r + '/' + t);
});
ok(P.react({ good: 0, bad: 0 }, { kind: 'drill', ok: false }).text.includes('ข้อต่อไป'), 'โจทย์ฝึกผิดครั้งแรกไม่ชวนตอบซ้ำ');
ok(run({ kind: 'done' }).mood === 'cheer', 'เรียนจบคาบ');
[{ page: 'lesson', period: 3 }, { page: 'lesson', period: 3, done: true }, { page: 'lesson', period: 3, visited: true }, { page: 'review' }, { page: 'home', nextPeriod: 2 }, { page: 'home' }]
  .forEach((c) => { const t = P.hello(c); ok(t && !/undefined|NaN/.test(t), 'คำทักทาย ' + JSON.stringify(c)); });

const uses = (html, base) => html.includes(base + 'css/pet.css') && html.indexOf(base + 'js/pet.js') > html.indexOf(base + 'js/app.js');
const lessons = fs.readdirSync(path.join(__dirname, '..', 'lessons')).filter((f) => /^lesson-\d+\.html$/.test(f));
lessons.forEach((f) => ok(uses(read('lessons/' + f), '../'), f + ' เรียกใช้น้องจุด'));
['index.html', 'review.html'].forEach((f) => ok(uses(read(f), ''), f + ' เรียกใช้น้องจุด'));
// หน้าที่เก็บข้อมูลวิจัยหรือเป็นของครู ต้องไม่มีน้องจุด
['test.html', 'survey.html', 'assessment.html', 'teacher.html', 'classdata.html'].forEach((f) => ok(!read(f).includes('pet.js'), f + ' ต้องไม่มีน้องจุด'));
['js/lesson.js', 'js/drill-ui.js', 'js/review.js'].forEach((f) => ok(read(f).includes("'ds:answer'"), f + ' ส่งเหตุการณ์'));
console.log('ตรวจ ' + n + ' รายการ, ผิด ' + bad);
process.exit(bad ? 1 : 0);
