/* ตรวจตัวคำนวณเครื่องมือช่วยคิดภาคเรียนที่ 1 (js/mathx.js) และหน้าเว็บที่เกี่ยวข้อง
   วิธีใช้: node tools/verify-tools-t1.js */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const M = require(path.join(root, 'js', 'mathx.js'));

let count = 0, fail = 0;
const ok = (cond, msg) => { count++; if (!cond) { fail++; if (fail <= 30) console.log('ผิด: ' + msg); } };
const near = (a, b, tol) => Math.abs(a - b) <= (tol || 1e-9) * Math.max(1, Math.abs(a), Math.abs(b));
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

// สุ่มแบบกำหนดเมล็ดได้
let seed = 12345;
const rnd = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };

/* 1) อ่านสูตร: เทียบกับฟังก์ชันที่เขียนด้วย JavaScript โดยตรง */
const CASES = [
  ['x^2-3x+2', (x) => x * x - 3 * x + 2], ['-x^2', (x) => -(x * x)], ['(-x)^2', (x) => x * x], ['2x', (x) => 2 * x], ['3(x+1)', (x) => 3 * (x + 1)],
  ['(x+1)(x-1)', (x) => x * x - 1], ['x(x+2)', (x) => x * (x + 2)], ['(x^2-4)/(x-2)', (x) => (x * x - 4) / (x - 2)], ['1/2x', (x) => x / 2], ['1/(2x)', (x) => 1 / (2 * x)],
  ['x^-2', (x) => 1 / (x * x)], ['2^3^2', () => 512], ['sqrt(x+4)', (x) => Math.sqrt(x + 4)], ['√(x+9)-3', (x) => Math.sqrt(x + 9) - 3], ['2√x', (x) => 2 * Math.sqrt(x)],
  ['abs(x-1)', (x) => Math.abs(x - 1)], ['x² + x³', (x) => x * x + x ** 3], ['f(x) = 5 − x', (x) => 5 - x], ['y=3×x÷4', (x) => 3 * x / 4], ['X+.5', (x) => x + 0.5],
  ['x^(1/2)', (x) => Math.sqrt(x)], ['4x^3-2x^2+x-7', (x) => 4 * x ** 3 - 2 * x * x + x - 7], ['--x', (x) => x], ['2(x-3)^2+1', (x) => 2 * (x - 3) ** 2 + 1]
];
for (const [src, f] of CASES) {
  const a = M.parse(src);
  for (const x of [0.3, 1.7, 2.9, 5, -1.3]) {
    const want = f(x), got = M.evaluate(a, x);
    ok(isFinite(want) ? near(got, want) : Number.isNaN(got), src + ' ที่ ' + x + ' ได้ ' + got + ' ควร ' + want);
  }
}
for (const bad of ['', 'x+', '(x', 'x)', '2 3', 'y+1', 'sin(x)', 'alert(1)', 'sqrt x', 'x^', '*x', '1..2', 'x'.repeat(300), '('.repeat(100) + 'x' + ')'.repeat(100), '-'.repeat(150) + 'x']) {
  let threw = false;
  try { M.parse(bad); } catch (e) { threw = /[ก-๙]/.test(e.message); }
  ok(threw, 'ควรแจ้งข้อผิดพลาดภาษาไทย: ' + bad.slice(0, 20));
}
ok(M.evaluate(M.parse('1/x'), 0) !== M.evaluate(M.parse('1/x'), 0), '1/0 ต้องไม่นิยาม');
ok(M.constant('-3/4') === -0.75, 'constant');
let threw = false; try { M.constant('x+1'); } catch (e) { threw = true; } ok(threw, 'constant ห้ามมี x');

