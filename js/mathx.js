/* ==========================================================
   mathx.js — ตัวคำนวณของเครื่องมือช่วยคิดภาคเรียนที่ 1
   อ่านสูตรฟังก์ชันของ x เอง (ไม่ใช้ eval) · หาอนุพันธ์ · ประมาณลิมิต · ปริพันธ์ · ลำดับและอนุกรม
   ใช้ได้ทั้งในเบราว์เซอร์และ Node · ตรวจด้วย node tools/verify-tools-t1.js
   ========================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MathX = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------- อ่านสูตร ---------- */
  const N = (v) => ['num', v];
  const X = ['x'];
  const FUNCS = ['sqrt', 'abs'];

  function tokens(src) {
    const s = String(src).replace(/[−–]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/²/g, '^2').replace(/³/g, '^3').replace(/X/g, 'x').replace(/^\s*(f\s*\(\s*x\s*\)|y)\s*=/i, '');
    if (s.length > 200) throw new Error('สูตรยาวเกินไป (ไม่เกิน 200 ตัวอักษร)');
    const out = [];
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      const num = /^(\d+(\.\d*)?|\.\d+)/.exec(s.slice(i));
      if (num) { out.push({ t: 'num', v: Number(num[0]) }); i += num[0].length; continue; }
      if (c === 'x') { out.push({ t: 'x' }); i++; continue; }
      if (c === '√') { out.push({ t: 'root' }); i++; continue; }
      const f = FUNCS.find((n) => s.slice(i, i + n.length).toLowerCase() === n);
      if (f) { out.push({ t: 'fn', v: f }); i += f.length; continue; }
      if ('+-*/^()'.indexOf(c) >= 0) { out.push({ t: c }); i++; continue; }
      throw new Error('ใช้ตัวอักษร "' + c + '" ไม่ได้ ใช้ได้เฉพาะ x ตัวเลข + − × / ^ วงเล็บ sqrt( ) และ abs( )');
    }
    return out;
  }

  function parse(src) {
    const tk = tokens(src);
    if (!tk.length) throw new Error('ยังไม่ได้กรอกสูตร');
    let i = 0, depth = 0;
    const peek = () => tk[i] && tk[i].t;
    const need = (t) => { if (peek() !== t) throw new Error(t === ')' ? 'วงเล็บปิดไม่ครบ' : 'หลังชื่อฟังก์ชันต้องมีวงเล็บ เช่น sqrt(x+1)'); i++; };
    function expr() {
      if (++depth > 60) throw new Error('สูตรซ้อนกันลึกเกินไป');
      let a = term();
      while (peek() === '+' || peek() === '-') { const op = tk[i++].t; a = [op, a, term()]; }
      depth--;
      return a;
    }
    function term() {
      let a = unary();
      for (;;) {
        if (peek() === '*' || peek() === '/') { const op = tk[i++].t; a = [op, a, unary()]; }
        else if (['x', 'fn', 'root', '('].indexOf(peek()) >= 0) a = ['*', a, power()];
        else return a;
      }
    }
    function unary() {
      if (++depth > 60) throw new Error('สูตรซ้อนกันลึกเกินไป');
      let r;
      if (peek() === '-') { i++; r = ['neg', unary()]; }
      else if (peek() === '+') { i++; r = unary(); }
      else r = power();
      depth--;
      return r;
    }
    function power() {
      const a = primary();
      if (peek() !== '^') return a;
      i++;
      return ['^', a, unary()];
    }
    function primary() {
      const t = tk[i++];
      if (!t) throw new Error('สูตรยังเขียนไม่จบ');
      if (t.t === 'num') return N(t.v);
      if (t.t === 'x') return X;
      if (t.t === '(') { const a = expr(); need(')'); return a; }
      if (t.t === 'fn') { need('('); const a = expr(); need(')'); return [t.v, a]; }
      if (t.t === 'root') return ['sqrt', primary()];
      throw new Error('ตำแหน่งของเครื่องหมาย "' + t.t + '" ไม่ถูกต้อง');
    }
    const ast = expr();
    if (i < tk.length) throw new Error(peek() === ')' ? 'มีวงเล็บปิดเกิน' : 'ระหว่างตัวเลขสองจำนวนต้องมีเครื่องหมาย');
    return ast;
  }

  function evaluate(n, x) {
    switch (n[0]) {
      case 'num': return n[1];
      case 'x': return x;
      case 'neg': return -evaluate(n[1], x);
      case 'sqrt': { const v = evaluate(n[1], x); return v < 0 ? NaN : Math.sqrt(v); }
      case 'abs': return Math.abs(evaluate(n[1], x));
      default: {
        const a = evaluate(n[1], x), b = evaluate(n[2], x);
        let r;
        if (n[0] === '+') r = a + b;
        else if (n[0] === '-') r = a - b;
        else if (n[0] === '*') r = a * b;
        else if (n[0] === '/') r = b === 0 ? NaN : a / b;
        else r = Math.pow(a, b);
        return isFinite(r) ? r : NaN;
      }
    }
  }
  const hasX = (n) => n[0] === 'x' || (n[0] !== 'num' && n.slice(1).some(hasX));
  // อ่านค่าคงที่ เช่น 1/2, -3, sqrt(2)
  function constant(src) {
    const a = parse(src);
    if (hasX(a)) throw new Error('ช่องนี้ต้องเป็นจำนวน ไม่มี x');
    const v = evaluate(a, 0);
    if (!isFinite(v)) throw new Error('คำนวณจำนวนนี้ไม่ได้');
    return v;
  }

  /* ---------- แสดงผลตัวเลข ---------- */
  function fraction(v, maxDen) {
    for (let d = 1; d <= (maxDen || 1000); d++) {
      const n = Math.round(v * d);
      if (Math.abs(v * d - n) < 1e-9 * Math.max(1, Math.abs(v * d)) && (n !== 0 || v === 0)) return [n, d];
    }
    return null;
  }
  function fmt(v, dp) {
    if (!isFinite(v)) return 'หาค่าไม่ได้';
    if (Math.abs(v) >= 1e15) return v.toExponential(4);
    if (v !== 0 && Math.abs(v) < Math.pow(10, -(dp === undefined ? 6 : dp))) return v.toExponential(3);
    let s = v.toFixed(dp === undefined ? 6 : dp);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s === '-0' ? '0' : s;
  }
  function numTex(v) {
    const f = fraction(v, 1000);
    if (!f) return fmt(v);
    if (f[1] === 1) return String(f[0]);
    return (f[0] < 0 ? '-' : '') + '\\dfrac{' + Math.abs(f[0]) + '}{' + f[1] + '}';
  }

  /* ---------- สูตร → TeX ---------- */
  const PREC = { '+': 1, '-': 1, neg: 2, '*': 3, '/': 6, '^': 4, num: 6, x: 6, sqrt: 6, abs: 6 };
  function tex(n) {
    const wrap = (c, min) => (PREC[c[0]] < min || (c[0] === 'num' && c[1] < 0 && min > 1)) ? '\\left(' + tex(c) + '\\right)' : tex(c);
    switch (n[0]) {
      case 'num': return numTex(n[1]);
      case 'x': return 'x';
      case 'neg': return '-' + wrap(n[1], 3);
      case 'sqrt': return '\\sqrt{' + tex(n[1]) + '}';
      case 'abs': return '\\left|' + tex(n[1]) + '\\right|';
      case '+': return tex(n[1]) + (/^-/.test(tex(n[2])) ? '' : '+') + tex(n[2]);
      case '-': return tex(n[1]) + '-' + (n[2][0] === 'neg' || /^-/.test(tex(n[2])) ? '\\left(' + tex(n[2]) + '\\right)' : wrap(n[2], 2));
      case '*': {
        const a = n[1], b = n[2];
        if (a[0] === 'num' && a[1] === -1) return '-' + wrap(b, 3);
        const left = a[0] === 'num' ? numTex(a[1]) : wrap(a, 2);
        const right = wrap(b, 3);
        const dot = b[0] === 'num' || /^[-\d]/.test(right) || /^\\dfrac\{\d/.test(right);
        return left + (dot ? '\\cdot ' : (/\\[a-z]+$/.test(left) ? ' ' : '')) + right;
      }
      case '/': return '\\dfrac{' + tex(n[1]) + '}{' + tex(n[2]) + '}';
      default: return (PREC[n[1][0]] <= 4 || n[1][0] === '/' || (n[1][0] === 'num' && (n[1][1] < 0 || !Number.isInteger(n[1][1]))) ? '\\left(' + tex(n[1]) + '\\right)' : tex(n[1])) + '^{' + tex(n[2]) + '}';
    }
  }

  /* ---------- ตัวสร้างแบบย่อรูป ---------- */
  const isN = (n, v) => n[0] === 'num' && (v === undefined || n[1] === v);
  const exact = (v) => !!fraction(v, 1000);
  function neg(a) { if (isN(a)) return N(-a[1] || 0); if (a[0] === 'neg') return a[1]; if (a[0] === '*' && isN(a[1])) return mul(N(-a[1][1]), a[2]); return ['neg', a]; }
  function add(a, b) {
    if (isN(a, 0)) return b;
    if (isN(b, 0)) return a;
    if (isN(a) && isN(b)) return N(a[1] + b[1]);
    if (b[0] === 'neg') return sub(a, b[1]);
    if (isN(b) && b[1] < 0) return ['-', a, N(-b[1])];
    if (b[0] === '*' && isN(b[1]) && b[1][1] < 0) return ['-', a, mul(N(-b[1][1]), b[2])];
    return ['+', a, b];
  }
  function sub(a, b) {
    if (isN(b, 0)) return a;
    if (isN(a, 0)) return neg(b);
    if (isN(a) && isN(b)) return N(a[1] - b[1]);
    if (b[0] === 'neg') return add(a, b[1]);
    if (isN(b) && b[1] < 0) return ['+', a, N(-b[1])];
    return ['-', a, b];
  }
  function mul(a, b) {
    if (isN(a, 0) || isN(b, 0)) return N(0);
    if (isN(a, 1)) return b;
    if (isN(b, 1)) return a;
    if (isN(a) && isN(b)) return N(a[1] * b[1]);
    if (isN(b)) return mul(b, a);
    if (a[0] === 'neg') return neg(mul(a[1], b));
    if (b[0] === 'neg') return neg(mul(a, b[1]));
    if (isN(a) && b[0] === '*' && isN(b[1])) return mul(N(a[1] * b[1][1]), b[2]);
    if (!isN(a) && b[0] === '*' && isN(b[1])) return mul(b[1], ['*', a, b[2]]);
    if (a[0] === '*' && isN(a[1])) return mul(a[1], mul(a[2], b));
    if (isN(a, -1)) return neg(b);
    return ['*', a, b];
  }
  function div(a, b) {
    if (isN(a, 0) && !isN(b, 0)) return N(0);
    if (isN(b, 1)) return a;
    if (isN(a) && isN(b) && b[1] !== 0 && exact(a[1] / b[1])) return N(a[1] / b[1]);
    if (a[0] === 'neg') return neg(div(a[1], b));
    return ['/', a, b];
  }
  function pow(a, b) {
    if (isN(b, 0)) return N(1);
    if (isN(b, 1)) return a;
    if (a[0] === '^' && isN(a[2]) && isN(b) && Number.isInteger(a[2][1]) && Number.isInteger(b[1])) return pow(a[1], N(a[2][1] * b[1]));
    return ['^', a, b];
  }

  /* ---------- อนุพันธ์ตามกฎ ---------- */
  const RULES = {
    power: 'กฎเลขยกกำลัง $\\dfrac{d}{dx}x^n=nx^{n-1}$',
    sum: 'อนุพันธ์ของผลบวก/ผลต่าง คิดทีละพจน์',
    times: 'ค่าคงตัวคูณฟังก์ชัน $(cf)\'=cf\'$',
    product: 'กฎผลคูณ $(fg)\'=f\'g+fg\'$',
    quotient: 'กฎผลหาร $\\left(\\dfrac{f}{g}\\right)\'=\\dfrac{f\'g-fg\'}{g^2}$',
    chain: 'กฎลูกโซ่ $\\dfrac{dy}{dx}=\\dfrac{dy}{du}\\cdot\\dfrac{du}{dx}$',
    root: 'อนุพันธ์ของรากที่สอง $\\dfrac{d}{dx}\\sqrt{u}=\\dfrac{u\'}{2\\sqrt{u}}$'
  };
  function derive(ast) {
    const used = new Set();
    function d(n) {
      if (!hasX(n)) return N(0);
      switch (n[0]) {
        case 'x': return N(1);
        case 'neg': return neg(d(n[1]));
        case '+': used.add('sum'); return add(d(n[1]), d(n[2]));
        case '-': used.add('sum'); return sub(d(n[1]), d(n[2]));
        case '*':
          if (!hasX(n[1])) { used.add('times'); return mul(n[1], d(n[2])); }
          if (!hasX(n[2])) { used.add('times'); return mul(n[2], d(n[1])); }
          used.add('product'); return add(mul(d(n[1]), n[2]), mul(n[1], d(n[2])));
        case '/':
          if (!hasX(n[2])) { used.add('times'); return div(d(n[1]), n[2]); }
          used.add('quotient');
          return div(sub(mul(d(n[1]), n[2]), mul(n[1], d(n[2]))), pow(n[2], N(2)));
        case '^': {
          if (hasX(n[2])) throw new Error('ยังหาอนุพันธ์ของสูตรที่มี x เป็นเลขชี้กำลังไม่ได้ (อยู่นอกเนื้อหาบทนี้)');
          const e = evaluate(n[2], 0);
          used.add('power');
          if (n[1][0] !== 'x') used.add('chain');
          return mul(mul(N(e), pow(n[1], N(e - 1))), d(n[1]));
        }
        case 'sqrt': used.add('root'); if (n[1][0] !== 'x') used.add('chain'); return div(d(n[1]), mul(N(2), n));
        default: throw new Error('ยังไม่แสดงสูตรอนุพันธ์ของ abs( ) เพราะบางจุดหาอนุพันธ์ไม่ได้ ดูค่าความชันจากกราฟแทน');
      }
    }
    const result = d(ast);
    return { ast: result, rules: Object.keys(RULES).filter((k) => used.has(k)) };
  }

  /* ---------- ผลบวกของพจน์ c·x^p ---------- */
  const key = (p) => { const f = fraction(p, 1000); return f ? f[0] / f[1] : p; };
  function put(m, p, c) { p = key(p); const v = (m.get(p) || 0) + c; if (Math.abs(v) < 1e-12) m.delete(p); else m.set(p, v); return m; }
  const mono = (c, p) => put(new Map(), p, c);
  function cross(a, b) { const m = new Map(); a.forEach((c, p) => b.forEach((k, q) => put(m, p + q, c * k))); return m.size > 40 ? null : m; }
  function powerSum(n) {
    if (!hasX(n)) { const v = evaluate(n, 0); return isFinite(v) ? mono(v, 0) : null; }
    if (n[0] === 'x') return mono(1, 1);
    if (n[0] === 'neg') { const a = powerSum(n[1]); return a && cross(a, mono(-1, 0)); }
    if (n[0] === 'sqrt') return raise(powerSum(n[1]), 0.5);
    if (n[0] === '^') return hasX(n[2]) ? null : raise(powerSum(n[1]), evaluate(n[2], 0));
    if (n[0] === 'abs') return null;
    const a = powerSum(n[1]), b = powerSum(n[2]);
    if (!a || !b) return null;
    if (n[0] === '+' || n[0] === '-') { const m = new Map(a); b.forEach((c, p) => put(m, p, n[0] === '+' ? c : -c)); return m; }
    if (n[0] === '*') return cross(a, b);
    if (b.size !== 1) return null;
    const [p, c] = b.entries().next().value;
    return cross(a, mono(1 / c, -p));
  }
  function raise(a, e) {
    if (!a || !isFinite(e)) return null;
    if (Number.isInteger(e) && e >= 0 && e <= 12) { let m = mono(1, 0); for (let i = 0; i < e && m; i++) m = cross(m, a); return m; }
    if (a.size !== 1) return null;
    const [p, c] = a.entries().next().value;
    if (Number.isInteger(e)) return mono(Math.pow(c, e), p * e);
    // เลขชี้กำลังไม่เป็นจำนวนเต็ม: รับเฉพาะ (cx)^e ที่ c > 0 เพื่อไม่เปลี่ยนโดเมน
    return p === 1 && c > 0 ? mono(Math.pow(c, e), e) : null;
  }
  const sorted = (m) => Array.from(m.entries()).sort((a, b) => b[0] - a[0]);
  function termTex(c, p) {
    const power = p === 1 ? 'x' : 'x^{' + (Number.isInteger(p) ? p : (fraction(p, 1000) ? fraction(p, 1000).join('/') : fmt(p))) + '}';
    if (p === 0) return numTex(c);
    if (c === 1) return power;
    if (c === -1) return '-' + power;
    return numTex(c) + power;
  }
  const sumTex = (m) => !m.size ? '0' : sorted(m).map(([p, c], i) => (i && c > 0 ? '+' : '') + termTex(c, p)).join('');
  const sumEval = (m, x) => sorted(m).reduce((s, [p, c]) => s + c * Math.pow(x, p), 0);
  const sumDerive = (m) => { const r = new Map(); m.forEach((c, p) => { if (p !== 0) put(r, p - 1, c * p); }); return r; };
  // ปฏิยานุพันธ์ (ไม่รวม C) คืน null ถ้ามีพจน์ x^(-1)
  function sumIntegrate(m) { if (m.has(-1)) return null; const r = new Map(); m.forEach((c, p) => put(r, p + 1, c / (p + 1))); return r; }
  // เป็นสูตรที่เขียนเรียงเป็นพจน์อยู่แล้วหรือไม่ (ไม่ต้องกระจายวงเล็บ)
  function isFlat(n) {
    if (n[0] === '+' || n[0] === '-') return isFlat(n[1]) && isFlat(n[2]);
    if (n[0] === 'neg') return isFlat(n[1]);
    const m = powerSum(n);
    if (!m || m.size > 1) return false;
    const plain = (k) => k[0] === 'x' || !hasX(k) || ((k[0] === '^' || k[0] === 'sqrt') && k[1][0] === 'x') || ((k[0] === '*' || k[0] === '/') && plain(k[1]) && plain(k[2])) || (k[0] === 'neg' && plain(k[1]));
    return plain(n);
  }

  // สร้างสูตรจากผลบวกของพจน์ และกระจายตัวเศษของเศษส่วนให้สั้นลง (ค่าของฟังก์ชันและโดเมนเท่าเดิม)
  const fromSum = (m) => sorted(m).reduce((a, [p, c]) => add(a, mul(N(c), pow(X, N(p)))), N(0));
  function tidy(n) {
    if (n[0] === 'neg') return neg(tidy(n[1]));
    if (n[0] !== '/') return n;
    const top = powerSum(n[1]);
    return top ? div(fromSum(top), n[2]) : n;
  }

  /* ---------- ประมาณลิมิต ---------- */
  function trend(v) {
    const [a, b, c] = v;
    if (v.some((y) => !isFinite(y))) return { type: 'undef' };
    const grow = (p, q) => Math.abs(q) > Math.abs(p) * 2.5 && Math.sign(p) === Math.sign(q);
    if (grow(a, b) && grow(b, c) && Math.abs(c) > 50) return { type: c > 0 ? 'inf' : '-inf' };
    const d1 = Math.abs(b - a), d2 = Math.abs(c - b), size = Math.max(1, Math.abs(c));
    if (d2 <= 1e-9 * size || (d2 <= d1 * 0.6 && d2 <= 0.01 * size)) {
      let L = c + (c - b) / 9;
      if (Math.abs(L) < 2e-6) L = 0;
      const f = fraction(Math.round(L * 1e6) / 1e6, 64);
      if (f && Math.abs(f[0] / f[1] - L) < 2e-6 * size) L = f[0] / f[1];
      return { type: 'num', L };
    }
    return { type: 'unsure' };
  }
  const side = (ast, a, s) => trend([1e-3, 1e-4, 1e-5].map((h) => evaluate(ast, a + s * h)));
  function limitAt(ast, a) {
    const left = side(ast, a, -1), right = side(ast, a, 1), fa = evaluate(ast, a);
    let both = { type: 'unsure' };
    if (left.type === 'num' && right.type === 'num') both = Math.abs(left.L - right.L) < 1e-4 * Math.max(1, Math.abs(left.L)) ? { type: 'num', L: left.L } : { type: 'jump' };
    else if (left.type === right.type && (left.type === 'inf' || left.type === '-inf')) both = { type: left.type };
    else if (left.type === 'undef' || right.type === 'undef') both = { type: 'undef' };
    else if (left.type !== 'unsure' && right.type !== 'unsure') both = { type: 'jump' };
    const continuous = both.type === 'num' && isFinite(fa) && Math.abs(fa - both.L) < 1e-6 * Math.max(1, Math.abs(fa));
    return { left, right, both, fa, continuous };
  }
  const limitFar = (ast, s) => trend([1e3, 1e4, 1e5].map((x) => evaluate(ast, s * x)));

  /* ---------- ปริพันธ์จำกัดเขต ---------- */
  function denominators(n, out) {
    if (n[0] === '/') out.push(n[2]);
    if (n[0] === '^' && !hasX(n[2]) && evaluate(n[2], 0) < 0) out.push(n[1]);
    if (n[0] !== 'num' && n[0] !== 'x') n.slice(1).forEach((c) => denominators(c, out));
    return out;
  }
  // มีจุดในช่วง [a,b] ที่ฟังก์ชันไม่นิยาม (รวมตัวส่วนเป็นศูนย์) หรือไม่
  function broken(ast, a, b) {
    const lo = Math.min(a, b), hi = Math.max(a, b), M = 1000, at = (i) => lo + (hi - lo) * i / M;
    for (let i = 0; i <= M; i++) if (!isFinite(evaluate(ast, at(i)))) return true;
    return denominators(ast, []).some((d) => {
      const g = (x) => evaluate(d, x);
      let prev = g(lo);
      for (let i = 1; i <= M; i++) {
        const now = g(at(i));
        if (now === 0 || prev === 0 || now * prev < 0) return true;
        if (i < M && Math.abs(now) <= Math.abs(prev) && Math.abs(now) <= Math.abs(g(at(i + 1)))) {
          let l = at(i - 1), r = at(i + 1);
          for (let k = 0; k < 100; k++) { const p = l + (r - l) / 3, q = r - (r - l) / 3; if (Math.abs(g(p)) < Math.abs(g(q))) r = q; else l = p; }
          if (Math.abs(g(l)) < 1e-9) return true;
        }
        prev = now;
      }
      return false;
    });
  }
  function simpson(f, a, b, n) {
    const h = (b - a) / n;
    let s = f(a) + f(b);
    for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
    return s * h / 3;
  }
  const riemann = (ast, a, b, n, where) => { const h = (b - a) / n; let s = 0; for (let i = 0; i < n; i++) s += evaluate(ast, a + h * (i + (where === 'left' ? 0 : where === 'right' ? 1 : 0.5))) * h; return s; };
  function integral(ast, a, b) {
    if (broken(ast, a, b)) return { ok: false };
    const f = (x) => evaluate(ast, x), signed = simpson(f, a, b, 4000), area = Math.abs(simpson((x) => Math.abs(f(x)), a, b, 4000));
    const m = powerSum(ast), F = m && sumIntegrate(m);
    let exactValue = null;
    if (F) { const v = sumEval(F, b) - sumEval(F, a); if (isFinite(v)) exactValue = v; }
    return { ok: true, value: exactValue === null ? signed : exactValue, numeric: signed, area, F: F || null };
  }

  /* ---------- จุดที่ความชันเป็นศูนย์ ---------- */
  function turning(ast, dAst, lo, hi) {
    const g = (x) => evaluate(dAst, x), M = 1200, out = [];
    const at = (i) => lo + (hi - lo) * (i + 0.00037) / M;
    let prevX = at(0), prev = g(prevX);
    for (let i = 1; i < M; i++) {
      const x = at(i), v = g(x);
      if (isFinite(v) && Math.abs(v) < 1e-12) continue;
      if (isFinite(v) && isFinite(prev) && v * prev < 0) {
        let l = prevX, r = x;
        for (let k = 0; k < 60; k++) { const m = (l + r) / 2; if (g(m) * g(l) > 0) l = m; else r = m; }
        let c = (l + r) / 2;
        if (Math.abs(c - Math.round(c * 1000) / 1000) < 1e-7) c = Math.round(c * 1000) / 1000;
        if (Math.abs(g(c)) < 1e-5 && isFinite(evaluate(ast, c))) out.push({ x: c, y: evaluate(ast, c), type: prev > 0 ? 'max' : 'min' });
      }
      prev = v; prevX = x;
    }
    return out;
  }

  /* ---------- ลำดับและอนุกรม ---------- */
  const term = (kind, a1, k, n) => kind === 'geo' ? a1 * Math.pow(k, n - 1) : a1 + (n - 1) * k;
  function partial(kind, a1, k, n) {
    if (kind === 'geo') return k === 1 ? n * a1 : a1 * (Math.pow(k, n) - 1) / (k - 1);
    return n * (2 * a1 + (n - 1) * k) / 2;
  }
  function behaviour(kind, a1, k) {
    if (kind === 'geo') {
      if (a1 === 0) return { seq: 0, series: 0 };
      if (Math.abs(k) < 1) return { seq: 0, series: a1 / (1 - k) };
      if (k === 1) return { seq: a1, series: null };
      return { seq: null, series: null };
    }
    if (k !== 0) return { seq: null, series: null };
    return { seq: a1, series: a1 === 0 ? 0 : null };
  }
  function detect(values) {
    if (values.length < 3) return null;
    const near = (p, q) => Math.abs(p - q) <= 1e-9 * Math.max(1, Math.abs(p), Math.abs(q));
    const d = values[1] - values[0];
    if (values.every((v, i) => !i || near(v - values[i - 1], d))) return { kind: 'ari', a1: values[0], k: d };
    if (values.every((v) => v !== 0)) { const r = values[1] / values[0]; if (values.every((v, i) => !i || near(v / values[i - 1], r))) return { kind: 'geo', a1: values[0], k: r }; }
    return null;
  }

  return { parse, evaluate, hasX, constant, fraction, fmt, numTex, tex, derive, RULES, powerSum, sumTex, sumEval, sumDerive, sumIntegrate, termTex, sorted, isFlat, tidy, limitAt, limitFar, broken, simpson, riemann, integral, turning, term, partial, behaviour, detect };
});
