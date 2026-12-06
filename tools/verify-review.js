/* ตรวจข้อค้างทบทวน: รายการข้อที่ค้าง ตัวเลขหน้าแรก และการต่อไฟล์ — node tools/verify-review.js */
const fs = require('fs');
const path = require('path');
const R = path.join(__dirname, '..');
const M = require(R + '/js/misses.js');
const data = require(R + '/data/lessons.json');

let n = 0, bad = 0;
const check = (ok, msg) => { n++; if (!ok) { bad++; console.log('ผิด: ' + msg); } };

const ready = data.lessons.filter((l) => l.status === 'ready');
const ids = [];
ready.forEach((l) => {
  (l.practice || []).forEach((p) => ids.push([p.id, 'practice', l.no]));
  (l.quiz || []).forEach((q) => ids.push([q.id, 'quiz', l.no]));
});
check(ids.length > 300, 'ต้องมีข้อให้ค้นหามากพอ ' + ids.length);

/* find: ทุกข้อหาเจอ และบอกคาบกับชนิดถูก */
ids.forEach(([id, kind, no]) => {
  const f = M.find(data, id);
  check(!!f && f.kind === kind && f.no === no && f.item.id === id, 'find ' + id);
});
check(M.find(data, 'ไม่มีข้อนี้') === null, 'รหัสที่ไม่มีต้องได้ null');

/* open: เฉพาะที่ยังไม่เคลียร์ + ยังมีข้อในบทเรียน เรียงผิดมากสุดก่อน */
check(M.open(data, {}).length === 0 && M.open(data, null).length === 0 && M.open(data, undefined).length === 0, 'ไม่มีข้อผิด → ว่าง');
const [a, b, c, d] = ids.map((x) => x[0]);
const misses = {
  [a]: { n: 1, cleared: false, t: 100 },
  [b]: { n: 3, cleared: false, t: 50 },
  [c]: { n: 5, cleared: true, t: 900 },
  [d]: { n: 3, cleared: false, t: 80 },
  ghost: { n: 9, cleared: false, t: 999 }
};
const o = M.open(data, misses);
check(o.length === 3, 'นับเฉพาะข้อค้าง (ไม่นับที่เคลียร์แล้ว และข้อที่ถูกถอดออกจากบทเรียน) ได้ ' + o.length);
check(o.map((x) => x.id).join() === [d, b, a].join(), 'เรียงผิดมากสุดก่อน เท่ากันให้ผิดล่าสุดก่อน ได้ ' + o.map((x) => x.id).join());
check(o.every((x) => x.item && x.kind && x.no && x.miss), 'ทุกรายการต้องมี item kind no miss');
const m2 = JSON.parse(JSON.stringify(misses));
Object.keys(m2).forEach((k) => { m2[k].cleared = true; });
check(M.open(data, m2).length === 0, 'เคลียร์ครบ → ว่าง');
check(misses[a].cleared === false, 'ไม่แก้ข้อมูลเดิม');

/* การต่อไฟล์ */
const read = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const rev = read('review.html'), idx = read('index.html'), rj = read('js/review.js');
check(/js\/misses\.js/.test(rev) && rev.indexOf('js/misses.js') < rev.indexOf('js/review.js'), 'review.html ต้องโหลด misses.js ก่อน review.js');
check(/js\/misses\.js/.test(idx), 'index.html ต้องโหลด misses.js');
check(/window\.Misses\.open\(/.test(rj), 'review.js ใช้ Misses.open');
check(/id="rv-start"/.test(rj) && /id="rv-focusbar"/.test(rj) && /data-f="skip"/.test(rj) && /data-f="all"/.test(rj), 'review.js ต้องมีปุ่มทบทวนทีละข้อ ข้าม แสดงทั้งหมด');
check(/\.rv-card\.rv-off/.test(read('css/tools.css')) && /\.rv-pill/.test(read('css/daily.css')), 'ต้องมีสไตล์ rv-off และ rv-pill');
check(/review\.html/.test(idx) && /tool-card/.test(idx), 'การ์ดทางเข้าบนหน้าแรกต้องยังอยู่');

console.log('ตรวจ ' + n + ' รายการ, ผิด ' + bad);
process.exit(bad ? 1 : 0);
