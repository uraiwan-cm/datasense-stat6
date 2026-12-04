/* ตรวจโจทย์ฝึกสุ่มของภาคเรียนที่ 1 (js/drills.js)
   หลักการ: อ่าน "เฉพาะข้อความโจทย์" ที่นักเรียนเห็น แปลงสูตร KaTeX กลับเป็นตัวเลข แล้วคำนวณคำตอบใหม่เชิงตัวเลข
   (วนบวกพจน์ · แทนค่าใกล้จุดลิมิต · ผลต่างเชิงตัวเลข · กฎซิมป์สัน) ไม่ใช้โค้ดคำนวณของตัวสร้างโจทย์
   วิธีใช้: node tools/verify-drills-t1.js */
'use strict';
const fs = require('fs');
const path = require('path');
const D = require('../js/drills.js');
const data = require('../data/lessons.json');

let n = 0, bad = 0;
const fails = {};
const ok = (c, m, key) => { n++; if (c) return; bad++; key = key || m; fails[key] = (fails[key] || 0) + 1; if (fails[key] <= 3) console.log('ผิด:', m); };

/* ---------- ตัวอ่านสูตร LaTeX (เฉพาะรูปแบบที่ใช้ในโจทย์) → ฟังก์ชัน(env) ---------- */
function parse(src) {
  const s = src.replace(/\\displaystyle|\\left|\\right|\\,/g, '').replace(/\\[Bb]ig/g, '').replace(/\\dfrac/g, '\\frac');
  const tok = s.match(/\\[a-zA-Z]+|\d+(\.\d+)?|[a-zA-Z]|\S/g) || [];
  let i = 0;
  const peek = () => tok[i];
  const eat = (t) => { if (tok[i] !== t) throw new Error('คาดว่า ' + t + ' พบ ' + tok[i] + ' ใน ' + src); i++; };
  function expr() {
    let f = term();
    while (peek() === '+' || peek() === '-') { const op = tok[i++], a = f, b = term(); f = op === '+' ? (e) => a(e) + b(e) : (e) => a(e) - b(e); }
    return f;
  }
  const startsAtom = (t) => t !== undefined && (/^[\d.a-zA-Z]/.test(t) || t === '(' || t === '[' || t === '{' || t === '\\frac' || t === '\\sqrt');
  function term() {
    let f = unary();
    for (;;) {
      if (peek() === '\\cdot' || peek() === '\\times') { i++; const a = f, b = unary(); f = (e) => a(e) * b(e); }
      else if (startsAtom(peek()) || (peek() === '|' && !inAbs)) { const a = f, b = power(); f = (e) => a(e) * b(e); }
      else return f;
    }
  }
  let inAbs = 0;
  function unary() { if (peek() === '-') { i++; const a = unary(); return (e) => -a(e); } return power(); }
  function power() {
    let f = atom();
    while (peek() === '^') { i++; const a = f, b = group(); f = (e) => Math.pow(a(e), b(e)); }
    return f;
  }
  function group() { if (peek() === '{') { i++; const f = expr(); eat('}'); return f; } return atom(); }
  function atom() {
    const t = tok[i++];
    if (t === undefined) throw new Error('สูตรจบก่อน: ' + src);
    if (/^\d/.test(t)) return () => Number(t);
    if (t === '(') { const f = expr(); eat(')'); return f; }
    if (t === '[') { const f = expr(); eat(']'); return f; }
    if (t === '{') { const f = expr(); eat('}'); return f; }
    if (t === '|') { inAbs++; const f = expr(); inAbs--; eat('|'); return (e) => Math.abs(f(e)); }
    if (t === '\\frac') { const a = group(), b = group(); return (e) => a(e) / b(e); }
    if (t === '\\sqrt') { const a = group(); return (e) => Math.sqrt(a(e)); }
    if (/^[a-zA-Z]$/.test(t)) {
      if (peek() === '(' && (t === 'f' || t === 'g')) { i++; expr(); eat(')'); return (e) => { if (!(t in e)) throw new Error('ไม่มีค่า ' + t); return e[t]; }; }
      return (e) => { if (!(t in e)) throw new Error('ไม่มีตัวแปร ' + t + ' ใน ' + src); return e[t]; };
    }
    throw new Error('ไม่รู้จัก ' + t + ' ใน ' + src);
  }
  const f = expr();
  if (i !== tok.length) throw new Error('อ่านสูตรไม่หมด ที่ ' + tok[i] + ' ใน ' + src);
  return f;
}
const val = (s) => parse(s)({});
const fx = (s, v) => { const f = parse(s); v = v || 'x'; return (x) => f({ [v]: x }); };

