// ตรวจคำตอบข้อสอบฝึกชุดที่ 3 ด้วยการคำนวณแยกจากวิธีทำ:  node alevel-practice/verify-set3.js
// ไม่ได้ตรวจข้อความอธิบายทีละขั้น ความชัดเจนของภาษา หรือระดับความยากของโจทย์
require('./data-set3.js');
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

mc(1, comb(range(8, 1), 4).filter(c => c.filter(isPrime).length >= 2).length);
{ const T = [0, 1].flatMap(p => [0, 1].flatMap(q => [0, 1].map(r => [!!p, !!q, !!r]))), im = (a, b) => !a || b;
  const target = ([p, q, r]) => im(p, r) && im(q, r);
  const f = [(p, q, r) => im(p || q, r), (p, q, r) => im(p && q, r), (p, q, r) => im(p, q && r), (p, q, r) => im(r, p || q), (p, q, r) => im(!r, p || q)];
  only(2, f.map(g => T.every(v => g(...v) === target(v)))); }
{ // อ่านพหุนามจากข้อความตัวเลือก แล้วตรวจค่าที่ x = 1 และ x = -2
  only(3, E[2].choices.map(s => { const t = s.replace(/\\\(|\\\)/g, '').replace(/(\d)x/g, '$1*x'); const g = Function('x', 'return ' + t); return g(1) === 3 && g(-2) === -3; })); }
mc(4, sum(range(2001, -1000).filter(x => x !== 2 && (x + 3) / (x - 2) <= 0)));
{ const hit = range(100000, 1).map(k => k / 100).filter(x => x > 6 && near(Math.log2(x) + Math.log2(x - 6), 4, 1e-9)); ok(5, hit.length === 1, 'คำตอบ ' + hit); mc(5, hit[0]); }
{ // หา f(x)=ax^2+bx+c จากเงื่อนไข 3 จุด
  const pts = [0, 1, 2].map(x => [2 * x - 1, 4 * x * x - 2 * x + 3]), M = pts.map(([u]) => [u * u, u, 1]), y = pts.map(p => p[1]);
  const [a, b, c] = [0, 1, 2].map(j => det(M.map((r, i) => r.map((v, k) => k === j ? y[i] : v))) / det(M));
  ok(6, near(a * 81 + b * 9 + c, 4 * 25 - 10 + 3), 'ตรวจจุดเพิ่ม'); mc(6, a * 9 + b * 3 + c); }
{ const A = Math.PI - Math.asin(3 / 5); mc(7, Math.tan(2 * A)); }
{ let P = [[1, 0], [0, 1]]; for (let i = 0; i < 10; i++) P = mul(P, [[1, 2], [0, 1]]); mc(8, sum(P.flat())); }
{ // ตัวอย่างเมทริกซ์ที่ det A = 2, det B = -3
  const A = [[2, 1, 0], [0, 1, 4], [0, 0, 1]], B = [[1, 0, 0], [5, 3, 0], [2, 7, -1]], inv = m => { const d = det(m); return m.map((_, i) => m.map((__, j) => (-1) ** (i + j) * det(m.filter((_, r) => r !== j).map(r => r.filter((_, c) => c !== i))) / d)); };
  ok(9, det(A) === 2 && det(B) === -3, 'ตัวอย่าง'); const AT = A[0].map((_, j) => A.map(r => r[j])); mc(9, det(mul(AT, inv(B)).map(r => r.map(v => 2 * v)))); }
{ const hit = []; for (let a = -100; a <= 100; a++) for (let d = -50; d <= 50; d++) if (a + 4 * d === 17 && a + 11 * d === 45) hit.push(sum(range(20).map(i => a + i * d))); ok(10, hit.length === 1, 'คำตอบ'); mc(10, hit[0]); }
{ const g = n => Math.sqrt(n * n + 6 * n) - n; mc(11, g(1e7), 1e-4); }
{ let v = 800000; for (let y = 0; y < 3; y++) v -= v / 10; mc(12, v); }
{ const cx = 2, cy = 6, P = [-1, 2], Q = [5, 10];
  ok(13, (P[0] + Q[0]) / 2 === cx && (P[1] + Q[1]) / 2 === cy, 'จุดกึ่งกลาง');
  const onC = y => (0 - cx) ** 2 + (y - cy) ** 2 - (Math.hypot(Q[0] - P[0], Q[1] - P[1]) / 2) ** 2; const ys = [];
  for (let y = -20; y < 30; y += 0.01) if (onC(y) * onC(y + 0.01) < 0) { let lo = y, hi = y + 0.01; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; onC(lo) * onC(m) <= 0 ? hi = m : lo = m; } ys.push(lo); }
  ok(13, ys.length === 2, 'จุดตัด ' + ys.length); mc(13, ys[1] - ys[0]); }
{ // ตรวจนิยาม: ผลต่างระยะจากจุดบนกราฟถึงโฟกัส (±c,0) ต้องคงที่เท่ากับ 2a = 6
  const c = range(2000, 1).map(k => k / 100).filter(c => c > 3 && [4, 7].every(x => { const y = 4 * Math.sqrt(x * x / 9 - 1); return near(Math.hypot(x + c, y) - Math.hypot(x - c, y), 6, 1e-9); }));
  ok(14, c.length === 1, 'โฟกัส ' + c); mc(14, 2 * c[0]); }
{ const hit = range(20001, -10000).map(k => k / 100).filter(k => k > 0 && near(2 * 6 - k * (k - 1), 0, 1e-9)); ok(15, hit.length === 1, 'คำตอบ'); mc(15, hit[0]); }
{ const u = [2, -1, 2], v = [1, 2, 2], t = dot(u, v) / dot(v, v), p = v.map(x => t * x); ok(16, near(dot(u.map((x, i) => x - p[i]), v), 0), 'ตั้งฉาก'); mc(16, Math.hypot(...p)); }
{ // คู่ที่ i คือคน 2i และ 2i+1 · ตรึงคน 0 ไว้ที่ที่นั่ง 0 เพื่อตัดการหมุน
  mc(17, perms(range(5, 1)).map(p => [0, ...p]).filter(s => [0, 1, 2].every(i => { const a = s.indexOf(2 * i), b = s.indexOf(2 * i + 1), d = Math.abs(a - b); return d === 1 || d === 5; })).length); }
{ // กระจายทีละตัวประกอบ เก็บสัมประสิทธิ์ตามเลขชี้กำลังของ x
  let p = { 0: 1 }; for (let i = 0; i < 6; i++) { const q = {}; for (const [e, c] of Object.entries(p)) for (const [de, dc] of [[2, 1], [-1, 2]]) q[+e + de] = (q[+e + de] || 0) + c * dc; p = q; } mc(18, p[0]); }
{ const d = [3, 7, 8, 10, 12, 13, 15, 18, 20, 21, 25], at = pos => d[pos - 1]; mc(19, at(3 * (d.length + 1) / 4) - at((d.length + 1) / 4)); }
{ const pay = h => h === 2 ? 20 : h === 1 ? 5 : -18; mc(20, sum([0, 1].flatMap(a => [0, 1].map(b => pay(a + b)))) / 4); }
{ const out = [[1, 1, 1, 0, 0], [1, 0, 0, 0, 0]].flatMap((box, k) => box.map(red => ({ k, red }))), reds = out.filter(o => o.red); mc(21, reds.filter(o => o.k === 0).length / reds.length); }
{ const z = (65 - 56) / 5; const hit = range(1001).map(k => k / 10).filter(x => near((x - 60) / 8, z, 1e-9)); ok(22, hit.length === 1, 'คำตอบ'); mc(22, hit[0]); }
{ const f = x => x ** 3 - 3 * x * x - 9 * x + 5; const mx = [], mn = []; for (let k = -10000; k <= 10000; k++) { const x = k / 1000, h = 0.001; if (f(x) > f(x - h) && f(x) > f(x + h)) mx.push(f(x)); if (f(x) < f(x - h) && f(x) < f(x + h)) mn.push(f(x)); }
  ok(23, mx.length === 1 && mn.length === 1, 'จุดสุดขีด'); mc(23, mx[0] - mn[0]); }
