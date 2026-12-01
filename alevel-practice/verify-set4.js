// ตรวจคำตอบข้อสอบฝึกชุดที่ 4 ด้วยการคำนวณแยกจากวิธีทำ:  node alevel-practice/verify-set4.js
// ไม่ได้ตรวจข้อความอธิบายทีละขั้น ความชัดเจนของภาษา หรือระดับความยากของโจทย์
require('./data-set4.js');
const E = globalThis.EXAM;
let pass = 0, fail = 0;
const near = (a, b, t = 1e-6) => Math.abs(a - b) < t;
const range = (n, from = 0) => Array.from({ length: n }, (_, i) => i + from);
const sum = a => a.reduce((s, x) => s + x, 0);
const dot = (a, b) => sum(a.map((x, i) => x * b[i]));
function ok(n, cond, msg) { if (cond) pass++; else { fail++; console.log('FAIL ข้อ ' + n + ': ' + msg); } }
// แปลงข้อความตัวเลือกที่แสดงจริงเป็นตัวเลข (เศษส่วนและรากที่สอง)
function val(s) {
  const t = s.replace(/\\\(|\\\)|,/g, '')
    .replace(/\\sqrt\{(\d+)\}/g, '*Math.sqrt($1)').replace(/\\sqrt(\d)/g, '*Math.sqrt($1)')
    .replace(/\\dfrac\{(\d+)\}\{(\d+)\}/g, '($1/$2)').replace(/\\dfrac(\d)\{(\d+)\}/g, '($1/$2)').replace(/\\dfrac(\d)(\d)/g, '($1/$2)')
    .replace(/^\*/, '');
  return Function('return ' + t)();
}
// ข้อปรนัย: ตัวเลือกที่แสดงต้องมีค่าไม่ซ้ำกัน ตรงค่าที่คำนวณได้ตัวเดียว และเป็นตัวที่เฉลยระบุ
function mc(n, v, tol = 1e-6) {
  const c = E[n - 1].choices.map(val), hit = c.map((x, i) => near(x, v, tol) ? i + 1 : 0).filter(Boolean);
  ok(n, new Set(c.map(x => x.toFixed(9))).size === 5 && hit.length === 1 && hit[0] === E[n - 1].ans, `คำนวณได้ ${v} ตัวเลือก ${c} เฉลยระบุ ${E[n - 1].ans}`);
}
const only = (n, flags) => { const hit = flags.map((f, i) => f ? i + 1 : 0).filter(Boolean); ok(n, hit.length === 1 && hit[0] === E[n - 1].ans, 'ตัวเลือกที่ผ่าน ' + hit); };
const fill = (n, v) => ok(n, near(E[n - 1].fill, v), `คำนวณได้ ${v} เฉลยระบุ ${E[n - 1].fill}`);
const integral = (g, a, b, N = 30000) => { let s = 0, h = (b - a) / N; for (let i = 0; i < N; i++) s += g(a + (i + .5) * h) * h; return s; };
const det = m => m.length === 1 ? m[0][0] : sum(m[0].map((v, j) => (-1) ** j * v * det(m.slice(1).map(r => r.filter((_, c) => c !== j)))));
const mul = (A, B) => A.map(r => B[0].map((_, j) => dot(r, B.map(x => x[j]))));
const comb = (a, k) => k === 0 ? [[]] : a.flatMap((x, i) => comb(a.slice(i + 1), k - 1).map(c => [x, ...c]));
const perms = a => a.length ? a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])) : [[]];
const isPrime = n => n > 1 && range(n - 2, 2).every(d => n % d);

const solve = (g, a, b, step = 0.001) => { const out = []; for (let x = a + 0.0001234; x < b; x += step) { let lo = x, hi = x + step; if (g(lo) * g(hi) < 0) { for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (g(lo) * g(m) <= 0) hi = m; else lo = m; } out.push(lo); } } return out; };
const rad = d => d * Math.PI / 180;