/* 2) อนุพันธ์: สุ่มสูตร เทียบกับผลต่างกลาง */
const leaf = () => ['x', 'x', String(1 + rnd(5)), '(x+' + (1 + rnd(4)) + ')', 'x^' + (2 + rnd(3))][rnd(5)];
function gen(depth) {
  if (depth <= 0) return leaf();
  const a = gen(depth - 1), b = gen(depth - 1);
  return [
    '(' + a + ')+(' + b + ')', '(' + a + ')-(' + b + ')', '(' + a + ')*(' + b + ')', '(' + a + ')/((' + b + ')^2+1)',
    '(' + a + ')^' + (2 + rnd(3)), 'sqrt((' + a + ')^2+' + (1 + rnd(3)) + ')', '-(' + a + ')', (2 + rnd(5)) + '(' + a + ')'
  ][rnd(8)];
}
let compared = 0;
for (let t = 0; t < 900; t++) {
  const src = gen(1 + rnd(2));
  let a;
  try { a = M.parse(src); } catch (e) { ok(false, 'สูตรสุ่มอ่านไม่ได้ ' + src); continue; }
  const d = M.derive(a), sum = M.powerSum(a);
  const d2 = M.derive(d.ast);
  for (const x of [0.37, 1.21, -0.83]) {
    const h = 1e-6, num = (M.evaluate(a, x + h) - M.evaluate(a, x - h)) / (2 * h), got = M.evaluate(d.ast, x);
    if (!isFinite(num) || !isFinite(got) || Math.abs(num) > 1e6) continue;
    compared++;
    ok(near(got, num, 2e-4), 'อนุพันธ์ ' + src + ' ที่ ' + x + ': ' + got + ' vs ' + num);
    const num2 = (M.evaluate(d.ast, x + h) - M.evaluate(d.ast, x - h)) / (2 * h), got2 = M.evaluate(d2.ast, x);
    if (isFinite(num2) && Math.abs(num2) < 1e6) ok(near(got2, num2, 2e-3), 'อนุพันธ์อันดับสอง ' + src + ' ที่ ' + x);
    ok(near(M.evaluate(M.tidy(d.ast), x), got, 1e-6), 'ย่อรูปอนุพันธ์ ' + src + ' ที่ ' + x);
    const dShort = M.derive(M.tidy(d.ast)).ast;
    ok(!isFinite(got2) || Math.abs(got2) > 1e6 || near(M.evaluate(dShort, x), got2, 1e-5), 'อนุพันธ์อันดับสองจากรูปย่อ ' + src + ' ที่ ' + x);
    if (sum) {
      ok(near(M.sumEval(sum, x), M.evaluate(a, x), 1e-7), 'กระจายพจน์ ' + src);
      ok(near(M.sumEval(M.sumDerive(sum), x), got, 1e-6), 'อนุพันธ์จากการกระจาย ' + src);
    }
  }
}
ok(compared > 1500, 'จำนวนจุดเทียบอนุพันธ์ ' + compared);
const dtext = (src) => { const a = M.parse(src), d = M.derive(a), s = M.powerSum(a); return M.isFlat(a) && s ? M.sumTex(M.sumDerive(s)) : M.tex(d.ast); };
ok(dtext('x^3-3x') === '3x^{2}-3', 'x^3-3x → ' + dtext('x^3-3x'));
ok(dtext('4x^2+5') === '8x', '4x^2+5 → ' + dtext('4x^2+5'));
ok(dtext('7') === '0', 'ค่าคงตัว');
ok(M.derive(M.parse('(2x+1)^5')).rules.includes('chain'), 'ต้องใช้กฎลูกโซ่');
ok(!M.isFlat(M.parse('(2x+1)^5')) && !M.isFlat(M.parse('(x^2+1)(3x-2)')) && !M.isFlat(M.parse('(2x)^3')) && M.isFlat(M.parse('-x^2+4x+1')) && M.isFlat(M.parse('sqrt(x)')), 'การแยกสูตรเรียงพจน์');
ok(M.derive(M.parse('(x^2+1)(3x-2)')).rules.includes('product') && M.derive(M.parse('(x+1)/(x-1)')).rules.includes('quotient'), 'กฎผลคูณ/ผลหาร');
ok(M.powerSum(M.parse('sqrt(x^2)')) === null, 'ห้ามย่อ sqrt(x^2) เป็น x');
ok(M.powerSum(M.parse('(x^2)^(1/2)')) === null, 'ห้ามย่อ (x^2)^(1/2)');
const q = M.tidy(M.derive(M.parse('(x+1)/(x-1)')).ast);
ok(M.tex(q) === '\\dfrac{-2}{\\left(x-1\\right)^{2}}', 'ย่อกฎผลหาร ' + M.tex(q));
for (const src of ['2^x', 'abs(x)']) { let t = false; try { M.derive(M.parse(src)); } catch (e) { t = true; } ok(t, 'อนุพันธ์ ' + src + ' ต้องแจ้งว่าไม่รองรับ'); }

