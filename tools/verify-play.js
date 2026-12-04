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
  [509, 0, 1, 1, 1], [509, 1, 4, 4, null], [509, 2, 4, 4, 1.5], [509, 3, 2, 4, 2],
  [503, 0, 9, 9, 9], [503, 1, 5.5, 5.5, 5.5], [503, 2, 4, 4, null], [505, 0, 6, 6, null], [505, 1, -1, -1, null], [505, 2, 1.25, 1.25, null],
  [506, 0, 0.25, 0.25, null], [506, 1, 1 / 6, 1 / 6, null], [506, 2, 3, 3, null]];
const slopeOf = (f, x) => (f(x + 1e-5) - f(x - 1e-5)) / 2e-5;
const close = (a, b) => Math.abs(a - b) <= 1e-4 * Math.max(1, Math.abs(b));
// กราฟชุดที่สอง: ตรวจค่าที่เขียนไว้ในข้อสรุปด้วยการคำนวณแยก
function second(kind, conf, p, id) {
  if (conf.kind === 'limit' && p.orig) [-0.7, -0.2, -0.01, 0.01, 0.2, 0.7].forEach((d) => ok(close(p.orig(p.a + d), p.left(p.a + d)), id + ' รูปย่อตรงกับรูปเดิม'));
  if (conf.kind === 'combo') {
    ok(close(p.f(p.a), p.L) && close(p.g(p.a), p.M), id + ' ค่า L, M');
    kind.modes.forEach(([m]) => ok(close(kind.h(p, m, p.a + 1e-7), kind.limitOf(p, m)), id + ' ลิมิต ' + m));
    for (let x = p.a - 0.6; x <= p.a + 0.6; x += 0.01) ok(Math.abs(p.g(x)) > 0.05, id + ' ตัวส่วนไม่เป็นศูนย์ในกรอบ');
  }
  if (conf.kind === 'far') {
    if (p.L === null) ok(p.f(p.a + 1e-4) > 1e7 && p.f(p.a - 1e-4) > 1e7, id + ' โตไม่จำกัด');
    else ok(Math.abs(p.f(1e7) - p.L) < 1e-4, id + ' ลิมิตที่อนันต์');
  }
  if (conf.kind === 'joint') ok(kind.values(p).filter((k) => Math.abs(p.left(p.a, k) - p.right(p.a, k)) < 1e-9).join() === String(p.k0), id + ' มี k ที่ต่อเนื่องค่าเดียวคือ ' + p.k0);
  if (conf.kind === 'pair') kind.values(p).forEach((x) => { for (let i = 1; i < p.curves.length; i++) ok(close(slopeOf(p.curves[i - 1][1], x), p.curves[i][1](x)), id + ' อนุพันธ์ลำดับ ' + i + ' ที่ ' + x); });
  if (conf.kind === 'parts') {
    kind.values(p).forEach((x) => ok(close(slopeOf(p.f, x), p.df(x)), id + ' อนุพันธ์ที่ ' + x));
    if (p.best) {
      let top = -Infinity; for (let i = 0; i <= 2000; i++) { const x = p.move[0] + (p.best[0] * 2 - p.move[0]) * i / 2000; if (x <= p.move[1]) top = Math.max(top, p.f(x)); }
      ok(close(p.f(p.best[0]), p.best[1]) && top <= p.best[1] + 1e-9 && kind.values(p).includes(p.best[0]) && Math.abs(p.df(p.best[0])) < 1e-9, id + ' ค่าสูงสุด');
    }
  }
  if (conf.kind === 'family') {
    for (let x = Math.max(from(p), p.x[0]) + 0.05; x < p.x[1]; x += 0.31) ok(close(slopeOf(p.F, x), p.f(x)), id + ' F′ = f ที่ ' + x);
    if (p.point) ok(close(p.F(p.point[0]) + p.C0, p.point[1]) && kind.values(p).includes(p.C0) && kind.values(p)[kind.start(p)] !== p.C0, id + ' ค่า C');
  }
  if (conf.kind === 'split') {
    for (let x = p.x[0]; x < p.x[1]; x += 0.43) ok(close(slopeOf(p.F, x), p.f(x)), id + ' F′ = f ที่ ' + x);
    kind.values(p).forEach((c) => ok(close(kind.integral(p, p.a, c) + kind.integral(p, c, p.b), p.F(p.b) - p.F(p.a)), id + ' ต่อช่วงที่ c = ' + c));
  }
}
const from = (p) => p.from === undefined ? p.x[0] : p.from;
// ตัวเลขที่เขียนในข้อสรุปของบทลำดับและอนุกรม ตรวจแยกจากหน้าเว็บ [คาบ, ตัวอย่าง, n, ค่า, โหมด]
const sum = (f, n) => { let s = 0; for (let k = 1; k <= n; k++) s += f(k); return s; };
const AT = [[401, 0, 4, 11], [401, 2, 5, 47], [401, 3, 6, 70], [402, 0, 20, 62], [402, 3, 12, 78], [403, 0, 15, 59], [403, 1, 4, 14], [403, 1, 9, 34], [403, 1, 20, 78],
  [403, 2, 8, -2], [403, 3, 11, 2000], [403, 3, 12, 2150], [404, 0, 7, 192], [404, 1, 6, -1 / 3], [404, 3, 6, 6400], [404, 3, 7, 12800], [405, 0, 9, 18], [405, 2, 6, 16], [405, 3, 12, 950],
  [409, 0, 5, 35], [409, 1, 10, 165], [409, 2, 10, 275], [409, 3, 7, 245], [410, 0, 11, 253], [410, 1, 6, 75], [410, 2, 8, 152], [411, 0, 10, 210], [411, 1, 25, 1325], [411, 2, 30, 277.5], [411, 3, 10, 155],
  [412, 0, 4, 80], [412, 0, 5, 242], [412, 1, 5, 33], [412, 2, 5, 121], [413, 0, 8, 255], [413, 1, 6, 189], [413, 2, 6, 182 / 3], [413, 3, 10, 1023],
  [416, 0, 12, 7800, 'sum', 0], [416, 0, 12, 4095, 'sum', 1], [416, 0, 15, 12000, 'sum', 0], [416, 0, 15, 32767, 'sum', 1], [416, 1, 11, 22000, 'sum', 0], [416, 1, 11, 22000, 'sum', 1],
  [417, 0, 3, 11500, 'term', 0], [417, 0, 3, 11576.25, 'term', 1], [417, 1, 4, 22510.1762, 'term', 1],
  [418, 0, 3, 3030.1, 'fv'], [418, 1, 4, 43101.25, 'fv'], [418, 2, 6, 11590.95, 'pv'], [418, 3, 5, 99999.993, 'fv']];
