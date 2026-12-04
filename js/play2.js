/* ==========================================================
   play2.js — กิจกรรมโต้ตอบในบทเรียนภาคเรียนที่ 2 (ท้ายหัวข้อเนื้อหา)
   - sort    : จัดการ์ดเข้าหมวด พร้อมเหตุผลทันที
   - sample  : สุ่มตัวอย่างจากประชากร เทียบค่าสถิติกับพารามิเตอร์
   - cats    : เพิ่มลดความถี่ ดูตาราง แผนภูมิแท่ง วงกลม และรูปภาพ
   - axis    : เลื่อนจุดเริ่มแกน ดูกราฟที่ทำให้เข้าใจผิด
   - points  : ลากข้อมูลหนึ่งค่า ดูค่ากลาง การกระจาย และค่าผิดปกติ
   - hist    : เปลี่ยนความกว้างชั้นของฮิสโทแกรม
   - grouped : ปรับความถี่แต่ละชั้น ดูค่าเฉลี่ยและส่วนเบี่ยงเบนมาตรฐาน
   - spread  : บวกหรือคูณค่าคงที่ ดูผลต่อ μ σ และ C.V.
   - boxes   : เทียบแผนภาพกล่องสองกลุ่ม
   ไม่ใช้ไลบรารีภายนอก ไม่เก็บและไม่ส่งข้อมูลใด ๆ
   ถ้าจะเพิ่ม/แก้กิจกรรม ให้แก้ตาราง LESSONS แล้วรัน node tools/verify-play2.js
   ========================================================== */
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const S = isNode ? require('./stats.js') : root.Stats;
  const fmt = (v, d) => S.fmt(v, d === undefined ? 2 : d);
  const range = (from, to, step) => { const a = []; for (let i = 0; from + i * step <= to + 1e-9; i++) a.push(Math.round((from + i * step) * 1000) / 1000); return a; };
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const nearest = (list, v) => list.reduce((best, x, i) => Math.abs(x - v) < Math.abs(list[best] - v) ? i : best, 0);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  /* ---------- ตัวช่วยวาด ---------- */
  let W = 520;
  const setBoard = (narrow) => { W = narrow ? 360 : 520; };
  const board = () => ({ W });
  const n2 = (v) => Number(v.toFixed(2));
  const text = (x, y, s, cls, anchor) => '<text class="' + (cls || 'dp-tick') + '" x="' + n2(x) + '" y="' + n2(y) + '" text-anchor="' + (anchor || 'middle') + '">' + esc(s) + '</text>';
  const line = (x1, y1, x2, y2, cls) => '<line class="' + cls + '" x1="' + n2(x1) + '" y1="' + n2(y1) + '" x2="' + n2(x2) + '" y2="' + n2(y2) + '"/>';
  const rect = (x, y, w, h, cls, style) => '<rect class="' + cls + '" x="' + n2(x) + '" y="' + n2(y) + '" width="' + n2(Math.max(0, w)) + '" height="' + n2(Math.max(0, h)) + '"' + (style ? ' style="' + style + '"' : '') + '/>';
  const circle = (x, y, r, cls) => '<circle class="' + cls + '" cx="' + n2(x) + '" cy="' + n2(y) + '" r="' + r + '"/>';
  const colour = (i) => 'fill:var(--pie-' + (i % 5 + 1) + ')';
  const PL = 18, PR = 18;
  // เส้นจำนวน
  function axisX(lo, hi, y, step) {
    const X = (v) => PL + (v - lo) / (hi - lo) * (W - PL - PR);
    const st = step || [1, 2, 5, 10, 20, 25, 50].find((s) => (hi - lo) / s <= (W < 460 ? 8 : 12)) || 100;
    let s = line(PL, y, W - PR, y, 'dp-axis');
    for (let v = Math.ceil(lo / st) * st; v <= hi + 1e-9; v += st) s += line(X(v), y, X(v), y + 5, 'dp-axis') + text(X(v), y + 19, fmt(v));
    return { X, s };
  }
  // จุดซ้อนกันตามค่าที่ซ้ำ ขนาดจุดเล็กลงเมื่อหนึ่งหน่วยบนแกนแคบ
  function stack(data, X, base, cls, room, special) {
    const r = n2(Math.max(5, Math.min(7, (X(1) - X(0)) * 0.55))), most = {};
    data.forEach((v) => (most[v] = (most[v] || 0) + 1));
    const gap = Math.min(2 * r + 3, room / Math.max.apply(null, Object.values(most))), seen = {};
    return data.map((v, i) => { seen[v] = (seen[v] || 0) + 1; return circle(X(v), base - 3 - r - (seen[v] - 1) * gap, r, i === special ? cls + ' now' : cls); }).join('');
  }
  function boxShape(d, X, y, cls) {
    const x = S.describe(d), inside = x.sorted.filter((v) => v >= x.fenceLo && v <= x.fenceHi), lo = inside[0], hi = inside[inside.length - 1];
    return line(X(lo), y, X(x.q1), y, 'lp-whisk') + line(X(x.q3), y, X(hi), y, 'lp-whisk') + line(X(lo), y - 9, X(lo), y + 9, 'lp-whisk') + line(X(hi), y - 9, X(hi), y + 9, 'lp-whisk') +
      rect(X(x.q1), y - 15, X(x.q3) - X(x.q1), 30, 'lp-box ' + cls) + line(X(x.median), y - 15, X(x.median), y + 15, 'lp-med') + x.outliers.map((v) => circle(X(v), y, 5, 'lp-out')).join('');
  }
  const svgOf = (h, body) => ({ h, body });

  /* ---------- สุ่มตัวอย่าง ---------- */
  const sample = {
    control: () => 'ขนาดตัวอย่าง n',
    values: (p) => p.sizes,
    init: (p) => ({ n: p.sizes[1], seed: 7, hist: [] }),
    current: (p, st) => st.n,
    set(p, st, v) { st.n = v; st.hist = []; },
    modes: (p) => p.modes,
    button: '🎲 สุ่มตัวอย่างใหม่',
    pool: (p, mode) => p.pop.map((_, i) => i).filter((i) => mode !== 'biased' || i < p.biasN),
    pick(p, st, mode) {
      const r = rng(st.seed), a = this.pool(p, mode);
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
      return a.slice(0, Math.min(st.n, a.length));
    },
    stat: (p, idx) => sum(idx.map((i) => p.pop[i])) / idx.length * (p.prop ? 100 : 1),
    param(p) { return this.stat(p, p.pop.map((_, i) => i)); },
    act(p, st, mode) { st.hist.push(this.stat(p, this.pick(p, st, mode))); st.hist = st.hist.slice(-6); st.seed += 1; },
    draw(p, st, mode) {
      const chosen = new Set(this.pick(p, st, mode)), cols = 10, cw = (W - 20) / cols, rh = 24;
      let s = '';
      p.pop.forEach((v, i) => {
        const x = 10 + (i % cols + 0.5) * cw, y = 18 + Math.floor(i / cols) * rh, on = chosen.has(i);
        if (p.prop) s += circle(x, y, 8, 'lp-pop' + (v ? ' yes' : '') + (on ? ' on' : ''));
        else s += rect(x - cw * 0.4, y - 10, cw * 0.8, 20, 'lp-cell' + (on ? ' on' : '')) + text(x, y + 5, String(v), 'lp-cellt' + (on ? ' on' : ''));
      });
      if (mode === 'biased') s += rect(6, 5, W - 12, Math.ceil(p.biasN / cols) * rh + 2, 'lp-frame');
      return svgOf(Math.ceil(p.pop.length / cols) * rh + 14, s);
    },
    read(p, st, mode) {
      const idx = this.pick(p, st, mode), v = this.stat(p, idx), mu = this.param(p), u = p.prop ? '%' : ' ' + p.unit;
      return 'พารามิเตอร์ (ประชากร N = ' + p.pop.length + '): ' + p.pname + ' = <b>' + fmt(mu) + u + '</b><br>' +
        '<span class="lp-c2">ค่าสถิติ (ตัวอย่าง n = ' + idx.length + '): <b>' + fmt(v) + u + '</b> · ห่างจากพารามิเตอร์ ' + fmt(Math.abs(v - mu)) + '</span>' +
        (st.hist.length ? '<br><small>ค่าสถิติจากการสุ่มรอบก่อน ๆ: ' + st.hist.map((h) => fmt(h)).join(' · ') + '</small>' : '');
    }
  };

  /* ---------- ความถี่ของข้อมูลเชิงคุณภาพ ---------- */
  const cats = {
    control: (p, st) => 'ความถี่ของ "' + p.cats[st.sel] + '"',
    values: (p) => range(0, p.max || 40, 1),
    init: (p) => ({ f: p.f.slice(), sel: 0 }),
    current: (p, st) => st.f[st.sel],
    set(p, st, v) { st.f[st.sel] = v; },
    items: (p) => p.cats,
    modes: (p) => p.modes,
    modeOf(st) { const N = sum(st.f), mx = Math.max.apply(null, st.f); const all = st.f.every((v) => v === mx); return !N || all ? [] : st.f.map((v, i) => i).filter((i) => st.f[i] === mx); },
    angles: (st) => { const N = sum(st.f); return st.f.map((v) => (N ? v / N * 360 : 0)); },
    draw(p, st, mode) {
      const N = sum(st.f), k = p.cats.length;
      let s = '';
      if (mode === 'pie') {
        const cx = W / 2, cy = 118, R = 102;
        let a0 = -Math.PI / 2;
        if (!N) return svgOf(236, circle(cx, cy, R, 'lp-empty') + text(cx, cy, 'ยังไม่มีข้อมูล'));
        this.angles(st).forEach((deg, i) => {
          if (!deg) return;
          if (deg >= 359.999) { s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" style="' + colour(i) + '"/>'; return; }
          const a1 = a0 + deg * Math.PI / 180, pt = (a, r) => n2(cx + r * Math.cos(a)) + ' ' + n2(cy + r * Math.sin(a));
          s += '<path class="lp-slice" style="' + colour(i) + '" d="M' + cx + ' ' + cy + ' L' + pt(a0, R) + ' A' + R + ' ' + R + ' 0 ' + (deg > 180 ? 1 : 0) + ' 1 ' + pt(a1, R) + ' Z"/>';
          if (deg >= 22) { const m = (a0 + a1) / 2; s += text(cx + R * 0.64 * Math.cos(m), cy + R * 0.64 * Math.sin(m) + 5, fmt(deg, 1) + '°', 'lp-slicet'); }
          a0 = a1;
        });
        let y = 246;
        p.cats.forEach((c, i) => { const x = 16 + (i % 2) * (W / 2); s += rect(x, y - 11, 13, 13, 'lp-key', colour(i)) + text(x + 20, y, c, 'dp-tick', 'start'); if (i % 2) y += 22; });
        return svgOf(y + (k % 2 ? 14 : -6), s);
      }
      if (mode === 'picto') {
        const left = 112, rh = 38, u = p.unit, per = Math.ceil((p.max || 40) / u), iw = Math.min(30, (W - left - 8) / per);
        p.cats.forEach((c, i) => {
          const y = 24 + i * rh, full = Math.floor(st.f[i] / u), rest = st.f[i] / u - full;
          s += text(left - 8, y + 5, c, 'dp-tick', 'end');
          for (let j = 0; j < full; j++) s += circle(left + iw * (j + 0.5), y, n2(iw * 0.42), 'lp-icon');
          if (rest > 1e-9) { const cx = left + iw * (full + 0.5), r = iw * 0.42, a = rest * 2 * Math.PI - Math.PI / 2; s += circle(cx, y, n2(r), 'lp-icon-ghost') + '<path class="lp-icon" d="M' + n2(cx) + ' ' + y + ' L' + n2(cx) + ' ' + n2(y - r) + ' A' + n2(r) + ' ' + n2(r) + ' 0 ' + (rest > 0.5 ? 1 : 0) + ' 1 ' + n2(cx + r * Math.cos(a)) + ' ' + n2(y + r * Math.sin(a)) + ' Z"/>'; }
        });
        const ly = 24 + k * rh + 8;
        s += circle(left, ly - 5, 9, 'lp-icon') + text(left + 16, ly, '1 รูป แทน ' + u + ' ' + p.who, 'dp-tick', 'start');
        return svgOf(ly + 14, s);
      }
      const top = Math.max(5, Math.ceil(Math.max.apply(null, st.f) / 5) * 5);
      if (mode === 'hbar') {
        const left = 112, rh = 40, X = (v) => left + v / top * (W - left - 40);
        p.cats.forEach((c, i) => { const y = 12 + i * rh; s += text(left - 8, y + 18, c, 'dp-tick', 'end') + rect(left, y, X(st.f[i]) - left, 26, 'lp-bar' + (i === st.sel ? ' now' : '')) + text(X(st.f[i]) + 6, y + 18, String(st.f[i]), 'dp-tick', 'start'); });
        s += line(left, 6, left, 12 + k * rh, 'dp-axis');
        return svgOf(18 + k * rh, s);
      }
      const base = 226, bw = (W - 50) / k, Y = (v) => base - v / top * 196;
      for (let g = 0; g <= top; g += top / 5) s += line(40, Y(g), W - 8, Y(g), 'bar-grid') + text(34, Y(g) + 4, fmt(g), 'dp-tick', 'end');
      p.cats.forEach((c, i) => { const x = 42 + i * bw; s += rect(x + bw * 0.18, Y(st.f[i]), bw * 0.64, base - Y(st.f[i]), 'lp-bar' + (i === st.sel ? ' now' : '')) + text(x + bw / 2, Y(st.f[i]) - 6, String(st.f[i])) + text(x + bw / 2, base + 18, c); });
      return svgOf(252, s + line(40, base, W - 8, base, 'dp-axis'));
    },
    read(p, st, mode) {
      const N = sum(st.f), md = this.modeOf(st), ang = mode === 'pie';
      const head = ang ? 'มุม (องศา)' : mode === 'picto' ? 'จำนวนรูป' : 'ความถี่สัมพัทธ์';
      const rows = p.cats.map((c, i) => '<tr><th scope="row">' + esc(c) + '</th><td>' + st.f[i] + '</td><td>' + (!N ? '–' : ang ? fmt(st.f[i] / N * 360, 1) : mode === 'picto' ? fmt(st.f[i] / p.unit) : fmt(st.f[i] / N, 3)) + '</td><td>' + (N ? fmt(st.f[i] / N * 100, 1) + '%' : '–') + '</td></tr>').join('');
      return '<table class="lp-tbl"><thead><tr><th>หมวด</th><th>f</th><th>' + head + '</th><th>ร้อยละ</th></tr></thead><tbody>' + rows + '</tbody></table>' +
        'N = <b>' + N + '</b> · ฐานนิยม: <b class="lp-c2">' + (md.length ? md.map((i) => esc(p.cats[i])).join(' และ ') : 'ไม่มี') + '</b>';
    }
  };

  /* ---------- แกนที่ไม่เริ่มจากศูนย์ ---------- */
  const axis = {
    control: () => 'ค่าที่แกนตั้งเริ่มต้น (เลื่อนไปขวาเพื่อตัดแกน)',
    values: (p) => p.starts,
    init: (p) => ({ s: p.starts[0] }),
    current: (p, st) => st.s,
    set(p, st, v) { st.s = v; },
    seen: (p, st) => (Math.max.apply(null, p.f) - st.s) / (Math.min.apply(null, p.f) - st.s),
    draw(p, st) {
      const top = p.top, base = 226, Y = (v) => base - (v - st.s) / (top - st.s) * 196, bw = (W - 50) / p.f.length;
      let s = '';
      for (let i = 0; i <= 4; i++) { const g = st.s + (top - st.s) * i / 4; s += line(40, Y(g), W - 8, Y(g), 'bar-grid') + text(34, Y(g) + 4, fmt(g, 1), 'dp-tick', 'end'); }
      p.f.forEach((v, i) => { const x = 42 + i * bw; s += rect(x + bw * 0.25, Y(v), bw * 0.5, base - Y(v), 'lp-bar' + (i ? ' now' : '')) + text(x + bw / 2, Y(v) - 6, fmt(v) + p.u) + text(x + bw / 2, base + 18, p.cats[i]); });
      s += line(40, base, W - 8, base, 'dp-axis');
      if (st.s > 0) s += '<path class="lp-break" d="M30 ' + (base + 4) + ' l7 5 l-7 5 l7 5"/>';
      return svgOf(252, s);
    },
    read(p, st) {
      const real = Math.max.apply(null, p.f) / Math.min.apply(null, p.f), see = this.seen(p, st);
      return 'ข้อมูลจริง: ค่ามากเป็น <b>' + fmt(real) + ' เท่า</b> ของค่าน้อย<br><span class="lp-c2">ที่ตาเห็น: แท่งสูงเป็น <b>' + fmt(see) + ' เท่า</b></span> · แกนเริ่มที่ ' + fmt(st.s) +
        (st.s === 0 ? ' ✅ ความสูงแท่งตรงกับข้อมูล' : ' ⚠️ แกนไม่เริ่มที่ 0');
    }
  };

  /* ---------- ลากข้อมูลหนึ่งค่า ---------- */
  const points = {
    control: () => 'ค่าของข้อมูลจุดสีชมพู (แตะลากบนกราฟได้)',
    values: (p) => range(p.range[0], p.range[1], p.step || 1),
    init: (p) => ({ x: p.start }),
    current: (p, st) => st.x,
    set(p, st, v) { st.x = v; },
    data: (p, st) => p.data.concat([st.x]),
    draw(p, st) {
      const d = this.data(p, st), lo = p.axis[0], hi = p.axis[1], x = S.describe(d), base = 150, a = axisX(lo, hi, base);
      let s = '';
      const mark = (v, cls, label, y) => line(a.X(v), 26, a.X(v), base, cls) + text(Math.max(34, Math.min(W - 34, a.X(v))), y, label, cls + '-t');
      if (p.show === 'sd') s += rect(a.X(Math.max(lo, x.mean - x.sdP)), 28, a.X(Math.min(hi, x.mean + x.sdP)) - a.X(Math.max(lo, x.mean - x.sdP)), base - 28, 'lp-band');
      if (p.show === 'outlier') [x.fenceLo, x.fenceHi].forEach((f, i) => { if (f >= lo && f <= hi) s += mark(f, 'lp-fence', i ? 'รั้วบน' : 'รั้วล่าง', 22); });
      if (p.show !== 'range' && p.show !== 'outlier') s += mark(x.mean, 'lp-mean', 'เฉลี่ย', 14);
      if (p.show === 'median' || p.show === 'choose') s += mark(x.median, 'lp-mid', 'มัธยฐาน', 28);
      s += a.s + stack(d, a.X, base, 'lp-dot', 96, d.length - 1);
      let h = base + 28;
      if (p.show === 'range' || p.show === 'outlier') { s += boxShape(d, a.X, base + 48, ''); h = base + 74; }
      return svgOf(h, s);
    },
    read(p, st) {
      const d = this.data(p, st), x = S.describe(d), head = 'ข้อมูล: ' + p.data.join(', ') + ', <b class="lp-c2">' + st.x + '</b><br>';
      if (p.show === 'mean') return head + 'ผลรวม ' + fmt(x.sum) + ' ÷ ' + x.n + ' = ค่าเฉลี่ย <b>' + fmt(x.mean) + '</b><br>ระยะเบี่ยงเบนของจุดชมพู x − x̄ = ' + fmt(st.x - x.mean) + ' · ผลรวม Σ(x − x̄) = <b>0</b>';
      if (p.show === 'median') return head + 'เรียงแล้ว: ' + x.sorted.join(', ') + '<br>มัธยฐาน <b>' + fmt(x.median) + '</b> · ค่าเฉลี่ย ' + fmt(x.mean) + ' · ฐานนิยม <b>' + (x.modes.length ? x.modes.join(' และ ') : 'ไม่มี') + '</b>';
      if (p.show === 'range') return head + 'พิสัย = ' + x.max + ' − ' + x.min + ' = <b>' + fmt(x.max - x.min) + '</b><br>Q₁ = ' + fmt(x.q1) + ', Q₃ = ' + fmt(x.q3) + ' → IQR = <b class="lp-c2">' + fmt(x.iqr) + '</b>';
      if (p.show === 'sd') return head + 'ค่าเฉลี่ย μ = <b>' + fmt(x.mean) + '</b> · σ² = ' + fmt(x.sdP * x.sdP) + ' · σ = <b class="lp-c2">' + fmt(x.sdP) + '</b><br><small>แถบสีคือช่วง μ − σ ถึง μ + σ</small>';
      if (p.show === 'choose') return head + 'คู่ที่ 1: ค่าเฉลี่ย <b>' + fmt(x.mean) + '</b>, σ = ' + fmt(x.sdP) + '<br><span class="lp-c2">คู่ที่ 2: มัธยฐาน <b>' + fmt(x.median) + '</b>, IQR = ' + fmt(x.iqr) + '</span>';
      return head + 'Q₁ = ' + fmt(x.q1, 3) + ', Q₃ = ' + fmt(x.q3, 3) + ', IQR = ' + fmt(x.iqr, 3) + '<br>รั้วล่าง ' + fmt(x.fenceLo, 3) + ' · รั้วบน ' + fmt(x.fenceHi, 3) + ' · ค่าผิดปกติ: <b class="lp-c2">' + (x.outliers.length ? x.outliers.join(', ') : 'ไม่มี') + '</b>';
    },
    fromX: (p, px) => p.axis[0] + (px - PL) / (W - PL - PR) * (p.axis[1] - p.axis[0])
  };

  /* ---------- ฮิสโทแกรม ---------- */
  const hist = {
    control: () => 'ความกว้างของชั้น (I)',
    values: (p) => p.widths,
    init: (p) => ({ w: p.widths[1] }),
    current: (p, st) => st.w,
    set(p, st, v) { st.w = v; },
    modes: () => [['freq', 'ความถี่'], ['cum', 'ความถี่สะสม']],
    classes(p, w) {
      const out = [], mx = Math.max.apply(null, p.data);
      for (let lo = p.from; lo <= mx; lo += w) out.push([lo, lo + w - 1, p.data.filter((v) => v >= lo && v <= lo + w - 1).length]);
      return out;
    },
    draw(p, st, mode) {
      const c = this.classes(p, st.w), cum = []; c.reduce((a, x, i) => (cum[i] = a + x[2]), 0);
      const v = mode === 'cum' ? cum : c.map((x) => x[2]), top = Math.max(5, Math.ceil(Math.max.apply(null, v) / 5) * 5), base = 216, Y = (f) => base - f / top * 188;
      const lo = c[0][0] - 0.5, hi = c[c.length - 1][1] + 0.5, X = (b) => 40 + (b - lo) / (hi - lo) * (W - 56);
      let s = '';
      for (let g = 0; g <= top; g += top / 5) s += line(40, Y(g), W - 8, Y(g), 'bar-grid') + text(34, Y(g) + 4, fmt(g), 'dp-tick', 'end');
      c.forEach((x, i) => { s += rect(X(x[0] - 0.5), Y(v[i]), X(x[1] + 0.5) - X(x[0] - 0.5), base - Y(v[i]), 'lp-hbar'); if (c.length <= 12) s += text((X(x[0] - 0.5) + X(x[1] + 0.5)) / 2, Y(v[i]) - 5, String(v[i])); });
      const every = Math.ceil(c.length / (W < 460 ? 5 : 8));
      c.map((x) => x[0] - 0.5).concat([hi]).forEach((b, i) => { if (i % every === 0) s += text(X(b), base + 18, fmt(b, 1)); });
      return svgOf(242, s + line(40, base, W - 8, base, 'dp-axis'));
    },
    read(p, st, mode) {
      const c = this.classes(p, st.w), mx = Math.max.apply(null, c.map((x) => x[2])), top = c.filter((x) => x[2] === mx).map((x) => x[0] + '–' + x[1]);
      return 'ข้อมูล N = ' + p.data.length + ' ค่า · I = <b>' + st.w + '</b> ได้ <b>' + c.length + '</b> ชั้น<br>' +
        (mode === 'cum' ? 'ความถี่สะสมของชั้นสุดท้าย = <b class="lp-c2">' + sum(c.map((x) => x[2])) + '</b> เท่ากับ N' : 'ชั้นที่ความถี่สูงสุด: <b class="lp-c2">' + top.join(', ') + '</b> (f = ' + mx + ')') + '<br><small>แกนนอนคือขอบชั้น แท่งจึงติดกัน</small>';
    }
  };

  /* ---------- ข้อมูลแจกแจงความถี่ ---------- */
  const grouped = {
    control: (p, st) => 'ความถี่ของชั้น ' + p.classes[st.sel][0] + '–' + p.classes[st.sel][1],
    values: () => range(0, 15, 1),
    init: (p) => ({ f: p.f.slice(), sel: 0 }),
    current: (p, st) => st.f[st.sel],
    set(p, st, v) { st.f[st.sel] = v; },
    items: (p) => p.classes.map((c) => c[0] + '–' + c[1]),
    calc: (p, st) => S.grouped(p.classes.map((c, i) => [c[0], c[1], st.f[i]]), 0.5),
    draw(p, st) {
      const g = this.calc(p, st), c = p.classes, base = 206, top = Math.max(5, Math.ceil(Math.max.apply(null, st.f) / 5) * 5), Y = (f) => base - f / top * 172;
      const lo = c[0][0] - 0.5, hi = c[c.length - 1][1] + 0.5, X = (b) => 40 + (b - lo) / (hi - lo) * (W - 56);
      let s = '';
      for (let v = 0; v <= top; v += top / 5) s += line(40, Y(v), W - 8, Y(v), 'bar-grid') + text(34, Y(v) + 4, fmt(v), 'dp-tick', 'end');
      if (g.N) { const sd = Math.sqrt(g.varP), a = Math.max(lo, g.mean - sd), b = Math.min(hi, g.mean + sd); s += rect(X(a), 22, X(b) - X(a), base - 22, 'lp-band'); }
      c.forEach((x, i) => { s += rect(X(x[0] - 0.5), Y(st.f[i]), X(x[1] + 0.5) - X(x[0] - 0.5), base - Y(st.f[i]), 'lp-hbar' + (i === st.sel ? ' now' : '')) + text((X(x[0] - 0.5) + X(x[1] + 0.5)) / 2, base + 18, String((x[0] + x[1]) / 2)); });
      if (g.N) s += line(X(g.mean), 20, X(g.mean), base, 'lp-mean') + text(X(g.mean), 14, 'เฉลี่ย', 'lp-mean-t');
      return svgOf(232, s + line(40, base, W - 8, base, 'dp-axis'));
    },
    read(p, st) {
      const g = this.calc(p, st);
      if (!g.N) return 'ยังไม่มีข้อมูล ลองเพิ่มความถี่';
      return 'N = ' + g.N + ' · Σfx = ' + fmt(g.sfx) + ' · Σfx² = ' + fmt(g.sfx2) + '<br>μ = <b>' + fmt(g.mean) + '</b> · σ² = ' + fmt(g.varP) + ' · σ = <b class="lp-c2">' + fmt(Math.sqrt(g.varP)) + '</b><br><small>ตัวเลขใต้แท่งคือจุดกึ่งกลางชั้น · แถบสีคือ μ ± σ</small>';
    }
  };

  /* ---------- บวก/คูณค่าคงที่ ---------- */
  const spread = {
    control: (p, st, mode) => (mode === 'mul' ? 'คูณทุกค่าด้วย' : 'บวกทุกค่าด้วย'),
    values: (p, mode) => (mode === 'mul' ? p.muls : p.adds),
    init: (p) => ({ add: p.adds[Math.floor(p.adds.length / 2)], mul: p.muls[1] }),
    current: (p, st, mode) => st[mode],
    set(p, st, v, mode) { st[mode] = v; },
    modes: () => [['add', 'บวกค่าคงที่'], ['mul', 'คูณค่าคงที่']],
    data: (p, st, mode) => p.data.map((v) => (mode === 'mul' ? v * st.mul : v + st.add)),
    draw(p, st, mode) {
      const d = this.data(p, st, mode), hi = Math.max.apply(null, p.data) * Math.max.apply(null, p.muls), top = Math.ceil(Math.max(hi, Math.max.apply(null, p.data) + Math.max.apply(null, p.adds)) / 10) * 10;
      const a = axisX(0, top, 78), b = axisX(0, top, 176);
      return svgOf(204, text(PL, 16, 'ข้อมูลเดิม', 'dp-tick', 'start') + a.s + stack(p.data, a.X, 78, 'lp-dot', 44) + text(PL, 114, 'ข้อมูลใหม่', 'dp-tick', 'start') + b.s + stack(d, b.X, 176, 'lp-dot alt', 44));
    },
    read(p, st, mode) {
      const o = S.describe(p.data), d = this.data(p, st, mode), x = S.describe(d);
      const row = (name, u, v) => '<tr><th scope="row">' + name + '</th><td>' + fmt(u) + '</td><td>' + fmt(v) + '</td></tr>';
      return (mode === 'mul' ? 'y = ' + st.mul + 'x' : 'y = x + ' + st.add) + '<table class="lp-tbl"><thead><tr><th></th><th>เดิม</th><th>ใหม่</th></tr></thead><tbody>' + row('ค่าเฉลี่ย μ', o.mean, x.mean) + row('σ', o.sdP, x.sdP) + row('C.V. (%)', o.sdP / o.mean * 100, x.sdP / x.mean * 100) + '</tbody></table>';
    }
  };

  /* ---------- เทียบแผนภาพกล่อง ---------- */
  const boxes = {
    control: (p, st, mode) => (mode === 'scale' ? 'ขยายการกระจายของกลุ่ม B (กี่เท่า)' : 'เลื่อนกลุ่ม B ทั้งชุด'),
    values: (p, mode) => (mode === 'scale' ? [0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6] : range(-20, 20, 2)),
    init: () => ({ shift: 8, scale: 1 }),
    current: (p, st, mode) => st[mode],
    set(p, st, v, mode) { st[mode] = v; },
    modes: () => [['shift', 'เลื่อนระดับ'], ['scale', 'เปลี่ยนการกระจาย']],
    b(p, st) { const m = S.describe(p.B).median; return p.B.map((v) => S.clean(m + (v - m) * st.scale + st.shift)); },
    draw(p, st) {
      const B = this.b(p, st), a = axisX(p.axis[0], p.axis[1], 150);
      return svgOf(178, text(PL, 18, 'กลุ่ม A', 'dp-tick', 'start') + boxShape(p.A, a.X, 40, '') + text(PL, 84, 'กลุ่ม B', 'dp-tick', 'start') + boxShape(B, a.X, 108, 'alt') + a.s);
    },
    read(p, st) {
      const x = S.describe(p.A), y = S.describe(this.b(p, st));
      const row = (name, u, v) => '<tr><th scope="row">' + name + '</th><td>' + fmt(u) + '</td><td>' + fmt(v) + '</td></tr>';
      return '<table class="lp-tbl"><thead><tr><th></th><th>A</th><th>B</th></tr></thead><tbody>' + row('มัธยฐาน', x.median, y.median) + row('IQR', x.iqr, y.iqr) + row('พิสัย', x.max - x.min, y.max - y.min) + '</tbody></table>';
    }
  };

  const KINDS = { sort: { cards: true }, sample, cats, axis, points, hist, grouped, spread, boxes };

  /* ---------- ข้อมูลของกิจกรรม ---------- */
  // ประชากรสมมติ สร้างด้วย seed คงที่ ทุกเครื่องจึงเห็นชุดเดียวกัน
  const makePop = (seed, n, f) => { const r = rng(seed); return Array.from({ length: n }, (_, i) => f(r, i)); };
  const heights = makePop(41, 100, (r) => 150 + Math.floor(r() * 13) + Math.floor(r() * 13));
  const riders = makePop(95, 100, (r) => (r() < 0.4 ? 1 : 0));
  const reading = makePop(12, 100, (r, i) => (i < 40 ? 6 + Math.floor(r() * 5) : 1 + Math.floor(r() * 5)));   // แถว 1–4 คือสมาชิกห้องสมุด
  const scores = [33, 36, 38, 41, 42, 44, 45, 47, 48, 49, 50, 51, 52, 52, 53, 54, 55, 55, 56, 57, 58, 59, 60, 61, 63, 64, 66, 68, 71, 74];
  const twoGroups = [32, 33, 34, 35, 35, 36, 36, 37, 37, 38, 38, 39, 39, 40, 41, 58, 59, 60, 60, 61, 61, 62, 62, 63, 63, 64, 64, 65, 66, 68];
  const CL = [[10, 19], [20, 29], [30, 39], [40, 49], [50, 59]];

  const sortSet = (name, bins, think, answer, items) => ({ name, bins, think, answer, items });

  const LESSONS = {
    101: { kind: 'sort', title: 'คำว่า "สถิติ" และกระบวนการทางสถิติ', presets: [
      sortSet('คำว่าสถิติหมายถึงอะไร', ['ตัวเลขหรือข้อมูลที่บันทึก', 'วิชา (สถิติศาสตร์)'], 'ดูบริบทของประโยค ว่าพูดถึงตัวเลขหรือพูดถึงศาสตร์', 'คำเดียวกันมีได้สองความหมาย ต้องดูจากบริบท', [
        ['สถิติการมาเรียนของห้อง ม.6/1 เดือนนี้คือ 96%', 0, 'พูดถึงตัวเลขที่บันทึกไว้'], ['พี่สาวเลือกเรียนสถิติในมหาวิทยาลัย', 1, 'พูดถึงสาขาวิชา'], ['นักกีฬาทำลายสถิติวิ่ง 100 เมตรของจังหวัด', 0, 'พูดถึงเวลาที่เคยบันทึกไว้'],
        ['ครูใช้ความรู้ด้านสถิติวางแผนวิเคราะห์ข้อมูลโครงงาน', 1, 'พูดถึงความรู้ของศาสตร์'], ['สถิติอุบัติเหตุช่วงสงกรานต์ปีที่แล้ว', 0, 'พูดถึงตัวเลขที่รวบรวมไว้'], ['วิชาสถิติสอนวิธีสรุปผลจากข้อมูล', 1, 'พูดถึงวิชา']]),
      sortSet('อยู่ขั้นใดของกระบวนการ', ['เก็บรวบรวม', 'จัดระเบียบ', 'วิเคราะห์', 'แปลความหมาย'], 'ถามตัวเองว่าตอนนี้กำลังได้ข้อมูลมา จัดมัน คำนวณ หรือบอกความหมาย', 'ลำดับคือ เก็บรวบรวม → จัดระเบียบ → วิเคราะห์ → แปลความหมาย', [
        ['แจกแบบสอบถามถามเวลานอนของเพื่อน', 0, 'เป็นการได้ข้อมูลมา'], ['นำคำตอบมาทำตารางความถี่', 1, 'เป็นการจัดข้อมูลให้อ่านง่าย'], ['คำนวณเวลานอนเฉลี่ยของแต่ละห้อง', 2, 'เป็นการคำนวณจากข้อมูล'], ['สรุปว่าคำตอบบอกอะไรเกี่ยวกับการพักผ่อนของห้องเรา', 3, 'เป็นการบอกความหมายของผล'],
        ['วัดส่วนสูงของนักเรียนทีละคน', 0, 'เป็นการได้ข้อมูลมา'], ['เรียงคะแนนจากน้อยไปมาก', 1, 'เป็นการจัดข้อมูล'], ['หาร้อยละของผู้ที่ตอบว่าชอบ', 2, 'เป็นการคำนวณจากข้อมูล'], ['อธิบายว่าตัวเลขที่ได้ตอบคำถามที่ตั้งไว้อย่างไร', 3, 'เป็นการบอกความหมาย']])
    ] },
    102: { kind: 'sample', title: 'สุ่มตัวอย่าง แล้วเทียบค่าสถิติกับพารามิเตอร์', presets: [
      { name: 'ส่วนสูงเฉลี่ยของนักเรียน 100 คน', pop: heights, sizes: [5, 10, 20, 40, 80, 100], unit: 'ซม.', pname: 'ส่วนสูงเฉลี่ย', think: 'กดสุ่มหลายรอบที่ n = 5 แล้วลอง n = 40 ค่าสถิติแกว่งต่างกันไหม', answer: 'พารามิเตอร์มีค่าเดียว แต่ค่าสถิติเปลี่ยนตามตัวอย่าง ตัวอย่างใหญ่ขึ้นค่าสถิติมักแกว่งน้อยลง และเมื่อ n = 100 คือสำรวจครบทั้งประชากร' },
      { name: 'ร้อยละคนมาด้วยรถจักรยานยนต์', pop: riders, prop: true, sizes: [5, 10, 20, 40, 80, 100], pname: 'ร้อยละ', think: 'จุดสีเข้มคือคนที่มาด้วยรถจักรยานยนต์ ตัวอย่างที่ถูกวงให้ร้อยละเท่าประชากรหรือไม่', answer: 'ร้อยละจากตัวอย่างเป็นค่าสถิติ ใช้ประมาณร้อยละของประชากรได้แต่อาจคลาดเคลื่อน' }
    ] },
    103: { kind: 'sort', title: 'จำแนกข้อมูลตามแหล่งที่มาและระยะเวลา', presets: [
      sortSet('แหล่งที่มา', ['ปฐมภูมิ', 'ทุติยภูมิ'], 'ผู้ใช้เก็บเอง หรือนำของที่ผู้อื่นเก็บไว้มาใช้', 'ดูว่าผู้ใช้ข้อมูลเป็นคนเก็บจากแหล่งโดยตรงหรือไม่', [
        ['นักเรียนชั่งน้ำหนักเพื่อนในห้องเองเพื่อทำโครงงาน', 0, 'เก็บจากแหล่งโดยตรง'], ['ใช้จำนวนประชากรจากรายงานของสำนักงานสถิติ', 1, 'นำข้อมูลที่ผู้อื่นเก็บไว้มาใช้'], ['สัมภาษณ์แม่ค้าในตลาดด้วยตนเอง', 0, 'เก็บจากแหล่งโดยตรง'],
        ['คัดลอกปริมาณฝนจากเว็บกรมอุตุนิยมวิทยา', 1, 'ผู้อื่นเป็นผู้เก็บ'], ['ทดลองปลูกต้นถั่วแล้ววัดความสูงทุกวัน', 0, 'ได้จากการทดลองของตนเอง'], ['นำผลสำรวจในหนังสือพิมพ์มาใช้', 1, 'ผู้อื่นเป็นผู้เก็บ']]),
      sortSet('ระยะเวลา', ['อนุกรมเวลา', 'ตัดขวาง'], 'เรื่องเดียวตามหลายช่วงเวลา หรือหลายหน่วยในช่วงเวลาเดียว', 'อนุกรมเวลาใช้ดูการเปลี่ยนแปลง ตัดขวางใช้ดูหรือเทียบสภาพในช่วงเดียว', [
        ['จำนวนนักเรียนของโรงเรียนตั้งแต่ปี 2563 ถึง 2568', 0, 'เรื่องเดียวหลายปีเรียงกัน'], ['คะแนนสอบกลางภาคของ 5 ห้อง ในภาคเรียนนี้', 1, 'หลายห้องในช่วงเวลาเดียว'], ['อุณหภูมิที่บุรีรัมย์ทุกวันตลอดเดือนเมษายน', 0, 'ติดตามต่อเนื่องตามวัน'],
        ['ราคาข้าวสารของร้าน 10 ร้าน ในวันนี้', 1, 'หลายร้านในวันเดียว'], ['ส่วนสูงของเด็กคนหนึ่งวัดทุกปีจนอายุ 12 ปี', 0, 'คนเดียวหลายช่วงเวลา'], ['จำนวนผู้ป่วยของทุกจังหวัดในสัปดาห์เดียวกัน', 1, 'หลายจังหวัดในช่วงเดียว']])
    ] },
    104: { kind: 'sort', title: 'ข้อมูลชนิดใด', presets: [
      sortSet('ชุดที่ 1', ['เชิงคุณภาพ', 'เชิงปริมาณ ไม่ต่อเนื่อง', 'เชิงปริมาณ ต่อเนื่อง'], 'ถามก่อนว่าบอกกลุ่มหรือบอกปริมาณ แล้วค่อยถามว่านับหรือวัด', 'ตัวเลขที่เป็นรหัสยังเป็นเชิงคุณภาพ และค่าที่ได้จากการวัดแล้วปัดเศษยังเป็นต่อเนื่อง', [
        ['หมู่เลือด', 0, 'บอกกลุ่ม'], ['จำนวนพี่น้อง', 1, 'ได้จากการนับ'], ['น้ำหนักกระเป๋านักเรียน', 2, 'ได้จากการวัด'], ['หมายเลขเสื้อนักกีฬา', 0, 'ตัวเลขใช้เป็นชื่อ'],
        ['จำนวนข้อที่ตอบถูก', 1, 'ได้จากการนับ'], ['เวลาวิ่ง 100 เมตร', 2, 'ได้จากการวัด'], ['สีที่ชอบ', 0, 'บอกกลุ่ม'], ['ส่วนสูงที่จดเป็นเซนติเมตรเต็ม', 2, 'วัดแล้วปัดค่า ยังเป็นต่อเนื่อง']]),
      sortSet('ชุดที่ 2', ['เชิงคุณภาพ', 'เชิงปริมาณ ไม่ต่อเนื่อง', 'เชิงปริมาณ ต่อเนื่อง'], 'ระวังตัวเลขที่บวกลบกันแล้วไม่มีความหมาย', 'ตัดสินจากความหมายของค่า ไม่ใช่จากการที่เขียนเป็นตัวเลข', [
        ['รหัสไปรษณีย์', 0, 'ตัวเลขใช้เป็นรหัส'], ['จำนวนรถที่ผ่านหน้าโรงเรียนใน 1 ชั่วโมง', 1, 'ได้จากการนับ'], ['อุณหภูมิห้อง', 2, 'ได้จากการวัด'], ['ระดับความพอใจ: มาก ปานกลาง น้อย', 0, 'บอกระดับเป็นกลุ่ม'],
        ['จำนวนหน้าของหนังสือ', 1, 'ได้จากการนับ'], ['ปริมาณน้ำที่ดื่มต่อวัน', 2, 'ได้จากการวัด']])
    ] },
    105: { kind: 'sort', title: 'เลือกการนำเสนอให้ตรงกับคำถาม', presets: [
      sortSet('ควรใช้กราฟแบบใด', ['แผนภูมิแท่ง', 'แผนภูมิวงกลม', 'กราฟเส้น', 'แผนภาพจุดหรือฮิสโทแกรม'], 'คำถามต้องการเทียบกลุ่ม ดูสัดส่วน ดูตามเวลา หรือดูการกระจาย', 'เทียบกลุ่มใช้แท่ง · สัดส่วนใช้วงกลม · ตามเวลาใช้เส้น · การกระจายใช้แผนภาพจุดหรือฮิสโทแกรม', [
        ['เทียบจำนวนสมาชิกของ 5 ชมรม', 0, 'เทียบระหว่างกลุ่ม'], ['ดูว่าค่าใช้จ่ายแต่ละหมวดเป็นสัดส่วนเท่าใดของเงินทั้งหมด', 1, 'สัดส่วนของทั้งหมด'], ['ดูการเปลี่ยนแปลงของอุณหภูมิทุกชั่วโมง', 2, 'เปลี่ยนตามเวลา'], ['ดูการกระจายของคะแนนสอบ 40 คน', 3, 'ดูการกระจาย'],
        ['เทียบยอดบริจาคของแต่ละห้อง', 0, 'เทียบระหว่างกลุ่ม'], ['แสดงว่าเวลา 24 ชั่วโมงแบ่งให้กิจกรรมใดกี่ส่วน', 1, 'สัดส่วนของทั้งหมด'], ['ดูจำนวนนักเรียนของโรงเรียนย้อนหลัง 10 ปี', 2, 'เปลี่ยนตามเวลา'], ['ดูว่าเวลาเดินทางของนักเรียนเกาะกลุ่มอยู่ช่วงใด', 3, 'ดูการกระจาย']])
    ] },
    106: { kind: 'sample', title: 'ตัวอย่างใหญ่ช่วยแก้ความเอนเอียงได้ไหม', presets: [
      { name: 'ชั่วโมงอ่านหนังสือต่อสัปดาห์', pop: reading, biasN: 40, sizes: [5, 10, 20, 40], unit: 'ชม.', pname: 'ค่าเฉลี่ย', modes: [['random', 'สุ่มจากทุกคน'], ['biased', 'ถามเฉพาะสมาชิกห้องสมุด']], think: 'สี่แถวบน (40 คน) คือสมาชิกห้องสมุด ลองถามเฉพาะกลุ่มนี้แล้วเพิ่ม n จนถึง 40', answer: 'การถามเฉพาะสมาชิกห้องสมุดให้ค่าสูงกว่าความจริงทุกครั้ง แม้เพิ่มขนาดตัวอย่าง เพราะตัวอย่างไม่เป็นตัวแทนของประชากร' },
      { name: 'ส่วนสูงของนักเรียน 100 คน', pop: heights, biasN: 40, sizes: [5, 10, 20, 40], unit: 'ซม.', pname: 'ส่วนสูงเฉลี่ย', modes: [['random', 'สุ่มจากทุกคน'], ['biased', 'ถามเฉพาะสี่แถวแรก']], think: 'ครั้งนี้สี่แถวแรกไม่ได้ต่างจากคนอื่นชัดเจน ค่าจะคลาดมากเท่าชุดห้องสมุดไหม', answer: 'ความเอนเอียงจะแรงเมื่อกลุ่มที่ถูกเลือกต่างจากคนอื่นในเรื่องที่วัด การสุ่มจากทุกคนป้องกันได้โดยไม่ต้องรู้ล่วงหน้าว่ากลุ่มใดต่าง' }
    ] },
    201: { kind: 'sort', title: 'ตรวจข้อมูลดิบก่อนนับ', presets: [
      sortSet('วิธีเดินทาง (เลือก 1 ข้อ)', ['นับได้เลย', 'เขียนต่างกัน ต้องจัดให้ตรงกัน', 'กำกวมหรือเป็นไปไม่ได้ ต้องตรวจสอบ', 'ตอบเกินหรือส่งซ้ำ ใช้เกณฑ์จัดการ'], 'หมวดที่กำหนดคือ รถจักรยานยนต์ รถรับส่ง เดิน และรถยนต์', 'ไม่เดาคำตอบ เก็บต้นฉบับไว้ และจดเกณฑ์กับการแก้ไขทุกครั้ง', [
        ['รถจักรยานยนต์', 0, 'ตรงกับหมวดที่กำหนด'], ['มอไซค์', 1, 'หมายถึงรถจักรยานยนต์ แต่เขียนต่างกัน'], ['motorcycle', 1, 'ความหมายเดียวกัน เขียนต่างภาษา'], ['ยานอวกาศ', 2, 'เป็นไปไม่ได้ในบริบทนี้'],
        ['แล้วแต่วัน', 2, 'กำกวม ระบุหมวดไม่ได้'], ['เดิน และ รถรับส่ง', 3, 'ตอบสองข้อทั้งที่ให้เลือกข้อเดียว'], ['แบบตอบรับของเลขที่ 7 มีสองใบเหมือนกัน', 3, 'ส่งซ้ำ ต้องไม่นับสองครั้ง'], ['เดิน', 0, 'ตรงกับหมวดที่กำหนด']])
    ] },
    202: { kind: 'cats', title: 'เปลี่ยนความถี่ ดูตารางและฐานนิยม', presets: [
      { name: 'วิธีเดินทางมาโรงเรียน', cats: ['จักรยานยนต์', 'รถรับส่ง', 'เดิน', 'รถยนต์'], f: [14, 10, 6, 10], think: 'ปรับอย่างไรให้มีฐานนิยมสองหมวด', answer: 'ทำให้ความถี่สูงสุดเท่ากันสองหมวด เช่น รถจักรยานยนต์และรถรับส่งเป็น 14 เท่ากัน ร้อยละรวมยังเป็น 100 (อาจคลาดเล็กน้อยจากการปัด)' },
      { name: 'ผลไม้ที่ชอบ', cats: ['กล้วย', 'ส้ม', 'มะม่วง', 'แตงโม'], f: [9, 9, 12, 6], think: 'ทำให้ชุดนี้ไม่มีฐานนิยมได้อย่างไร', answer: 'เมื่อทุกหมวดมีความถี่เท่ากัน จึงไม่มีหมวดใดพบมากกว่าหมวดอื่น คือไม่มีฐานนิยม' }
    ] },
    203: { kind: 'cats', title: 'แผนภูมิวงกลมและแผนภูมิรูปภาพ', presets: [
      { name: 'กีฬาที่ชอบ', cats: ['ฟุตบอล', 'วอลเลย์บอล', 'แบดมินตัน'], f: [18, 12, 6], modes: [['pie', 'วงกลม'], ['picto', 'รูปภาพ']], unit: 6, who: 'คน', think: 'ถ้าเพิ่มความถี่ทุกหมวดเป็นสองเท่า มุมของแต่ละหมวดเปลี่ยนไหม', answer: 'มุมไม่เปลี่ยน เพราะมุมขึ้นกับสัดส่วน f ÷ N แต่แผนภูมิรูปภาพจะมีจำนวนรูปเพิ่มเป็นสองเท่า' },
      { name: 'หนังสือที่ยืม', cats: ['นิยาย', 'การ์ตูน', 'สารคดี'], f: [20, 30, 10], modes: [['pie', 'วงกลม'], ['picto', 'รูปภาพ']], unit: 10, who: 'เล่ม', think: 'ทำให้การ์ตูนมีมุม 180° ได้อย่างไร', answer: 'ให้ความถี่ของการ์ตูนเป็นครึ่งหนึ่งของ N ซึ่งค่าเริ่มต้น 30 จาก 60 ก็ได้ 180° พอดี' }
    ] },
    204: { kind: 'cats', title: 'แผนภูมิแท่งแนวตั้งและแนวนอน', presets: [
      { name: 'เครื่องดื่มที่ขายได้', cats: ['ชาเย็น', 'โกโก้', 'น้ำผลไม้', 'นมสด'], f: [25, 18, 12, 5], modes: [['bar', 'แนวตั้ง'], ['hbar', 'แนวนอน']], think: 'ชื่อหมวดยาว แบบใดอ่านง่ายกว่า', answer: 'แนวนอนอ่านชื่อหมวดยาวได้ง่ายกว่า ทั้งสองแบบแกนจำนวนต้องเริ่มที่ 0' },
      { name: 'ขยะรีไซเคิล (กิโลกรัม)', cats: ['พลาสติก', 'กระดาษ', 'โลหะ', 'แก้ว'], f: [32, 24, 9, 15], modes: [['bar', 'แนวตั้ง'], ['hbar', 'แนวนอน']], think: 'ทำให้แท่งพลาสติกยาวเป็นสองเท่าของแท่งแก้ว', answer: 'ตั้งความถี่ให้เป็นสองเท่ากัน เช่น 30 กับ 15 ความยาวแท่งแปรตามจำนวนเมื่อแกนเริ่มที่ 0' }
    ] },
    2: { kind: 'hist', title: 'เปลี่ยนความกว้างชั้น รูปร่างเปลี่ยนอย่างไร', presets: [
      { name: 'คะแนนสอบ 30 คน', data: scores, from: 31, widths: [2, 5, 10, 20], think: 'ชั้นแคบเกินไปและกว้างเกินไป ทำให้อ่านยากอย่างไร', answer: 'ชั้นแคบเกินไปกราฟเป็นซี่ ๆ ชั้นกว้างเกินไปรายละเอียดหาย แต่ความถี่รวมยังเท่ากับ 30 เสมอ' },
      { name: 'ข้อมูลที่มีสองกลุ่ม', data: twoGroups, from: 31, widths: [2, 5, 10, 20], think: 'ที่ I = 20 ยังเห็นว่าข้อมูลแยกเป็นสองกลุ่มไหม', answer: 'I = 20 เหลือแท่งสูงเท่ากันสองแท่งติดกัน ช่องว่างตรงกลางหายไป ส่วน I = 5 เห็นสองกลุ่มชัด' }
    ] },
    4: { kind: 'points', title: 'ค่าเฉลี่ยคือจุดสมดุล', presets: [
      { name: 'ลากจุดให้ไกล', show: 'mean', data: [4, 5, 6, 7, 8], start: 6, range: [0, 24], axis: [0, 24], think: 'ผลรวมของ (x − ค่าเฉลี่ย) เปลี่ยนไหม', answer: 'ค่าเฉลี่ยขยับตามจุดที่ลาก แต่ผลรวมของระยะเบี่ยงเบน Σ(x − x̄) เป็น 0 เสมอ' },
      { name: 'ต้องได้คะแนนเท่าใด', show: 'mean', data: [12, 13, 13, 14, 15, 16], start: 10, range: [0, 20], axis: [0, 20], think: 'ครั้งที่ 7 ต้องได้เท่าใด ค่าเฉลี่ยจึงเป็น 14', answer: 'ต้องได้ 15 เพราะผลรวมต้องเป็น 7 × 14 = 98 และหกครั้งแรกรวมได้ 83' }
    ] },
    5: { kind: 'points', title: 'มัธยฐานกับฐานนิยมขยับอย่างไร', presets: [
      { name: 'ลากค่าสุดโต่ง', show: 'median', data: [3, 4, 5, 5, 6], start: 7, range: [0, 40], axis: [0, 40], think: 'เมื่อจุดชมพูเป็น 40 ค่ากลางตัวใดเปลี่ยนมาก', answer: 'ที่ 40 มัธยฐานยังเป็น 5 แต่ค่าเฉลี่ยเป็น 10.5 มัธยฐานจึงทนต่อค่าสุดโต่ง' },
      { name: 'ฐานนิยมสองค่า', show: 'median', data: [2, 2, 3, 7, 7], start: 4, range: [0, 10], axis: [0, 10], think: 'ตั้งจุดชมพูเท่าใดจึงเหลือฐานนิยมค่าเดียวคือ 7', answer: 'ตั้งเป็น 7 จะมี 7 สามตัว มากกว่า 2 ที่มีสองตัว' }
    ] },
    6: { kind: 'points', title: 'พิสัยกับ IQR', presets: [
      { name: 'มีค่าไกลออกไป', show: 'range', data: [10, 12, 13, 15, 16, 18], start: 19, range: [0, 60], axis: [0, 60], think: 'ลากจุดไปที่ 60 พิสัยกับ IQR ตัวใดเปลี่ยนมาก', answer: 'ที่ 60 พิสัยเป็น 50 แต่ IQR ยังเป็น 6 เพราะ IQR ดูเฉพาะช่วงกลาง 50%' },
      { name: 'ขยับค่าตรงกลาง', show: 'range', data: [20, 21, 22, 38, 39, 40], start: 30, range: [20, 40], axis: [16, 44], think: 'เลื่อนจุดชมพูระหว่าง 20 ถึง 40 พิสัยเปลี่ยนไหม', answer: 'พิสัยเป็น 20 ตลอด เพราะค่าต่ำสุดและสูงสุดไม่เปลี่ยน พิสัยไม่บอกว่าข้อมูลตรงกลางกระจายอย่างไร' }
    ] },
    7: { kind: 'points', title: 'ส่วนเบี่ยงเบนมาตรฐานกับระยะจากค่าเฉลี่ย', presets: [
      { name: 'ลากหนึ่งค่า', show: 'sd', data: [2, 4, 4, 4, 5, 5, 7], start: 9, range: [0, 20], axis: [0, 20], think: 'ลากจุดออกไปไกล แถบ μ ± σ กว้างขึ้นไหม', answer: 'ที่ 9 ได้ μ = 5 และ σ = 2 เมื่อจุดห่างจากค่าเฉลี่ยมากขึ้น σ มากขึ้น' },
      { name: 'ทุกค่าเท่ากัน', show: 'sd', data: [6, 6, 6, 6, 6], start: 6, range: [0, 18], axis: [0, 18], think: 'เมื่อทุกค่าเท่ากัน σ เป็นเท่าใด', answer: 'σ = 0 เมื่อจุดชมพูเป็น 6 และมากขึ้นเมื่อออกห่างจาก 6 ไม่ว่าทางซ้ายหรือขวา σ ไม่ติดลบ' }
    ] },
    8: { kind: 'grouped', title: 'ปรับความถี่ ดูค่าเฉลี่ยและ σ', presets: [
      { name: 'สมมาตร', classes: CL, f: [3, 6, 10, 6, 3], think: 'เพิ่มความถี่ชั้นแรกและชั้นสุดท้ายเท่า ๆ กัน σ เปลี่ยนอย่างไร', answer: 'ค่าเฉลี่ยคงอยู่ที่ 34.5 แต่ σ มากขึ้น เพราะข้อมูลอยู่ไกลค่าเฉลี่ยมากขึ้น' },
      { name: 'เบ้ขวา', classes: CL, f: [10, 8, 4, 2, 1], think: 'เพิ่มความถี่ชั้นสุดท้าย ค่าเฉลี่ยขยับไปทางใด', answer: 'ค่าเฉลี่ยขยับไปทางขวาตามข้อมูลที่เพิ่ม' }
    ] },
    9: { kind: 'spread', title: 'บวกกับคูณ มีผลต่อ C.V. ต่างกัน', presets: [
      { name: 'ข้อมูลชุดเล็ก', data: [4, 6, 7, 8, 10], adds: range(0, 14, 1), muls: [1, 2, 3, 4, 5], think: 'บวก 7 แล้ว C.V. เปลี่ยนไหม คูณ 3 ล่ะ', answer: 'บวก 7: σ เท่าเดิมแต่ค่าเฉลี่ยเป็นสองเท่า C.V. จึงเหลือครึ่งเดียว ส่วนการคูณทำให้ μ และ σ เพิ่มเท่ากัน C.V. จึงไม่เปลี่ยน' },
      { name: 'เงินเดือนสมมติ (พันบาท)', data: [14, 15, 16, 17, 18], adds: range(0, 20, 1), muls: [1, 2, 3], think: 'ขึ้นเงินเดือนเท่ากันทุกคน กับขึ้นเป็นเท่าตัว ความเหลื่อมล้ำเชิงสัมพัทธ์ต่างกันไหม', answer: 'ขึ้นเท่ากันทุกคนทำให้ C.V. ลดลง ส่วนขึ้นเป็นเท่าตัว C.V. เท่าเดิม' }
    ] },
    10: { kind: 'points', title: 'เลือกค่าเฉลี่ยกับ σ หรือมัธยฐานกับ IQR', presets: [
      { name: 'รายได้ (พันบาท)', show: 'choose', data: [15, 20, 20, 25, 30, 35], start: 40, range: [15, 120], step: 5, axis: [0, 125], think: 'เมื่อมีคนรายได้ 120 พันบาท คู่ใดยังแทนคนส่วนใหญ่ได้', answer: 'ที่ 120 ค่าเฉลี่ยประมาณ 37.86 สูงกว่าคนอื่นทุกคนที่เหลือ แต่มัธยฐานยังเป็น 25 ควรใช้มัธยฐานกับ IQR' },
      { name: 'ส่วนสูง (ซม.)', show: 'choose', data: [160, 163, 165, 167, 170], start: 165, range: [155, 175], axis: [152, 178], think: 'เมื่อข้อมูลสมมาตร ค่ากลางสองตัวต่างกันมากไหม', answer: 'ที่ 165 ค่าเฉลี่ยและมัธยฐานเป็น 165 เท่ากัน ข้อมูลใกล้สมมาตรใช้ค่าเฉลี่ยกับ σ ได้' }
    ] },
    11: { kind: 'boxes', title: 'เทียบสองกลุ่มบนแกนเดียวกัน', presets: [
      { name: 'รูปร่างเดียวกัน', A: [52, 55, 58, 60, 62, 65, 68], B: [52, 55, 58, 60, 62, 65, 68], axis: [20, 100], think: 'เลื่อนกลุ่ม B ค่าใดเปลี่ยน ค่าใดคงเดิม', answer: 'การเลื่อนทั้งชุดเปลี่ยนมัธยฐาน แต่ IQR และพิสัยคงเดิม ส่วนการขยายการกระจายเปลี่ยน IQR และพิสัย' },
      { name: 'กระจายต่างกัน', A: [50, 58, 59, 60, 61, 62, 70], B: [45, 50, 55, 60, 65, 70, 75], axis: [10, 110], think: 'ตั้งการเลื่อนเป็น 0 มัธยฐานเท่ากันแล้วสองกลุ่มเหมือนกันไหม', answer: 'ไม่เหมือน มัธยฐานเท่ากันแต่ IQR ของ B มากกว่า A มาก ต้องดูการกระจายด้วย' }
    ] },
    12: { kind: 'axis', title: 'จับกลลวงของแกนกราฟ', presets: [
      { name: 'ยอดขายสองร้าน', cats: ['ร้าน ก', 'ร้าน ข'], f: [96, 100], u: '', top: 102, starts: [0, 20, 40, 60, 80, 90, 94], think: 'เลื่อนจุดเริ่มแกนไปที่ 94 ร้าน ข ดูขายดีกว่ากี่เท่า', answer: 'ดูเหมือนมากกว่า 3 เท่า ทั้งที่จริงมากกว่าเพียง 1.04 เท่า ต้องอ่านตัวเลขบนแกนก่อนเชื่อความสูง' },
      { name: 'ผลสำรวจความเห็น', cats: ['ไม่เห็นด้วย', 'เห็นด้วย'], f: [48, 52], u: '%', top: 54, starts: [0, 10, 20, 30, 40, 45, 47], think: 'แกนเริ่มที่เท่าใดจึงดูต่างกัน 5 เท่า', answer: 'เมื่อแกนเริ่มที่ 47 แท่งสูง 1 กับ 5 หน่วย ดูต่างกัน 5 เท่า ทั้งที่ข้อมูลต่างกันเพียง 4 จุดร้อยละ' }
    ] },
    13: { kind: 'points', title: 'ตามหาค่าผิดปกติ', presets: [
      { name: 'เวลารอรถ (นาที)', show: 'outlier', data: [4, 5, 5, 6, 7, 7, 8, 9], start: 10, range: [0, 40], axis: [-2, 42], think: 'ลากจุดชมพูไปทางขวา เริ่มเป็นค่าผิดปกติที่เท่าใด', answer: 'ตั้งแต่ 14 ขึ้นไปอยู่นอกรั้วบน 13.75 จึงเป็นค่าผิดปกติ ต้องตรวจสอบสาเหตุก่อนตัดสินใจว่าจะจัดการอย่างไร' },
      { name: 'อายุต้นกล้า (วัน)', show: 'outlier', data: [20, 22, 23, 24, 25, 26, 28], start: 21, range: [0, 40], axis: [-2, 42], think: 'ค่าต่ำแค่ไหนจึงอยู่นอกรั้วล่าง', answer: 'ตั้งแต่ 12 ลงมาอยู่ต่ำกว่ารั้วล่าง 12.625 จึงเป็นค่าผิดปกติ' }
    ] },
    14: { kind: 'sort', title: 'เลือกค่าสถิติก่อนนำเสนอ', presets: [
      sortSet('ควรรายงานด้วยอะไร', ['ค่าเฉลี่ยกับ σ', 'มัธยฐานกับ IQR', 'ฐานนิยม'], 'ดูชนิดข้อมูลก่อน แล้วดูรูปร่างการกระจาย', 'สมมาตรใช้ค่าเฉลี่ยกับ σ · เบ้หรือมีค่าสุดโต่งใช้มัธยฐานกับ IQR · เชิงคุณภาพใช้ฐานนิยม', [
        ['ส่วนสูงนักเรียนที่กระจายใกล้สมมาตร', 0, 'สมมาตร'], ['รายได้ครัวเรือนที่มีบางครัวเรือนสูงมาก', 1, 'มีค่าสุดโต่ง'], ['ขนาดเสื้อ S M L ที่สั่งมากที่สุด', 2, 'เป็นข้อมูลเชิงคุณภาพ'], ['เวลาเดินทางที่เบ้ขวา', 1, 'ข้อมูลเบ้'],
        ['คะแนนสอบที่กระจายสมมาตรรูประฆัง', 0, 'สมมาตร'], ['สีเสื้อกีฬาที่นักเรียนอยากได้', 2, 'เป็นข้อมูลเชิงคุณภาพ'], ['ราคาบ้านที่มีบ้านราคาสูงมากหลังเดียว', 1, 'มีค่าสุดโต่ง'], ['น้ำหนักข้าวบรรจุถุงจากเครื่องจักรที่กระจายสมมาตร', 0, 'สมมาตร']])
    ] }
  };

  if (isNode) { module.exports = { KINDS, LESSONS, setBoard, board }; return; }

  const DS = root.DS;
  function mount(host, conf) {
    const kind = KINDS[conf.kind];
    const pick = (list, label) => list.map((it, i) => '<button type="button" class="lp-chip" data-' + label + '="' + i + '">' + esc(it) + '</button>').join('');
    let preset = 0, mode = '', st = null, deck = null;
    const P = () => conf.presets[preset];
    const $ = (s) => host.querySelector(s);
    const press = (attr, on) => host.querySelectorAll('[data-' + attr + ']').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset[attr]) === on)));

    function frameHtml() {
      const modes = !kind.cards && kind.modes ? kind.modes(P()) : null, items = !kind.cards && kind.items ? kind.items(P()) : null;
      host.innerHTML =
        (conf.presets.length > 1 ? '<div class="lp-chips" role="group" aria-label="เลือกตัวอย่าง">' + pick(conf.presets.map((p) => p.name), 'p') + '</div>' : '') +
        (modes ? '<div class="lp-chips small" role="group" aria-label="เลือกวิธี">' + pick(modes.map((m) => m[1]), 'm') + '</div>' : '') +
        '<p class="lp-think">🤔 ' + esc(P().think) + '</p>' +
        (kind.cards ? '<div class="lp-deck"></div>' :
          (items ? '<div class="lp-chips small" role="group" aria-label="เลือกรายการที่จะปรับ">' + pick(items, 'i') + '</div>' : '') +
          '<svg class="lp-svg' + (kind.fromX ? ' drag' : '') + '" role="img"></svg>' +
          '<div class="lp-ctl"><button type="button" class="lp-step" data-s="-1" aria-label="ลดลงหนึ่งขั้น">−</button><input type="range" class="lp-range" min="0" step="1"><button type="button" class="lp-step" data-s="1" aria-label="เพิ่มหนึ่งขั้น">+</button></div>' +
          '<div class="lp-hint"></div>' +
          (kind.button ? '<div class="lp-act"><button type="button" class="btn btn-primary btn-sm" data-go="1">' + kind.button + '</button></div>' : '') +
          '<div class="lp-read"></div>') +
        '<details class="lp-answer"><summary>💡 คิดแล้ว ดูข้อสรุป</summary><p>' + esc(P().answer) + '</p></details>';
      press('p', preset);
      if (modes) press('m', modes.findIndex((m) => m[0] === mode));
    }
    function paint() {
      const list = kind.values(P(), mode), v = kind.current(P(), st, mode), idx = nearest(list, v), slider = $('.lp-range'), svg = $('.lp-svg');
      setBoard(host.clientWidth > 0 && host.clientWidth < 460);
      const out = kind.draw(P(), st, mode);
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + out.h);
      svg.innerHTML = out.body;
      $('.lp-read').innerHTML = kind.read(P(), st, mode);
      slider.max = list.length - 1; slider.value = idx;
      const label = kind.control(P(), st, mode);
      $('.lp-hint').textContent = label + ': ' + v;
      slider.setAttribute('aria-label', label);
      slider.setAttribute('aria-valuetext', String(v));
      svg.setAttribute('aria-label', 'กราฟ ' + P().name + ' · ' + $('.lp-read').textContent);
      if (kind.items) press('i', st.sel);
    }
    const step = (i) => { const list = kind.values(P(), mode); kind.set(P(), st, list[Math.max(0, Math.min(list.length - 1, i))], mode); paint(); };

    /* การ์ดจัดหมวด */
    function newDeck() {
      const order = P().items.map((_, i) => i);
      for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = order[i]; order[i] = order[j]; order[j] = t; }
      deck = { order, at: 0, score: 0, chosen: null };
    }
    function paintDeck() {
      const box = $('.lp-deck'), p = P(), total = deck.order.length;
      if (deck.at >= total) {
        box.innerHTML = '<div class="lp-card" role="status">🎉 ครบ ' + total + ' ใบ ตอบถูกครั้งแรก <b>' + deck.score + '</b> ใบ</div><div class="lp-act"><button type="button" class="btn btn-primary btn-sm" data-again="1">🔁 เล่นอีกรอบ</button></div>';
        return;
      }
      const it = p.items[deck.order[deck.at]], done = deck.chosen !== null, ok = deck.chosen === it[1];
      box.innerHTML = '<div class="lp-count">ใบที่ ' + (deck.at + 1) + ' / ' + total + ' · ถูก ' + deck.score + '</div><div class="lp-card">' + esc(it[0]) + '</div>' +
        '<div class="lp-bins">' + p.bins.map((b, i) => '<button type="button" class="lp-bin' + (done && i === it[1] ? ' right' : done && i === deck.chosen ? ' wrong' : '') + '" data-bin="' + i + '"' + (done ? ' disabled' : '') + '>' + (done && i === it[1] ? '✅ ' : done && i === deck.chosen ? '❌ ' : '') + esc(b) + '</button>').join('') + '</div>' +
        '<div class="lp-fb" role="status">' + (done ? (ok ? '<b>ถูกต้อง</b> · ' : '<b>ยังไม่ใช่</b> คำตอบคือ ' + esc(p.bins[it[1]]) + ' · ') + esc(it[2]) : '') + '</div>' +
        (done ? '<div class="lp-act"><button type="button" class="btn btn-primary btn-sm" data-next="1">ใบต่อไป ➜</button></div>' : '');
    }

    function choose(i) {
      preset = i;
      const modes = !kind.cards && kind.modes ? kind.modes(P()) : null;
      if (!modes) mode = ''; else if (!modes.some((m) => m[0] === mode)) mode = modes[0][0];
      frameHtml();
      if (kind.cards) { newDeck(); paintDeck(); } else { st = kind.init(P()); paint(); wire(); }
    }
    function wire() {
      const slider = $('.lp-range'), svg = $('.lp-svg');
      slider.addEventListener('input', () => step(Number(slider.value)));
      if (!kind.fromX) return;
      let dragging = false;
      const drag = (e) => { const m = svg.getScreenCTM(); if (!m) return; step(nearest(kind.values(P(), mode), kind.fromX(P(), (e.clientX - m.e) / m.a))); };
      svg.addEventListener('pointerdown', (e) => { dragging = true; try { svg.setPointerCapture(e.pointerId); } catch (err) { /* ไม่เป็นไร */ } drag(e); });
      svg.addEventListener('pointermove', (e) => { if (dragging) drag(e); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => svg.addEventListener(n, () => { dragging = false; }));
    }
    host.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const d = b.dataset;
      if (d.p !== undefined) choose(Number(d.p));
      else if (d.m !== undefined) { mode = kind.modes(P())[Number(d.m)][0]; press('m', Number(d.m)); paint(); }
      else if (d.i !== undefined) { st.sel = Number(d.i); paint(); }
      else if (d.s) step(nearest(kind.values(P(), mode), kind.current(P(), st, mode)) + Number(d.s));
      else if (d.go) { kind.act(P(), st, mode); paint(); }
      else if (d.bin !== undefined && deck.chosen === null) { deck.chosen = Number(d.bin); if (deck.chosen === P().items[deck.order[deck.at]][1]) deck.score++; paintDeck(); const n = host.querySelector('[data-next]'); if (n) n.focus({ preventScroll: true }); }
      else if (d.next) { deck.at++; deck.chosen = null; paintDeck(); }
      else if (d.again) { newDeck(); paintDeck(); }
    });
    choose(0);
  }

  // ต่อท้ายหัวข้อเนื้อหา หลัง lesson.js สร้างหน้าเสร็จ (โหลดสคริปต์นี้ต่อจาก lesson.js)
  document.addEventListener('ds:ready', () => {
    const no = Number(document.body.dataset.lesson), conf = LESSONS[no];
    const card = document.querySelector('#sec-concept > .card');
    if (!conf || !card || !DS) return;
    const h = document.createElement('h3');
    h.textContent = '🎮 ลองเล่น: ' + conf.title;
    const box = document.createElement('div');
    box.className = 'lp lp2';
    card.appendChild(h);
    card.appendChild(box);
    mount(box, conf);
  });
})(typeof window !== 'undefined' ? window : this);