/* 3) TeX: วงเล็บสมดุลและไม่มีค่าเสีย */
const balanced = (s) => { let n = 0; for (const c of s) { if (c === '{') n++; if (c === '}') n--; if (n < 0) return false; } return n === 0 && (s.match(/\\left/g) || []).length === (s.match(/\\right/g) || []).length && !/NaN|undefined|Infinity|\+-|--/.test(s); };
seed = 999;
for (let t = 0; t < 400; t++) {
  const a = M.parse(gen(2)), d = M.derive(a);
  ok(balanced(M.tex(a)), 'TeX ' + M.tex(a));
  ok(balanced(M.tex(d.ast)), 'TeX อนุพันธ์ ' + M.tex(d.ast));
}

/* 4) ลิมิต: ค่าที่รู้คำตอบ */
const LIM = [
  ['(x^2-4)/(x-2)', 2, 4], ['(x^2-9)/(x-3)', 3, 6], ['(x^3-8)/(x-2)', 2, 12], ['(sqrt(x+4)-2)/x', 0, 0.25], ['(sqrt(x)-3)/(x-9)', 9, 1 / 6],
  ['x^2+2x', 1, 3], ['(x^3-3x+2)/(x-1)^2', 1, 3], ['(x^2-5x+6)/(x^2-4)', 2, -0.25], ['(1/x-1/3)/(x-3)', 3, -1 / 9], ['((2+x)^2-4)/x', 0, 4], ['x^2', 0, 0], ['(x^2-1)/(x-1)', 100, 101]
];
for (const [src, a, L] of LIM) { const r = M.limitAt(M.parse(src), a); ok(r.both.type === 'num' && near(r.both.L, L, 1e-5), 'ลิมิต ' + src + ' → ' + a + ' ได้ ' + JSON.stringify(r.both)); }
for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) {
  const r = M.limitAt(M.parse('(x-(' + a + '))(x-(' + b + '))/(x-(' + a + '))'), a);
  ok(r.both.type === 'num' && near(r.both.L, a - b, 1e-5) && !r.continuous && Number.isNaN(r.fa), 'ลิมิตรูโหว่ ' + a + ',' + b + ' ' + JSON.stringify(r.both));
}
const T = (src, a) => M.limitAt(M.parse(src), a);
ok(T('abs(x-1)/(x-1)', 1).both.type === 'jump', 'ซ้ายขวาไม่เท่า');
ok(T('1/(x-3)^2', 3).both.type === 'inf', 'อนันต์บวก');
ok(T('-1/x^2', 0).both.type === '-inf', 'อนันต์ลบ');
ok(T('1/x', 0).both.type === 'jump' && T('1/x', 0).left.type === '-inf' && T('1/x', 0).right.type === 'inf', '1/x');
ok(T('sqrt(x)', 0).both.type === 'undef', 'sqrt ที่ 0 ด้านซ้ายไม่นิยาม');
ok(T('x^2+2x', 1).continuous, 'ต่อเนื่อง');
ok(!T('(x^2-4)/(x-2)', 2).continuous, 'รูโหว่ไม่ต่อเนื่อง');
const FAR = [['(3x^2+1)/(x^2-5)', 3], ['1/x', 0], ['(2x+1)/(5x-3)', 0.4], ['(x+1)/(x^2+1)', 0], ['sqrt(x^2+4x)-x', 2], ['7', 7]];
for (const [src, L] of FAR) { const r = M.limitFar(M.parse(src), 1); ok(r.type === 'num' && Math.abs(r.L - L) < 1e-3, 'ลิมิตที่อนันต์ ' + src + ' ' + JSON.stringify(r)); }
ok(M.limitFar(M.parse('x^2'), 1).type === 'inf' && M.limitFar(M.parse('x^3'), -1).type === '-inf' && M.limitFar(M.parse('1-x^2'), 1).type === '-inf', 'ลิมิตที่อนันต์ไม่มีขอบเขต');

