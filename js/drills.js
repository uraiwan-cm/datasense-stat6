/* ==========================================================
   drills.js — ตัวสร้างโจทย์ฝึกเพิ่ม "สุ่มตัวเลขใหม่ได้ไม่จำกัด" พร้อมเฉลยที่คำนวณจากข้อมูลจริง
   ใช้ได้ทั้งในเบราว์เซอร์และ Node (tools/verify-answers.js สุ่มโจทย์หลายพันข้อแล้วตรวจกับโค้ดคำนวณอีกชุดหนึ่ง)
   make(type, level, seed) → { type, q, data?, table?, pairs?, answer, tol, unit, solution, calc }
   level 1 = ง่าย (ข้อมูลน้อย ตัวเลขลงตัว) · 2 = ปานกลาง · 3 = ท้าทาย (ข้อมูลมาก ทศนิยม)
   ========================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./stats.js'));
  else root.Drills = factory(root.Stats);
})(typeof self !== 'undefined' ? self : this, function (S) {
  'use strict';
  const fmt = (v, d) => S.fmt(v, d == null ? 2 : d);
  const sum = (a) => a.reduce((x, y) => x + y, 0);

  /* ตัวสุ่มที่กำหนด seed ได้ (mulberry32) */
  function rng(seed) {
    let a = (seed >>> 0) || 1;
    const next = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const ri = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
    return { next, ri, pick: (arr) => arr[ri(0, arr.length - 1)], shuffle: (arr) => { const a2 = arr.slice(); for (let i = a2.length - 1; i > 0; i--) { const j = ri(0, i); const t = a2[i]; a2[i] = a2[j]; a2[j] = t; } return a2; } };
  }
  const list = (a) => '<b>' + a.join(', ') + '</b>';
  const rand = (r, n, lo, hi) => Array.from({ length: n }, () => r.ri(lo, hi));
  const tolOf = (ans) => (Number.isInteger(ans) ? 1e-6 : 0.011);
  const sortedList = (a) => a.slice().sort((x, y) => x - y);
  const rn = (r, lv, a, b, c) => { const g = [a, b, c][lv - 1]; return r.ri(g[0], g[1]); };
  const med = (s) => { const n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };

  // ข้อมูลที่ค่าเฉลี่ยเป็นจำนวนเต็ม (ปรับตัวสุดท้ายให้ผลรวมหารด้วย n ลงตัว)
  function intMean(r, n, lo, hi) {
    const d = rand(r, n - 1, lo, hi);
    d.push(lo + ((((-(sum(d) + lo)) % n) + n) % n));
    return d;
  }
  function mkTable(r, k, w) {
    const s = r.pick([1, 11, 21, 31]) + (w === 10 ? 0 : 0);
    const classes = []; let lo = s;
    for (let i = 0; i < k; i++) { classes.push([lo, lo + w - 1, r.ri(2, 12)]); lo += w; }
    return { half: 0.5, classes };
  }
  const tblText = '<div class="mini-tbl">{{table}}</div>';
  const clsName = (t, i) => t.classes[i][0] + '–' + t.classes[i][1];

  /* ---------- ตัวสร้างโจทย์แต่ละชนิด ---------- */
  const G = {};

  G.countGt = (r, lv) => {
    for (let t = 0; t < 100; t++) {
      const d = rand(r, [8, 10, 12][lv - 1], 1, [15, 25, 40][lv - 1]), k = r.pick(d), c = d.filter((v) => v > k).length;
      if (c < 1 || c > d.length - 3) continue;
      return { data: d, q: 'ข้อมูลชุดหนึ่งคือ ' + list(d) + ' มีข้อมูลที่ <b>มากกว่า ' + k + '</b> อยู่กี่ค่า (ค่า ' + k + ' เองไม่นับ)', answer: c, unit: 'ค่า',
        solution: 'ไล่ดูทีละค่า เลือกเฉพาะค่าที่มากกว่า ' + k + ': ' + sortedList(d.filter((v) => v > k)).join(', ') + ' รวม ' + c + ' ค่า', calc: { op: 'countGt', arg: k } };
    }
  };

  function tblQ(kind) {
    return (r, lv) => {
      const w = r.pick([5, 10]), t = mkTable(r, lv === 3 ? 5 : 4, w), i = r.ri(0, t.classes.length - 1), c = t.classes[i];
      let q, ans, sol, op, arg = i;
      if (kind === 'bound') {
        const lower = r.next() < 0.5;
        q = 'จากตารางแจกแจงความถี่ ' + (lower ? 'ขอบล่าง' : 'ขอบบน') + 'ของชั้น <b>' + clsName(t, i) + '</b> คือเท่าใด ' + tblText;
        ans = lower ? c[0] - 0.5 : c[1] + 0.5; op = lower ? 'tblLower' : 'tblUpper';
        sol = 'ข้อมูลเป็นจำนวนเต็ม ขอบชั้นห่างจากขีดจำกัด 0.5 จึงได้ ' + (lower ? c[0] + ' − 0.5' : c[1] + ' + 0.5') + ' = ' + ans;
      } else if (kind === 'mid') {
        q = 'จุดกึ่งกลางของชั้น <b>' + clsName(t, i) + '</b> คือเท่าใด ' + tblText;
        ans = (c[0] + c[1]) / 2; op = 'tblMid';
        sol = '(ขีดจำกัดล่าง + ขีดจำกัดบน) ÷ 2 = (' + c[0] + ' + ' + c[1] + ') ÷ 2 = ' + fmt(ans);
      } else {
        q = 'ความถี่สะสมของชั้น <b>' + clsName(t, i) + '</b> เท่ากับเท่าใด ' + tblText;
        ans = sum(t.classes.slice(0, i + 1).map((x) => x[2])); op = 'tblCum';
        sol = 'บวกความถี่ตั้งแต่ชั้นแรกถึงชั้นนี้: ' + t.classes.slice(0, i + 1).map((x) => x[2]).join(' + ') + ' = ' + ans;
      }
      return { table: t, q, answer: ans, solution: sol, calc: { op, arg } };
    };
  }
  G.tblBound = tblQ('bound'); G.tblMid = tblQ('mid'); G.tblCum = tblQ('cum');

  G.quart = (r, lv) => {
    const n = rn(r, lv, [7, 8], [9, 11], [10, 14]) , d = rand(r, n, 5, [30, 60, 90][lv - 1]), s = sortedList(d), k = r.pick([1, 3]);
    const pos = k * (n + 1) / 4, ans = S.quartile(s, k), i = Math.floor(pos);
    return { data: d, q: 'ข้อมูลชุดหนึ่งคือ ' + list(d) + ' จงหา <b>Q' + k + '</b> (ใช้ตำแหน่ง r(N+1)/4)', answer: ans,
      solution: 'เรียงข้อมูล: ' + s.join(', ') + ' · N = ' + n + ' ตำแหน่ง Q' + k + ' = ' + k + '(' + (n + 1) + ')/4 = ' + fmt(pos, 4) +
        (Number.isInteger(pos) ? ' → ค่าตำแหน่งที่ ' + pos + ' คือ ' + ans : ' อยู่ระหว่างตัวที่ ' + i + ' (' + s[i - 1] + ') กับตัวที่ ' + (i + 1) + ' (' + s[i] + ') → ' + s[i - 1] + ' + ' + fmt(pos - i, 4) + '(' + s[i] + ' − ' + s[i - 1] + ') = ' + fmt(ans)), calc: { op: 'q', arg: k } };
  };
  G.fence = (r, lv) => {
    const n = rn(r, lv, [7, 9], [9, 11], [10, 14]), d = rand(r, n, 10, [40, 60, 90][lv - 1]), x = S.describe(d);
    return { data: d, q: 'ข้อมูลชุดหนึ่งคือ ' + list(d) + ' จงหา <b>รั้วบน</b> สำหรับตรวจค่าผิดปกติ (Q₃ + 1.5 × IQR)', answer: x.fenceHi,
      solution: 'Q₁ = ' + fmt(x.q1) + ', Q₃ = ' + fmt(x.q3) + ', IQR = ' + fmt(x.iqr) + ' รั้วบน = ' + fmt(x.q3) + ' + 1.5 × ' + fmt(x.iqr) + ' = ' + fmt(x.fenceHi), calc: { op: 'fenceHi' } };
  };
  G.outCount = (r, lv) => {
    for (let t = 0; t < 300; t++) {
      const n = [8, 10, 12][lv - 1], d = rand(r, n, 20, 40), k = r.ri(1, 2);
      for (let j = 0; j < k; j++) d[j] = r.pick([r.ri(80, 120), r.ri(-30, -5)]);
      const x = S.describe(d), near = d.some((v) => Math.abs(v - x.fenceHi) < 1 || Math.abs(v - x.fenceLo) < 1);
      if (near || x.outliers.length !== k) continue;   // ต้องจับค่าผิดปกติได้ครบตามที่ใส่ (กันค่าผิดปกติบังกันเอง)
      const sh = r.shuffle(d), c = x.outliers.length;
      return { data: sh, q: 'ข้อมูลชุดหนึ่งคือ ' + list(sh) + ' เมื่อใช้เกณฑ์ 1.5 × IQR มีค่าผิดปกติกี่ค่า', answer: c, unit: 'ค่า',
        solution: 'Q₁ = ' + fmt(x.q1) + ', Q₃ = ' + fmt(x.q3) + ', IQR = ' + fmt(x.iqr) + ' รั้วล่าง ' + fmt(x.fenceLo) + ' รั้วบน ' + fmt(x.fenceHi) + ' ค่านอกรั้ว: ' + (c ? x.outliers.join(', ') : 'ไม่มี') + ' รวม ' + c + ' ค่า', calc: { op: 'outlierCount' } };
    }
  };

  G.mean = (r, lv) => {
    const n = [5, 7, 9][lv - 1], hi = [30, 60, 99][lv - 1], d = lv === 1 ? intMean(r, n, 10, hi) : rand(r, n, 10, hi), m = sum(d) / n;
    return { data: d, q: 'ข้อมูลชุดหนึ่งคือ ' + list(d) + ' จงหาค่าเฉลี่ยเลขคณิต' + (Number.isInteger(m) ? '' : ' (ตอบทศนิยม 2 ตำแหน่ง)'), answer: m,
      solution: 'ผลรวม = ' + sum(d) + ' มี ' + n + ' ค่า ค่าเฉลี่ย = ' + sum(d) + ' ÷ ' + n + ' = ' + fmt(m), calc: { op: 'mean' } };
  };
  G.wmean = (r, lv) => {
    const k = lv === 1 ? 3 : 4, pairs = Array.from({ length: k }, () => [r.ri(50, 100), r.ri(1, 5)]), tw = sum(pairs.map((p) => p[1])), s = sum(pairs.map((p) => p[0] * p[1]));
    return { pairs, q: 'นักเรียนได้คะแนนแต่ละรายการ (คะแนน × น้ำหนัก) ดังนี้ ' + pairs.map((p) => '<b>' + p[0] + '</b> (น้ำหนัก ' + p[1] + ')').join(', ') + ' จงหาค่าเฉลี่ยถ่วงน้ำหนัก (ทศนิยม 2 ตำแหน่ง)', answer: s / tw,
      solution: 'Σwx = ' + pairs.map((p) => p[0] + '×' + p[1]).join(' + ') + ' = ' + s + ', Σw = ' + tw + ' ค่าเฉลี่ยถ่วงน้ำหนัก = ' + s + ' ÷ ' + tw + ' = ' + fmt(s / tw), calc: { op: 'wmean' } };
  };
  G.gmean = (r, lv) => {
    const t = mkTable(r, lv === 3 ? 5 : 4, r.pick([5, 10])), g = S.grouped(t.classes, 0.5);
    return { table: t, q: 'จากตารางแจกแจงความถี่ จงหาค่าเฉลี่ยเลขคณิต (ตอบทศนิยม 2 ตำแหน่ง) ' + tblText, answer: g.mean,
      solution: 'จุดกึ่งกลางชั้น: ' + g.rows.map((x) => x.mid).join(', ') + ' · Σfx = ' + fmt(g.sfx) + ' · N = ' + g.N + ' ค่าเฉลี่ย = ' + fmt(g.sfx) + ' ÷ ' + g.N + ' = ' + fmt(g.mean), calc: { op: 'gMean' } };
  };

  G.median = (r, lv) => {
    const n = r.pick(lv === 1 ? [7, 9] : [8, 9, 10, 11, 12]), d = rand(r, n, 5, [30, 60, 99][lv - 1]), s = sortedList(d), m = med(s);
    return { data: d, q: 'ข้อมูลชุดหนึ่งคือ ' + list(d) + ' จงหามัธยฐาน', answer: m,
      solution: 'เรียงข้อมูล: ' + s.join(', ') + ' · N = ' + n + (n % 2 ? ' เป็นจำนวนคี่ มัธยฐานคือค่าตำแหน่งที่ ' + (n + 1) / 2 + ' = ' + m : ' เป็นจำนวนคู่ ใช้ค่าตำแหน่งที่ ' + n / 2 + ' และ ' + (n / 2 + 1) + ': (' + s[n / 2 - 1] + ' + ' + s[n / 2] + ') ÷ 2 = ' + fmt(m)), calc: { op: 'median' } };
  };
  G.gmedian = (r, lv) => {
    const t = mkTable(r, lv === 3 ? 5 : 4, r.pick([5, 10])), g = S.grouped(t.classes, 0.5), m = g.med, w = m.row.bu - m.row.bl;
    return { table: t, q: 'จากตารางแจกแจงความถี่ จงหามัธยฐาน (ตอบทศนิยม 2 ตำแหน่ง) ' + tblText, answer: m.val,
      solution: 'N = ' + g.N + ' ตำแหน่งมัธยฐาน N/2 = ' + g.N / 2 + ' อยู่ในชั้น ' + m.row.lo + '–' + m.row.hi + ' (L = ' + m.row.bl + ', F = ' + m.F + ', f = ' + m.row.f + ', I = ' + w + ') มัธยฐาน = ' + m.row.bl + ' + ' + w + '((' + g.N / 2 + ' − ' + m.F + ') ÷ ' + m.row.f + ') = ' + fmt(m.val), calc: { op: 'gMed' } };
  };

  G.range = (r, lv) => {
    const d = rand(r, [7, 9, 12][lv - 1], 5, [50, 90, 150][lv - 1]), mx = Math.max.apply(null, d), mn = Math.min.apply(null, d);
    return { data: d, q: 'ข้อมูลชุดหนึ่งคือ ' + list(d) + ' จงหาพิสัย', answer: mx - mn, solution: 'พิสัย = ค่าสูงสุด − ค่าต่ำสุด = ' + mx + ' − ' + mn + ' = ' + (mx - mn), calc: { op: 'range' } };
  };
  G.iqr = (r, lv) => {
    const n = rn(r, lv, [8, 9], [9, 11], [10, 14]), d = rand(r, n, 5, [40, 70, 99][lv - 1]), x = S.describe(d);
    return { data: d, q: 'ข้อมูลชุดหนึ่งคือ ' + list(d) + ' จงหาพิสัยระหว่างควอร์ไทล์ (IQR)', answer: x.iqr,
      solution: 'เรียงข้อมูล: ' + x.sorted.join(', ') + ' · Q₁ = ' + fmt(x.q1) + ', Q₃ = ' + fmt(x.q3) + ' IQR = ' + fmt(x.q3) + ' − ' + fmt(x.q1) + ' = ' + fmt(x.iqr), calc: { op: 'iqr' } };
  };

  function sdData(r, lv) {
    if (lv === 1) {                                      // หาชุดที่ σ ลงตัว (ได้เลขสวย)
      for (let t = 0; t < 600; t++) {
        const n = r.pick([5, 6, 8]), d = intMean(r, n, 2, 12), m = sum(d) / n, ss = sum(d.map((v) => (v - m) * (v - m))), sd = Math.sqrt(ss / n);
        if (Number.isInteger(sd) && sd > 0) return d;
      }
    }
    const n = lv === 2 ? r.ri(5, 7) : r.ri(7, 9);
    return intMean(r, n, 2, lv === 2 ? 15 : 30);
  }
  G.sdpop = (r, lv) => {
    const d = sdData(r, lv), n = d.length, m = sum(d) / n, ss = sum(d.map((v) => (v - m) * (v - m))), sd = Math.sqrt(ss / n);
    return { data: d, q: 'ข้อมูลทั้งหมดของประชากรคือ ' + list(d) + ' จงหาส่วนเบี่ยงเบนมาตรฐาน σ' + (Number.isInteger(sd) ? '' : ' (ตอบทศนิยม 2 ตำแหน่ง)'), answer: sd,
      solution: 'μ = ' + fmt(m) + ' · Σ(x−μ)² = ' + d.map((v) => '(' + v + '−' + fmt(m) + ')²').join(' + ') + ' = ' + fmt(ss) + ' · σ² = ' + fmt(ss) + ' ÷ ' + n + ' = ' + fmt(ss / n) + ' · σ = √' + fmt(ss / n) + ' = ' + fmt(sd), calc: { op: 'sd' } };
  };
  G.sds = (r, lv) => {
    const d = sdData(r, Math.max(lv, 2)), n = d.length, m = sum(d) / n, ss = sum(d.map((v) => (v - m) * (v - m))), s = Math.sqrt(ss / (n - 1));
    return { data: d, q: 'ข้อมูลที่สุ่มมาเป็นตัวอย่างคือ ' + list(d) + ' จงหาส่วนเบี่ยงเบนมาตรฐานของตัวอย่าง s (ตอบทศนิยม 2 ตำแหน่ง)', answer: s,
      solution: 'x̄ = ' + fmt(m) + ' · Σ(x−x̄)² = ' + fmt(ss) + ' · s² = ' + fmt(ss) + ' ÷ (' + n + ' − 1) = ' + fmt(ss / (n - 1)) + ' · s = ' + fmt(s), calc: { op: 'sdS' } };
  };
  G.gvar = (r, lv) => {
    const t = mkTable(r, lv === 3 ? 5 : 4, r.pick([5, 10])), g = S.grouped(t.classes, 0.5);
    return { table: t, q: 'จากตารางแจกแจงความถี่ จงหาความแปรปรวน σ² (ตอบทศนิยม 2 ตำแหน่ง) ' + tblText, answer: g.varP,
      solution: 'μ = ' + fmt(g.mean) + ' · Σfx² = ' + fmt(g.sfx2) + ' · N = ' + g.N + ' σ² = Σfx²/N − μ² = ' + fmt(g.sfx2) + ' ÷ ' + g.N + ' − (' + fmt(g.mean) + ')² = ' + fmt(g.varP), calc: { op: 'gVar' } };
  };

  G.cv = (r, lv) => {
    const mu = r.ri(20, [100, 200, 400][lv - 1]), sd = r.ri(2, Math.max(3, Math.floor(mu / 4))), a = sd / mu * 100;
    return { pairs: [[mu, sd]], q: 'ข้อมูลชุดหนึ่งมีค่าเฉลี่ย <b>' + mu + '</b> และส่วนเบี่ยงเบนมาตรฐาน <b>' + sd + '</b> จงหาสัมประสิทธิ์การแปรผัน (C.V. เป็นร้อยละ ทศนิยม 2 ตำแหน่ง)', answer: a, unit: '%',
      solution: 'C.V. = σ/μ × 100 = ' + sd + '/' + mu + ' × 100 = ' + fmt(a), calc: { op: 'cvPair', arg: 0 } };
  };
  G.cvCmp = (r, lv) => {
    for (let t = 0; t < 100; t++) {
      const m1 = r.ri(30, 150), m2 = r.ri(30, 150), s1 = r.ri(2, Math.max(3, m1 / 4 | 0)), s2 = r.ri(2, Math.max(3, m2 / 4 | 0)), c1 = s1 / m1 * 100, c2 = s2 / m2 * 100;
      if (Math.abs(c1 - c2) < 1) continue;
      const best = Math.min(c1, c2);
      return { pairs: [[m1, s1], [m2, s2]], q: 'ชุด A: ค่าเฉลี่ย <b>' + m1 + '</b>, σ = <b>' + s1 + '</b> · ชุด B: ค่าเฉลี่ย <b>' + m2 + '</b>, σ = <b>' + s2 + '</b> ชุดที่ข้อมูลสม่ำเสมอกว่ามี C.V. เท่าใด (ร้อยละ ทศนิยม 2 ตำแหน่ง)', answer: best, unit: '%',
        solution: 'C.V. ของ A = ' + s1 + '/' + m1 + '×100 = ' + fmt(c1) + ' · C.V. ของ B = ' + s2 + '/' + m2 + '×100 = ' + fmt(c2) + ' ชุดที่ C.V. น้อยกว่ากระจายน้อยกว่า (สม่ำเสมอกว่า) คือชุด ' + (c1 < c2 ? 'A' : 'B') + ' ได้ ' + fmt(best), calc: { op: 'minCv' } };
    }
  };

  G.meanAdd = (r, lv) => {
    const n = [6, 8, 10][lv - 1], base = rand(r, n, 20, 40), x = r.ri(80, 150), all = base.concat([x]), m0 = sum(base) / n, m1 = sum(all) / (n + 1);
    return { data: all, q: 'ข้อมูลชุดหนึ่งคือ ' + list(base) + ' ถ้าเพิ่มค่า <b>' + x + '</b> เข้าไปอีก 1 ค่า ค่าเฉลี่ยใหม่เป็นเท่าใด (ทศนิยม 2 ตำแหน่ง)', answer: m1,
      solution: 'ก่อนเพิ่ม ค่าเฉลี่ย = ' + fmt(m0) + ' · หลังเพิ่ม ผลรวม = ' + sum(base) + ' + ' + x + ' = ' + sum(all) + ' จาก ' + (n + 1) + ' ค่า ค่าเฉลี่ยใหม่ = ' + fmt(m1) + ' (เพิ่มขึ้น ' + fmt(m1 - m0) + ' เพราะค่า ' + x + ' สูงผิดปกติ)', calc: { op: 'mean' } };
  };
  G.pct = (r, lv) => {
    const a = r.ri(5, [30, 60, 100][lv - 1]) * 10, p = r.ri(-40, 80), b = Math.round(a * (1 + p / 100) / 10) * 10;
    if (b === a) return G.pct(r, lv);
    const ans = (b - a) / a * 100;
    return { q: 'ยอดผู้เข้าชมเดือนก่อน <b>' + a + '</b> คน เดือนนี้ <b>' + b + '</b> คน เปลี่ยนแปลงร้อยละเท่าใด (บวก = เพิ่ม, ลบ = ลด, ทศนิยม 2 ตำแหน่ง)', answer: ans, unit: '%',
      solution: '(ค่าใหม่ − ค่าเดิม) ÷ ค่าเดิม × 100 = (' + b + ' − ' + a + ') ÷ ' + a + ' × 100 = ' + fmt(ans), calc: { op: 'pctChange', arg: [a, b] } };
  };

  /* ชนิดโจทย์ที่ใช้ในแต่ละคาบ ภาคเรียนที่ 2 บทที่ 3 (คาบ 13–14 เป็นการทบทวนรวม) */
  const BY_LESSON = {
    1: ['countGt'], 2: ['tblBound', 'tblMid', 'tblCum'], 3: ['quart', 'fence', 'outCount'], 4: ['mean', 'wmean', 'gmean'], 5: ['median', 'gmedian'],
    6: ['range', 'iqr'], 7: ['sdpop', 'sds'], 8: ['gvar'], 9: ['cv'], 10: ['meanAdd'], 11: ['cvCmp'], 12: ['pct'],
    13: ['mean', 'iqr', 'cv', 'gmean'], 14: ['median', 'sdpop', 'cvCmp', 'outCount']
  };
  /* ================= ภาคเรียนที่ 1: ลำดับและอนุกรม · แคลคูลัสเบื้องต้น =================
     โจทย์เขียนสูตรด้วย KaTeX ($...$) · คำตอบเป็นตัวเลข (พิมพ์เศษส่วนได้)
     ตรวจซ้ำด้วย tools/verify-drills-t1.js ซึ่งอ่านเฉพาะข้อความโจทย์แล้วคำนวณใหม่เอง */
  const T1 = {};
  const ng = (v) => (v < 0 ? '(' + v + ')' : String(v));                 // ใส่วงเล็บให้จำนวนลบ
  const pm = (v) => (v === 0 ? '' : (v < 0 ? ' - ' : ' + ') + Math.abs(v));   // พจน์ค่าคงตัวต่อท้าย
  const nz = (r, lo, hi) => { let v = 0; while (v === 0) v = r.ri(lo, hi); return v; };
  const money = (v) => v.toLocaleString('en-US', { maximumFractionDigits: 2 });
  const clean = (v) => { const x = Math.round(v * 1e9) / 1e9; return x === 0 ? 0 : x; };
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  // เลขในวิธีทำ: จำนวนเต็ม หรือเศษส่วนอย่างต่ำ (ถ้าหาไม่ได้ใช้ทศนิยม)
  function nf(v) {
    v = clean(v);
    if (Number.isInteger(v)) return String(v);
    for (let d = 2; d <= 2000; d++) {
      const n = Math.round(v * d);
      if (Math.abs(v * d - n) < 1e-6 && gcd(n, d) === 1) return (n < 0 ? '-' : '') + '\\dfrac{' + Math.abs(n) + '}{' + d + '}';
    }
    return String(Math.round(v * 10000) / 10000);
  }
  const nfp = (v) => (v < 0 || !Number.isInteger(clean(v)) ? '\\left(' + nf(v) + '\\right)' : nf(v));
  // พหุนาม: สัมประสิทธิ์เรียงจากกำลังสูงไปต่ำ
  function poly(c, v) {
    v = v || 'x';
    let out = '';
    c.forEach((k, i) => {
      const p = c.length - 1 - i;
      if (!k) return;
      const mag = Math.abs(k), body = p === 0 ? String(mag) : (mag === 1 ? '' : mag) + v + (p > 1 ? '^{' + p + '}' : '');
      out += out ? (k < 0 ? ' - ' : ' + ') + body : (k < 0 ? '-' : '') + body;
    });
    return out || '0';
  }
  const pv = (c, x) => c.reduce((a, k) => a * x + k, 0);
  const pd = (c) => c.slice(0, -1).map((k, i) => k * (c.length - 1 - i));
  const pi = (c) => c.map((k, i) => k / (c.length - i)).concat([0]);     // ปฏิยานุพันธ์ (ค่าคงตัว 0)
  function piTex(c, v) {                                                  // แสดงปฏิยานุพันธ์แบบเศษส่วน
    v = v || 'x';
    let out = '';
    c.forEach((k, i) => {
      const p = c.length - i;
      if (!k) return;
      const q = Math.abs(k) / p, pw = v + (p > 1 ? '^{' + p + '}' : '');
      const body = Number.isInteger(q) ? (q === 1 ? '' : q) + pw : '\\dfrac{' + (Math.abs(k) === 1 ? '' : Math.abs(k)) + pw + '}{' + p + '}';
      out += out ? (k < 0 ? ' - ' : ' + ') + body : (k < 0 ? '-' : '') + body;
    });
    return out || '0';
  }
  const lim = (to, body) => '\\displaystyle\\lim_{' + to + '} ' + body;
  const dint = (a, b, body, v) => '\\displaystyle\\int_{' + a + '}^{' + b + '} ' + body + '\\,d' + (v || 'x');
  const frac = (a, b) => '\\dfrac{' + a + '}{' + b + '}';
  const seqTex = (a) => a.map(String).join(', ');
  const serTex = (a) => a.map((v, i) => (i ? (v < 0 ? ' + (' + v + ')' : ' + ' + v) : String(v))).join('');
  const arith = (a, d, n) => Array.from({ length: n }, (_, i) => a + i * d);
  const geo = (a, q, n) => Array.from({ length: n }, (_, i) => a * Math.pow(q, i));
  const Q = (q, answer, solution, extra) => Object.assign({ q, answer, solution, calc: { op: 't1' } }, extra);

  /* ---------- ลำดับ ---------- */
  T1.seqTerm = (r, lv) => {
    const n = rn(r, lv, [4, 12], [5, 12], [4, 9]);
    if (lv === 1) {
      const a = nz(r, -6, 9), b = r.ri(-9, 9), v = a * n + b;
      return Q('ลำดับหนึ่งมีพจน์ทั่วไป $a_n = ' + poly([a, b], 'n') + '$ จงหา $a_{' + n + '}$', v, 'แทน $n = ' + n + '$: $a_{' + n + '} = ' + a + '(' + n + ')' + pm(b) + ' = ' + v + '$');
    }
    if (lv === 2) {
      const a = r.ri(1, 3), b = r.ri(-5, 5), c = r.ri(-9, 9), v = a * n * n + b * n + c;
      return Q('ลำดับหนึ่งมีพจน์ทั่วไป $a_n = ' + poly([a, b, c], 'n') + '$ จงหา $a_{' + n + '}$', v, 'แทน $n = ' + n + '$: $a_{' + n + '} = ' + a + '(' + n + ')^2 + ' + ng(b) + '(' + n + ') + ' + ng(c) + ' = ' + v + '$');
    }
    const a = r.ri(2, 6), b = r.ri(-5, 5), v = (n % 2 ? -1 : 1) * (a * n + b);
    return Q('ลำดับหนึ่งมีพจน์ทั่วไป $a_n = (-1)^{n}(' + poly([a, b], 'n') + ')$ จงหา $a_{' + n + '}$', v, '$(-1)^{' + n + '} = ' + (n % 2 ? -1 : 1) + '$ และ $' + a + '(' + n + ')' + pm(b) + ' = ' + (a * n + b) + '$ จึง $a_{' + n + '} = ' + v + '$');
  };
  T1.seqRec = (r, lv) => {
    const a1 = r.ri(1, 6), p = lv === 1 ? 1 : lv === 2 ? 2 : r.pick([2, 3]), q = nz(r, -4, lv === 1 ? 9 : 5), n = lv === 3 ? r.ri(4, 6) : r.ri(4, 5);
    const t = [a1]; while (t.length < n) t.push(p * t[t.length - 1] + q);
    return Q('ลำดับหนึ่งมี $a_1 = ' + a1 + '$ และ $a_{n+1} = ' + (p === 1 ? '' : p) + 'a_n' + pm(q) + '$ จงหา $a_{' + n + '}$', t[n - 1], 'คิดต่อกันทีละพจน์: $' + seqTex(t) + '$ จึง $a_{' + n + '} = ' + t[n - 1] + '$');
  };
  T1.seqNext = (r, lv) => {
    const k = rn(r, lv, [8, 12], [7, 10], [7, 9]);
    let f, how;
    if (lv === 1) { const a = nz(r, -4, 9), b = r.ri(-5, 12); f = (n) => a * n + b; how = poly([a, b], 'n'); }
    else if (lv === 2) { const a = r.ri(1, 3), b = r.ri(-4, 9); f = (n) => a * n * n + b; how = poly([a, 0, b], 'n'); }
    else { const a = r.ri(1, 5), q = r.pick([2, 3]); f = (n) => a * Math.pow(q, n - 1); how = a + ' \\cdot ' + q + '^{n-1}'; }
    const t = [1, 2, 3, 4, 5].map(f);
    return Q('ลำดับ $' + seqTex(t) + ', \\ldots$ มีรูปแบบสม่ำเสมอ จงหาพจน์ที่ $' + k + '$', f(k), 'พจน์ทั่วไปคือ $a_n = ' + how + '$ แทน $n = ' + k + '$ ได้ $' + f(k) + '$');
  };
  T1.arithTerm = (r, lv) => {
    const a = r.ri(-10, 20), d = nz(r, -7, 9), n = rn(r, lv, [8, 15], [15, 30], [20, 40]), v = a + (n - 1) * d;
    const use = 'ใช้ $a_n = a_1 + (n-1)d$: $a_{' + n + '} = ' + a + ' + (' + (n - 1) + ')(' + d + ') = ' + v + '$';
    if (lv === 1) return Q('ลำดับเลขคณิตมี $a_1 = ' + a + '$ และ $d = ' + d + '$ จงหา $a_{' + n + '}$', v, use);
    if (lv === 2) return Q('ลำดับเลขคณิต $' + seqTex(arith(a, d, 4)) + ', \\ldots$ จงหา $a_{' + n + '}$', v, '$a_1 = ' + a + ',\\ d = ' + d + '$ · ' + use);
    const p = r.ri(3, 6), s = p + r.ri(3, 6), x = a + (p - 1) * d, y = a + (s - 1) * d;
    return Q('ลำดับเลขคณิตมี $a_{' + p + '} = ' + x + '$ และ $a_{' + s + '} = ' + y + '$ จงหา $a_{' + n + '}$', v, '$d = ' + frac(y + ' - ' + ng(x), s + ' - ' + p) + ' = ' + d + '$ และ $a_1 = ' + x + ' - ' + (p - 1) + '(' + d + ') = ' + a + '$ · ' + use);
  };
  T1.arithD = (r, lv) => {
    const p = r.ri(2, 5), gap = [r.ri(2, 4), r.ri(4, 7), r.pick([4, 6, 8])][lv - 1], s = p + gap;
    const d = lv === 3 ? r.pick([-7, -5, -3, 3, 5, 7]) / 2 : nz(r, -9, 9), x = r.ri(-10, 30), y = x + gap * d;
    return Q('ลำดับเลขคณิตมี $a_{' + p + '} = ' + x + '$ และ $a_{' + s + '} = ' + y + '$ จงหาผลต่างร่วม $d$', d, '$a_{' + s + '} - a_{' + p + '} = ' + gap + 'd$ จึง $d = ' + frac(y + ' - ' + ng(x), gap) + ' = ' + nf(d) + '$');
  };
  T1.geoTerm = (r, lv) => {
    if (lv === 3) {
      const n = r.ri(5, 8), a = r.ri(1, 5) * Math.pow(2, r.ri(3, 6)), v = a / Math.pow(2, n - 1);
      return Q('ลำดับเรขาคณิตมี $a_1 = ' + a + '$ และ $r = \\dfrac{1}{2}$ จงหา $a_{' + n + '}$', v, '$a_n = a_1 r^{n-1}$: $a_{' + n + '} = ' + a + '\\left(\\dfrac{1}{2}\\right)^{' + (n - 1) + '} = ' + nf(v) + '$');
    }
    const a = r.ri(1, 6), q = lv === 1 ? r.pick([2, 3]) : r.pick([-3, -2, 2, 3, 4]), n = r.ri(4, lv === 1 ? 6 : 7), v = a * Math.pow(q, n - 1);
    return Q('ลำดับเรขาคณิตมี $a_1 = ' + a + '$ และ $r = ' + q + '$ จงหา $a_{' + n + '}$', v, '$a_n = a_1 r^{n-1}$: $a_{' + n + '} = ' + a + ' \\cdot ' + ng(q) + '^{' + (n - 1) + '} = ' + v + '$');
  };
  T1.geoR = (r, lv) => {
    const p = r.ri(1, 3), gap = lv, s = p + gap, q = lv === 3 ? r.pick([2, 3]) : r.pick([2, 3, 4, 5]), x = r.ri(1, 6) * (lv === 1 ? 1 : 2), y = x * Math.pow(q, gap);
    return Q('ลำดับเรขาคณิตมี $a_{' + p + '} = ' + x + '$ และ $a_{' + s + '} = ' + y + '$ โดย $r > 0$ จงหาอัตราส่วนร่วม $r$', q, '$a_{' + s + '} = a_{' + p + '} \\cdot r^{' + gap + '}$ จึง $r^{' + gap + '} = ' + frac(y, x) + ' = ' + y / x + '$ ได้ $r = ' + q + '$');
  };
  T1.arithCount = (r, lv) => {
    const a = r.ri(lv === 3 ? -30 : 1, 12), d = lv === 3 ? r.pick([-1, 1]) * r.ri(3, 11) : r.ri(2, 9), n = rn(r, lv, [8, 15], [16, 40], [25, 60]), L = a + (n - 1) * d;
    return Q('ลำดับเลขคณิต $' + seqTex(arith(a, d, 3)) + ', \\ldots, ' + L + '$ มีกี่พจน์', n, 'จาก $a_n = a_1 + (n-1)d$: $' + L + ' = ' + a + ' + (n-1)(' + d + ')$ ได้ $n - 1 = ' + (n - 1) + '$ จึง $n = ' + n + '$', { unit: 'พจน์' });
  };
  T1.limSeq = (r, lv) => {
    const head = 'จงหา $';
    if (lv === 1) {
      const c = r.ri(-9, 12), k = r.ri(1, 20), p = r.pick([1, 2]);
      return Q(head + lim('n \\to \\infty', '\\left(' + c + ' + ' + frac(k, p === 1 ? 'n' : 'n^{2}') + '\\right)') + '$', c, '$' + frac(k, p === 1 ? 'n' : 'n^{2}') + ' \\to 0$ จึงลิมิตเท่ากับ $' + c + '$');
    }
    const a = nz(r, -9, 9), d = r.ri(1, 6);
    if (lv === 2) {
      const b = r.ri(-9, 9), e = r.ri(1, 9);
      return Q(head + lim('n \\to \\infty', frac(poly([a, b], 'n'), poly([d, e], 'n'))) + '$', a / d, 'หารเศษและส่วนด้วย $n$ พจน์ที่มี $\\dfrac{1}{n}$ เข้าใกล้ $0$ เหลือ $' + frac(a, d) + ' = ' + nf(a / d) + '$');
    }
    const low = r.next() < 0.35, b = r.ri(-9, 9), c = r.ri(1, 9), e = r.ri(1, 9);
    const top = low ? poly([a, b], 'n') : poly([a, b, c], 'n'), v = low ? 0 : a / d;
    return Q(head + lim('n \\to \\infty', frac(top, poly([d, 0, e], 'n'))) + '$', v, 'หารเศษและส่วนด้วย $n^{2}$ ' + (low ? 'กำลังสูงสุดของเศษน้อยกว่าส่วน ลิมิตจึงเป็น $0$' : 'เหลือ $' + frac(a, d) + ' = ' + nf(v) + '$'));
  };
  T1.limGeo = (r, lv) => {
    const A = r.ri(-9, 12), B = nz(r, -9, 9), q = r.pick([2, 3, 4, 5]), p = lv === 1 ? 1 : r.ri(1, q - 1);
    if (lv === 3) {
      const C = r.ri(1, 6), D = nz(r, -9, 9), v = A / C;
      return Q('จงหา $' + lim('n \\to \\infty', frac(A + ' + ' + ng(B) + '\\left(' + frac(p, q) + '\\right)^{n}', C + ' + ' + ng(D) + '\\left(\\dfrac{1}{' + (q + 1) + '}\\right)^{n}')) + '$', v, 'พจน์ยกกำลังที่ฐานมีค่าสัมบูรณ์น้อยกว่า $1$ เข้าใกล้ $0$ จึงได้ $' + frac(A, C) + ' = ' + nf(v) + '$');
    }
    return Q('จงหา $' + lim('n \\to \\infty', '\\left[' + A + ' + ' + ng(B) + '\\left(' + frac(p, q) + '\\right)^{n}\\right]') + '$', A, 'เพราะ $\\left|' + frac(p, q) + '\\right| \\lt 1$ พจน์ $\\left(' + frac(p, q) + '\\right)^{n} \\to 0$ ลิมิตจึงเป็น $' + A + '$');
  };

  /* ---------- อนุกรม ---------- */
  T1.serPartial = (r, lv) => {
    const n = rn(r, lv, [4, 5], [5, 6], [5, 7]);
    let t, tex;
    if (lv === 1) { const a = r.ri(1, 6), b = r.ri(-3, 8); tex = poly([a, b], 'n'); t = Array.from({ length: n }, (_, i) => a * (i + 1) + b); }
    else if (lv === 2) { const b = r.ri(-4, 6); tex = poly([1, 0, b], 'n'); t = Array.from({ length: n }, (_, i) => (i + 1) * (i + 1) + b); }
    else { const a = r.ri(1, 4), b = nz(r, -5, 5); tex = (a === 1 ? '' : a + ' \\cdot ') + '2^{n}' + pm(b); t = Array.from({ length: n }, (_, i) => a * Math.pow(2, i + 1) + b); }
    return Q('ลำดับหนึ่งมี $a_n = ' + tex + '$ จงหาผลบวกย่อย $S_{' + n + '}$', sum(t), '$S_{' + n + '} = ' + serTex(t) + ' = ' + sum(t) + '$');
  };
  T1.serTerm = (r, lv) => {
    const a = r.ri(1, 4), b = r.ri(-5, 7), n = rn(r, lv, [3, 6], [6, 12], [10, 20]);
    const c = lv === 3 ? [a, b, nz(r, -6, 6)] : [a, b, 0], v = pv(c, n) - pv(c, n - 1);
    return Q('อนุกรมหนึ่งมีผลบวกย่อย $S_n = ' + poly(c, 'n') + '$ จงหา $a_{' + n + '}$', v, '$a_{' + n + '} = S_{' + n + '} - S_{' + (n - 1) + '} = ' + pv(c, n) + ' - ' + ng(pv(c, n - 1)) + ' = ' + v + '$');
  };
  T1.sigma = (r, lv) => {
    const a = nz(r, lv === 1 ? 1 : -5, 7), b = r.ri(-9, 9), m = lv === 3 ? r.ri(4, 9) : 1, N = m + rn(r, lv, [5, 12], [15, 30], [10, 20]);
    let s = 0; for (let k = m; k <= N; k++) s += a * k + b;
    return Q('จงหา $\\displaystyle\\sum_{k=' + m + '}^{' + N + '} (' + poly([a, b], 'k') + ')$', s, 'เป็นอนุกรมเลขคณิต ' + (N - m + 1) + ' พจน์ พจน์แรก $' + (a * m + b) + '$ พจน์สุดท้าย $' + (a * N + b) + '$ ผลบวก $= ' + frac(N - m + 1, 2) + '(' + (a * m + b) + ' + ' + ng(a * N + b) + ') = ' + s + '$');
  };
  T1.sigmaSq = (r, lv) => {
    const N = rn(r, lv, [4, 8], [8, 12], [10, 18]), a = lv === 1 ? 1 : r.ri(1, 4), b = lv === 3 ? r.ri(-5, 5) : 0, c = lv === 1 ? r.ri(0, 5) : r.ri(-6, 6);
    const s1 = N * (N + 1) / 2, s2 = N * (N + 1) * (2 * N + 1) / 6, v = a * s2 + b * s1 + c * N;
    return Q('จงหา $\\displaystyle\\sum_{k=1}^{' + N + '} (' + poly([a, b, c], 'k') + ')$', v, '$\\sum k^2 = ' + s2 + '$' + (b ? ', $\\sum k = ' + s1 + '$' : '') + ' (เมื่อ $n = ' + N + '$) จึงได้ $' + a + '(' + s2 + ')' + (b ? ' + ' + ng(b) + '(' + s1 + ')' : '') + (c ? ' + ' + ng(c) + '(' + N + ')' : '') + ' = ' + v + '$');
  };
  T1.arithSum = (r, lv) => {
    const a = r.ri(lv === 3 ? -20 : 1, 12), d = lv === 3 ? r.pick([-1, 1]) * r.ri(3, 9) : r.ri(2, 8), n = rn(r, lv, [6, 10], [11, 25], [20, 40]), L = a + (n - 1) * d, s = n * (a + L) / 2;
    return Q('จงหาผลบวกของอนุกรมเลขคณิต $' + serTex(arith(a, d, 3)) + ' + \\cdots + ' + ng(L) + '$', s, 'จำนวนพจน์ $n = ' + n + '$ (จาก $' + L + ' = ' + a + ' + (n-1)(' + d + ')$) แล้ว $S_{' + n + '} = ' + frac(n, 2) + '(' + a + ' + ' + ng(L) + ') = ' + s + '$');
  };
  T1.arithSum2 = (r, lv) => {
    const a = r.ri(lv === 3 ? -20 : 1, 15), d = nz(r, lv === 1 ? 2 : -6, 8), n = rn(r, lv, [8, 12], [15, 25], [20, 40]), s = n * (2 * a + (n - 1) * d) / 2;
    return Q('จงหาผลบวก $' + n + '$ พจน์แรกของอนุกรมเลขคณิต $' + serTex(arith(a, d, 3)) + ' + \\cdots$', s, '$a_1 = ' + a + ',\\ d = ' + d + '$ · $S_n = ' + frac('n', 2) + '[2a_1 + (n-1)d] = ' + frac(n, 2) + '[2(' + a + ') + ' + (n - 1) + '(' + d + ')] = ' + s + '$');
  };
  T1.arithN = (r, lv) => {
    const a = r.ri(1, 10), d = r.ri(2, 6), n = rn(r, lv, [5, 10], [10, 18], [16, 30]), s = n * (2 * a + (n - 1) * d) / 2;
    return Q('อนุกรมเลขคณิต $' + serTex(arith(a, d, 3)) + ' + \\cdots$ ต้องบวกกี่พจน์แรกจึงได้ผลบวกเท่ากับ $' + s + '$', n, 'ตั้ง $' + s + ' = ' + frac('n', 2) + '[' + 2 * a + ' + (n-1)(' + d + ')]$ แก้สมการกำลังสองได้ $n = ' + n + '$ (ใช้เฉพาะค่าที่เป็นจำนวนนับ)', { unit: 'พจน์' });
  };
  const geoPick = (r, lv) => ({ a: r.ri(1, 6), q: lv === 1 ? 2 : lv === 2 ? r.pick([2, 3]) : r.pick([-3, -2, 3, 4]), n: lv === 1 ? r.ri(4, 6) : r.ri(5, 7) });
  T1.geoSum = (r, lv) => {
    const g = geoPick(r, lv), t = geo(g.a, g.q, g.n), s = sum(t);
    return Q('จงหาผลบวก $' + g.n + '$ พจน์แรกของอนุกรมเรขาคณิต $' + serTex(t.slice(0, 3)) + ' + \\cdots$', s, '$a_1 = ' + g.a + ',\\ r = ' + g.q + '$ · $S_n = ' + frac('a_1(r^n - 1)', 'r - 1') + ' = ' + frac(g.a + '(' + ng(g.q) + '^{' + g.n + '} - 1)', g.q + ' - 1') + ' = ' + s + '$');
  };
  T1.geoSumLast = (r, lv) => {
    const g = geoPick(r, lv), t = geo(g.a, g.q, g.n), s = sum(t), L = t[g.n - 1];
    return Q('จงหาผลบวกของอนุกรมเรขาคณิต $' + serTex(t.slice(0, 3)) + ' + \\cdots + ' + ng(L) + '$', s, '$r = ' + g.q + '$ และพจน์สุดท้าย $' + L + '$ คือพจน์ที่ $' + g.n + '$ · $S_n = ' + frac('a_n r - a_1', 'r - 1') + ' = ' + frac(L + '(' + g.q + ') - ' + g.a, g.q + ' - 1') + ' = ' + s + '$');
  };
  T1.partSum = (r, lv) => {
    const q = lv === 3 ? 3 : 2, n = lv === 1 ? r.ri(3, 4) : r.ri(4, 6), a = r.ri(1, lv === 1 ? 8 : 9);
    const t = Array.from({ length: n }, (_, i) => a / Math.pow(q, i + 1)), s = sum(t);
    const tex = [1, 2, 3].map((i) => frac(a, Math.pow(q, i))).join(' + ');
    return Q('จงหาผลบวกย่อย $S_{' + n + '}$ ของอนุกรม $' + tex + ' + \\cdots$', s, '$S_{' + n + '} = ' + Array.from({ length: n }, (_, i) => frac(a, Math.pow(q, i + 1))).join(' + ') + ' = ' + nf(s) + '$');
  };
  T1.infSum = (r, lv) => {
    const rt = lv === 1 ? r.pick([[1, 2], [1, 3]]) : lv === 2 ? r.pick([[1, 4], [2, 3], [1, 5], [3, 4]]) : r.pick([[-1, 2], [-1, 3], [-2, 3], [-3, 4]]);
    const a = r.ri(1, 10) * rt[1] * rt[1], q = rt[0] / rt[1], s = a / (1 - q), t = [a, clean(a * q), clean(a * q * q)];
    return Q('จงหาผลบวกของอนุกรมอนันต์ $' + serTex(t) + ' + \\cdots$', s, '$r = ' + nf(q) + '$ ซึ่ง $|r| \\lt 1$ จึง $S = ' + frac('a_1', '1 - r') + ' = ' + frac(a, '1 - ' + nfp(q)) + ' = ' + nf(s) + '$');
  };
  T1.infR = (r, lv) => {
    const rt = lv === 1 ? r.pick([[1, 2], [2, 3], [3, 4]]) : lv === 2 ? r.pick([[1, 3], [1, 4], [2, 5], [3, 5]]) : r.pick([[-1, 2], [-1, 3], [-1, 4], [-2, 3]]);
    const q = rt[0] / rt[1], k = r.ri(1, 6), S0 = k * rt[1], a = S0 - k * rt[0];
    return Q('อนุกรมเรขาคณิตอนันต์มี $a_1 = ' + a + '$ และผลบวกเท่ากับ $' + S0 + '$ จงหาอัตราส่วนร่วม $r$', q, 'จาก $S = ' + frac('a_1', '1 - r') + '$: $' + S0 + ' = ' + frac(a, '1 - r') + '$ จึง $1 - r = ' + frac(a, S0) + '$ ได้ $r = ' + nf(q) + '$');
  };

  /* ---------- ประยุกต์และการเงิน ---------- */
  T1.wordArith = (r, lv) => {
    const a = r.ri(10, 30), d = r.ri(2, 6), n = rn(r, lv, [6, 10], [12, 20], [18, 30]), last = a + (n - 1) * d, s = n * (a + last) / 2, total = lv > 1;
    const sc = r.pick([
      { t: 'หอประชุมแถวแรกมี ' + a + ' ที่นั่ง แถวถัดไปเพิ่มขึ้นแถวละ ' + d + ' ที่นั่ง ถ้ามีทั้งหมด ' + n + ' แถว ', one: 'แถวที่ ' + n + ' มีกี่ที่นั่ง', all: 'มีที่นั่งรวมกี่ที่นั่ง', u: 'ที่นั่ง' },
      { t: 'นักเรียนออมเงินวันแรก ' + a + ' บาท และเพิ่มขึ้นวันละ ' + d + ' บาท เมื่อออมครบ ' + n + ' วัน ', one: 'วันสุดท้ายออมกี่บาท', all: 'มีเงินออมรวมกี่บาท', u: 'บาท' }
    ]);
    return Q(sc.t + (total ? sc.all : sc.one), total ? s : last, 'เป็นเลขคณิต $a_1 = ' + a + ',\\ d = ' + d + ',\\ n = ' + n + '$ · $a_n = ' + a + ' + ' + (n - 1) + '(' + d + ') = ' + last + '$' + (total ? ' · $S_n = ' + frac(n, 2) + '(' + a + ' + ' + last + ') = ' + s + '$' : ''), { unit: sc.u });
  };
  T1.wordGeo = (r, lv) => {
    if (lv === 1 || (lv === 2 && r.next() < 0.5)) {
      const a = r.ri(2, 9), q = lv === 1 ? 2 : 3, n = r.ri(5, lv === 1 ? 8 : 7), t = geo(a, q, n), total = lv > 1;
      return Q('ออมเงินวันแรก ' + a + ' บาท และวันต่อไปออมเป็น ' + q + ' เท่าของวันก่อน เมื่อออมครบ ' + n + ' วัน ' + (total ? 'มีเงินออมรวมกี่บาท' : 'วันสุดท้ายออมกี่บาท'), total ? sum(t) : t[n - 1],
        'เป็นเรขาคณิต $a_1 = ' + a + ',\\ r = ' + q + '$ · ' + (total ? '$S_{' + n + '} = ' + frac(a + '(' + q + '^{' + n + '} - 1)', q + ' - 1') + ' = ' + sum(t) + '$' : '$a_{' + n + '} = ' + a + ' \\cdot ' + q + '^{' + (n - 1) + '} = ' + t[n - 1] + '$'), { unit: 'บาท' });
    }
    const P = r.ri(2, 80) * 10000, p = r.pick([10, 20, 30]), k = lv === 3 ? 3 : 2, up = r.next() < 0.5, q = (up ? 100 + p : 100 - p) / 100, v = clean(P * Math.pow(q, k));
    return Q((up ? 'ที่ดินแปลงหนึ่งราคา ' + money(P) + ' บาท ราคาเพิ่มขึ้นปีละ ' : 'รถยนต์คันหนึ่งราคา ' + money(P) + ' บาท ราคาลดลงปีละ ') + p + '% ของราคาปีก่อน หลังผ่านไป ' + k + ' ปี ราคากี่บาท', v,
      'เป็นเรขาคณิต $r = ' + q + '$ · หลังผ่านไป ' + k + ' ปี ราคา $= ' + P + ' \\times (' + q + ')^{' + k + '} = ' + v + '$ บาท', { unit: 'บาท' });
  };
  T1.simpleInt = (r, lv) => {
    const P = r.ri(2, 60) * 1000, i = r.ri(2, 8), t = r.ri(2, lv === 1 ? 5 : 9), I = P * i * t / 100;
    if (lv === 3) return Q('ฝากเงิน ' + money(P) + ' บาท ดอกเบี้ยเชิงเดี่ยวปีละ ' + i + '% ต้องฝากกี่ปีจึงได้ดอกเบี้ยรวม ' + money(I) + ' บาท', t, '$I = Pin$: $' + I + ' = ' + P + ' \\times ' + i / 100 + ' \\times n$ ได้ $n = ' + t + '$', { unit: 'ปี' });
    const total = lv === 2;
    return Q('ฝากเงิน ' + money(P) + ' บาท ดอกเบี้ยเชิงเดี่ยวปีละ ' + i + '% เป็นเวลา ' + t + ' ปี จงหา' + (total ? 'เงินรวม (เงินต้นกับดอกเบี้ย)' : 'ดอกเบี้ยรวม'), total ? P + I : I,
      '$I = Pin = ' + P + ' \\times ' + i / 100 + ' \\times ' + t + ' = ' + I + '$' + (total ? ' · เงินรวม $= ' + P + ' + ' + I + ' = ' + (P + I) + '$' : ''), { unit: 'บาท' });
  };
  const r6 = (v) => Math.round(v * 1e6) / 1e6;
  const r2 = (v) => Math.round(v * 100) / 100;
  const BAHT = ' <small>(ตอบเป็นบาท ทศนิยมไม่เกิน 2 ตำแหน่ง)</small>';
  T1.compound = (r, lv) => {
    const m = lv === 1 ? 1 : lv === 2 ? r.pick([1, 2]) : r.pick([2, 4]), P = r.ri(2, 50) * 1000;
    const rate = lv === 1 ? r.pick([5, 10]) : m === 4 ? r.pick([4, 8]) : r.pick([4, 6, 8, 10]);
    const t = lv === 1 ? 2 : r.ri(lv === 3 || m === 1 ? 2 : 1, 3), i = rate / 100 / m, n = m * t, F = r6(Math.pow(1 + i, n)), v = r2(P * F);
    const how = m === 1 ? 'ปีละครั้ง' : m === 2 ? 'ทุกครึ่งปี' : 'ทุกไตรมาส';
    return Q('ฝากเงิน ' + money(P) + ' บาท ดอกเบี้ยปีละ ' + rate + '% ทบต้น' + how + ' เป็นเวลา ' + t + ' ปี เงินรวมกี่บาท (กำหนด $(' + clean(1 + i) + ')^{' + n + '} \\approx ' + F + '$)' + BAHT, v,
      '$i = ' + clean(i) + ',\\ n = ' + n + '$ · $A = P(1+i)^n = ' + P + ' \\times ' + F + ' \\approx ' + v + '$ บาท', { unit: 'บาท', tol: 0.5, money: true });
  };
  T1.annFV = (r, lv) => {
    const monthly = lv === 3, i = monthly ? r.pick([1, 2]) : r.pick(lv === 1 ? [5, 10] : [4, 6, 8, 10]), n = lv === 1 ? r.ri(2, 3) : lv === 2 ? r.ri(4, 8) : r.pick([6, 12]), R = r.ri(1, 20) * (monthly ? 500 : 1000);
    const F = r6(Math.pow(1 + i / 100, n)), v = r2(R * (F - 1) / (i / 100)), per = monthly ? 'เดือน' : 'ปี';
    return Q('ฝากเงินสิ้น' + per + 'ละ ' + money(R) + ' บาท ดอกเบี้ยทบต้น' + per + 'ละ ' + i + '% เป็นเวลา ' + n + ' ' + per + ' เมื่อสิ้น' + per + 'ที่ ' + n + ' มีเงินกี่บาท (กำหนด $(' + clean(1 + i / 100) + ')^{' + n + '} \\approx ' + F + '$)' + BAHT, v,
      '$A = R\\,' + frac('(1+i)^n - 1', 'i') + ' = ' + R + ' \\times ' + frac(F + ' - 1', i / 100) + ' \\approx ' + v + '$ บาท', { unit: 'บาท', tol: 1, money: true });
  };
  T1.annPay = (r, lv) => {
    const i = r.pick(lv === 1 ? [10] : [5, 6, 8, 10]), n = lv === 1 ? 2 : lv === 2 ? r.ri(3, 4) : r.ri(5, 8), P = r.ri(2, 40) * 5000;
    const F = r6(Math.pow(1 + i / 100, -n)), v = r2(P * (i / 100) / (1 - F));
    return Q('กู้เงิน ' + money(P) + ' บาท ผ่อนชำระเท่ากันทุกสิ้นปี รวม ' + n + ' งวด ดอกเบี้ยทบต้นปีละ ' + i + '% ค่างวดละกี่บาท (กำหนด $(' + clean(1 + i / 100) + ')^{-' + n + '} \\approx ' + F + '$)' + BAHT, v,
      '$R = ' + frac('P\\,i', '1 - (1+i)^{-n}') + ' = ' + frac(P + ' \\times ' + i / 100, '1 - ' + F) + ' \\approx ' + v + '$ บาท', { unit: 'บาท', tol: 1, money: true });
  };

  /* ---------- ลิมิตและความต่อเนื่อง ---------- */
  T1.limPoly = (r, lv) => {
    const a = nz(r, lv === 1 ? 1 : -4, 4), c = lv === 3 ? [r.ri(1, 3), r.ri(-4, 4), r.ri(-5, 5), r.ri(-9, 9)] : lv === 2 ? [r.ri(1, 4), r.ri(-6, 6), r.ri(-9, 9)] : [r.ri(1, 3), r.ri(-6, 6), r.ri(-9, 9)], v = pv(c, a);
    return Q('จงหา $' + lim('x \\to ' + a, '(' + poly(c) + ')') + '$', v, 'พหุนามต่อเนื่อง แทน $x = ' + a + '$ ได้ $' + v + '$');
  };
  T1.limGraph = (r, lv) => {
    const a = r.ri(-3, 5), m = nz(r, -3, 4), c = r.ri(-6, 8), L = m * a + c, V = L + nz(r, -6, 6);
    const askF = lv > 1 && r.next() < 0.3;
    const f = lv === 3 ? poly([1, 0, c]) : poly([m, c]), lv3L = a * a + c, lim0 = lv === 3 ? lv3L : L, dot = lv === 3 ? lv3L + (V - L) : V;
    return Q('กราฟของฟังก์ชัน $g$ เหมือนกราฟของ $y = ' + f + '$ แต่มีจุดโปร่งที่ $x = ' + a + '$ และมีจุดทึบแยกอยู่ที่ $(' + a + ', ' + dot + ')$ จงหา $' + (askF ? 'g(' + a + ')' : lim('x \\to ' + a, 'g(x)')) + '$', askF ? dot : lim0,
      askF ? 'ค่าฟังก์ชันดูจากจุดทึบ จึง $g(' + a + ') = ' + dot + '$' : 'ลิมิตดูจากแนวกราฟที่เข้าใกล้จุดโปร่ง ไม่ใช่จุดทึบ จึงได้ $' + lim0 + '$');
  };
  T1.limRat = (r, lv) => {
    for (;;) {
      const a = r.ri(-4, 5), top = lv === 1 ? [r.ri(1, 5), r.ri(-9, 9)] : [r.ri(1, 3), r.ri(-6, 6), r.ri(-9, 9)], bot = lv === 3 ? [1, r.ri(-4, 4), r.ri(1, 9)] : [r.ri(1, 4), r.ri(-9, 9)];
      const n = pv(top, a), d = pv(bot, a);
      if (!d || !n || Math.abs(d) > 20) continue;
      return Q('จงหา $' + lim('x \\to ' + a, frac(poly(top), poly(bot))) + '$', n / d, 'ตัวส่วนไม่เป็น $0$ จึงแทน $x = ' + a + '$ ได้ $' + frac(n, d) + ' = ' + nf(n / d) + '$');
    }
  };
  T1.limThm = (r, lv) => {
    const a = r.ri(-3, 5), P = nz(r, -8, 9), G0 = nz(r, -6, 8), m = r.ri(2, 5), n = r.ri(2, 5);
    let tex, v, how;
    if (lv === 1) { tex = '[' + m + 'f(x) + g(x)]'; v = m * P + G0; how = m + '(' + P + ') + ' + ng(G0); }
    else if (lv === 2) { tex = '[f(x) \\cdot g(x) - ' + n + 'g(x)]'; v = P * G0 - n * G0; how = '(' + P + ')(' + G0 + ') - ' + n + '(' + G0 + ')'; }
    else { if (P + G0 === 0) return T1.limThm(r, lv); tex = frac('[f(x)]^{2} - ' + n, 'f(x) + g(x)'); v = (P * P - n) / (P + G0); how = frac(ng(P) + '^2 - ' + n, P + ' + ' + ng(G0)); }
    return Q('ถ้า $' + lim('x \\to ' + a, 'f(x) = ' + P) + '$ และ $' + lim('x \\to ' + a, 'g(x) = ' + G0) + '$ จงหา $' + lim('x \\to ' + a, tex) + '$', v, 'ใช้ทฤษฎีบทลิมิตแยกคิดแล้วแทนค่า: $' + how + ' = ' + nf(v) + '$');
  };
  T1.limFactor = (r, lv) => {
    for (;;) {
      const a = nz(r, -6, 7), s = r.ri(-8, 8), k = lv === 1 ? 1 : lv === 2 ? r.ri(1, 3) : 1, top = [k, -k * (a + s), k * a * s];
      if (s === a) continue;
      if (lv < 3) {
        const v = k * (a - s);
        return Q('จงหา $' + lim('x \\to ' + a, frac(poly(top), poly([1, -a]))) + '$', v, 'แยกตัวประกอบเศษ: $' + (k === 1 ? '' : k) + '(' + poly([1, -a]) + ')(' + poly([1, -s]) + ')$ ตัด $(' + poly([1, -a]) + ')$ แล้วแทน $x = ' + a + '$ ได้ $' + v + '$');
      }
      const t = r.ri(-8, 8);
      if (t === a || t === s || t === 0 && s === 0) continue;
      const bot = [1, -(a + t), a * t], v = (a - s) / (a - t);
      return Q('จงหา $' + lim('x \\to ' + a, frac(poly(top), poly(bot))) + '$', v, 'แยกตัวประกอบทั้งเศษและส่วน ตัด $(' + poly([1, -a]) + ')$ เหลือ $' + frac(poly([1, -s]), poly([1, -t])) + '$ แทน $x = ' + a + '$ ได้ $' + nf(v) + '$');
    }
  };
  T1.limRoot = (r, lv) => {
    const k = r.ri(2, lv === 2 ? 12 : 9);
    if (lv === 1) {
      const m = r.ri(1, 4), root = '\\sqrt{' + poly([m, k * k]) + '}';
      return Q('จงหา $' + lim('x \\to 0', frac(root + ' - ' + k, 'x')) + '$', m / (2 * k), 'คูณด้วยสังยุค $' + root + ' + ' + k + '$ ตัด $x$ เหลือ $' + frac(m, root + ' + ' + k) + '$ แทน $x = 0$ ได้ $' + nf(m / (2 * k)) + '$');
    }
    if (lv === 2) {
      const flip = r.next() < 0.5, top = 'x - ' + k * k, bot = '\\sqrt{x} - ' + k, v = flip ? 1 / (2 * k) : 2 * k;
      return Q('จงหา $' + lim('x \\to ' + k * k, flip ? frac(bot, top) : frac(top, bot)) + '$', v, '$x - ' + k * k + ' = (\\sqrt{x} - ' + k + ')(\\sqrt{x} + ' + k + ')$ ตัดแล้วแทนค่าได้ $' + nf(v) + '$');
    }
    const a = r.ri(1, k * k - 1), b = k * k - a;
    return Q('จงหา $' + lim('x \\to ' + a, frac('\\sqrt{x + ' + b + '} - ' + k, 'x - ' + a)) + '$', 1 / (2 * k), 'คูณด้วยสังยุค เศษเหลือ $x - ' + a + '$ ตัดกับส่วน เหลือ $' + frac(1, '\\sqrt{x + ' + b + '} + ' + k) + ' \\to ' + nf(1 / (2 * k)) + '$');
  };
  T1.limCube = (r, lv) => {
    const a = lv === 3 ? nz(r, -5, 6) : r.ri(1, lv === 1 ? 5 : 7), m = r.ri(1, 3), c = a * a * a, topT = poly([m, 0, 0, -m * c]), pre = m === 1 ? '' : m;
    if (lv === 1) return Q('จงหา $' + lim('x \\to ' + a, frac(topT, poly([1, -a]))) + '$', 3 * m * a * a, (m === 1 ? '' : 'ดึง $' + m + '$ ออก แล้วใช้ ') + '$x^3 - a^3 = (x - a)(x^2 + ax + a^2)$ ตัดแล้วแทน $x = ' + a + '$ ได้ $' + 3 * m * a * a + '$');
    return Q('จงหา $' + lim('x \\to ' + a, frac(topT, poly([1, 0, -a * a]))) + '$', 3 * m * a / 2, 'ตัด $(' + poly([1, -a]) + ')$ เหลือ $' + frac(pre ? pre + '(' + poly([1, a, a * a]) + ')' : poly([1, a, a * a]), poly([1, a])) + '$ แทน $x = ' + a + '$ ได้ $' + nf(3 * m * a / 2) + '$');
  };
  const piece = (f1, f2, a) => 'ให้ $f(x) = ' + f1 + '$ เมื่อ $x < ' + a + '$ และ $f(x) = ' + f2 + '$ เมื่อ $x \\ge ' + a + '$ ';
  T1.limPiece = (r, lv) => {
    const a = r.ri(-3, 4), c1 = lv === 1 ? [r.ri(1, 4), r.ri(-6, 6)] : [1, r.ri(-4, 4), r.ri(-6, 6)], c2 = lv === 3 ? [-1, r.ri(-4, 4), r.ri(-6, 9)] : [nz(r, -4, 4), r.ri(-6, 9)];
    const left = r.next() < 0.5, c = left ? c1 : c2, v = pv(c, a);
    return Q(piece(poly(c1), poly(c2), a) + 'จงหา $' + lim('x \\to ' + (a < 0 ? '(' + a + ')' : a) + '^{' + (left ? '-' : '+') + '}', 'f(x)') + '$', v, (left ? 'ทางซ้าย ($x \\lt ' + a + '$)' : 'ทางขวา ($x \\gt ' + a + '$)') + ' ใช้ $' + poly(c) + '$ แทน $x = ' + a + '$ ได้ $' + v + '$');
  };
  T1.limAbs = (r, lv) => {
    const a = nz(r, -6, 6), k = lv === 1 ? 1 : r.ri(2, 9), c = lv === 3 ? nz(r, -9, 9) : 0, left = r.next() < 0.5, v = (left ? -k : k) + c, base = poly([1, -a]);
    return Q('จงหา $' + lim('x \\to ' + (a < 0 ? '(' + a + ')' : a) + '^{' + (left ? '-' : '+') + '}', (c ? '\\left(' : '') + frac((k === 1 ? '' : k) + '|' + base + '|', base) + (c ? pm(c) + '\\right)' : '')) + '$', v,
      (left ? 'ทางซ้าย $' + base + ' \\lt 0$ จึง $|' + base + '| = -(' + base + ')$' : 'ทางขวา $' + base + ' \\gt 0$ จึง $|' + base + '| = ' + base + '$') + ' ได้ $' + v + '$');
  };
  function kPiece(r, lv) {
    const a = r.ri(1, 4), m = nz(r, -4, 5), c = r.ri(-8, 9);
    if (lv === 1) { const k = m * a + c - a * a; return { f1: 'x^{2} + k', f2: poly([m, c]), a, k, how: a * a + ' + k = ' + (m * a + c) }; }
    const k = nz(r, -5, 6), b = r.ri(-6, 6);
    if (lv === 2) { const rhs = k * a + b; return { f1: 'kx' + pm(b), f2: String(rhs), a, k, how: a + 'k' + pm(b) + ' = ' + rhs }; }
    const e = k * a * a + b - m * a;
    return { f1: 'kx^{2}' + pm(b), f2: poly([m, e]), a, k, how: a * a + 'k' + pm(b) + ' = ' + (m * a + e) };
  }
  T1.limSideK = (r, lv) => {
    const p = kPiece(r, lv);
    return Q(piece(p.f1, p.f2, p.a) + 'จงหา $k$ ที่ทำให้ $' + lim('x \\to ' + p.a, 'f(x)') + '$ หาค่าได้', p.k, 'ลิมิตซ้ายต้องเท่าลิมิตขวา: $' + p.how + '$ ได้ $k = ' + p.k + '$');
  };
  T1.contK = (r, lv) => {
    const p = kPiece(r, lv);
    return Q(piece(p.f1, p.f2, p.a) + 'จงหา $k$ ที่ทำให้ $f$ ต่อเนื่องที่ $x = ' + p.a + '$', p.k, 'ต้องให้ลิมิตซ้าย = ลิมิตขวา = $f(' + p.a + ')$: $' + p.how + '$ ได้ $k = ' + p.k + '$');
  };
  T1.contValue = (r, lv) => {
    const a = nz(r, -6, 7), s = r.ri(-8, 8), k = lv === 2 ? 1 : r.ri(lv === 3 ? 2 : 1, 4);
    if (s === a) return T1.contValue(r, lv);
    const top = lv === 1 ? [k, 0, -k * a * a] : [k, -k * (a + s), k * a * s], v = lv === 1 ? 2 * k * a : k * (a - s);
    return Q('ให้ $f(x) = ' + frac(poly(top), poly([1, -a])) + '$ เมื่อ $x \\ne ' + a + '$ และ $f(' + a + ') = k$ ค่า $k$ เท่าใดจึงทำให้ $f$ ต่อเนื่องที่ $x = ' + a + '$', v, 'ต้องให้ $k$ เท่ากับลิมิต: แยกตัวประกอบแล้วตัด $(' + poly([1, -a]) + ')$ ได้ $' + lim('x \\to ' + a, 'f(x) = ' + v) + '$ จึง $k = ' + v + '$');
  };
  T1.limInf = (r, lv) => {
    const a = nz(r, -9, 9), d = r.ri(1, 6), b = r.ri(-9, 9), e = r.ri(1, 9), c = r.ri(1, 9);
    if (lv === 1) return Q('จงหา $' + lim('x \\to \\infty', frac(poly([a, b]), poly([d, e]))) + '$', a / d, 'หารเศษและส่วนด้วย $x$ เหลือ $' + frac(a, d) + ' = ' + nf(a / d) + '$');
    if (lv === 2) {
      const low = r.next() < 0.35, v = low ? 0 : a / d;
      return Q('จงหา $' + lim('x \\to \\infty', frac(low ? poly([a, b]) : poly([a, b, c]), poly([d, 0, e]))) + '$', v, 'หารด้วย $x^{2}$ ' + (low ? 'กำลังของเศษน้อยกว่าส่วน ได้ $0$' : 'เหลือ $' + frac(a, d) + ' = ' + nf(v) + '$'));
    }
    const m = r.ri(1, 7);
    return Q('จงหา $' + lim('x \\to \\infty', frac('\\sqrt{' + poly([m * m, e, c]) + '}', poly([d, b]))) + '$', m / d, 'หารด้วย $x$ (ในรูทหารด้วย $x^{2}$) เศษเข้าใกล้ $\\sqrt{' + m * m + '} = ' + m + '$ ส่วนเข้าใกล้ $' + d + '$ ได้ $' + nf(m / d) + '$');
  };

  /* ---------- อนุพันธ์ ---------- */
  const randPoly = (r, lv) => (lv === 1 ? [r.ri(1, 5), r.ri(-8, 8), r.ri(-9, 9)] : lv === 2 ? [r.ri(1, 3), r.ri(-5, 5), r.ri(-8, 8), r.ri(-9, 9)] : [r.ri(1, 2), r.ri(-4, 4), r.ri(-5, 5), r.ri(-8, 8), r.ri(-9, 9)]);
  T1.rateAvg = (r, lv) => {
    const c = lv === 3 ? [1, r.ri(-3, 3), r.ri(-5, 5), r.ri(0, 9)] : [r.ri(1, 4), r.ri(lv === 1 ? 0 : -6, 6), r.ri(0, 9)], a = r.ri(0, 3), b = a + r.ri(1, 4), v = (pv(c, b) - pv(c, a)) / (b - a);
    return Q('จงหาอัตราการเปลี่ยนแปลงเฉลี่ยของ $f(x) = ' + poly(c) + '$ ในช่วง $x = ' + a + '$ ถึง $x = ' + b + '$', v, '$' + frac('f(' + b + ') - f(' + a + ')', b + ' - ' + a) + ' = ' + frac(pv(c, b) + ' - ' + ng(pv(c, a)), b - a) + ' = ' + nf(v) + '$');
  };
  T1.rateInst = (r, lv) => {
    const c = lv === 3 ? [1, r.ri(1, 4), r.ri(1, 9), 0] : [r.ri(1, 5), lv === 1 ? 0 : r.ri(1, 12), 0], a = r.ri(1, 6), v = pv(pd(c), a);
    return Q('วัตถุเคลื่อนที่ได้ระยะทาง $s(t) = ' + poly(c, 't') + '$ เมตร จงหาความเร็วขณะ $t = ' + a + '$ วินาที', v, "$v(t) = s'(t) = " + poly(pd(c), 't') + '$ แทน $t = ' + a + '$ ได้ $' + v + '$', { unit: 'ม./วิ' });
  };
  T1.slopeAt = (r, lv) => {
    const c = randPoly(r, lv === 3 ? 2 : 1), a = r.ri(-3, 4);
    if (lv === 2 && r.next() < 0.5) {
      const b = a + r.ri(1, 4), v = (pv(c, b) - pv(c, a)) / (b - a);
      return Q('จงหาความชันของเส้นตัดกราฟ $y = ' + poly(c) + '$ ผ่านจุดที่ $x = ' + a + '$ และ $x = ' + b + '$', v, '$m = ' + frac(pv(c, b) + ' - ' + ng(pv(c, a)), b + ' - ' + ng(a)) + ' = ' + nf(v) + '$');
    }
    const v = pv(pd(c), a);
    return Q('จงหาความชันของเส้นสัมผัสกราฟ $y = ' + poly(c) + '$ ที่ $x = ' + a + '$', v, "$y' = " + poly(pd(c)) + '$ แทน $x = ' + a + '$ ได้ $' + v + '$');
  };
  T1.derivDef = (r, lv) => {
    if (lv === 3) {
      if (r.next() < 0.5) {
        const k = r.ri(2, 24), a = r.ri(1, 5), v = -k / (a * a);
        return Q('ให้ $f(x) = ' + frac(k, 'x') + "$ จงหา $f'(" + a + ")$ โดยหา $f'(x)$ จากนิยาม", v, "จากนิยาม $f'(x) = -" + frac(k, 'x^{2}') + '$ แทน $x = ' + a + '$ ได้ $' + nf(v) + '$');
      }
      const m = r.ri(2, 8), a = r.ri(1, m * m - 1), b = m * m - a;
      return Q('ให้ $f(x) = \\sqrt{x + ' + b + "}$ จงหา $f'(" + a + ")$ โดยหา $f'(x)$ จากนิยาม", 1 / (2 * m), "จากนิยาม $f'(x) = " + frac(1, '2\\sqrt{x + ' + b + '}') + '$ แทน $x = ' + a + '$ ได้ $' + nf(1 / (2 * m)) + '$');
    }
    const c = lv === 1 ? [r.ri(1, 6), 0, r.ri(-9, 9)] : [r.ri(1, 5), nz(r, -9, 9), r.ri(-9, 9)], a = nz(r, -4, 6), v = pv(pd(c), a);
    return Q('ให้ $f(x) = ' + poly(c) + "$ จงหา $f'(" + a + ")$ โดยหา $f'(x)$ จากนิยาม", v, "$\\dfrac{f(x+h) - f(x)}{h} = " + poly(pd(c)) + ' + ' + (c[0] === 1 ? '' : c[0]) + "h$ เมื่อ $h \\to 0$ ได้ $f'(x) = " + poly(pd(c)) + "$ จึง $f'(" + a + ') = ' + v + '$');
  };
  T1.derivPoly = (r, lv) => {
    const c = randPoly(r, lv), a = lv === 1 ? r.ri(0, 5) : r.ri(-3, 3), v = pv(pd(c), a);
    return Q('ให้ $y = ' + poly(c) + "$ จงหา $y'$ ที่ $x = " + a + '$', v, "$y' = " + poly(pd(c)) + '$ แทน $x = ' + a + '$ ได้ $' + v + '$');
  };
  T1.derivProd = (r, lv) => {
    const u = [r.ri(1, 4), nz(r, -6, 6)], w = lv === 1 ? [r.ri(1, 4), nz(r, -6, 6)] : lv === 2 ? [r.ri(1, 3), 0, nz(r, -6, 6)] : [1, nz(r, -4, 4), nz(r, -5, 5)], a = r.ri(-2, 4);
    const v = pv(pd(u), a) * pv(w, a) + pv(u, a) * pv(pd(w), a);
    return Q('ให้ $y = (' + poly(u) + ')(' + poly(w) + ")$ จงหา $y'$ ที่ $x = " + a + '$', v, "ใช้กฎผลคูณ $y' = (" + poly(pd(u)) + ')(' + poly(w) + ') + (' + poly(u) + ')(' + poly(pd(w)) + ')$ แทน $x = ' + a + '$ ได้ $' + v + '$');
  };
  T1.derivQuot = (r, lv) => {
    for (;;) {
      const u = lv === 3 ? [1, 0, r.ri(-6, 9)] : [r.ri(1, lv === 1 ? 4 : 7), r.ri(-6, 6)], w = [lv === 1 ? 1 : r.ri(1, 4), nz(r, -5, 6)], a = r.ri(-2, 4), d = pv(w, a), top = pv(pd(u), a) * d - pv(u, a) * w[0];
      if (!d || Math.abs(d) > 10 || !top) continue;
      const v = top / (d * d);
      return Q('ให้ $f(x) = ' + frac(poly(u), poly(w)) + "$ จงหา $f'(" + a + ')$', v, "กฎผลหาร $f'(x) = " + frac('(' + poly(pd(u)) + ')(' + poly(w) + ') - (' + poly(u) + ')(' + w[0] + ')', '(' + poly(w) + ')^{2}') + '$ แทน $x = ' + a + '$ ได้ $' + frac(top, d * d) + ' = ' + nf(v) + '$');
    }
  };
  T1.derivChain = (r, lv) => {
    if (lv === 3) {
      const t = r.pick([[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [5, 12, 13], [12, 5, 13], [8, 15, 17]]), a = t[0] * r.pick([1, -1]), c = t[1] * t[1], m = r.ri(1, 4), v = m * a / t[2], pre = m === 1 ? '' : String(m);
      return Q('ให้ $y = ' + pre + '\\sqrt{x^{2} + ' + c + "}$ จงหา $y'$ ที่ $x = " + a + '$', v, "กฎลูกโซ่ $y' = " + frac(pre + 'x', '\\sqrt{x^{2} + ' + c + '}') + '$ แทน $x = ' + a + '$ ได้ $' + nf(v) + '$');
    }
    for (;;) {
      const n = lv === 1 ? r.ri(2, 4) : r.ri(3, 5), u = lv === 1 ? [r.ri(1, 4), nz(r, -5, 5)] : [1, 0, nz(r, -5, 5)], a = r.ri(-2, 3), base = pv(u, a), v = n * Math.pow(base, n - 1) * pv(pd(u), a);
      if (!v || Math.abs(base) > 5 || Math.abs(v) > 20000) continue;
      return Q('ให้ $y = (' + poly(u) + ')^{' + n + "}$ จงหา $y'$ ที่ $x = " + a + '$', v, "กฎลูกโซ่ $y' = " + n + '(' + poly(u) + ')^{' + (n - 1) + '}(' + poly(pd(u)) + ')$ แทน $x = ' + a + '$ ได้ $' + v + '$');
    }
  };
  T1.deriv2 = (r, lv) => {
    const c = randPoly(r, lv === 1 ? 2 : 3), a = r.ri(-3, 3), d2 = pd(pd(c)), v = pv(d2, a);
    return Q('ให้ $f(x) = ' + poly(c) + "$ จงหา $f''(" + a + ')$', v, "$f'(x) = " + poly(pd(c)) + "$, $f''(x) = " + poly(d2) + '$ แทน $x = ' + a + '$ ได้ $' + v + '$');
  };
  T1.tanLine = (r, lv) => {
    const c = lv === 1 ? [r.ri(1, 4), r.ri(-6, 6), r.ri(-9, 9)] : [1, r.ri(-4, 4), r.ri(-6, 6), r.ri(-9, 9)], a = nz(r, -3, 3), m = pv(pd(c), a), y = pv(c, a), b = y - m * a;
    const base = 'เส้นสัมผัสกราฟ $y = ' + poly(c) + '$ ที่ $x = ' + a + '$ ', how = 'จุดสัมผัส $(' + a + ', ' + y + ')$ ความชัน $m = ' + m + '$';
    if (lv === 3) { const x2 = a + nz(r, -4, 4), v = y + m * (x2 - a); return Q(base + 'ผ่านจุดที่ $x = ' + x2 + '$ จุดนั้นมีค่า $y$ เท่าใด', v, how + ' สมการ $y - ' + ng(y) + ' = ' + ng(m) + '(x - ' + ng(a) + ')$ แทน $x = ' + x2 + '$ ได้ $y = ' + v + '$'); }
    return Q(base + 'ตัดแกน $y$ ที่ค่า $y$ เท่าใด', b, how + ' สมการ $y - ' + ng(y) + ' = ' + ng(m) + '(x - ' + ng(a) + ')$ แทน $x = 0$ ได้ $y = ' + b + '$');
  };
  T1.critX = (r, lv) => {
    if (lv === 1) { const a = r.ri(1, 4), h = nz(r, -8, 8), c = [a, -2 * a * h, r.ri(-9, 9)]; return Q('ให้ $f(x) = ' + poly(c) + "$ จงหาค่า $x$ ที่ $f'(x) = 0$", h, "$f'(x) = " + poly(pd(c)) + ' = 0$ ได้ $x = ' + h + '$'); }
    if (lv === 2) { const k = r.ri(1, 7), c = [1, 0, -3 * k * k, r.ri(-9, 9)], big = r.next() < 0.5, v = big ? k : -k; return Q('ให้ $f(x) = ' + poly(c) + '$ จงหาค่าวิกฤตที่เป็นจำนวน' + (big ? 'บวก' : 'ลบ'), v, "$f'(x) = " + poly(pd(c)) + ' = 0$ ได้ $x = \\pm ' + k + '$ ค่าที่ต้องการคือ $' + v + '$'); }
    const p = r.ri(-6, 3), s = p + r.ri(1, 6), c = [2, -3 * (p + s), 6 * p * s, r.ri(-9, 9)], big = r.next() < 0.5, v = big ? s : p;
    return Q('ให้ $f(x) = ' + poly(c) + '$ จงหาค่าวิกฤตที่' + (big ? 'มากกว่า' : 'น้อยกว่า') + ' (ของสองค่า)', v, "$f'(x) = " + poly(pd(c)) + ' = 6(' + poly([1, -p]) + ')(' + poly([1, -s]) + ') = 0$ ได้ $x = ' + p + ', ' + s + '$ ตอบ $' + v + '$');
  };
  T1.extVal = (r, lv) => {
    if (lv < 3) {
      const a = (lv === 1 ? 1 : r.ri(2, 3)) * (r.next() < 0.5 ? 1 : -1), h = nz(r, -6, 6), c = [a, -2 * a * h, r.ri(-9, 9)], v = pv(c, h), w = a > 0 ? 'ต่ำสุด' : 'สูงสุด';
      return Q('จงหาค่า' + w + 'ของ $f(x) = ' + poly(c) + '$', v, "$f'(x) = " + poly(pd(c)) + ' = 0$ ได้ $x = ' + h + '$ ค่า' + w + ' $= f(' + h + ') = ' + v + '$');
    }
    const k = r.ri(1, 5), c = [1, 0, -3 * k * k, r.ri(-9, 9)], max = r.next() < 0.5, x = max ? -k : k, v = pv(c, x), w = max ? 'สูงสุดสัมพัทธ์' : 'ต่ำสุดสัมพัทธ์';
    return Q('จงหาค่า' + w + 'ของ $f(x) = ' + poly(c) + '$', v, "$f'(x) = 0$ ที่ $x = \\pm " + k + '$ และค่า' + w + 'เกิดที่ $x = ' + x + '$ ได้ $' + v + '$');
  };
  T1.optimize = (r, lv) => {
    if (lv === 1) {
      const s = r.ri(5, 40) * 2, v = s * s / 4;
      return Q('จำนวนสองจำนวนรวมกันได้ $' + s + '$ ผลคูณของสองจำนวนนี้มีค่ามากที่สุดเท่าใด', v, 'ให้จำนวนหนึ่งเป็น $x$ ผลคูณ $P = x(' + s + ' - x)$ · $P\' = ' + s + ' - 2x = 0$ ได้ $x = ' + s / 2 + '$ ผลคูณ $= ' + v + '$');
    }
    if (lv === 2) {
      const wall = r.next() < 0.5, L = r.ri(5, 40) * (wall ? 8 : 4), v = wall ? L * L / 8 : L * L / 16;
      return Q(wall ? 'มีรั้วยาว ' + L + ' เมตร ล้อมที่ดินรูปสี่เหลี่ยมผืนผ้า 3 ด้าน อีกด้านติดกำแพง พื้นที่มากที่สุดกี่ตารางเมตร' : 'มีรั้วยาว ' + L + ' เมตร ล้อมที่ดินรูปสี่เหลี่ยมผืนผ้าครบ 4 ด้าน พื้นที่มากที่สุดกี่ตารางเมตร', v,
        wall ? '$A = x(' + L + ' - 2x)$ · $A\' = ' + L + ' - 4x = 0$ ได้ $x = ' + L / 4 + '$ พื้นที่ $= ' + v + '$' : '$A = x(' + L / 2 + ' - x)$ · $A\' = ' + L / 2 + ' - 2x = 0$ ได้ $x = ' + L / 4 + '$ พื้นที่ $= ' + v + '$', { unit: 'ตร.ม.' });
    }
    const a = r.ri(1, 5), h = r.ri(10, 60), c = r.ri(1, 20) * 100, co = [-a, 2 * a * h, -c], v = pv(co, h);
    return Q('ร้านค้าได้กำไร $P(x) = ' + poly(co) + '$ บาท เมื่อผลิตสินค้า $x$ ชิ้น กำไรสูงสุดกี่บาท', v, "$P'(x) = " + poly(pd(co)) + ' = 0$ ได้ $x = ' + h + '$ กำไร $= P(' + h + ') = ' + v + '$', { unit: 'บาท' });
  };

  /* ---------- ปริพันธ์ ---------- */
  const ig = (r, lv) => (lv === 1 ? [r.ri(1, 4) * 2, r.ri(-6, 8)] : lv === 2 ? [r.ri(1, 3) * 3, r.ri(-4, 4) * 2, r.ri(-6, 8)] : [r.ri(1, 2) * 4, r.ri(-3, 3) * 3, r.ri(-4, 4) * 2, r.ri(-6, 6)]);
  T1.antiF = (r, lv) => {
    const c = randPoly(r, lv), a = r.ri(-3, 3), v = pv(pd(c), a);
    return Q('ถ้า $F(x) = ' + poly(c) + '$ เป็นปฏิยานุพันธ์ของ $f$ จงหา $f(' + a + ')$', v, "$f(x) = F'(x) = " + poly(pd(c)) + '$ แทน $x = ' + a + '$ ได้ $' + v + '$');
  };
  T1.antiVal = (r, lv) => {
    const c = ig(r, lv), C0 = r.ri(-9, 12), b = nz(r, -2, 3), F = pi(c), v = pv(F, b) + C0;
    return Q("ให้ $F'(x) = " + poly(c) + '$ และ $F(0) = ' + C0 + '$ จงหา $F(' + b + ')$', clean(v), '$F(x) = ' + piTex(c) + ' + C$ และ $F(0) = ' + C0 + '$ ได้ $C = ' + C0 + '$ จึง $F(' + b + ') = ' + nf(v) + '$');
  };
  T1.antiC = (r, lv) => {
    const c = ig(r, lv), a = nz(r, -2, 2), C0 = nz(r, -9, 9), F = pi(c), y = clean(pv(F, a) + C0);
    return Q('ถ้า $F(x) = \\displaystyle\\int (' + poly(c) + ')\\,dx$ และกราฟของ $y = F(x)$ ผ่านจุด $(' + a + ', ' + y + ')$ จงหาค่าคงตัว $C$ (เมื่อ $F(x) = ' + piTex(c) + ' + C$)', C0, 'แทน $x = ' + a + '$: $' + nf(pv(F, a)) + ' + C = ' + y + '$ ได้ $C = ' + C0 + '$');
  };
  T1.curveY = (r, lv) => {
    const c = ig(r, lv), a = r.ri(-1, 2), d = nz(r, 1, 2), x2 = a + d, y = r.ri(-9, 12), F = pi(c), C0 = y - pv(F, a), v = clean(pv(F, x2) + C0);
    return Q('เส้นโค้งมีความชัน $\\dfrac{dy}{dx} = ' + poly(c) + '$ และผ่านจุด $(' + a + ', ' + y + ')$ จงหาค่า $y$ ที่ $x = ' + x2 + '$', v, '$y = ' + piTex(c) + ' + C$ แทนจุด $(' + a + ', ' + y + ')$ ได้ $C = ' + nf(C0) + '$ จึงที่ $x = ' + x2 + '$ ได้ $y = ' + nf(v) + '$');
  };
  const bracket = (c, a, b, v) => '\\Big[ ' + piTex(c, v) + ' \\Big]_{' + a + '}^{' + b + '}';
  T1.defInt = (r, lv) => {
    const c = ig(r, lv), a = lv === 1 ? 0 : r.ri(-2, 1), b = a + r.ri(1, 3), F = pi(c), v = clean(pv(F, b) - pv(F, a));
    return Q('จงหา $' + dint(a, b, '(' + poly(c) + ')') + '$', v, '$' + bracket(c, a, b) + ' = ' + nfp(pv(F, b)) + ' - ' + nfp(pv(F, a)) + ' = ' + nf(v) + '$');
  };
  T1.intProp = (r, lv) => {
    const a = r.ri(0, 2), b = a + r.ri(1, 3), c = b + r.ri(1, 3), P = nz(r, -9, 12), Q0 = nz(r, -9, 12);
    if (lv === 1) {
      const m = r.ri(2, 5), n = r.ri(2, 4), v = m * P - n * Q0;
      return Q('กำหนด $' + dint(a, c, 'f(x)') + ' = ' + P + '$ และ $' + dint(a, c, 'g(x)') + ' = ' + Q0 + '$ จงหา $' + dint(a, c, '[' + m + 'f(x) - ' + n + 'g(x)]') + '$', v, 'ดึงค่าคงตัวและแยกพจน์: $' + m + '(' + P + ') - ' + n + '(' + Q0 + ') = ' + v + '$');
    }
    if (lv === 2) {
      const v = P - Q0;
      return Q('กำหนด $' + dint(a, c, 'f(x)') + ' = ' + P + '$ และ $' + dint(a, b, 'f(x)') + ' = ' + Q0 + '$ จงหา $' + dint(b, c, 'f(x)') + '$', v, 'ช่วง $[' + a + ', ' + b + ']$ ต่อกับ $[' + b + ', ' + c + ']$ จึงได้ $' + P + ' - ' + ng(Q0) + ' = ' + v + '$');
    }
    const k = r.ri(2, 4), v = -k * (P + Q0);
    return Q('กำหนด $' + dint(a, b, 'f(x)') + ' = ' + P + '$ และ $' + dint(b, c, 'f(x)') + ' = ' + Q0 + '$ จงหา $' + dint(c, a, k + 'f(x)') + '$', v, '$' + dint(a, c, 'f(x)') + ' = ' + (P + Q0) + '$ กลับขอบเขตเปลี่ยนเครื่องหมาย จึงได้ $-' + k + '(' + (P + Q0) + ') = ' + v + '$');
  };
  T1.areaUnder = (r, lv) => {
    if (lv === 3) {
      const k = r.ri(1, 6), m = r.ri(1, 3), v = 4 * m * k * k * k / 3, f = m * k * k + ' - ' + (m === 1 ? '' : m) + 'x^{2}';
      return Q('จงหาพื้นที่ที่ปิดล้อมด้วยกราฟ $y = ' + f + '$ กับแกน $x$', v, 'ตัดแกน $x$ ที่ $x = \\pm ' + k + '$ · $' + dint(-k, k, '(' + f + ')') + ' = ' + nf(v) + '$', { unit: 'ตร.หน่วย' });
    }
    const c = lv === 1 ? [r.ri(1, 4) * 2, r.ri(0, 6)] : [r.ri(1, 3) * 3, 0, r.ri(1, 9)], a = lv === 1 ? 0 : r.ri(0, 2), b = a + r.ri(1, 4), F = pi(c), v = clean(pv(F, b) - pv(F, a));
    return Q('จงหาพื้นที่ใต้กราฟ $y = ' + poly(c) + '$ เหนือแกน $x$ ตั้งแต่ $x = ' + a + '$ ถึง $x = ' + b + '$', v, '$A = ' + bracket(c, a, b) + ' = ' + nf(v) + '$', { unit: 'ตร.หน่วย' });
  };
  T1.areaBetween = (r, lv) => {
    if (lv === 1) {
      const k = r.ri(1, 9), b = r.ri(2, 6), v = b * b * b / 3;
      return Q('จงหาพื้นที่ที่ปิดล้อมด้วย $y = x^{2} + ' + k + '$ และ $y = ' + k + '$ ตั้งแต่ $x = 0$ ถึง $x = ' + b + '$', v, '$A = ' + dint(0, b, '[(x^{2} + ' + k + ') - ' + k + ']') + ' = ' + nf(v) + '$', { unit: 'ตร.หน่วย' });
    }
    const p = lv === 2 ? 0 : -r.ri(1, 3), s = r.ri(lv === 2 ? 2 : 1, lv === 2 ? 7 : 5), a = lv === 2 ? r.ri(1, 3) : 1, m = a * (p + s), k = -p * s, v = a * Math.pow(s - p, 3) / 6, par = poly([a, 0, 0]);
    return Q('จงหาพื้นที่ที่ปิดล้อมด้วยกราฟ $y = ' + poly([m, k]) + '$ และ $y = ' + par + '$', v, 'จุดตัด: $' + par + ' = ' + poly([m, k]) + '$ ได้ $x = ' + p + ', ' + s + '$ เส้นตรงอยู่บน $A = ' + dint(p, s, '[(' + poly([m, k]) + ') - ' + par + ']') + ' = ' + nf(v) + '$', { unit: 'ตร.หน่วย' });
  };
  T1.displace = (r, lv) => {
    const c = lv === 1 ? [r.ri(1, 4) * 2, r.ri(0, 9)] : lv === 2 ? [r.ri(1, 3) * 3, r.ri(0, 4) * 2, r.ri(0, 9)] : [-r.ri(1, 3) * 2, r.ri(18, 30)], a = lv === 1 ? 0 : r.ri(0, 2), b = a + r.ri(1, 3), F = pi(c), v = clean(pv(F, b) - pv(F, a));
    return Q('วัตถุเคลื่อนที่แนวตรงด้วยความเร็ว $v(t) = ' + poly(c, 't') + '$ เมตรต่อวินาที จงหาการกระจัดตั้งแต่ $t = ' + a + '$ ถึง $t = ' + b + '$ วินาที', v, '$s = ' + bracket(c, a, b, 't') + ' = ' + nf(v) + '$ เมตร', { unit: 'ม.' });
  };

  const T1_NAMES = {
    seqTerm: 'พจน์จากสูตร', seqRec: 'ความสัมพันธ์เวียนเกิด', seqNext: 'หารูปแบบ', arithTerm: 'พจน์เลขคณิต', arithD: 'ผลต่างร่วม', geoTerm: 'พจน์เรขาคณิต', geoR: 'อัตราส่วนร่วม', arithCount: 'นับจำนวนพจน์',
    limSeq: 'ลิมิตของลำดับ', limGeo: 'ลิมิตรูปยกกำลัง', serPartial: 'ผลบวกย่อย', serTerm: 'พจน์จาก Sₙ', sigma: 'ซิกมา', sigmaSq: 'ซิกมากำลังสอง', arithSum: 'อนุกรมเลขคณิต', arithSum2: 'ผลบวก n พจน์ (เลขคณิต)',
    arithN: 'หาจำนวนพจน์', geoSum: 'ผลบวก n พจน์ (เรขาคณิต)', geoSumLast: 'อนุกรมเรขาคณิต', partSum: 'ผลบวกย่อยเศษส่วน', infSum: 'อนุกรมอนันต์', infR: 'หา r ของอนุกรมอนันต์', wordArith: 'โจทย์เลขคณิต', wordGeo: 'โจทย์เรขาคณิต',
    simpleInt: 'ดอกเบี้ยเชิงเดี่ยว', compound: 'ดอกเบี้ยทบต้น', annFV: 'เงินรวมค่ารายงวด', annPay: 'ค่างวดเงินกู้', limPoly: 'ลิมิตพหุนาม', limGraph: 'ลิมิตจากกราฟ', limRat: 'ลิมิตแทนค่า', limThm: 'ทฤษฎีบทลิมิต',
    limFactor: 'ลิมิตแยกตัวประกอบ', limRoot: 'ลิมิตติดรูท', limCube: 'ลิมิตกำลังสาม', limPiece: 'ลิมิตซ้าย–ขวา', limAbs: 'ลิมิตค่าสัมบูรณ์', limSideK: 'หา k ให้มีลิมิต', contK: 'หา k ให้ต่อเนื่อง', contValue: 'เติมจุดให้ต่อเนื่อง',
    limInf: 'ลิมิตที่อนันต์', rateAvg: 'อัตราเฉลี่ย', rateInst: 'ความเร็วขณะหนึ่ง', slopeAt: 'ความชัน', derivDef: 'อนุพันธ์จากนิยาม', derivPoly: 'สูตรอนุพันธ์', derivProd: 'กฎผลคูณ', derivQuot: 'กฎผลหาร', derivChain: 'กฎลูกโซ่',
    deriv2: 'อนุพันธ์อันดับสอง', tanLine: 'เส้นสัมผัส', critX: 'ค่าวิกฤต', extVal: 'ค่าสูงสุด–ต่ำสุด', optimize: 'โจทย์หาค่าเหมาะที่สุด', antiF: 'ความหมายปฏิยานุพันธ์', antiVal: 'หาค่า F(x)', antiC: 'หาค่าคงตัว C', curveY: 'หาเส้นโค้ง',
    defInt: 'ปริพันธ์จำกัดเขต', intProp: 'สมบัติปริพันธ์', areaUnder: 'พื้นที่ใต้กราฟ', areaBetween: 'พื้นที่ระหว่างกราฟ', displace: 'การกระจัด'
  };
  Object.assign(G, T1);

  const T1_LESSONS = {
    401: ['seqTerm', 'seqRec'], 402: ['seqNext', 'seqTerm'], 403: ['arithTerm', 'arithD'], 404: ['geoTerm', 'geoR'], 405: ['arithCount', 'arithTerm'],
    406: ['limSeq'], 407: ['limSeq', 'limGeo'], 408: ['serPartial', 'serTerm'], 409: ['sigma', 'sigmaSq'], 410: ['arithSum'],
    411: ['arithSum2', 'arithN'], 412: ['geoSumLast', 'geoR'], 413: ['geoSum'], 414: ['partSum', 'infSum'], 415: ['infSum', 'infR'],
    416: ['wordArith', 'wordGeo'], 417: ['simpleInt', 'compound'], 418: ['annFV', 'annPay'], 419: ['wordArith', 'wordGeo', 'infSum', 'compound'], 420: ['arithTerm', 'geoTerm', 'arithSum2', 'sigma', 'limSeq'],
    501: ['limPoly'], 502: ['limGraph'], 503: ['limPoly', 'limRat'], 504: ['limThm'], 505: ['limFactor'],
    506: ['limRoot', 'limCube'], 507: ['limPiece', 'limAbs', 'limSideK'], 508: ['limInf'], 509: ['contValue'], 510: ['contK'],
    511: ['rateAvg', 'rateInst'], 512: ['slopeAt'], 513: ['derivDef'], 514: ['derivDef'], 515: ['derivPoly'],
    516: ['derivProd', 'derivQuot'], 517: ['derivChain'], 518: ['deriv2'], 519: ['tanLine'], 520: ['critX'],
    521: ['extVal'], 522: ['optimize'], 523: ['antiF'], 524: ['antiVal'], 525: ['antiC'],
    526: ['antiVal', 'curveY'], 527: ['defInt'], 528: ['intProp'], 529: ['areaUnder'], 530: ['areaBetween'],
    531: ['limFactor', 'limInf', 'contK', 'limRoot'], 532: ['derivPoly', 'derivProd', 'derivQuot'], 533: ['derivChain', 'tanLine'], 534: ['critX', 'extVal', 'optimize'], 535: ['defInt', 'antiVal', 'displace'],
    536: ['areaUnder', 'areaBetween'], 537: ['limFactor', 'derivChain', 'extVal', 'defInt'], 538: ['limRoot', 'derivQuot', 'optimize', 'areaBetween'], 539: ['arithSum2', 'infSum', 'limFactor', 'derivPoly', 'defInt'], 540: ['arithSum', 'geoSum', 'compound', 'limInf', 'tanLine', 'areaUnder']
  };

  Object.assign(BY_LESSON, T1_LESSONS);
  const TYPES = Object.keys(G);

  function make(type, level, seed) {
    level = Math.max(1, Math.min(3, level || 1));
    const r = rng(seed);
    const o = G[type](r, level);
    if (T1[type]) {
      o.answer = clean(o.answer);
      o.solution = o.solution.replace(/(\\dfrac\{[^{}]*\}\{[^{}]*\}) = \1(?![\d{])/g, '$1');   // เศษส่วนอย่างต่ำอยู่แล้ว ไม่ต้องเขียนซ้ำ
      if (!o.money && !Number.isInteger(o.answer)) o.q += ' <small>(ตอบเป็นเศษส่วน เช่น 3/4 หรือทศนิยม 2 ตำแหน่ง)</small>';
    }
    o.type = type; o.level = level; o.seed = seed;
    if (o.tol == null) o.tol = Number.isInteger(o.answer) ? 1e-6 : (T1[type] ? 0.0051 : tolOf(o.answer));   // เทอม 1: ต้องปัดสองตำแหน่งให้ถูก
    return o;
  }
  return { make, TYPES, BY_LESSON, rng, NAMES: T1_NAMES };
});
