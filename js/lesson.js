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
     ไม่จับคู่จาก "เลขที่เหมือนกัน" (เช่น ÷ 4 ต้องไม่ไฮไลต์เลข 4 ทุกตัว) แต่ระบุที่มาเป็นรายช่อง:
     step.hl / practice.solHl = [[แถว | [แถว..] | '*' | 'tot', คอลัมน์, ป้ายกำกับ ('' = ไฮไลต์อ่อน), 'ข้อความที่ครอบเลขด้วย ⟦ ⟧', …]]
     (ข้อมูลดิบ: ['d', [ค่า..], ป้าย, …]) · ขั้นที่ไม่ได้ระบุ จะไฮไลต์เฉพาะเมื่อข้อความเรียงค่าจากข้อมูลดิบต่อกันตั้งแต่ 3 ค่า
     ชี้/โฟกัส/แตะขั้นตอน → ไฮไลต์ · แตะซ้ำเพื่อปักหมุด · ถ้าตารางอยู่นอกจอจะมีสำเนาลอยด้านบน */
  const PAL = ['#3b82f6', '#f59e0b', '#22c55e', '#a855f7', '#ec4899', '#14b8a6', '#ef4444'];
  const COL_ORDER = ['limit', 'boundary', 'mid', 'f', 'cum', 'fx', 'fx2'];
  const TAG_COLOR = { L: '#3b82f6', I: '#14b8a6', F: '#f59e0b', f: '#22c55e', N: '#a855f7', n: '#a855f7', x: '#ec4899', 'Σ': '#ef4444' };
  const tagColor = (tag) => (!tag ? '#0ea5e9' : tag === 'fx' ? '#ef4444' : TAG_COLOR[tag[0]] || '#ec4899');
  // ระบายสีเลขในข้อความเฉลยตรงตำแหน่งที่ระบุ (ในสูตรใช้ \textcolor) ต้องเรียกก่อนเรนเดอร์สูตร
  function markText(text, refs) {
    const marks = [];
    (refs || []).forEach((ref) => {
      ref.slice(3).forEach((find) => {
        const at = text.indexOf(find.replace(/[⟦⟧]/g, ''));
        if (at < 0) return;
        const re = /⟦([^⟦⟧]+)⟧/g;
        let m, off = 0;
        while ((m = re.exec(find))) { const s = at + m.index - off; off += 2; marks.push({ s: s, e: s + m[1].length, c: tagColor(ref[2]) }); }
      });
    });
    marks.sort((a, b) => b.s - a.s).forEach((k) => {
      const seg = text.slice(k.s, k.e), inMath = (text.slice(0, k.s).split('$').length - 1) % 2 === 1;
      text = text.slice(0, k.s) + (inMath ? '\\textcolor{' + k.c + '}{' + seg + '}' : '<span class="hlt hl-src" style="--c:' + k.c + '">' + seg + '</span>') + text.slice(k.e);
    });
    return text;
  }
  // ตารางที่ใช้คำนวณ: แสดงเมื่อไม่มีตารางใดบนหน้าที่มีคอลัมน์ครบ (เช่น ความถี่สะสม ขอบชั้น)
  function workTable(item, refs, shown) {
    if (!item.table) return '';
    const need = COL_ORDER.filter((c) => refs.some((r) => r[0] !== 'd' && r[1] === c));
    if (!need.length || shown.some((cols) => need.every((c) => cols.includes(c)))) return '';
    const base = item.tableCols || ['limit', 'f'];
    return '<div class="hl-work"><p class="hl-work-t">📋 ตารางที่ใช้คำนวณ</p>' + C.freqTable(item.table, COL_ORDER.filter((c) => need.includes(c) || base.includes(c))) + '</div>';
  }
  const dataCells = (root) => Array.from(root.querySelectorAll('.dv'));
  const valueOf = (el) => parseFloat(el.textContent.replace(/,/g, ''));
  // ขั้นที่ไม่ได้ระบุที่มา: หาเฉพาะ "ชุดค่าจากข้อมูลที่เขียนเรียงกัน" เช่น 2 + 4 + 4 + 5 หรือ 6, 8, 9, 7
  const RUNRE = /\d+(?:\.\d+)?(?:(?:\s*\+\s*|,\s+)\d+(?:\.\d+)?){2,}/g;
  function tagRuns(block, values) {
    const groups = [];
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT), nodes = [];
    while (walker.nextNode()) { const n = walker.currentNode; if (!n.parentElement.closest('.sn, svg, figure, table, .databox, .answer-box, .hl-work')) nodes.push(n); }
    nodes.forEach((tn) => {
      const frag = document.createDocumentFragment();
      let changed = false;
      tn.nodeValue.split(/(\$\$?[^$]+\$\$?)/).forEach((seg) => {
        let last = 0, m;
        RUNRE.lastIndex = 0;
        while (!/^\$/.test(seg) && (m = RUNRE.exec(seg))) {
          const left = values.slice(), picks = [];
          const all = m[0].split(/[+,\s]+/).every((x) => { const k = left.indexOf(parseFloat(x)); if (k < 0) return false; left[k] = null; picks.push(k); return true; });
          if (!all) continue;
          const color = PAL[groups.length % PAL.length];
          groups.push({ picks: picks, color: color });
          frag.appendChild(document.createTextNode(seg.slice(last, m.index)));
          const sp = document.createElement('span'); sp.className = 'hlt'; sp.style.setProperty('--c', color); sp.textContent = m[0];
          frag.appendChild(sp); last = m.index + m[0].length; changed = true;
        }
        frag.appendChild(document.createTextNode(seg.slice(last)));
      });
      if (changed) tn.parentNode.replaceChild(frag, tn);
    });
    return groups;
  }
  const clearMarks = (root) => root.querySelectorAll('.hl-cell').forEach((e) => { e.classList.remove('hl-cell', 'hl-soft'); e.removeAttribute('data-tag'); e.style.removeProperty('--c'); e.style.removeProperty('--c2'); });
  function setCell(el, color, tag) {
    const on = el.classList.contains('hl-cell'), soft = el.classList.contains('hl-soft');
    if (!tag) { if (!on) { el.classList.add('hl-cell', 'hl-soft'); el.style.setProperty('--c', color); } return; }
    if (on && !soft) {                                   // ช่องเดียวใช้สองบทบาท (เช่น L และ I) → เส้นประสีที่สอง + ป้ายต่อกัน
      const old = el.getAttribute('data-tag') || '';
      if (old !== tag && !old.split(' + ').includes(tag)) { el.style.setProperty('--c2', color); el.setAttribute('data-tag', old + ' + ' + tag); }
      return;
    }
    el.classList.remove('hl-soft'); el.classList.add('hl-cell'); el.style.setProperty('--c', color); el.setAttribute('data-tag', tag);
  }
  // spec = { refs: [...] } (ระบุที่มาเอง) หรือ { runs: [...] }
  function markSources(root, spec) {
    if (spec.runs) {
      const cells = dataCells(root);
      spec.runs.forEach((g) => g.picks.forEach((k) => { if (cells[k]) setCell(cells[k], g.color, ''); }));
      return;
    }
    spec.refs.forEach((ref) => {
      const rows = ref[0], col = ref[1], tag = ref[2], color = tagColor(tag);
      if (rows === 'd') {
        col.forEach((v) => { const el = dataCells(root).find((c) => valueOf(c) === v); if (el) setCell(el, color, ''); });
        return;
      }
      const sel = rows === '*' ? ['td[data-c="' + col + '"]:not([data-r="tot"])'] : [].concat(rows).map((r) => 'td[data-r="' + r + '"][data-c="' + col + '"]');
      sel.forEach((q) => root.querySelectorAll(q).forEach((el) => setCell(el, color, tag)));
    });
  }
  // sources() = กล่องที่มีตัวเลขต้นทาง (ตารางหรือชุดข้อมูล) ของโจทย์ข้อนั้น
  function linkBlocks(scope, blocks, specs, sources) {
    let pinned = -1, float = null;
    function paint(i) {
      clearMarks(scope); if (float) { float.remove(); float = null; }
      blocks.forEach((b, k) => b.classList.toggle('hl-on', k === i));
      if (i < 0 || !specs[i]) return;
      markSources(scope, specs[i]);
      const boxes = sources().filter((e) => e.querySelector('.hl-cell') && e.offsetParent);
      const seen = boxes.some((e) => { const r = e.getBoundingClientRect(); return r.bottom > 90 && r.top < innerHeight - 90; });
      if (boxes.length && !seen) {
        const best = boxes.reduce((a, b) => (b.querySelectorAll('.hl-cell').length > a.querySelectorAll('.hl-cell').length ? b : a));
        float = document.createElement('div'); float.className = 'hl-float no-print'; float.setAttribute('aria-hidden', 'true');
        float.appendChild(best.cloneNode(true));          // สำเนาติดไฮไลต์มาด้วยแล้ว
        document.body.appendChild(float);
      }
    }
    blocks.forEach((b, i) => {
      if (!specs[i]) return;
      b.classList.add('hl-link'); if (!b.hasAttribute('tabindex')) b.setAttribute('tabindex', '0');
      b.addEventListener('mouseenter', () => paint(i)); b.addEventListener('focus', () => paint(i));
      b.addEventListener('mouseleave', () => paint(pinned)); b.addEventListener('blur', () => paint(pinned));
      b.addEventListener('click', (e) => { if (e.target.closest('a,button,input')) return; pinned = pinned === i ? -1 : i; blocks.forEach((x, k) => x.classList.toggle('pinned', k === pinned)); paint(pinned); });
      b.addEventListener('keydown', (e) => { if (e.target === b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); b.click(); } });
    });
  }
  function specFor(block, refs, scope) {
    if (refs) return refs.length ? { refs: refs } : null;
    const values = dataCells(scope).filter((c) => !c.closest('li.step, [data-sol]')).map(valueOf);
    if (values.length < 3) return null;
    const runs = tagRuns(block, values);
    return runs.length ? { runs: runs } : null;
  }
  // กล่องต้นทาง: ทุกตาราง และย่อหน้า/หัวคำถามที่มีชุดข้อมูล
  const sourceBoxes = (scope) => () => Array.from(scope.querySelectorAll('table.data-table, .problem, .q')).filter((e) => e.matches('table') || e.querySelector('.databox'));
  function wireSources(L) {
    document.querySelectorAll('article.ex').forEach((ex, n) => {
      const item = L.examples[n], steps = Array.from(ex.querySelectorAll('li.step'));
      linkBlocks(ex, steps, steps.map((s, k) => specFor(s, item.steps[k].hl, ex)), sourceBoxes(ex));
      const sol = ex.querySelector('.solution');
      if (sol && ex.querySelector('li.step.hl-link') && !sol.querySelector('.hl-hint')) sol.insertAdjacentHTML('afterbegin', '<p class="hl-hint no-print">👆 ชี้ (หรือแตะ) ที่ขั้นตอน เพื่อดูว่าตัวเลขในขั้นตอนนั้นมาจากช่องไหนของตารางหรือข้อมูล</p>');
    });
    document.querySelectorAll('[data-practice]').forEach((box) => {
      const item = L.practice.find((x) => x.id === box.dataset.practice), sol = box.querySelector('[data-sol]');
      if (sol) linkBlocks(box, [sol], [specFor(sol, item.solHl, box)], sourceBoxes(box));
    });
  }
  function dataOf(spec, item, key) {
    const k = spec[key];
    return k === 'data' ? item.data : item.data[k];
  }
  // แผนภูมิข้อมูลเชิงคุณภาพ: ข้อมูลอยู่ในตัวข้อกำหนดเอง {type, items:[[ชื่อ, จำนวน]], ...}
  function categoryChart(b) {
    const body = b.type === 'pie' ? C.pieChart(b.items, { show: b.show, unit: b.unit }) : b.type === 'bar' ? C.barChart(b.items, b) : C.pictograph(b.items, { per: b.per, unit: b.unit, icon: b.icon, counts: b.counts });
    return '<figure class="chart-fig">' + (b.title ? '<div class="chart-title">' + esc(b.title) + '</div>' : '') + body + (b.caption ? '<figcaption>' + esc(b.caption) + '</figcaption>' : '') + '</figure>';
  }
  // วาดแผนภาพตามข้อกำหนดใน JSON  {type, use, use2, unit, leafUnit, labels}
  function visual(spec, item) {
    if (!spec) return '';
    if (Array.isArray(spec)) return spec.map((x) => visual(x, item)).join('');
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
    } else if (spec.type === 'func') {
      return '<figure class="chart-fig">' + (spec.title ? '<div class="chart-title">' + esc(spec.title) + '</div>' : '') + C.funcPlot(spec) + (spec.caption ? '<figcaption>' + esc(spec.caption) + '</figcaption>' : '') + '</figure>';
    } else if (spec.type === 'seq') {
      return '<figure class="chart-fig">' + (spec.title ? '<div class="chart-title">' + esc(spec.title) + '</div>' : '') + C.seqPlot(spec) + (spec.caption ? '<figcaption>' + esc(spec.caption) + '</figcaption>' : '') + '</figure>';
    } else if (spec.type === 'pictograph' || spec.type === 'pie' || spec.type === 'bar') {
      return categoryChart(spec);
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
      case 'func': return '<figure class="chart-fig">' + (b.title ? '<div class="chart-title">' + esc(b.title) + '</div>' : '') + C.funcPlot(b) + (b.caption ? '<figcaption>' + esc(b.caption) + '</figcaption>' : '') + '</figure>';
      case 'seq': return '<figure class="chart-fig">' + (b.title ? '<div class="chart-title">' + esc(b.title) + '</div>' : '') + C.seqPlot(b) + (b.caption ? '<figcaption>' + esc(b.caption) + '</figcaption>' : '') + '</figure>';
      case 'pictograph':
      case 'pie':
      case 'bar':
        return categoryChart(b);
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

  /* ---------- สีบอกที่มาของตัวเลข (js/srcnum.js) ---------- */
  const SRC = {};   // โจทย์แบบระบายสีของแต่ละข้อ ใช้ตอนเปิดเฉลย
  function bySource(id, problem, solutions, item, wrapQ) {
    const S = window.SrcNum, r = S ? S.colorize([problem], solutions, item.data) : { problems: [problem], solutions: solutions, count: 0 };
    if (r.count) SRC[id] = wrapQ(S.dataClass(fill(r.problems[0], item), r.usedData));
    return { solutions: r.solutions, note: r.count ? S.LEGEND : '' };
  }
  const showSource = (id, el, on) => { if (SRC[id]) window.SrcNum.toggle(el, SRC[id], on); };

  /* ---------- ตัวอย่างโจทย์ ---------- */
  // ชุดคอลัมน์ของตารางที่มีแสดงอยู่แล้วในตัวอย่างข้อนั้น (ตารางของโจทย์ + ตารางประกอบขั้นตอน)
  function shownCols(ex) {
    const list = [];
    if (ex.problem.includes('{{table}}')) list.push(ex.tableCols || ['limit', 'f']);
    [ex.problemVisual].concat(ex.steps.map((s) => s.visual)).forEach((v) => { if (v && v.type === 'freqtable') list.push(v.cols || ['limit', 'f']); });
    return list;
  }
  function example(ex, i) {
    const src = bySource(ex.id, ex.problem, ex.steps.map((s) => markText(s.body, s.hl)), ex, (h) => h);
    const steps = ex.steps.map((s, k) =>
      '<li class="step"><span class="sn">ขั้นที่ ' + (k + 1) + '</span><div><p><b>' + esc(s.t) + '</b></p><p>' + fill(src.solutions[k], ex) + '</p>' +
      (s.visual ? visual(s.visual, ex) : '') + '<p class="why">💭 ทำไมต้องทำขั้นนี้: ' + s.why + '</p><button class="conf-btn no-print" type="button" aria-pressed="false" data-conf="' + ex.id + '|' + (k + 1) + '" data-title="' + esc(s.t) + '">🙋 ไม่เข้าใจขั้นนี้</button></div></li>').join('');
    return '<article class="ex"><div class="ex-head"><span class="lvl ' + ex.levelClass + '">' + esc(ex.level) + '</span><h3>ตัวอย่างที่ ' + (i + 1) + ' · ' + esc(ex.title) + '</h3></div>' +
      '<div class="ex-body"><p class="problem">' + fill(ex.problem, ex) + '</p>' +
      (ex.problemVisual ? visual(ex.problemVisual, ex) : '') + '<p style="color:var(--muted);font-size:.93rem;margin:6px 0">ลองคิดเองบนกระดาษก่อน แล้วค่อยกดดูวิธีทำ 😉</p>' +
      '<button class="btn btn-ghost btn-sm reveal-btn" type="button" aria-expanded="false" aria-controls="sol-' + ex.id + '">👀 ดูวิธีทำและเฉลย</button>' +
      '<div class="solution" id="sol-' + ex.id + '" hidden>' + workTable(ex, [].concat(...ex.steps.map((s) => s.hl || [])), shownCols(ex)) + src.note + '<ol class="steps">' + steps + '</ol>' +
      '<div class="answer-box">✅ ตอบ: ' + esc(ex.answer) + '</div>' +
      '<div class="check-box">🔎 ตรวจสอบความสมเหตุสมผล: ' + ex.check + '</div>' +
      '<div class="callout warn"><span class="ic" aria-hidden="true">⚠️</span><div><b class="t">ข้อควรระวัง / ความเข้าใจคลาดเคลื่อนที่พบบ่อย</b>' + ex.pitfall + '</div></div></div></div></article>';
  }

  /* ---------- ลองทำเอง ---------- */
  function practice(p, i) {
    const qn = '<span class="qn">ข้อ ' + (i + 1) + '</span>';
    const src = bySource(p.id, p.q, [markText(p.solution, p.solHl)], p, (h) => qn + h);
    let input;
    if (p.type === 'choice') {
      input = '<fieldset class="opts" aria-label="ตัวเลือกข้อ ' + (i + 1) + '">' + p.choices.map((c, k) =>
        '<label class="opt"><input type="radio" name="' + p.id + '" value="' + k + '"><span>' + esc(c) + '</span></label>').join('') + '</fieldset>';
    } else {
      input = '<div class="answer-row"><input type="text" inputmode="decimal" autocomplete="off" aria-label="คำตอบข้อ ' + (i + 1) + '" id="in-' + p.id + '">' +
        (p.unit ? '<span>' + esc(p.unit) + '</span>' : '') + '</div>';
    }
    return '<div class="qa" data-practice="' + p.id + '"><div class="q">' + qn + fill(p.q, p) + '</div>' +
      (p.problemVisual ? visual(p.problemVisual, p) : '') + input +
      '<div class="btn-row"><button class="btn btn-primary btn-sm" type="button" data-act="check">ตรวจคำตอบ</button>' +
      (p.hints ? '<button class="btn btn-ghost btn-sm" type="button" data-act="hint">💡 ขอคำใบ้</button>' : '') +
      '<button class="sol-link" type="button" data-act="sol" aria-expanded="false">ดูเฉลยวิธีคิด</button></div>' +
      (p.hints ? '<ol class="hint-list" aria-live="polite" hidden></ol>' : '') +
      '<div class="feedback" hidden role="status"></div><div class="callout tip" data-sol hidden><span class="ic" aria-hidden="true">📝</span><div><b class="t">เฉลย</b>' +
      (p.solHl ? workTable(p, p.solHl, p.q.includes('{{table}}') ? [p.tableCols || ['limit', 'f']] : []) : '') + src.solutions[0] + src.note + '</div></div></div>';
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
    return '<div class="qa" data-quiz="' + q.id + '"><div class="q"><span class="qn">ข้อ ' + (i + 1) + '</span>' + DS.fmtQ(q.q) + '</div>' +
      '<fieldset class="opts" aria-label="ตัวเลือกข้อ ' + (i + 1) + '">' + q.choices.map((c, k) =>
        '<label class="opt"><input type="radio" name="' + q.id + '" value="' + k + '"><span>' + esc(c) + '</span></label>').join('') + '</fieldset>' +
      '<div class="feedback" hidden role="status"></div></div>';
  }

  /* ---------- สร้างหน้า ---------- */
  function build(data, L) {
    const no = L.no, siblings = DS.lessonsOf(data, L.chapter), idx = siblings.findIndex((x) => x.no === no);
    const prev = siblings[idx - 1], next = siblings[idx + 1];
    const chapter = DS.chapterInfo(data, L.chapter);
    const parts = [];
    const opener = L.opener ? '<div class="opener"><b class="op-t"><span aria-hidden="true">🌍</span> สถานการณ์จริง</b><p>' + esc(L.opener.s) + '</p><p class="op-q">' + esc(L.opener.q) + '</p></div>' : '';
    parts.push(sec('sec-obj', 1, 'จุดประสงค์การเรียนรู้', opener + '<ul class="objectives">' + L.objectives.map((o) => '<li>' + esc(o) + '</li>').join('') + '</ul>'));
    parts.push(sec('sec-warm', 2, 'ชวนคิดก่อนเรียน',
      '<div class="callout think"><span class="ic" aria-hidden="true">🤔</span><div><p>' + esc(L.warmup.text) + '</p>' +
      (L.warmup.data ? '<p><span class="databox">' + L.warmup.data.join(', ') + '</span></p>' : '') + '<ol>' + L.warmup.questions.map((q) => '<li>' + esc(q) + '</li>').join('') + '</ol></div></div>' +
      '<button class="btn btn-ghost btn-sm" type="button" id="warm-btn" aria-expanded="false" aria-controls="warm-hint">💬 ดูแนวคิดจากครู</button>' +
      '<div class="callout tip" id="warm-hint" hidden><span class="ic" aria-hidden="true">💡</span><div>' + esc(L.warmup.hint) + '</div></div>'));
    parts.push(sec('sec-concept', 3, L.concept.some((b) => b.type === 'formula') ? 'เนื้อหาและสูตร' : 'เนื้อหา', L.concept.map(block).join('')));
    parts.push(sec('sec-ex', 4, 'ตัวอย่างโจทย์ ' + L.examples.length + ' ข้อ (ง่าย → ท้าทาย → สถานการณ์จริง)', L.examples.map(example).join('')));
    parts.push(sec('sec-prac', 5, 'ลองทำเอง', '<p>พิมพ์คำตอบเป็นตัวเลขหรือเลือกตัวเลือก แล้วกด "ตรวจคำตอบ" ระบบตรวจให้ทันที ถ้ายังไม่แน่ใจ กด "ดูเฉลยวิธีคิด" ได้เลย</p>' +
      L.practice.map(practice).join('') + '<p id="prac-score" aria-live="polite"></p>'));
    if (window.Drills && window.Drills.BY_LESSON[no]) parts.push(sec('sec-drill', '⚡', 'ฝึกเพิ่ม · โจทย์สุ่มใหม่ไม่จำกัด', '<div id="drill-root"></div>'));
    parts.push(sec('sec-sum', 6, 'สรุปท้ายคาบ (Cheat Sheet)', '<ul class="summary-list">' + L.summary.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul>'));
    parts.push(sec('sec-quiz', 7, 'เช็กความเข้าใจ', '<p>เลือกคำตอบ ระบบจะบอกผลทันที ถ้าตอบผิดจะมีคำอธิบายให้อ่าน</p>' + L.quiz.map(quizItem).join('') +
      '<p id="quiz-score" aria-live="polite"></p><button class="btn btn-ghost btn-sm" type="button" id="quiz-reset" hidden>🔄 ทำใหม่</button>'));

    const navBtn = (l, dir) => !l ? '<span></span>' : l.status === 'ready'
      ? '<a class="btn btn-ghost" href="' + DS.pad(l.no).replace(/^/, 'lesson-') + '.html">' + (dir < 0 ? '← คาบที่ ' + l.period + ' ก่อนหน้า' : 'คาบที่ ' + l.period + ' ถัดไป →') + '</a>'
      : '<span class="btn btn-ghost" aria-disabled="true">' + (dir < 0 ? '← คาบก่อนหน้า' : 'คาบที่ ' + l.period + ' (เร็ว ๆ นี้) →') + '</span>';
    parts.push('<div class="lesson-nav reveal">' + navBtn(prev, -1) +
      '<button class="btn btn-primary done-btn" type="button" id="done-btn"></button>' + navBtn(next, 1) + '</div>');

    const root = document.getElementById('lesson-root');
    document.title = DS.chLabel(data, L.chapter) + ' คาบที่ ' + L.period + ' ' + DS.plainTitle(L.title) + ' | ' + data.meta.siteName;
    root.innerHTML =
      '<div class="lesson-hero" data-emoji="' + L.emoji + '"><div class="container">' +
      '<div class="crumbs"><a href="../index.html">หน้าแรก</a> › <a href="../index.html?ch=' + L.chapter + '#path">' + DS.chLabel(data, L.chapter) + ' ' + esc(chapter.title) + '</a> › คาบที่ ' + L.period + '</div>' +
      '<span class="chip-no">' + DS.chLabel(data, L.chapter) + ' · คาบที่ ' + L.period + ' จาก ' + siblings.length + '</span><h1>' + DS.fmtTitle(L.title) + '</h1><p>' + esc(L.intro || L.goal) + '</p></div></div>' +
      '<div class="container"><div id="stages-host"></div>' +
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
      showSource(s.id.slice(4), s.closest('.ex-body').querySelector('.problem'), !s.hidden);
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
        if (!cf[key] && window.Rewards && window.Rewards.act) window.Rewards.act('conf:' + key, 1);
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
      const show = (ok, msg) => { fb.hidden = false; fb.className = 'feedback ' + (ok ? 'ok' : 'no'); fb.innerHTML = msg; DS.renderMath(fb); };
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
        document.dispatchEvent(new CustomEvent('ds:answer', { detail: { kind: 'practice', ok, hint: !!p.hints } }));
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
          DS.renderMath(list);
          shown++;
          if (window.Rewards && window.Rewards.act) window.Rewards.act('hint:' + p.id + ':' + shown, 1);
          if (shown < p.hints.length) hb.textContent = '💡 คำใบ้ถัดไป (' + shown + '/' + p.hints.length + ')';
          else { hb.textContent = '💡 คำใบ้ครบแล้ว'; hb.disabled = true; }
        });
      }
      const sb = box.querySelector('[data-act="sol"]'), sv = box.querySelector('[data-sol]');
      sb.addEventListener('click', () => { sv.hidden = !sv.hidden; showSource(p.id, box.querySelector('.q'), !sv.hidden); if (!sv.hidden && window.Rewards && window.Rewards.act) window.Rewards.act('sol:' + p.id, 2); sb.setAttribute('aria-expanded', String(!sv.hidden)); sb.textContent = sv.hidden ? 'ดูเฉลยวิธีคิด' : 'ซ่อนเฉลย'; });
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
        const fresh = !(q.id in first);
        if (fresh) first[q.id] = ok;
        logMiss(q.id, 'quiz', no, ok);
        box.querySelectorAll('.opt').forEach((o, k) => {
          o.classList.remove('right', 'wrong');
          if (k === pick) o.classList.add(ok ? 'right' : 'wrong');
        });
        fb.hidden = false; fb.className = 'feedback ' + (ok ? 'ok' : 'no');
        const note = !ok && DS.wrongNote ? DS.wrongNote(q, pick) : '';
        // ระบายสีเฉพาะตอนตอบถูก ตอนผิดยังให้ลองใหม่จึงไม่บอกใบ้
        const num = box.querySelector('.qn').outerHTML, c = ok && window.SrcNum ? window.SrcNum.colorize([DS.fmtQ(q.q)], [esc(q.explain)]) : null;
        if (c && c.count) window.SrcNum.toggle(box.querySelector('.q'), num + c.problems[0], true);
        else if (window.SrcNum && box.querySelector('.q').dataset.srcOn === '1') window.SrcNum.toggle(box.querySelector('.q'), '', false);
        fb.innerHTML = ok ? '🎉 ถูกต้อง! ' + (c ? c.solutions[0] : esc(q.explain)) : '❌ ยังไม่ถูก ลองเลือกใหม่ได้ <br>' + (note ? '🔍 ' + esc(note) : esc(q.explain));
        DS.renderMath(fb);
        qScore();
        const all = fresh && Object.keys(first).length === L.quiz.length;   // เพิ่งตอบครบทุกข้อ
        document.dispatchEvent(new CustomEvent('ds:answer', { detail: all ? { kind: 'quizAll', right: Object.values(first).filter(Boolean).length, total: L.quiz.length } : { kind: 'quiz', ok } }));
      }));
    });
    document.getElementById('quiz-reset').addEventListener('click', () => {
      first = {};
      document.querySelectorAll('[data-quiz]').forEach((box) => {
        box.querySelectorAll('input').forEach((i) => { i.checked = false; });
        box.querySelectorAll('.opt').forEach((o) => o.classList.remove('right', 'wrong'));
        box.querySelector('.feedback').hidden = true;
        if (window.SrcNum && box.querySelector('.q').dataset.srcOn === '1') window.SrcNum.toggle(box.querySelector('.q'), '', false);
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
      if (d) { DS.confetti(db); document.dispatchEvent(new CustomEvent('ds:answer', { detail: { kind: 'done' } })); }
      if (window.Tracker) window.Tracker.event(no);
      DS.toast(d ? '🎉 บันทึกแล้ว เก่งมาก! คาบที่ ' + L.period + ' เสร็จสมบูรณ์' : 'ยกเลิกการทำเครื่องหมายแล้ว');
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

  /* ---------- แบ่งคาบเป็น 4 ช่วง ----------
     ทุกส่วนยังอยู่ในหน้าเหมือนเดิม (โหมดนำเสนอ พิมพ์ ลิงก์ #sec-… ใช้ได้) แต่แสดงทีละช่วง
     ปุ่ม "ดูทั้งหมดในหน้าเดียว" กลับไปแบบเดิม ตรวจด้วย node tools/verify-stages.js */
  const STAGES = [
    { icon: '🌱', name: 'เตรียมตัว', secs: ['sec-obj', 'sec-warm'], hint: 'อ่านเป้าหมายของคาบ แล้วลองคิดคำถามชวนคิดก่อน ยังไม่ต้องตอบถูกก็ได้' },
    { icon: '📖', name: 'เรียนรู้', secs: ['sec-concept', 'sec-ex'], hint: 'อ่านเนื้อหา แล้วดูตัวอย่างทีละข้อ ลองคิดเองก่อนกดดูเฉลย' },
    { icon: '✏️', name: 'ลงมือทำ', secs: ['sec-prac', 'sec-drill'], hint: 'ลองทำเองก่อน แล้วฝึกเพิ่มจากโจทย์สุ่มได้ไม่จำกัด' },
    { icon: '🏁', name: 'สรุปและเช็ก', secs: ['sec-sum', 'sec-quiz'], hint: 'สรุปสิ่งที่ได้เรียน แล้วเช็กความเข้าใจ ก่อนกดว่าเรียนจบคาบ' }
  ];
  function stages() {
    const host = document.getElementById('stages-host'), root = document.getElementById('lesson-root'), body = root && root.querySelector('.lesson-body');
    if (!host || !body) return;
    const S = DS.Store, seen = new Set();
    const stageOf = (id) => STAGES.findIndex((s) => s.secs.includes(id));
    STAGES.forEach((s, i) => s.secs.forEach((id) => { const el = document.getElementById(id); if (el) el.dataset.stage = i; }));
    const nav = body.querySelector('.lesson-nav');
    if (nav) nav.dataset.stage = STAGES.length - 1;
    // ปุ่มย้อนกลับ/ไปต่อท้ายแต่ละช่วง (ช่วงสุดท้ายใช้ปุ่มของคาบเดิม)
    STAGES.forEach((s, i) => {
      if (i === STAGES.length - 1) return;
      const last = s.secs.map((id) => document.getElementById(id)).filter(Boolean).pop();
      if (!last) return;
      const foot = document.createElement('div');
      foot.className = 'stage-foot'; foot.dataset.stage = i;
      foot.innerHTML = (i ? '<button class="btn btn-ghost" type="button" data-go="' + (i - 1) + '">← ' + STAGES[i - 1].name + '</button>' : '<span></span>') +
        '<button class="btn btn-primary" type="button" data-go="' + (i + 1) + '">' + STAGES[i + 1].name + ' ' + STAGES[i + 1].icon + ' ➜</button>';
      last.after(foot);
    });
    host.innerHTML = '<nav class="stages" aria-label="ขั้นตอนของคาบนี้"><ol>' + STAGES.map((s, i) =>
      '<li><button type="button" data-go="' + i + '"><span class="stg-ic" aria-hidden="true">' + s.icon + '</span><span class="stg-n">ช่วงที่ ' + (i + 1) + '</span><span class="stg-t">' + s.name + '</span></button></li>').join('') + '</ol></nav>' +
      '<p class="stg-hint" id="stg-hint" aria-live="polite"></p>' +
      '<div class="stg-all-row"><button class="btn btn-ghost btn-sm" type="button" id="stg-all" aria-pressed="false"></button></div>';
    root.classList.add('staged');
    let cur = 0;
    const paintAll = () => {
      const all = root.classList.contains('stg-all'), b = document.getElementById('stg-all');
      b.setAttribute('aria-pressed', String(all));
      b.textContent = all ? '📑 แบ่งเป็น 4 ช่วง' : '📄 ดูทั้งหมดในหน้าเดียว';
    };
    const paint = () => {
      body.querySelectorAll('[data-stage]').forEach((el) => el.classList.toggle('stg-on', Number(el.dataset.stage) === cur));
      host.querySelectorAll('.stages button').forEach((b, i) => {
        b.classList.toggle('on', i === cur); b.classList.toggle('seen', seen.has(i) && i !== cur);
        if (i === cur) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      });
      document.getElementById('stg-hint').textContent = 'ช่วงที่ ' + (cur + 1) + ' จาก ' + STAGES.length + ' · ' + STAGES[cur].hint;
    };
    function go(i, how) {
      if (i < 0 || i >= STAGES.length) return;
      seen.add(cur); cur = i; seen.add(i);
      paint();
      DS.observeReveal(root);
      if (how === 'user') {
        const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
        host.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        const h2 = body.querySelector('[data-stage="' + i + '"] h2');
        if (h2) { h2.tabIndex = -1; h2.focus({ preventScroll: true }); }
      }
    }
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-go]');
      if (b && root.contains(b)) go(Number(b.dataset.go), 'user');
    });
    document.getElementById('stg-all').addEventListener('click', () => {
      root.classList.toggle('stg-all'); S.set('lessonAll', root.classList.contains('stg-all')); paintAll();
    });
    // ลิงก์ตรงไปส่วนใดส่วนหนึ่ง เช่น จากหน้าทบทวนข้อที่เคยผิด (#sec-quiz)
    const jump = () => {
      const id = decodeURIComponent(location.hash.slice(1)), el = id && document.getElementById(id), st = el ? stageOf(id) : -1;
      if (st < 0) return;
      go(st);
      requestAnimationFrame(() => el.scrollIntoView({ block: 'start' }));
    };
    if (S.get('lessonAll', false)) root.classList.add('stg-all');
    paintAll();
    seen.add(0);
    paint();
    jump();
    window.addEventListener('hashchange', jump);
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
    wireSources(L);
    wire(data, L);
    wireBox();
    DS.renderMath(document.getElementById('lesson-root'));
    stages();
    DS.observeReveal(document.getElementById('lesson-root'));
  });
})();
