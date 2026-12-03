/* ตรวจกราฟโต้ตอบ (js/play.js): ค่าลิมิต อนุพันธ์ ปริพันธ์ ผลบวกอนุกรม การวาด และหน้าคาบที่ใช้
   วิธีใช้: node tools/verify-play.js */
const fs = require('fs');
const path = require('path');
const { KINDS, LESSONS, lineEq, setBoard, board } = require('../js/play.js');
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('ผิด:', m); } };
const near = (a, b, t) => Math.abs(a - b) <= (t || 1e-6);

// ค่าที่เขียนไว้ในข้อสรุป ตรวจแยกจากสูตรในหน้าเว็บ [คาบ, ลำดับตัวอย่าง, ค่าซ้าย, ค่าขวา, f(a)]
const LIMITS = [[501, 0, 2, 2, null], [501, 1, 5, 5, 5], [502, 0, 3, 3, 1], [502, 1, 2, 3.5, 2], [507, 0, -1, 1, null], [507, 1, 0, 0, 0], [507, 2, 1, 2, 2],
  [509, 0, 1, 1, 1], [509, 1, 4, 4, null], [509, 2, 4, 4, 1.5], [509, 3, 2, 4, 2]];
LIMITS.forEach(([no, i, L, R, fa]) => {
  const p = LESSONS[no].presets[i];
  ok(near(p.left(p.a - 1e-8), L, 1e-6) && near(p.right(p.a + 1e-8), R, 1e-6) && p.fa === fa, no + ' ลิมิต ' + p.name);
});
ok(LIMITS.length === Object.values(LESSONS).filter((c) => c.kind === 'limit').reduce((s, c) => s + c.presets.length, 0), 'ตรวจลิมิตครบทุกตัวอย่าง');

[false, true].forEach((narrow) => Object.entries(LESSONS).forEach(([no, conf]) => {
  setBoard(narrow);
  const { W, H } = board();
  const kind = KINDS[conf.kind], id = (p) => no + ' ' + p.name;
  ok(!!kind && conf.title && conf.presets.length >= 2, no + ' โครงสร้าง');
  conf.presets.forEach((p) => {
    ok(p.think && p.answer, id(p) + ' มีคำถามและข้อสรุป');
    if (conf.kind === 'secant' || conf.kind === 'tangent') {
      for (let x = p.x[0]; x <= p.x[1]; x += 0.37) ok(near(p.df(x), (p.f(x + 1e-5) - p.f(x - 1e-5)) / 2e-5, 1e-4), id(p) + ' อนุพันธ์ที่ ' + x);
      if (p.d2) for (let x = -2; x <= 2; x += 0.5) ok(near(p.d2(x), (p.df(x + 1e-5) - p.df(x - 1e-5)) / 2e-5, 1e-4), id(p) + ' อนุพันธ์อันดับสอง');
    }
    if (conf.kind === 'secant') ok(near(kind.slope(p, 1e-6), p.df(p.a), 1e-4) && near(kind.slope(p, -1e-6), p.df(p.a), 1e-4), id(p) + ' เส้นตัดเข้าหาเส้นสัมผัส');
    if (conf.kind === 'area') {
      ok(near(kind.sum(p, 20000, 'mid'), p.exact, 1e-5), id(p) + ' ค่าปริพันธ์');
      ok(near(kind.sum(p, 200, 'leftp'), p.exact, 0.15) && near(kind.sum(p, 200, 'rightp'), p.exact, 0.15), id(p) + ' ปลายซ้ายขวา');
    }
    if ((conf.kind === 'seq' || conf.kind === 'series') && p.L !== null) {
      const v = kind.valueAt(p, 2000);
      ok(near(v, p.L, 0.01), id(p) + ' เข้าใกล้ ' + p.L + ' ได้ ' + v);
    }
    const list = kind.values(p), modes = kind.modes ? kind.modes.map((m) => m[0]) : [''];
    ok(list.length > 1 && kind.start(p) >= 0 && kind.start(p) < list.length, id(p) + ' ค่าเริ่มต้น');
    list.forEach((v, i) => modes.forEach((m) => {
      const out = kind.draw(p, v, m, 'c') + kind.read(p, v, m);
      ok(!/NaN|undefined|Infinity/.test(out), id(p) + ' วาดค่า ' + v);
      // จุดที่ผู้เรียนต้องดูต้องอยู่ในกรอบกราฟ
      const dots = [...out.matchAll(/<circle class="(?:lp-dot|func-pt)[^"]*" cx="([\d.-]+)" cy="([\d.-]+)"/g)];
      ok(dots.every((d) => +d[1] >= 0 && +d[1] <= W && +d[2] >= 0 && +d[2] <= H), id(p) + ' จุดอยู่ในกรอบ (ค่า ' + v + ')');
    }));
  });
  const html = fs.readFileSync(path.join(__dirname, '..', 'lessons', 'lesson-' + no + '.html'), 'utf8');
  ok(html.includes('css/play.css') && html.indexOf('js/play.js') > html.indexOf('js/lesson.js'), no + ' หน้าคาบเรียกใช้ play');
}));
ok(lineEq(2, -1) === 'y = 2x − 1' && lineEq(-4, -4) === 'y = −4x − 4' && lineEq(0, 4) === 'y = 4' && lineEq(1, 0) === 'y = x', 'การเขียนสมการเส้นตรง');
console.log('ตรวจ ' + n + ' รายการ, ผิด ' + bad);
process.exit(bad ? 1 : 0);
