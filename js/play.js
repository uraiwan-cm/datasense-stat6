/* ==========================================================
   play.js — กราฟโต้ตอบในบทเรียนภาคเรียนที่ 1 (ท้ายหัวข้อเนื้อหา)
   - seq     : เพิ่มพจน์ของลำดับ ดูว่าเข้าใกล้ค่าใด
   - series  : บวกพจน์เพิ่ม ดูผลบวกย่อย
   - limit   : บีบ x เข้าหา a จากทั้งสองข้าง
   - secant  : ลด h ให้เส้นตัดกลายเป็นเส้นสัมผัส
   - tangent : เลื่อนจุดบนกราฟ ดูความชันของเส้นสัมผัส
   - area    : เพิ่มจำนวนสี่เหลี่ยม ดูพื้นที่ใต้กราฟและระหว่างกราฟ
   - combo / far / joint : ทฤษฎีบทลิมิต · ลิมิตที่อนันต์ · หา k ให้ต่อเนื่อง
   - pair / parts        : กราฟคู่กับอนุพันธ์ · วิธีคิดกฎผลคูณ ผลหาร ลูกโซ่ และค่าสูงสุด
   - family / split      : ปฏิยานุพันธ์ F(x) + C · สมบัติต่อช่วงของปริพันธ์
   - pairs / duel / race / annuity : จับคู่หัวท้าย · เทียบสองแบบ · ดอกเบี้ย · ค่ารายงวด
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
  function notes(p, n, v) {
    const out = [];
    if (p.watch && n > 1) {
      const now = p.term(n), before = p.term(n - 1);
      if (p.watch !== 'ratio') out.push('ผลต่างจากพจน์ก่อน = <b>' + fmt(now - before, 6) + '</b>');
      if (p.watch !== 'diff') out.push('อัตราส่วนกับพจน์ก่อน = <b>' + fmt(now / before, 6) + '</b>');
    }
    if (p.note) out.push(p.note(n));
    if (p.last && n === p.last) out.push('🏁 นี่คือ<b>พจน์สุดท้าย</b> ลำดับนี้มี ' + n + ' พจน์');
    else if (p.last) out.push('ยังเหลืออีก ' + (p.last - n) + ' พจน์');
    if (p.endless) out.push('ยังมีพจน์ถัดไปเสมอ');
    if (p.closed) out.push('ใช้สมบัติ ' + p.how + ' ได้ <b class="lp-c2">' + fmt(p.closed(n), 6) + '</b>');
    if (p.ratio !== undefined) {
      const first = p.term(1), next = p.ratio * p.term(n);
      out.push('คูณ S ด้วย r แล้วลบ S พจน์ตรงกลางหักล้างกัน<br>rS − S = ' + fmt(next, 4) + ' − ' + fmt(first, 4) + '<br>S = ' + fmt(next - first, 4) + ' ÷ (' + fmt(p.ratio, 4) + ' − 1) = <b class="lp-c2">' + fmt((next - first) / (p.ratio - 1), 6) + '</b>');
    }
    return out.map((s) => '<br>' + s).join('');
  }
  function discrete(isSeries) {
    return {
      values: (p) => range(1, p.maxN || 30, 1),
      start: () => 2,
      control: isSeries ? 'จำนวนพจน์ที่บวก' : 'จำนวนพจน์ที่แสดง',
      valueAt: (p, n) => isSeries ? partial(p.term, n) : p.term(n),
      draw(p, n, mode, uid) {
        const v = []; for (let k = 1; k <= n; k++) v.push(this.valueAt(p, k));
        const maxN = p.maxN || 30;
        let lo = p.y ? p.y[0] : Math.min(0, Math.min.apply(null, v) * 1.15), hi = p.y ? p.y[1] : Math.max(1, Math.max.apply(null, v)) * 1.1;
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
        return head + (p.L !== null ? '<br>ห่างจาก ' + p.Ltext + ' อยู่ ' + fmt(Math.abs(v - p.L), 6) : '') + notes(p, n, v);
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

  /* ---------- ตัวช่วยของกราฟชุดที่สอง ---------- */
  const plus = (v) => v < 0 ? ' ' + MINUS + ' ' + fmt(-v) : ' + ' + fmt(v);
  const par = (v) => v < 0 ? '(' + fmt(v) + ')' : fmt(v);
  const same = (a, b) => Math.abs(a - b) < 1e-9;
  const xAt = (p, px) => p.x[0] + (px - PL) / (W - PL - PR) * (p.x[1] - p.x[0]);
  const from = (p) => p.from === undefined ? p.x[0] : p.from;
  // ช่วงแกนตั้งจากค่าที่ต้องแสดง เผื่อขอบ 15%
  const fitY = (vals) => { const lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), pad = Math.max(0.5, (hi - lo) * 0.15); return [lo - pad, hi + pad]; };

  /* ---------- 7) ทฤษฎีบทลิมิต: รวมสองฟังก์ชัน ---------- */
  const OPS = { add: { sign: '+', go: (u, v) => u + v }, sub: { sign: MINUS, go: (u, v) => u - v }, mul: { sign: '×', go: (u, v) => u * v }, div: { sign: '÷', go: (u, v) => u / v } };
  const combo = {
    values: () => GAPS.slice(1),
    start: () => 0,
    control: 'ระยะห่างของ x จากจุด a (เลื่อนไปขวาเพื่อเข้าใกล้)',
    modes: [['add', 'f + g'], ['sub', 'f ' + MINUS + ' g'], ['mul', 'f × g'], ['div', 'f ÷ g']],
    h: (p, mode, x) => OPS[mode].go(p.f(x), p.g(x)),
    limitOf: (p, mode) => OPS[mode].go(p.L, p.M),
    draw(p, d, mode, uid) {
      const lo = p.a - 0.6, hi = p.a + 0.6, vals = [];
      for (let i = 0; i <= 60; i++) vals.push(this.h(p, mode, lo + (hi - lo) * i / 60));
      const y = fitY(vals), g = frame(lo, hi, y[0], y[1], uid), L = this.limitOf(p, mode), h = (x) => this.h(p, mode, x);
      let s = g.curve(h, lo, hi) + g.line(lo, L, hi, L, 'seq-limit') + g.line(p.a, y[0], p.a, y[1], 'func-guide');
      s += g.dot(p.a - d, h(p.a - d), 'lp-dot', 7) + g.dot(p.a + d, h(p.a + d), 'lp-dot alt', 7);
      return g.base + g.clip(s);
    },
    read(p, d, mode) {
      const op = OPS[mode].sign;
      const row = (cls, x) => '<span class="' + cls + '">x = ' + fmt(x, 3) + ' → f = ' + fmt(p.f(x)) + ', g = ' + fmt(p.g(x)) + ', f ' + op + ' g = <b>' + fmt(this.h(p, mode, x)) + '</b></span>';
      return row('lp-c1', p.a - d) + '<br>' + row('lp-c2', p.a + d) + '<br>ทฤษฎีบท: L ' + op + ' M = ' + par(p.L) + ' ' + op + ' ' + par(p.M) + ' = <b>' + fmt(this.limitOf(p, mode)) + '</b> (เส้นประ)';
    },
    fromX: (p, px) => Math.abs(xAt({ x: [p.a - 0.6, p.a + 0.6] }, px) - p.a),
    pick: (list, v) => nearest(list, v)
  };

  /* ---------- 8) ลิมิตที่อนันต์ และลิมิตอนันต์ ---------- */
  const far = {
    values: (p) => p.xs,
    start: () => 0,
    control: 'ค่า x (เลื่อนไปขวาเพื่อไปต่อ)',
    draw(p, v, mode, uid) {
      const vertical = p.L === null, x0 = vertical ? p.a - 0.1 : 0, x1 = vertical ? p.xs[0] + 0.2 : v * 1.15;
      const y = vertical ? [0, Math.max(5, p.f(v) * 1.15)] : p.y;
      const g = frame(x0, x1, y[0], y[1], uid), start = vertical ? p.a + 0.002 : p.from;
      let d = '';
      for (let i = 0; i <= 200; i++) { const x = start + (x1 - start) * Math.pow(i / 200, 2.5), v2 = Math.max(y[0] - (y[1] - y[0]), Math.min(y[1] * 2 - y[0], p.f(x))); d += (i ? 'L' : 'M') + g.X(x).toFixed(2) + ' ' + g.Y(v2).toFixed(2); }
      let s = '<path class="func-curve" d="' + d + '"/>';
      s += vertical ? g.line(p.a, y[0], p.a, y[1], 'seq-limit') : g.line(x0, p.L, x1, p.L, 'seq-limit');
      return g.base + g.clip(s + g.dot(v, p.f(v), 'lp-dot alt', 7));
    },
    read(p, v) {
      return 'x = <b>' + fmt(v, 4) + '</b> → f(x) = <b class="lp-c2">' + fmt(p.f(v), 6) + '</b><br>' +
        (p.L === null ? 'ห่างจากเส้นประ x = ' + fmt(p.a) + ' อยู่ ' + fmt(v - p.a, 4) : 'ห่างจากเส้นประ y = ' + fmt(p.L) + ' อยู่ ' + fmt(Math.abs(p.f(v) - p.L), 6));
    },
    fromX: null
  };

  /* ---------- 9) หาค่าคงที่ k ให้ต่อเนื่อง ---------- */
  const joint = {
    values: (p) => range(p.k[0], p.k[1], p.step || 1),
    start: () => 0,
    control: 'ค่าคงที่ k',
    draw(p, k, mode, uid) {
      const g = frame(p.x[0], p.x[1], p.y[0], p.y[1], uid), L = p.left(p.a, k), R = p.right(p.a, k);
      let s = g.curve((x) => p.left(x, k), p.x[0], p.a) + g.curve((x) => p.right(x, k), p.a, p.x[1], 'func-curve func-c2') + g.line(p.a, p.y[0], p.a, p.y[1], 'func-guide');
      if (!same(L, R)) s += g.dot(p.a, L, 'func-pt-open', 5.6);
      return g.base + g.clip(s + g.dot(p.a, R, 'func-pt-closed', 5.6));
    },
    read(p, k) {
      const L = p.left(p.a, k), R = p.right(p.a, k);
      return 'k = <b>' + fmt(k) + '</b> · ลิมิตซ้าย = <b>' + fmt(L) + '</b> · ลิมิตขวา = f(' + fmt(p.a) + ') = <b class="lp-c2">' + fmt(R) + '</b><br>' +
        (same(L, R) ? '✅ สองท่อนต่อกันพอดี ฟังก์ชัน<b>ต่อเนื่อง</b>' : 'สองท่อนยังห่างกัน ' + fmt(Math.abs(L - R)) + ' จึง<b>ไม่ต่อเนื่อง</b>');
    },
    fromX: null
  };

  /* ---------- 10) ฟังก์ชันกับอนุพันธ์บนกราฟเดียวกัน ---------- */
  const CURVE = ['func-curve', 'func-curve func-c2', 'func-curve func-c3'];
  const PDOT = ['lp-dot', 'lp-dot second', 'lp-dot third'];
  const pair = {
    values: (p) => range(p.move[0], p.move[1], p.step || 0.25),
    start: (p) => nearest(pair.values(p), p.at),
    control: 'ตำแหน่งที่สังเกต',
    draw(p, a, mode, uid) {
      const g = frame(p.x[0], p.x[1], p.y[0], p.y[1], uid);
      let s = g.line(a, p.y[0], a, p.y[1], 'func-guide');
      p.curves.forEach((c, i) => { s += g.curve(c[1], from(p), p.x[1], CURVE[i]); });
      const m = p.curves[1][1](a), y = p.curves[0][1](a);
      s += g.line(p.x[0], y + m * (p.x[0] - a), p.x[1], y + m * (p.x[1] - a), 'lp-tan-ghost');
      p.curves.forEach((c, i) => { s += g.dot(a, c[1](a), PDOT[i], 6.5); });
      return g.base + g.clip(s);
    },
    read(p, a) {
      return 'ที่ ' + (p.v || 'x') + ' = <b>' + fmt(a) + '</b><br>' + p.curves.map((c, i) => '<span class="lp-key k' + i + '"></span>' + c[0] + ' = <b>' + fmt(c[1](a)) + '</b>').join(' · ') +
        '<br>เส้นประสีเทาคือเส้นสัมผัสของกราฟแรก ความชันเท่ากับค่าของกราฟที่สอง';
    },
    fromX: xAt,
    pick: (list, v) => nearest(list, v)
  };

  /* ---------- 11) เส้นสัมผัสพร้อมวิธีคิดทีละส่วน ---------- */
  const parts = {
    values: (p) => range(p.move[0], p.move[1], p.step || 0.25),
    start: (p) => nearest(parts.values(p), p.at),
    control: 'ตำแหน่งที่สังเกต',
    draw(p, a, mode, uid) {
      const g = frame(p.x[0], p.x[1], p.y[0], p.y[1], uid), y = p.f(a), m = p.df(a);
      const cls = p.best === undefined ? '' : Math.abs(m) < 1e-9 ? ' zero' : m > 0 ? ' up' : ' down';
      return g.base + g.clip(g.curve(p.f, from(p), p.x[1]) + g.line(p.x[0], y + m * (p.x[0] - a), p.x[1], y + m * (p.x[1] - a), 'lp-tan' + cls) + g.dot(a, y, 'lp-dot alt', 8));
    },
    read: (p, a) => p.explain(a),
    fromX: xAt,
    pick: (list, v) => nearest(list, v)
  };
  // กฎผลคูณ / ผลหาร จาก u, u′, v, v′
  function rule(op, u, du, v, dv, extra) {
    const mul = op === 'mul';
    const f = (x) => mul ? u(x) * v(x) : u(x) / v(x);
    const df = (x) => mul ? du(x) * v(x) + u(x) * dv(x) : (du(x) * v(x) - u(x) * dv(x)) / (v(x) * v(x));
    const explain = (x) => 'x = <b>' + fmt(x) + '</b> · u = ' + fmt(u(x)) + ', u′ = ' + fmt(du(x)) + ', v = ' + fmt(v(x)) + ', v′ = ' + fmt(dv(x)) + '<br>' +
      (mul ? 'u′v + uv′ = ' + par(du(x)) + '·' + par(v(x)) + ' + ' + par(u(x)) + '·' + par(dv(x)) : '(u′v ' + MINUS + ' uv′)/v² = (' + par(du(x)) + '·' + par(v(x)) + ' ' + MINUS + ' ' + par(u(x)) + '·' + par(dv(x)) + ')/' + par(v(x)) + '²') +
      ' = <b class="lp-c2">' + fmt(df(x)) + '</b><br>' + (mul ? 'u′·v′ = ' + fmt(du(x) * dv(x)) : 'u′/v′ = ' + fmt(du(x) / dv(x))) + ' (คิดแบบนี้ไม่ใช่กฎที่ถูกต้อง)';
    return Object.assign({ f, df, explain }, extra);
  }
  // กฎลูกโซ่ จาก u = g(x) และ y = F(u)
  function chain(u, du, F, dF, extra) {
    const f = (x) => F(u(x)), df = (x) => dF(u(x)) * du(x);
    const explain = (x) => 'x = <b>' + fmt(x) + '</b> · ข้างใน u = ' + fmt(u(x)) + ' · ข้างนอก y = ' + fmt(f(x)) + '<br>dy/du = ' + fmt(dF(u(x))) + ' · du/dx = ' + fmt(du(x)) + '<br>' +
      'dy/dx = ' + par(dF(u(x))) + ' × ' + par(du(x)) + ' = <b class="lp-c2">' + fmt(df(x)) + '</b>';
    return Object.assign({ f, df, explain }, extra);
  }
  // โจทย์ค่าสูงสุด
  function optimum(f, df, say, extra) {
    const explain = (x) => say(x) + ' <b>' + fmt(f(x)) + '</b><br>อัตราการเปลี่ยน (ความชัน) = <b class="lp-c2">' + fmt(df(x)) + '</b><br>' +
      (Math.abs(df(x)) < 1e-9 ? '⛰️ ความชันเป็น 0 ตรงนี้ได้ค่า<b>มากที่สุด</b>' : df(x) > 0 ? 'ความชันเป็นบวก เพิ่ม x แล้วยังได้มากขึ้น ↗' : 'ความชันเป็นลบ เลยจุดสูงสุดมาแล้ว ↘');
    return Object.assign({ f, df, explain }, extra);
  }

  /* ---------- 12) ครอบครัวปฏิยานุพันธ์ F(x) + C ---------- */
  const family = {
    values: (p) => range(p.C[0], p.C[1], p.step || 1),
    start: (p) => nearest(family.values(p), 0),
    control: 'ค่าคงที่ C',
    draw(p, C, mode, uid) {
      const g = frame(p.x[0], p.x[1], p.y[0], p.y[1], uid), at = p.at, y = p.F(at) + C, m = p.f(at);
      let s = '';
      family.values(p).forEach((k) => { if (k !== C) s += g.curve((x) => p.F(x) + k, from(p), p.x[1], 'lp-fam'); });
      s += g.curve((x) => p.F(x) + C, from(p), p.x[1]) + g.line(p.x[0], y + m * (p.x[0] - at), p.x[1], y + m * (p.x[1] - at), 'lp-tan-ghost') + g.dot(at, y, 'lp-dot alt', 6.5);
      if (p.point) s += g.dot(p.point[0], p.point[1], 'func-pt-open', 8);
      return g.base + g.clip(s);
    },
    read(p, C) {
      let s = p.name2 + ' = ' + p.base + (C === 0 ? '' : plus(C)) + ' (C = <b>' + fmt(C) + '</b>)<br>ความชันที่ ' + (p.v || 'x') + ' = ' + fmt(p.at) + ' คือ <b class="lp-c2">' + fmt(p.f(p.at)) + '</b> ไม่ว่า C เป็นเท่าใด';
      if (!p.point) return s;
      const got = p.F(p.point[0]) + C;
      return s + '<br>ที่ ' + (p.v || 'x') + ' = ' + fmt(p.point[0]) + ' ได้ <b>' + fmt(got) + '</b> ต้องการ ' + fmt(p.point[1]) + (same(got, p.point[1]) ? ' ✅ ผ่านจุดแล้ว' : ' ยังไม่ผ่านวงกลม');
    },
    fromX: null
  };

  /* ---------- 13) สมบัติต่อช่วงของปริพันธ์จำกัดเขต ---------- */
  const split = {
    values: (p) => range(p.c[0], p.c[1], p.step || 0.5),
    start: (p) => nearest(split.values(p), p.at),
    control: 'ตำแหน่งจุดแบ่ง c',
    integral: (p, s, t) => p.F(t) - p.F(s),
    draw(p, c, mode, uid) {
      const g = frame(p.x[0], p.x[1], p.y[0], p.y[1], uid);
      const fill = (s, t, cls) => { const lo = Math.min(s, t), w = Math.abs(t - s) / 60; let o = ''; if (!w) return o; for (let i = 0; i < 60; i++) { const x = lo + i * w; o += g.rect(x, x + w, 0, p.f(x + w / 2), cls); } return o; };
      let s = fill(p.a, c, 'lp-rect thin') + fill(c, p.b, 'lp-rect thin part2') + g.curve(p.f, p.x[0], p.x[1]);
      [[p.a, 'a'], [p.b, 'b'], [c, 'c']].forEach((q) => { s += g.line(q[0], p.y[0], q[0], p.y[1], 'func-guide') + g.text(g.X(q[0]) + (g.X(q[0]) < PL + 30 ? 5 : -5), H - PB - (q[1] === 'c' ? 20 : 6), q[1], 'func-pt-t', g.X(q[0]) < PL + 30 ? 'start' : 'end'); });
      return g.base + g.clip(s + g.dot(c, p.f(c), 'lp-dot alt', 7));
    },
    read(p, c) {
      const one = this.integral(p, p.a, c), two = this.integral(p, c, p.b);
      return 'a = ' + fmt(p.a) + ' · c = <b>' + fmt(c) + '</b> · b = ' + fmt(p.b) + '<br>∫<sub>a</sub><sup>c</sup> = <b>' + fmt(one) + '</b> · ∫<sub>c</sub><sup>b</sup> = <b class="lp-c2">' + fmt(two) + '</b><br>' +
        'รวมกัน ' + par(one) + plus(two) + ' = <b>' + fmt(one + two) + '</b> = ∫<sub>a</sub><sup>b</sup>';
    },
    fromX: xAt,
    pick: (list, v) => nearest(list, v)
  };

  /* ---------- 14) จับคู่หัวท้ายของอนุกรมเลขคณิต ---------- */
  // ใส่จุลภาคคั่นหลักพัน
  const money = (v, dp) => { const p = fmt(v, dp === undefined ? 2 : dp).split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ','); return p.join('.'); };
  const stepX = (n) => n > 40 ? 10 : n > 15 ? 5 : 1;
  const pairs = {
    values: (p) => range(2, p.maxN, 1),
    start: (p) => nearest(pairs.values(p), p.at),
    control: 'จำนวนพจน์ n',
    modes: [['both', 'ต่อด้วยอนุกรมกลับลำดับ'], ['one', 'ดูเฉพาะพจน์']],
    term: (p, k) => p.a1 + (k - 1) * p.d,
    sum(p, n) { return partial((k) => this.term(p, k), n); },
    draw(p, n, mode, uid) {
      const first = this.term(p, 1), last = this.term(p, n);
      const hi = (mode === 'both' ? first + last : Math.max(first, last)) * 1.15;
      const g = frame(0, n + 1, 0, hi, uid, { intX: true, xStep: stepX(n) });
      let s = '';
      for (let k = 1; k <= n; k++) {
        const y = this.term(p, k);
        s += g.rect(k - 0.4, k + 0.4, 0, y, 'lp-bar');
        if (mode === 'both') s += g.rect(k - 0.4, k + 0.4, y, y + this.term(p, n + 1 - k), 'lp-bar now');
      }
      if (mode === 'both') s += g.line(0, first + last, n + 1, first + last, 'seq-limit');
      return g.base + g.clip(s);
    },
    read(p, n, mode) {
      const first = this.term(p, 1), last = this.term(p, n), S = this.sum(p, n);
      const head = 'n = <b>' + n + '</b> · พจน์แรก ' + fmt(first) + ' · พจน์ที่ n คือ ' + fmt(last) + '<br>';
      if (mode !== 'both') return head + 'S<sub>n</sub> = <b class="lp-c2">' + money(S) + '</b>';
      return head + 'ทุกแท่งสูงเท่ากัน ' + fmt(first) + ' + ' + fmt(last) + ' = ' + fmt(first + last) + ' มี ' + n + ' แท่ง<br>2S<sub>n</sub> = ' + n + ' × ' + fmt(first + last) + ' จึงได้ S<sub>n</sub> = <b class="lp-c2">' + money(S) + '</b>';
    },
    fromX: null
  };

  /* ---------- 15) เทียบสองแบบ ---------- */
  function versus(hasModes) {
    return {
      values: (p) => range(1, p.maxN, 1),
      start: () => 2,
      control: 'จำนวนงวด n',
      modes: hasModes ? [['sum', 'ยอดสะสม'], ['term', 'ค่าของแต่ละงวด']] : undefined,
      value(p, i, n, mode) { return mode === 'sum' ? partial(p.two[i][1], n) : p.two[i][1](n); },
      draw(p, n, mode, uid) {
        const v = [0, 1].map((i) => range(1, n, 1).map((k) => this.value(p, i, k, mode)));
        const g = frame(0, p.maxN + 1, 0, Math.max.apply(null, v[0].concat(v[1])) * 1.12, uid, { intX: true, xStep: stepX(p.maxN) });
        let s = '';
        v.forEach((list, i) => {
          s += '<path class="lp-line' + (i ? ' second' : '') + '" d="' + list.map((y, j) => (j ? 'L' : 'M') + g.X(j + 1).toFixed(2) + ' ' + g.Y(y).toFixed(2)).join('') + '"/>';
          list.forEach((y, j) => { s += g.dot(j + 1, y, i ? 'lp-dot second' : 'lp-dot', j + 1 === n ? 7 : 3.5); });
        });
        return g.base + g.clip(s);
      },
      read(p, n, mode) {
        const a = this.value(p, 0, n, mode), b = this.value(p, 1, n, mode);
        const line = (i, v) => '<span class="lp-key k' + i + '"></span>' + p.two[i][0] + ' = <b>' + money(v) + '</b>';
        return (p.unit || 'งวดที่') + ' <b>' + n + '</b>' + (mode === 'sum' ? ' (รวมตั้งแต่งวดแรก)' : '') + '<br>' + line(0, a) + '<br>' + line(1, b) + '<br>' +
          (Math.abs(a - b) < 0.005 ? 'สองแบบได้<b>เท่ากัน</b>' : p.two[a > b ? 0 : 1][0] + ' มากกว่าอยู่ ' + money(Math.abs(a - b)));
      },
      fromX: null
    };
  }

  /* ---------- 16) ค่ารายงวด ---------- */
  const annuity = {
    values: (p) => range(1, p.maxN, 1),
    start: (p) => nearest(annuity.values(p), p.at),
    control: 'จำนวนงวด n',
    modes: [['fv', 'มูลค่าอนาคต'], ['pv', 'มูลค่าปัจจุบัน']],
    piece: (p, k, n, mode) => mode === 'pv' ? p.R * Math.pow(1 + p.i, -k) : p.R * Math.pow(1 + p.i, n - k),
    total(p, n, mode) { return partial((k) => this.piece(p, k, n, mode), n); },
    formula: (p, n, mode) => mode === 'pv' ? p.R * (1 - Math.pow(1 + p.i, -n)) / p.i : p.R * (Math.pow(1 + p.i, n) - 1) / p.i,
    draw(p, n, mode, uid) {
      const top = mode === 'pv' ? p.R : p.R * Math.pow(1 + p.i, p.maxN - 1);
      const g = frame(0, p.maxN + 1, 0, top * 1.15, uid, { intX: true, xStep: stepX(p.maxN) });
      let s = '';
      for (let k = 1; k <= n; k++) s += g.rect(k - 0.4, k + 0.4, 0, this.piece(p, k, n, mode), 'lp-bar' + (k === 1 ? ' now' : ''));
      return g.base + g.clip(s + g.line(0, p.R, p.maxN + 1, p.R, 'seq-limit'));
    },
    read(p, n, mode) {
      const one = this.piece(p, 1, n, mode);
      return 'จ่ายงวดละ ' + money(p.R) + ' บาท ดอกเบี้ย ' + fmt(p.i * 100) + '% ต่องวด · <b>' + n + '</b> งวด<br>' +
        (mode === 'pv' ? 'เงินงวดที่ 1 คิดเป็นเงินวันนี้ ' : 'เงินงวดที่ 1 เติบโตเป็น ') + money(one) + ' บาท (แท่งสีชมพู)<br>' +
        (mode === 'pv' ? 'มูลค่าปัจจุบันรวม' : 'มูลค่าอนาคตรวม') + ' = <b class="lp-c2">' + money(this.total(p, n, mode)) + '</b> บาท';
    },
    fromX: null
  };

  const KINDS = { seq: discrete(false), series: discrete(true), limit, secant, tangent, area, combo, far, joint, pair, parts, family, split, pairs, duel: versus(true), race: versus(false), annuity };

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
    ] },
    503: { kind: 'limit', title: 'แทนค่าได้หรือไม่ เทียบกับค่าที่เข้าใกล้', presets: [
      { name: 'x² + 3x − 1 ที่ a = 2', a: 2, left: (x) => x * x + 3 * x - 1, right: (x) => x * x + 3 * x - 1, fa: 9, x: [0.5, 3.5], y: [-1, 22], think: 'ลองแทน x = 2 ในใจ แล้วดูว่าสองข้างเข้าใกล้ค่านั้นไหม', answer: 'f(2) = 9 และสองข้างเข้าใกล้ 9 พหุนามจึงหาลิมิตด้วยการแทนค่าได้' },
      { name: '(2x + 1)/(x − 3) ที่ a = 5', a: 5, left: (x) => (2 * x + 1) / (x - 3), right: (x) => (2 * x + 1) / (x - 3), fa: 5.5, x: [3.6, 6.4], y: [0, 12], think: 'ตัวส่วนที่ x = 5 เป็นศูนย์หรือไม่', answer: 'ตัวส่วนเป็น 2 ไม่เป็นศูนย์ แทนค่าได้ 11/2 = 5.5' },
      { name: '(x² − 4)/(x − 2) ที่ a = 2', a: 2, left: (x) => x + 2, right: (x) => x + 2, orig: (x) => (x * x - 4) / (x - 2), fa: null, x: [0.5, 3.5], y: [0, 6], think: 'แทน x = 2 แล้วได้อะไร และสองข้างเข้าใกล้อะไร', answer: 'แทนค่าได้รูป 0/0 ซึ่งยังสรุปไม่ได้ แต่สองข้างเข้าใกล้ 4 จึงต้องจัดรูปก่อน' }
    ] },
    504: { kind: 'combo', title: 'ลิมิตของผลบวก ผลต่าง ผลคูณ และผลหาร', presets: [
      { name: 'f = x + 2, g = x − 3 ที่ a = 1', a: 1, f: (x) => x + 2, g: (x) => x - 3, L: 3, M: -2, think: 'เลือกวิธีรวม แล้วเดาลิมิตจาก L = 3 และ M = −2', answer: 'f + g → 1, f − g → 5, f × g → −6, f ÷ g → −1.5 ตรงกับการนำ L และ M มาคิดกัน' },
      { name: 'f = 3x, g = x + 1 ที่ a = 2', a: 2, f: (x) => 3 * x, g: (x) => x + 1, L: 6, M: 3, think: 'ผลหารใช้ทฤษฎีบทได้เพราะอะไร', answer: 'เพราะ M = 3 ไม่เป็นศูนย์ ผลหารจึงมีลิมิต 6 ÷ 3 = 2' },
      { name: 'f = x² + 2, g = 3x − 1 ที่ a = 1', a: 1, f: (x) => x * x + 2, g: (x) => 3 * x - 1, L: 3, M: 2, think: 'ลิมิตของ f × g ต้องกระจายก่อนไหม', answer: 'ไม่ต้อง ใช้ L × M = 3 × 2 = 6 ได้เลย' }
    ] },
    505: { kind: 'limit', title: 'รูป 0/0: กราฟมีรูตรงไหน', presets: [
      { name: '(x² − 9)/(x − 3) ที่ a = 3', a: 3, left: (x) => x + 3, right: (x) => x + 3, orig: (x) => (x * x - 9) / (x - 3), fa: null, x: [1.5, 4.5], y: [2, 9], think: 'กราฟนี้เหมือนเส้นตรงเส้นใด', answer: 'ตัด (x − 3) ได้ x + 3 จึงเป็นเส้นตรงที่มีรูที่ x = 3 ลิมิตเท่ากับ 6' },
      { name: '(x² − 5x + 6)/(x − 2) ที่ a = 2', a: 2, left: (x) => x - 3, right: (x) => x - 3, orig: (x) => (x * x - 5 * x + 6) / (x - 2), fa: null, x: [0.5, 3.5], y: [-3, 1], think: 'แยกตัวประกอบเศษได้อย่างไร', answer: '(x − 2)(x − 3) ตัด (x − 2) เหลือ x − 3 ลิมิตเท่ากับ −1' },
      { name: '(x² + x − 6)/(x² − 4) ที่ a = 2', a: 2, left: (x) => (x + 3) / (x + 2), right: (x) => (x + 3) / (x + 2), orig: (x) => (x * x + x - 6) / (x * x - 4), fa: null, x: [0.5, 3.5], y: [0.9, 1.6], think: 'ตัวประกอบร่วมของเศษและส่วนคืออะไร', answer: 'ตัด (x − 2) เหลือ (x + 3)/(x + 2) ลิมิตเท่ากับ 5/4 = 1.25' }
    ] },
    506: { kind: 'limit', title: 'สังยุคและผลต่างกำลังสาม', presets: [
      { name: '(√x − 2)/(x − 4) ที่ a = 4', a: 4, left: (x) => 1 / (Math.sqrt(x) + 2), right: (x) => 1 / (Math.sqrt(x) + 2), orig: (x) => (Math.sqrt(x) - 2) / (x - 4), fa: null, x: [2.5, 5.5], y: [0.18, 0.32], think: 'สองข้างบีบเข้าหาเศษส่วนใด', answer: 'คูณสังยุคแล้วเหลือ 1/(√x + 2) ลิมิตเท่ากับ 1/4' },
      { name: '(√(x + 9) − 3)/x ที่ a = 0', a: 0, left: (x) => 1 / (Math.sqrt(x + 9) + 3), right: (x) => 1 / (Math.sqrt(x + 9) + 3), orig: (x) => (Math.sqrt(x + 9) - 3) / x, fa: null, x: [-1.5, 1.5], y: [0.1, 0.22], think: 'แทน x = 0 ได้ 0/0 แล้วค่าที่เข้าใกล้คือเท่าใด', answer: 'เหลือ 1/(√(x + 9) + 3) ลิมิตเท่ากับ 1/6 ≈ 0.1667' },
      { name: '(x³ − 8)/(x² − 4) ที่ a = 2', a: 2, left: (x) => (x * x + 2 * x + 4) / (x + 2), right: (x) => (x * x + 2 * x + 4) / (x + 2), orig: (x) => (x * x * x - 8) / (x * x - 4), fa: null, x: [0.5, 3.5], y: [1, 5], think: 'x³ − 8 แยกตัวประกอบได้อย่างไร', answer: 'ตัด (x − 2) เหลือ (x² + 2x + 4)/(x + 2) ลิมิตเท่ากับ 3' }
    ] },
    508: { kind: 'far', title: 'ไปให้ไกล แล้วดูเส้นกำกับ', presets: [
      { name: '(3x + 2)/(x − 1) เมื่อ x → ∞', f: (x) => (3 * x + 2) / (x - 1), L: 3, from: 1.6, y: [0, 9], xs: [2, 5, 10, 20, 50, 100, 1000], think: 'เมื่อ x โตมาก กราฟเข้าใกล้เส้นใด', answer: 'เข้าใกล้ y = 3 ซึ่งเป็นอัตราส่วนสัมประสิทธิ์นำ 3/1' },
      { name: '(x + 1)/(x² + 1) เมื่อ x → ∞', f: (x) => (x + 1) / (x * x + 1), L: 0, from: 0, y: [0, 1.4], xs: [2, 5, 10, 20, 50, 100, 1000], think: 'ดีกรีเศษน้อยกว่าส่วน จะเกิดอะไร', answer: 'ลิมิตเท่ากับ 0 เส้นกำกับแนวนอนคือแกน x' },
      { name: 'ต้นทุนเฉลี่ย (500 + 30x)/x', f: (x) => (500 + 30 * x) / x, L: 30, from: 6, y: [0, 90], xs: [10, 20, 50, 100, 500, 1000, 10000], think: 'ผลิตมากขึ้นแล้วต้นทุนต่อชิ้นลดลงถึงศูนย์ไหม', answer: 'ไม่ถึง ต้นทุนเฉลี่ยเข้าใกล้ 30 บาทต่อชิ้น' },
      { name: '1/(x − 2)² เมื่อ x → 2', f: (x) => 1 / ((x - 2) * (x - 2)), L: null, a: 2, xs: [3, 2.5, 2.2, 2.1, 2.05, 2.01], think: 'สังเกตตัวเลขบนแกนตั้งเมื่อ x เข้าใกล้ 2', answer: 'f(x) โตขึ้นไม่จำกัด ลิมิตเป็น ∞ (ไม่ใช่จำนวนจริง) และ x = 2 เป็นเส้นกำกับแนวดิ่ง' }
    ] },
    510: { kind: 'joint', title: 'เลื่อนค่า k ให้กราฟสองท่อนต่อกัน', presets: [
      { name: '2x + k กับ x² − 1 ที่ x = 3', a: 3, left: (x, k) => 2 * x + k, right: (x) => x * x - 1, k: [-2, 6], k0: 2, x: [0, 5], y: [-4, 18], think: 'ต้องใช้ k เท่าใด สองท่อนจึงต่อกัน', answer: 'ตั้ง 6 + k = 8 ได้ k = 2' },
      { name: 'x² + 1 กับ 3x + k ที่ x = 1', a: 1, left: (x) => x * x + 1, right: (x, k) => 3 * x + k, k: [-4, 3], k0: -1, x: [-1, 3], y: [-4, 13], think: 'ลองคำนวณก่อนเลื่อน', answer: 'ตั้ง 2 = 3 + k ได้ k = −1' },
      { name: 'kx กับ x + 4 ที่ x = 2', a: 2, left: (x, k) => k * x, right: (x) => x + 4, k: [0, 5], step: 0.5, k0: 3, x: [0, 4], y: [-1, 12], think: 'k มีผลต่อความชันของท่อนซ้ายอย่างไร', answer: 'ตั้ง 2k = 6 ได้ k = 3' },
      { name: 'ค่าโดยสาร: 35 กับ k + 8(d − 2)', a: 2, left: () => 35, right: (d, k) => k + 8 * (d - 2), k: [20, 50], step: 5, k0: 35, x: [0, 5], y: [0, 80], think: 'ค่าโดยสารจะไม่กระโดดที่ 2 กิโลเมตรเมื่อใด', answer: 'เมื่อ k = 35 ราคาที่ระยะ 2 กิโลเมตรจากสองสูตรเท่ากัน' }
    ] },
    514: { kind: 'secant', title: 'อนุพันธ์จากนิยาม: ลด h แล้วดูผลหารผลต่าง', presets: [
      { name: 'f(x) = x² − 3x + 1 ที่ x = 4', f: (x) => x * x - 3 * x + 1, df: (x) => 2 * x - 3, a: 4, x: [0.5, 6.5], y: [-5, 24], think: 'ผลหารผลต่างเข้าใกล้เลขอะไรเมื่อ h → 0', answer: 'ผลหารผลต่าง = 5 + h เข้าใกล้ 5 จึงได้ f′(4) = 5' },
      { name: 'f(x) = 5x − 3 ที่ x = 1', f: (x) => 5 * x - 3, df: () => 5, a: 1, x: [-1.5, 3.5], y: [-11, 16], think: 'เมื่อเปลี่ยน h ความชันเส้นตัดเปลี่ยนไหม', answer: 'เป็น 5 ทุกค่า h เพราะกราฟเป็นเส้นตรง จึงได้ f′(x) = 5' },
      { name: 'A(r) = πr² ที่ r = 3', f: (r) => Math.PI * r * r, df: (r) => 2 * Math.PI * r, a: 3, x: [0, 6], y: [-10, 90], think: 'ค่าที่ได้เกี่ยวกับเส้นรอบวงอย่างไร', answer: 'เข้าใกล้ 6π ≈ 18.85 ซึ่งเท่ากับเส้นรอบวงของวงกลมรัศมี 3' }
    ] },
    515: { kind: 'pair', title: 'กราฟของฟังก์ชันกับกราฟของอนุพันธ์', presets: [
      { name: 'y = x³', curves: [['y', (x) => x * x * x], ['y′ = 3x²', (x) => 3 * x * x]], move: [-2, 2], at: 1, x: [-2.5, 2.5], y: [-9, 13], think: 'ทำไมกราฟ y′ ไม่เคยอยู่ใต้แกน x', answer: 'y′ = 3x² ไม่ติดลบ เพราะ y = x³ ไม่เคยลดลง' },
      { name: 's = −5t² + 20t + 3', v: 't', curves: [['s', (t) => -5 * t * t + 20 * t + 3], ['v = −10t + 20', (t) => -10 * t + 20]], move: [0, 4], at: 1, x: [-0.3, 4.4], y: [-25, 28], think: 'ความเร็วเป็นศูนย์เมื่อใด และลูกบอลอยู่ที่ไหน', answer: 'ที่ t = 2 ความเร็วเป็น 0 ลูกบอลอยู่จุดสูงสุด 23 เมตร' },
      { name: 'y = 2√x', curves: [['y', (x) => 2 * Math.sqrt(x)], ['y′ = 1/√x', (x) => 1 / Math.sqrt(x)]], from: 0.01, move: [0.25, 4], at: 1, x: [0, 4.5], y: [-0.5, 4.5], think: 'เมื่อ x มากขึ้น ความชันเป็นอย่างไร', answer: 'ความชัน 1/√x ลดลงเรื่อย ๆ กราฟจึงค่อย ๆ ราบ แต่ยังเพิ่มอยู่' }
    ] },
    516: { kind: 'parts', title: 'กฎผลคูณและผลหาร ทีละส่วน', presets: [
      rule('mul', (x) => x + 1, () => 1, (x) => x - 2, () => 1, { name: '(x + 1)(x − 2)', move: [-2, 3], at: 1, x: [-3, 4], y: [-4, 10], think: 'u′v + uv′ เท่ากับ u′·v′ หรือไม่', answer: 'ไม่เท่า u′v + uv′ = 2x − 1 ส่วน u′·v′ = 1 ตลอด' }),
      rule('mul', (x) => 2 * x + 1, () => 2, (x) => x * x - 3, (x) => 2 * x, { name: '(2x + 1)(x² − 3)', move: [-2, 2], at: 1, x: [-2.5, 2.5], y: [-10, 16], think: 'หาค่าอนุพันธ์ที่ x = 1 ก่อนเลื่อนไปดู', answer: 'ที่ x = 1 ได้ 2·(−2) + 3·2 = 2' }),
      rule('div', (x) => x * x + 1, (x) => 2 * x, (x) => x - 1, () => 1, { name: '(x² + 1)/(x − 1)', move: [1.5, 4.5], at: 2, x: [1.2, 5], y: [0, 14], think: 'จุดใดที่ความชันเปลี่ยนจากลบเป็นบวก', answer: 'ใกล้ x = 2.41 โดยที่ x = 2 ความชันเป็น −1 และที่ x = 3 ความชันเป็น 0.5' })
    ] },
    517: { kind: 'parts', title: 'กฎลูกโซ่: ข้างนอกคูณข้างใน', presets: [
      chain((x) => 2 * x + 1, () => 2, (u) => u * u * u, (u) => 3 * u * u, { name: '(2x + 1)³', move: [-1.5, 1], at: 0.5, x: [-1.7, 1.3], y: [-10, 30], think: 'ถ้าลืมคูณ du/dx คำตอบจะผิดไปกี่เท่า', answer: 'ผิดไป 2 เท่า เพราะ du/dx = 2' }),
      chain((x) => x * x + 1, (x) => 2 * x, (u) => u * u * u, (u) => 3 * u * u, { name: '(x² + 1)³', move: [-1.25, 1.25], at: 1, x: [-1.5, 1.5], y: [-12, 22], think: 'ที่ x = 0 ความชันเป็นเท่าใด เพราะส่วนใด', answer: 'เป็น 0 เพราะ du/dx = 2x เป็น 0' }),
      chain((x) => 3 * x + 1, () => 3, Math.sqrt, (u) => 1 / (2 * Math.sqrt(u)), { name: '√(3x + 1)', move: [0, 5], at: 5, x: [0, 5.5], y: [-0.5, 5.5], think: 'หาความชันที่ x = 5', answer: 'u = 16 ได้ (1/8) × 3 = 0.375' })
    ] },
    518: { kind: 'pair', title: 'อนุพันธ์อันดับหนึ่งและอันดับสอง', presets: [
      { name: 's = t³ − 6t² + 9t', v: 't', curves: [['s', (t) => t * t * t - 6 * t * t + 9 * t], ['v = s′', (t) => 3 * t * t - 12 * t + 9], ['a = s″', (t) => 6 * t - 12]], move: [0, 4], at: 1, x: [-0.3, 4.4], y: [-14, 14], think: 'ความเร่งเป็นศูนย์เมื่อใด ตอนนั้นความเร็วเป็นอย่างไร', answer: 'ที่ t = 2 ความเร่งเป็น 0 และความเร็วต่ำสุดคือ −3' },
      { name: 'f(x) = x³', curves: [['f', (x) => x * x * x], ['f′', (x) => 3 * x * x], ['f″', (x) => 6 * x]], move: [-1.5, 1.5], at: 1, x: [-2, 2], y: [-10, 10], think: 'f″ ติดลบเมื่อใด กราฟ f โค้งแบบใด', answer: 'เมื่อ x < 0 กราฟ f โค้งคว่ำ และเมื่อ x > 0 โค้งหงาย' },
      { name: 's = −5t² + 20t', v: 't', curves: [['s', (t) => -5 * t * t + 20 * t], ['v = s′', (t) => -10 * t + 20], ['a = s″', () => -10]], move: [0, 4], at: 1, x: [-0.3, 4.4], y: [-25, 25], think: 'ความเร่งเปลี่ยนตามเวลาหรือไม่', answer: 'ไม่เปลี่ยน เป็น −10 เมตรต่อวินาที² ตลอด' }
    ] },
    522: { kind: 'parts', title: 'ปรับขนาดหาค่ามากที่สุด', presets: [
      optimum((x) => x * (20 - x), (x) => 20 - 2 * x, (x) => 'จำนวนคือ ' + fmt(x) + ' และ ' + fmt(20 - x) + ' · ผลคูณ =', { name: 'สองจำนวนรวมกันได้ 20', best: [10, 100], move: [0, 20], step: 1, at: 3, x: [-1, 21], y: [-10, 125], think: 'เลื่อนหา x ที่ทำให้ผลคูณมากที่สุด', answer: 'x = 10 ทั้งสองจำนวนคือ 10 ผลคูณ 100' }),
      optimum((x) => x * (50 - x), (x) => 50 - 2 * x, (x) => 'กว้าง ' + fmt(x) + ' ม. ยาว ' + fmt(50 - x) + ' ม. · พื้นที่ (ตร.ม.) =', { name: 'รั้วรอบ 100 เมตร', best: [25, 625], move: [0, 50], step: 2.5, at: 10, x: [-2, 52], y: [-60, 760], think: 'รูปแบบใดได้พื้นที่มากที่สุด', answer: 'สี่เหลี่ยมจัตุรัสด้าน 25 เมตร พื้นที่ 625 ตารางเมตร' }),
      optimum((x) => x * (12 - 2 * x) * (12 - 2 * x), (x) => (12 - 2 * x) * (12 - 6 * x), (x) => 'ตัดมุมด้าน ' + fmt(x) + ' ซม. ฐานด้าน ' + fmt(12 - 2 * x) + ' ซม. · ปริมาตร (ลบ.ซม.) =', { name: 'กล่องจากกระดาษด้าน 12 ซม.', best: [2, 128], move: [0, 6], at: 1, x: [-0.3, 6.3], y: [-15, 155], think: 'ความชันเป็นศูนย์สองที่ ที่ใดให้กล่องใหญ่ที่สุด', answer: 'x = 2 ได้ปริมาตร 128 ส่วน x = 6 ฐานหายไป ปริมาตรเป็น 0' }),
      optimum((x) => x * (80 - 2 * x), (x) => 80 - 4 * x, (x) => 'ด้านตั้งฉากกำแพง ' + fmt(x) + ' ม. ด้านขนาน ' + fmt(80 - 2 * x) + ' ม. · พื้นที่ (ตร.ม.) =', { name: 'คอกติดกำแพง ลวด 80 เมตร', best: [20, 800], move: [0, 40], step: 2, at: 8, x: [-2, 42], y: [-80, 960], think: 'ด้านที่ขนานกำแพงควรยาวเป็นกี่เท่าของด้านตั้งฉาก', answer: 'x = 20 ด้านขนานยาว 40 เป็นสองเท่า พื้นที่ 800 ตารางเมตร' })
    ] },
    523: { kind: 'family', title: 'ปฏิยานุพันธ์มีหลายตัว ต่างกันที่ C', presets: [
      { name: 'f(x) = 2x', name2: 'F(x)', base: 'x²', F: sq, f: (x) => 2 * x, C: [-5, 5], at: 1, x: [-3, 3], y: [-6, 15], think: 'เปลี่ยน C แล้วความชันที่ x = 1 เปลี่ยนไหม', answer: 'ไม่เปลี่ยน เป็น 2 เสมอ กราฟเพียงเลื่อนขึ้นลง' },
      { name: 'f(x) = 4x³ + 2', name2: 'F(x)', base: 'x⁴ + 2x', F: (x) => x * x * x * x + 2 * x, f: (x) => 4 * x * x * x + 2, C: [-4, 4], at: 0.5, x: [-1.6, 1.4], y: [-8, 13], think: 'กราฟทั้งครอบครัวต่างกันอย่างไร', answer: 'รูปร่างเหมือนกัน ต่างกันเพียงตำแหน่งในแนวดิ่งตามค่า C' },
      { name: 'F′(x) = 2x และ F(2) = 7', name2: 'F(x)', base: 'x²', F: sq, f: (x) => 2 * x, C: [-5, 5], at: 1, point: [2, 7], C0: 3, x: [-3, 3], y: [-6, 15], think: 'หา C ที่ทำให้กราฟผ่านวงกลม', answer: '4 + C = 7 ได้ C = 3 จึงได้ F(x) = x² + 3' }
    ] },
    524: { kind: 'family', title: 'ใช้เงื่อนไขเริ่มต้นหาค่า C', presets: [
      { name: 'f(x) = x³ ผ่าน (2, 5)', name2: 'F(x)', base: 'x⁴/4', F: (x) => x * x * x * x / 4, f: (x) => x * x * x, C: [-3, 4], at: 1, point: [2, 5], C0: 1, x: [-2.6, 2.6], y: [-4, 17], think: 'F(2) ต้องเป็น 5 แล้ว C เป็นเท่าใด', answer: '4 + C = 5 ได้ C = 1' },
      { name: 'v = 6t และ s(0) = 2', v: 't', name2: 's(t)', base: '3t²', F: (t) => 3 * t * t, f: (t) => 6 * t, C: [-2, 6], at: 1, point: [0, 2], C0: 2, x: [-0.3, 3], y: [-4, 35], think: 'C มีความหมายอย่างไรในโจทย์การเคลื่อนที่', answer: 'C คือตำแหน่งเริ่มต้น จึงได้ s(t) = 3t² + 2' },
      { name: 'C′(x) = 6x + 10 และ C(0) = 100', name2: 'C(x)', base: '3x² + 10x', F: (x) => 3 * x * x + 10 * x, f: (x) => 6 * x + 10, C: [0, 200], step: 20, at: 5, point: [0, 100], C0: 100, x: [-0.5, 10], y: [-40, 620], think: 'C คงที่ตัวนี้คือต้นทุนอะไร', answer: 'ต้นทุนคงที่ 100 บาท จึงได้ C(x) = 3x² + 10x + 100' }
    ] },
    525: { kind: 'family', title: '∫ f(x) dx = F(x) + C', presets: [
      { name: '∫ (4x³ + 2x) dx ผ่าน (1, 5)', name2: 'y', base: 'x⁴ + x²', F: (x) => x * x * x * x + x * x, f: (x) => 4 * x * x * x + 2 * x, C: [-3, 5], at: 1, point: [1, 5], C0: 3, x: [-1.8, 1.8], y: [-4, 21], think: 'เลือก C ให้กราฟผ่านวงกลม', answer: '2 + C = 5 ได้ C = 3' },
      { name: '∫ (6t − 4) dt และ s(0) = 3', v: 't', name2: 's(t)', base: '3t² − 4t', F: (t) => 3 * t * t - 4 * t, f: (t) => 6 * t - 4, C: [-1, 6], at: 2, point: [0, 3], C0: 3, x: [-0.3, 3], y: [-4, 23], think: 'หา s(2) หลังจากได้ C แล้ว', answer: 'C = 3 จึงได้ s(2) = 12 − 8 + 3 = 7 เมตร' },
      { name: '∫ (3x² − 2x + 5) dx ผ่าน (1, 7)', name2: 'y', base: 'x³ − x² + 5x', F: (x) => x * x * x - x * x + 5 * x, f: (x) => 3 * x * x - 2 * x + 5, C: [-3, 5], at: 1, point: [1, 7], C0: 2, x: [-1, 2.5], y: [-12, 34], think: 'F(1) ก่อนบวก C เป็นเท่าใด', answer: 'เป็น 5 ต้องบวก C = 2 จึงผ่าน (1, 7)' }
    ] },
    526: { kind: 'family', title: 'จากฟังก์ชันความชันสู่สมการเส้นโค้ง', presets: [
      { name: 'ความชัน 3x² − 4x ผ่าน (1, 2)', name2: 'y', base: 'x³ − 2x²', F: (x) => x * x * x - 2 * x * x, f: (x) => 3 * x * x - 4 * x, C: [-2, 6], at: 2, point: [1, 2], C0: 3, x: [-1.5, 3], y: [-12, 17], think: 'หาเส้นโค้งเส้นเดียวที่ผ่านจุดที่กำหนด', answer: 'C = 3 ได้ y = x³ − 2x² + 3 และที่ x = 2 ได้ y = 3' },
      { name: 'ความชัน 5x⁴ − 3x² + 2 ผ่าน (1, 4)', name2: 'y', base: 'x⁵ − x³ + 2x', F: (x) => Math.pow(x, 5) - x * x * x + 2 * x, f: (x) => 5 * Math.pow(x, 4) - 3 * x * x + 2, C: [-2, 5], at: 0.5, point: [1, 4], C0: 2, x: [-1.4, 1.4], y: [-9, 12], think: 'ตรวจคำตอบด้วยการหาอนุพันธ์ได้อย่างไร', answer: 'C = 2 และอนุพันธ์ของ x⁵ − x³ + 2x + 2 กลับเป็นฟังก์ชันความชันเดิม' },
      { name: 'ความชัน 3√x − 4/x³ ผ่าน (1, 6)', name2: 'y', base: '2x√x + 2/x²', F: (x) => 2 * x * Math.sqrt(x) + 2 / (x * x), f: (x) => 3 * Math.sqrt(x) - 4 / (x * x * x), C: [-1, 5], at: 2, point: [1, 6], C0: 2, from: 0.5, x: [0.4, 3], y: [0, 22], think: 'เขียน 3√x และ 4/x³ เป็นเลขยกกำลังก่อนอย่างไร', answer: '3x^(1/2) − 4x^(−3) อินทิเกรตได้ 2x^(3/2) + 2x^(−2) + C และ C = 2' }
    ] },
    528: { kind: 'split', title: 'แบ่งช่วงแล้วรวมกัน ได้เท่าเดิมไหม', presets: [
      { name: 'v(t) = 2t บน [0, 6]', f: (t) => 2 * t, F: (t) => t * t, a: 0, b: 6, c: [0, 8], at: 2, x: [-0.3, 8.4], y: [-1, 18], think: 'เลื่อน c เลย b ไป ผลรวมยังเท่าเดิมไหม', answer: 'ยังเท่ากับ 36 เพราะ ∫ จาก c ถึง b กลายเป็นค่าลบพอดีกับส่วนที่เกินมา' },
      { name: 'y = 2x + 1 บน [1, 3]', f: (x) => 2 * x + 1, F: (x) => x * x + x, a: 1, b: 3, c: [-1, 4], at: 2, x: [-1.4, 4.4], y: [-2, 10], think: 'ตั้ง c = a แล้วปริพันธ์ช่วงแรกเป็นเท่าใด', answer: 'เป็น 0 เพราะขอบล่างและขอบบนเท่ากัน และอีกช่วงเท่ากับ 10' },
      { name: 'y = x − 1 บน [0, 3]', f: (x) => x - 1, F: (x) => x * x / 2 - x, a: 0, b: 3, c: [0, 4], at: 1, x: [-0.3, 4.4], y: [-1.5, 3.5], think: 'ตั้ง c = 1 สองช่วงมีเครื่องหมายอย่างไร', answer: 'ช่วงแรก −0.5 (ใต้แกน) ช่วงหลัง 2 รวมเป็น 1.5' }
    ] },
    401: { kind: 'seq', title: 'แทน n ทีละค่า ได้พจน์ทีละพจน์', presets: [
      { name: 'aₙ = 3n − 1', term: (n) => 3 * n - 1, L: null, maxN: 10, think: 'พจน์ที่ 4 คือเท่าใด ลองแทนในใจก่อน', answer: 'a₄ = 3(4) − 1 = 11 พจน์แรก ๆ คือ 2, 5, 8, 11' },
      { name: 'aₙ = (−1)ⁿ/n', term: (n) => Math.pow(-1, n) / n, L: null, maxN: 10, y: [-1.2, 0.8], think: 'เครื่องหมายของพจน์เปลี่ยนอย่างไร', answer: 'n คี่ได้ค่าลบ n คู่ได้ค่าบวก เช่น −1, ½, −⅓, ¼' },
      { name: 'a₁ = 2, aₙ₊₁ = 2aₙ + 1', term: (n) => 3 * Math.pow(2, n - 1) - 1, L: null, maxN: 8, note: (n) => n === 1 ? 'พจน์แรกกำหนดให้เป็น 2' : 'ได้จากพจน์ก่อนหน้า: 2 × ' + fmt(3 * Math.pow(2, n - 2) - 1) + ' + 1', think: 'หา a₅ โดยคำนวณต่อจากพจน์ก่อนหน้า', answer: 'a₂ = 5, a₃ = 11, a₄ = 23, a₅ = 47' },
      { name: 'ค่าจอดรถรวม n ชั่วโมง', term: (n) => 20 + 10 * (n - 1), L: null, maxN: 10, think: 'จอดครบ 6 ชั่วโมงจ่ายเท่าใด', answer: '20 + 10(5) = 70 บาท' }
    ] },
    402: { kind: 'seq', title: 'ดูผลต่างและอัตราส่วน แล้วเดากฎ', presets: [
      { name: '5, 8, 11, 14, …', term: (n) => 3 * n + 2, L: null, maxN: 20, watch: 'both', think: 'สิ่งใดคงที่ ผลต่างหรืออัตราส่วน', answer: 'ผลต่างคงที่ 3 จึงได้ aₙ = 3n + 2 และ a₂₀ = 62' },
      { name: '2, 4, 8, 16, …', term: (n) => Math.pow(2, n), L: null, maxN: 10, watch: 'both', think: 'สิ่งใดคงที่ ผลต่างหรืออัตราส่วน', answer: 'อัตราส่วนคงที่ 2 จึงได้ aₙ = 2ⁿ' },
      { name: '1, −4, 9, −16, …', term: (n) => Math.pow(-1, n + 1) * n * n, L: null, maxN: 10, think: 'ถ้าไม่ดูเครื่องหมาย ตัวเลขเป็นแบบรูปใด', answer: 'เป็นกำลังสอง และพจน์แรกเป็นบวก จึงได้ aₙ = (−1)ⁿ⁺¹n²' },
      { name: '1, 3, 6, 10, …', term: (n) => n * (n + 1) / 2, L: null, maxN: 12, watch: 'diff', think: 'ผลต่างเพิ่มขึ้นแบบใด', answer: 'ผลต่างคือ 2, 3, 4, … กฎคือ n(n + 1)/2 และ a₁₂ = 78' }
    ] },
    403: { kind: 'seq', title: 'ผลต่างร่วมคงที่ จุดเรียงเป็นเส้นตรง', presets: [
      { name: '3, 7, 11, 15, …', term: (n) => 3 + 4 * (n - 1), L: null, maxN: 20, watch: 'diff', think: 'พจน์ที่ 15 คือเท่าใด', answer: 'a₁₅ = 3 + 14(4) = 59' },
      { name: 'a₄ = 14 และ a₉ = 34', term: (n) => 2 + 4 * (n - 1), L: null, maxN: 20, watch: 'diff', think: 'จากพจน์ที่ 4 ถึง 9 เพิ่มกี่ครั้ง ครั้งละเท่าใด', answer: 'เพิ่ม 5 ครั้งรวม 20 จึงได้ d = 4, a₁ = 2 และ a₂₀ = 78' },
      { name: '40, 34, 28, …', term: (n) => 40 - 6 * (n - 1), L: null, maxN: 15, watch: 'diff', think: 'd ติดลบ กราฟเป็นอย่างไร พจน์แรกที่ติดลบคือพจน์ใด', answer: 'จุดเรียงเป็นเส้นตรงลง พจน์แรกที่ติดลบคือ a₈ = −2' },
      { name: 'ออมเงิน 500 เพิ่มเดือนละ 150', term: (n) => 500 + 150 * (n - 1), L: null, maxN: 18, watch: 'diff', think: 'เดือนใดยอดออมเกิน 2,000 บาทเป็นครั้งแรก', answer: 'เดือนที่ 11 ได้ 2,000 พอดี เดือนที่ 12 ได้ 2,150 จึงเกินครั้งแรก' }
    ] },
    404: { kind: 'seq', title: 'อัตราส่วนร่วม: คูณซ้ำแล้วโตหรือหด', presets: [
      { name: '3, 6, 12, 24, …', term: (n) => 3 * Math.pow(2, n - 1), L: null, maxN: 8, watch: 'ratio', think: 'พจน์ที่ 7 คือเท่าใด', answer: 'a₇ = 3 × 2⁶ = 192' },
      { name: '81, −27, 9, −3, …', term: (n) => 81 * Math.pow(-1 / 3, n - 1), L: null, maxN: 8, watch: 'ratio', think: 'r ติดลบ ทำให้จุดเป็นอย่างไร พจน์ที่ 6 คือเท่าใด', answer: 'จุดสลับบนล่างและเข้าใกล้ 0 โดย a₆ = −⅓' },
      { name: '64, 32, 16, …', term: (n) => 64 * Math.pow(0.5, n - 1), L: null, maxN: 10, watch: 'ratio', think: 'พจน์จะเป็น 0 ได้ไหม', answer: 'ไม่ได้ คูณ ½ ซ้ำ ๆ ค่าเล็กลงแต่ยังเป็นบวก' },
      { name: 'แบคทีเรียหลัง n ชั่วโมง', term: (n) => 100 * Math.pow(2, n), L: null, maxN: 9, watch: 'ratio', think: 'กี่ชั่วโมงจึงเกิน 10,000 ตัว', answer: '6 ชั่วโมงได้ 6,400 ตัว 7 ชั่วโมงได้ 12,800 ตัว จึงต้องใช้ 7 ชั่วโมง' }
    ] },
    405: { kind: 'seq', title: 'ลำดับจำกัดหยุดที่พจน์สุดท้าย', presets: [
      { name: 'จำนวนคู่บวกที่น้อยกว่า 20', term: (n) => 2 * n, L: null, maxN: 9, last: 9, think: 'เลื่อนไปจนสุด มีกี่พจน์', answer: 'มี 9 พจน์ คือ 2 ถึง 18 จึงเป็นลำดับจำกัด' },
      { name: 'aₙ = 1/n ทุกจำนวนเต็มบวก n', term: (n) => 1 / n, L: null, maxN: 30, y: [-0.1, 1.2], endless: true, think: 'ค่าเล็กลงเรื่อย ๆ แปลว่ามีพจน์สุดท้ายหรือไม่', answer: 'ไม่มี เป็นลำดับอนันต์ กราฟแสดงได้เพียงบางพจน์' },
      { name: 'aₙ = 3n − 2, n = 1 ถึง 6', term: (n) => 3 * n - 2, L: null, maxN: 6, last: 6, think: 'พจน์สุดท้ายคือเท่าใด', answer: 'a₆ = 16 มีทั้งหมด 6 พจน์' },
      { name: 'ผ่อนโทรศัพท์ 12 งวด', term: (n) => 1500 - 50 * (n - 1), L: null, maxN: 12, last: 12, think: 'งวดสุดท้ายจ่ายเท่าใด', answer: '1,500 − 11(50) = 950 บาท' }
    ] },
    409: { kind: 'series', title: 'ขยายซิกมาทีละพจน์ เทียบกับสูตร', presets: [
      { name: 'Σ (2k + 1)', term: (k) => 2 * k + 1, L: null, maxN: 10, closed: (n) => n * (n + 1) + n, how: '2Σk + Σ1', think: 'หาค่าเมื่อ k วิ่งจาก 1 ถึง 5', answer: '3 + 5 + 7 + 9 + 11 = 35' },
      { name: 'Σ 3k', term: (k) => 3 * k, L: null, maxN: 12, closed: (n) => 3 * n * (n + 1) / 2, how: '3Σk', think: '3 + 6 + … + 30 มีกี่พจน์ และรวมได้เท่าใด', answer: 'มี 10 พจน์ รวม 3 × 55 = 165' },
      { name: 'Σ (k² − 2k)', term: (k) => k * k - 2 * k, L: null, maxN: 12, closed: (n) => n * (n + 1) * (2 * n + 1) / 6 - n * (n + 1), how: 'Σk² − 2Σk', think: 'พจน์แรกติดลบ ผลบวกสะสมเป็นอย่างไรในช่วงต้น', answer: 'ติดลบก่อนแล้วจึงเพิ่ม เมื่อ n = 10 ได้ 385 − 110 = 275' },
      { name: 'ยอดขายชานม Σ (15 + 5k)', term: (k) => 15 + 5 * k, L: null, maxN: 10, closed: (n) => 15 * n + 5 * n * (n + 1) / 2, how: 'Σ15 + 5Σk', think: 'ยอดขายรวม 7 วันแรกเป็นเท่าใด', answer: '105 + 140 = 245 แก้ว' }
    ] },
    410: { kind: 'pairs', title: 'จับคู่หัวท้าย ทุกคู่เท่ากัน', presets: [
      { name: '3 + 7 + 11 + …', a1: 3, d: 4, maxN: 15, at: 6, think: 'เลื่อนจนพจน์ที่ n เป็น 43 แล้วผลบวกเป็นเท่าใด', answer: 'n = 11 ได้ S = 11 × 46 ÷ 2 = 253' },
      { name: 'a₁ = 5, d = 3', a1: 5, d: 3, maxN: 12, at: 6, think: 'ผลบวก 6 พจน์เป็นเท่าใด', answer: '5 + 8 + 11 + 14 + 17 + 20 = 75' },
      { name: 'ที่นั่งโรงละคร', a1: 12, d: 2, maxN: 12, at: 8, think: '8 แถวมีที่นั่งรวมกี่ที่', answer: 'S = 8 × (12 + 26) ÷ 2 = 152 ที่' }
    ] },
    411: { kind: 'pairs', title: 'ที่มาของสูตร Sₙ = n(a₁ + aₙ)/2', presets: [
      { name: '3 + 7 + 11 + …', a1: 3, d: 4, maxN: 20, at: 10, think: 'หา S₁₀ จากภาพแท่งสองชั้น', answer: 'S₁₀ = 10 × (3 + 39) ÷ 2 = 210' },
      { name: '5 + 9 + 13 + … + 101', a1: 5, d: 4, maxN: 25, at: 12, think: 'พจน์ 101 คือพจน์ที่เท่าใด', answer: 'พจน์ที่ 25 และ S₂₅ = 25 × 106 ÷ 2 = 1,325' },
      { name: 'ซ้อมวิ่ง 2 กม. เพิ่มวันละ 0.5', a1: 2, d: 0.5, maxN: 30, at: 10, think: 'ครบ 30 วันวิ่งรวมกี่กิโลเมตร', answer: 'S₃₀ = 30 × (2 + 16.5) ÷ 2 = 277.5 กิโลเมตร' },
      { name: 'a₁ = 2, d = 3', a1: 2, d: 3, maxN: 15, at: 5, think: 'n เท่าใดจึงได้ผลบวก 155', answer: 'n = 10 และพจน์ที่ 10 คือ 29' }
    ] },
    412: { kind: 'series', title: 'บวกอนุกรมเรขาคณิตทีละพจน์', presets: [
      { name: '2 + 6 + 18 + …', term: (n) => 2 * Math.pow(3, n - 1), L: null, maxN: 8, watch: 'ratio', think: 'ผลบวก 4 พจน์และ 5 พจน์ต่างกันมากแค่ไหน', answer: 'S₄ = 80 และ S₅ = 242 เพิ่มขึ้นถึง 162' },
      { name: 'a₁ = 3, r = −2', term: (n) => 3 * Math.pow(-2, n - 1), L: null, maxN: 8, watch: 'ratio', think: 'ผลบวก 5 พจน์เป็นเท่าใด', answer: '3 − 6 + 12 − 24 + 48 = 33' },
      { name: 'ข่าวลือบอกต่อคนละ 3', term: (n) => Math.pow(3, n - 1), L: null, maxN: 8, watch: 'ratio', think: 'สิ้นวันที่ 5 มีคนรู้ข่าวสะสมกี่คน', answer: 'วันที่ 5 มีคนใหม่ 81 คน สะสม 121 คน' }
    ] },
    413: { kind: 'series', title: 'คูณ r แล้วลบ พจน์กลางหักล้างกัน', presets: [
      { name: '1 + 2 + 4 + …', term: (n) => Math.pow(2, n - 1), L: null, maxN: 10, ratio: 2, think: 'หา S₈ จากบรรทัด rS − S', answer: 'S₈ = 2⁸ − 1 = 255' },
      { name: '3 + 6 + 12 + …', term: (n) => 3 * Math.pow(2, n - 1), L: null, maxN: 10, ratio: 2, think: 'ผลบวก 6 พจน์เป็นเท่าใด', answer: 'S₆ = 3(2⁶ − 1) = 189' },
      { name: '81 − 27 + 9 − …', term: (n) => 81 * Math.pow(-1 / 3, n - 1), L: null, maxN: 8, ratio: -1 / 3, think: 'r ติดลบ ผลบวกย่อยเป็นอย่างไร', answer: 'แกว่งแคบลง โดย S₆ = 182/3 ≈ 60.6667' },
      { name: 'ออมเหรียญเป็น 2 เท่าทุกวัน', term: (n) => Math.pow(2, n - 1), L: null, maxN: 14, ratio: 2, think: '10 วันแรกออมรวมกี่เหรียญ', answer: '1,023 เหรียญ และต้องออม 20 วันแรกจึงรวมเกิน 1,000,000 เหรียญ' }
    ] },
    416: { kind: 'duel', title: 'เพิ่มครั้งละเท่ากัน หรือเพิ่มเป็นเท่า', presets: [
      { name: 'แผนออม ก กับ ข', unit: 'วันที่', two: [['แผน ก (+100 ต่อวัน)', (n) => 100 * n], ['แผน ข (×2 ต่อวัน)', (n) => Math.pow(2, n - 1)]], maxN: 15, think: 'วันที่ 12 และวันที่ 15 แผนใดรวมได้มากกว่า', answer: 'ครบ 12 วัน แผน ก 7,800 มากกว่า 4,095 แต่ครบ 15 วัน แผน ข 32,767 มากกว่า 12,000' },
      { name: 'ออมเพิ่มเดือนละ 200 กับออมคงที่', unit: 'เดือนที่', two: [['เริ่ม 1,000 เพิ่มเดือนละ 200', (n) => 1000 + 200 * (n - 1)], ['เดือนละ 2,000 คงที่', () => 2000]], maxN: 18, think: 'เดือนใดยอดสะสมของสองแบบเท่ากัน', answer: 'เดือนที่ 11 ทั้งสองแบบสะสมได้ 22,000 บาท' },
      { name: 'ขึ้นเงินเดือน 1,000 หรือ 5%', unit: 'ปีที่', two: [['เพิ่มปีละ 1 พันบาท (พันบาท)', (n) => 15 + (n - 1)], ['เพิ่มปีละ 5% (พันบาท)', (n) => 15 * Math.pow(1.05, n - 1)]], maxN: 25, think: 'เริ่ม 15 พันบาท เทียบเงินเดือนรายปีและยอดรวม แบบ 5% แซงเมื่อใด', answer: 'เงินเดือนของปีที่ 14 แบบ 5% เริ่มมากกว่า ส่วนยอดรับสะสมแซงในปีที่ 19' }
    ] },
    417: { kind: 'race', title: 'ดอกเบี้ยเชิงเดี่ยวกับทบต้น', presets: [
      { name: '10,000 บาท ปีละ 5%', unit: 'สิ้นปีที่', two: [['เชิงเดี่ยว', (n) => 10000 * (1 + 0.05 * n)], ['ทบต้น', (n) => 10000 * Math.pow(1.05, n)]], maxN: 20, think: 'สิ้นปีที่ 3 ต่างกันเท่าใด', answer: '11,576.25 − 11,500 = 76.25 บาท และยิ่งนานยิ่งต่างกันมาก' },
      { name: '20,000 บาท 6% ทบทุกครึ่งปี', unit: 'ครึ่งปีที่', two: [['เชิงเดี่ยว', (n) => 20000 * (1 + 0.03 * n)], ['ทบต้น', (n) => 20000 * Math.pow(1.03, n)]], maxN: 12, think: '2 ปีคือกี่งวด และได้เงินรวมเท่าใด', answer: '4 งวด เงินรวมแบบทบต้นประมาณ 22,510.18 บาท' },
      { name: '100 บาท ปีละ 8%', unit: 'สิ้นปีที่', two: [['เชิงเดี่ยว', (n) => 100 * (1 + 0.08 * n)], ['ทบต้น', (n) => 100 * Math.pow(1.08, n)]], maxN: 20, think: 'แต่ละแบบใช้กี่ปีจึงได้อย่างน้อย 200 บาท', answer: 'ทบต้นใช้ 10 ปี ส่วนเชิงเดี่ยวใช้ 13 ปี' }
    ] },
    418: { kind: 'annuity', title: 'เงินแต่ละงวดมีมูลค่าไม่เท่ากัน', presets: [
      { name: 'ฝากเดือนละ 1,000 ที่ 1%', R: 1000, i: 0.01, maxN: 12, at: 3, think: 'สิ้นเดือนที่ 3 มีเงินสะสมเท่าใด', answer: '1,020.10 + 1,010 + 1,000 = 3,030.10 บาท' },
      { name: 'ฝากปีละ 10,000 ที่ 5%', R: 10000, i: 0.05, maxN: 10, at: 4, think: 'สิ้นปีที่ 4 มีเงินสะสมเท่าใด', answer: 'ประมาณ 43,101.25 บาท' },
      { name: 'ผ่อนเดือนละ 2,000 ที่ 1%', R: 2000, i: 0.01, maxN: 12, at: 6, think: 'เลือกมูลค่าปัจจุบัน แล้วดูค่าที่ 6 งวด', answer: 'ประมาณ 11,590.95 บาท น้อยกว่า 12,000 เพราะเงินในอนาคตมีค่าวันนี้น้อยกว่า' },
      { name: 'เป้าหมาย 100,000 ใน 5 ปี', R: 18462.71, i: 0.04, maxN: 8, at: 3, think: 'ครบ 5 งวดมูลค่าอนาคตเป็นเท่าใด', answer: 'ประมาณ 100,000 บาท จึงต้องฝากปีละประมาณ 18,462.71 บาท' }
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
