/* ==========================================================
   tools.js — เครื่องมือช่วยคิด 4 อย่าง (เลือกด้วย <body data-tool="...">)
   graph = เครื่องสร้างกราฟ · calc = เครื่องคำนวณสถิติ (แสดงวิธีทำ)
   grouped = ตารางแจกแจงความถี่ · outlier = ตัวเลื่อนค่าผิดปกติ
   ใช้ Stats (stats.js) และ Charts (charts.js)
   ========================================================== */
(function () {
  'use strict';
  const S = window.Stats, C = window.Charts, esc = C.esc, fmt = S.fmt;
  const $ = (id) => document.getElementById(id);
  const tool = document.body.dataset.tool;

  const SAMPLE = {
    graph: '12, 15, 15, 18, 20, 21, 21, 21, 24, 25, 27, 30, 30, 33, 38, 45',
    calc: '2, 4, 4, 4, 5, 5, 7, 9',
    pm: '22, 25, 27, 30, 31, 33, 35, 36, 38, 40',
    cmpA: '70, 72, 73, 74, 75, 75, 76, 77, 78, 80',
    cmpB: '55, 60, 68, 74, 75, 75, 80, 82, 85, 96'
  };

  /* ---------- ตัวช่วย ---------- */
  function read(id, minN) {
    const v = C.parseNumbers($(id).value);
    if (!v || !v.length) return { err: 'กรอกข้อมูลเป็นตัวเลข คั่นด้วยเว้นวรรคหรือจุลภาค เช่น 12, 15, 18' };
    if (v.length < (minN || 1)) return { err: 'ต้องมีข้อมูลอย่างน้อย ' + minN + ' ค่า' };
    if (v.length > 300) return { err: 'ใส่ข้อมูลได้ไม่เกิน 300 ค่า' };
    return { data: v };
  }
  const fig = (html, cap) => '<figure class="chart-fig go">' + html + (cap ? '<figcaption>' + esc(cap) + '</figcaption>' : '') + '</figure>';
  const decimals = (d) => d.some((v) => !Number.isInteger(v));
  const tile = (k, v, id) => '<div class="stat-tile"' + (id ? ' data-k="' + id + '"' : '') + '><small>' + k + '</small><b>' + v + '</b></div>';
  function math(el) { if (window.DS) window.DS.renderMath(el); }
  function csvDownload(name, rows) {
    const blob = new Blob(['\ufeff' + rows.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  // รับข้อมูลจากหน้าอื่นผ่าน #d=1,2,3&u=หน่วย (เช่น จากหน้า "ข้อมูลของห้องเรา")
  function fromHash() {
    const m = /[#&]d=([^&]*)/.exec(location.hash), u = /[#&]u=([^&]*)/.exec(location.hash);
    if (!m) return null;
    const d = decodeURIComponent(m[1]);
    return C.parseNumbers(d) ? { d, u: u ? decodeURIComponent(u[1]) : '' } : null;
  }
  function ready(fn) { if (window.renderMathInElement || document.readyState === 'complete') fn(); else window.addEventListener('load', fn); }

  /* ======================= 1) เครื่องสร้างกราฟ ======================= */
  function initGraph() {
    let type = 'dot';
    const out = $('out'), err = $('err');
    const setType = (t) => {
      type = t;
      document.querySelectorAll('[data-type]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.type === t)));
      $('hist-opts').hidden = !(t === 'hist' || t === 'cum');
      $('b-opts').hidden = !(t === 'box' || t === 'stem');
      draw();
    };
    function draw() {
      err.textContent = '';
      const a = read('data-a', 2);
      if (a.err) { err.textContent = a.err; out.innerHTML = ''; return; }
      const A = a.data, dec = decimals(A);
      let B = null;
      if ((type === 'box' || type === 'stem') && $('data-b').value.trim()) {
        const b = read('data-b', 2);
        if (b.err) { err.textContent = 'ชุด B: ' + b.err; return; }
        B = b.data;
      }
      const unit = $('unit').value.trim();
      const la = $('lab-a').value.trim() || 'ชุด A', lb = $('lab-b').value.trim() || 'ชุด B';
      const d = S.describe(A);
      let html = '';
      if (type === 'dot') {
        const step = dec ? 0.1 : 1;
        if ((d.max - d.min) / step > 80) { err.textContent = 'ข้อมูลกว้างเกินไปสำหรับแผนภาพจุด (พิสัยมากกว่า 80 หน่วย) ลองใช้ฮิสโทแกรมแทน'; out.innerHTML = ''; return; }
        html = fig(C.dotPlot(A, { step, unit }), 'แผนภาพจุดของข้อมูล ' + A.length + ' ค่า');
      } else if (type === 'stem') {
        const lu = dec ? 0.1 : 1;
        const rows = C.stemRows(A.concat(B || []), lu).length;
        if (rows > 40) { err.textContent = 'ข้อมูลกว้างเกินไปสำหรับแผนภาพต้น-ใบ (เกิน 40 ต้น) ลองใช้ฮิสโทแกรมแทน'; out.innerHTML = ''; return; }
        html = fig(C.stemLeaf(A, B ? { leafUnit: lu, unit, data2: B, labels: [la, lb] } : { leafUnit: lu, unit }));
      } else if (type === 'box') {
        const ser = [{ label: B ? la : '', data: A }]; if (B) ser.push({ label: lb, data: B });
        html = fig(C.boxPlot(ser, { unit, values: true }), 'จุดสีแดง/วงกลม = ค่าผิดปกติ (เกินรั้ว 1.5×IQR)');
      } else {
        const w = Number($('width').value), s0 = Number($('start').value);
        if (!(w > 0) || !isFinite(s0)) { err.textContent = 'กรอกค่าเริ่มต้นและความกว้างชั้นให้ถูกต้อง (ความกว้างต้องมากกว่า 0)'; out.innerHTML = ''; return; }
        if (s0 > d.min) { err.textContent = 'ค่าเริ่มต้นต้องไม่มากกว่าค่าต่ำสุด (' + d.min + ')'; out.innerHTML = ''; return; }
        const bd = S.binData(A, s0, w);
        if (bd.classes.length > 25) { err.textContent = 'ได้ ' + bd.classes.length + ' ชั้น มากเกินไป ลองเพิ่มความกว้างชั้น'; out.innerHTML = ''; return; }
        const tbl = { half: bd.half, classes: bd.classes };
        html = fig(C.histogram(tbl, { cum: type === 'cum', unit: unit || undefined }), (type === 'cum' ? 'ฮิสโทแกรมความถี่สะสม' : 'ฮิสโทแกรม') + ' ' + bd.classes.length + ' ชั้น') +
          '<div class="no-print">' + C.freqTable(tbl, ['limit', 'boundary', 'f', 'cum', 'rel']) + '</div>';
      }
      html += '<div class="result-grid">' + tile('จำนวนข้อมูล', d.n) + tile('ต่ำสุด – สูงสุด', fmt(d.min) + ' – ' + fmt(d.max)) + tile('ค่าเฉลี่ย', fmt(d.mean, 2)) + tile('มัธยฐาน', fmt(d.median)) + '</div>';
      out.innerHTML = html;
    }
    document.querySelectorAll('[data-type]').forEach((b) => b.addEventListener('click', () => setType(b.dataset.type)));
    ['data-a', 'data-b', 'unit', 'lab-a', 'lab-b', 'start', 'width'].forEach((id) => $(id).addEventListener('input', draw));
    $('sample').addEventListener('click', () => { $('data-a').value = SAMPLE.graph; autoBins(); draw(); });
    $('print').addEventListener('click', () => window.print());
    function autoBins() {
      const v = C.parseNumbers($('data-a').value);
      if (!v || v.length < 2) return;
      const mn = Math.min.apply(null, v), mx = Math.max.apply(null, v), dec = v.some((x) => !Number.isInteger(x));
      const w = dec ? Math.max(0.5, Math.ceil((mx - mn) / 5 * 10) / 10) : Math.max(1, Math.ceil((mx - mn + 1) / 5));
      $('start').value = dec ? Math.floor(mn * 10) / 10 : Math.floor(mn); $('width').value = w;
    }
    $('data-a').addEventListener('change', autoBins);
    const h = fromHash();
    $('data-a').value = h ? h.d : SAMPLE.graph; if (h && h.u) $('unit').value = h.u; autoBins(); setType(h && C.parseNumbers(h.d).length > 40 ? 'hist' : 'dot');
  }

  /* ======================= 2) เครื่องคำนวณสถิติ ======================= */
  /* สีของตัวเลขในสูตร = สีของช่องข้อมูล/กล่องผลลัพธ์ที่ไฮไลต์ (ชี้ที่ขั้นตอนเพื่อดู) */
  const HCOL = { L: '#3b82f6', F: '#f59e0b', N: '#ec4899', S: '#ef4444', M: '#14b8a6', I: '#a855f7' };
  const tcx = (k, t) => '\\textcolor{' + HCOL[k] + '}{' + t + '}';
  const hcx = (k, t) => '<span class="hlt" style="--c:' + HCOL[k] + '">' + t + '</span>';

  /** ขั้นตอนหาควอร์ไทล์ → { html, hl } (hl = ช่องข้อมูลที่ใช้: ตำแหน่งต่ำกว่า = ฟ้า, สูงกว่า = ส้ม) */
  function qSteps(s, r) {
    const n = s.length, pos = r * (n + 1) / 4, name = 'Q_' + r, qn = 'Q' + (r === 1 ? '₁' : '₃');
    let t = '<b>' + name.replace('_', '') + '</b> อยู่ตำแหน่งที่ ' + '$\\dfrac{' + r + '(' + tcx('N', n) + '+1)}{4} = ' + fmt(pos, 4) + '$';
    const i = Math.floor(pos), hl = [['tile', 'n', 'N', 'n']];
    if (pos <= 1) return { html: t + ' → ค่าน้อยสุด = ' + hcx('L', fmt(s[0])), hl: hl.concat([[0, 'v', 'L', qn]]) };
    if (pos >= n) return { html: t + ' → ค่ามากสุด = ' + hcx('L', fmt(s[n - 1])), hl: hl.concat([[n - 1, 'v', 'L', qn]]) };
    if (Number.isInteger(pos)) return { html: t + ' → ' + hcx('L', fmt(s[i - 1])), hl: hl.concat([[i - 1, 'v', 'L', qn]]) };
    return {
      html: t + '<span class="eq">อยู่ระหว่างตำแหน่ง ' + i + ' (' + hcx('L', fmt(s[i - 1])) + ') กับ ' + (i + 1) + ' (' + hcx('F', fmt(s[i])) + ') → ' +
        hcx('L', fmt(s[i - 1])) + ' + ' + hcx('N', fmt(pos - i, 4)) + '(' + hcx('F', fmt(s[i])) + ' − ' + hcx('L', fmt(s[i - 1])) + ') = <b>' + fmt(S.quartile(s, r)) + '</b></span>',
      hl: hl.concat([[i - 1, 'v', 'L', 'ตำแหน่ง ' + i], [i, 'v', 'F', 'ตำแหน่ง ' + (i + 1)]])
    };
  }
  /* ---------- โหมดลองเอง: ให้พิมพ์คำตอบของแต่ละขั้นเอง แล้วตรวจ ---------- */
  const numIn = (t) => { const x = String(t).replace(/[๐-๙]/g, (c) => '๐๑๒๓๔๕๖๗๘๙'.indexOf(c)).replace(/[\u2212\u2013]/g, '-').replace(/[,\s%]/g, ''); return x === '' ? NaN : Number(x); };
  function stepLi(x, i) {
    if (!x.ans || !($('try') && $('try').checked)) return '<li tabindex="0" data-step="' + i + '">' + x.html + '</li>';
    const mt = /^<b>(.*?)<\/b>/.exec(x.html), title = mt ? mt[1] : 'ขั้นตอน', rest = mt ? x.html.slice(mt[0].length) : x.html;
    return '<li tabindex="0" data-step="' + i + '" class="try-li"><b>' + title + '</b><div class="try-row">' +
      x.ans.map((a, k) => '<label>' + esc(a[0]) + ' = <input type="text" inputmode="decimal" autocomplete="off" data-k="' + k + '" aria-label="' + esc(a[0]) + '"></label>').join('') +
      '<button type="button" class="btn btn-primary btn-sm" data-try="chk">ตรวจ</button><button type="button" class="btn btn-ghost btn-sm" data-try="show">ดูวิธีทำ</button></div>' +
      '<div class="try-fb" role="status"></div><div class="try-sol" hidden>' + rest + '</div></li>';
  }
  function wireTry(steps, out) {
    const lis = Array.from(out.querySelectorAll('.try-li')), st = lis.map(() => 'open');   // open | ok | shown
    const score = () => {
      const ok = st.filter((x) => x === 'ok').length, left = st.filter((x) => x === 'open').length;
      $('try-score').textContent = 'ถูก ' + ok + ' / ' + lis.length + ' ข้อ';
      if (!left) {
        $('tryres').hidden = false;
        if (ok === lis.length && !out.dataset.cele) { out.dataset.cele = '1'; if (window.DS) window.DS.confetti($('try-score')); }
      }
    };
    lis.forEach((li, n) => {
      const i = Number(li.dataset.step), ans = steps[i].ans, fb = li.querySelector('.try-fb'), sol = li.querySelector('.try-sol');
      const show = () => { sol.hidden = false; };
      li.querySelector('[data-try="show"]').addEventListener('click', () => { show(); if (st[n] === 'open') st[n] = 'shown'; score(); });
      const check = () => {
        const res = ans.map((a, k) => { const v = numIn(li.querySelector('input[data-k="' + k + '"]').value); return isNaN(v) ? null : Math.abs(v - a[1]) <= 0.0051 + Math.abs(a[1]) * 1e-6; });
        if (res.some((r) => r === null)) { fb.className = 'try-fb no'; fb.textContent = 'พิมพ์คำตอบเป็นตัวเลขให้ครบทุกช่องก่อนนะ'; return; }
        const bad = ans.filter((a, k) => !res[k]).map((a) => a[0]);
        li.querySelectorAll('input').forEach((inp, k) => inp.classList.toggle('bad', !res[k]));
        if (!bad.length) { fb.className = 'try-fb ok'; fb.textContent = '🎉 ถูกต้อง! (ตอบทศนิยมถึง 2 ตำแหน่งก็ถือว่าถูก)'; show(); if (st[n] === 'open') st[n] = 'ok'; }
        else { fb.className = 'try-fb no'; fb.textContent = '🤔 ยังไม่ใช่: ' + bad.join(', ') + ' · ลองชี้ที่ข้อนี้ดูว่าใช้ข้อมูลตัวไหน หรือกด "ดูวิธีทำ"'; }
        score();
      };
      li.querySelector('[data-try="chk"]').addEventListener('click', check);
      li.querySelectorAll('input').forEach((inp) => inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); check(); } }));
    });
    score();
  }
  function initCalc() {
    const out = $('out'), err = $('err');
    function run() {
      err.textContent = '';
      const r = read('data-a', 2);
      if (r.err) { err.textContent = r.err; out.innerHTML = ''; return; }
      const d = S.describe(r.data), s = d.sorted, n = d.n, m = d.mean;
      const tryMode = !!($('try') && $('try').checked);
      const steps = [], step = (html, hl, ans) => steps.push({ html, hl: hl || [], ans });
      const idxOf = (pred) => s.map((v, k) => pred(v) ? k : -1).filter((k) => k >= 0);
      step('<b>เรียงข้อมูลจากน้อยไปมาก</b><span class="eq">' + s.map(fmt).join(', ') + ' &nbsp;(n = ' + n + ')</span>', [['*', 'v', 'S', ''], ['tile', 'n', 'N', 'n']]);
      step('<b>ค่าเฉลี่ย</b><span class="eq">$\\bar{x}=\\dfrac{' + tcx('S', '\\sum x') + '}{' + tcx('N', 'n') + '}=\\dfrac{' + tcx('S', fmt(d.sum)) + '}{' + tcx('N', n) + '}=' + fmt(m) + '$</span>', [['*', 'v', 'S', ''], ['tile', 'sum', 'S', 'Σx'], ['tile', 'n', 'N', 'n']], [['x̄', m]]);
      if (n % 2) step('<b>มัธยฐาน</b> อยู่ตำแหน่งที่ $\\dfrac{' + tcx('N', 'n') + '+1}{2}=' + (n + 1) / 2 + '$ → <b>' + hcx('M', fmt(d.median)) + '</b>', [[(n - 1) / 2, 'v', 'M', 'ตำแหน่ง ' + (n + 1) / 2], ['tile', 'n', 'N', 'n']], [['มัธยฐาน', d.median]]);
      else step('<b>มัธยฐาน</b> n เป็นจำนวนคู่ ใช้ค่าตำแหน่งที่ ' + n / 2 + ' และ ' + (n / 2 + 1) + '<span class="eq">(' + hcx('M', fmt(s[n / 2 - 1])) + ' + ' + hcx('M', fmt(s[n / 2])) + ') ÷ 2 = <b>' + fmt(d.median) + '</b></span>', [[n / 2 - 1, 'v', 'M', 'ตำแหน่ง ' + n / 2], [n / 2, 'v', 'M', 'ตำแหน่ง ' + (n / 2 + 1)]], [['มัธยฐาน', d.median]]);
      step('<b>ฐานนิยม</b> ' + (d.modes.length ? 'ค่าที่ซ้ำมากสุด (' + d.modeCount + ' ครั้ง) คือ <b>' + d.modes.map(fmt).join(', ') + '</b>' : 'ไม่มีค่าใดซ้ำ จึง<b>ไม่มีฐานนิยม</b>'),
        idxOf((v) => d.modes.indexOf(v) >= 0).map((k) => [k, 'v', 'L', 'ฐานนิยม']), d.modes.length === 1 ? [['ฐานนิยม', d.modes[0]]] : null);
      step('<b>พิสัย</b><span class="eq">สูงสุด − ต่ำสุด = ' + hcx('F', fmt(d.max)) + ' − ' + hcx('L', fmt(d.min)) + ' = ' + fmt(d.range) + '</span>', [[0, 'v', 'L', 'ต่ำสุด'], [n - 1, 'v', 'F', 'สูงสุด']], [['พิสัย', d.range]]);
      const q1 = qSteps(s, 1), q3 = qSteps(s, 3);
      step(q1.html, q1.hl, [['Q₁', d.q1]]); step(q3.html, q3.hl, [['Q₃', d.q3]]);
      step('<b>พิสัยระหว่างควอร์ไทล์</b><span class="eq">IQR = Q₃ − Q₁ = ' + hcx('F', fmt(d.q3)) + ' − ' + hcx('L', fmt(d.q1)) + ' = ' + fmt(d.iqr) + '</span>', [['tile', 'q3', 'F', 'Q₃'], ['tile', 'q1', 'L', 'Q₁']], [['IQR', d.iqr]]);
      step('<b>รั้วตรวจค่าผิดปกติ</b><span class="eq">' + hcx('L', 'Q₁') + ' − 1.5·' + hcx('I', 'IQR') + ' = ' + fmt(d.fenceLo) + ' &nbsp; ; &nbsp; ' + hcx('F', 'Q₃') + ' + 1.5·' + hcx('I', 'IQR') + ' = ' + fmt(d.fenceHi) + '</span>' +
        (d.outliers.length ? 'ค่าผิดปกติ: <b>' + hcx('S', d.outliers.map(fmt).join(', ')) + '</b>' : 'ไม่มีค่าผิดปกติ'),
        [['tile', 'q1', 'L', 'Q₁'], ['tile', 'q3', 'F', 'Q₃'], ['tile', 'iqr', 'I', 'IQR']].concat(idxOf((v) => v < d.fenceLo || v > d.fenceHi).map((k) => [k, 'v', 'S', 'ผิดปกติ'])), [['รั้วล่าง', d.fenceLo], ['รั้วบน', d.fenceHi], ['จำนวนค่าผิดปกติ', d.outliers.length]]);
      const dev = n <= 15 ? '<span class="eq">' + s.map((v) => '(' + fmt(v) + '−' + fmt(m, 2) + ')²').join(' + ') + '</span>' : '';
      step('<b>ผลรวมกำลังสองของส่วนเบี่ยงเบน</b>' + dev + '<span class="eq">$\\sum (x-\\bar{x})^2 = ' + fmt(d.ss) + '$</span>', [['*', 'v', 'S', ''], ['tile', 'mean', 'M', 'x̄']], [['Σ(x−x̄)²', d.ss]]);
      step('<b>ความแปรปรวน / ส่วนเบี่ยงเบนมาตรฐาน (ข้อมูลทั้งหมด = ประชากร)</b><span class="eq">$\\sigma^2=\\dfrac{\\sum(x-\\mu)^2}{' + tcx('N', 'N') + '}=\\dfrac{' + fmt(d.ss) + '}{' + tcx('N', n) + '}=' + fmt(d.varP) + '$ &nbsp; → $\\sigma=' + fmt(d.sdP) + '$</span>', [['*', 'v', 'S', ''], ['tile', 'n', 'N', 'N'], ['tile', 'mean', 'M', 'μ']], [['σ²', d.varP], ['σ', d.sdP]]);
      step('<b>กรณีเป็นตัวอย่าง (หารด้วย n − 1)</b><span class="eq">$s^2=\\dfrac{\\sum(x-\\bar{x})^2}{' + tcx('N', 'n-1') + '}=\\dfrac{' + fmt(d.ss) + '}{' + tcx('N', n - 1) + '}=' + fmt(d.varS) + '$ &nbsp; → $s=' + fmt(d.sdS) + '$</span>', [['*', 'v', 'S', ''], ['tile', 'n', 'N', 'n'], ['tile', 'mean', 'M', 'x̄']], [['s²', d.varS], ['s', d.sdS]]);
      step('<b>สัมประสิทธิ์การแปรผัน</b><span class="eq">$C.V.=\\dfrac{' + tcx('S', '\\sigma') + '}{' + tcx('M', '\\mu') + '}\\times100=\\dfrac{' + tcx('S', fmt(d.sdP)) + '}{' + tcx('M', fmt(m)) + '}\\times100=' + fmt(d.cvP, 2) + '\\%$</span>', [['tile', 'sd', 'S', 'σ'], ['tile', 'mean', 'M', 'μ']], [['C.V. (%)', d.cvP]]);
      const gridH = '<div class="result-grid">' + tile('จำนวน (n)', n, 'n') + tile('ผลรวม', fmt(d.sum), 'sum') + tile('ค่าเฉลี่ย', fmt(m), 'mean') + tile('มัธยฐาน', fmt(d.median)) + tile('ฐานนิยม', d.modes.length ? d.modes.map(fmt).join(', ') : 'ไม่มี') +
        tile('พิสัย', fmt(d.range)) + tile('Q₁', fmt(d.q1), 'q1') + tile('Q₃', fmt(d.q3), 'q3') + tile('IQR', fmt(d.iqr), 'iqr') + tile('σ (ประชากร)', fmt(d.sdP), 'sd') + tile('s (ตัวอย่าง)', fmt(d.sdS)) + tile('C.V.', fmt(d.cvP, 2) + '%') + '</div>', stripH = '<h3>ข้อมูลที่เรียงแล้ว <small class="muted">(เลขเล็ก = ตำแหน่ง)</small></h3><div class="hl-strip" role="list">' + s.map((v, k) => '<span class="dcell" role="listitem" data-r="' + k + '" data-c="v"><sup>' + (k + 1) + '</sup>' + fmt(v) + '</span>').join('') + '</div>', figH = fig(C.boxPlot([{ label: '', data: s }], { values: true }));
      const tryNote = '<div class="try-note no-print"><b>🧪 โหมดลองเอง:</b> คำนวณแต่ละข้อเอง พิมพ์ผลแล้วกด "ตรวจ" · ชี้ที่ข้อเพื่อดูว่าต้องใช้ข้อมูลตัวไหน · ติดขัดกด "ดูวิธีทำ" <span id="try-score" class="score-pill"></span></div>';
      out.innerHTML = (tryMode ? tryNote + stripH + '<div id="tryres" hidden>' + gridH + figH + '</div>' : gridH + stripH + figH) +
        '<h3>วิธีทำทีละขั้น</h3><p class="hint hl-hint">👆 ชี้ (หรือแตะ) ที่ขั้นตอน เพื่อดูว่าตัวเลขในสูตรมาจากข้อมูลตัวไหนหรือกล่องไหน · <b>สีของตัวเลขในสูตรตรงกับสีที่ไฮไลต์</b></p><ol class="step-list hl-steps">' + steps.map(stepLi).join('') + '</ol>';
      if (tryMode) wireTry(steps, out);
      math(out);
      wireSteps(steps, HCOL);
    }
    $('data-a').addEventListener('input', run);
    if ($('try')) $('try').addEventListener('change', run);
    $('sample').addEventListener('click', () => { $('data-a').value = SAMPLE.calc; run(); });
    $('print').addEventListener('click', () => window.print());
    const h = fromHash();
    $('data-a').value = h ? h.d : SAMPLE.calc; ready(run);
  }

  /* ไฮไลต์ช่องในตารางตามขั้นตอนที่ชี้ / โฟกัส / แตะ (steps[i].hl = [[แถว|'tot'|'*'|'tile', คอลัมน์, สี, ป้ายกำกับ], …])
     ถ้าตารางอยู่นอกจอ (เช่นบนมือถือ) จะแสดงสำเนาตารางลอยไว้ด้านบนให้เห็นช่องที่ไฮไลต์ */
  function wireSteps(steps, COL) {
    const out = $('out'), table = out.querySelector('table.data-table, .hl-strip'), lis = Array.from(out.querySelectorAll('.hl-steps li'));
    let pinned = -1, float = null;
    document.querySelectorAll('.hl-float').forEach((e) => e.remove());                   // ตารางถูกสร้างใหม่ (ผู้ใช้แก้ข้อมูล) → ล้างสำเนาลอยเดิม
    const clear = (root) => root.querySelectorAll('.hl-cell').forEach((e) => { e.classList.remove('hl-cell', 'hl-soft'); e.removeAttribute('data-tag'); e.style.removeProperty('--c'); e.style.removeProperty('--c2'); });
    function mark(root, tbl, i) {
      steps[i].hl.forEach(([r, c, k, tag]) => {
        let els;
        if (r === 'tile') els = root.querySelectorAll('.stat-tile[data-k="' + c + '"]');
        else if (r === '*') els = tbl.querySelectorAll('[data-r][data-c="' + c + '"]:not([data-r="tot"])');
        else els = tbl.querySelectorAll('[data-r="' + r + '"][data-c="' + c + '"]');
        els.forEach((e) => {
          if (r === '*') { e.classList.add('hl-cell', 'hl-soft'); e.style.setProperty('--c', COL[k]); return; }
          if (e.classList.contains('hl-cell') && !e.classList.contains('hl-soft')) {        // ช่องเดียวกันถูกใช้สองบทบาท (เช่น L และ I) → เส้นประสีที่สอง
            e.style.setProperty('--c2', COL[k]); e.setAttribute('data-tag', (e.getAttribute('data-tag') || '') + ' ' + tag); return;
          }
          e.classList.remove('hl-soft'); e.classList.add('hl-cell'); e.style.setProperty('--c', COL[k]); if (tag) e.setAttribute('data-tag', tag);
        });
      });
    }
    function paint(i) {
      clear(out); if (float) { float.remove(); float = null; }
      if (i < 0 || !table) return;
      mark(out, table, i);
      const rc = table.getBoundingClientRect();
      if (rc.bottom < 90 || rc.top > innerHeight - 90) {                       // ตารางไม่อยู่ในจอ → แสดงสำเนาลอย
        float = document.createElement('div'); float.className = 'hl-float no-print'; float.setAttribute('aria-hidden', 'true');
        const copy = table.cloneNode(true); clear(copy); float.appendChild(copy); document.body.appendChild(float);
        mark(float, copy, i);
      }
    }
    lis.forEach((li, i) => {
      li.addEventListener('mouseenter', () => paint(i)); li.addEventListener('focus', () => paint(i));
      li.addEventListener('mouseleave', () => paint(pinned)); li.addEventListener('blur', () => paint(pinned));
      li.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('input,button')) return; pinned = pinned === i ? -1 : i; lis.forEach((x, n) => x.classList.toggle('pinned', n === pinned)); paint(pinned); });
      li.addEventListener('keydown', (e) => { if (e.target === li && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); li.click(); } });
    });
  }

  /* ======================= 3) ตารางแจกแจงความถี่ ======================= */
  function initGrouped() {
    const body = $('cls-body'), out = $('out'), err = $('err');
    function addRow(lo, hi, f) {
      const tr = document.createElement('tr');
      tr.innerHTML = '<td><input type="number" step="any" aria-label="ขีดจำกัดล่าง" value="' + (lo == null ? '' : lo) + '"></td>' +
        '<td><input type="number" step="any" aria-label="ขีดจำกัดบน" value="' + (hi == null ? '' : hi) + '"></td>' +
        '<td><input type="number" min="0" step="1" aria-label="ความถี่" value="' + (f == null ? '' : f) + '"></td>' +
        '<td><button type="button" class="icon-sm" aria-label="ลบแถวนี้">✕</button></td>';
      tr.querySelector('button').addEventListener('click', () => { tr.remove(); run(); });
      tr.addEventListener('input', run);
      body.appendChild(tr);
    }
    function fillRows(classes) { body.innerHTML = ''; classes.forEach((c) => addRow(c[0], c[1], c[2])); }
    function run() {
      err.textContent = '';
      const classes = [];
      for (const tr of body.rows) {
        const v = Array.from(tr.querySelectorAll('input')).map((i) => i.value);
        if (v.every((x) => x === '')) continue;
        const lo = Number(v[0]), hi = Number(v[1]), f = Number(v[2]);
        if (v.some((x) => x === '') || !isFinite(lo) || !isFinite(hi) || !(f >= 0) || !Number.isInteger(f)) { out.innerHTML = ''; err.textContent = 'กรอกให้ครบทุกช่อง (ความถี่ต้องเป็นจำนวนเต็มไม่ติดลบ)'; return; }
        if (hi < lo) { out.innerHTML = ''; err.textContent = 'ขีดจำกัดบนต้องไม่น้อยกว่าขีดจำกัดล่าง'; return; }
        classes.push([lo, hi, f]);
      }
      if (classes.length < 2) { out.innerHTML = ''; err.textContent = 'ต้องมีอย่างน้อย 2 ชั้น'; return; }
      if (classes.some((c, i) => i && c[0] <= classes[i - 1][1])) { out.innerHTML = ''; err.textContent = 'ชั้นต้องเรียงจากน้อยไปมากและไม่ซ้อนทับกัน'; return; }
      const half = Number($('half').value);
      const g = S.grouped(classes, half);
      if (!g.N) { out.innerHTML = ''; err.textContent = 'ความถี่รวมต้องมากกว่า 0'; return; }
      const tbl = { half, classes };
      const w = g.rows[0].bu - g.rows[0].bl, N = g.N;
      /* สีของตัวเลขในสูตร = สีของช่องในตาราง (ชี้ที่ขั้นตอนเพื่อดูว่าตัวเลขมาจากช่องไหน) */
      const COL = { L: '#3b82f6', F: '#f59e0b', f: '#22c55e', I: '#a855f7', N: '#ec4899', S: '#ef4444', M: '#14b8a6', D1: '#f59e0b', D2: '#a855f7' };
      const tc = (k, t) => '\\textcolor{' + COL[k] + '}{' + t + '}';                       // สีในสูตร TeX
      const hc = (k, t) => '<span class="hlt" style="--c:' + COL[k] + '">' + t + '</span>';  // สีในข้อความธรรมดา
      const R = (p) => p.row, last = g.rows.length - 1;
      const hlRow = (p) => { const i = g.rows.indexOf(p.row), h = [[i, 'boundary', 'L', 'L'], [i, 'boundary', 'I', 'I'], [i, 'f', 'f', 'f'], ['tot', 'f', 'N', 'N']]; if (i > 0) h.push([i - 1, 'cum', 'F', 'F']); return h; };
      const steps = [];
      const step = (html, hl) => steps.push({ html, hl });
      step('<b>ค่าเฉลี่ย</b><span class="eq">$\\mu=\\dfrac{' + tc('S', '\\sum fx') + '}{' + tc('N', 'N') + '}=\\dfrac{' + tc('S', fmt(g.sfx)) + '}{' + tc('N', N) + '}=' + fmt(g.mean) + '$</span>',
        [['*', 'fx', 'S', ''], ['tot', 'fx', 'S', 'Σfx'], ['tot', 'f', 'N', 'N']]);
      step('<b>ความแปรปรวน</b><span class="eq">$\\sigma^2=\\dfrac{' + tc('S', '\\sum fx^2') + '}{' + tc('N', 'N') + '}-' + tc('M', '\\mu^2') + '=\\dfrac{' + tc('S', fmt(g.sfx2)) + '}{' + tc('N', N) + '}-(' + tc('M', fmt(g.mean)) + ')^2=' + fmt(g.varP) + '$ &nbsp; → $\\sigma=' + fmt(g.sdP) + '$</span>',
        [['*', 'fx2', 'S', ''], ['tot', 'fx2', 'S', 'Σfx²'], ['tot', 'f', 'N', 'N'], ['tile', 'mean', 'M', 'μ']]);
      step('<b>C.V.</b><span class="eq">$\\dfrac{' + tc('S', '\\sigma') + '}{' + tc('M', '\\mu') + '}\\times100=' + fmt(g.cvP, 2) + '\\%$</span>', [['tile', 'sd', 'S', 'σ'], ['tile', 'mean', 'M', 'μ']]);
      const pq = (name, p, k) => '<b>' + name + '</b> ตำแหน่ง $\\dfrac{' + k + tc('N', 'N') + '}{4}=' + fmt(N * k / 4, 4) + '$ อยู่ในชั้น ' + R(p).lo + '–' + R(p).hi + ' (' + hc('L', 'L = ' + R(p).bl) + ', ' + hc('F', 'F = ' + p.F) + ', ' + hc('f', 'f = ' + R(p).f) + ', ' + hc('I', 'I = ' + fmt(w)) + ')' +
        '<span class="eq">$' + name.replace('Q', 'Q_') + '=' + tc('L', 'L') + '+' + tc('I', 'I') + '\\left(\\dfrac{' + fmt(N * k / 4, 4) + '-' + tc('F', 'F') + '}{' + tc('f', 'f') + '}\\right)=' + tc('L', R(p).bl) + '+' + tc('I', fmt(w)) + '\\left(\\dfrac{' + fmt(N * k / 4, 4) + '-' + tc('F', p.F) + '}{' + tc('f', R(p).f) + '}\\right)=' + fmt(p.val) + '$</span>';
      step(pq('Q1', g.q1, 1), hlRow(g.q1));
      step('<b>มัธยฐาน</b> ตำแหน่ง $\\dfrac{' + tc('N', 'N') + '}{2}=' + fmt(N / 2, 4) + '$ อยู่ในชั้น ' + R(g.med).lo + '–' + R(g.med).hi + ' (' + hc('L', 'L = ' + R(g.med).bl) + ', ' + hc('F', 'F = ' + g.med.F) + ', ' + hc('f', 'f = ' + R(g.med).f) + ', ' + hc('I', 'I = ' + fmt(w)) + ')<span class="eq">$Med=' + tc('L', R(g.med).bl) + '+' + tc('I', fmt(w)) + '\\left(\\dfrac{' + fmt(N / 2, 4) + '-' + tc('F', g.med.F) + '}{' + tc('f', R(g.med).f) + '}\\right)=' + fmt(g.med.val) + '$</span>', hlRow(g.med));
      step(pq('Q3', g.q3, 3), hlRow(g.q3));
      if (g.mode == null) step('<b>ฐานนิยม</b> คำนวณไม่ได้ (d₁ + d₂ = 0)', []);
      else {
        const mi = g.rows.indexOf(g.modeRow), h = [[mi, 'boundary', 'L', 'L'], [mi, 'boundary', 'I', 'I'], [mi, 'f', 'f', 'f']];
        if (mi > 0) h.push([mi - 1, 'f', 'D1', 'f ก่อนหน้า']);
        if (mi < last) h.push([mi + 1, 'f', 'D2', 'f ถัดไป']);
        step('<b>ฐานนิยม</b> ชั้นที่ความถี่สูงสุดคือ ' + g.modeRow.lo + '–' + g.modeRow.hi + ' (' + hc('D1', 'd₁ = ' + g.d1) + ' = ความถี่ชั้นนี้ − ชั้นก่อนหน้า, ' + hc('D2', 'd₂ = ' + g.d2) + ' = ความถี่ชั้นนี้ − ชั้นถัดไป)<span class="eq">$Mode=' + tc('L', 'L') + '+' + tc('I', 'I') + '\\left(\\dfrac{' + tc('D1', 'd_1') + '}{' + tc('D1', 'd_1') + '+' + tc('D2', 'd_2') + '}\\right)=' + tc('L', g.modeRow.bl) + '+' + tc('I', fmt(w)) + '\\left(\\dfrac{' + tc('D1', g.d1) + '}{' + tc('D1', g.d1 + g.d2) + '}\\right)=' + fmt(g.mode) + '$</span>', h);
      }
      out.innerHTML = '<div class="result-grid">' + tile('N', N) + tile('ค่าเฉลี่ย', fmt(g.mean), 'mean') + tile('มัธยฐาน', fmt(g.med.val)) + tile('ฐานนิยม', fmt(g.mode)) + tile('σ', fmt(g.sdP), 'sd') + tile('Q₁', fmt(g.q1.val)) + tile('Q₃', fmt(g.q3.val)) + tile('C.V.', fmt(g.cvP, 2) + '%') + '</div>' +
        C.freqTable(tbl, ['limit', 'boundary', 'mid', 'f', 'cum', 'rel', 'fx', 'fx2']) +
        fig(C.histogram(tbl, {})) + fig(C.histogram(tbl, { cum: true })) +
        '<h3>วิธีทำทีละขั้น</h3><p class="hint hl-hint">👆 ชี้ (หรือแตะ) ที่ขั้นตอน เพื่อดูว่าตัวเลขในสูตรมาจากช่องไหนของตาราง · <b>สีของตัวเลขในสูตรตรงกับสีของช่องในตาราง</b></p><ol class="step-list hl-steps">' + steps.map((x, i) => '<li tabindex="0" data-step="' + i + '">' + x.html + '</li>').join('') + '</ol>';
      wireSteps(steps, COL);
      math(out);
    }
    $('add').addEventListener('click', () => { addRow(); });
    $('print').addEventListener('click', () => window.print());
    $('half').addEventListener('change', run);
    $('csv').addEventListener('click', () => {
      const rows = [['ชั้น', 'ความถี่']]; for (const tr of body.rows) { const v = Array.from(tr.querySelectorAll('input')).map((i) => i.value); if (v[2] !== '') rows.push([v[0] + '-' + v[1], v[2]]); }
      csvDownload('ตารางแจกแจงความถี่.csv', rows);
    });
    $('make').addEventListener('click', () => {
      const r = read('raw', 2); if (r.err) { err.textContent = r.err; return; }
      const mn = Math.min.apply(null, r.data), w = Number($('raw-w').value), s0 = $('raw-s').value === '' ? Math.floor(mn) : Number($('raw-s').value);
      if (!(w > 0) || !isFinite(s0) || s0 > mn) { err.textContent = 'ค่าเริ่มต้นต้องไม่เกินค่าต่ำสุด และความกว้างต้องมากกว่า 0'; return; }
      const bd = S.binData(r.data, s0, w);
      if (bd.classes.length > 25) { err.textContent = 'ได้ ' + bd.classes.length + ' ชั้น มากเกินไป ลองเพิ่มความกว้างชั้น'; return; }
      $('half').value = String(bd.half); fillRows(bd.classes); run();
    });
    fillRows([[1, 5, 3], [6, 10, 7], [11, 15, 12], [16, 20, 6], [21, 25, 2]]);
    ready(run);
  }

  /* ======================= 4) ตัวเลื่อนค่าผิดปกติ ======================= */
  function initOutlier() {
    const out = $('out'), err = $('err'), sl = $('slider');
    function run() {
      err.textContent = '';
      const r = read('data-a', 4);
      if (r.err) { err.textContent = r.err; out.innerHTML = ''; return; }
      const base = r.data, d0 = S.describe(base);
      const lo = Math.floor(d0.min - (d0.max - d0.min)), hi = Math.ceil(d0.max + (d0.max - d0.min) * 4);
      if (sl.dataset.key !== lo + ':' + hi) {                    // ตั้งช่วงตัวเลื่อนใหม่เมื่อข้อมูลฐานเปลี่ยน
        sl.min = lo; sl.max = hi; sl.step = 1; sl.dataset.key = lo + ':' + hi; sl.value = Math.round(d0.max);
      }
      const x = Number(sl.value), all = base.concat([x]), d = S.describe(all);
      $('x-val').textContent = fmt(x);
      const isOut = x < d.fenceLo || x > d.fenceHi;
      const dm = d0.mean, dmed = d0.median;
      const row = (k, a, b) => '<tr><th>' + k + '</th><td>' + fmt(a, 2) + '</td><td class="' + (Math.abs(a - b) < 1e-9 ? 'chg-0' : 'chg-up') + '">' + fmt(b, 2) + '</td></tr>';
      out.innerHTML =
        '<p class="' + (isOut ? 'err' : 'hint') + '" style="' + (isOut ? 'display:block' : '') + '" role="status">' +
          (isOut ? '🚨 ค่า ' + fmt(x) + ' เป็น<b>ค่าผิดปกติ</b> เพราะอยู่นอกรั้ว [' + fmt(d.fenceLo) + ', ' + fmt(d.fenceHi) + ']' : '✅ ค่า ' + fmt(x) + ' ยังอยู่ในรั้ว [' + fmt(d.fenceLo) + ', ' + fmt(d.fenceHi) + '] จึงยังไม่ถือว่าผิดปกติ') + '</p>' +
        '<div class="table-wrap"><table class="kv"><thead><tr><th>ค่าสถิติ</th><th>ก่อนเพิ่ม (n=' + base.length + ')</th><th>หลังเพิ่ม (n=' + all.length + ')</th></tr></thead><tbody>' +
          row('ค่าเฉลี่ย', dm, d.mean) + row('มัธยฐาน', dmed, d.median) + row('Q₁', d0.q1, d.q1) + row('Q₃', d0.q3, d.q3) + row('IQR', d0.iqr, d.iqr) + row('พิสัย', d0.range, d.range) + row('ส่วนเบี่ยงเบนมาตรฐาน (σ)', d0.sdP, d.sdP) +
        '</tbody></table></div>' +
        '<p class="hint">สังเกต: ลากค่าให้ไกลขึ้น <b>ค่าเฉลี่ยและ σ เปลี่ยนมาก</b> แต่ <b>มัธยฐานและ IQR แทบไม่ขยับ</b> — นี่คือเหตุผลที่เราใช้มัธยฐาน/IQR เมื่อมีค่าผิดปกติ</p>' +
        fig(C.dotPlot(all, { step: 1, outliers: isOut ? [x] : [], marks: [{ value: d.mean, label: 'ค่าเฉลี่ย ' + fmt(d.mean, 1), cls: 'mean' }, { value: d.median, label: 'มัธยฐาน ' + fmt(d.median, 1), cls: 'median', anchor: 'end' }] }), 'จุดสีต่างจากจุดอื่น = ค่าผิดปกติ') +
        fig(C.boxPlot([{ label: '', data: all }], { values: true }));
      math(out);
    }
    sl.addEventListener('input', run);
    $('data-a').addEventListener('input', run);
    $('reset').addEventListener('click', () => { $('data-a').value = SAMPLE.pm; sl.dataset.key = ''; run(); });
    $('data-a').value = SAMPLE.pm; run();
  }

  /* ======================= 5) เปรียบเทียบข้อมูลสองชุด ======================= */
  function initCompare() {
    const out = $('out'), err = $('err');
    const CC = { A: '#3b82f6', B: '#f59e0b', Z: '#22c55e', S: '#ef4444' };
    const ROWS = [['จำนวนข้อมูล (n)', 'n', (d) => d.n, 0], ['ค่าเฉลี่ย', 'mean', (d) => d.mean, 2], ['มัธยฐาน', 'median', (d) => d.median, 2], ['พิสัย', 'range', (d) => d.range, 2],
      ['Q₁', 'q1', (d) => d.q1, 2], ['Q₃', 'q3', (d) => d.q3, 2], ['IQR', 'iqr', (d) => d.iqr, 2], ['σ (ประชากร)', 'sd', (d) => d.sdP, 2], ['s (ตัวอย่าง)', 's', (d) => d.sdS, 2],
      ['C.V. (%)', 'cv', (d) => d.cvP, 2], ['ค่าผิดปกติ (ค่า)', 'out', (d) => d.outliers.length, 0]];
    const R = {}; ROWS.forEach((r, i) => { R[r[1]] = i; });
    const nameOf = (k) => (($('name-' + k.toLowerCase()).value || '').trim() || 'ชุด ' + k.toUpperCase()).slice(0, 24);
    function run() {
      err.textContent = '';
      const ra = read('data-a', 2), rb = read('data-b', 2);
      if (ra.err || rb.err) { err.textContent = (ra.err ? 'ชุด A: ' + ra.err : '') + (ra.err && rb.err ? ' · ' : '') + (rb.err ? 'ชุด B: ' + rb.err : ''); out.innerHTML = ''; return; }
      const D = { A: S.describe(ra.data), B: S.describe(rb.data) }, nm = { A: nameOf('A'), B: nameOf('B') };
      const nA = '<span class="hlt" style="--c:' + CC.A + '">' + esc(nm.A) + '</span>', nB = '<span class="hlt" style="--c:' + CC.B + '">' + esc(nm.B) + '</span>';
      const val = (k, key) => ROWS[R[key]][2](D[k]), eq = (a, b) => Math.abs(a - b) < 1e-9;
      const num = (k, key) => '<b style="color:' + CC[k] + '">' + fmt(val(k, key), ROWS[R[key]][3]) + '</b>';
      const hl2 = (keys, tags) => keys.flatMap((key, i) => [[R[key], 'A', 'A', tags[i]], [R[key], 'B', 'B', tags[i]]]);
      const steps = [], step = (html, hl) => steps.push({ html, hl });
      const a = D.A, b = D.B;
      step('<b>1) ระดับของข้อมูล (ค่ากลาง)</b><span class="eq">ค่าเฉลี่ย: ' + nA + ' = ' + num('A', 'mean') + ' · ' + nB + ' = ' + num('B', 'mean') + ' → ' + (eq(a.mean, b.mean) ? 'เท่ากัน' : '<b>' + (a.mean > b.mean ? nA : nB) + '</b> สูงกว่า ' + fmt(Math.abs(a.mean - b.mean), 2)) + '</span>' +
        '<span class="eq">มัธยฐาน: ' + nA + ' = ' + num('A', 'median') + ' · ' + nB + ' = ' + num('B', 'median') + ' → ' + (eq(a.median, b.median) ? 'เท่ากัน' : '<b>' + (a.median > b.median ? nA : nB) + '</b> สูงกว่า ' + fmt(Math.abs(a.median - b.median), 2)) + '</span>', hl2(['mean', 'median'], ['x̄', 'Med']));
      step('<b>2) การกระจาย (ใครกระจายมากกว่า)</b><span class="eq">σ: ' + nA + ' = ' + num('A', 'sd') + ' · ' + nB + ' = ' + num('B', 'sd') + ' → ' + (eq(a.sdP, b.sdP) ? 'เท่ากัน' : '<b>' + (a.sdP > b.sdP ? nA : nB) + '</b> กระจายมากกว่า') + '</span>' +
        '<span class="eq">IQR: ' + nA + ' = ' + num('A', 'iqr') + ' · ' + nB + ' = ' + num('B', 'iqr') + ' → ' + (eq(a.iqr, b.iqr) ? 'เท่ากัน' : '<b>' + (a.iqr > b.iqr ? nA : nB) + '</b> กระจายมากกว่า') + '</span>' +
        '<span class="eq">พิสัย: ' + nA + ' = ' + num('A', 'range') + ' · ' + nB + ' = ' + num('B', 'range') + '</span>', hl2(['sd', 'iqr', 'range'], ['σ', 'IQR', 'R']));
      const cvOk = isFinite(a.cvP) && isFinite(b.cvP) && a.mean > 0 && b.mean > 0;
      step('<b>3) ความสม่ำเสมอเมื่อเทียบกับขนาดของค่าเฉลี่ย (C.V.)</b>' + (cvOk ? '<span class="eq">C.V. = σ ÷ μ × 100: ' + nA + ' = ' + num('A', 'cv') + '% · ' + nB + ' = ' + num('B', 'cv') + '% → ' +
        (eq(a.cvP, b.cvP) ? 'เท่ากัน' : '<b>' + (a.cvP < b.cvP ? nA : nB) + '</b> สม่ำเสมอกว่า (C.V. ต่ำกว่า)') + '</span>' : '<span class="eq">คำนวณ C.V. ไม่ได้ (ค่าเฉลี่ยต้องมากกว่า 0)</span>'),
        cvOk ? hl2(['cv', 'mean'], ['C.V.', 'x̄']) : []);
      const oa = a.outliers.length, ob = b.outliers.length;
      step('<b>4) ค่าผิดปกติ</b><span class="eq">' + nA + ': ' + (oa ? '<b style="color:' + CC.S + '">' + a.outliers.map(fmt).join(', ') + '</b>' : 'ไม่มี') + ' · ' + nB + ': ' + (ob ? '<b style="color:' + CC.S + '">' + b.outliers.map(fmt).join(', ') + '</b>' : 'ไม่มี') + '</span>' +
        (oa || ob ? '<span class="eq">มีค่าผิดปกติ → ค่าเฉลี่ยและ σ ถูกดึงได้ง่าย ควรดู <b>มัธยฐานและ IQR</b> ประกอบ</span>' : ''), hl2(['out'], ['ผิดปกติ']));
      const lvl = eq(a.mean, b.mean) ? 'ระดับใกล้เคียงกัน' : (a.mean > b.mean ? nA : nB) + ' มีระดับสูงกว่า';
      const stab = !cvOk || eq(a.cvP, b.cvP) ? 'ความสม่ำเสมอใกล้เคียงกัน' : (a.cvP < b.cvP ? nA : nB) + ' สม่ำเสมอกว่า';
      step('<b>5) สรุปเป็นประโยค</b><span class="eq">' + lvl + ' และ ' + stab + (cvOk && !eq(a.mean, b.mean) && ((a.mean > b.mean) !== (a.cvP < b.cvP)) && !eq(a.cvP, b.cvP) ? ' <i>(ชุดที่สูงกว่าไม่ใช่ชุดที่สม่ำเสมอกว่า — ขึ้นกับว่าเราให้ความสำคัญกับอะไร)</i>' : '') + '</span>',
        hl2(['mean', 'cv'], ['x̄', 'C.V.']));
      out.innerHTML =
        '<div class="table-wrap"><table class="data-table cmp-table"><thead><tr><th>ค่าสถิติ</th><th style="color:' + CC.A + '">' + esc(nm.A) + '</th><th style="color:' + CC.B + '">' + esc(nm.B) + '</th></tr></thead><tbody>' +
        ROWS.map((r, i) => '<tr><th>' + r[0] + '</th><td data-r="' + i + '" data-c="A">' + fmt(r[2](a), r[3]) + '</td><td data-r="' + i + '" data-c="B">' + fmt(r[2](b), r[3]) + '</td></tr>').join('') + '</tbody></table></div>' +
        fig(C.boxPlot([{ label: nm.A, data: ra.data }, { label: nm.B, data: rb.data }], { values: true })) +
        '<h3>อ่านผลเทียบกัน</h3><p class="hint hl-hint">👆 ชี้ (หรือแตะ) ที่ข้อความ เพื่อดูว่าตัวเลขในข้อนั้นมาจากช่องไหนของตาราง · <b>ฟ้า = ' + esc(nm.A) + ' · ส้ม = ' + esc(nm.B) + '</b></p>' +
        '<ol class="step-list hl-steps">' + steps.map((x, i) => '<li tabindex="0" data-step="' + i + '">' + x.html + '</li>').join('') + '</ol>';
      wireSteps(steps, CC);
    }
    ['data-a', 'data-b', 'name-a', 'name-b'].forEach((id) => $(id).addEventListener('input', run));
    $('sample').addEventListener('click', () => { $('data-a').value = SAMPLE.cmpA; $('data-b').value = SAMPLE.cmpB; run(); });
    $('swap').addEventListener('click', () => { const t = $('data-a').value; $('data-a').value = $('data-b').value; $('data-b').value = t; const n = $('name-a').value; $('name-a').value = $('name-b').value; $('name-b').value = n; run(); });
    $('print').addEventListener('click', () => window.print());
    $('data-a').value = SAMPLE.cmpA; $('data-b').value = SAMPLE.cmpB; run();
  }

  const init = { graph: initGraph, calc: initCalc, grouped: initGrouped, outlier: initOutlier, compare: initCompare }[tool];
  if (init) {
    init();
    try { const t = window.DS.Store.get('tools', {}); t[tool] = true; window.DS.Store.set('tools', t); } catch (e) { /* ไม่เป็นไร */ }
  }
})();
