/* ==========================================================
   tools-t1.js — หน้าจอเครื่องมือช่วยคิดภาคเรียนที่ 1 (เลือกด้วย <body data-tool="...">)
   seq = ลำดับและอนุกรม · limit = ลิมิตและความต่อเนื่อง
   deriv = อนุพันธ์และเส้นสัมผัส · integral = ปริพันธ์และพื้นที่ใต้กราฟ
   ใช้ MathX (mathx.js) · ไม่เก็บและไม่ส่งข้อมูลใด ๆ
   ========================================================== */
(function () {
  'use strict';
  const M = window.MathX;
  const $ = (id) => document.getElementById(id);
  const tool = document.body.dataset.tool;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = (v, dp) => M.fmt(v, dp).replace(/^-/, '−');
  // ค่าที่เป็นเศษส่วนอย่างง่าย แสดงทั้งทศนิยมและเศษส่วน
  function show(v) {
    const f = M.fraction(v, 200);
    return num(v) + (f && f[1] > 1 ? ' <small>(= ' + (f[0] < 0 ? '−' : '') + Math.abs(f[0]) + '/' + f[1] + ')</small>' : '');
  }
  const tile = (k, v, id) => '<div class="stat-tile" id="' + id + '"><small>' + k + '</small><b>' + v + '</b></div>';
  const tiles = (list) => '<div class="result-grid">' + list.join('') + '</div>';
  const steps = (list) => '<ol class="step-list">' + list.map((s) => '<li>' + s + '</li>').join('') + '</ol>';
  const dtex = (t) => '<div class="scroll-x mt-tex">$$' + t + '$$</div>';
  const math = (el) => { if (window.DS) window.DS.renderMath(el); };
  const press = (sel, attr, v) => document.querySelectorAll(sel).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset[attr] === String(v))));

  /* ---------- กราฟ ---------- */
  let W = 560, H = 330;
  const PL = 48, PR = 14, PT = 14, PB = 28;
  function niceStep(span) { const raw = span / 6, p = Math.pow(10, Math.floor(Math.log10(raw))); return [1, 2, 5, 10].map((k) => k * p).find((s) => s >= raw); }
  function board(x0, x1, y0, y1, opt) {
    opt = opt || {};
    const narrow = window.innerWidth < 560;
    W = narrow ? 360 : 560; H = narrow ? 290 : 330;
    const X = (x) => PL + (x - x0) / (x1 - x0) * (W - PL - PR), Y = (y) => H - PB - (y - y0) / (y1 - y0) * (H - PT - PB);
    const n = (v) => Number(v.toFixed(2));
    const clampY = (y) => Math.max(y0 - (y1 - y0), Math.min(y1 + (y1 - y0), y));
    const line = (a, b, c, d, cls) => '<line class="' + cls + '" x1="' + n(X(a)) + '" y1="' + n(Y(clampY(b))) + '" x2="' + n(X(c)) + '" y2="' + n(Y(clampY(d))) + '"/>';
    const text = (px, py, s, cls, anchor) => '<text class="' + cls + '" x="' + n(px) + '" y="' + n(py) + '" text-anchor="' + (anchor || 'middle') + '">' + s + '</text>';
    const label = (v) => Math.abs(v) >= 1e5 ? v.toExponential(1) : num(Math.round(v * 1e6) / 1e6, 6);
    const ys = niceStep(y1 - y0), xs = opt.intX ? Math.max(1, niceStep(x1 - x0)) : niceStep(x1 - x0);
    let base = '';
    for (let k = Math.ceil(y0 / ys - 1e-9); k * ys <= y1 + 1e-9; k++) base += line(x0, k * ys, x1, k * ys, 'bar-grid') + text(PL - 6, Y(k * ys) + 4, label(k * ys), 'dp-tick', 'end');
    for (let k = Math.ceil(x0 / xs - 1e-9); k * xs <= x1 + 1e-9; k++) if (!opt.intX || k > 0) base += text(X(k * xs), H - PB + 17, label(k * xs), 'dp-tick');
    const ax = Math.min(Math.max(0, x0), x1), ay = Math.min(Math.max(0, y0), y1);
    base += line(x0, ay, x1, ay, 'dp-axis') + line(ax, y0, ax, y1, 'dp-axis');
    return {
      line, text, X, Y,
      dot: (x, y, cls, r) => y < y0 || y > y1 || x < x0 || x > x1 ? '' : '<circle class="' + cls + '" cx="' + n(X(x)) + '" cy="' + n(Y(y)) + '" r="' + (r || 5.5) + '"/>',
      rect: (xa, xb, ya, yb, cls) => '<rect class="' + cls + '" x="' + n(X(xa)) + '" y="' + n(Y(clampY(Math.max(ya, yb)))) + '" width="' + n(X(xb) - X(xa)) + '" height="' + n(Math.abs(Y(clampY(ya)) - Y(clampY(yb)))) + '"/>',
      curve(f, from, to, cls) {
        let d = '', pen = false, prev = 0;
        for (let i = 0; i <= 600; i++) {
          const x = from + (to - from) * i / 600, y = f(x);
          if (!isFinite(y)) { pen = false; continue; }
          if (pen && ((prev > y1 && y < y0) || (prev < y0 && y > y1))) pen = false;
          d += (pen ? 'L' : 'M') + n(X(x)) + ' ' + n(Y(clampY(y)));
          pen = true; prev = y;
        }
        return '<path class="' + (cls || 'func-curve') + '" d="' + d + '"/>';
      },
      svg: (inner, aria) => '<svg class="lp-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(aria) + '"><defs><clipPath id="mt-clip"><rect x="' + PL + '" y="' + PT + '" width="' + (W - PL - PR) + '" height="' + (H - PT - PB) + '"/></clipPath></defs>' + base + '<g clip-path="url(#mt-clip)">' + inner + '</g></svg>'
    };
  }
  // ช่วงแกนตั้ง: ตัดค่าสุดโต่งใกล้เส้นกำกับทิ้ง แต่ต้องเห็นจุดสำคัญ
  function yRange(f, x0, x1, must) {
    const v = [];
    for (let i = 0; i <= 400; i++) { const y = f(x0 + (x1 - x0) * (i + 0.013) / 400.03); if (isFinite(y)) v.push(y); }
    v.sort((a, b) => a - b);
    let lo = v.length ? v[Math.floor((v.length - 1) * 0.04)] : -1, hi = v.length ? v[Math.ceil((v.length - 1) * 0.96)] : 1;
    (must || []).forEach((y) => { if (isFinite(y) && Math.abs(y) < 1e7) { lo = Math.min(lo, y); hi = Math.max(hi, y); } });
    const pad = Math.max(hi - lo, Math.abs(hi) * 0.05, 1) * 0.12;
    return [lo - pad, hi + pad];
  }

  /* ---------- อ่านช่องกรอก ---------- */
  const value = (id, label) => { try { return M.constant($(id).value); } catch (e) { throw new Error(label + ': ' + e.message); } };
  const func = () => M.parse($('f').value);
  function run(draw) {
    $('err').textContent = '';
    try { draw($('out')); math($('out')); }
    catch (e) { $('err').textContent = e.message; $('out').innerHTML = ''; }
  }
  function wire(draw, ids) {
    ids.forEach((id) => $(id).addEventListener($(id).tagName === 'SELECT' ? 'change' : 'input', () => run(draw)));
    document.querySelectorAll('[data-ex]').forEach((b) => b.addEventListener('click', () => {
      const ex = JSON.parse(b.dataset.ex);
      Object.keys(ex).forEach((k) => { $(k).value = ex[k]; $(k).dispatchEvent(new Event('sync')); });
      run(draw);
    }));
    let narrow = window.innerWidth < 560;
    window.addEventListener('resize', () => { if ((window.innerWidth < 560) !== narrow) { narrow = !narrow; run(draw); } });
  }
  function chips(attr, state, key, draw) {
    document.querySelectorAll('[data-' + attr + ']').forEach((b) => b.addEventListener('click', () => { state[key] = b.dataset[attr]; press('[data-' + attr + ']', attr, state[key]); run(draw); }));
    press('[data-' + attr + ']', attr, state[key]);
  }

  /* ======================= 1) ลำดับและอนุกรม ======================= */
  function initSeq() {
    const st = { view: 'term' };
    const label = () => { $('k-label').textContent = $('kind').value === 'geo' ? 'อัตราส่วนร่วม r' : 'ผลต่างร่วม d'; };
    function draw(out) {
      label();
      const kind = $('kind').value, geo = kind === 'geo', a1 = value('a1', 'พจน์แรก'), k = value('k', geo ? 'อัตราส่วนร่วม' : 'ผลต่างร่วม'), n = value('n', 'n');
      if (!Number.isInteger(n) || n < 1 || n > 200) throw new Error('n ต้องเป็นจำนวนเต็ม 1 ถึง 200');
      if (geo && (a1 === 0 || k === 0)) throw new Error('ลำดับเรขาคณิตต้องมีพจน์แรกและอัตราส่วนร่วมไม่เป็นศูนย์');
      const an = M.term(kind, a1, k, n), Sn = M.partial(kind, a1, k, n), b = M.behaviour(kind, a1, k);
      const big = (v) => !isFinite(v) || Math.abs(v) >= 1e15 ? 'ใหญ่เกินกว่าจะแสดง' : show(v);
      const p = (v) => v < 0 || !Number.isInteger(v) ? '\\left(' + M.numTex(v) + '\\right)' : M.numTex(v);
      const t = (v) => !isFinite(v) || Math.abs(v) >= 1e15 ? '\\text{ค่าใหญ่มาก}' : M.numTex(v);
      const gen = geo ? 'a_n=a_1r^{n-1}=' + p(a1) + p(k) + '^{n-1}' : 'a_n=a_1+(n-1)d=' + M.numTex(a1) + '+(n-1)' + p(k);
      const list = [
        'พจน์ทั่วไป ' + dtex(gen),
        'พจน์ที่ ' + n + dtex(geo ? 'a_{' + n + '}=' + p(a1) + p(k) + '^{' + (n - 1) + '}=' + t(an) : 'a_{' + n + '}=' + M.numTex(a1) + '+(' + n + '-1)' + p(k) + '=' + t(an))
      ];
      if (geo && k === 1) list.push('r = 1 ทุกพจน์เท่ากัน ผลบวกจึงเป็น' + dtex('S_{' + n + '}=na_1=' + n + p(a1) + '=' + t(Sn)));
      else if (geo) list.push('ผลบวก ' + n + ' พจน์แรก' + dtex('S_{' + n + '}=\\dfrac{a_1(r^n-1)}{r-1}=\\dfrac{' + p(a1) + '(' + p(k) + '^{' + n + '}-1)}{' + M.numTex(k) + '-1}=' + t(Sn)));
      else list.push('ผลบวก ' + n + ' พจน์แรก' + dtex('S_{' + n + '}=\\dfrac{n}{2}(a_1+a_n)=\\dfrac{' + n + '}{2}\\left(' + M.numTex(a1) + '+' + p(an) + '\\right)=' + t(Sn)));
      if (geo && Math.abs(k) < 1) list.push('|r| &lt; 1 อนุกรมอนันต์ลู่เข้า' + dtex('S_\\infty=\\dfrac{a_1}{1-r}=\\dfrac{' + M.numTex(a1) + '}{1-' + p(k) + '}=' + M.numTex(b.series)));
      const seqText = b.seq === null ? 'ลำดับ<b>ลู่ออก</b>' : 'ลำดับ<b>ลู่เข้า</b>สู่ ' + show(b.seq);
      const serText = b.series === null ? 'อนุกรมอนันต์<b>ลู่ออก</b> (หาผลบวกอนันต์ไม่ได้)' : 'อนุกรมอนันต์<b>ลู่เข้า</b> ผลบวกเท่ากับ ' + show(b.series);
      const why = geo ? 'เพราะ |r| ' + (Math.abs(k) < 1 ? '&lt; 1' : Math.abs(k) === 1 ? '= 1' : '&gt; 1') : (k === 0 ? 'เพราะ d = 0 ทุกพจน์เท่ากัน' : 'เพราะ d ≠ 0 พจน์' + (k > 0 ? 'เพิ่มขึ้น' : 'ลดลง') + 'ไม่มีที่สิ้นสุด');
      let rows = '';
      for (let i = 1; i <= Math.min(n, 10); i++) rows += '<tr><td>' + i + '</td><td>' + num(M.term(kind, a1, k, i)) + '</td><td>' + num(M.partial(kind, a1, k, i)) + '</td></tr>';
      const shown = Math.min(n, 40), vals = [];
      for (let i = 1; i <= shown; i++) vals.push(st.view === 'sum' ? M.partial(kind, a1, k, i) : M.term(kind, a1, k, i));
      let graph = '<p class="hint">ค่าใหญ่เกินกว่าจะวาดกราฟ ลองลด n หรือ |r|</p>';
      if (vals.every((v) => isFinite(v) && Math.abs(v) < 1e12)) {
        const L = st.view === 'sum' ? b.series : b.seq;
        let lo = Math.min(0, ...vals, L === null ? 0 : L), hi = Math.max(0, ...vals, L === null ? 0 : L);
        const pad = (hi - lo || 1) * 0.12; lo -= lo < 0 ? pad : 0; hi += pad;
        const g = board(0, shown + 1, lo, hi, { intX: true });
        let s = L === null ? '' : g.line(0, L, shown + 1, L, 'seq-limit');
        vals.forEach((v, i) => { s += st.view === 'sum' ? g.rect(i + 1 - 0.32, i + 1 + 0.32, 0, v, 'lp-bar') : g.dot(i + 1, v, 'lp-dot', shown > 20 ? 3.8 : 5.5); });
        graph = g.svg(s, st.view === 'sum' ? 'กราฟผลบวกย่อย' : 'กราฟพจน์ของลำดับ') + '<p class="hint">แกนนอนคือ n ' + (n > 40 ? '(แสดง 40 พจน์แรก) ' : '') + (L === null ? '' : '· เส้นประคือค่าที่ลู่เข้า') + '</p>';
      }
      $('graph').innerHTML = graph;
      out.innerHTML = tiles([tile('a<sub>' + n + '</sub>', big(an), 't-an'), tile('S<sub>' + n + '</sub>', big(Sn), 't-sn'), tile('S<sub>∞</sub>', b.series === null ? 'หาไม่ได้' : show(b.series), 't-inf')]) +
        '<p>' + seqText + ' · ' + serText + ' ' + why + '</p><h3>วิธีคิด</h3>' + steps(list) +
        '<h3>พจน์แรก ๆ</h3><div class="scroll-x"><table class="data-table"><tr><th>n</th><th>aₙ</th><th>Sₙ</th></tr>' + rows + '</table></div>';
    }
    const safe = (o) => { try { draw(o); } catch (e) { $('graph').innerHTML = ''; throw e; } };
    chips('view', st, 'view', safe);
    $('find').addEventListener('click', () => {
      const msg = $('found');
      try {
        const parts = $('terms').value.split(/[,;\s]+/).filter(Boolean).map(M.constant), r = M.detect(parts);
        if (parts.length < 3) { msg.textContent = 'กรอกอย่างน้อย 3 พจน์ คั่นด้วยจุลภาค'; return; }
        if (!r) { msg.textContent = 'พจน์ชุดนี้ไม่ใช่ลำดับเลขคณิตหรือเรขาคณิต'; return; }
        const frac = (v) => { const f = M.fraction(v, 1000); return f ? (f[1] === 1 ? String(f[0]) : f[0] + '/' + f[1]) : String(v); };
        $('kind').value = r.kind; $('a1').value = frac(r.a1); $('k').value = frac(r.k);
        msg.textContent = r.kind === 'geo' ? 'เป็นลำดับเรขาคณิต r = ' + frac(r.k) : 'เป็นลำดับเลขคณิต d = ' + frac(r.k);
        run(safe);
      } catch (e) { msg.textContent = e.message; }
    });
    wire(safe, ['kind', 'a1', 'k', 'n']);
    run(safe);
  }

  /* ======================= 2) ลิมิตและความต่อเนื่อง ======================= */
  const trendText = (r) => r.type === 'num' ? show(r.L) : r.type === 'inf' ? '∞' : r.type === '-inf' ? '−∞' : r.type === 'undef' ? 'ไม่นิยาม' : r.type === 'jump' ? 'ไม่มีลิมิต' : 'สรุปไม่ได้';
  function initLimit() {
    const st = { win: '3' };
    function draw(out) {
      const ast = func(), mode = $('mode').value, f = (x) => M.evaluate(ast, x);
      $('a-box').hidden = mode !== 'a';
      const head = (sub) => dtex('f(x)=' + M.tex(ast)) + '<p>หา $\\lim\\limits_{x\\to ' + sub + '}f(x)$</p>';
      const rows = (xs) => xs.map((x) => '<tr><td>' + num(x, 6) + '</td><td>' + (isFinite(f(x)) ? num(f(x), 8) : 'ไม่นิยาม') + '</td></tr>').join('');
      const table = (title, xs) => '<div class="scroll-x"><table class="data-table"><caption>' + title + '</caption><tr><th>x</th><th>f(x)</th></tr>' + rows(xs) + '</table></div>';
      const note = '<p class="hint">ค่าลิมิตเป็นการประมาณจากการคำนวณตัวเลข ใช้ตรวจคำตอบได้ แต่ในข้อสอบต้องแสดงวิธีคิด เช่น แยกตัวประกอบหรือคูณสังยุค</p>';
      const w = Number(st.win);
      if (mode !== 'a') {
        const s = mode === 'inf' ? 1 : -1, r = M.limitFar(ast, s);
        const x0 = s > 0 ? 0 : -w * 10, x1 = s > 0 ? w * 10 : 0;
        const y = yRange(f, x0, x1, r.type === 'num' ? [r.L] : []), g = board(x0, x1, y[0], y[1]);
        $('graph').innerHTML = g.svg(g.curve(f, x0, x1) + (r.type === 'num' ? g.line(x0, r.L, x1, r.L, 'seq-limit') : ''), 'กราฟของ f(x)');
        out.innerHTML = head(s > 0 ? '\\infty' : '-\\infty') + tiles([tile('ลิมิต', trendText(r), 't-lim')]) +
          '<p>' + (r.type === 'num' ? 'f(x) เข้าใกล้ ' + show(r.L) + ' เส้น y = ' + num(r.L) + ' เป็นแนวที่กราฟเข้าหา' : r.type === 'inf' || r.type === '-inf' ? 'ค่า f(x) ' + (r.type === 'inf' ? 'เพิ่มขึ้น' : 'ลดลง') + 'ไม่มีขอบเขต จึงไม่มีลิมิตที่เป็นจำนวนจริง' : r.type === 'undef' ? 'ฟังก์ชันไม่นิยามเมื่อ x ไปทางนั้น' : 'ค่าตัวเลขยังไม่นิ่ง เครื่องสรุปไม่ได้ ให้ดูกราฟและตารางประกอบ') + '</p>' +
          table('ค่าของ f(x) เมื่อ x ไกลออกไป', [10, 100, 1000, 10000].map((x) => x * s)) + note;
        return;
      }
      const a = value('a', 'ค่า a'), r = M.limitAt(ast, a);
      const x0 = a - w, x1 = a + w;
      const must = [r.fa, r.left.L, r.right.L].filter((v) => v !== undefined);
      const y = yRange(f, x0, x1, must), g = board(x0, x1, y[0], y[1]);
      let s = g.line(a, y[0], a, y[1], 'func-guide') + g.curve(f, x0, a - w * 1e-6) + g.curve(f, a + w * 1e-6, x1);
      [r.left, r.right].forEach((q) => { if (q.type === 'num' && !(isFinite(r.fa) && Math.abs(q.L - r.fa) < 1e-6)) s += g.dot(a, q.L, 'func-pt-open', 5.6); });
      if (isFinite(r.fa)) s += g.dot(a, r.fa, 'func-pt-closed', 5.6);
      $('graph').innerHTML = g.svg(s, 'กราฟของ f(x) ใกล้ x = a') + '<p class="hint">จุดโปร่งคือค่าที่กราฟเข้าใกล้ จุดทึบคือค่า f(a)</p>';
      const both = r.both;
      let verdict;
      if (both.type === 'num') verdict = 'ลิมิตซ้ายและขวาเท่ากัน จึง<b>มีลิมิต</b>เท่ากับ ' + show(both.L);
      else if (both.type === 'inf' || both.type === '-inf') verdict = 'ค่า f(x) ' + (both.type === 'inf' ? 'เพิ่มขึ้น' : 'ลดลง') + 'ไม่มีขอบเขตทั้งสองข้าง (ลิมิตอนันต์) เส้น x = ' + num(a) + ' เป็นแนวดิ่งที่กราฟเข้าหา';
      else if (both.type === 'jump') verdict = 'ลิมิตซ้ายและขวาไม่ตรงกัน จึง<b>ไม่มีลิมิต</b>ที่ x = ' + num(a);
      else if (both.type === 'undef') verdict = 'ฟังก์ชันไม่นิยามอย่างน้อยหนึ่งข้างของ a จึงเทียบลิมิตสองข้างไม่ได้';
      else verdict = 'ค่าตัวเลขยังไม่นิ่ง เครื่องสรุปไม่ได้ ให้ดูกราฟและตารางประกอบ';
      let cont;
      if (r.continuous) cont = '✅ <b>ต่อเนื่อง</b>ที่ x = ' + num(a) + ' เพราะ f(a) นิยาม มีลิมิต และสองค่าเท่ากัน';
      else if (both.type === 'unsure') cont = 'ยังสรุปความต่อเนื่องไม่ได้';
      else cont = '❌ <b>ไม่ต่อเนื่อง</b>ที่ x = ' + num(a) + ' เพราะ' + (!isFinite(r.fa) ? ' f(a) ไม่นิยาม' : both.type !== 'num' ? ' ไม่มีลิมิตที่เป็นจำนวนจริง' : ' ลิมิตไม่เท่ากับ f(a)');
      out.innerHTML = head(M.numTex(a)) + tiles([tile('ลิมิตซ้าย', trendText(r.left), 't-left'), tile('ลิมิตขวา', trendText(r.right), 't-right'), tile('ลิมิต', trendText(both), 't-lim'), tile('f(a)', isFinite(r.fa) ? show(r.fa) : 'ไม่นิยาม', 't-fa')]) +
        '<p>' + verdict + '</p><p>' + cont + '</p>' +
        table('เข้าใกล้จากทางซ้าย', [0.1, 0.01, 0.001, 0.0001].map((h) => a - h)) + table('เข้าใกล้จากทางขวา', [0.1, 0.01, 0.001, 0.0001].map((h) => a + h)) + note;
    }
    const safe = (o) => { try { draw(o); } catch (e) { $('graph').innerHTML = ''; throw e; } };
    chips('win', st, 'win', safe);
    wire(safe, ['f', 'a', 'mode']);
    run(safe);
  }

  /* ======================= 3) อนุพันธ์และเส้นสัมผัส ======================= */
  const lineTex = (m, c) => {
    const mx = m === 0 ? '' : m === 1 ? 'x' : m === -1 ? '-x' : M.numTex(m) + 'x';
    if (!mx) return 'y=' + M.numTex(c);
    return 'y=' + mx + (Math.abs(c) < 1e-9 ? '' : (c > 0 ? '+' : '-') + M.numTex(Math.abs(c)));
  };
  const clean = (v) => { const f = M.fraction(Math.round(v * 1e9) / 1e9, 1000); return f && Math.abs(f[0] / f[1] - v) < 1e-8 ? f[0] / f[1] : v; };
  // ผลบวกหลายพจน์ ตัดบรรทัดละ 3 พจน์ ให้อ่านบนมือถือได้
  function sumLine(head, m) {
    const list = M.sorted(m);
    if (list.length <= 3) return head + '=' + M.sumTex(m);
    const rows = [];
    for (let i = 0; i < list.length; i += 3) rows.push((i && list[i][1] > 0 ? '+' : '') + M.sumTex(new Map(list.slice(i, i + 3))));
    return '\\begin{aligned}' + head + '&=' + rows[0] + rows.slice(1).map((r) => '\\\\&\\quad ' + r).join('') + '\\end{aligned}';
  }
  function initDeriv() {
    const st = { win: '2' };
    function draw(out) {
      const ast = func(), a = value('a', 'ค่า a'), f = (x) => M.evaluate(ast, x), w = Number(st.win);
      let d = null, d2 = null, note = '';
      try { d = M.derive(ast); } catch (e) { note = e.message; }
      if (d) { d.short = M.tidy(d.ast); try { d2 = M.derive(d.short); } catch (e) { d2 = null; } }
      const flat = d && M.isFlat(ast), sum = M.powerSum(ast), dsum = sum && M.sumDerive(sum);
      const fa = f(a);
      if (!isFinite(fa)) throw new Error('f(x) ไม่นิยามที่ x = ' + num(a) + ' จึงไม่มีเส้นสัมผัสที่จุดนี้');
      let slope = d ? M.evaluate(d.ast, a) : NaN;
      if (d && !isFinite(slope) && dsum && flat) slope = M.sumEval(dsum, a);
      if (!d) { const l = (fa - f(a - 1e-6)) / 1e-6, r = (f(a + 1e-6) - fa) / 1e-6; slope = Math.abs(l - r) < 1e-3 * Math.max(1, Math.abs(l)) ? (l + r) / 2 : NaN; }
      if (isFinite(slope)) slope = clean(slope);
      const second = d2 ? M.evaluate(d2.ast, a) : NaN;
      let h = dtex('f(x)=' + M.tex(ast));
      if (d) {
        h += dtex(flat && dsum ? sumLine("f'(x)", dsum) : "f'(x)=" + M.tex(d.short));
        if (!flat && dsum) h += '<p class="hint">กระจายและรวมพจน์แล้ว</p>' + dtex(sumLine("f'(x)", dsum));
        if (d2) { const ss = dsum && M.sumDerive(dsum); h += dtex(ss ? sumLine("f''(x)", ss) : "f''(x)=" + M.tex(M.tidy(d2.ast))); }
      } else h += '<p class="hint">' + esc(note) + '</p>';
      h += tiles([tile('f(a)', show(clean(fa)), 't-fa'), tile("ความชัน f'(a)", isFinite(slope) ? show(slope) : 'หาไม่ได้', 't-slope'), tile("f''(a)", isFinite(second) ? show(clean(second)) : 'หาไม่ได้', 't-second')]);
      if (isFinite(slope)) {
        const c = clean(fa - slope * a);
        h += '<h3>เส้นสัมผัสที่ x = ' + num(a) + '</h3>' + dtex('\\begin{gathered}y-f(a)=f\'(a)(x-a)\\\\[4pt]' + lineTex(slope, c) + '\\end{gathered}');
      } else h += '<p>ที่ x = ' + num(a) + ' หาอนุพันธ์ไม่ได้ (กราฟหักมุม หรือเส้นสัมผัสตั้งฉากกับแกน x)</p>';
      if (d && d.rules.length) {
        const list = flat && sum ? M.sorted(sum).map(([p, c]) => { const one = new Map([[p, c]]); return '$\\dfrac{d}{dx}\\left(' + M.sumTex(one) + '\\right)=' + M.sumTex(M.sumDerive(one)) + '$'; }) : [];
        h += '<h3>กฎที่ใช้</h3><ul>' + d.rules.map((r) => '<li>' + M.RULES[r] + '</li>').join('') + '</ul>';
        if (list.length) h += '<h3>คิดทีละพจน์</h3>' + steps(list);
      }
      const x0 = a - w, x1 = a + w, turns = d ? M.turning(ast, d.ast, x0, x1) : [];
      h += turns.length && d ? '<h3>จุดที่ f\'(x) เปลี่ยนเครื่องหมายในช่วงที่แสดง</h3><ul id="turns">' + turns.slice(0, 8).map((t) => '<li>x ≈ ' + num(t.x, 4) + ' → ' + (t.type === 'max' ? '<b>สูงสุดสัมพัทธ์</b>' : '<b>ต่ำสุดสัมพัทธ์</b>') + ' f(x) ≈ ' + num(t.y, 4) + '</li>').join('') + '</ul>' : (d ? '<p class="hint">ในช่วงที่แสดงไม่พบจุดสูงสุดหรือต่ำสุดสัมพัทธ์ที่ f\'(x) = 0</p>' : '');
      const y = yRange(f, x0, x1, [fa].concat(turns.map((t) => t.y))), g = board(x0, x1, y[0], y[1]);
      let s = g.curve(f, x0, x1);
      if (isFinite(slope)) s += g.line(x0, fa + slope * (x0 - a), x1, fa + slope * (x1 - a), 'lp-tan');
      turns.forEach((t) => { s += g.dot(t.x, t.y, 'lp-dot', 5); });
      s += g.dot(a, fa, 'lp-dot alt', 7);
      $('graph').innerHTML = g.svg(s, 'กราฟของ f(x) และเส้นสัมผัส') + '<p class="hint">จุดชมพูคือจุดสัมผัส เส้นชมพูคือเส้นสัมผัส</p>';
      out.innerHTML = h;
    }
    const safe = (o) => { try { draw(o); } catch (e) { $('graph').innerHTML = ''; throw e; } };
    const slider = $('slider'), syncSlider = () => { try { slider.value = M.constant($('a').value); } catch (e) { /* รอให้พิมพ์จบ */ } };
    slider.addEventListener('input', () => { $('a').value = slider.value; run(safe); });
    $('a').addEventListener('input', syncSlider);
    $('a').addEventListener('sync', syncSlider);
    chips('win', st, 'win', safe);
    wire(safe, ['f', 'a']);
    syncSlider();
    run(safe);
  }

  /* ======================= 4) ปริพันธ์และพื้นที่ใต้กราฟ ======================= */
  function initIntegral() {
    const st = { at: 'mid' };
    function draw(out) {
      const ast = func(), a = value('a', 'ขีดจำกัดล่าง a'), b = value('b', 'ขีดจำกัดบน b'), n = Number($('rects').value), f = (x) => M.evaluate(ast, x);
      $('rects-val').textContent = n;
      if (!(a < b)) throw new Error('ต้องให้ a น้อยกว่า b');
      if (b - a > 1000) throw new Error('ช่วง [a, b] กว้างเกินไป (ไม่เกิน 1000)');
      const r = M.integral(ast, a, b), sum = M.powerSum(ast), F = sum && M.sumIntegrate(sum);
      let h = dtex('\\int_{' + M.numTex(a) + '}^{' + M.numTex(b) + '}\\left(' + M.tex(ast) + '\\right)dx');
      if (F) h += '<h3>ปฏิยานุพันธ์</h3>' + dtex('\\int\\left(' + M.tex(ast) + '\\right)dx=' + M.sumTex(F) + '+C');
      if (!r.ok) {
        $('graph').innerHTML = '';
        out.innerHTML = h + '<div class="err">ฟังก์ชันไม่นิยามบางจุดในช่วง [' + num(a) + ', ' + num(b) + '] (เช่น ตัวส่วนเป็นศูนย์ หรือรากของจำนวนลบ) จึงใช้ทฤษฎีบทหลักมูลของแคลคูลัสในช่วงนี้ไม่ได้</div>';
        return;
      }
      const approx = M.riemann(ast, a, b, n, st.at);
      h += tiles([tile('ค่าปริพันธ์จำกัดเขต', show(clean(r.value)), 't-int'), tile('พื้นที่ระหว่างกราฟกับแกน x', num(r.area, 4), 't-area'), tile('ผลบวกสี่เหลี่ยม ' + n + ' รูป', num(approx, 4), 't-sum')]);
      if (F && isFinite(M.sumEval(F, a)) && isFinite(M.sumEval(F, b))) {
        const Fb = clean(M.sumEval(F, b)), Fa = clean(M.sumEval(F, a));
        h += '<h3>วิธีคิด</h3>' + steps(['ให้ $F(x)=' + M.sumTex(F) + '$', 'แทนขีดจำกัด ' + dtex('F(' + M.numTex(b) + ')=' + M.numTex(Fb) + ',\\quad F(' + M.numTex(a) + ')=' + M.numTex(Fa)), 'ผลต่าง ' + dtex('F(b)-F(a)=' + M.numTex(Fb) + '-\\left(' + M.numTex(Fa) + '\\right)=' + M.numTex(clean(r.value)))]);
      } else h += '<p class="hint">เครื่องยังหาสูตรปฏิยานุพันธ์ของฟังก์ชันรูปนี้ไม่ได้ ค่าปริพันธ์จึงเป็นค่าประมาณเชิงตัวเลข</p>';
      if (r.area - Math.abs(r.value) > 1e-4 * Math.max(1, r.area)) h += '<p>กราฟมีส่วนที่อยู่ทั้งเหนือและใต้แกน x ค่าปริพันธ์จึง<b>หักล้างกัน</b> ส่วนพื้นที่ต้องคิดแยกช่วงแล้วใช้ค่าบวก</p>';
      else if (r.value < 0) h += '<p>กราฟอยู่ใต้แกน x ค่าปริพันธ์จึงติดลบ ส่วนพื้นที่เป็นค่าบวก</p>';
      const pad = (b - a) * 0.15;
      let x0 = a - pad, x1 = b + pad;
      const y = yRange(f, a, b, [0]), g = board(x0, x1, y[0], y[1]);
      let s = '';
      const width = (b - a) / n;
      for (let i = 0; i < n; i++) { const v = f(a + width * (i + (st.at === 'left' ? 0 : st.at === 'right' ? 1 : 0.5))); s += g.rect(a + width * i, a + width * (i + 1), 0, v, 'lp-rect' + (v < 0 ? ' neg' : '') + (n > 40 ? ' thin' : '')); }
      s += g.curve(f, x0, x1) + g.line(a, y[0], a, y[1], 'func-guide') + g.line(b, y[0], b, y[1], 'func-guide');
      $('graph').innerHTML = g.svg(s, 'กราฟของ f(x) และสี่เหลี่ยมประมาณพื้นที่') + '<p class="hint">สี่เหลี่ยมสีน้ำเงินคือค่าบวก สีชมพูคือค่าลบ เพิ่มจำนวนรูปแล้วดูผลบวกเข้าใกล้ค่าปริพันธ์</p>';
      out.innerHTML = h;
    }
    const safe = (o) => { try { draw(o); } catch (e) { $('graph').innerHTML = ''; throw e; } };
    chips('at', st, 'at', safe);
    wire(safe, ['f', 'a', 'b', 'rects']);
    run(safe);
  }

  const START = { seq: initSeq, limit: initLimit, deriv: initDeriv, integral: initIntegral };
  const go = () => { if (START[tool]) START[tool](); };
  if (window.renderMathInElement || document.readyState === 'complete') go(); else window.addEventListener('load', go);
})();
