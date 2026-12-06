/* ตรวจการ์ด "เรียนต่อ" หน้าแรก: เลือกคาบถูกในทุกสถานการณ์ และหน้าแรกต่อไฟล์ครบ — node tools/verify-continue.js */
const fs = require('fs');
const path = require('path');
const R = path.join(__dirname, '..');
const { pick } = require(R + '/js/continue.js');
const data = require(R + '/data/lessons.json');

let n = 0, bad = 0;
const check = (ok, msg) => { n++; if (!ok) { bad++; console.log('ผิด: ' + msg); } };
const is = (r, no, why, msg) => check((r.lesson ? r.lesson.no : null) === no && r.why === why, msg + ' → ได้ ' + (r.lesson && r.lesson.no) + ' ' + r.why);

const ready = data.lessons.filter((l) => l.status === 'ready');
const done = (nos) => Object.fromEntries(nos.map((no) => [no, { visited: true, done: true }]));

is(pick(data, {}, null, 3), 1, 'new', 'ผู้ใช้ใหม่ เริ่มคาบแรกของบทตั้งต้น');
is(pick(data, {}, null, 4), 401, 'new', 'ผู้ใช้ใหม่ที่เลือกบทลำดับ');
is(pick(data, { 405: { visited: true } }, 405, 4), 405, 'resume', 'คาบล่าสุดยังไม่จบ เรียนต่อคาบเดิม');
is(pick(data, done([405]), 405, 4), 406, 'next', 'คาบล่าสุดจบแล้ว ไปคาบถัดไป ไม่ย้อนไปคาบ 1');
is(pick(data, Object.assign(done([405]), { 406: { visited: true } }), 405, 4), 406, 'resume', 'คาบถัดไปเคยเปิดแล้ว');
is(pick(data, { 405: { visited: true } }, 405, 3), 405, 'resume', 'คาบล่าสุดมาก่อนบทที่เลือกดูบนแผนที่');
is(pick(data, { 403: { visited: true }, 407: { visited: true } }, null, 4), 407, 'resume', 'ไม่รู้คาบล่าสุด เลือกคาบที่ค้างไว้ไกลสุด');
is(pick(data, done([401, 402]), null, 4), 403, 'next', 'ไม่รู้คาบล่าสุดและไม่มีคาบค้าง');
is(pick(data, done([420]), 420, 4), 401, 'next', 'จบคาบสุดท้าย แต่ยังมีคาบก่อนหน้าที่ข้ามไว้');
const seq = ready.filter((l) => l.chapter === 4).map((l) => l.no);
is(pick(data, done(seq), 420, 4), 501, 'next', 'จบบทลำดับครบ ไปแคลคูลัส (ภาคเรียนเดียวกัน)');
const s1 = ready.filter((l) => l.chapter === 1).map((l) => l.no);
is(pick(data, done(s1), s1[s1.length - 1], 1), 201, 'next', 'จบสถิติบท 1 ไปบท 2');
is(pick(data, done(ready.map((l) => l.no)), 14, 3), null, 'all', 'เรียนครบทุกคาบ');
is(pick(data, {}, 999999, 3), 1, 'new', 'รหัสคาบล่าสุดที่ไม่มีจริงถูกข้าม');
// ทุกคาบ: ถ้าเป็นคาบล่าสุดที่ยังไม่จบ ต้องพากลับคาบนั้น และมีไฟล์หน้าคาบจริง
ready.forEach((l) => {
  is(pick(data, { [l.no]: { visited: true } }, l.no, 3), l.no, 'resume', 'กลับคาบ ' + l.no);
  check(fs.existsSync(R + '/lessons/lesson-' + String(l.no).padStart(2, '0') + '.html'), 'ไม่มีหน้าคาบ ' + l.no);
  const after = pick(data, done([l.no]), l.no, l.chapter);
  check(after.lesson && after.lesson.no !== l.no, 'จบคาบ ' + l.no + ' แล้วต้องพาไปคาบอื่น');
});

const html = fs.readFileSync(R + '/index.html', 'utf8');
check(html.indexOf('js/rewards.js') < html.indexOf('js/continue.js'), 'continue.js ต้องโหลดหลัง rewards.js');
check(html.indexOf('id="me"') < html.indexOf('id="garden-wrap"') && html.indexOf('id="path"') < html.indexOf('id="garden-wrap"'), 'วันสำคัญและสวนต้องอยู่หลังความก้าวหน้าและแผนที่');
['id="days"', 'id="garden"', 'id="go-card"'].forEach((id, i) => check(html.split(id).length === (i < 2 ? 2 : 1), id + ' จำนวนไม่ถูกต้อง'));
check(fs.readFileSync(R + '/js/app.js', 'utf8').includes("Store.set('lastLesson', here.no)"), 'หน้าคาบต้องจำคาบล่าสุด');
check(/USER_KEYS = \[[^\]]*'lastLesson'/.test(fs.readFileSync(R + '/js/auth.js', 'utf8')), 'คาบล่าสุดต้องแยกตามผู้ใช้');

console.log('ตรวจ ' + n + ' รายการ, ผิด ' + bad);
process.exit(bad ? 1 : 0);