/* 5) ปริพันธ์ */
seed = 77;
for (let t = 0; t < 300; t++) {
  const c = [rnd(11) - 5, rnd(11) - 5, rnd(11) - 5, rnd(7) - 3], a = rnd(9) - 4, b = a + 1 + rnd(5);
  const src = '(' + c[0] + ')+(' + c[1] + ')x+(' + c[2] + ')x^2+(' + c[3] + ')x^3';
  const F = (x) => c.reduce((s, k, i) => s + k * x ** (i + 1) / (i + 1), 0);
  const r = M.integral(M.parse(src), a, b);
  ok(r.ok && near(r.value, F(b) - F(a), 1e-9) && near(r.numeric, r.value, 1e-8) && r.F !== null, 'ปริพันธ์ ' + src + ' [' + a + ',' + b + ']');
  ok(r.area >= Math.abs(r.value) - 1e-3, 'พื้นที่ต้องไม่น้อยกว่าค่าปริพันธ์ ' + src);
  ok(near(M.riemann(M.parse(src), a, b, 20000, 'mid'), r.value, 1e-5), 'ผลบวกสี่เหลี่ยมเข้าใกล้ค่าปริพันธ์ ' + src);
}
const I = (src, a, b) => M.integral(M.parse(src), a, b);
ok(near(I('x^2', 0, 3).value, 9), 'x^2');
ok(near(I('x^2-4', 0, 3).value, -3) && Math.abs(I('x^2-4', 0, 3).area - 23 / 3) < 1e-4, 'พื้นที่แยกช่วง ' + I('x^2-4', 0, 3).area);
ok(near(I('sqrt(x)', 0, 4).value, 16 / 3), 'ราก');
ok(near(I('1/x^2', 1, 4).value, 0.75), 'x^-2');
ok(I('1/x', 1, 2).ok && I('1/x', 1, 2).F === null && near(I('1/x', 1, 2).value, Math.LN2, 1e-8), '1/x');
for (const [src, a, b] of [['1/x', -1, 1], ['1/x^2', -1, 2], ['1/(x-0.3333)', 0, 1], ['1/(x-0.3333)^2', 0, 1], ['x^-2', -2, 1], ['sqrt(x)', -1, 1], ['1/(x^2-2)', 0, 2], ['(x^2-4)/(x-2)', 0, 3]]) ok(!I(src, a, b).ok, 'ต้องแจ้งว่าไม่นิยามในช่วง ' + src);
for (const [src, a, b] of [['1/(x^2+1)', -3, 3], ['(x+1)/(x+5)', 0, 2], ['1/(x-3)', 0, 2], ['x^3', -2, 2]]) ok(I(src, a, b).ok, 'ต้องคำนวณได้ ' + src);

