/* ==========================================================
   play.js — กราฟโต้ตอบในบทเรียนภาคเรียนที่ 1 (ท้ายหัวข้อเนื้อหา)
   - seq     : เพิ่มพจน์ของลำดับ ดูว่าเข้าใกล้ค่าใด
   - series  : บวกพจน์เพิ่ม ดูผลบวกย่อย
   - limit   : บีบ x เข้าหา a จากทั้งสองข้าง
   - secant  : ลด h ให้เส้นตัดกลายเป็นเส้นสัมผัส
   - tangent : เลื่อนจุดบนกราฟ ดูความชันของเส้นสัมผัส
   - area    : เพิ่มจำนวนสี่เหลี่ยม ดูพื้นที่ใต้กราฟและระหว่างกราฟ
   ปรับค่าได้ด้วยแถบเลื่อน ปุ่ม − + หรือแตะลากบนกราฟ · ไม่ใช้ไลบรารีภายนอก ไม่เก็บและไม่ส่งข้อมูลใด ๆ
   ถ้าจะเพิ่ม/ย้ายกราฟ ให้แก้ตาราง LESSONS แล้วรัน node tools/verify-play.js
   ========================================================== */
(function (root) {
  'use strict';

  const MINUS = '−';
  function fmt(v, dp) {
    if (!isFinite(v)) return 'หาค่าไม่ได้';
    let s = v.toFixed(dp === undefined ? 4 : dp);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    if (s === '-0') s = '0';
    return s.replace('-', MINUS);
  }
  const range = (from, to, step) => { const a = []; for (let i = 0; from + i * step <= to + 1e-9; i++) a.push(Math.round((from + i * step) * 1000) / 1000); return a; };
  const nearest = (list, v) => list.reduce((best, x, i) => Math.abs(x - v) < Math.abs(list[best] - v) ? i : best, 0);

  /* ---------- ตัวช่วยวาด ---------- */
  // ขนาดกระดานวาด: จอแคบใช้กระดานแคบลง ตัวอักษรในกราฟจะได้ไม่เล็กเกินไป
  let W = 520, H = 300;
  const PL = 46, PR = 16, PT = 14, PB = 28;
  const setBoard = (narrow) => { W = narrow ? 360 : 520; H = narrow ? 290 : 300; };
  function niceStep(span) { const raw = span / 6, p = Math.pow(10, Math.floor(Math.log10(raw))); return [1, 2, 5, 10].map((k) => k * p).find((s) => s >= raw); }
  function frame(x0, x1, y0, y1, uid, opt) {
    opt = opt || {};
    const X = (x) => PL + (x - x0) / (x1 - x0) * (W - PL - PR), Y = (y) => H - PB - (y - y0) / (y1 - y0) * (H - PT - PB);
    const n = (v) => Number(v.toFixed(2));
    const line = (a, b, c, d, cls) => '<line class="' + cls + '" x1="' + n(X(a)) + '" y1="' + n(Y(b)) + '" x2="' + n(X(c)) + '" y2="' + n(Y(d)) + '"/>';
    const text = (px, py, s, cls, anchor) => '<text class="' + cls + '" x="' + n(px) + '" y="' + n(py) + '" text-anchor="' + (anchor || 'middle') + '">' + s + '</text>';
    const ys = opt.yStep || niceStep(y1 - y0), xs = opt.xStep || Math.max(opt.intX ? 1 : 0, niceStep(x1 - x0));
    const ax = Math.min(Math.max(0, x0), x1), ay = Math.min(Math.max(0, y0), y1);
    let s = '<defs><clipPath id="' + uid + '"><rect x="' + PL + '" y="' + PT + '" width="' + (W - PL - PR) + '" height="' + (H - PT - PB) + '"/></clipPath></defs>';
    for (let k = Math.ceil(y0 / ys - 1e-9); k * ys <= y1 + 1e-9; k++) s += line(x0, k * ys, x1, k * ys, 'bar-grid') + text(PL - 6, Y(k * ys) + 4, fmt(k * ys, 2), 'dp-tick', 'end');
    for (let k = Math.ceil(x0 / xs - 1e-9); k * xs <= x1 + 1e-9; k++) if (!opt.intX || k > 0) s += text(X(k * xs), H - PB + 17, fmt(k * xs, 2), 'dp-tick');
    s += line(x0, ay, x1, ay, 'dp-axis') + line(ax, y0, ax, y1, 'dp-axis');
    return {
      X, Y, line, text, base: s,
      clip: (inner) => '<g clip-path="url(#' + uid + ')">' + inner + '</g>',
      curve(f, from, to, cls) {
        let d = '';
        for (let i = 0; i <= 160; i++) { const x = from + (to - from) * i / 160, y = Math.max(y0 - (y1 - y0), Math.min(y1 + (y1 - y0), f(x))); d += (i ? 'L' : 'M') + n(X(x)) + ' ' + n(Y(y)); }
        return '<path class="' + (cls || 'func-curve') + '" d="' + d + '"/>';
      },
      dot: (x, y, cls, r) => '<circle class="' + cls + '" cx="' + n(X(x)) + '" cy="' + n(Y(y)) + '" r="' + (r || 5.5) + '"/>',
      rect(xa, xb, ya, yb, cls) { return '<rect class="' + cls + '" x="' + n(X(xa)) + '" y="' + n(Y(Math.max(ya, yb))) + '" width="' + n(X(xb) - X(xa)) + '" height="' + n(Math.abs(Y(ya) - Y(yb))) + '"/>'; }
    };
  }

  /* ---------- 1) ลำดับ และ 2) อนุกรม ---------- */
  const partial = (term, n) => { let s = 0; for (let k = 1; k <= n; k++) s += term(k); return s; };
  function discrete(isSeries) {
    return {
      values: (p) => range(1, p.maxN || 30, 1),
      start: () => 2,
      control: isSeries ? 'จำนวนพจน์ที่บวก' : 'จำนวนพจน์ที่แสดง',
      valueAt: (p, n) => isSeries ? partial(p.term, n) : p.term(n),
      draw(p, n, mode, uid) {
        const v = []; for (let k = 1; k <= n; k++) v.push(this.valueAt(p, k));
        const maxN = p.maxN || 30;
        let lo = p.y ? p.y[0] : Math.min(0, Math.min.apply(null, v)), hi = p.y ? p.y[1] : Math.max(1, Math.max.apply(null, v)) * 1.1;
        const g = frame(0, maxN + 1, lo, hi, uid, { intX: true, xStep: maxN > 40 ? 10 : maxN > 15 ? 5 : 1 });
        let s = '';
        if (p.L !== null) s += g.line(0, p.L, maxN + 1, p.L, 'seq-limit') + g.text(W - PR - 4, g.Y(p.L) - 6, 'เส้นประ y = ' + p.Ltext, 'seq-limit-t', 'end');
        v.forEach((y, i) => {
          const k = i + 1, now = k === n ? ' now' : '';
          if (isSeries) { const w = Math.min(0.7, 16 / maxN + 0.35); s += g.rect(k - w / 2, k + w / 2, 0, y, 'lp-bar' + now); }
          else s += g.dot(k, y, 'lp-dot' + now, now ? 7 : 4.5);
        });
        return g.base + g.clip(s);
      },
      read(p, n) {
        const v = this.valueAt(p, n);
        const head = isSeries
          ? 'บวก <b>' + n + '</b> พจน์ · พจน์ล่าสุด ' + fmt(p.term(n), 6) + ' · ผลบวกย่อย S<sub>' + n + '</sub> = <b>' + fmt(v, 6) + '</b>'
          : 'พจน์ที่ <b>' + n + '</b> คือ a<sub>' + n + '</sub> = <b>' + fmt(v, 6) + '</b>';
        return head + (p.L !== null ? '<br>ห่างจาก ' + p.Ltext + ' อยู่ ' + fmt(Math.abs(v - p.L), 6) : '');
      },
      fromX: (p, px) => (px - PL) / (W - PL - PR) * ((p.maxN || 30) + 1)
    };
  }

  /* ---------- 3) ลิมิต: บีบระยะห่าง d รอบจุด a ---------- */
  const GAPS = [1, 0.5, 0.2, 0.1, 0.05, 0.01, 0.005, 0.001];
  const limit = {
    values: () => GAPS,
    start: () => 0,
    control: 'ระยะห่างของ x จากจุด a (เลื่อนไปขวาเพื่อเข้าใกล้)',
    sides: (p, d) => ({ xl: p.a - d, xr: p.a + d, yl: p.left(p.a - d), yr: p.right(p.a + d) }),
    draw(p, d, mode, uid) {
      const g = frame(p.x[0], p.x[1], p.y[0], p.y[1], uid), s0 = this.sides(p, d);
      let s = g.curve(p.left, p.x[0], p.a - 1e-9) + g.curve(p.right, p.a + 1e-9, p.x[1]);
      s += g.line(p.a, p.y[0], p.a, p.y[1], 'func-guide');
      [[s0.xl, s0.yl, 'lp-dot'], [s0.xr, s0.yr, 'lp-dot alt']].forEach((q) => {
        s += g.line(q[0], 0, q[0], q[1], 'lp-drop') + g.line(q[0], q[1], p.x[0], q[1], 'lp-drop') + g.dot(q[0], q[1], q[2], 7);
      });
      const L = p.left(p.a - 1e-9), R = p.right(p.a + 1e-9), same = Math.abs(L - R) < 1e-6;
      const open = (y) => g.dot(p.a, y, 'func-pt-open', 5.6);
      if (p.fa === null) { s += open(L); if (!same) s += open(R); }
      else { if (Math.abs(p.fa - L) > 1e-6) s += open(L); if (!same && Math.abs(p.fa - R) > 1e-6) s += open(R); s += g.dot(p.a, p.fa, 'func-pt-closed', 5.6); }
      return g.base + g.clip(s);
    },
    read(p, d) {
      const s = this.sides(p, d);
      return '<span class="lp-c1">ทางซ้าย x = ' + fmt(s.xl, 3) + ' → f(x) = <b>' + fmt(s.yl, 6) + '</b></span><br>' +
        '<span class="lp-c2">ทางขวา x = ' + fmt(s.xr, 3) + ' → f(x) = <b>' + fmt(s.yr, 6) + '</b></span>';
    },
    fromX: (p, px) => Math.abs(p.x[0] + (px - PL) / (W - PL - PR) * (p.x[1] - p.x[0]) - p.a),
    pick: (list, v) => nearest(list, v)
  };

  /* ---------- 4) เส้นตัด → เส้นสัมผัส ---------- */
  const HS = [2, 1.5, 1, 0.5, 0.25, 0.1, 0.05, 0.01, 0.001];
  const secant = {
    values: () => HS,
    start: () => 0,
    control: 'ขนาดของ h (เลื่อนไปขวาเพื่อลด h)',
    modes: [['right', 'h เป็นบวก (จุด Q อยู่ขวา)'], ['left', 'h เป็นลบ (จุด Q อยู่ซ้าย)']],
    slope: (p, h) => (p.f(p.a + h) - p.f(p.a)) / h,
    draw(p, size, mode, uid) {
      const h = mode === 'left' ? -size : size, g = frame(p.x[0], p.x[1], p.y[0], p.y[1], uid);
      const a = p.a, ya = p.f(a), through = (m, cls) => g.line(p.x[0], ya + m * (p.x[0] - a), p.x[1], ya + m * (p.x[1] - a), cls);
      let s = g.curve(p.f, p.x[0], p.x[1]) + through(p.df(a), 'lp-tan-ghost') + through(this.slope(p, h), 'lp-tan');
      s += g.dot(a, ya, 'lp-dot', 7) + g.dot(a + h, p.f(a + h), 'lp-dot alt', 7);
      s += g.text(g.X(a) - 12, g.Y(ya) - 8, 'P', 'func-pt-t', 'end') + g.text(g.X(a + h) - 12, g.Y(p.f(a + h)) - 8, 'Q', 'func-pt-t', 'end');
      return g.base + g.clip(s);
    },
    read(p, size, mode) {
      const h = mode === 'left' ? -size : size;
      return 'h = <b>' + fmt(h, 3) + '</b> · P(' + fmt(p.a) + ', ' + fmt(p.f(p.a)) + ') และ Q(' + fmt(p.a + h, 3) + ', ' + fmt(p.f(p.a + h), 6) + ')<br>' +
        'ความชันเส้นตัด (f(a+h) − f(a))/h = <b class="lp-c2">' + fmt(this.slope(p, h), 6) + '</b>';
    },
    fromX: (p, px) => Math.abs(p.x[0] + (px - PL) / (W - PL - PR) * (p.x[1] - p.x[0]) - p.a),
    pick: (list, v) => nearest(list, v)
  };

  /* ---------- 5) เลื่อนจุดดูเส้นสัมผัส ---------- */
  const lineEq = (m, c) => {
    const mx = Math.abs(m) < 1e-9 ? '' : (Math.abs(m - 1) < 1e-9 ? 'x' : Math.abs(m + 1) < 1e-9 ? MINUS + 'x' : fmt(m) + 'x');
    if (!mx) return 'y = ' + fmt(c);
    return 'y = ' + mx + (Math.abs(c) < 1e-9 ? '' : (c > 0 ? ' + ' : ' ' + MINUS + ' ') + fmt(Math.abs(c)));
  };
  const tangent = {
    values: (p) => range(p.move[0], p.move[1], p.step || 0.25),
    start: (p) => nearest(tangent.values(p), p.at),
    control: 'ตำแหน่ง x ของจุดสัมผัส',
    info(p, a) { const y = p.f(a), m = p.df(a); return { y, m, c: y - m * a }; },
    draw(p, a, mode, uid) {
      const g = frame(p.x[0], p.x[1], p.y[0], p.y[1], uid), v = this.info(p, a);
      const sign = Math.abs(v.m) < 1e-9 ? 'zero' : v.m > 0 ? 'up' : 'down';
      let s = g.curve(p.f, p.x[0], p.x[1]) + g.line(p.x[0], v.m * p.x[0] + v.c, p.x[1], v.m * p.x[1] + v.c, 'lp-tan' + (p.show === 'sign' || p.show === 'extreme' ? ' ' + sign : ''));
      return g.base + g.clip(s + g.dot(a, v.y, 'lp-dot alt', 8));
    },
    read(p, a) {
      const v = this.info(p, a), flat = Math.abs(v.m) < 1e-9;
      let s = 'ที่ x = <b>' + fmt(a) + '</b> · f(x) = ' + fmt(v.y) + ' · ความชัน f′(x) = <b class="lp-c2">' + fmt(v.m) + '</b><br>';
      if (p.show === 'equation') s += 'สมการเส้นสัมผัส: <b>' + lineEq(v.m, v.c) + '</b>';
      else if (p.show === 'sign') s += flat ? 'f′(x) = 0 เส้นสัมผัสอยู่ในแนวนอน' : v.m > 0 ? 'f′(x) > 0 กราฟตรงนี้กำลัง <b>เพิ่ม</b> ↗' : 'f′(x) < 0 กราฟตรงนี้กำลัง <b>ลด</b> ↘';
      else if (p.show === 'extreme') s += !flat ? 'เส้นสัมผัสยังเอียง ลองเลื่อนหาจุดที่ความชันเป็น 0' : 'f′(x) = 0 และ f″(x) = ' + fmt(p.d2(a)) + (p.d2(a) < 0 ? ' < 0 จึงเป็น <b>จุดสูงสุดสัมพัทธ์</b> ⛰️' : p.d2(a) > 0 ? ' > 0 จึงเป็น <b>จุดต่ำสุดสัมพัทธ์</b> 🥣' : ' ต้องตรวจเครื่องหมายของ f′ สองข้าง');
      else s += 'f(x) คือความสูงของจุด ส่วน f′(x) คือความเอียงของเส้น';
      return s;
    },
    fromX: (p, px) => p.x[0] + (px - PL) / (W - PL - PR) * (p.x[1] - p.x[0]),
    pick: (list, v) => nearest(list, v)
  };

  /* ---------- 6) พื้นที่ใต้กราฟ / ระหว่างกราฟ ---------- */
  const NS = [1, 2, 4, 5, 8, 10, 20, 50, 100, 200];
  const area = {
    values: () => NS,
    start: () => 2,
    control: 'จำนวนรูปสี่เหลี่ยมผืนผ้า',
    modes: [['mid', 'ใช้จุดกึ่งกลาง'], ['leftp', 'ใช้ปลายซ้าย'], ['rightp', 'ใช้ปลายขวา']],
    sum(p, n, mode) {
      const g = p.g || (() => 0), w = (p.b - p.a) / n, at = mode === 'leftp' ? 0 : mode === 'rightp' ? 1 : 0.5;
      let s = 0; for (let i = 0; i < n; i++) { const x = p.a + (i + at) * w; s += (p.f(x) - g(x)) * w; }
      return s;
    },
    draw(p, n, mode, uid) {
      const g = frame(p.x[0], p.x[1], p.y[0], p.y[1], uid), low = p.g || (() => 0), w = (p.b - p.a) / n, at = mode === 'leftp' ? 0 : mode === 'rightp' ? 1 : 0.5;
      let s = '';
      for (let i = 0; i < n; i++) { const x = p.a + i * w, xs = x + at * w; s += g.rect(x, x + w, low(xs), p.f(xs), 'lp-rect' + (p.f(xs) < low(xs) ? ' neg' : '') + (n > 50 ? ' thin' : '')); }
      s += g.curve(p.f, p.x[0], p.x[1]);
      if (p.g) s += g.curve(p.g, p.x[0], p.x[1], 'func-curve func-c2');
      s += g.line(p.a, p.y[0], p.a, p.y[1], 'func-guide') + g.line(p.b, p.y[0], p.b, p.y[1], 'func-guide');
      return g.base + g.clip(s);
    },
    read(p, n, mode) {
      const s = this.sum(p, n, mode);
      return 'ใช้ <b>' + n + '</b> รูป กว้างรูปละ ' + fmt((p.b - p.a) / n, 4) + ' · ช่วง [' + fmt(p.a) + ', ' + fmt(p.b) + ']<br>' +
        'ผลรวม (ความสูง × ความกว้าง) ≈ <b class="lp-c2">' + fmt(s, 5) + '</b>';
    },
    fromX: null
  };

  const KINDS = { seq: discrete(false), series: discrete(true), limit, secant, tangent, area };

  /* ---------- ตัวอย่างที่ใช้ซ้ำ ---------- */
  const sq = (x) => x * x;
  const cubic = { f: (x) => x * x * x - 3 * x, df: (x) => 3 * x * x - 3, d2: (x) => 6 * x, x: [-2.6, 2.6], y: [-6, 6], move: [-2, 2] };
  const parab = { f: sq, df: (x) => 2 * x, d2: () => 2, x: [-3, 3], y: [-2, 9], move: [-2.5, 2.5] };
  const hill = { f: (x) => 4 * x - x * x, df: (x) => 4 - 2 * x, d2: () => -2, x: [-1, 5], y: [-4, 6], move: [0, 4] };
  const wave = { f: (x) => x * x * x / 3 - x, df: (x) => x * x - 1, d2: (x) => 2 * x, x: [-2.4, 2.4], y: [-2.4, 2.4], move: [-2, 2] };
  const bowl = { f: (x) => x * x / 2, df: (x) => x, d2: () => 1, x: [-3, 3], y: [-3, 5], move: [-2.5, 2.5] };
  const use = (base, extra) => Object.assign({}, base, extra);
  const hole = (x) => x + 1;
  const SEC_PARAB = { name: 'f(x) = x² ที่ x = 1', f: sq, df: (x) => 2 * x, a: 1, x: [-1.5, 3.5], y: [-2, 11], think: 'ลด h ลงเรื่อย ๆ ความชันเส้นตัดเข้าใกล้เลขอะไร ลองทั้ง h บวกและลบ', answer: 'ความชันเส้นตัด = 2 + h เข้าใกล้ 2 ทั้งสองข้าง ความชันเส้นสัมผัสที่ x = 1 จึงเท่ากับ 2' };

  /* ---------- กราฟของแต่ละคาบ ---------- */
  const LESSONS = {
    406: { kind: 'seq', title: 'เพิ่มพจน์ แล้วดูว่าเข้าใกล้ค่าใด', presets: [
      { name: 'aₙ = 1/n', term: (n) => 1 / n, L: 0, Ltext: '0', y: [-0.1, 1.1], think: 'พจน์จะเท่ากับ 0 ได้หรือไม่', answer: 'พจน์เข้าใกล้ 0 เท่าที่ต้องการ แต่ไม่มีพจน์ใดเท่ากับ 0 ลิมิตจึงเป็น 0' },
      { name: 'aₙ = (3n+1)/(n+4)', term: (n) => (3 * n + 1) / (n + 4), L: 3, Ltext: '3', y: [0, 3.4], maxN: 100, think: 'เมื่อ n ถึง 100 พจน์ห่างจาก 3 เท่าใด', answer: 'หารเศษและส่วนด้วย n ได้ (3 + 1/n)/(1 + 4/n) ลิมิตเท่ากับ 3' },
      { name: 'aₙ = (−1)ⁿ/n', term: (n) => Math.pow(-1, n) / n, L: 0, Ltext: '0', y: [-1.1, 0.7], think: 'พจน์สลับบวกลบ แล้วยังมีลิมิตได้ไหม', answer: 'มีได้ เพราะขนาดของพจน์เล็กลงเข้าหา 0 ทั้งสองข้าง' }
    ] },
    407: { kind: 'seq', title: 'ลู่เข้าหรือลู่ออก ลองเพิ่มพจน์ดู', presets: [
      { name: 'n/(n+1)', term: (n) => n / (n + 1), L: 1, Ltext: '1', y: [0, 1.2], think: 'ลำดับนี้ลู่เข้าหรือลู่ออก', answer: 'ลู่เข้า มีลิมิตเป็น 1' },
      { name: '(−1)ⁿ', term: (n) => Math.pow(-1, n), L: null, y: [-1.5, 1.5], think: 'มีค่าใดค่าเดียวที่พจน์เข้าใกล้หรือไม่', answer: 'ลู่ออก เพราะพจน์สลับระหว่าง −1 กับ 1 ไม่เข้าหาค่าเดียว' },
      { name: 'n²/(n+1)', term: (n) => n * n / (n + 1), L: null, think: 'สังเกตแกนตั้งเมื่อเพิ่ม n', answer: 'ลู่ออก ค่าของพจน์โตขึ้นโดยไม่จำกัด' },
      { name: '(0.8)ⁿ', term: (n) => Math.pow(0.8, n), L: 0, Ltext: '0', y: [-0.1, 1], think: '|r| < 1 ทำให้ rⁿ เป็นอย่างไร', answer: 'ลู่เข้า ลิมิตเป็น 0' },
      { name: '(1.2)ⁿ', term: (n) => Math.pow(1.2, n), L: null, think: 'ฐานมากกว่า 1 เพียงนิดเดียว จะโตแค่ไหน', answer: 'ลู่ออก โตขึ้นโดยไม่จำกัด' }
    ] },
    408: { kind: 'series', title: 'บวกทีละพจน์ ดูผลบวกย่อยโตขึ้น', presets: [
      { name: '2 + 4 + 6 + …', term: (n) => 2 * n, L: null, maxN: 15, think: 'ลองเดาผลบวก 10 พจน์ก่อนเลื่อนไปดู', answer: 'ผลบวก n พจน์แรกของอนุกรมนี้คือ n(n + 1)' },
      { name: '1 + 3 + 5 + …', term: (n) => 2 * n - 1, L: null, maxN: 15, think: 'ผลบวกที่ได้เป็นจำนวนแบบใด', answer: 'ผลบวก n พจน์แรกคือ n²' }
    ] },
    414: { kind: 'series', title: 'บวกไปเรื่อย ๆ ผลบวกย่อยหยุดที่ใดหรือไม่', presets: [
      { name: '½ + ¼ + ⅛ + …', term: (n) => Math.pow(0.5, n), L: 1, Ltext: '1', y: [0, 1.2], maxN: 20, think: 'ผลบวกย่อยเกิน 1 ได้ไหม', answer: 'ผลบวกย่อยเข้าใกล้ 1 อนุกรมจึงลู่เข้า มีผลบวกเป็น 1' },
      { name: '1 + ½ + ⅓ + …', term: (n) => 1 / n, L: null, y: [0, 6], maxN: 100, think: 'พจน์เล็กลงเรื่อย ๆ แล้วผลบวกย่อยหยุดโตหรือไม่', answer: 'ไม่หยุด อนุกรมนี้ลู่ออก แม้จะโตช้ามาก พจน์เล็กลงจึงยังไม่พอให้ลู่เข้า' },
      { name: '1 − 1 + 1 − …', term: (n) => n % 2 ? 1 : -1, L: null, y: [-0.4, 1.6], maxN: 20, think: 'ผลบวกย่อยเข้าใกล้ค่าเดียวหรือไม่', answer: 'ผลบวกย่อยสลับ 1 กับ 0 อนุกรมจึงลู่ออก' }
    ] },
    415: { kind: 'series', title: 'อนุกรมเรขาคณิตอนันต์ กับค่าของ r', presets: [
      { name: '6 + 2 + ⅔ + …', term: (n) => 6 * Math.pow(1 / 3, n - 1), L: 9, Ltext: '9', y: [0, 10], maxN: 15, think: 'r เท่าใด และผลบวกย่อยเข้าใกล้อะไร', answer: 'r = ⅓ ผลบวก = 6 ÷ (1 − ⅓) = 9' },
      { name: '1 − ½ + ¼ − …', term: (n) => Math.pow(-0.5, n - 1), L: 2 / 3, Ltext: '⅔', y: [0, 1.2], maxN: 15, think: 'r ติดลบ ผลบวกย่อยเข้าหาเส้นประแบบใด', answer: 'r = −½ ผลบวกย่อยแกว่งแคบลงเข้าหา 1 ÷ (1 + ½) = ⅔' },
      { name: '1 + 2 + 4 + …', term: (n) => Math.pow(2, n - 1), L: null, maxN: 12, think: 'ใช้สูตร a₁/(1 − r) ได้หรือไม่', answer: 'ใช้ไม่ได้ เพราะ r = 2 และ |r| ≥ 1 อนุกรมลู่ออก' }
    ] },
    501: { kind: 'limit', title: 'บีบ x เข้าหา a แล้วดูค่า f(x)', presets: [
      { name: '(x² − 1)/(x − 1) ที่ a = 1', a: 1, left: hole, right: hole, fa: null, x: [-0.5, 2.5], y: [-0.5, 4], think: 'ที่ x = 1 หาค่าไม่ได้ แล้ว f(x) ใกล้ ๆ เข้าใกล้อะไร', answer: 'ทั้งสองข้างเข้าใกล้ 2 ลิมิตจึงเท่ากับ 2 แม้ f(1) หาค่าไม่ได้' },
      { name: '2x + 1 ที่ a = 2', a: 2, left: (x) => 2 * x + 1, right: (x) => 2 * x + 1, fa: 5, x: [0.5, 3.5], y: [0, 8], think: 'ลิมิตกับ f(2) เท่ากันหรือไม่', answer: 'ลิมิตเท่ากับ 5 และ f(2) = 5 เท่ากัน' }
    ] },
    502: { kind: 'limit', title: 'อ่านลิมิตจากกราฟ: จุดทึบกับจุดโปร่ง', presets: [
      { name: 'จุดทึบอยู่นอกเส้น', a: 2, left: hole, right: hole, fa: 1, x: [0, 4], y: [0, 5], think: 'ลิมิตคือความสูงของจุดทึบหรือของจุดโปร่ง', answer: 'ลิมิตเท่ากับ 3 (ความสูงที่กราฟเข้าใกล้) ส่วน f(2) = 1' },
      { name: 'กราฟกระโดด', a: 2, left: (x) => x, right: (x) => x + 1.5, fa: 2, x: [0, 4], y: [0, 6], think: 'สองข้างเข้าใกล้ค่าเดียวกันหรือไม่', answer: 'ซ้ายเข้าใกล้ 2 ขวาเข้าใกล้ 3.5 จึงไม่มีลิมิต แม้ f(2) = 2' }
    ] },
    507: { kind: 'limit', title: 'ลิมิตทางซ้ายและทางขวา', presets: [
      { name: '|x|/x ที่ a = 0', a: 0, left: () => -1, right: () => 1, fa: null, x: [-2, 2], y: [-2, 2], think: 'ลิมิตซ้ายและขวาเป็นเท่าใด', answer: 'ซ้ายเป็น −1 ขวาเป็น 1 ไม่เท่ากัน จึงไม่มีลิมิตที่ 0' },
      { name: '|x| ที่ a = 0', a: 0, left: (x) => -x, right: (x) => x, fa: 0, x: [-2, 2], y: [-0.5, 2.2], think: 'กราฟหักมุม แล้วมีลิมิตไหม', answer: 'ทั้งสองข้างเข้าใกล้ 0 จึงมีลิมิตเป็น 0' },
      { name: 'ฟังก์ชันสองท่อนที่ a = 1', a: 1, left: (x) => x * x, right: (x) => 3 - x, fa: 2, x: [-1, 3], y: [-0.5, 4], think: 'ท่อนซ้ายคือ x² ท่อนขวาคือ 3 − x', answer: 'ซ้ายเข้าใกล้ 1 ขวาเข้าใกล้ 2 จึงไม่มีลิมิตที่ 1' }
    ] },
    509: { kind: 'limit', title: 'ต่อเนื่องหรือขาดตอน', presets: [
      { name: 'f(x) = x² ที่ a = 1', a: 1, left: sq, right: sq, fa: 1, x: [-1, 3], y: [-1, 6], think: 'ตรวจ 3 เงื่อนไขของความต่อเนื่อง', answer: 'f(1) = 1 มีลิมิตเป็น 1 และเท่ากัน จึงต่อเนื่อง' },
      { name: 'มีรู', a: 2, left: (x) => x + 2, right: (x) => x + 2, fa: null, x: [0, 4], y: [0, 7], think: 'เงื่อนไขข้อใดไม่เป็นจริง', answer: 'มีลิมิตเป็น 4 แต่ f(2) ไม่นิยาม จึงไม่ต่อเนื่อง' },
      { name: 'จุดหลุดจากเส้น', a: 2, left: (x) => x + 2, right: (x) => x + 2, fa: 1.5, x: [0, 4], y: [0, 7], think: 'มีทั้ง f(2) และลิมิต แล้วขาดอะไร', answer: 'ลิมิตเป็น 4 แต่ f(2) = 1.5 ไม่เท่ากัน จึงไม่ต่อเนื่อง' },
      { name: 'กระโดด', a: 2, left: (x) => x, right: (x) => x + 2, fa: 2, x: [0, 4], y: [0, 7], think: 'มีลิมิตหรือไม่', answer: 'ซ้ายและขวาไม่เท่ากัน ไม่มีลิมิต จึงไม่ต่อเนื่อง' }
    ] },
    511: { kind: 'secant', title: 'จากอัตราเฉลี่ยสู่อัตราขณะหนึ่ง', presets: [
      SEC_PARAB,
      { name: 'ระยะทาง s = 5t² ที่ t = 1', f: (t) => 5 * t * t, df: (t) => 10 * t, a: 1, x: [-1.5, 3.2], y: [-5, 48], think: 'ความเร็วเฉลี่ยช่วงสั้นลงเรื่อย ๆ เข้าใกล้เท่าใด', answer: 'ความเร็วเฉลี่ย = 10 + 5h เข้าใกล้ 10 คือความเร็วขณะ t = 1' }
    ] },
    512: { kind: 'secant', title: 'เส้นตัดหมุนเข้าหาเส้นสัมผัส', presets: [
      SEC_PARAB,
      { name: 'f(x) = x³ ที่ x = 1', f: (x) => x * x * x, df: (x) => 3 * x * x, a: 1, x: [-1.5, 3.2], y: [-8, 30], think: 'ความชันเส้นตัดเข้าใกล้เลขอะไร', answer: 'ความชันเส้นตัด = 3 + 3h + h² เข้าใกล้ 3' }
    ] },
    513: { kind: 'tangent', title: 'f(a) กับ f′(a) ต่างกันอย่างไร', presets: [
      use(parab, { name: 'f(x) = x²', at: 1.5, think: 'เทียบ f′(x) กับ x หลาย ๆ จุด เห็นแบบรูปอะไร', answer: 'ความชันเป็นสองเท่าของ x เสมอ คือ f′(x) = 2x' }),
      use(cubic, { name: 'f(x) = x³ − 3x', at: 1.5, think: 'จุดใดบ้างที่ f(x) = 0 แต่ f′(x) ไม่เป็น 0', answer: 'ที่ x = 0 มี f(0) = 0 แต่ f′(0) = −3 ความสูงกับความชันเป็นคนละค่า' })
    ] },
    519: { kind: 'tangent', title: 'เลื่อนจุดสัมผัส ดูสมการเส้นสัมผัส', presets: [
      use(bowl, { name: 'y = x²/2', at: 1, show: 'equation', think: 'หาจุดที่เส้นสัมผัสมีความชัน −2', answer: 'y′ = x ตั้ง x = −2 ได้จุด (−2, 2) สมการคือ y = −2x − 2' }),
      use(hill, { name: 'y = 4x − x²', at: 1, show: 'equation', think: 'เส้นสัมผัสแนวนอนอยู่ที่ใด', answer: 'ตั้ง 4 − 2x = 0 ได้ x = 2 สมการคือ y = 4' })
    ] },
    520: { kind: 'tangent', title: 'เครื่องหมายของ f′(x) กับกราฟเพิ่มหรือลด', presets: [
      use(wave, { name: 'f(x) = x³/3 − x', at: -2, show: 'sign', think: 'ช่วงใดที่กราฟลด', answer: 'กราฟลดเมื่อ −1 < x < 1 และเพิ่มเมื่อ x < −1 หรือ x > 1' }),
      use(hill, { name: 'f(x) = 4x − x²', at: 0, show: 'sign', think: 'กราฟเปลี่ยนจากเพิ่มเป็นลดที่ใด', answer: 'ที่ x = 2' })
    ] },
    521: { kind: 'tangent', title: 'ตามล่าจุดสูงสุดและต่ำสุด', presets: [
      use(wave, { name: 'f(x) = x³/3 − x', at: -2, show: 'extreme', think: 'มีจุดที่ความชันเป็น 0 กี่จุด', answer: 'สองจุด: x = −1 สูงสุดสัมพัทธ์ (ค่า ⅔) และ x = 1 ต่ำสุดสัมพัทธ์ (ค่า −⅔)' }),
      use(hill, { name: 'f(x) = 4x − x²', at: 0.5, show: 'extreme', think: 'ค่าสูงสุดคือเท่าใด', answer: 'x = 2 ให้ค่าสูงสุด 4' })
    ] },
    527: { kind: 'area', title: 'ผลรวมสี่เหลี่ยมเข้าใกล้ปริพันธ์จำกัดเขต', presets: [
      { name: '∫ x² dx จาก 0 ถึง 2', f: sq, a: 0, b: 2, exact: 8 / 3, x: [-0.3, 2.4], y: [-0.5, 5.5], think: 'เพิ่มจำนวนรูป ผลรวมเข้าใกล้เลขอะไร', answer: '[x³/3] จาก 0 ถึง 2 = 8/3 ≈ 2.6667' },
      { name: '∫ (x − 1) dx จาก 0 ถึง 3', f: (x) => x - 1, a: 0, b: 3, exact: 1.5, x: [-0.3, 3.4], y: [-1.5, 2.5], think: 'ส่วนใต้แกน x มีผลต่อผลรวมอย่างไร', answer: 'ส่วนใต้แกนนับเป็นลบ: −0.5 + 2 = 1.5' }
    ] },
    529: { kind: 'area', title: 'พื้นที่ใต้กราฟด้วยสี่เหลี่ยมผืนผ้า', presets: [
      { name: 'y = 4 − x² บน [−2, 2]', f: (x) => 4 - x * x, a: -2, b: 2, exact: 32 / 3, x: [-2.6, 2.6], y: [-1, 4.6], think: 'พื้นที่เข้าใกล้เลขอะไร', answer: '∫ (4 − x²) dx = 32/3 ≈ 10.6667 ตารางหน่วย' },
      { name: 'y = 2x + 1 บน [0, 3]', f: (x) => 2 * x + 1, a: 0, b: 3, exact: 12, x: [-0.4, 3.5], y: [-0.5, 8], think: 'ลองใช้จุดกึ่งกลางกับปลายซ้าย ต่างกันอย่างไร', answer: 'พื้นที่ = 12 ตารางหน่วย เส้นตรงใช้จุดกึ่งกลางได้ค่าพอดี' },
      { name: 'y = x² − 4 บน [0, 2]', f: (x) => x * x - 4, a: 0, b: 2, exact: -16 / 3, x: [-0.4, 2.5], y: [-4.8, 1.5], think: 'ผลรวมติดลบ แล้วพื้นที่เป็นเท่าใด', answer: 'ปริพันธ์ = −16/3 แต่พื้นที่ต้องเป็นบวก คือ 16/3 ตารางหน่วย' }
    ] },
    530: { kind: 'area', title: 'พื้นที่ระหว่างเส้นโค้งสองเส้น', presets: [
      { name: 'y = x กับ y = x² บน [0, 1]', f: (x) => x, g: sq, a: 0, b: 1, exact: 1 / 6, x: [-0.3, 1.4], y: [-0.2, 1.4], think: 'สี่เหลี่ยมแต่ละรูปสูงเท่ากับอะไร', answer: 'สูง = เส้นบน − เส้นล่าง ได้พื้นที่ ∫ (x − x²) dx = 1/6' },
      { name: 'y = x + 2 กับ y = x² บน [−1, 2]', f: (x) => x + 2, g: sq, a: -1, b: 2, exact: 4.5, x: [-1.8, 2.7], y: [-0.5, 5], think: 'ขอบเขต −1 และ 2 มาจากไหน', answer: 'มาจากจุดตัด x² = x + 2 พื้นที่ = 4.5 ตารางหน่วย' }
    ] }
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = { KINDS, LESSONS, fmt, lineEq, setBoard, board: () => ({ W, H }) }; return; }

  const DS = root.DS;
  function mount(host, conf) {
    const kind = KINDS[conf.kind];
    let preset = 0, mode = kind.modes ? kind.modes[0][0] : '', idx = 0, list = [];
    const chips = (items, attr) => items.map((it, i) => '<button type="button" class="lp-chip" data-' + attr + '="' + i + '">' + it + '</button>').join('');
    host.innerHTML =
      '<div class="lp-chips" role="group" aria-label="เลือกตัวอย่าง">' + chips(conf.presets.map((p) => p.name), 'p') + '</div>' +
      (kind.modes ? '<div class="lp-chips small" role="group" aria-label="เลือกวิธี">' + chips(kind.modes.map((m) => m[1]), 'm') + '</div>' : '') +
      '<p class="lp-think"></p>' +
      '<svg class="lp-svg' + (kind.fromX ? ' drag' : '') + '" role="img"></svg>' +
      '<div class="lp-ctl"><button type="button" class="lp-step" data-s="-1" aria-label="ถอยหนึ่งขั้น">−</button><input type="range" class="lp-range" min="0" step="1" aria-label="' + kind.control + '"><button type="button" class="lp-step" data-s="1" aria-label="ไปหนึ่งขั้น">+</button></div>' +
      '<div class="lp-hint">' + kind.control + (kind.fromX ? ' · แตะลากบนกราฟได้' : '') + '</div>' +
      '<p class="lp-read"></p>' +
      '<details class="lp-answer"><summary>💡 คิดแล้ว ดูข้อสรุป</summary><p></p></details>';
    const $ = (s) => host.querySelector(s), svg = $('.lp-svg'), slider = $('.lp-range'), read = $('.lp-read');
    const P = () => conf.presets[preset];
    function paint() {
      const v = list[idx];
      setBoard(host.clientWidth > 0 && host.clientWidth < 460);
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      svg.innerHTML = kind.draw(P(), v, mode, 'lp-clip');
      read.innerHTML = kind.read(P(), v, mode);
      slider.value = idx;
      const plain = read.textContent;
      slider.setAttribute('aria-valuetext', plain);
      svg.setAttribute('aria-label', 'กราฟ ' + P().name + ' · ' + plain);
    }
    function choose(i) {
      preset = i; list = kind.values(P()); idx = kind.start(P()); slider.max = list.length - 1;
      $('.lp-think').textContent = '🤔 ' + P().think;
      $('.lp-answer').open = false; $('.lp-answer p').textContent = P().answer;
      host.querySelectorAll('[data-p]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.p) === preset)));
      paint();
    }
    const paintModes = () => host.querySelectorAll('[data-m]').forEach((b) => b.setAttribute('aria-pressed', String(kind.modes[Number(b.dataset.m)][0] === mode)));
    const go = (i) => { idx = Math.max(0, Math.min(list.length - 1, i)); paint(); };
    host.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.p !== undefined) choose(Number(b.dataset.p));
      else if (b.dataset.m !== undefined) { mode = kind.modes[Number(b.dataset.m)][0]; paintModes(); paint(); }
      else if (b.dataset.s) go(idx + Number(b.dataset.s));
    });
    slider.addEventListener('input', () => go(Number(slider.value)));
    if (kind.fromX) {
      let dragging = false;
      const drag = (e) => {
        const m = svg.getScreenCTM();
        if (!m) return;
        const v = kind.fromX(P(), (e.clientX - m.e) / m.a);
        go(kind.pick ? kind.pick(list, v) : Math.round(v) - 1);
      };
      svg.addEventListener('pointerdown', (e) => { dragging = true; try { svg.setPointerCapture(e.pointerId); } catch (err) { /* ไม่เป็นไร */ } drag(e); });
      svg.addEventListener('pointermove', (e) => { if (dragging) drag(e); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => svg.addEventListener(n, () => { dragging = false; }));
    }
    if (kind.modes) paintModes();
    choose(0);
  }

  // ต่อท้ายหัวข้อเนื้อหา หลัง lesson.js สร้างหน้าเสร็จ (โหลดสคริปต์นี้ต่อจาก lesson.js)
  document.addEventListener('ds:ready', () => {
    const no = Number(document.body.dataset.lesson), conf = LESSONS[no];
    const card = document.querySelector('#sec-concept > .card');
    if (!conf || !card || !DS) return;
    const h = document.createElement('h3');
    h.textContent = '🎮 ลองเล่นกราฟ: ' + conf.title;
    const box = document.createElement('div');
    box.className = 'lp';
    card.appendChild(h);
    card.appendChild(box);
    mount(box, conf);
  });
})(typeof window !== 'undefined' ? window : this);
