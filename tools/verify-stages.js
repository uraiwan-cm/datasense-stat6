/* ตรวจการแบ่งคาบเป็น 4 ช่วง (ส่วนที่ตรวจโดยไม่ต้องเปิดเบราว์เซอร์) — node tools/verify-stages.js
   การเปิดทุกคาบจริงใช้ตรวจในเบราว์เซอร์ (ดูบันทึกการส่งงาน) */
const fs = require('fs');
const path = require('path');
const R = path.join(__dirname, '..');
let n = 0, bad = 0;
const check = (ok, msg) => { n++; if (!ok) { bad++; console.log('ผิด: ' + msg); } };
const js = fs.readFileSync(R + '/js/lesson.js', 'utf8'), css = fs.readFileSync(R + '/css/effects.css', 'utf8');

// ส่วนที่หน้าคาบสร้างทั้งหมด ต้องอยู่ในช่วงใดช่วงหนึ่งพอดี
const built = [...js.matchAll(/sec\('(sec-[a-z]+)'/g)].map((m) => m[1]);
const block = js.slice(js.indexOf('const STAGES = ['), js.indexOf('function stages()'));
const staged = [...block.matchAll(/'(sec-[a-z]+)'/g)].map((m) => m[1]);
check(built.length === 8, 'ส่วนของหน้าคาบต้องมี 8 ส่วน ได้ ' + built.length);
built.forEach((id) => check(staged.filter((s) => s === id).length === 1, id + ' ต้องอยู่ในช่วงเดียว'));
staged.forEach((id) => check(built.includes(id), id + ' ไม่มีในหน้าคาบ'));
check((block.match(/icon:/g) || []).length === 4, 'ต้องมี 4 ช่วง');
// ลำดับการเรียนต้องเรียงตามลำดับส่วนในหน้า
check(staged.join() === built.join(), 'ลำดับส่วนในช่วงต้องตรงกับลำดับในหน้า');

check(js.includes('id="stages-host"') && !js.includes('class="toc"'), 'สารบัญเดิมต้องถูกแทนที่ด้วยแถบ 4 ช่วง');
check(js.includes('stages();') && js.indexOf('stages();') > js.indexOf('wireBox();'), 'ต้องเรียก stages() หลังสร้างและเชื่อมหน้า');
check(js.includes("addEventListener('hashchange', jump)") && js.includes('document.getElementById(id)'), 'ลิงก์ #sec-… ต้องพาไปช่วงที่ถูกต้อง');
check(js.includes("S.set('lessonAll'"), 'ต้องจำตัวเลือกดูทั้งหมดในหน้าเดียว');

// CSS: โหมดนำเสนอและการพิมพ์ต้องเห็นครบ
check(css.includes('html:not(.presenting) #lesson-root.staged:not(.stg-all) [data-stage]:not(.stg-on)'), 'ซ่อนเฉพาะนอกโหมดนำเสนอและโหมดแบ่งช่วง');
check(/@media print \{[^}]*#lesson-root\.staged \[data-stage\]/.test(css), 'พิมพ์ต้องแสดงทุกช่วง');
check(css.includes('html.presenting .stages'), 'โหมดนำเสนอซ่อนแถบช่วง');

// ทุกหน้าคาบต้องใช้ lesson.js และ effects.css (แถบช่วงอยู่ในสองไฟล์นี้)
const dir = R + '/lessons';
fs.readdirSync(dir).filter((f) => /^lesson-\d+\.html$/.test(f)).forEach((f) => {
  const h = fs.readFileSync(dir + '/' + f, 'utf8');
  check(h.includes('../js/lesson.js') && h.includes('../css/effects.css') && h.includes('id="lesson-root"'), f + ' ขาดไฟล์ที่ใช้แบ่งช่วง');
});

console.log('ตรวจ ' + n + ' รายการ, ผิด ' + bad);
process.exit(bad ? 1 : 0);
