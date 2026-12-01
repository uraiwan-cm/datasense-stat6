// ตรวจคำตอบข้อสอบฝึกชุดที่ 2 ด้วยการคำนวณแยกจากวิธีทำ:  node alevel-practice/verify-set2.js
// ไม่ได้ตรวจข้อความอธิบายทีละขั้น ความชัดเจนของภาษา หรือระดับความยากของโจทย์
require('./data-set2.js');
const E = globalThis.EXAM;
let pass = 0, fail = 0;
const near = (a, b, t = 1e-6) => Math.abs(a - b) < t;
const range = (n, from = 0) => Array.from({ length: n }, (_, i) => i + from);
const sum = a => a.reduce((s, x) => s + x, 0);
const dot = (a, b) => sum(a.map((x, i) => x * b[i]));
function ok(n, cond, msg) { if (cond) pass++; else { fail++; console.log('FAIL ข้อ ' + n + ': ' + msg); } }
// แปลงข้อความตัวเลือกที่แสดงจริงเป็นตัวเลข (เศษส่วนและ pi)
function val(s) {
  const t = s.replace(/\\\(|\\\)|,/g, '')
    .replace(/\\dfrac\{([^{}]+)\}\{([^{}]+)\}/g, '(($1)/($2))').replace(/\\dfrac(\d)(\d)/g, '($1/$2)')
    .replace(/\\dfrac(\d)\{(\d+)\}/g, '($1/$2)').replace(/\\dfrac\\pi(\d)/g, '(Math.PI/$1)')
    .replace(/(\d)\\pi/g, '$1*Math.PI').replace(/\\pi/g, 'Math.PI');
  return Function('return ' + t)();
}
// ข้อปรนัย: ตัวเลือกที่แสดงต้องมีค่าไม่ซ้ำกัน ตรงค่าที่คำนวณได้ตัวเดียว และเป็นตัวที่เฉลยระบุ
function mc(n, v, tol = 1e-6) {
  const c = E[n - 1].choices.map(val), hit = c.map((x, i) => near(x, v, tol) ? i + 1 : 0).filter(Boolean);
  ok(n, new Set(c.map(x => x.toFixed(9))).size === 5 && hit.length === 1 && hit[0] === E[n - 1].ans, `คำนวณได้ ${v} ตัวเลือก ${c} เฉลยระบุ ${E[n - 1].ans}`);
}
const only = (n, flags) => { const hit = flags.map((f, i) => f ? i + 1 : 0).filter(Boolean); ok(n, hit.length === 1 && hit[0] === E[n - 1].ans, 'ตัวเลือกที่ผ่าน ' + hit); };
const fill = (n, v) => ok(n, near(E[n - 1].fill, v), `คำนวณได้ ${v} เฉลยระบุ ${E[n - 1].fill}`);
const integral = (g, a, b, N = 20000) => { let s = 0, h = (b - a) / N; for (let i = 0; i < N; i++) s += g(a + (i + .5) * h) * h; return s; };
const det = m => m.length === 1 ? m[0][0] : sum(m[0].map((v, j) => (-1) ** j * v * det(m.slice(1).map(r => r.filter((_, c) => c !== j)))));
const maps = (k, b) => range(b ** k).map(m => [...m.toString(b).padStart(k, '0')].map(Number));
// หารากจริงในช่วง โดยกวาดหาจุดเปลี่ยนเครื่องหมาย (ใช้กับรากที่ไม่ซ้ำ)
function roots(g, a, b, step = 0.001) { const out = []; for (let x = a + 0.0001234; x < b; x += step) { let lo = x, hi = x + step; if (g(lo) * g(hi) < 0) { for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (g(lo) * g(m) <= 0) hi = m; else lo = m; } out.push(lo); } } return out; }
const comb = (a, k) => k === 0 ? [[]] : a.flatMap((x, i) => comb(a.slice(i + 1), k - 1).map(c => [x, ...c]));

