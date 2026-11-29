/* ตรวจการคำนวณวันสำคัญ: node tools/verify-days.js */
const D = require('../js/days.js');
let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('ผิด:', m); } };
const utc = (s) => Date.parse(s + 'T00:00:00Z');
D.FIXED.forEach((f) => { const t = new Date(Date.UTC(2027, f[0] - 1, f[1])); ok(t.getUTCMonth() === f[0] - 1 && t.getUTCDate() === f[1], f[4]); });
for (let y = 2026; y <= 2040; y++) {
  const t = new Date(D.secondSaturdayOfJan(y));
  ok(t.getUTCDay() === 6 && t.getUTCDate() >= 8 && t.getUTCDate() <= 14, 'วันเด็ก ' + y);
}
ok(D.secondSaturdayOfJan(2026) === utc('2026-01-10') && D.secondSaturdayOfJan(2027) === utc('2027-01-09'), 'วันเด็ก 2026/2027');
for (let t = utc('2026-01-01'); t <= utc('2029-12-31'); t += 864e5) {
  const u = D.upcoming(t);
  ok(u.length >= D.FIXED.length + 1 && u.every((e, i) => e.inDays >= 0 && e.inDays <= 372 && (!i || e.time >= u[i - 1].time)), new Date(t).toISOString());
}
const find = (d, name) => D.upcoming(utc(d)).find((e) => e.name.indexOf(name) >= 0);
ok(find('2026-11-29', 'วันพ่อ').inDays === 6, 'วันพ่อ');
ok(find('2026-12-31', 'วันขึ้นปีใหม่').inDays === 1, 'ข้ามปี');
ok(find('2027-04-15', 'สงกรานต์').inDays === 0, 'สงกรานต์วันที่ 3');
ok(find('2027-04-16', 'สงกรานต์').inDays > 300, 'หลังสงกรานต์');
ok(find('2027-03-14', 'วันพาย').inDays === 0, 'วันพาย');
console.log('ตรวจ ' + n + ' รายการ, ผิด ' + bad);
process.exit(bad ? 1 : 0);
