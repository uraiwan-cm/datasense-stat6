/* ==========================================================
   lesson.js — สร้างหน้าบทเรียนรายคาบจาก data/lessons.json
   โครงสร้างทุกคาบเหมือนกัน: จุดประสงค์ → ชวนคิด → เนื้อหาและสูตร → ตัวอย่าง
   → ลองทำเอง → สรุป → เช็กความเข้าใจ → ปุ่มคาบก่อน/ถัดไป
   ครูแก้โจทย์ได้ที่ data/lessons.json โดยไม่ต้องแตะไฟล์นี้
   ========================================================== */
(function () {
  'use strict';
  const DS = window.DS, C = window.Charts, esc = DS.esc;

  /* ---------- ตัวช่วย ---------- */
  // แทน {{data}} หรือ {{data:A}} ในข้อความโจทย์ด้วยชุดข้อมูลจริง (เก็บข้อมูลไว้ที่เดียว กันพิมพ์ผิด)
  function fill(text, item) {
    text = text.replace(/\{\{table\}\}/g, () => C.freqTable(item.table, item.tableCols));
    return text.replace(/\{\{data(?::(\w+))?\}\}/g, (m, key) => {
      const arr = key ? item.data[key] : item.data;
      return '<span class="databox">' + (key ? '<b>' + esc(key) + ':</b> ' : '') + arr.map((v) => '<span class="dv">' + v + '</span>').join(', ') + '</span>';
    });
  }

  /* ---------- ไฮไลต์ "เลขในขั้นตอนนี้มาจากไหน" ----------
     ชี้/โฟกัส/แตะขั้นตอนเฉลย → ค่าในข้อมูลหรือตารางของโจทย์ที่ตรงกับตัวเลขในขั้นตอนนั้นจะถูกไฮไลต์ (สีต่อค่า)
     ตัวเลขในข้อความ (นอกสูตร) จะมีสีเดียวกัน · แตะซ้ำเพื่อปักหมุด · ถ้าโจทย์อยู่นอกจอจะมีสำเนาลอยด้านบน */
  const PAL = ['#3b82f6', '#f59e0b', '#22c55e', '#a855f7', '#ec4899', '#14b8a6', '#ef4444'];
  const NUMRE = /-?\d+(?:\.\d+)?/g;
  function srcCells(root) {
    const o = [];
    root.querySelectorAll('.dv, table.data-table td').forEach((el) => {
      const t = el.textContent.replace(/,/g, '').trim();
      if (/^-?\d+(\.\d+)?$/.test(t)) o.push({ el, v: parseFloat(t) });
    });
    return o;
  }
  // รวบรวมตัวเลขที่ตรงกับข้อมูลต้นทาง + ห่อเลขในข้อความธรรมดาด้วย span.hlt (ต้องเรียกก่อนเรนเดอร์สูตร)
  function tagNumbers(block, known) {
    const map = new Map(), order = [];
    const take = (v) => { if (!known.has(v)) return false; if (!map.has(v)) { map.set(v, PAL[order.length % PAL.length]); order.push(v); } return true; };
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT), nodes = [];
    while (walker.nextNode()) { const n = walker.currentNode; if (!n.parentElement.closest('.sn, svg, figure, table, .databox, .answer-box')) nodes.push(n); }
    nodes.forEach((tn) => {
      if (!NUMRE.test(tn.nodeValue)) { NUMRE.lastIndex = 0; return; }
      NUMRE.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let changed = false;
      tn.nodeValue.split(/(\$\$?[^$]+\$\$?)/).forEach((seg) => {
        if (/^\$/.test(seg)) { (seg.match(NUMRE) || []).forEach((m) => take(parseFloat(m))); frag.appendChild(document.createTextNode(seg)); return; }
        let last = 0, m;
        NUMRE.lastIndex = 0;
        while ((m = NUMRE.exec(seg))) {
          if (!take(parseFloat(m[0]))) continue;
          frag.appendChild(document.createTextNode(seg.slice(last, m.index)));
          const sp = document.createElement('span'); sp.className = 'hlt'; sp.dataset.v = String(parseFloat(m[0])); sp.textContent = m[0];
          frag.appendChild(sp); last = m.index + m[0].length; changed = true;
        }
        frag.appendChild(document.createTextNode(seg.slice(last)));
      });
      if (changed) tn.parentNode.replaceChild(frag, tn);
    });
    block.querySelectorAll('.hlt').forEach((s) => s.style.setProperty('--c', map.get(parseFloat(s.dataset.v))));
    return map;
  }
  function linkSource(blocks, srcEls) {
    if (!srcEls.length) return;
    const known = new Set(srcEls.flatMap((e) => srcCells(e).map((c) => c.v)));
    if (!known.size) return;
    let pinned = -1, float = null;
    const maps = blocks.map((b) => tagNumbers(b, known));
    const clear = (root) => root.querySelectorAll('.hl-cell').forEach((e) => { e.classList.remove('hl-cell'); e.style.removeProperty('--c'); });
    const mark = (root, map) => srcCells(root).forEach((c) => { if (map.has(c.v)) { c.el.classList.add('hl-cell'); c.el.style.setProperty('--c', map.get(c.v)); } });
    function paint(i) {
      srcEls.forEach(clear); if (float) { float.remove(); float = null; }
      blocks.forEach((b, k) => b.classList.toggle('hl-on', k === i));
      if (i < 0 || !maps[i].size) return;
      srcEls.forEach((e) => mark(e, maps[i]));
      const rs = srcEls.map((e) => e.getBoundingClientRect());
      if (rs.every((r) => r.bottom < 90 || r.top > innerHeight - 90)) {
        float = document.createElement('div'); float.className = 'hl-float no-print'; float.setAttribute('aria-hidden', 'true');
        srcEls.forEach((e) => { const c = e.cloneNode(true); clear(c); float.appendChild(c); mark(c, maps[i]); });
        document.body.appendChild(float);
      }
    }
    blocks.forEach((b, i) => {
      if (!maps[i].size) return;
      b.classList.add('hl-link'); if (!b.hasAttribute('tabindex')) b.setAttribute('tabindex', '0');
      b.addEventListener('mouseenter', () => paint(i)); b.addEventListener('focus', () => paint(i));
      b.addEventListener('mouseleave', () => paint(pinned)); b.addEventListener('blur', () => paint(pinned));
      b.addEventListener('click', (e) => { if (e.target.closest('a,button,input')) return; pinned = pinned === i ? -1 : i; blocks.forEach((x, k) => x.classList.toggle('pinned', k === pinned)); paint(pinned); });
      b.addEventListener('keydown', (e) => { if (e.target === b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); b.click(); } });
    });
  }
  function wireSources() {
    document.querySelectorAll('article.ex').forEach((ex) => {
      const src = Array.from(ex.querySelectorAll(':scope > .ex-body > :not(button):not(.solution):not(p:not(.problem))'));
      linkSource(Array.from(ex.querySelectorAll('li.step')), src);
      const sol = ex.querySelector('.solution');
      if (sol && ex.querySelector('li.step.hl-link') && !sol.querySelector('.hl-hint')) sol.insertAdjacentHTML('afterbegin', '<p class="hl-hint no-print">👆 ชี้ (หรือแตะ) ที่ขั้นตอน เพื่อดูว่าตัวเลขในขั้นตอนนั้นมาจากข้อมูลตรงไหนของโจทย์</p>');
    });
    document.querySelectorAll('[data-practice]').forEach((box) => {
      const src = Array.from(box.querySelectorAll(':scope > :not(.answer-row):not(.btn-row):not(.feedback):not([data-sol]):not(.opts)'));
      const sol = box.querySelector('[data-sol]');
      if (sol) linkSource([sol], src);
    });
  }
  function dataOf(spec, item, key) {
    const k = spec[key];
    return k === 'data' ? item.data : item.data[k];
  }
  // วาดแผนภาพตามข้อกำหนดใน JSON  {type, use, use2, unit, leafUnit, labels}
  function visual(spec, item) {
    if (!spec) return '';
    let body = '', cap = '';
    if (spec.type === 'dotplot') {
      body = C.dotPlot(dataOf(spec, item, 'use'), { unit: spec.unit, marks: spec.marks });
    } else if (spec.type === 'stemleaf') {
      body = C.stemLeaf(dataOf(spec, item, 'use'), { leafUnit: spec.leafUnit, unit: spec.unit });
    } else if (spec.type === 'freqtable') {
      return C.freqTable(item.table, spec.cols);
    } else if (spec.type === 'histogram') {
      body = C.histogram(item.table, { cum: spec.cum, unit: spec.unit });
    } else if (spec.type === 'boxplot') {
      const sets = spec.sets ? spec.sets.map((k, i) => ({ label: spec.labels && spec.labels[i], data: item.data[k] })) : [{ label: spec.label, data: item.data }];
      body = C.boxPlot(sets, { unit: spec.unit, values: spec.values });
    } else if (spec.type === 'stemleaf2') {
      body = C.stemLeaf(dataOf(spec, item, 'use'), { data2: dataOf(spec, item, 'use2'), labels: spec.labels, leafUnit: spec.leafUnit });
    }
    return '<figure class="chart-fig">' + body + cap + '</figure>';
  }
  const sec = (id, num, title, inner) =>
    '<section class="lsec reveal" id="' + id + '"><div class="card"><h2><span class="num" aria-hidden="true">' + num + '</span>' + title + '</h2>' + inner + '</div></section>';

  /* ---------- บล็อกเนื้อหา ---------- */
  function block(b) {
    switch (b.type) {
      case 'h': return '<h3>' + esc(b.text) + '</h3>';
      case 'p': return '<p>' + b.text + '</p>';
      case 'list': {
        const tag = b.ordered ? 'ol' : 'ul';
        return '<' + tag + '>' + b.items.map((i) => '<li>' + i + '</li>').join('') + '</' + tag + '>';
      }
      case 'formula':
        return '<div class="formula-box"><div class="ft">📌 ' + esc(b.title) + '</div><div class="tex">$$' + b.tex + '$$</div>' +
          (b.legend ? '<dl>' + b.legend.map((r) => '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>').join('') + '</dl>' : '') + '</div>';
      case 'tip': return '<div class="callout tip"><span class="ic" aria-hidden="true">💡</span><div><b class="t">' + esc(b.title) + '</b>' + b.text + '</div></div>';
      case 'warn': return '<div class="callout warn"><span class="ic" aria-hidden="true">⚠️</span><div><b class="t">' + esc(b.title) + '</b>' + b.text + '</div></div>';
      case 'dotplot':
        return '<figure class="chart-fig">' + C.dotPlot(b.data, { unit: b.unit, marks: b.marks }) + (b.caption ? '<figcaption>' + esc(b.caption) + '</figcaption>' : '') + '</figure>';
      case 'stemleaf':
        return '<figure class="chart-fig">' + C.stemLeaf(b.data, { unit: b.unit, leafUnit: b.leafUnit }) + (b.caption ? '<figcaption>' + esc(b.caption) + '</figcaption>' : '') + '</figure>';
      case 'freqtable': return '<figure class="chart-fig">' + C.freqTable(b.table, b.cols) + (b.caption ? '<figcaption>' + esc(b.caption) + '</figcaption>' : '') + '</figure>';
      case 'histogram':
        return '<figure class="chart-fig">' + C.histogram(b.table, { cum: b.cum, unit: b.unit }) + (b.caption ? '<figcaption>' + esc(b.caption) + '</figcaption>' : '') + '</figure>';
      case 'boxplot':
        return '<figure class="chart-fig">' + C.boxPlot(b.series, { unit: b.unit, values: b.values }) + (b.caption ? '<figcaption>' + esc(b.caption) + '</figcaption>' : '') + '</figure>';
      case 'boxplayground':
        return '<div class="play card" style="box-shadow:none"><label for="bx-in"><b>พิมพ์ข้อมูลเป็นตัวเลข</b> แล้วดูค่าสถิติห้าตัวและแผนภาพกล่อง</label>' +
          '<textarea id="bx-in" rows="2" inputmode="decimal">' + esc(b.default || '') + '</textarea><div class="msg" id="bx-msg" role="status"></div><div id="bx-out"></div></div>';
      case 'table':
        return '<div style="overflow-x:auto"><table class="data-table"><thead><tr>' + b.head.map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' +
          b.rows.map((r) => '<tr>' + r.map((c) => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
      case 'playground':
        return '<div class="play card" style="box-shadow:none"><label for="play-in"><b>พิมพ์ข้อมูลเป็นตัวเลข คั่นด้วยเว้นวรรคหรือจุลภาค</b> แล้วดูแผนภาพเปลี่ยนทันที</label>' +
          '<textarea id="play-in" rows="2" inputmode="decimal">' + esc(b.default || '') + '</textarea><div class="msg" id="play-msg" role="status"></div>' +
          '<div id="play-out"></div></div>';
      default: return '';
    }
  }

  /* ---------- ตัวอย่างโจทย์ ---------- */
  function example(ex, i) {
    const steps = ex.steps.map((s, k) =>
      '<li class="step"><span class="sn">ขั้นที่ ' + (k + 1) + '</span><div><p><b>' + esc(s.t) + '</b></p><p>' + fill(s.body, ex) + '</p>' +
      (s.visual ? visual(s.visual, ex) : '') + '<p class="why">💭 ทำไมต้องทำขั้นนี้: ' + s.why + '</p><button class="conf-btn no-print" type="button" aria-pressed="false" data-conf="' + ex.id + '|' + (k + 1) + '" data-title="' + esc(s.t) + '">🙋 ไม่เข้าใจขั้นนี้</button></div></li>').join('');
    return '<article class="ex"><div class="ex-head"><span class="lvl ' + ex.levelClass + '">' + esc(ex.level) + '</span><h3>ตัวอย่างที่ ' + (i + 1) + ' · ' + esc(ex.title) + '</h3></div>' +
      '<div class="ex-body"><p class="problem">' + fill(ex.problem, ex) + '</p>' +
      (ex.problemVisual ? visual(ex.problemVisual, ex) : '') + '<p style="color:var(--muted);font-size:.93rem;margin:6px 0">ลองคิดเองบนกระดาษก่อน แล้วค่อยกดดูวิธีทำ 😉</p>' +
      '<button class="btn btn-ghost btn-sm reveal-btn" type="button" aria-expanded="false" aria-controls="sol-' + ex.id + '">👀 ดูวิธีทำและเฉลย</button>' +
      '<div class="solution" id="sol-' + ex.id + '" hidden><ol class="steps">' + steps + '</ol>' +
      '<div class="answer-box">✅ ตอบ: ' + esc(ex.answer) + '</div>' +
      '<div class="check-box">🔎 ตรวจสอบความสมเหตุสมผล: ' + ex.check + '</div>' +
      '<div class="callout warn"><span class="ic" aria-hidden="true">⚠️</span><div><b class="t">ข้อควรระวัง / ความเข้าใจคลาดเคลื่อนที่พบบ่อย</b>' + ex.pitfall + '</div></div></div></div></article>';
  }

  /* ---------- ลองทำเอง ---------- */
  function practice(p, i) {
    let input;
    if (p.type === 'choice') {
      input = '<fieldset class="opts" aria-label="ตัวเลือกข้อ ' + (i + 1) + '">' + p.choices.map((c, k) =>
        '<label class="opt"><input type="radio" name="' + p.id + '" value="' + k + '"><span>' + esc(c) + '</span></label>').join('') + '</fieldset>';
    } else {
      input = '<div class="answer-row"><input type="text" inputmode="decimal" autocomplete="off" aria-label="คำตอบข้อ ' + (i + 1) + '" id="in-' + p.id + '">' +
        (p.unit ? '<span>' + esc(p.unit) + '</span>' : '') + '</div>';
    }
    return '<div class="qa" data-practice="' + p.id + '"><div class="q"><span class="qn">ข้อ ' + (i + 1) + '</span>' + fill(p.q, p) + '</div>' +
      (p.problemVisual ? visual(p.problemVisual, p) : '') + input +
      '<div class="btn-row"><button class="btn btn-primary btn-sm" type="button" data-act="check">ตรวจคำตอบ</button>' +
      (p.hints ? '<button class="btn btn-ghost btn-sm" type="button" data-act="hint">💡 ขอคำใบ้</button>' : '') +
      '<button class="sol-link" type="button" data-act="sol" aria-expanded="false">ดูเฉลยวิธีคิด</button></div>' +
      (p.hints ? '<ol class="hint-list" aria-live="polite" hidden></ol>' : '') +
      '<div class="feedback" hidden role="status"></div><div class="callout tip" data-sol hidden><span class="ic" aria-hidden="true">📝</span><div><b class="t">เฉลย</b>' + p.solution + '</div></div></div>';
  }
  // จดข้อที่ทำผิดไว้ให้หน้า "ทบทวน" (review.html): ผิด → ค้างทบทวน, ตอบถูกภายหลัง → เคลียร์
  function logMiss(id, kind, no, ok) {
    const m = DS.Store.get('misses', {}), old = m[id];
    if (ok && !old) return;
    const e = old || { kind: kind, lesson: no, n: 0, cleared: true };
    if (ok) e.cleared = true; else { e.n++; e.cleared = false; e.t = Date.now(); }
    m[id] = e; DS.Store.set('misses', m);
  }
  // แปลงคำตอบที่นักเรียนพิมพ์เป็นตัวเลข (รองรับเลขไทย, เครื่องหมาย , และช่องว่าง)
  function toNumber(s) {
    const t = s.replace(/[๐-๙]/g, (d) => String('๐๑๒๓๔๕๖๗๘๙'.indexOf(d))).replace(/[,\s%]/g, '');
    return t === '' ? NaN : Number(t);
  }

  /* ---------- เช็กความเข้าใจ ---------- */
  function quizItem(q, i) {
    return '<div class="qa" data-quiz="' + q.id + '"><div class="q"><span class="qn">ข้อ ' + (i + 1) + '</span>' + esc(q.q) + '</div>' +
      '<fieldset class="opts" aria-label="ตัวเลือกข้อ ' + (i + 1) + '">' + q.choices.map((c, k) =>
        '<label class="opt"><input type="radio" name="' + q.id + '" value="' + k + '"><span>' + esc(c) + '</span></label>').join('') + '</fieldset>' +
      '<div class="feedback" hidden role="status"></div></div>';
  }

  /* ---------- สร้างหน้า ---------- */
  function build(data, L) {
    const no = L.no, idx = data.lessons.findIndex((x) => x.no === no);
    const prev = data.lessons[idx - 1], next = data.lessons[idx + 1];
    const parts = [];
    parts.push(sec('sec-obj', 1, 'จุดประสงค์การเรียนรู้', '<ul class="objectives">' + L.objectives.map((o) => '<li>' + esc(o) + '</li>').join('') + '</ul>'));
    parts.push(sec('sec-warm', 2, 'ชวนคิดก่อนเรียน',
      '<div class="callout think"><span class="ic" aria-hidden="true">🤔</span><div><p>' + esc(L.warmup.text) + '</p>' +
      (L.warmup.data ? '<p><span class="databox">' + L.warmup.data.join(', ') + '</span></p>' : '') + '<ol>' + L.warmup.questions.map((q) => '<li>' + esc(q) + '</li>').join('') + '</ol></div></div>' +
      '<button class="btn btn-ghost btn-sm" type="button" id="warm-btn" aria-expanded="false" aria-controls="warm-hint">💬 ดูแนวคิดจากครู</button>' +
      '<div class="callout tip" id="warm-hint" hidden><span class="ic" aria-hidden="true">💡</span><div>' + esc(L.warmup.hint) + '</div></div>'));
    parts.push(sec('sec-concept', 3, 'เนื้อหาและสูตร', L.concept.map(block).join('')));
    parts.push(sec('sec-ex', 4, 'ตัวอย่างโจทย์ ' + L.examples.length + ' ข้อ (ง่าย → ท้าทาย → สถานการณ์จริง)', L.examples.map(example).join('')));
    parts.push(sec('sec-prac', 5, 'ลองทำเอง', '<p>พิมพ์คำตอบเป็นตัวเลขหรือเลือกตัวเลือก แล้วกด "ตรวจคำตอบ" ระบบตรวจให้ทันที ถ้ายังไม่แน่ใจ กด "ดูเฉลยวิธีคิด" ได้เลย</p>' +
      L.practice.map(practice).join('') + '<p id="prac-score" aria-live="polite"></p>'));
    if (window.Drills && window.Drills.BY_LESSON[no]) parts.push(sec('sec-drill', '⚡', 'ฝึกเพิ่ม · โจทย์สุ่มใหม่ไม่จำกัด', '<div id="drill-root"></div>'));
    parts.push(sec('sec-sum', 6, 'สรุปท้ายคาบ (Cheat Sheet)', '<ul class="summary-list">' + L.summary.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul>'));
    parts.push(sec('sec-quiz', 7, 'เช็กความเข้าใจ', '<p>เลือกคำตอบ ระบบจะบอกผลทันที ถ้าตอบผิดจะมีคำอธิบายให้อ่าน</p>' + L.quiz.map(quizItem).join('') +
      '<p id="quiz-score" aria-live="polite"></p><button class="btn btn-ghost btn-sm" type="button" id="quiz-reset" hidden>🔄 ทำใหม่</button>'));

    const navBtn = (l, dir) => !l ? '<span></span>' : l.status === 'ready'
      ? '<a class="btn btn-ghost" href="' + DS.pad(l.no).replace(/^/, 'lesson-') + '.html">' + (dir < 0 ? '← คาบที่ ' + l.no + ' ก่อนหน้า' : 'คาบที่ ' + l.no + ' ถัดไป →') + '</a>'
      : '<span class="btn btn-ghost" aria-disabled="true">' + (dir < 0 ? '← คาบก่อนหน้า' : 'คาบที่ ' + l.no + ' (เร็ว ๆ นี้) →') + '</span>';
    parts.push('<div class="lesson-nav reveal">' + navBtn(prev, -1) +
      '<button class="btn btn-primary done-btn" type="button" id="done-btn"></button>' + navBtn(next, 1) + '</div>');

    const toc0 = [['sec-obj', 'จุดประสงค์'], ['sec-warm', 'ชวนคิด'], ['sec-concept', 'เนื้อหา'], ['sec-ex', 'ตัวอย่าง'], ['sec-prac', 'ลองทำเอง'], ['sec-drill', 'ฝึกเพิ่ม'], ['sec-sum', 'สรุป'], ['sec-quiz', 'เช็กความเข้าใจ']];
    const toc = toc0.filter((t) => t[0] !== 'sec-drill' || (window.Drills && window.Drills.BY_LESSON[no]));
    const root = document.getElementById('lesson-root');
    document.title = 'คาบที่ ' + no + ' ' + DS.plainTitle(L.title) + ' | ' + data.meta.siteName;
    root.innerHTML =
      '<div class="lesson-hero" data-emoji="' + L.emoji + '"><div class="container">' +
      '<div class="crumbs"><a href="../index.html">หน้าแรก</a> › <a href="../index.html#path">บทเรียน</a> › คาบที่ ' + no + '</div>' +
      '<span class="chip-no">คาบที่ ' + no + ' จาก ' + data.lessons.length + '</span><h1>' + DS.fmtTitle(L.title) + '</h1><p>' + esc(L.intro || L.goal) + '</p></div></div>' +
      '<div class="container"><nav class="toc" aria-label="สารบัญบทเรียน">' + toc.map((t) => '<a href="#' + t[0] + '">' + t[1] + '</a>').join('') + '</nav>' +
      '<div class="lesson-body">' + parts.join('') + '</div></div>';
  }

  /* ---------- พฤติกรรมโต้ตอบ ---------- */
  function wire(data, L) {
    const no = L.no;
    DS.Progress.update(no, { visited: true });

    // ชวนคิด: เปิด/ปิดแนวคิดจากครู
    const wb = document.getElementById('warm-btn'), wh = document.getElementById('warm-hint');
    wb.addEventListener('click', () => { wh.hidden = !wh.hidden; wb.setAttribute('aria-expanded', String(!wh.hidden)); });

    // ปุ่มเปิด/ปิดเฉลยตัวอย่าง
    document.querySelectorAll('.reveal-btn').forEach((b) => b.addEventListener('click', () => {
      const s = document.getElementById(b.getAttribute('aria-controls'));
      s.hidden = !s.hidden;
      b.setAttribute('aria-expanded', String(!s.hidden));
      b.textContent = s.hidden ? '👀 ดูวิธีทำและเฉลย' : '🙈 ซ่อนเฉลย';
    }));

    // ปุ่ม "ไม่เข้าใจขั้นนี้": จดในเครื่อง + ส่งให้ครูแบบไม่ระบุชื่อ (ครูเห็นว่าขั้นไหนมีคนติดมากสุด)
    const cf = DS.Store.get('confused', {});
    document.querySelectorAll('.conf-btn').forEach((b) => {
      const key = no + '|' + b.dataset.conf;
      const paintC = () => { const on = !!cf[key]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? '🙋 บอกครูแล้ว (กดเพื่อยกเลิก)' : '🙋 ไม่เข้าใจขั้นนี้'; };
      paintC();
      b.addEventListener('click', () => {
        const pr = b.dataset.conf.split('|');
        if (cf[key]) delete cf[key]; else cf[key] = { lesson: no, ex: pr[0], step: Number(pr[1]), title: b.dataset.title, t: Date.now() };
        DS.Store.set('confused', cf); paintC();
        if (window.Tracker) window.Tracker.post('confused', { lesson: no, ex: pr[0], step: Number(pr[1]), title: b.dataset.title, flag: cf[key] ? 1 : 0 }, true);
        DS.toast(cf[key] ? 'บอกครูแล้ว (ไม่ระบุชื่อ) ครูจะเห็นว่าขั้นนี้มีคนติด' : 'ยกเลิกแล้ว');
      });
    });

    // ลองทำเอง
    const solved = DS.Progress.get(no).practice || {};
    const updScore = () => {
      const n = Object.keys(solved).filter((k) => solved[k]).length;
      document.getElementById('prac-score').innerHTML = '<span class="score-pill">ทำถูกแล้ว ' + n + ' / ' + L.practice.length + ' ข้อ</span>';
      DS.Progress.update(no, { practice: solved });
      if (window.Tracker && updScore.ready) window.Tracker.event(no);
    };
    updScore();
    updScore.ready = true;
    document.querySelectorAll('[data-practice]').forEach((box) => {
      const p = L.practice.find((x) => x.id === box.dataset.practice), fb = box.querySelector('.feedback');
      const show = (ok, msg) => { fb.hidden = false; fb.className = 'feedback ' + (ok ? 'ok' : 'no'); fb.innerHTML = msg; };
      box.querySelector('[data-act="check"]').addEventListener('click', () => {
        let ok, given;
        if (p.type === 'choice') {
          const c = box.querySelector('input:checked');
          if (!c) return show(false, 'เลือกคำตอบก่อนนะ');
          given = Number(c.value);
          ok = given === p.correct;
        } else {
          given = toNumber(box.querySelector('input[type=text]').value);
          if (isNaN(given)) return show(false, 'พิมพ์คำตอบเป็นตัวเลขก่อนนะ');
          ok = Math.abs(given - p.answer) <= (p.tol || 1e-6);
        }
        solved[p.id] = solved[p.id] || ok;
        logMiss(p.id, 'practice', no, ok);
        const note = !ok && DS.wrongNote ? DS.wrongNote(p, given) : '';
        const retry = p.hints ? '🤔 ยังไม่ใช่ ลองคิดอีกรอบ หรือกด "ขอคำใบ้"' : '🤔 ยังไม่ใช่ ลองทบทวนวิธีทำแล้วคิดอีกรอบ หรือกด "ดูเฉลยวิธีคิด"';
        show(ok, ok ? '🎉 ถูกต้อง! เก่งมาก' : note ? '🔍 ' + esc(note) : retry);
        updScore();
      });
      // คำใบ้ทีละระดับ: แนวคิด → วิธีดู → ขั้นตอน (ไม่บอกคำตอบ เฉลยเต็มอยู่ที่ "ดูเฉลยวิธีคิด")
      const hb = box.querySelector('[data-act="hint"]');
      if (hb) {
        const list = box.querySelector('.hint-list'), names = ['แนวคิด', 'วิธีดู', 'ขั้นตอน'];
        let shown = 0;
        hb.addEventListener('click', () => {
          if (shown >= p.hints.length) return;
          list.hidden = false;
          list.insertAdjacentHTML('beforeend', '<li><b>คำใบ้ ' + (shown + 1) + ' · ' + (names[shown] || '') + '</b> ' + esc(p.hints[shown]) + '</li>');
          shown++;
          if (shown < p.hints.length) hb.textContent = '💡 คำใบ้ถัดไป (' + shown + '/' + p.hints.length + ')';
          else { hb.textContent = '💡 คำใบ้ครบแล้ว'; hb.disabled = true; }
        });
      }
      const sb = box.querySelector('[data-act="sol"]'), sv = box.querySelector('[data-sol]');
      sb.addEventListener('click', () => { sv.hidden = !sv.hidden; sb.setAttribute('aria-expanded', String(!sv.hidden)); sb.textContent = sv.hidden ? 'ดูเฉลยวิธีคิด' : 'ซ่อนเฉลย'; });
      box.querySelector('input[type=text]') && box.querySelector('input[type=text]').addEventListener('keydown', (e) => { if (e.key === 'Enter') box.querySelector('[data-act="check"]').click(); });
    });

    // เช็กความเข้าใจ: ตรวจทันทีเมื่อเลือก (นับคะแนนจากการตอบครั้งแรกของแต่ละข้อ)
    let first = {};
    const qScore = () => {
      const n = Object.keys(first).length;
      const right = Object.values(first).filter(Boolean).length;
      document.getElementById('quiz-score').innerHTML = '<span class="score-pill">คะแนนเช็กความเข้าใจ ' + right + ' / ' + L.quiz.length + '</span>';
      if (n === L.quiz.length) { DS.Progress.update(no, { quiz: { score: right, total: L.quiz.length } }); document.getElementById('quiz-reset').hidden = false; if (window.Tracker) window.Tracker.event(no); }
    };
    document.querySelectorAll('[data-quiz]').forEach((box) => {
      const q = L.quiz.find((x) => x.id === box.dataset.quiz), fb = box.querySelector('.feedback');
      box.querySelectorAll('input').forEach((inp) => inp.addEventListener('change', () => {
        const pick = Number(inp.value), ok = pick === q.correct;
        if (!(q.id in first)) first[q.id] = ok;
        logMiss(q.id, 'quiz', no, ok);
        box.querySelectorAll('.opt').forEach((o, k) => {
          o.classList.remove('right', 'wrong');
          if (k === pick) o.classList.add(ok ? 'right' : 'wrong');
        });
        fb.hidden = false; fb.className = 'feedback ' + (ok ? 'ok' : 'no');
        const note = !ok && DS.wrongNote ? DS.wrongNote(q, pick) : '';
        fb.innerHTML = ok ? '🎉 ถูกต้อง! ' + esc(q.explain) : '❌ ยังไม่ถูก ลองเลือกใหม่ได้ <br>' + (note ? '🔍 ' + esc(note) : esc(q.explain));
        qScore();
      }));
    });
    document.getElementById('quiz-reset').addEventListener('click', () => {
      first = {};
      document.querySelectorAll('[data-quiz]').forEach((box) => {
        box.querySelectorAll('input').forEach((i) => { i.checked = false; });
        box.querySelectorAll('.opt').forEach((o) => o.classList.remove('right', 'wrong'));
        box.querySelector('.feedback').hidden = true;
      });
      document.getElementById('quiz-score').textContent = '';
      document.getElementById('quiz-reset').hidden = true;
    });

    // ปุ่มทำเครื่องหมายเรียนจบคาบ
    const db = document.getElementById('done-btn');
    const paint = () => {
      const d = DS.Progress.get(no).done;
      db.classList.toggle('is-done', !!d);
      db.textContent = d ? '✅ เรียนจบคาบนี้แล้ว (กดเพื่อยกเลิก)' : '☑️ ทำเครื่องหมายว่าเรียนจบคาบนี้แล้ว';
      db.setAttribute('aria-pressed', String(!!d));
    };
    paint();
    db.addEventListener('click', () => {
      const d = !DS.Progress.get(no).done;
      DS.Progress.update(no, { done: d });
      paint();
      if (d) DS.confetti(db);
      if (window.Tracker) window.Tracker.event(no);
      DS.toast(d ? '🎉 บันทึกแล้ว เก่งมาก! คาบที่ ' + no + ' เสร็จสมบูรณ์' : 'ยกเลิกการทำเครื่องหมายแล้ว');
    });

    // ลองพิมพ์ข้อมูลเอง
    const pin = document.getElementById('play-in');
    if (pin) {
      const out = document.getElementById('play-out'), msg = document.getElementById('play-msg');
      const draw = () => {
        const vals = C.parseNumbers(pin.value);
        if (!vals || !vals.length) { msg.textContent = 'พิมพ์เฉพาะตัวเลข คั่นด้วยเว้นวรรคหรือจุลภาค'; out.innerHTML = ''; return; }
        if (vals.some((v) => v < 0)) { msg.textContent = 'ตัวอย่างนี้รองรับเฉพาะค่าที่ไม่ติดลบ'; out.innerHTML = ''; return; }
        if (vals.length > 200) { msg.textContent = 'ข้อมูลมากเกิน 200 ค่า ลองใช้เครื่องมือสร้างกราฟหรือฮิสโทแกรมแทน'; return; }
        msg.textContent = '';
        const intAll = vals.every((v) => Number.isInteger(v));
        const dec = vals.some((v) => !Number.isInteger(v));
        const range = Math.max.apply(null, vals) - Math.min.apply(null, vals);
        let html = '<h3>แผนภาพจุด</h3>';
        html += intAll && range <= 60 ? '<figure class="chart-fig">' + C.dotPlot(vals) + '</figure>'
          : '<p class="msg">แผนภาพจุดในที่นี้ใช้กับจำนวนเต็มที่ช่วงไม่เกิน 60 หน่วย ข้อมูลชุดนี้ดูแผนภาพต้น-ใบจะเหมาะกว่า</p>';
        html += '<h3>แผนภาพต้น-ใบ</h3><figure class="chart-fig">' + C.stemLeaf(vals, { leafUnit: dec ? 0.1 : 1 }) + '</figure>';
        out.innerHTML = html;
      };
      pin.addEventListener('input', draw);
      draw();
    }
  }

  function wireBox() {
    const bin = document.getElementById('bx-in');
    if (!bin) return;
    const out = document.getElementById('bx-out'), msg = document.getElementById('bx-msg');
    const draw = () => {
      const vals = C.parseNumbers(bin.value);
      if (!vals || vals.length < 2) { msg.textContent = 'พิมพ์ตัวเลขอย่างน้อย 2 ค่า คั่นด้วยเว้นวรรคหรือจุลภาค'; out.innerHTML = ''; return; }
      if (vals.length > 300) { msg.textContent = 'ข้อมูลมากเกิน 300 ค่า'; return; }
      msg.textContent = '';
      const f = C.fiveNum(vals);
      out.innerHTML = '<figure class="chart-fig">' + C.boxPlot([{ data: vals }], { values: true }) + '</figure>' +
        '<table class="data-table"><tbody><tr><th>n</th><th>Min</th><th>Q1</th><th>Q2</th><th>Q3</th><th>Max</th><th>IQR</th><th>ขอบเขตล่าง</th><th>ขอบเขตบน</th></tr><tr><td>' + f.n + '</td><td>' + f.min + '</td><td>' + f.q1 + '</td><td>' + f.q2 + '</td><td>' + f.q3 + '</td><td>' + f.max + '</td><td>' + f.iqr + '</td><td>' + f.loFence + '</td><td>' + f.hiFence + '</td></tr></tbody></table>' +
        '<p>ค่าผิดปกติ: ' + (f.outliers.length ? '<b>' + f.outliers.join(', ') + '</b>' : 'ไม่มี') + '</p>';
      out.querySelector('.chart-fig').classList.add('go');
    };
    bin.addEventListener('input', draw); draw();
  }

  document.addEventListener('ds:ready', (e) => {
    const data = e.detail, no = Number(document.body.dataset.lesson);
    const L = data.lessons.find((x) => x.no === no);
    if (!L || L.status !== 'ready') {
      document.getElementById('lesson-root').innerHTML = '<div class="container load-error">คาบนี้ยังไม่เปิดให้เรียน</div>';
      return;
    }
    build(data, L);
    wireSources();
    wire(data, L);
    wireBox();
    DS.renderMath(document.getElementById('lesson-root'));
    DS.observeReveal(document.getElementById('lesson-root'));
  });
})();
