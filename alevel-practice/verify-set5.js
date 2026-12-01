// ตรวจคำตอบข้อสอบฝึกชุดที่ 5 ด้วยการคำนวณแยกจากวิธีทำ:  node alevel-practice/verify-set5.js
// ไม่ได้ตรวจข้อความอธิบายทีละขั้น ความชัดเจนของภาษา หรือระดับความยากของโจทย์
require('./data-set5.js');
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
    .replace(/(\d)\\pi/g, '$1*Math.PI')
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
const rad = d => d * Math.PI / 180, subsets = a => range(2 ** a.length).map(m => a.filter((_, i) => m >> i & 1));
const ints = f => range(2001, -1000).filter(f);

{ const A = [1, 2, 3, 4, 5, 6], B = [3, 4, 5, 6, 7, 8]; mc(1, subsets(A).filter(s => !s.every(x => B.includes(x))).length); }
mc(2, range(8).filter(m => { const p = m & 1, q = m & 2, r = m & 4; return !(p || q) || r; }).length);
mc(3, ints(x => (x + 2) * (x - 1) * (x - 4) ** 2 <= 0).length);
{ const v = range(100001, -50000).map(k => Math.sqrt(25 - (k / 10000) ** 2) + 1); let lo = Infinity, hi = -Infinity; for (const y of v) { lo = Math.min(lo, y); hi = Math.max(hi, y); } mc(4, lo + hi, 1e-4); }
{ const f = x => x ** 3 + 1, r = solve(x => f(x) - 28, -10, 10); mc(5, r[0] + f(2)); }
mc(6, ints(x => x > 1 && Math.log2(x - 1) < 3 - 1e-12).length);
{ const x = Math.log2(5); mc(7, 4 ** (x + 1)); }
{ let len = 0; const N = 100000, t = rad(150) / N; for (let i = 0; i < N; i++) len += Math.hypot(12 * (Math.cos((i + 1) * t) - Math.cos(i * t)), 12 * (Math.sin((i + 1) * t) - Math.sin(i * t))); mc(8, len, 1e-6); }
{ const th = solve(t => Math.tan(t) + 1 / Math.tan(t) - 4, 0.01, 1.56); ok(9, th.length === 2, 'มุม ' + th.length); ok(9, near(Math.sin(2 * th[0]), Math.sin(2 * th[1])), 'สองมุมให้ค่าต่างกัน'); mc(9, Math.sin(2 * th[0])); }
{ const hit = range(2001, -1000).map(k => k / 10).filter(x => near(det(mul([[2, x], [1, 3]], [[1, 2], [0, 5]])), 20)); ok(10, hit.length === 1, 'คำตอบ'); mc(10, hit[0]); }
{ const A = [[1, 2], [3, 4]], M = mul(A, A[0].map((_, j) => A.map(r => r[j]))); mc(11, M[0][0] + M[1][1]); }
{ const a = []; let prev = 0; for (let n = 1; n <= 10; n++) { const S = n * n + 3 * n; a.push(S - prev); prev = S; } ok(12, sum(a) === 130, 'ผลรวม'); mc(12, a[9]); }
{ const hit = []; for (let b = 1; b <= 26; b++) for (let a = 1; a < b; a++) for (let c = b + 1; c <= 216; c++) if (b * b === a * c && a * b * c === 216 && a + b + c === 26) hit.push(c); ok(13, hit.length === 1, 'คำตอบ ' + hit); mc(13, hit[0]); }
mc(14, sum(range(99, 1).map(k => 1 / (Math.sqrt(k) + Math.sqrt(k + 1)))));
{ let c = 50000, s = 50000; for (let y = 0; y < 2; y++) { c += c * 6 / 100; s += 50000 * 6 / 100; } mc(15, c - s); }
{ const d = [3, -2]; ok(16, dot(d, [2, 3]) === 0, 'ทิศของเส้นเดิม'); const nrm = [2, 3]; const t = -2 / nrm[0]; mc(16, -1 + t * nrm[1]); }
{ const F = [1, 2]; ok(17, [0, 1, 5, 10].every(x => { const y = 2 + Math.sqrt(8 * (x + 1)); return near(Math.hypot(x - F[0], y - F[1]), x - (-3)); }), 'นิยามพาราโบลา'); mc(17, F[0] + F[1]); }
{ // เวกเตอร์ตัวอย่างบนแกนเดียวกัน: u+v=(7,0), u-v=(3cos t, 3sin t)
  const vals = [0, 1, 2.5].map(t => { const s = [7, 0], d = [3 * Math.cos(t), 3 * Math.sin(t)], u = s.map((x, i) => (x + d[i]) / 2), v = s.map((x, i) => (x - d[i]) / 2); return dot(u, v); });
  ok(18, vals.every(x => near(x, vals[0])), 'ค่าไม่คงที่'); mc(18, vals[0]); }
