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
console.log('ตรวจ ' + n + ' รายการ, ผิด ' + bad);
process.exit(bad ? 1 : 0);
