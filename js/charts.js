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

  /* ---------- แผนภูมิรูปภาพ ----------
     items = [[ชื่อหมวด, จำนวน], ...] ; opt = {per: 1 รูปแทนกี่หน่วย, unit, icon, counts: แสดงตัวเลขกำกับ}
     จำนวนต้องหาร per ลงตัว หรือเหลือครึ่งรูป */
  function pictograph(items, opt) {
    const per = opt.per, icon = esc(opt.icon || '🙂'), unit = esc(opt.unit || '');
    const rows = items.map(([label, v]) => {
      const n = v / per, full = Math.floor(n + 1e-9), half = n - full > 0.25;
      let pics = '';
      for (let i = 0; i < full; i++) pics += '<span class="pg-ic">' + icon + '</span>';
      if (half) pics += '<span class="pg-ic pg-half"><span>' + icon + '</span></span>';
      const said = (full ? full + ' รูป' : '') + (half ? (full ? 'กับอีก' : '') + 'ครึ่งรูป' : '');
      return '<tr><th scope="row">' + esc(label) + '</th><td><span class="pg-row" role="img" aria-label="' + said + '">' + pics + '</span></td>' +
        (opt.counts ? '<td class="pg-num">' + clean(v) + '</td>' : '') + '</tr>';
    }).join('');
    return '<table class="pictograph"><tbody>' + rows + '</tbody></table>' +
      '<div class="pg-key"><span class="pg-ic">' + icon + '</span> 1 รูป แทน ' + per + ' ' + unit + '</div>';
  }

  /* ---------- แผนภูมิวงกลม ----------
     items = [[ชื่อหมวด, จำนวน], ...] ไม่เกิน 5 หมวด ; opt.show = 'pct' | 'angle' | 'count' | 'none'
     เริ่มที่ 12 นาฬิกา วนตามเข็ม ใช้เลขในวงกลมจับคู่ส่วนกับคำอธิบาย (ไม่พึ่งสีอย่างเดียว) */
  const PIE_NO = ['①', '②', '③', '④', '⑤'];
  function pieValue(v, total, show, unit) {
    const r1 = (x) => clean(Number(x.toFixed(1)));
    if (show === 'pct') return r1(v / total * 100) + '%';
    if (show === 'angle') return r1(v / total * 360) + '°';
    if (show === 'count') return clean(v) + (unit ? ' ' + unit : '');
    return '';
  }
  function pieChart(items, opt) {
    opt = opt || {};
    const show = opt.show || 'pct', total = items.reduce((a, x) => a + x[1], 0);
    const W = 300, H = 244, cx = 150, cy = 122, r = 82;
    const at = (t, rad) => [cx + rad * Math.sin(t * 2 * Math.PI), cy - rad * Math.cos(t * 2 * Math.PI)];
    const f = (n) => Number(n.toFixed(2));
    let acc = 0, slices = '', labels = '';
    const said = [];
    items.forEach(([name, v], i) => {
      const a = acc / total, b = (acc + v) / total, mid = (a + b) / 2;
      acc += v;
      const val = pieValue(v, total, show, opt.unit);
      const tip = '<title>' + esc(name + (val ? ' ' + val : '')) + '</title>';
      if (items.length === 1) slices += '<circle class="pie-slice pie-c' + (i + 1) + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '">' + tip + '</circle>';
      else {
        const p = at(a, r), q = at(b, r);
        slices += '<path class="pie-slice pie-c' + (i + 1) + '" d="M' + cx + ' ' + cy + ' L' + f(p[0]) + ' ' + f(p[1]) + ' A' + r + ' ' + r + ' 0 ' + (b - a > 0.5 ? 1 : 0) + ' 1 ' + f(q[0]) + ' ' + f(q[1]) + ' Z">' + tip + '</path>';
      }
      const l = at(mid, r + 14), s = Math.sin(mid * 2 * Math.PI);
      labels += '<text class="pie-label" x="' + f(l[0]) + '" y="' + f(l[1] + 5) + '" text-anchor="' + (s > 0.3 ? 'start' : s < -0.3 ? 'end' : 'middle') + '">' + PIE_NO[i] + (val ? ' ' + esc(val) : '') + '</text>';
      said.push(name + (val ? ' ' + val : ''));
    });
    const legend = items.map(([name, v], i) => {
      const val = pieValue(v, total, show, opt.unit);
      return '<li><span class="pie-key pie-c' + (i + 1) + '" aria-hidden="true"></span>' + PIE_NO[i] + ' ' + esc(name) + (val ? ' <b>' + esc(val) + '</b>' : '') + '</li>';
    }).join('');
    return '<svg class="pie-svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="' + esc('แผนภูมิวงกลม: ' + said.join(', ')) + '">' +
      slices + labels + '</svg><ul class="pie-legend">' + legend + '</ul>';
  }

  /* ---------- แผนภูมิแท่ง ----------
     items = [[ชื่อหมวด, จำนวน], ...] ใช้ \n ในชื่อเพื่อขึ้นบรรทัดใหม่
     opt = {dir: 'v' ตั้ง | 'h' นอน, unit: ชื่อแกนจำนวน, values: ตัวเลขปลายแท่ง, max, step, start: ค่าเริ่มแกน (ปกติ 0)} */
  function barChart(items, opt) {
    opt = opt || {};
    const horiz = opt.dir === 'h', start = opt.start || 0, vals = items.map((x) => x[1]);
    const top = Math.max.apply(null, vals);
    const step = opt.step || niceStep((top - start) || 1, 5);
    const max = opt.max || start + Math.ceil((top - start) / step - 1e-9) * step;
    const ticks = [];
    for (let v = start; v <= max + 1e-9; v += step) ticks.push(clean(v));
    const lines = items.map((x) => String(x[0]).split('\n'));
    const plain = (x) => String(x[0]).replace(/\n/g, '');
    const aria = esc((horiz ? 'แผนภูมิแท่งแนวนอน' : 'แผนภูมิแท่งแนวตั้ง') + (start ? ' แกนจำนวนเริ่มที่ ' + start : '') + ': ' + items.map((x) => plain(x) + ' ' + x[1]).join(', '));
    const tip = (x) => (opt.values ? '<title>' + esc(plain(x) + ' ' + x[1]) + '</title>' : '');
    const f = (n) => Number(n.toFixed(2));
    const text = (cls, x, y, anchor, str) => '<text class="' + cls + '" x="' + f(x) + '" y="' + f(y) + '" text-anchor="' + anchor + '">' + esc(str) + '</text>';
    // แท่งปลายมน โคนติดแกน
    const bar = (x, y, w, h, item) => {
      const r = Math.min(4, w / 2, h / 2);
      const d = horiz
        ? 'M' + f(x) + ' ' + f(y) + ' h' + f(w - r) + ' q' + f(r) + ' 0 ' + f(r) + ' ' + f(r) + ' v' + f(h - 2 * r) + ' q0 ' + f(r) + ' ' + f(-r) + ' ' + f(r) + ' h' + f(r - w) + ' Z'
        : 'M' + f(x) + ' ' + f(y + h) + ' v' + f(r - h) + ' q0 ' + f(-r) + ' ' + f(r) + ' ' + f(-r) + ' h' + f(w - 2 * r) + ' q' + f(r) + ' 0 ' + f(r) + ' ' + f(r) + ' v' + f(h - r) + ' Z';
      return '<path class="bar-mark" d="' + d + '">' + tip(item) + '</path>';
    };
    const W = 300;
    let s = '';
    if (horiz) {
      const longest = Math.max.apply(null, lines.map((l) => Math.max.apply(null, l.map((t) => t.replace(/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/g, '').length))));
      const pl = Math.max(52, Math.min(118, longest * 8 + 12)), pr = opt.values ? 30 : 14, pt = 8;
      const rows = lines.map((l) => Math.max(38, l.length * 16 + 12));
      const ph = rows.reduce((a, b) => a + b, 0), pw = W - pl - pr, H = pt + ph + 24 + (opt.unit ? 20 : 0);
      const xOf = (v) => pl + ((v - start) / (max - start)) * pw;
      ticks.forEach((v) => { s += '<line class="bar-grid" x1="' + f(xOf(v)) + '" y1="' + pt + '" x2="' + f(xOf(v)) + '" y2="' + (pt + ph) + '"/>' + text('dp-tick', xOf(v), pt + ph + 17, 'middle', v); });
      let y = pt;
      items.forEach((it, i) => {
        const h = rows[i], bh = 22, by = y + (h - bh) / 2;
        s += bar(pl, by, Math.max(0.1, xOf(it[1]) - pl), bh, it);
        lines[i].forEach((t, k) => { s += text('bar-cat', pl - 7, y + h / 2 + 4 + (k - (lines[i].length - 1) / 2) * 16, 'end', t); });
        if (opt.values) s += text('bar-val', xOf(it[1]) + 5, by + bh / 2 + 5, 'start', it[1]);
        y += h;
      });
      s += '<line class="dp-axis" x1="' + pl + '" y1="' + pt + '" x2="' + pl + '" y2="' + (pt + ph) + '"/>';
      if (opt.unit) s += text('bar-axis', pl + pw / 2, H - 5, 'middle', opt.unit);
      return '<svg class="bar-svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="' + aria + '">' + s + '</svg>';
    }
    const pl = 34, pr = 8, pt = opt.unit ? 40 : 22, ph = 170, pw = W - pl - pr, slot = pw / items.length;
    const nLines = Math.max.apply(null, lines.map((l) => l.length));
    const H = pt + ph + 8 + nLines * 16 + 4, bw = Math.min(40, slot * 0.6);
    const yOf = (v) => pt + ph - ((v - start) / (max - start)) * ph;
    ticks.forEach((v) => { s += '<line class="bar-grid" x1="' + pl + '" y1="' + f(yOf(v)) + '" x2="' + (W - pr) + '" y2="' + f(yOf(v)) + '"/>' + text('dp-tick', pl - 6, yOf(v) + 4, 'end', v); });
    items.forEach((it, i) => {
      const cx = pl + slot * (i + 0.5), y = yOf(it[1]);
      s += bar(cx - bw / 2, y, bw, Math.max(0.1, pt + ph - y), it);
      if (opt.values) s += text('bar-val', cx, y - 6, 'middle', it[1]);
      lines[i].forEach((t, k) => { s += text('bar-cat', cx, pt + ph + 18 + k * 16, 'middle', t); });
    });
    s += '<line class="dp-axis" x1="' + pl + '" y1="' + (pt + ph) + '" x2="' + (W - pr) + '" y2="' + (pt + ph) + '"/>';
    if (opt.unit) s += text('bar-axis', 4, 14, 'start', opt.unit);
    return '<svg class="bar-svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="' + aria + '">' + s + '</svg>';
  }

  /* ---------- กราฟของลำดับ (ใช้ในบทลำดับและอนุกรม) ----------
     opt = { series: [{ label, pts: [[n, ค่า], ...], kind: 'dot' | 'line' | 'bar' }],
             hline: [{ y, label }] เส้นประแนวนอน (เช่น ลิมิต), xLabel, yLabel, yMin, yMax, xMax, values: แสดงค่าเหนือจุด } */
  function seqPlot(opt) {
    const series = opt.series || [], f = (n) => Number(n.toFixed(2));
    const all = [];
    series.forEach((s) => s.pts.forEach((p) => all.push(p)));
    (opt.hline || []).forEach((h) => all.push([0, h.y]));
    const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
    const xMax = opt.xMax || Math.max.apply(null, xs);
    let yMin = opt.yMin !== undefined ? opt.yMin : Math.min(0, Math.min.apply(null, ys));
    let yMaxRaw = opt.yMax !== undefined ? opt.yMax : Math.max.apply(null, ys);
    const yStep = opt.yStep || niceStep((yMaxRaw - yMin) || 1, 5);
    const yTop = opt.yMax !== undefined ? opt.yMax : Math.ceil(yMaxRaw / yStep - 1e-9) * yStep;
    if (opt.yMin === undefined && yMin < 0) yMin = Math.floor(yMin / yStep + 1e-9) * yStep;
    const xStep = opt.xStep || Math.max(1, Math.round(niceStep(xMax, 8)));
    const W = 520, pl = 46, pr = 18, pt = opt.yLabel ? 34 : 18, ph = 200, pw = W - pl - pr, H = pt + ph + 44;
    const xOf = (v) => pl + (v / (xMax + 0.6)) * pw, yOf = (v) => pt + ph - ((v - yMin) / ((yTop - yMin) || 1)) * ph;
    const text = (cls, x, y, anchor, str) => '<text class="' + cls + '" x="' + f(x) + '" y="' + f(y) + '" text-anchor="' + anchor + '">' + esc(str) + '</text>';
    let s = '';
    for (let v = yMin; v <= yTop + 1e-9; v += yStep) s += '<line class="bar-grid" x1="' + pl + '" y1="' + f(yOf(v)) + '" x2="' + (W - pr) + '" y2="' + f(yOf(v)) + '"/>' + text('dp-tick', pl - 6, yOf(v) + 4, 'end', clean(v));
    for (let v = xStep; v <= xMax + 1e-9; v += xStep) s += text('dp-tick', xOf(v), pt + ph + 18, 'middle', v);
    const zero = Math.max(yMin, 0);
    s += '<line class="dp-axis" x1="' + pl + '" y1="' + f(yOf(zero)) + '" x2="' + (W - pr) + '" y2="' + f(yOf(zero)) + '"/><line class="dp-axis" x1="' + pl + '" y1="' + pt + '" x2="' + pl + '" y2="' + (pt + ph) + '"/>';
    (opt.hline || []).forEach((h) => {
      s += '<line class="seq-limit" x1="' + pl + '" y1="' + f(yOf(h.y)) + '" x2="' + (W - pr) + '" y2="' + f(yOf(h.y)) + '"/>';
    });
    // คำอธิบายเส้นประ วางมุมขวาบนของกราฟ (ไม่ชนจุดข้อมูล)
    (opt.hline || []).filter((h) => h.label).forEach((h, i) => {
      const y = pt + 10 + i * 18;
      const x0 = h.pos === 'left' ? pl + 12 : W - pr - 118;
      s += '<line class="seq-limit" x1="' + x0 + '" y1="' + y + '" x2="' + (x0 + 26) + '" y2="' + y + '"/>' + text('seq-limit-t', x0 + 32, y + 4, 'start', h.label);
    });
    series.forEach((sr, si) => {
      const col = 'seq-c' + (si % 2 + 1);
      if (sr.kind === 'line') s += '<polyline class="seq-line ' + col + '" fill="none" points="' + sr.pts.map((p) => f(xOf(p[0])) + ',' + f(yOf(p[1]))).join(' ') + '"/>';
      sr.pts.forEach((p) => {
        const x = xOf(p[0]), y = yOf(p[1]), tip = '<title>' + esc('n = ' + p[0] + ' ค่า ' + clean(p[1])) + '</title>';
        if (sr.kind === 'bar') {
          const bw = Math.min(26, pw / (xMax + 0.6) * 0.62), top = Math.min(y, yOf(zero)), h = Math.abs(yOf(zero) - y);
          s += '<rect class="seq-bar ' + col + '" x="' + f(x - bw / 2) + '" y="' + f(top) + '" width="' + f(bw) + '" height="' + f(Math.max(h, 0.5)) + '" rx="3">' + tip + '</rect>';
        } else s += '<circle class="seq-dot ' + col + '" cx="' + f(x) + '" cy="' + f(y) + '" r="5.2">' + tip + '</circle>';
        if (opt.values) s += text('bar-val seq-val', x, (p[1] >= 0 ? y - 9 : y + 18), 'middle', clean(p[1]));
      });
    });
    s += text('bar-axis', pl + pw / 2, pt + ph + 38, 'middle', opt.xLabel || 'n');
    if (opt.yLabel) s += text('bar-axis', 4, 16, 'start', opt.yLabel);
    if (series.length > 1) series.forEach((sr, si) => { s += '<circle class="seq-dot seq-c' + (si % 2 + 1) + '" cx="' + (pl + 16 + si * 170) + '" cy="' + (H + 12) + '" r="4.5"/>' + text('bar-cat', pl + 26 + si * 170, H + 16, 'start', sr.label || ''); });
    const aria = esc('กราฟของลำดับ ' + series.map((sr) => (sr.label || '') + ' ' + sr.pts.slice(0, 8).map((p) => 'n=' + p[0] + ' ค่า ' + clean(p[1])).join(', ')).join(' | ') + ((opt.hline || []).length ? ' เส้นประที่ ' + opt.hline.map((h) => clean(h.y)).join(', ') : ''));
    return '<svg class="bar-svg seq-svg" viewBox="0 0 ' + W + ' ' + (H + (series.length > 1 ? 26 : 0)) + '" width="' + W + '" role="img" aria-label="' + aria + '">' + s + '</svg>';
  }

  /* ---------- กราฟของฟังก์ชัน (ใช้ในบทแคลคูลัส) ----------
     opt = { xMin, xMax, yMin, yMax, xStep, yStep,
             curves: [{ pts: [[x, y], ...] }] เส้นโค้งหรือเส้นตรง (แยกท่อนด้วยการใส่หลายเส้น),
             marks: [{ x, y, kind: 'open' | 'closed', label }] จุดทึบ/จุดโปร่ง,
             vguides: [{ x, label }], hguides: [{ y, label }] เส้นประ } */
  function funcPlot(opt) {
    const f = (n) => Number(n.toFixed(2));
    const xMin = opt.xMin, xMax = opt.xMax, yMin = opt.yMin, yMax = opt.yMax;
    const xStep = opt.xStep || 1, yStep = opt.yStep || 1;
    const W = 520, pl = 40, pr = 20, pt = 20, ph = 210, pw = W - pl - pr, H = pt + ph + 30;
    const xOf = (v) => pl + ((v - xMin) / (xMax - xMin)) * pw, yOf = (v) => pt + ph - ((v - yMin) / (yMax - yMin)) * ph;
    const text = (cls, x, y, anchor, str) => '<text class="' + cls + '" x="' + f(x) + '" y="' + f(y) + '" text-anchor="' + anchor + '">' + esc(str) + '</text>';
    const ax = Math.min(Math.max(0, xMin), xMax), ay = Math.min(Math.max(0, yMin), yMax);
    let s = '';
    for (let v = Math.ceil(yMin / yStep - 1e-9) * yStep; v <= yMax + 1e-9; v += yStep) {
      s += '<line class="bar-grid" x1="' + pl + '" y1="' + f(yOf(v)) + '" x2="' + (W - pr) + '" y2="' + f(yOf(v)) + '"/>';
      if (Math.abs(v) > 1e-9) s += text('dp-tick', xOf(ax) - 6, yOf(v) + 4, 'end', clean(v));
    }
    for (let v = Math.ceil(xMin / xStep - 1e-9) * xStep; v <= xMax + 1e-9; v += xStep) {
      s += '<line class="bar-grid" x1="' + f(xOf(v)) + '" y1="' + pt + '" x2="' + f(xOf(v)) + '" y2="' + (pt + ph) + '"/>';
      if (Math.abs(v) > 1e-9) s += text('dp-tick', xOf(v), yOf(ay) + 16, 'middle', clean(v));
    }
    s += '<line class="dp-axis" x1="' + pl + '" y1="' + f(yOf(ay)) + '" x2="' + (W - pr) + '" y2="' + f(yOf(ay)) + '"/><line class="dp-axis" x1="' + f(xOf(ax)) + '" y1="' + pt + '" x2="' + f(xOf(ax)) + '" y2="' + (pt + ph) + '"/>';
    s += text('bar-axis', W - pr, yOf(ay) - 6, 'end', opt.xLabel || 'x') + text('bar-axis', xOf(ax) + 8, pt + 8, 'start', opt.yLabel || 'y');
    (opt.vguides || []).forEach((g) => {
      s += '<line class="func-guide" x1="' + f(xOf(g.x)) + '" y1="' + pt + '" x2="' + f(xOf(g.x)) + '" y2="' + (pt + ph) + '"/>';
      if (g.label) s += text('func-guide-t', xOf(g.x), pt + ph + 24, 'middle', g.label);
    });
    (opt.hguides || []).forEach((g) => {
      s += '<line class="func-guide" x1="' + pl + '" y1="' + f(yOf(g.y)) + '" x2="' + (W - pr) + '" y2="' + f(yOf(g.y)) + '"/>';
      if (g.label) s += text('func-guide-t', W - pr - 4, yOf(g.y) - 6, 'end', g.label);
    });
    (opt.curves || []).forEach((cv, ci) => {
      const pts = cv.pts.filter((p) => p[1] >= yMin - 1e-9 && p[1] <= yMax + 1e-9);
      s += '<polyline class="func-curve' + ((cv.c2 !== undefined ? cv.c2 : ci % 2) ? ' func-c2' : '') + (cv.dash ? ' func-dash' : '') + '" points="' + pts.map((p) => f(xOf(p[0])) + ',' + f(yOf(p[1]))).join(' ') + '"/>';
    });
    (opt.marks || []).forEach((m) => {
      s += '<circle class="func-pt-' + (m.kind === 'open' ? 'open' : 'closed') + '" cx="' + f(xOf(m.x)) + '" cy="' + f(yOf(m.y)) + '" r="5.6"><title>' + esc('x = ' + clean(m.x) + ', y = ' + clean(m.y) + (m.kind === 'open' ? ' (จุดโปร่ง: ไม่รวมจุดนี้)' : '')) + '</title></circle>';
      if (m.label) s += text('func-pt-t', xOf(m.x) + (m.dx !== undefined ? m.dx : 10), yOf(m.y) + (m.dy !== undefined ? m.dy : -10), 'start', m.label);
    });
    const aria = esc('กราฟของฟังก์ชัน' + ((opt.marks || []).length ? ' จุดสำคัญ ' + opt.marks.map((m) => '(' + clean(m.x) + ', ' + clean(m.y) + (m.kind === 'open' ? ' จุดโปร่ง' : '') + ')').join(' ') : ''));
    return '<svg class="bar-svg func-svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="' + aria + '">' + s + '</svg>';
  }

  global.Charts = { dotPlot, stemLeaf, stemRows, parseNumbers, esc, clean, freqInfo, freqTable, histogram, fiveNum, quartile, boxPlot, pictograph, pieChart, barChart, seqPlot, funcPlot };
})(window);
