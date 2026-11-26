/* ==========================================================
   stats.js — ฟังก์ชันสถิติสำหรับเครื่องมือช่วยคิด (ใช้ได้ทั้งในเบราว์เซอร์และ Node.js)
   ตามหลักสูตร สสวท.: ควอร์ไทล์ข้อมูลดิบใช้ตำแหน่ง r(N+1)/4 ส่วนตารางใช้ L + I((rN/4 − F)/f)
   ========================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Stats = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const clean = (v) => parseFloat(Number(v).toFixed(10));
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const sortAsc = (a) => a.slice().sort((x, y) => x - y);
  // จัดรูปตัวเลข: ปัดทศนิยมไม่เกิน d ตำแหน่ง (ค่าเริ่มต้น 4) ตัดศูนย์ท้าย ใส่จุลภาคหลักพัน
  const fmt = (v, d) => {
    if (v === null || v === undefined || !isFinite(v)) return '–';
    const r = clean(Number(v).toFixed(d == null ? 4 : d));
    const parts = String(r).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
  };

  function quartile(s, r) {                         // s เรียงแล้ว
    const n = s.length, pos = r * (n + 1) / 4;
    if (pos <= 1) return s[0];
    if (pos >= n) return s[n - 1];
    const i = Math.floor(pos);
    return clean(s[i - 1] + (pos - i) * (s[i] - s[i - 1]));
  }

  /** สถิติบรรยายของข้อมูลดิบ; sample=true ใช้ n−1 เป็นหลัก */
  function describe(data) {
    const s = sortAsc(data), n = s.length;
    if (!n) return null;
    const mean = sum(s) / n;
    const ss = sum(s.map((v) => (v - mean) * (v - mean)));
    const freq = new Map();
    s.forEach((v) => freq.set(v, (freq.get(v) || 0) + 1));
    const mx = Math.max.apply(null, Array.from(freq.values()));
    const modes = mx === 1 ? [] : Array.from(freq).filter((e) => e[1] === mx).map((e) => e[0]);
    const q1 = quartile(s, 1), q3 = quartile(s, 3), iqr = clean(q3 - q1);
    const median = n % 2 ? s[(n - 1) / 2] : clean((s[n / 2 - 1] + s[n / 2]) / 2);
    const fl = clean(q1 - 1.5 * iqr), fh = clean(q3 + 1.5 * iqr);
    const varP = ss / n, varS = n > 1 ? ss / (n - 1) : NaN;
    return {
      n, sorted: s, sum: clean(sum(s)), mean, median, modes, modeCount: mx,
      min: s[0], max: s[n - 1], range: clean(s[n - 1] - s[0]), q1, q3, iqr, fenceLo: fl, fenceHi: fh,
      outliers: s.filter((v) => v < fl || v > fh), ss,
      varP, sdP: Math.sqrt(varP), varS, sdS: Math.sqrt(varS),
      cvP: mean !== 0 ? Math.sqrt(varP) / mean * 100 : NaN, cvS: mean !== 0 ? Math.sqrt(varS) / mean * 100 : NaN,
      sumSq: sum(s.map((v) => v * v))
    };
  }

  /** วิเคราะห์ตารางแจกแจงความถี่ classes = [[lo,hi,f],...], half = ครึ่งช่องว่างระหว่างชั้น */
  function grouped(classes, half) {
    half = half == null ? 0.5 : half;
    let cum = 0;
    const N = sum(classes.map((c) => c[2]));
    const rows = classes.map((c) => {
      cum += c[2];
      const mid = (c[0] + c[1]) / 2;
      return { lo: c[0], hi: c[1], f: c[2], bl: clean(c[0] - half), bu: clean(c[1] + half), mid: clean(mid), cum, fx: clean(c[2] * mid), fx2: clean(c[2] * mid * mid) };
    });
    if (!N) return { N: 0, rows };
    const sfx = sum(rows.map((r) => r.fx)), sfx2 = sum(rows.map((r) => r.fx2));
    const mean = sfx / N;
    const varP = sfx2 / N - mean * mean;
    const varS = N > 1 ? (sfx2 - sfx * sfx / N) / (N - 1) : NaN;
    const pos = (p) => {                              // หาค่าจากตำแหน่ง p ด้วย L + I(p − F)/f
      let F = 0;
      for (const r of rows) {
        if (F + r.f >= p && r.f > 0) return { row: r, F, val: clean(r.bl + (r.bu - r.bl) * (p - F) / r.f) };
        F += r.f;
      }
      return null;
    };
    const med = pos(N / 2), q1 = pos(N / 4), q3 = pos(3 * N / 4);
    const mxF = Math.max.apply(null, rows.map((r) => r.f));
    const mi = rows.findIndex((r) => r.f === mxF);
    const d1 = rows[mi].f - (mi > 0 ? rows[mi - 1].f : 0), d2 = rows[mi].f - (mi < rows.length - 1 ? rows[mi + 1].f : 0);
    const mode = d1 + d2 > 0 ? clean(rows[mi].bl + (rows[mi].bu - rows[mi].bl) * d1 / (d1 + d2)) : null;
    return {
      N, rows, half, sfx: clean(sfx), sfx2: clean(sfx2), mean, varP, sdP: Math.sqrt(Math.max(varP, 0)), varS, sdS: Math.sqrt(varS),
      cvP: mean ? Math.sqrt(Math.max(varP, 0)) / mean * 100 : NaN, med, q1, q3, iqr: q1 && q3 ? clean(q3.val - q1.val) : NaN,
      mode, modeRow: rows[mi], d1, d2
    };
  }

  /** จัดข้อมูลดิบเป็นตารางแจกแจงความถี่ (ขีดจำกัดจำนวนเต็มหรือทศนิยม 1 ตำแหน่ง) */
  function binData(data, start, width) {
    const dec = data.some((v) => Math.abs(v * 10 - Math.round(v * 10)) < 1e-9 && !Number.isInteger(v)) || !Number.isInteger(width) || !Number.isInteger(start);
    const unit = dec ? 0.1 : 1, half = dec ? 0.05 : 0.5;
    const mx = Math.max.apply(null, data);
    const classes = [];
    for (let lo = start; lo <= mx + 1e-9; lo = clean(lo + width)) {
      const hi = clean(lo + width - unit);
      classes.push([lo, hi, data.filter((v) => v >= lo - half + 1e-9 && v <= hi + half - 1e-9).length]);
    }
    return { classes, half };
  }

  return { describe, grouped, binData, quartile, fmt, clean, sum };
});
