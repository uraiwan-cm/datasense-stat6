/* ตรวจทำนองและการเลือกเพลงตามวัน: node tools/verify-music.js */
const M = require('../js/music.js'), D = require('../js/days.js');
let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('ผิด:', m); } };
Object.keys(M.SONGS).forEach((k) => {
  try {
    const a = M.parse(M.SONGS[k].melody), b = M.parse(M.SONGS[k].bass);
    ok(a.beats === b.beats, k + ' จังหวะทำนอง ' + a.beats + ' ≠ เบส ' + b.beats);
  } catch (e) { ok(false, k + ' ' + e.message); }
});
const names = D.upcoming(Date.parse('2026-01-01T00:00:00Z')).map((e) => e.name);
Object.keys(M.BY_DAY).forEach((d) => ok(names.indexOf(d) >= 0 && M.SONGS[M.BY_DAY[d]], 'ชื่อวันไม่ตรง: ' + d));
const at = (s) => M.pick(D.upcoming(Date.parse(s + 'T00:00:00Z')), 7).key;
[['2026-11-29', 'warm'], ['2026-12-14', 'garden'], ['2026-12-24', 'newyear'], ['2027-01-01', 'newyear'], ['2027-01-05', 'children'], ['2027-01-12', 'warm'],
 ['2027-02-10', 'love'], ['2027-03-14', 'pi'], ['2027-03-15', 'garden'], ['2027-04-15', 'songkran'], ['2027-08-06', 'warm']]
  .forEach((c) => ok(at(c[0]) === c[1], c[0] + ' ได้ ' + at(c[0]) + ' ควรเป็น ' + c[1]));
// เพลงที่เป็นไฟล์: ต้องมีไฟล์จริง เป็น mp3 และมีตัวเลือก auto ตัวแรก
const fs = require('fs'), path = require('path');
ok(M.TRACKS[0].key === 'auto' && M.TRACKS.length === 4, 'ตัวเลือกเพลง: auto + 3 ไฟล์');
M.TRACKS.slice(1).forEach((t) => {
  const p = path.join(__dirname, '..', t.file);
  ok(t.icon && t.name && fs.existsSync(p), t.key + ' ไม่มีไฟล์ ' + t.file);
  if (fs.existsSync(p)) { const b = fs.readFileSync(p); ok(b.length > 100000 && b.length < 6000000, t.key + ' ขนาดไฟล์ ' + b.length); ok(b.slice(0, 3).toString() === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0), t.key + ' ไม่ใช่ไฟล์ mp3'); }
});
ok(new Set(M.TRACKS.map((t) => t.key)).size === 4, 'รหัสเพลงซ้ำ');
// ปุ่มเพลงอยู่ทุกหน้า: app.js โหลด music.js ยกเว้นหน้าครู และมีไฟล์ css
const rd = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
ok(/music.js/.test(rd('js/app.js')) && rd('js/app.js').includes("!== 'teacher'"), 'app.js ต้องโหลด music.js ทุกหน้า ยกเว้นหน้าครู');
ok(fs.existsSync(path.join(__dirname, '..', 'css/music.css')) && rd('css/music.css').includes('.music-menu') && !rd('css/garden.css').includes('.music-btn'), 'css เพลงต้องอยู่ใน music.css ที่เดียว');
ok(rd('js/music.js').includes("'musicOn'") && rd('js/music.js').includes("'musicPos'"), 'ต้องจำสถานะเล่นและตำแหน่งข้ามหน้า');
ok(rd('css/pet.css').includes('body:has(.tts-bar) .pet') && !/.pet[data-page="home"]/.test(rd('css/pet.css')), 'น้องจุดต้องอยู่เหนือปุ่มเพลงทุกหน้า');
console.log('ตรวจ ' + n + ' รายการ, ผิด ' + bad);
process.exit(bad ? 1 : 0);