/* 6) จุดสูงสุดต่ำสุด */
const turns = (src, lo, hi) => { const a = M.parse(src); return M.turning(a, M.derive(a).ast, lo, hi); };
let t1 = turns('x^3-3x', -4, 4);
ok(t1.length === 2 && t1[0].type === 'max' && near(t1[0].x, -1, 1e-6) && near(t1[0].y, 2, 1e-6) && t1[1].type === 'min' && near(t1[1].x, 1, 1e-6), 'x^3-3x ' + JSON.stringify(t1));
t1 = turns('-x^2+4x+1', -2, 6);
ok(t1.length === 1 && t1[0].type === 'max' && near(t1[0].x, 2, 1e-6) && near(t1[0].y, 5, 1e-6), 'พาราโบลา');
ok(turns('x^3', -3, 3).length === 0 && turns('2x+1', -3, 3).length === 0 && turns('1/x^2', -3, 3).length === 0, 'ไม่มีจุดกลับ');

/* 7) ลำดับและอนุกรม: เทียบกับการบวกทีละพจน์ */
for (const kind of ['ari', 'geo']) for (const a1 of [-7, -1, 0.5, 3, 100]) for (const k of kind === 'ari' ? [-5, -0.5, 0, 2, 7] : [-2, -0.5, 0.5, 1, 3]) {
  let sum = 0, v = a1;
  for (let n = 1; n <= 15; n++) {
    if (n > 1) v = kind === 'geo' ? v * k : v + k;
    sum += v;
    ok(near(M.term(kind, a1, k, n), v) && near(M.partial(kind, a1, k, n), sum), kind + ' ' + a1 + ' ' + k + ' n=' + n);
  }
  const b = M.behaviour(kind, a1, k);
  if (b.series !== null) ok(near(M.partial(kind, a1, k, 200), b.series, 1e-9), 'ผลบวกอนันต์ ' + kind + ' ' + a1 + ' ' + k);
  if (b.seq !== null) ok(near(M.term(kind, a1, k, 200), b.seq, 1e-9), 'ลิมิตลำดับ ' + kind + ' ' + a1 + ' ' + k);
  if (kind === 'ari' && k !== 0) ok(b.seq === null && b.series === null, 'เลขคณิตลู่ออก');
  if (kind === 'geo' && Math.abs(k) > 1) ok(b.seq === null && b.series === null, 'เรขาคณิตลู่ออก');
  const found = M.detect([1, 2, 3, 4].map((n) => M.term(kind, a1, k, n)));
  ok(found && [1, 5, 9].every((n) => near(M.term(found.kind, found.a1, found.k, n), M.term(kind, a1, k, n))), 'ตรวจชนิด ' + kind + ' ' + a1 + ' ' + k);
}
ok(M.detect([1, 4, 9, 16]) === null && M.detect([1, 2]) === null && M.detect([0, 0, 1]) === null, 'ไม่ใช่ลำดับเลขคณิต/เรขาคณิต');