AT.forEach(([no, i, n, want, mode, which]) => {
  const c = LESSONS[no], p = c.presets[i], k = KINDS[c.kind];
  const got = c.kind === 'pairs' ? k.sum(p, n) : c.kind === 'annuity' ? k.total(p, n, mode) : c.kind === 'duel' || c.kind === 'race' ? k.value(p, which, n, mode) : k.valueAt(p, n);
  ok(Math.abs(got - want) < 0.006, no + ' ตัวอย่าง ' + i + ' ที่ n = ' + n + ' ได้ ' + got + ' คาด ' + want);
});
ok(sum(LESSONS[412].presets[2].term, 5) === 121 && LESSONS[412].presets[2].term(5) === 81, 'ข่าวลือ วันที่ 5');
ok(sum((k) => Math.pow(2, k - 1), 19) < 1e6 && sum((k) => Math.pow(2, k - 1), 20) > 1e6, 'ออมเหรียญเกินล้านที่ 20 วัน');
const T = LESSONS[416].presets[2].two, P = LESSONS[417].presets[2].two;
ok(T[0][1](13) > T[1][1](13) && T[1][1](14) > T[0][1](14), 'เงินเดือนแบบ 5% แซงในปีที่ 14');
ok(sum(T[0][1], 18) > sum(T[1][1], 18) && sum(T[1][1], 19) > sum(T[0][1], 19), 'ยอดสะสมแซงในปีที่ 19');
ok(P[1][1](9) < 200 && P[1][1](10) >= 200 && P[0][1](12) < 200 && P[0][1](13) >= 200, 'ปีที่เงินเป็นสองเท่า');
ok(LESSONS[403].presets[2].term(7) > 0, 'พจน์ลบแรกคือพจน์ที่ 8');
function sequences(kind, conf, p, id) {
  if (p.closed) kind.values(p).forEach((n) => ok(Math.abs(p.closed(n) - sum(p.term, n)) < 1e-6, id + ' สมบัติซิกมาที่ n = ' + n));
  if (p.ratio !== undefined) kind.values(p).forEach((n) => ok(Math.abs((p.ratio * p.term(n) - p.term(1)) / (p.ratio - 1) - sum(p.term, n)) < 1e-6, id + ' สูตร rS − S ที่ n = ' + n));
  if (p.note && conf.kind === 'seq') for (let n = 2; n <= p.maxN; n++) ok(p.term(n) === 2 * p.term(n - 1) + 1, id + ' นิยามเวียนเกิด');
  if (conf.kind === 'pairs') kind.values(p).forEach((n) => ok(Math.abs(kind.sum(p, n) - n * (kind.term(p, 1) + kind.term(p, n)) / 2) < 1e-9, id + ' จับคู่ที่ n = ' + n));
  if (conf.kind === 'annuity') kind.values(p).forEach((n) => ['fv', 'pv'].forEach((m) => ok(Math.abs(kind.total(p, n, m) - kind.formula(p, n, m)) < 1e-6, id + ' ' + m + ' ที่ n = ' + n)));
}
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
    second(kind, conf, p, id(p));
    sequences(kind, conf, p, id(p));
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
