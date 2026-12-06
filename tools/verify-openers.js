/* ตรวจสถานการณ์จริงเปิดคาบ: ทุกคาบที่เปิดแล้วต้องมี และเขียนตามรูปแบบที่กำหนด — node tools/verify-openers.js */
const fs = require('fs');
const path = require('path');
const R = path.join(__dirname, '..');
const data = require(R + '/data/lessons.json');
let n = 0, bad = 0;
const check = (ok, msg) => { n++; if (!ok) { bad++; console.log('ผิด: ' + msg); } };
const seen = new Set();
data.lessons.forEach((l) => {
  if (l.status !== 'ready') { check(!l.opener, 'คาบ ' + l.no + ' ยังไม่เปิดแต่มี opener'); return; }
  const o = l.opener, id = 'คาบ ' + l.no;
  check(o && typeof o.s === 'string' && typeof o.q === 'string', id + ' ไม่มี opener');
  if (!o) return;
  check(Object.keys(o).sort().join() === 'q,s', id + ' คีย์ของ opener ต้องเป็น s กับ q เท่านั้น');
  check(o.s.length >= 40 && o.s.length <= 260, id + ' เรื่องราวยาว ' + o.s.length + ' ตัวอักษร (ควร 40–260)');
  check(o.q.length >= 15 && o.q.length <= 170, id + ' คำถามยาว ' + o.q.length + ' ตัวอักษร (ควร 15–170)');
  check(!/[$\<>]/.test(o.s + o.q), id + ' มีสัญลักษณ์สูตรหรือ HTML (opener เป็นข้อความธรรมดา)');
  check(!/\s{2,}/.test(o.s + o.q) && o.s === o.s.trim() && o.q === o.q.trim(), id + ' ช่องว่างเกิน');
  check(!seen.has(o.s) && !seen.has(o.q), id + ' ซ้ำกับคาบอื่น');
  seen.add(o.s); seen.add(o.q);
  check(o.s !== l.warmup.text, id + ' ซ้ำกับชวนคิดก่อนเรียน');
});
check(seen.size === 168, 'ต้องมี 84 คาบ × 2 ข้อความ ได้ ' + seen.size);
// หน้าคาบต้องแสดง และ data/lessons.js ต้องสร้างใหม่แล้ว
const js = fs.readFileSync(R + '/js/lesson.js', 'utf8');
check(js.includes('L.opener') && js.includes('class="opener"'), 'lesson.js ต้องแสดง opener');
check(fs.readFileSync(R + '/data/lessons.js', 'utf8').split('"opener"').length - 1 === 84, 'data/lessons.js ต้องมี opener 84 คาบ (รัน node tools/build-data.js)');
console.log('ตรวจ ' + n + ' รายการ, ผิด ' + bad);
process.exit(bad ? 1 : 0);