{ // 1: A = บิต 0-4, B = บิต 3-6
  mc(1, range(128).filter(m => (m & ~0b0011111) !== 0 && (m & ~0b1111000) !== 0).length); }
{ const cases = maps(4, 2).map(v => v.map(Boolean)).filter(([p, q, r, s]) => !(!(p && !q) || r) && s === p);
  const f = [(p, q) => !p || q, (p, q, r) => q || r, (p, q, r, s) => !s || r, (p, q, r, s) => !q && s, (p, q, r) => r === p];
  ok(2, cases.length === 1, 'กรณีที่ตรงเงื่อนไข ' + cases.length); only(2, f.map(g => cases.every(c => g(...c)))); }
{ const R = roots(x => x ** 3 - 4 * x * x + x + 6, -10, 10); ok(3, R.length === 3, 'จำนวนราก'); mc(3, sum(R.map(x => x * x))); }
{ const R = roots(x => (2 * x + 1) / (x - 3) - 5, 3.01, 50); ok(4, R.length === 1, 'จำนวนราก'); mc(4, R[0]); }
mc(5, range(201, -100).filter(x => 0.5 ** (x * x - 3 * x) > 1 / 16).length);
{ const a = Math.log(2) / Math.log(3), b = Math.log(5) / Math.log(3), t = Math.log(60) / Math.log(3);
  only(6, [a + b + 1, 2 * a + b, a * a + b + 1, 2 * a * b + 1, 2 * a + b + 1].map(v => near(v, t))); }
{ // ตรวจทีละจุดบนตาราง pi/6000 ซึ่งครอบคลุมมุมพิเศษทุกมุม
  const g = x => 2 * Math.sin(x) ** 2 - Math.sin(x) - 1; const found = [];
  for (let k = 0; k <= 12000; k++) { const x = k * Math.PI / 6000; if (Math.abs(g(x)) < 1e-9) found.push(x); }
  ok(7, found.length === 3, 'จำนวนคำตอบ ' + found.length); mc(7, sum(found)); }
{ const A = [[2, 1], [5, 3]], B = [[1, 0], [2, 4]]; let hit = [];
  const R = range(21, -10);
  for (const x of R) for (const y of R) for (const z of R) for (const w of R) if (A[0][0] * x + A[0][1] * z === B[0][0] && A[0][0] * y + A[0][1] * w === B[0][1] && A[1][0] * x + A[1][1] * z === B[1][0] && A[1][0] * y + A[1][1] * w === B[1][1]) hit.push(x + y + z + w);
  ok(8, hit.length === 1, 'คำตอบ ' + hit.length); mc(8, hit[0]); }
{ const R = roots(x => det([[x, 1, 0], [2, x, 1], [0, 2, x]]), -10, 10); ok(9, R.length === 3, 'จำนวนราก ' + R.length); mc(9, sum(R.map(x => x * x))); }
{ const r = Math.sqrt(48 / 12), a1 = 12 / r ** 2; mc(10, sum(range(6).map(i => a1 * r ** i))); }
mc(11, sum(range(20, 1).map(k => 1 / (k * (k + 1)))));
{ let m = 0; for (let y = 0; y < 3; y++) m = (m + 5000) * 1.1; mc(12, Math.round(m * 100) / 100); }
{ // จุดบนวงกลมที่ PT ตั้งฉากกับรัศมี
  const T = roots(t => { const x = 3 + 5 * Math.cos(t), y = -2 + 5 * Math.sin(t); return (x - 3) * (15 - x) + (y + 2) * (3 - y); }, 0, 2 * Math.PI);
  ok(13, T.length === 2, 'จุดสัมผัส ' + T.length); mc(13, Math.hypot(15 - 3 - 5 * Math.cos(T[0]), 3 + 2 - 5 * Math.sin(T[0]))); }
{ // โฟกัส (0,p): ระยะถึงจุด (6,3) เท่ากับระยะถึงเส้นบังคับ y=-p
  const R = roots(p => Math.hypot(6, 3 - p) - (3 + p), 0.1, 20); mc(14, R[0]); }
{ const R = roots(t => dot([1 + 3 * t, 2 - t], [1, 2]), -20, 20); mc(15, R[0]); }
mc(16, Math.abs(det([[1, 1, 0], [0, 2, 1], [1, 0, 3]])));
mc(17, comb(range(7), 4).filter(c => c.filter(i => i >= 4).length >= 2).length);
{ const perms = s => s.length ? [...s].flatMap((ch, i) => perms(s.slice(0, i) + s.slice(i + 1)).map(p => ch + p)) : [''];
  mc(18, new Set(perms('BANANA').filter(w => !w.includes('NN'))).size); }
{ const base = [42, 58, 42, 58], m = a => sum(a) / a.length, sd = a => Math.sqrt(sum(a.map(x => (x - m(a)) ** 2)) / a.length), y = base.map(x => 2 * x - 10);
  ok(19, m(base) === 50 && sd(base) === 8, 'ข้อมูลตัวอย่าง'); mc(19, sd(y) / m(y)); }
{ const k = 10 * 5 - (4 + 7 + 9 + 15), d = [4, 7, 9, 15, k]; mc(20, sum(d.map(x => (x - 10) ** 2)) / 5); }
{ const pairs = comb(range(8), 2), red = i => i < 5, one = pairs.filter(p => p.some(red)); mc(21, one.filter(p => p.every(red)).length / one.length); }
{ const phi = z => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI); const z = roots(z => (0.5 - integral(phi, 0, z, 2000)) - 0.0668, 0.5, 3, 0.05)[0]; mc(22, Math.round((60 + 10 * z) * 100) / 100, 0.01); }
mc(23, integral(x => Math.abs(2 * x - x * x), 0, 2));
{ const g = x => (Math.sqrt(x) - 2) / (x - 4); const L = g(4 - 1e-6), R = g(4 + 1e-6); ok(24, near(L, R, 1e-5), 'ซ้ายขวาไม่เท่า'); mc(24, (L + R) / 2); }
{ let best = 0; for (let i = 1; i < 60000; i++) { const x = i / 10000; best = Math.max(best, x * (12 - 2 * x) ** 2); } mc(25, best, 1e-4); }
{ const P = [10 * Math.cos(2 * Math.PI / 3), 10 * Math.sin(2 * Math.PI / 3)]; fill(26, Math.hypot(P[0] - 6, P[1])); }
{ const hit = []; for (let a = -50; a <= 50; a++) for (let b = -50; b <= 50; b++) if (a + 2 * a === 9 && b - 2 * b === 4) hit.push(Math.hypot(a, b)); ok(27, hit.length === 1, 'คำตอบ'); fill(27, hit[0]); }
fill(28, sum(range(200, 1).filter(n => n % 3 === 0 && n % 5 !== 0)));
{ // หาค่า t ที่ทำให้ทุกส่วนของแผนภาพไม่ติดลบและรวมครบ 60 คน
  const hit = range(61).filter(t => { const ab = 10 - t, bc = 8 - t, ac = 7 - t, a = 30 - ab - ac - t, b = 25 - ab - bc - t, c = 20 - ac - bc - t, all = [t, ab, bc, ac, a, b, c]; return all.every(v => v >= 0) && sum(all) + 6 === 60; });
  ok(29, hit.length === 1, 'คำตอบ ' + hit); fill(29, hit[0]); }
fill(30, range(9000, 1000).filter(n => { const d = [...String(n)]; return new Set(d).size === 4 && d.every(c => c <= '5') && n % 5 === 0; }).length);

const pos = [1, 2, 3, 4, 5].map(k => E.filter(e => e.ans === k).length);
ok(0, E.length === 30 && E.slice(0, 25).every(e => e.choices && e.choices.length === 5) && E.slice(25).every(e => typeof e.fill === 'number'), 'โครงสร้าง 25+5');
console.log('ตำแหน่งคำตอบ 1–5:', pos.join(' '));
console.log(`ผ่าน ${pass} · ไม่ผ่าน ${fail}`);
process.exit(fail ? 1 : 0);
