// ตรวจคำตอบข้อสอบฝึกชุดที่ 1 ด้วยการคำนวณแยกจากวิธีทำ:  node alevel-practice/verify-set1.js
// ไม่ได้ตรวจข้อความอธิบายทีละขั้น ความชัดเจนของภาษา หรือระดับความยากของโจทย์
require('./data-set1.js');
const E = globalThis.EXAM;
let pass = 0, fail = 0;
const near = (a, b, t = 1e-6) => Math.abs(a - b) < t;
const range = (n, from = 0) => Array.from({ length: n }, (_, i) => i + from);
const sum = a => a.reduce((s, x) => s + x, 0);
const dot = (a, b) => sum(a.map((x, i) => x * b[i]));
function ok(n, cond, msg) { if (cond) pass++; else { fail++; console.log('FAIL ข้อ ' + n + ': ' + msg); } }
// แปลงข้อความตัวเลือกที่แสดงจริงเป็นตัวเลข (รองรับเศษส่วน ราก และ pi)
function val(s) {
  let t = s.replace(/\\\(|\\\)|,/g, '').trim();
  t = t.replace(/\\dfrac\{\\sqrt\{(\d+)\}\}\{(\d+)\}/g, 'Math.sqrt($1)/$2').replace(/\\dfrac\{(\d+)\}\{(\d+)\}/g, '($1/$2)').replace(/\\dfrac(\d)(\d)/g, '($1/$2)')
    .replace(/\\dfrac(\d)\{(\d+)\}/g, '($1/$2)').replace(/\\sqrt\{(\d+)\}/g, 'Math.sqrt($1)').replace(/\\sqrt(\d)/g, 'Math.sqrt($1)').replace(/(\d+)\\pi/g, '$1*Math.PI');
  return Function('return ' + t)();
}
// ข้อปรนัย: ตัวเลือกที่แสดงต้องมีค่าไม่ซ้ำกัน ตรงค่าที่คำนวณได้ตัวเดียว และเป็นตัวที่เฉลยระบุ
function mc(n, v, tol = 1e-6) {
  const c = E[n - 1].choices.map(val), hit = c.map((x, i) => near(x, v, tol) ? i + 1 : 0).filter(Boolean);
  ok(n, new Set(c.map(x => x.toFixed(9))).size === 5 && hit.length === 1 && hit[0] === E[n - 1].ans, `คำนวณได้ ${v} ตัวเลือก ${c} เฉลยระบุ ${E[n - 1].ans}`);
}
const only = (n, flags) => { const hit = flags.map((f, i) => f ? i + 1 : 0).filter(Boolean); ok(n, hit.length === 1 && hit[0] === E[n - 1].ans, 'ตัวเลือกที่ผ่าน ' + hit); };
const fill = (n, v) => ok(n, near(E[n - 1].fill, v), `คำนวณได้ ${v} เฉลยระบุ ${E[n - 1].fill}`);
const bisect = (g, lo, hi) => { const s = g(lo) < 0; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if ((g(m) < 0) === s) lo = m; else hi = m; } return lo; };
const integral = (g, a, b, N = 20000) => { let s = 0, h = (b - a) / N; for (let i = 0; i < N; i++) s += g(a + (i + .5) * h) * h; return s; };
const det3 = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
// ไล่ทุกฟังก์ชันจากของ k ชิ้นลง b กล่อง
const maps = (k, b) => range(b ** k).map(m => [...m.toString(b).padStart(k, '0')].map(Number));