{ // 1: หาจำนวนสมาชิกของสี่ส่วนในแผนภาพโดยลองทุกค่า
  const hit = []; for (let x = 0; x <= 80; x++) { const a = 80 - 45 - x, b = 80 - 50 - x; if (a >= 0 && b >= 0 && 80 - a - b - x === 25) hit.push(x); } ok(1, hit.length === 1, 'คำตอบ'); mc(1, hit[0]); }
{ // 2: ตรวจกับภาคแสดง P, Q ทุกแบบบนโดเมน 3 ตัว (P แทน x>0, Q แทน x^2>x)
  const models = range(64).map(m => range(3).map(i => [!!(m >> (2 * i) & 1), !!(m >> (2 * i + 1) & 1)])), im = (a, b) => !a || b;
  const target = M => !M.every(([p, q]) => im(p, q));
  const f = [M => M.every(([p, q]) => p && !q), M => M.some(([p, q]) => im(!p, !q)), M => M.some(([p, q]) => im(p, !q)), M => M.every(([p, q]) => im(!p, !q)), M => M.some(([p, q]) => p && !q)];
  only(2, f.map(g => models.every(M => g(M) === target(M)))); }
{ const hit = range(4001, -2000).map(k => k / 100).filter(x => near(Math.abs(x - 1) + Math.abs(x + 2), 7)); ok(3, hit.length === 2, 'คำตอบ ' + hit); mc(3, sum(hit)); }
{ const hit = range(10001, -100).map(k => k / 100).filter(x => 5 * x + 6 >= 0 && near(Math.sqrt(5 * x + 6), x, 1e-9)); ok(4, hit.length === 1, 'คำตอบ ' + hit); mc(4, sum(hit)); }
mc(5, range(201, -100).filter(k => range(40001, -20000).every(i => { const x = i / 1000; return x * x + k * x + 9 > 1e-9; })).length);
{ const g = u => { const x = (u + 2) / 3; return 9 * x * x - 6 * x + 1; }; mc(6, g(4)); }
{ const hit = solve(x => 3 ** (x + 1) + 3 ** x - 108, -10, 10); ok(7, hit.length === 1, 'คำตอบ'); mc(7, hit[0]); }
mc(8, Math.log2(3) * (Math.log(5) / Math.log(3)) * (Math.log(16) / Math.log(5)));
{ // 9: หาความสูง h ที่ทำให้ระยะทางสองจุดต่างกัน 40
  const hit = solve(h => h / Math.tan(rad(30)) - h / Math.tan(rad(60)) - 40, 1, 200, 0.5); mc(9, hit[0]); }
{ let best = -Infinity; for (let k = 0; k < 2000000; k++) { const x = k * Math.PI / 1000000; best = Math.max(best, 3 * Math.sin(x) + 4 * Math.cos(x) + 2); } mc(10, best, 1e-6); }
{ const hit = solve(a => det([[a, 2], [3, 4]]), -20, 20); mc(11, hit[0]); }
{ const hit = []; for (let a = 0; a <= 200; a++) for (let c = 0; a + c <= 200; c++) { const s = 200 - a - c; if (100 * a + 50 * c + 70 * s === 14800 && a === 2 * s) hit.push(c); } ok(12, hit.length === 1, 'คำตอบ'); mc(12, hit[0]); }
{ const seq = range(7).map(i => 4 + i * (40 - 4) / 6); mc(13, sum(seq.slice(1, 6))); }
{ const hit = []; for (let b = 1; b <= 1000 && !hit.length; b++) for (let a = 1; a < b; a++) if (near(a / b, sum(range(12, 1).map(k => 27 / 100 ** k)), 1e-12)) { hit.push(a + b); break; } mc(14, hit[0]); }
{ const g = n => (3 * n * n + 2 * n) / Math.sqrt(4 * n ** 4 + 1); mc(15, g(1e7), 1e-5); }
{ // 16: ระยะจากจุดบนเส้นแรกไปยังจุดที่ใกล้ที่สุดบนเส้นที่สอง
  const P = [1, 2]; let best = Infinity; for (let k = -1000000; k <= 1000000; k++) { const x = k / 100000, y = (6 * x - 15) / 8; best = Math.min(best, Math.hypot(x - P[0], y - P[1])); } ok(16, 3 * P[0] - 4 * P[1] + 5 === 0, 'จุดบนเส้น'); mc(16, best, 1e-4); }
{ // 17: จุดปลายแกนโท (0,b) ต้องมีผลรวมระยะถึงโฟกัสเท่ากับ 10
  const hit = solve(b => 2 * Math.hypot(4, b) - 10, 0.1, 20); mc(17, 2 * hit[0]); }
{ const hit = range(181).filter(d => near(Math.hypot(2 + 5 * Math.cos(rad(d)), 5 * Math.sin(rad(d))), Math.sqrt(39), 1e-9)); ok(18, hit.length === 1, 'มุม ' + hit);
  only(18, E[17].choices.map(s => Number(s.match(/\d+/)[0]) === hit[0])); }
{ const A = [1, 2, 3], B = [7, -4, 6], P = A.map((a, i) => (a + 2 * B[i]) / 3), d = (u, v) => Math.hypot(...u.map((x, i) => x - v[i])); ok(19, near(d(A, P), 2 * d(P, B)), 'อัตราส่วน'); mc(19, sum(P)); }
mc(20, perms(range(7)).filter(p => p.every((x, i) => i === 0 || (x < 4) !== (p[i - 1] < 4))).length);
{ const pairs = comb(range(10, 1), 2); mc(21, pairs.filter(([a, b]) => (a * b) % 2 === 0).length / pairs.length); }
{ const list = [[3, 4], [2, 3], [1, 2], [2, 2.5]].flatMap(([c, g]) => Array(c).fill(g)); mc(22, sum(list) / list.length); }
{ let best = 0, count = 0; for (const d of (function* () { for (let a = 1; a <= 36; a++) for (let b = a; b <= 36; b++) for (let c = b; c <= 36; c++) for (let e = c; e <= 36; e++) { const f = 40 - a - b - c - e; if (f >= e) yield [a, b, c, e, f]; } })()) {
    const freq = {}; d.forEach(x => freq[x] = (freq[x] || 0) + 1); const top = Math.max(...Object.values(freq)), modes = Object.keys(freq).filter(k => freq[k] === top);
    if (d[2] === 9 && top > 1 && modes.length === 1 && modes[0] === '10') { count++; best = Math.max(best, d[4] - d[0]); } }
  ok(23, count > 0, 'ไม่มีชุดข้อมูล'); mc(23, best); }
{ // 24: ใช้ f ตัวอย่างที่ f'(5)=3
  const f = u => 3 * u + (u - 5) ** 2, h = x => f(x * x + 1), e = 1e-5; mc(24, (h(2 + e) - h(2 - e)) / (2 * e), 1e-4); }
{ const f1 = x => 4 + integral(t => 6 * t - 2, 1, x, 400); mc(25, 5 + integral(f1, 0, 2, 400), 1e-3); }
{ // 26: ราก 2±3i ตรวจโดยแทนค่าในสมการ
  const hit = []; for (let a = -20; a <= 20; a++) for (let b = -20; b <= 20; b++) if (a * a - b * b - 4 * a + 13 === 0 && 2 * a * b - 4 * b === 0) hit.push(a * a + b * b); ok(26, hit.length === 2, 'จำนวนราก ' + hit.length); fill(26, sum(hit)); }
{ const A = [0, 0], B = [11, 0], C = [8 * Math.cos(rad(30)), 8 * Math.sin(rad(30))]; fill(27, Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])) / 2); }
{ let n = 50; for (let t = 20; t <= 180; t += 20) n *= 2; fill(28, n); }
fill(29, comb(range(12), 2).filter(([a, b]) => b - a !== 1 && b - a !== 11).length);
{ let best = 0; for (let k = 0; k <= 30000; k++) { const x = k / 1000; best = Math.max(best, x * (60 - 2 * x)); } fill(30, best); }

const pos = [1, 2, 3, 4, 5].map(k => E.filter(e => e.ans === k).length);
ok(0, E.length === 30 && E.slice(0, 25).every(e => e.choices && e.choices.length === 5) && E.slice(25).every(e => typeof e.fill === 'number'), 'โครงสร้าง 25+5');
console.log('ตำแหน่งคำตอบ 1–5:', pos.join(' '));
console.log(`ผ่าน ${pass} · ไม่ผ่าน ${fail}`);
process.exit(fail ? 1 : 0);