/* 8) หน้าเว็บ */
const PAGES = { sequence: 'seq', limit: 'limit', derivative: 'deriv', integral: 'integral' };
const ui = read('js/tools-t1.js');
for (const [file, tool] of Object.entries(PAGES)) {
  const h = read('tools/' + file + '.html');
  ok(h.includes('data-tool="' + tool + '"') && h.includes('../js/mathx.js') && h.includes('../js/tools-t1.js') && h.includes('../css/tools-t1.css') && h.includes('../css/play.css') && !h.includes('js/tools.js'), 'หน้า ' + file);
  const ids = new Set((h.match(/\bid="[^"]+"/g) || []).map((s) => s.slice(4, -1)));
  for (const m of h.matchAll(/data-ex='([^']+)'/g)) {
    const ex = JSON.parse(m[1]);
    for (const [k, v] of Object.entries(ex)) {
      ok(ids.has(k), file + ' ตัวอย่างอ้างช่องที่ไม่มี ' + k);
      if (k === 'f') ok(!!M.parse(v), 'สูตรตัวอย่าง ' + v);
      else if (['a', 'b', 'a1', 'k', 'n'].includes(k)) ok(isFinite(M.constant(v)), 'ค่าตัวอย่าง ' + v);
    }
    if (tool === 'integral') ok(I(ex.f, M.constant(ex.a), M.constant(ex.b)).ok, 'ตัวอย่างปริพันธ์ต้องคำนวณได้ ' + ex.f);
    if (tool === 'deriv') ok(isFinite(M.evaluate(M.parse(ex.f), M.constant(ex.a))), 'ตัวอย่างอนุพันธ์ ' + ex.f);
  }
  ok(read('tools/index.html').includes('href="' + file + '.html"'), 'หน้ารวมเครื่องมือมีลิงก์ ' + file);
  ok(read('index.html').includes('href="tools/' + file + '.html"'), 'หน้าแรกมีลิงก์ ' + file);
  ok(read('js/drill-ui.js').includes("'" + file + "'"), 'หน้าคาบมีลิงก์ ' + file);
  ok(ui.includes(tool + ': init'), 'มีตัวเริ่มของ ' + tool);
}
const used = new Set([...ui.matchAll(/\$\('([a-z0-9-]+)'\)/g)].map((m) => m[1]));
const allIds = Object.keys(PAGES).map((f) => read('tools/' + f + '.html')).join('') + ui;
used.forEach((id) => ok(allIds.includes('id="' + id + '"'), 'ไม่มีช่อง id ' + id));
ok(!/\beval\(|new Function/.test(ui + read('js/mathx.js')), 'ห้ามใช้ eval');
for (const f of ['js/tools-t1.js', 'js/mathx.js']) {
  const single = read(f).match(/(?<!\\)(\\\\)*\\(begin|end|quad|dfrac|int|left|right|lim|limits|infty|Rightarrow|sqrt|cdot|to|text)(?![a-z])/g);
  ok(!single, f + ' มีคำสั่ง TeX ที่ใช้ \\ ตัวเดียว: ' + (single || []).join(' '));
}

/* 9) ปุ่มเครื่องมือสถิติในหน้าคาบ ภาคเรียนที่ 2 บทที่ 2 และ 3 */
const drill = read('js/drill-ui.js');
const table = (name) => new Function('return ' + new RegExp('const ' + name + ' = (\\{.*\\});').exec(drill)[1])();
const t2 = table('T2_TOOLS'), names = table('T2_NAMES'), data = JSON.parse(read('data/lessons.json'));
const ch3 = data.lessons.filter((l) => l.chapter === 3).map((l) => l.no);
ok(ch3.length === 14 && ch3.every((no) => (t2[no] || []).length), 'ทุกคาบของบท 3 ต้องมีปุ่มเครื่องมือ');
const ch2 = data.lessons.filter((l) => l.chapter === 2).map((l) => l.no);
ok(ch2.length === 4 && ch2.every((no) => String(t2[no]) === 'category'), 'ทุกคาบของบท 2 ต้องมีปุ่มเครื่องมือข้อมูลเชิงคุณภาพ');
ok(Object.keys(t2).every((no) => ch3.concat(ch2).includes(Number(no))), 'ปุ่มสถิติใช้เฉพาะคาบบท 2 และ 3');
Object.entries(t2).forEach(([no, list]) => list.forEach((t) => ok(!!names[t] && fs.existsSync(path.join(root, 'tools', t + '.html')) && new Set(list).size === list.length, 'คาบ ' + no + ' เครื่องมือ ' + t)));
ch3.concat(ch2).forEach((no) => ok(read('lessons/lesson-' + String(no).padStart(2, '0') + '.html').includes('drill-ui.js'), 'คาบ ' + no + ' ต้องโหลด drill-ui.js'));

console.log('ตรวจ ' + count + ' รายการ, ผิด ' + fail);
process.exit(fail ? 1 : 0);
