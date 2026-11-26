/* ==========================================================
   charts.js — ตัววาดแผนภาพด้วย SVG/HTML ที่เขียนเอง (ไม่ต้องใช้ไลบรารี ใช้ออฟไลน์ได้)
   ใช้ร่วมกันทั้งหน้าบทเรียนและเครื่องมือสร้างกราฟ
   ========================================================== */
(function (global) {
  'use strict';

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = (v) => Number(String(v).replace(/,/g, ''));
  // ตัดความคลาดเคลื่อนทศนิยมของ JavaScript (เช่น 0.1+0.2)
  const clean = (v) => parseFloat(Number(v).toFixed(10));

  /** แปลงข้อความ "1, 2 3;4" เป็นอาร์เรย์ตัวเลข (คืน null ถ้ามีค่าที่ไม่ใช่ตัวเลข) */
  function parseNumbers(text) {
    const parts = String(text).split(/[\s,;]+/).filter(Boolean);
    const out = parts.map(num);
    if (out.some((x) => !isFinite(x))) return null;
    return out;
  }

  /* ---------- แผนภาพจุด ---------- */
  function dotPlot(data, opt) {
    opt = opt || {};
    const vals = data.map(Number).sort((a, b) => a - b);
    if (!vals.length) return '';
    const unit = opt.step || 1;                     // ระยะห่างของค่าบนแกน
    const lo = Math.floor(vals[0] / unit) * unit;
    const hi = Math.ceil(vals[vals.length - 1] / unit) * unit;
    const nTicks = Math.round((hi - lo) / unit) + 1;
    const tickEvery = nTicks > 24 ? Math.ceil(nTicks / 24) : 1;
    const W = Math.max(360, Math.min(760, 60 + nTicks * 38));
    const padL = 28, padR = 28, axisY = 0;
    const plotW = W - padL - padR;
    const xOf = (v) => padL + (nTicks === 1 ? plotW / 2 : ((v - lo) / unit) * (plotW / (nTicks - 1)));
    const colW = nTicks === 1 ? plotW : plotW / (nTicks - 1);
    // จำนวนจุดซ้อนสูงสุด เพื่อกำหนดความสูงและรัศมี
    const counts = {};
    vals.forEach((v) => { const k = clean(v); counts[k] = (counts[k] || 0) + 1; });
    const maxC = Math.max.apply(null, Object.values(counts));
    const r = Math.max(4, Math.min(12, colW / 2 - 2, 150 / maxC / 2));
    const dotH = r * 2 + 2;
    const marks = opt.marks || [];
    const H = 40 + (marks.length ? 14 + marks.length * 13 : 0) + maxC * dotH + 34 + (opt.unit ? 18 : 0);
    const baseY = H - 34 - (opt.unit ? 18 : 0);
    let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="' +
      esc('แผนภาพจุดของข้อมูล ' + vals.length + ' ค่า ตั้งแต่ ' + vals[0] + ' ถึง ' + vals[vals.length - 1]) + '">';
    svg += '<line class="dp-axis" x1="' + (padL - 12) + '" y1="' + baseY + '" x2="' + (W - padR + 12) + '" y2="' + baseY + '"/>';
    for (let i = 0; i < nTicks; i += tickEvery) {
      const v = clean(lo + i * unit), x = xOf(v);
      svg += '<line class="dp-axis" x1="' + x + '" y1="' + baseY + '" x2="' + x + '" y2="' + (baseY + 6) + '"/>';
      svg += '<text class="dp-tick" x="' + x + '" y="' + (baseY + 22) + '" text-anchor="middle">' + v + '</text>';
    }
    let kdot = 0;
    Object.keys(counts).forEach((k) => {
      for (let j = 0; j < counts[k]; j++) {
        const outlier = opt.outliers && opt.outliers.indexOf(Number(k)) >= 0;
        svg += '<circle class="dp-dot' + (outlier ? ' out' : '') + '" style="--k:' + (kdot++) + '" cx="' + xOf(Number(k)) + '" cy="' + (baseY - r - 3 - j * dotH) + '" r="' + r + '"/>';
      }
    });
    marks.forEach((m, i) => {
      const x = xOf(m.value);
      svg += '<line class="dp-mark ' + (m.cls || '') + '" x1="' + x + '" y1="' + (18 + i * 13) + '" x2="' + x + '" y2="' + baseY + '"/>' +
        '<text class="dp-marklabel ' + (m.cls || '') + '" x="' + x + '" y="' + (13 + i * 13) + '" text-anchor="' + (m.anchor || 'middle') + '">' + esc(m.label) + '</text>';
    });
    if (opt.unit) svg += '<text class="dp-label" x="' + W / 2 + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(opt.unit) + '</text>';
    svg += '</svg>';
    return svg;
  }

  /* ---------- แผนภาพต้น-ใบ ---------- */
  /** แปลงข้อมูลเป็นแถว {stem, leaves[]} ; leafUnit = หน่วยของ "ใบ" (1 หรือ 0.1) */
  function stemRows(data, leafUnit) {
    const u = leafUnit || 1;
    const ns = data.map((v) => Math.round(Number(v) / u)).sort((a, b) => a - b);
    if (!ns.length) return [];
    const s0 = Math.floor(ns[0] / 10), s1 = Math.floor(ns[ns.length - 1] / 10);
    const rows = [];
    for (let s = s0; s <= s1; s++) rows.push({ stem: s, leaves: [] });   // เติมต้นที่ไม่มีใบด้วย
    ns.forEach((n) => rows[Math.floor(n / 10) - s0].leaves.push(n % 10));
    return rows;
  }

  function keyText(rows, u) {
    const r = rows.find((x) => x.leaves.length) || rows[0];
    const leaf = r.leaves.length ? r.leaves[0] : 0;
    const value = clean((r.stem * 10 + leaf) * (u || 1));
    return '<b>' + r.stem + ' | ' + leaf + '</b> แทน <b>' + value + '</b>';
  }

  /** opt: {leafUnit, unit, labels:[ซ้าย,ขวา], data2} ถ้ามี data2 จะวาดแบบหลังชนหลัง */
  function stemLeaf(data, opt) {
    opt = opt || {};
    const u = opt.leafUnit || 1;
    let html = '';
    if (opt.data2) {
      const all = data.concat(opt.data2);
      const base = stemRows(all, u), s0 = base[0].stem;
      const A = stemRows(data, u), B = stemRows(opt.data2, u);
      const get = (rows, s) => { const r = rows.find((x) => x.stem === s); return r ? r.leaves : []; };
      const lab = opt.labels || ['ชุด A', 'ชุด B'];
      html += '<table class="stemleaf" aria-label="แผนภาพต้น-ใบแบบหลังชนหลัง"><thead><tr><th>' + esc(lab[0]) + '</th><th>ต้น</th><th>' + esc(lab[1]) + '</th></tr></thead><tbody>';
      base.forEach((r) => {
        const l = get(A, r.stem).slice().sort((a, b) => b - a).join('');   // ใบฝั่งซ้ายเรียงจากขอบเข้าหาต้น (น้อยอยู่ใกล้ต้น)
        const rr = get(B, r.stem).join('');
        html += '<tr><td class="leaf l" aria-label="ใบฝั่ง ' + esc(lab[0]) + '">' + l + '</td><td class="stem mid">' + r.stem + '</td><td class="leaf">' + rr + '</td></tr>';
      });
      html += '</tbody></table>';
      const rb = B.find((x) => x.leaves.length), ra = A.slice().reverse().find((x) => x.leaves.length);
      const val = (r) => clean((r.stem * 10 + r.leaves[0]) * u);
      html += '<div class="key">คำอธิบาย: ฝั่งขวา <b>' + rb.stem + ' | ' + rb.leaves[0] + '</b> แทน <b>' + val(rb) +
        '</b> ; ฝั่งซ้าย (อ่านย้อนกลับ) <b>' + ra.leaves[0] + ' | ' + ra.stem + '</b> แทน <b>' + val(ra) + '</b></div>';
      void s0;
      return html;
    }
    const rows = stemRows(data, u);
    html += '<table class="stemleaf" aria-label="แผนภาพต้น-ใบ"><thead><tr><th>ต้น</th><th>ใบ</th></tr></thead><tbody>';
    rows.forEach((r, ri) => {
      html += '<tr style="--k:' + ri + '"><td class="stem">' + r.stem + '</td><td class="leaf">' + r.leaves.join('') + '</td></tr>';
    });
    html += '</tbody></table><div class="key">คำอธิบาย: ' + keyText(rows, u) + (opt.unit ? ' ' + esc(opt.unit) : '') + '</div>';
    return html;
  }

  /* ---------- ตัวช่วยแกนตัวเลข ---------- */
  // เลือกระยะห่างขีดแกนที่ "สวย" (1, 2, 5, 10, ...) ให้ได้ประมาณ target ขีด
  function niceStep(range, target) {
    const raw = range / (target || 6), mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const f = raw / mag;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * mag;
  }

  /* ---------- ตารางแจกแจงความถี่ ----------
     table = { half: 0.5, classes: [[ขีดจำกัดล่าง, ขีดจำกัดบน, ความถี่], ...] }
     half = ครึ่งหนึ่งของช่องว่างระหว่างชั้น (ข้อมูลจำนวนเต็ม = 0.5, ทศนิยม 1 ตำแหน่ง = 0.05) */
  function freqInfo(table) {
    const h = table.half == null ? 0.5 : table.half;
    let cum = 0;
    const n = table.classes.reduce((s, c) => s + c[2], 0);
    return table.classes.map((c) => {
      cum += c[2];
      return { lo: c[0], hi: c[1], f: c[2], cum, rel: (c[2] / n) * 100, bl: clean(c[0] - h), bu: clean(c[1] + h), mid: clean((c[0] + c[1]) / 2), n };
    });
  }
  const COLS = {
    limit: ['ชั้น (ขีดจำกัด)', (r) => r.lo + '–' + r.hi],
    boundary: ['ขอบชั้น', (r) => r.bl + '–' + r.bu],
    mid: ['จุดกึ่งกลาง', (r) => r.mid],
    f: ['ความถี่ (f)', (r) => r.f],
    cum: ['ความถี่สะสม', (r) => r.cum],
    rel: ['ร้อยละ', (r) => clean(Number(r.rel.toFixed(2)))],
    fx: ['f × x', (r) => clean(r.f * r.mid)],
    fx2: ['f × x²', (r) => clean(r.f * r.mid * r.mid)]
  };
  function freqTable(table, cols) {
    cols = cols || ['limit', 'f'];
    const rows = freqInfo(table);
    let html = '<div style="overflow-x:auto"><table class="data-table"><thead><tr>' + cols.map((c) => '<th>' + COLS[c][0] + '</th>').join('') + '</tr></thead><tbody>';
    rows.forEach((r, i) => { html += '<tr>' + cols.map((c) => '<td data-r="' + i + '" data-c="' + c + '">' + COLS[c][1](r) + '</td>').join('') + '</tr>'; });
    html += '<tr>' + cols.map((c, i) => i === 0 ? '<td data-r="tot" data-c="' + c + '"><b>รวม</b></td>' : c === 'f' ? '<td data-r="tot" data-c="f"><b>' + rows[0].n + '</b></td>' : c === 'fx' ? '<td data-r="tot" data-c="fx"><b>' + clean(rows.reduce((a, r) => a + r.f * r.mid, 0)) + '</b></td>' : c === 'fx2' ? '<td data-r="tot" data-c="fx2"><b>' + clean(rows.reduce((a, r) => a + r.f * r.mid * r.mid, 0)) + '</b></td>' : '<td></td>').join('') + '</tr>';
    return html + '</tbody></table></div>';
  }

  /* ---------- ฮิสโทแกรม / ฮิสโทแกรมความถี่สะสม ---------- */
  function histogram(table, opt) {
    opt = opt || {};
    const rows = freqInfo(table), n = rows.length;
    const vals = rows.map((r) => (opt.cum ? r.cum : r.f));
    const yMax0 = Math.max.apply(null, vals), step = niceStep(yMax0, 5);
    const yMax = Math.ceil(yMax0 / step) * step;
    const W = Math.max(380, Math.min(760, 100 + n * 58)), H = 300;
    const pl = 54, pr = 16, pt = 24, pb = 66, pw = W - pl - pr, ph = H - pt - pb, bw = pw / n;
    const yOf = (v) => pt + ph - (v / yMax) * ph;
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="' + esc((opt.cum ? 'ฮิสโทแกรมความถี่สะสม' : 'ฮิสโทแกรม') + ' ' + n + ' ชั้น') + '">';
    for (let v = 0; v <= yMax + 1e-9; v += step) {
      s += '<line x1="' + pl + '" y1="' + yOf(v) + '" x2="' + (W - pr) + '" y2="' + yOf(v) + '" stroke="var(--border)"/>' +
        '<text class="dp-tick" x="' + (pl - 8) + '" y="' + (yOf(v) + 4) + '" text-anchor="end">' + clean(v) + '</text>';
    }
    rows.forEach((r, i) => {
      const x = pl + i * bw, y = yOf(vals[i]);
      s += '<rect class="hist-bar' + (opt.cum ? ' cum' : '') + '" style="--k:' + i + '" x="' + (x + 1) + '" y="' + y + '" width="' + (bw - 2) + '" height="' + (pt + ph - y) + '" rx="3"/>' +
        '<text class="dp-label hist-val" style="--k:' + i + '" x="' + (x + bw / 2) + '" y="' + (y - 6) + '" text-anchor="middle">' + vals[i] + '</text>';
    });
    s += '<line class="dp-axis" x1="' + pl + '" y1="' + (pt + ph) + '" x2="' + (W - pr) + '" y2="' + (pt + ph) + '"/><line class="dp-axis" x1="' + pl + '" y1="' + pt + '" x2="' + pl + '" y2="' + (pt + ph) + '"/>';
    rows.forEach((r, i) => { s += '<text class="dp-tick" x="' + (pl + i * bw) + '" y="' + (pt + ph + 18) + '" text-anchor="middle">' + r.bl + '</text>'; });
    s += '<text class="dp-tick" x="' + (pl + n * bw) + '" y="' + (pt + ph + 18) + '" text-anchor="middle">' + rows[n - 1].bu + '</text>';
    s += '<text class="dp-label" x="' + (pl + pw / 2) + '" y="' + (H - 12) + '" text-anchor="middle">' + esc(opt.unit || 'ขอบชั้น') + '</text>';
    s += '<text class="dp-label" transform="translate(14 ' + (pt + ph / 2) + ') rotate(-90)" text-anchor="middle">' + (opt.cum ? 'ความถี่สะสม' : 'ความถี่') + '</text></svg>';
    return s;
  }

  /* ---------- ค่าสถิติห้าตัว / ควอร์ไทล์ (ตำแหน่ง r(N+1)/4 ตามหลักสูตร สสวท.) ---------- */
  function quartile(sortedArr, r) {
    const n = sortedArr.length, pos = (r * (n + 1)) / 4;
    if (pos <= 1) return sortedArr[0];
    if (pos >= n) return sortedArr[n - 1];
    const i = Math.floor(pos), frac = pos - i;
    return clean(sortedArr[i - 1] + frac * (sortedArr[i] - sortedArr[i - 1]));
  }
  function fiveNum(data) {
    const s = data.map(Number).sort((a, b) => a - b);
    const q1 = quartile(s, 1), q2 = quartile(s, 2), q3 = quartile(s, 3), iqr = clean(q3 - q1);
    const loF = clean(q1 - 1.5 * iqr), hiF = clean(q3 + 1.5 * iqr);
    const inside = s.filter((v) => v >= loF && v <= hiF);
    return { n: s.length, min: s[0], q1, q2, q3, max: s[s.length - 1], iqr, loFence: loF, hiFence: hiF,
      wLo: inside[0], wHi: inside[inside.length - 1], outliers: s.filter((v) => v < loF || v > hiF) };
  }

  /* ---------- แผนภาพกล่อง ----------
     series = [{label, data}] ; opt.unit, opt.values (แสดงตัวเลขกำกับ) */
  function boxPlot(series, opt) {
    opt = opt || {};
    const st = series.map((x) => Object.assign({ label: x.label }, fiveNum(x.data)));
    const lo = Math.min.apply(null, st.map((x) => x.min)), hi = Math.max.apply(null, st.map((x) => x.max));
    const step = niceStep(hi - lo || 1, 8);
    const a = Math.floor(lo / step) * step - (lo === Math.floor(lo / step) * step ? step : 0), b = Math.ceil(hi / step) * step + (hi === Math.ceil(hi / step) * step ? step : 0);
    const rowH = opt.values ? 96 : 74, labW = series.length > 1 || series[0].label ? 74 : 0;
    const W = 500, pl = labW + 20, pr = 24, pw = W - pl - pr, H = 28 + st.length * rowH + 44;
    const xOf = (v) => pl + ((v - a) / (b - a)) * pw;
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="' + esc('แผนภาพกล่อง ' + st.length + ' ชุด') + '">';
    const axisY = 20 + st.length * rowH;
    s += '<line class="dp-axis" x1="' + pl + '" y1="' + axisY + '" x2="' + (W - pr) + '" y2="' + axisY + '"/>';
    for (let v = a; v <= b + 1e-9; v += step) {
      const x = xOf(v);
      s += '<line stroke="var(--border)" x1="' + x + '" y1="14" x2="' + x + '" y2="' + axisY + '"/><text class="dp-tick" x="' + x + '" y="' + (axisY + 18) + '" text-anchor="middle">' + clean(v) + '</text>';
    }
    if (opt.unit) s += '<text class="dp-label" x="' + (pl + pw / 2) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(opt.unit) + '</text>';
    st.forEach((d, i) => {
      const cy = 20 + i * rowH + (opt.values ? 30 : 36), bh = 34;
      s += '<g class="box-g" style="--k:' + i + '">';
      if (st.length > 1 || d.label) s += '<text class="dp-label" x="' + (labW + 8) + '" y="' + (cy + 5) + '" text-anchor="end">' + esc(d.label || '') + '</text>';
      s += '<line class="bx-line" x1="' + xOf(d.wLo) + '" y1="' + cy + '" x2="' + xOf(d.q1) + '" y2="' + cy + '"/><line class="bx-line" x1="' + xOf(d.q3) + '" y1="' + cy + '" x2="' + xOf(d.wHi) + '" y2="' + cy + '"/>' +
        '<line class="bx-line" x1="' + xOf(d.wLo) + '" y1="' + (cy - 9) + '" x2="' + xOf(d.wLo) + '" y2="' + (cy + 9) + '"/><line class="bx-line" x1="' + xOf(d.wHi) + '" y1="' + (cy - 9) + '" x2="' + xOf(d.wHi) + '" y2="' + (cy + 9) + '"/>' +
        '<rect class="bx-box" x="' + xOf(d.q1) + '" y="' + (cy - bh / 2) + '" width="' + Math.max(2, xOf(d.q3) - xOf(d.q1)) + '" height="' + bh + '" rx="6"/>' +
        '<line class="bx-med" x1="' + xOf(d.q2) + '" y1="' + (cy - bh / 2) + '" x2="' + xOf(d.q2) + '" y2="' + (cy + bh / 2) + '"/>';
      d.outliers.forEach((o) => { s += '<circle class="bx-out" cx="' + xOf(o) + '" cy="' + cy + '" r="5.5"><title>ค่าผิดปกติ ' + o + '</title></circle>'; });
      if (opt.values) {
        [['Min', d.wLo], ['Q1', d.q1], ['Q2', d.q2], ['Q3', d.q3], ['Max', d.wHi]].forEach((p, k) => {
          s += '<text class="dp-tick" x="' + xOf(p[1]) + '" y="' + (cy + bh / 2 + 16 + (k % 2) * 13) + '" text-anchor="middle">' + p[0] + ' ' + p[1] + '</text>';
        });
      }
      s += '</g>';
    });
    return s + '</svg>';
  }

  global.Charts = { dotPlot, stemLeaf, stemRows, parseNumbers, esc, clean, freqInfo, freqTable, histogram, fiveNum, quartile, boxPlot };
})(window);
