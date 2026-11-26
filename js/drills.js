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

  /* ชนิดโจทย์ที่ใช้ในแต่ละคาบ (คาบ 13–14 เป็นการทบทวนรวม) */
  const BY_LESSON = {
    1: ['countGt'], 2: ['tblBound', 'tblMid', 'tblCum'], 3: ['quart', 'fence', 'outCount'], 4: ['mean', 'wmean', 'gmean'], 5: ['median', 'gmedian'],
    6: ['range', 'iqr'], 7: ['sdpop', 'sds'], 8: ['gvar'], 9: ['cv'], 10: ['meanAdd'], 11: ['cvCmp'], 12: ['pct'],
    13: ['mean', 'iqr', 'cv', 'gmean'], 14: ['median', 'sdpop', 'cvCmp', 'outCount']
  };
  const TYPES = Object.keys(G);

  function make(type, level, seed) {
    level = Math.max(1, Math.min(3, level || 1));
    const r = rng(seed);
    const o = G[type](r, level);
    o.type = type; o.level = level; o.seed = seed; o.tol = tolOf(o.answer);
    return o;
  }
  return { make, TYPES, BY_LESSON, rng };
});
