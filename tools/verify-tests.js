/* ตรวจแบบทดสอบก่อน/หลังเรียนทั้ง 5 ชุด และการเชื่อมกับหน้าเว็บ
   วิธีใช้: node tools/verify-tests.js */
const fs = require('fs');
const path = require('path');
const data = require('../data/lessons.json');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('ผิด:', m); } };

// ชุดทดสอบตามที่ประกาศใน js/app.js
const src = read('js/app.js');
const sets = new Function('return ' + src.slice(src.indexOf('[', src.indexOf('const TEST_SETS')), src.indexOf('];', src.indexOf('const TEST_SETS')) + 1))();
ok(sets.map((s) => s.key).join() === 'c4,c5,c1,c2,c3', 'มีครบ 5 ชุด เรียงตามภาคเรียน');
ok(new Set([].concat(...sets.map((s) => [s.pre, s.post]))).size === 10, 'ชนิดแบบทดสอบไม่ซ้ำกัน');
ok(src.includes("TEST_SETS.find((s) => s.key === 'c3')"), 'ลิงก์ที่ไม่ระบุชุดต้องได้บทที่ 3');
const c3 = sets.find((s) => s.key === 'c3');
ok(c3.pre === 'pre' && c3.post === 'post' && c3.file === 'pretest', 'บทที่ 3 ใช้ชนิดเดิม ผลที่เก็บไว้ยังใช้ได้');

const assess = read('assessment.html'), rewards = read('js/rewards.js'), teacher = read('js/teacher.js');
sets.forEach((s) => {
  const t = JSON.parse(read('data/' + s.file + '.json')), ch = Number(s.key.slice(1));
  const periods = data.lessons.filter((l) => l.chapter === ch).length, c = data.chapters.find((x) => x.no === ch);
  ok(s.periods === periods, s.key + ' จำนวนคาบตรงกับบทเรียน');
  ok(t.subtitle.includes('ภาคเรียนที่ ' + s.term + ' บทที่ ' + c.termNo) || ch === 3, s.key + ' ชื่อชุดตรงกับบท');
  ok(read('data/' + s.file + '.js').includes('window.' + s.global + ' = ' + JSON.stringify(t)), s.file + '.js ตรงกับ .json');
  ok(t.items.length === 20, s.key + ' มี 20 ข้อ');
  ok(new Set(t.items.map((i) => i.id)).size === 20 && new Set(t.items.map((i) => i.q + i.choices.join())).size === 20, s.key + ' ข้อไม่ซ้ำ');
  t.items.forEach((i) => ok(i.q && i.explain && i.choices.length === 4 && new Set(i.choices).size === 4 && i.correct >= 0 && i.correct < 4 && t.topics.some((p) => p.id === i.topic), s.key + ' ' + i.id + ' โครงสร้างข้อ'));
  t.topics.forEach((p) => {
    const r = p.lessons.match(/(\d+)(?:–(\d+))?/);
    ok(r && +r[1] >= 1 && +(r[2] || r[1]) <= periods, s.key + ' หัวข้อ ' + p.title + ' ระบุคาบในบท');
    const min = ch === 1 || ch === 2 ? 4 : 1;     // ชุดเดิมบางหัวข้อมีน้อยกว่า 4 ข้อ
    ok(t.items.filter((i) => i.topic === p.id).length >= min, s.key + ' หัวข้อ ' + p.title + ' มีอย่างน้อย ' + min + ' ข้อ');
  });
  ok(['pre', 'post'].every((m) => assess.includes('test.html?set=' + s.key + '&amp;mode=' + m)), s.key + ' มีลิงก์ในหน้าทดสอบและประเมิน');
  if (ch === 1 || ch === 2) {
    const pos = [0, 1, 2, 3].map((k) => t.items.filter((i) => i.correct === k).length);
    ok(pos.every((v) => v === 5), s.key + ' ตำแหน่งเฉลยกระจายเท่ากัน ' + pos.join('/'));
    ok(!t.items.some((i, k) => k > 1 && i.correct === t.items[k - 1].correct && i.correct === t.items[k - 2].correct), s.key + ' ไม่มีเฉลยตำแหน่งเดิมสามข้อติด');
    const longest = t.items.filter((i) => i.choices.every((x, k) => k === i.correct || x.length < i.choices[i.correct].length)).length;
    ok(longest <= 7, s.key + ' ตัวเลือกที่ถูกไม่เป็นข้อที่ยาวที่สุดบ่อยเกินไป (' + longest + ')');
    ok(rewards.includes("['1', '2']"), 'เหรียญและ XP นับแบบทดสอบบท 1–2');
    ok(teacher.includes(s.pre + '/' + s.post), 'หน้าครูอธิบายชนิด ' + s.pre);
  }
  ok(read('tools/build-data.js').includes("'" + s.file + "'"), s.file + ' อยู่ในตัวสร้างไฟล์สำรอง');
});

// ข้อคำนวณของบท 1–2: คำนวณคำตอบใหม่อีกทาง แล้วเทียบกับตัวเลือกที่เฉลย
const CALC = {
  'pretest-c1': { 'T1-17': (6 + 8 + 7 + 9 + 5) / 5, 'T1-18': 20 / 80 * 100 },
  'pretest-c2': { 'T2-05': 45 - 2 - 3, 'T2-06': 14 / 40, 'T2-07': 24 / (21 + 15 + 24) * 100, 'T2-09': 0.15 * 80, 'T2-11': 6 * 15, 'T2-12': 70 / 20, 'T2-13': 25 / 90 * 360, 'T2-14': 54 / 360 * 100, 'T2-15': 144 / 360 * 200, 'T2-18': 12 / 6, 'T2-19': 18 - 11 }
};
Object.keys(CALC).forEach((f) => {
  const t = JSON.parse(read('data/' + f + '.json'));
  const val = (c) => parseFloat(c) + (/ครึ่ง/.test(c) ? 0.5 : 0);
  Object.keys(CALC[f]).forEach((id) => {
    const i = t.items.find((x) => x.id === id), want = CALC[f][id];
    ok(i && Math.abs(val(i.choices[i.correct]) - want) < 1e-9, id + ' เฉลยตรงค่าคำนวณ ' + want);
    ok(i && i.choices.filter((c) => Math.abs(val(c) - want) < 1e-9).length === 1, id + ' มีตัวเลือกที่ถูกข้อเดียว');
  });
});
// ฐานนิยมสองหมวด
const t2 = JSON.parse(read('data/pretest-c2.json')), m = t2.items.find((i) => i.id === 'T2-08');
ok(m.choices[m.correct] === 'ผลไม้และนม', 'T2-08 ฐานนิยมสองหมวด');
console.log('ตรวจ ' + n + ' รายการ, ผิด ' + bad);
process.exit(bad ? 1 : 0);
