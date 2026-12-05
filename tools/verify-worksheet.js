/* ตรวจใบงานพิมพ์ได้ทุกคาบ (worksheet.html): โจทย์ครบ ไม่ซ้ำ สร้างซ้ำได้เหมือนเดิม และเฉลยตรงกับคำตอบ
   วิธีใช้: node tools/verify-worksheet.js */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const D = require('../js/drills.js'), S = require('../js/stats.js'), W = require('../js/worksheet-all.js');
const data = require('../data/lessons.json');
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; if (bad < 30) console.log('ผิด:', m); } };
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

// คาบ:ระดับ ที่ชนิดโจทย์มีจำนวนไม่ซ้ำน้อยกว่า 20 ข้อ (หน้าเว็บแจ้งจำนวนจริง)
// จำนวนอื่นยังถือว่าผิด
const LIMITED = { '413:1': 18, '529:3': 18, '530:2': 18, '530:3': 15 };
data.lessons.forEach((L) => {
  ok(!!D.BY_LESSON[L.no], L.no + ' มีตัวสร้างโจทย์');
  W.LEVELS.forEach(([lv]) => [1, 2, 3, 17].forEach((set) => {
    const items = W.pick(D, L.no, lv, 20, set), id = L.no + ' ระดับ ' + lv + ' ชุด ' + set;
    ok(items.length === (LIMITED[L.no + ':' + lv] || 20), id + ' ได้ ' + items.length + ' ข้อ');
    ok(new Set(items.map(W.keyOf)).size === items.length, id + ' โจทย์ไม่ซ้ำ');
    ok(JSON.stringify(W.pick(D, L.no, lv, 20, set)) === JSON.stringify(items), id + ' สร้างซ้ำได้เหมือนเดิม');
    items.forEach((c, i) => {
      const at = id + ' ข้อ ' + (i + 1), a = W.answerText(S, c);
      ok(!/NaN|undefined|Infinity|–$/.test(a + c.q + c.solution), at + ' ข้อความสมบูรณ์');
      ok(!c.q.includes('{{table}}') || !!c.table, at + ' มีตารางประกอบ');
      if (lv !== 'mix') ok(c.level === Number(lv), at + ' ระดับ');
      if (c.choices) ok(Number.isInteger(c.answer) && c.answer >= 0 && c.answer < c.choices.length && c.choices.length <= W.LETTERS.length && a === W.LETTERS[c.answer] + '. ' + c.choices[c.answer], at + ' เฉลยตัวเลือก');
      else {
        const shown = Number((c.unit ? a.slice(0, a.length - c.unit.length - 1) : a).replace(/,/g, ''));
        ok(Math.abs(shown - c.answer) <= Math.max(c.tol, 5e-7), at + ' เฉลย ' + a + ' ต่างจากคำตอบ ' + c.answer);
      }
    });
  }));
  ok(JSON.stringify(W.pick(D, L.no, 'mix', 10, 1)) !== JSON.stringify(W.pick(D, L.no, 'mix', 10, 2)), L.no + ' ชุดต่างกันได้โจทย์ต่างกัน');
});
const o = W.readOptions('?no=516&lv=3&n=15&set=8&space=2&key=full', data.lessons, 1);
ok(o.no === 516 && o.lv === '3' && o.n === 15 && o.set === 8 && o.space === '2' && o.key === 'full', 'อ่านค่าจากลิงก์');
const x = W.readOptions('?no=999&lv=9&n=7&set=-1&space=x&key=y', data.lessons, 401);
ok(x.no === 401 && x.lv === 'mix' && x.n === 10 && x.set === 1 && x.space === '4' && x.key === 'none', 'ค่าไม่ถูกต้องใช้ค่าเริ่มต้น');
const html = read('worksheet.html');
['css/worksheet.css', 'css/worksheet-all.css', 'js/stats.js', 'js/charts.js', 'js/drills.js', 'js/worksheet-all.js', 'js/transition.js'].forEach((f) => ok(html.includes(f), 'หน้าใบงานเรียก ' + f));
ok(html.indexOf('js/worksheet-all.js') > html.indexOf('js/drills.js'), 'ลำดับสคริปต์');
ok(read('js/app.js').includes("worksheet.html\">ใบงานพิมพ์ได้"), 'ลิงก์ท้ายหน้า');
ok(read('js/drill-ui.js').includes("worksheet.html?no="), 'ลิงก์ในหน้าคาบ');
console.log('ตรวจ ' + n + ' รายการ, ผิด ' + bad);
process.exit(bad ? 1 : 0);