/* ---------- เครื่องมือคำนวณเชิงตัวเลข ---------- */
const d1 = (f, x) => (f(x - 2e-3) - 8 * f(x - 1e-3) + 8 * f(x + 1e-3) - f(x + 2e-3)) / 12e-3;
const d2 = (f, x) => (f(x + 1e-3) - 2 * f(x) + f(x - 1e-3)) / 1e-6;
const simpson = (f, a, b) => { const m = 600, h = (b - a) / m; let s = f(a) + f(b); for (let i = 1; i < m; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return s * h / 3; };
const limitAt = (f, a, side) => { const h = 1e-6; return side === '-' ? f(a - h) : side === '+' ? f(a + h) : (f(a - h) + f(a + h)) / 2; };
const limitInf = (f) => { const a = f(1e6), b = f(2e6); return 2 * b - a; };   // ตัดพจน์อันดับ 1/x ออก
function roots(f, lo, hi) {
  const out = []; const st = 0.013;
  for (let x = lo; x < hi; x += st) {
    let a = x, b = x + st, fa = f(a), fb = f(b);
    if (fa === 0) { out.push(a); continue; }
    if (fa * fb < 0) { for (let k = 0; k < 80; k++) { const m = (a + b) / 2; if (f(a) * f(m) <= 0) b = m; else a = m; } out.push((a + b) / 2); }
  }
  return out;
}
function maximize(f, lo, hi) { for (let k = 0; k < 200; k++) { const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3; if (f(a) < f(b)) lo = a; else hi = b; } return f((lo + hi) / 2); }
// อนุกรม/ลำดับที่แสดงเป็นรายการ: หาพจน์ถัดไปจากผลต่างหรืออัตราส่วน
function extend(t, upto) {
  const df = t.slice(1).map((v, i) => v - t[i]), dd = df.slice(1).map((v, i) => v - df[i]), q = t.slice(1).map((v, i) => v / t[i]);
  const same = (a) => a.every((v) => Math.abs(v - a[0]) < 1e-9);
  const out = t.slice();
  if (same(df)) while (out.length < upto) out.push(out[out.length - 1] + df[0]);
  else if (same(q)) while (out.length < upto) out.push(out[out.length - 1] * q[0]);
  else if (t.length >= 4 && same(dd)) { let d = df[df.length - 1]; while (out.length < upto) { d += dd[0]; out.push(out[out.length - 1] + d); } }
  else throw new Error('ไม่พบรูปแบบของ ' + t.join(','));
  return out;
}
const sum = (a) => a.reduce((x, y) => x + y, 0);

/* ---------- อ่านโจทย์ ---------- */
const maths = (q) => (q.match(/\$[^$]+\$/g) || []).map((m) => m.slice(1, -1));
const plain = (q) => q.replace(/<small>[\s\S]*?<\/small>/g, '').replace(/\$[^$]+\$/g, ' § ').replace(/(\d),(?=\d{3})/g, '$1');
const nums = (q) => (plain(q).match(/\d+(\.\d+)?/g) || []).map(Number);
const rhs = (m) => m.slice(m.indexOf('=') + 1).trim();
const termIdx = (m) => Number(/_\{?(\d+)\}?/.exec(m)[1]);
const seriesTerms = (m) => { const parts = m.split('\\cdots'); const head = parts[0].replace(/\+\s*$/, '').trim(); return { head: splitPlus(head).map(val), last: parts[1] && parts[1].replace(/^\s*\+\s*/, '').trim() ? val(parts[1].replace(/^\s*\+\s*/, '')) : null }; };
function splitPlus(s) {   // แยกพจน์ที่คั่นด้วย + ชั้นนอกสุด
  const out = []; let d = 0, cur = '';
  for (const ch of s) { if ('({['.includes(ch)) d++; if (')}]'.includes(ch)) d--; if (ch === '+' && d === 0) { out.push(cur); cur = ''; } else cur += ch; }
  out.push(cur); return out;
}
function balanced(s, from) {   // อ่านกลุ่ม {...} ที่ตำแหน่ง from
  let d = 0; for (let i = from; i < s.length; i++) { if (s[i] === '{') d++; if (s[i] === '}') { d--; if (!d) return [s.slice(from + 1, i), i + 1]; } } throw new Error('วงเล็บไม่ครบ ' + s);
}
function limParts(m) {   // \lim_{x \to a^{-}} body
  const at = m.indexOf('\\lim_'), [sub, end] = balanced(m, at + 5), to = sub.split('\\to')[1].trim(), side = /\^\{([+-])\}$/.exec(to);
  const a = to.replace(/\^\{[+-]\}$/, '');
  return { a: a === '\\infty' ? Infinity : val(a), side: side && side[1], body: m.slice(end).trim() };
}
function intParts(m) {   // \int_{a}^{b} body \,dx
  const at = m.indexOf('\\int_'), [a, e1] = balanced(m, at + 5), [b, e2] = balanced(m, e1 + 1);
  const tail = m.slice(e2), k = tail.lastIndexOf('\\,d');
  return { a: val(a), b: val(b), body: tail.slice(0, k).trim(), v: tail[k + 3], rest: tail.slice(k + 4) };
}
function pieces(M) {   // ฟังก์ชันสองท่อน: $f(x) = A$ , $x < a$ , $f(x) = B$ , $x \ge a$
  return { f1: rhs(M[0]), a: val(M[1].split('<')[1]), f2: rhs(M[2]) };
}
const solveK = (M) => {
  const p = pieces(M), g = (k) => parse(p.f1)({ x: p.a, k }) - parse(p.f2)({ x: p.a, k });
  return -g(0) / (g(1) - g(0));
};

const solve = {
  seqTerm: (q, M) => parse(rhs(M[0]))({ n: termIdx(M[1]) }),
  seqRec: (q, M) => { let a = val(rhs(M[0])); const r = parse(rhs(M[1]).replace(/a_n/g, 'a')); for (let i = 1; i < termIdx(M[2]); i++) a = r({ a }); return a; },
  seqNext: (q, M) => { const t = M[0].split(', \\ldots')[0].split(',').map(Number), k = Number(M[1]); return extend(t, k)[k - 1]; },
  arithTerm: (q, M) => {
    const k = termIdx(M[M.length - 1]);
    if (/ldots/.test(M[0])) return extend(M[0].split(', \\ldots')[0].split(',').map(Number), k)[k - 1];
    const a = val(rhs(M[0])), b = val(rhs(M[1]));
    if (/^d/.test(M[1])) return a + (k - 1) * b;
    const p = termIdx(M[0]), s = termIdx(M[1]), d = (b - a) / (s - p); return a + (k - p) * d;
  },
  arithD: (q, M) => (val(rhs(M[1])) - val(rhs(M[0]))) / (termIdx(M[1]) - termIdx(M[0])),
  geoTerm: (q, M) => { let a = val(rhs(M[0])); const r = val(rhs(M[1])); for (let i = 1; i < termIdx(M[2]); i++) a *= r; return a; },
  geoR: (q, M) => Math.pow(val(rhs(M[1])) / val(rhs(M[0])), 1 / (termIdx(M[1]) - termIdx(M[0]))),
  arithCount: (q, M) => { const [h, last] = M[0].split(', \\ldots,'), t = h.split(',').map(Number), d = t[1] - t[0], L = Number(last); let c = 1, x = t[0]; while (x !== L && c < 500) { x += d; c++; } return c; },
  limSeq: (q, M) => { const p = limParts(M[0]); return limitInf(fx(p.body, 'n')); },
  limGeo: (q, M) => fx(limParts(M[0]).body, 'n')(200),
  serPartial: (q, M) => { const f = fx(rhs(M[0]), 'n'); let s = 0; for (let i = 1; i <= termIdx(M[1]); i++) s += f(i); return s; },
  serTerm: (q, M) => { const f = fx(rhs(M[0]), 'n'), k = termIdx(M[1]); return f(k) - f(k - 1); },
  sigma: (q, M) => { const m = /sum_\{k=(\d+)\}\^\{(\d+)\}\s*(.*)$/.exec(M[0]), f = fx(m[3], 'k'); let s = 0; for (let k = +m[1]; k <= +m[2]; k++) s += f(k); return s; },
  sigmaSq: (q, M) => solve.sigma(q, M),
  arithSum: (q, M) => { const t = seriesTerms(M[0]), d = t.head[1] - t.head[0]; let s = 0, x = t.head[0], c = 0; for (;;) { s += x; if (x === t.last) return s; x += d; if (++c > 500) return NaN; } },
  arithSum2: (q, M) => { const k = Number(M[0]); return sum(extend(seriesTerms(M[1]).head, k).slice(0, k)); },
  arithN: (q, M) => { const t = seriesTerms(M[0]).head, d = t[1] - t[0], target = Number(M[1]); let s = 0, x = t[0]; for (let k = 1; k < 500; k++) { s += x; if (s === target) return k; x += d; } return NaN; },
  geoSum: (q, M) => { const k = Number(M[0]); return sum(extend(seriesTerms(M[1]).head, k).slice(0, k)); },
  geoSumLast: (q, M) => { const t = seriesTerms(M[0]), r = t.head[1] / t.head[0]; let s = 0, x = t.head[0]; for (let k = 0; k < 60; k++) { s += x; if (x === t.last) return s; x *= r; } return NaN; },
  partSum: (q, M) => { const k = termIdx(M[0]); return sum(extend(seriesTerms(M[1]).head, k).slice(0, k)); },
  infSum: (q, M) => { const t = seriesTerms(M[0]).head, r = t[1] / t[0]; ok(Math.abs(r) < 1 && Math.abs(t[2] / t[1] - r) < 1e-9, 'infSum ต้องเป็นเรขาคณิตลู่เข้า ' + q, 'infSum-r'); let s = 0, x = t[0]; for (let i = 0; i < 400; i++) { s += x; x *= r; } return s; },
  infR: (q, M) => { const a = val(rhs(M[0])), S = val(M[1]); return 1 - a / S; },
  wordArith: (q) => { const [a, d, c] = nums(q); const t = Array.from({ length: c }, (_, i) => a + i * d); return /รวม/.test(q.slice(q.lastIndexOf(String(c)))) ? sum(t) : t[c - 1]; },
  wordGeo: (q) => {
    if (/ออมเงิน/.test(q)) { const [a, r, c] = nums(q); const t = Array.from({ length: c }, (_, i) => a * Math.pow(r, i)); return /รวม/.test(q) ? sum(t) : t[c - 1]; }
    const [P, p, k] = nums(q); let v = P; for (let i = 0; i < k; i++) v *= /เพิ่มขึ้น/.test(q) ? 1 + p / 100 : 1 - p / 100; return v;
  },
  simpleInt: (q) => {
    const [P, i, c] = nums(q);
    if (/ต้องฝากกี่ปี/.test(q)) { let I = 0, t = 0; while (I < c - 1e-9 && t < 200) { I += P * i / 100; t++; } return t; }
    let I = 0; for (let y = 0; y < c; y++) I += P * i / 100; return /เงินรวม \(/.test(q) ? P + I : I;
  },
  compound: (q, M) => {
    const [P, rate, t] = nums(q), m = /ปีละครั้ง/.test(q) ? 1 : /ครึ่งปี/.test(q) ? 2 : 4; let v = P; for (let k = 0; k < m * t; k++) v += v * rate / 100 / m;
    const g = /^\(([\d.]+)\)\^\{(\d+)\}\s*\\approx\s*([\d.]+)$/.exec(M[0]); ok(g && Math.abs(Math.pow(+g[1], +g[2]) - +g[3]) < 1e-6 && +g[2] === m * t && Math.abs(+g[1] - 1 - rate / 100 / m) < 1e-9, 'compound ค่าที่กำหนดให้ผิด ' + q, 'compound-hint'); return v;
  },
  annFV: (q, M) => {
    const [R, i, k] = nums(q); let v = 0; for (let j = 0; j < k; j++) v = v * (1 + i / 100) + R;
    const g = /^\(([\d.]+)\)\^\{(\d+)\}\s*\\approx\s*([\d.]+)$/.exec(M[0]); ok(g && Math.abs(Math.pow(+g[1], +g[2]) - +g[3]) < 1e-6 && +g[2] === k, 'annFV ค่าที่กำหนดให้ผิด ' + q, 'annFV-hint'); return v;
  },
  annPay: (q, M) => {
    const [P, k, i] = nums(q); let lo = 0, hi = P * 2;
    for (let it = 0; it < 100; it++) { const R = (lo + hi) / 2; let bal = P; for (let j = 0; j < k; j++) bal = bal * (1 + i / 100) - R; if (bal > 0) lo = R; else hi = R; }
    const g = /^\(([\d.]+)\)\^\{-(\d+)\}\s*\\approx\s*([\d.]+)$/.exec(M[0]); ok(g && Math.abs(Math.pow(+g[1], -g[2]) - +g[3]) < 1e-6 && +g[2] === k, 'annPay ค่าที่กำหนดให้ผิด ' + q, 'annPay-hint'); return lo;
  },
  limPoly: (q, M) => { const p = limParts(M[0]); return fx(p.body)(p.a); },
  limRat: (q, M) => { const p = limParts(M[0]); return limitAt(fx(p.body), p.a); },
  limFactor: (q, M) => solve.limRat(q, M),
  limRoot: (q, M) => solve.limRat(q, M),
  limCube: (q, M) => solve.limRat(q, M),
  limAbs: (q, M) => { const p = limParts(M[0]); return limitAt(fx(p.body), p.a, p.side); },
  limGraph: (q, M) => {
    // M: g , y = f , x = a , (a, dot) , เป้าหมาย
    const f = fx(rhs(M[1])), a = val(rhs(M[2])), dot = Number(M[3].replace(/[()\s]/g, '').split(',')[1]), target = M[M.length - 1];
    ok(Math.abs(dot - f(a)) > 0.5, 'limGraph จุดทึบต้องไม่ทับจุดโปร่ง ' + q, 'limGraph-dot');
    return /lim/.test(target) ? f(a) : dot;
  },
  limThm: (q, M) => {
    const f = val(rhs(limParts(M[0]).body)), g = val(rhs(limParts(M[1]).body)), body = limParts(M[2]).body;
    return parse(body)({ f, g });
  },
  limPiece: (q, M) => { const p = pieces(M), l = limParts(M[4]); ok(l.a === p.a, 'limPiece จุดไม่ตรง ' + q, 'limPiece-a'); return fx(l.side === '-' ? p.f1 : p.f2)(p.a); },
  limSideK: (q, M) => solveK(M),
  contK: (q, M) => solveK(M),
  contValue: (q, M) => limitAt(fx(rhs(M[0])), val(M[1].split('\\ne')[1])),
  limInf: (q, M) => limitInf(fx(limParts(M[0]).body)),
  rateAvg: (q, M) => { const f = fx(rhs(M[0])), a = val(rhs(M[1])), b = val(rhs(M[2])); return (f(b) - f(a)) / (b - a); },
  rateInst: (q, M) => d1(fx(rhs(M[0]), 't'), val(rhs(M[1]))),
  slopeAt: (q, M) => { const f = fx(rhs(M[0])), a = val(rhs(M[1])); if (M.length > 2) { const b = val(rhs(M[2])); return (f(b) - f(a)) / (b - a); } return d1(f, a); },
  derivDef: (q, M) => d1(fx(rhs(M[0])), val(/f'\((.*)\)/.exec(M[1])[1])),
  derivPoly: (q, M) => d1(fx(rhs(M[0])), val(rhs(M[2]))),
  derivProd: (q, M) => solve.derivPoly(q, M),
  derivChain: (q, M) => solve.derivPoly(q, M),
  derivQuot: (q, M) => solve.derivDef(q, M),
  deriv2: (q, M) => d2(fx(rhs(M[0])), val(/f''\((.*)\)/.exec(M[1])[1])),
  tanLine: (q, M) => { const f = fx(rhs(M[0])), a = val(rhs(M[1])), m = d1(f, a); const x2 = /ผ่านจุดที่/.test(q) ? val(rhs(M[2])) : 0; return f(a) + m * (x2 - a); },
  critX: (q, M) => {
    const f = fx(rhs(M[0])), rs = roots((x) => d1(f, x), -20.0031, 20);
    if (/จำนวนบวก/.test(q)) return Math.max(...rs);
    if (/จำนวนลบ/.test(q)) return Math.min(...rs);
    if (/มากกว่า/.test(q)) return Math.max(...rs);
    if (/น้อยกว่า/.test(q)) return Math.min(...rs);
    ok(rs.length === 1, 'critX ต้องมีค่าวิกฤตเดียว ' + q, 'critX-one'); return rs[0];
  },
  extVal: (q, M) => {
    const f = fx(rhs(M[0])), rs = roots((x) => d1(f, x), -20.0031, 20), wantMax = /สูงสุด/.test(q);
    const pick = rs.filter((x) => (wantMax ? d2(f, x) < 0 : d2(f, x) > 0)); ok(pick.length === 1, 'extVal จุดสุดขีดไม่ชัด ' + q, 'extVal-one'); return f(pick[0]);
  },
  optimize: (q, M) => {
    if (/สองจำนวน/.test(q)) { const s = val(M[0]); return maximize((x) => x * (s - x), -s, 2 * s); }
    if (/รั้ว/.test(q)) { const L = nums(q)[0]; return /3 ด้าน/.test(q) ? maximize((x) => x * (L - 2 * x), 0, L / 2) : maximize((x) => x * (L / 2 - x), 0, L / 2); }
    return maximize(fx(rhs(M[0])), 0, 200);
  },
  antiF: (q, M) => d1(fx(rhs(M[0])), val(/f\((.*)\)/.exec(M[2])[1])),
  antiVal: (q, M) => { const f = fx(rhs(M[0])), b = val(/F\((.*)\)/.exec(M[2])[1]); return val(rhs(M[1])) + simpson(f, 0, b); },
  antiC: (q, M) => {
    // M: F(x) = ∫(..)dx , y = F(x) , (a, y) , C , F(x) = ... + C
    const body = M[0].slice(M[0].indexOf('\\int') + 4, M[0].lastIndexOf('\\,dx')).trim(), shown = rhs(M[4]).replace(/\+\s*C$/, '');
    const f = fx(body), F = fx(shown), [a, y] = M[2].replace(/[()\s]/g, '').split(',').map(Number);
    ok(Math.abs(d1(F, 0.7) - f(0.7)) < 1e-6 && Math.abs(F(0)) < 1e-9, 'antiC ปฏิยานุพันธ์ที่แสดงผิด ' + q, 'antiC-F');
    return y - simpson(f, 0, a);
  },
  curveY: (q, M) => { const f = fx(rhs(M[0])), [a, y] = M[1].replace(/[()\s]/g, '').split(',').map(Number), x2 = val(rhs(M[3])); return y + simpson(f, a, x2); },
  defInt: (q, M) => { const p = intParts(M[0]); return simpson(fx(p.body), p.a, p.b); },
  intProp: (q, M) => {
    // สร้างค่า F, G ที่จุดต่าง ๆ จากข้อมูลที่โจทย์ให้ แล้วคำนวณปริพันธ์ที่ถาม
    const given = M.slice(0, 2).map((m) => { const p = intParts(m); return { a: p.a, b: p.b, fn: p.body[0], v: val(rhs(p.rest)) }; });
    const ask = intParts(M[2]);
    if (given[1].fn === 'g') { const dx = ask.b - ask.a; ok(ask.a === given[0].a && ask.b === given[0].b, 'intProp ช่วงไม่ตรง ' + q, 'intProp-range'); return dx * parse(ask.body)({ f: given[0].v / dx, g: given[1].v / dx }); }
    const F = {}; F[given[0].a] = 0; F[given[0].b] = given[0].v;
    const g = given[1]; if (g.a in F) F[g.b] = F[g.a] + g.v; else F[g.a] = F[g.b] - g.v;
    const k = parse(ask.body)({ f: 1 }); ok(ask.a in F && ask.b in F, 'intProp ข้อมูลไม่พอ ' + q, 'intProp-data'); return k * (F[ask.b] - F[ask.a]);
  },
  areaUnder: (q, M) => {
    const f = fx(rhs(M[0]));
    const [a, b] = M.length > 2 ? [val(rhs(M[M.length - 2])), val(rhs(M[M.length - 1]))] : (() => { const rs = roots(f, -20.0031, 20); return [rs[0], rs[rs.length - 1]]; })();
    for (let i = 0; i <= 20; i++) if (f(a + (b - a) * i / 20) < -1e-6) { ok(false, 'areaUnder กราฟต่ำกว่าแกน x ' + q, 'area-neg'); break; }
    return simpson(f, a, b);
  },
  areaBetween: (q, M) => {
    const f = fx(rhs(M[0])), g = fx(rhs(M[1])), h = (x) => f(x) - g(x);
    const [a, b] = M.length > 2 ? [val(rhs(M[2])), val(rhs(M[3]))] : (() => { const rs = roots(h, -20.0031, 20); ok(rs.length === 2, 'areaBetween ต้องมีจุดตัดสองจุด ' + q, 'area-roots'); return [rs[0], rs[1]]; })();
    return Math.abs(simpson(h, a, b));
  },
  displace: (q, M) => { const f = fx(rhs(M[0]), 't'); return simpson(f, val(rhs(M[1])), val(rhs(M[2]))); }
};

/* ---------- สุ่มโจทย์ทุกคาบ ทุกชนิด ทุกระดับ ---------- */
const t1Lessons = data.lessons.filter((l) => l.chapter >= 4).map((l) => l.no);
ok(t1Lessons.length === 60, 'คาบภาคเรียนที่ 1 ครบ 60 รายการ (พบ ' + t1Lessons.length + ')');
t1Lessons.forEach((no) => ok((D.BY_LESSON[no] || []).length > 0, 'คาบ ' + no + ' มีโจทย์ฝึกสุ่ม'));
const types = [...new Set([].concat(...t1Lessons.map((no) => D.BY_LESSON[no] || [])))];
types.forEach((t) => { ok(!!D.NAMES[t], t + ' มีชื่อภาษาไทย'); ok(!!solve[t], t + ' มีตัวตรวจ'); });
ok(new Set(Object.values(D.NAMES)).size === Object.keys(D.NAMES).length, 'ชื่อชนิดโจทย์ไม่ซ้ำกัน');

let katex = null;
try { katex = require(process.env.KATEX || 'katex'); } catch (e) { /* ไม่มี KaTeX ในเครื่อง: ตรวจการแสดงผลในเบราว์เซอร์แทน */ }
const SEEDS = 150;
types.filter((t) => solve[t]).forEach((type) => {
  for (let lv = 1; lv <= 3; lv++) {
    const seen = new Set();
    for (let k = 1; k <= SEEDS; k++) {
      const seed = k * 7919 + lv * 31, o = D.make(type, lv, seed), lab = type + ' L' + lv + ' seed ' + seed;
      seen.add(o.q);
      const all = o.q + ' ' + o.solution;
      ok(o.q && o.solution && Number.isFinite(o.answer) && !/undefined|NaN|Infinity|\[object/.test(all), lab + ' โจทย์ครบถ้วน ' + all, type + '-full');
      ok((all.match(/\$/g) || []).length % 2 === 0, lab + ' เครื่องหมาย $ ครบคู่', type + '-dollar');
      ok(!/\+ -|- -|\+ \+|(^|[^0-9.])1[xnkt]\b|\^\{1\}|\b0[xnkt]\b/.test(o.q.replace(/\\(int|sum)_\{[^}]*\}\^\{[^}]*\}/g, '')), lab + ' รูปสูตรไม่เรียบร้อย ' + o.q, type + '-form');
      ok(!maths(o.q).some((m) => m.includes('<')) || /^limPiece|limSideK|contK$/.test(type), lab + ' มีเครื่องหมาย < ในสูตร', type + '-lt');
      ok(Math.abs(o.answer) < 1e7, lab + ' คำตอบไม่ใหญ่เกินไป ' + o.answer, type + '-big');
      ok(o.tol > 0 && o.tol <= 1, lab + ' tol');
      // คำตอบที่พิมพ์แบบปัดทศนิยมสองตำแหน่งต้องผ่าน
      ok(Math.abs(Math.round(o.answer * 100) / 100 - o.answer) <= o.tol, lab + ' ปัดสองตำแหน่งแล้วต้องผ่าน', type + '-round');
      try {
        const got = solve[type](o.q, maths(o.q));
        const eps = o.money ? o.tol : Math.max(2e-4, Math.abs(o.answer) * 2e-6);
        ok(Math.abs(got - o.answer) <= eps, lab + ' คำนวณจากโจทย์ได้ ' + got + ' แต่เฉลย ' + o.answer + '\n    ' + o.q, type + '-ans');
      } catch (e) { ok(false, lab + ' อ่านโจทย์ไม่ได้: ' + e.message + '\n    ' + o.q, type + '-parse'); }
      if (katex) maths(o.q).concat(maths(o.solution)).forEach((m) => { try { katex.renderToString(m, { throwOnError: true, strict: false }); n++; } catch (e) { ok(false, lab + ' KaTeX: ' + e.message, type + '-katex'); } });
      const o2 = D.make(type, lv, seed); ok(o2.q === o.q && o2.answer === o.answer, lab + ' seed เดิมได้โจทย์เดิม', type + '-seed');
    }
    ok(seen.size >= 15, type + ' L' + lv + ' โจทย์หลากหลาย (' + seen.size + ' แบบจาก ' + SEEDS + ')');
  }
});

/* ---------- การเชื่อมกับหน้าเว็บ ---------- */
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
t1Lessons.forEach((no) => { const h = read('lessons/lesson-' + no + '.html'); ok(h.includes('js/drills.js') && h.includes('js/drill-ui.js') && h.indexOf('js/drills.js') < h.indexOf('js/drill-ui.js'), 'lesson-' + no + ' โหลดสคริปต์โจทย์ฝึก'); });
const rv = read('review.html');
ok(rv.indexOf('js/drills.js') > rv.indexOf('js/stats.js') && rv.indexOf('js/drills.js') < rv.indexOf('js/review.js'), 'หน้าทบทวนโหลด drills.js ก่อน review.js');
const ui = read('js/drill-ui.js');
ok(ui.includes('D && D.NAMES') && ui.includes('DS.renderMath(root)') && ui.includes('DS.renderMath(fb)'), 'drill-ui ใช้ชื่อชนิดโจทย์และแสดงสูตร');
const toNumber = new Function(ui.slice(ui.indexOf('const toNumber'), ui.indexOf('const load =')) + 'return toNumber;')();
[['3/4', 0.75], ['-1/6', -1 / 6], ['−5', -5], ['๑๒', 12], ['1,200.50', 1200.5], [' 7 ', 7]].forEach(([s, v]) => ok(Math.abs(toNumber(s) - v) < 1e-12, 'toNumber ' + s));
['', 'abc', '1/0', '1/2/3'].forEach((s) => ok(Number.isNaN(toNumber(s)), 'toNumber ต้องปฏิเสธ "' + s + '"'));

console.log('ชนิดโจทย์เทอม 1: ' + types.length + ' · ตรวจ ' + n + ' รายการ, ผิด ' + bad + (katex ? ' (รวม KaTeX)' : ' (ไม่ได้ตรวจ KaTeX)'));
if (bad) console.log(Object.entries(fails).map(([k, v]) => k + ': ' + v).join('\n'));
process.exit(bad ? 1 : 0);