mc(19, perms([1, 2, 3, 4, 5]).filter(p => Number(p.join('')) > 32000).length);
mc(20, range(36).filter(k => Math.max(k % 6, Math.floor(k / 6)) + 1 === 4).length / 36);
{ const hit = range(1001).map(k => k / 1000).filter(b => near(1 - (1 - 0.5) * (1 - b), 0.8)); ok(21, hit.length === 1, 'คำตอบ'); mc(21, hit[0]); }
{ // หา a, b ที่ทำให้ผลรวมกำลังสองของความคลาดเคลื่อนน้อยที่สุด จากสมการปกติ
  const X = [1, 2, 3, 4], Y = [3, 5, 4, 8], n = 4, M = [[n, sum(X)], [sum(X), dot(X, X)]], y = [sum(Y), dot(X, Y)], D = det(M), a = det([[y[0], M[0][1]], [y[1], M[1][1]]]) / D, b = det([[M[0][0], y[0]], [M[1][0], y[1]]]) / D;
  const sse = (a, b) => sum(X.map((x, i) => (Y[i] - a - b * x) ** 2)); ok(22, [[.01, 0], [-.01, 0], [0, .01], [0, -.01]].every(([da, db]) => sse(a + da, b + db) > sse(a, b)), 'ไม่ใช่ค่าต่ำสุด'); mc(22, a + b * 6); }
{ const phi = z => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI); mc(23, integral(phi, -1, 2), 3e-4); }
{ const f = x => (x * x + 1) / (x - 1), e = 1e-5; mc(24, (f(3 + e) - f(3 - e)) / (2 * e), 1e-6); }
{ const r = solve(a => integral(x => 2 * x + 1, 0, a, 500) - 12, 0.1, 10, 0.05); ok(25, r.length === 1, 'คำตอบ'); mc(25, r[0], 1e-6); }
{ const g = x => (x ** 3 - 8) / (x - 2); fill(26, Math.round(((g(2 - 1e-6) + g(2 + 1e-6)) / 2) * 1e4) / 1e4); }
{ let re = 0, im = 0, p = [1, 0]; for (let k = 1; k <= 2026; k++) { p = [-p[1], p[0]]; re += p[0]; im += p[1]; } fill(27, re * re + im * im); }
{ const hit = range(200, 2).filter(n => comb(range(n), 2).length === 105); ok(28, hit.length === 1, 'คำตอบ'); fill(28, hit[0]); }
{ let p = [1]; for (let i = 0; i < 7; i++) { const q = Array(p.length + 1).fill(0); p.forEach((c, k) => { q[k] += c; q[k + 1] += 2 * c; }); p = q; } fill(29, p[2]); }
{ let best = Infinity; const f = x => x ** 3 - 6 * x * x + 20 * x, e = 1e-4; for (let k = -10000; k <= 20000; k++) { const x = k / 1000; best = Math.min(best, (f(x + e) - f(x - e)) / (2 * e)); } fill(30, Math.round(best * 1e4) / 1e4); }

const pos = [1, 2, 3, 4, 5].map(k => E.filter(e => e.ans === k).length);
ok(0, E.length === 30 && E.slice(0, 25).every(e => e.choices && e.choices.length === 5) && E.slice(25).every(e => typeof e.fill === 'number'), 'โครงสร้าง 25+5');
console.log('ตำแหน่งคำตอบ 1–5:', pos.join(' '));
console.log(`ผ่าน ${pass} · ไม่ผ่าน ${fail}`);
process.exit(fail ? 1 : 0);