mc(24, integral(x => Math.abs(x * x - 4), 0, 3));
mc(25, 2 + integral(t => 3 * t * t - 4 * t + 1, 0, 3));
{ // สร้างสามเหลี่ยมจริง: AB = c หาจากมุม C = 105 องศา แล้ววัดความยาว AC
  const rad = d => d * Math.PI / 180, A = [0, 0], dirA = rad(30); const c = 10, B = [c, 0];
  const t = c * Math.sin(rad(45)) / Math.sin(rad(105)), C = [t * Math.cos(dirA), t * Math.sin(dirA)];
  const a = Math.hypot(C[0] - B[0], C[1] - B[1]), b = Math.hypot(C[0] - A[0], C[1] - A[1]); fill(26, (b * 6 / a) ** 2); }
{ let z = [1, 0]; for (let i = 0; i < 10; i++) z = [z[0] - z[1], z[0] + z[1]]; fill(27, z[1]); }
fill(28, sum(range(10, 1).map(k => 3 * k * k - 2 * k)));
fill(29, range(500, 1).filter(n => n % 4 === 0 || n % 6 === 0).length);
{ const walk = (x, y, via) => { via = via || (x === 2 && y === 2); if (x === 5 && y === 4) return via ? 1 : 0; return (x < 5 ? walk(x + 1, y, via) : 0) + (y < 4 ? walk(x, y + 1, via) : 0); }; fill(30, walk(0, 0, false)); }

const pos = [1, 2, 3, 4, 5].map(k => E.filter(e => e.ans === k).length);
ok(0, E.length === 30 && E.slice(0, 25).every(e => e.choices && e.choices.length === 5) && E.slice(25).every(e => typeof e.fill === 'number'), 'โครงสร้าง 25+5');
console.log('ตำแหน่งคำตอบ 1–5:', pos.join(' '));
console.log(`ผ่าน ${pass} · ไม่ผ่าน ${fail}`);
process.exit(fail ? 1 : 0);