mc(1, range(64).filter(m => [1, 3, 5].some(bit => m >> bit & 1)).length); // บิต 1,3,5 แทนเลข 2,4,6
{ const imp = (a, b) => !a || b; const f = [(p, q) => imp(p, q) === imp(q, p), (p, q) => imp(p || q, p && q), (p, q) => imp(p, q) === (!p && q), (p, q) => (p && q) || (!p && !q), (p, q) => imp(p, q) || p];
  only(2, f.map(g => range(4).every(m => g(!!(m & 2), !!(m & 1))))); }
{ const k = bisect(k => 8 + 4 * k - 10 + 6, -100, 100); mc(3, -1 + k + 5 + 6); }
{ let best = 16; for (let c = 1600; c <= 6000; c++) { const x = c / 100, g = y => (y - 16) * (200 + 10 * (40 - y)); if (g(x) > g(best)) best = x; } mc(4, best); }
{ const g = x => 4 ** x - 6 * 2 ** x + 8, roots = []; for (let i = -1000; i < 1000; i++) { const a = i / 100 + .00137, b = a + .01; if (g(a) * g(b) < 0) roots.push(bisect(g, a, b)); } ok(5, roots.length === 2, 'จำนวนราก ' + roots.length); mc(5, sum(roots)); }
{ const def = x => 9 - x * x > 0, S = [x => x < 3, x => x > 0 && x < 3, x => x > -3 && x < 3, x => x >= -3 && x <= 3, x => x > 0], pts = range(1201, -600).map(i => i / 100); only(6, S.map(s => pts.every(x => s(x) === def(x)))); }
{ const th = bisect(t => Math.sin(t) + Math.cos(t) - .5, Math.PI / 2, Math.PI); mc(7, Math.sin(2 * th)); }
{ const M = [[1, 1, 1], [2, -1, 1], [1, 2, -1]], k = [6, 3, 2]; const x = range(3).map(j => det3(M.map((r, i) => r.map((v, c) => c === j ? k[i] : v))) / det3(M)); mc(8, x[0] * x[1] * x[2]); }
{ const A = [[4, 1, 2], [0, 1, 5], [0, 0, 1]]; const inv = [0, 1, 2].map(i => [0, 1, 2].map(j => { const m = A.filter((_, r) => r !== j).map(r => r.filter((_, c) => c !== i)); return (-1) ** (i + j) * (m[0][0] * m[1][1] - m[0][1] * m[1][0]) / det3(A); }));
  ok(9, det3(A) === 4, 'เมทริกซ์ตัวอย่าง'); mc(9, det3(inv.map(r => r.map(v => 2 * v)))); }
{ let a = 5; for (let n = 1; n < 20; n++) a += 2 * n + 1; mc(10, a); }
mc(11, range(201, -100).filter(x => Math.abs(2 * x - 3) < 9).length);
{ let m = 20000, n = 0; while (m <= 40000) { m *= 1.04; n++; } mc(12, Math.ceil(n / 2)); }
{ const d = t => { const x = t, y = (6 - 3 * t) / 4; return Math.hypot(x - 5, y - 4); }; let lo = -50, hi = 50; for (let i = 0; i < 300; i++) { const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3; if (d(a) < d(b)) hi = b; else lo = a; } mc(13, Math.PI * d(lo) ** 2, 1e-5); }
{ const P = [5 * Math.cos(1.1), 3 * Math.sin(1.1)], F = [[-4, 0], [4, 0]]; mc(14, sum(F.map(f => Math.hypot(P[0] - f[0], P[1] - f[1]))) + 8); }
{ const u = [3, 0], v = [2 * Math.cos(Math.PI / 3), 2 * Math.sin(Math.PI / 3)]; mc(15, Math.hypot(u[0] - 2 * v[0], u[1] - 2 * v[1])); }
{ const P = [[1, 0, 2], [3, 1, 2], [1, 2, 3]], d = (a, b) => Math.hypot(...a.map((x, i) => x - b[i])), [a, b, c] = [d(P[0], P[1]), d(P[1], P[2]), d(P[2], P[0])], s = (a + b + c) / 2; mc(16, Math.sqrt(s * (s - a) * (s - b) * (s - c))); }
{ const perms = a => a.length ? a.flatMap((x, i) => perms(a.filter((_, j) => j !== i)).map(p => [x, ...p])) : [[]]; mc(17, perms(range(7)).filter(p => Math.abs(p.indexOf(0) - p.indexOf(1)) !== 1).length); }
mc(18, maps(4, 4).filter(a => a.filter(x => x === 0).length >= 3).length / 256);
{ const b = bisect(m => (30 * 64 + 20 * m) / 50 - 68, 0, 100); mc(19, b); }
{ let c = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b > 7 && (a * b) % 2 === 0) c++; mc(20, c / 36); }
mc(21, maps(3, 10).filter(a => a.some(x => x === 0)).length / 1000);
{ const phi = z => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI); mc(22, Math.round(integral(phi, (55 - 60) / 4, (66 - 60) / 4) * 1e4) / 1e4, 1.5e-4); }
{ // ลองฟังก์ชันหลายรูปที่ปริพันธ์บน [0,6] เท่ากับ 12
  const fs = [x => 2, x => 2 * x / 3, x => x * x / 6]; const v = fs.map(f => { ok(23, near(integral(f, 0, 6), 12), 'ฟังก์ชันตัวอย่าง'); return integral(x => f(3 * x) + x, 0, 2); });
  ok(23, v.every(x => near(x, v[0])), 'ค่าขึ้นกับฟังก์ชัน'); mc(23, v[0]); }
{ const a = bisect(a => (4 + a) - 7, -100, 100), f = x => x < 2 ? x * x + a : 3 * x + 1; ok(24, near(f(2 - 1e-9), f(2)), 'ไม่ต่อเนื่อง'); mc(24, f(-1) + f(4)); }
{ const fs = [x => 3 * x - 1, x => 3 * x - 1 + 7 * (x - 2) ** 2]; fs.forEach(f => mc(25, ((2 + 1e-5) ** 2 * f(2 + 1e-5) - (2 - 1e-5) ** 2 * f(2 - 1e-5)) / 2e-5, 1e-3)); }
{ const x = (25 + 64 - 49) / 10, y = Math.sqrt(64 - x * x) ; // จุด (0,0), (5,0), (x,y) โดยด้านจากจุดกำเนิดยาว 8
  ok(26, near(Math.hypot(x - 5, y), 7), 'ด้านที่สามไม่ยาว 7'); fill(26, Math.atan2(y, x) * 180 / Math.PI); }
{ const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]; let z = [3, 4]; for (let i = 0; i < 4; i++) z = mul(z, [1, -1]); fill(27, Math.hypot(...z)); }
{ const r = bisect(r => 8 / (1 - r) - 12, -.99, .99); fill(28, sum(range(100).map(n => (8 * r ** n) ** 2))); }
{ const st = [...Array(21).fill([1, 1]), ...Array(34).fill([1, 0]), ...Array(27).fill([0, 1])]; while (st.length < 100) st.push([0, 0]);
  ok(29, st.length === 100 && st.filter(s => s[0]).length === 55 && st.filter(s => s[1]).length === 48, 'เซตตัวอย่าง'); fill(29, st.filter(s => s[0] + s[1] === 1).length); }
fill(30, maps(5, 3).filter(a => new Set(a).size === 3 && a[0] === a[1]).length);

const pos = [1, 2, 3, 4, 5].map(k => E.filter(e => e.ans === k).length);
ok(0, E.length === 30 && E.slice(0, 25).every(e => e.choices && e.choices.length === 5) && E.slice(25).every(e => typeof e.fill === 'number'), 'โครงสร้าง 25+5');
console.log('ตำแหน่งคำตอบ 1–5:', pos.join(' '));
console.log(`ผ่าน ${pass} · ไม่ผ่าน ${fail}`);
process.exit(fail ? 1 : 0);
