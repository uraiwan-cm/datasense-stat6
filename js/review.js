/* ==========================================================
   review.js — หน้า "ทบทวนข้อที่ผิดบ่อย"
   1) ข้อลองทำเอง/เช็กความเข้าใจที่เคยตอบผิดและยังไม่เคลียร์ (จาก Store 'misses') → ให้ตอบใหม่
   2) ชนิดโจทย์ฝึกสุ่มที่ยังอ่อน (จาก Store 'drills'.types) → ลิงก์ไปฝึกเฉพาะชนิดนั้น
   3) การ์ดสรุปทุกคาบ (จาก summary ใน lessons.json) พิมพ์ได้
   ข้อมูลทั้งหมดอยู่ในเครื่องนักเรียน ไม่ส่งออกไปไหน
   ========================================================== */
(function () {
  'use strict';
  const DS = window.DS, C = window.Charts, esc = DS.esc, S = DS.Store;
  const root = document.getElementById('rv-root');
  const NAMES = {
    countGt: 'นับข้อมูล', tblBound: 'ขอบชั้น', tblMid: 'จุดกึ่งกลาง', tblCum: 'ความถี่สะสม', quart: 'ควอร์ไทล์', fence: 'รั้วค่าผิดปกติ', outCount: 'นับค่าผิดปกติ',
    mean: 'ค่าเฉลี่ย', wmean: 'ถ่วงน้ำหนัก', gmean: 'ค่าเฉลี่ย (ตาราง)', median: 'มัธยฐาน', gmedian: 'มัธยฐาน (ตาราง)', range: 'พิสัย', iqr: 'IQR',
    sdpop: 'σ ประชากร', sds: 's ตัวอย่าง', gvar: 'σ² (ตาราง)', cv: 'C.V.', cvCmp: 'เทียบ C.V.', meanAdd: 'ผลของค่าผิดปกติ', pct: 'ร้อยละเปลี่ยนแปลง'
  };
  Object.assign(NAMES, window.Drills && window.Drills.NAMES);   // ชนิดโจทย์ฝึกสุ่มของภาคเรียนที่ 1
  const toNumber =(s) => { const t = s.replace(/[๐-๙]/g, (d) => String('๐๑๒๓๔๕๖๗๘๙'.indexOf(d))).replace(/[,\s%]/g, ''); return t === '' ? NaN : Number(t); };
  function fill(text, item) {
    text = String(text).replace(/\{\{table\}\}/g, () => C.freqTable(item.table, item.tableCols));
    return text.replace(/\{\{data(?::(\w+))?\}\}/g, (m, key) => {
      const arr = key ? item.data[key] : item.data;
      return '<span class="databox">' + (key ? '<b>' + esc(key) + ':</b> ' : '') + arr.join(', ') + '</span>';
    });
  }
  function clear(id, kind, no) {
    const m = S.get('misses', {}); if (!m[id]) return;
    m[id].cleared = true; S.set('misses', m);
    if (window.Rewards && window.Rewards.act) window.Rewards.act('rev:' + id, 5);
  }
  const pad = DS.pad;

  const SRC = {};
  function missCard(item, kind, no, miss) {
    const isChoice = kind === 'quiz' || item.type === 'choice';
    const opts = isChoice ? '<fieldset class="opts">' + item.choices.map((c, k) => '<label class="opt"><input type="radio" name="' + item.id + '" value="' + k + '"><span>' + esc(c) + '</span></label>').join('') + '</fieldset>'
      : '<div class="answer-row"><input type="text" inputmode="decimal" autocomplete="off" aria-label="คำตอบ">' + (item.unit ? '<span>' + esc(item.unit) + '</span>' : '') + '</div>';
    const q = kind === 'quiz' ? esc(item.q) : fill(item.q, item);
    let sol = kind === 'quiz' ? esc(item.explain) : item.solution;
    const src = window.SrcNum ? window.SrcNum.colorize([kind === 'quiz' ? esc(item.q) : item.q], [sol], item.data) : null;
    if (src && src.count) {
      sol = src.solutions[0] + window.SrcNum.LEGEND;
      SRC[item.id] = window.SrcNum.dataClass(kind === 'quiz' ? src.problems[0] : fill(src.problems[0], item), src.usedData);
    }
    return '<div class="qa rv-card" data-id="' + item.id + '" data-kind="' + kind + '"><div class="rv-meta"><a href="lessons/lesson-' + pad(no) + '.html#' + (kind === 'quiz' ? 'sec-quiz' : 'sec-prac') + '">' + esc(DS.lessonName(DS.data, no)) + '</a> · ' +
      (kind === 'quiz' ? 'เช็กความเข้าใจ' : 'ลองทำเอง') + ' · ผิด ' + miss.n + ' ครั้ง</div><div class="q">' + q + '</div>' + opts +
      '<div class="btn-row"><button class="btn btn-primary btn-sm" type="button" data-a="chk">ตรวจคำตอบ</button><button class="sol-link" type="button" data-a="sol">ดูเฉลยวิธีคิด</button></div>' +
      '<div class="feedback" hidden role="status"></div><div class="callout tip" data-s hidden><span class="ic" aria-hidden="true">📝</span><div><b class="t">เฉลย</b>' + sol + '</div></div></div>';
  }
  function wireCard(card, item, kind) {
    const fb = card.querySelector('.feedback'), show = (ok, m) => { fb.hidden = false; fb.className = 'feedback ' + (ok ? 'ok' : 'no'); fb.innerHTML = m; };
    card.querySelector('[data-a="sol"]').addEventListener('click', () => { const s = card.querySelector('[data-s]'); s.hidden = !s.hidden; if (SRC[item.id]) window.SrcNum.toggle(card.querySelector('.q'), SRC[item.id], !s.hidden); });
    const check = () => {
      let ok, given;
      if (kind === 'quiz' || item.type === 'choice') {
        const c = card.querySelector('input:checked'); if (!c) return show(false, 'เลือกคำตอบก่อนนะ');
        given = Number(c.value); ok = given === item.correct;
      } else {
        given = toNumber(card.querySelector('input[type=text]').value); if (isNaN(given)) return show(false, 'พิมพ์คำตอบเป็นตัวเลขก่อนนะ');
        ok = Math.abs(given - item.answer) <= (item.tol || 1e-6);
      }
      document.dispatchEvent(new CustomEvent('ds:answer', { detail: { kind: 'quiz', ok } }));
      if (ok) {
        show(true, '🎉 ถูกต้อง! ข้อนี้เคลียร์แล้ว');
        clear(item.id); if (window.Rewards) window.Rewards.check();
        setTimeout(() => { card.classList.add('rv-gone'); setTimeout(() => { card.remove(); left(); }, 400); }, 1200);
      } else {
        const note = DS.wrongNote ? DS.wrongNote(item, given) : '';
        show(false, note ? '🔍 ' + esc(note) : '🤔 ยังไม่ใช่ ลองอีกครั้ง หรือกด "ดูเฉลยวิธีคิด"');
      }
    };
    card.querySelector('[data-a="chk"]').addEventListener('click', check);
    const t = card.querySelector('input[type=text]'); if (t) t.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
  }
  function left() {
    const n = document.querySelectorAll('.rv-card').length, el = document.getElementById('rv-left');
    if (el) el.innerHTML = n ? 'เหลือ <b>' + n + '</b> ข้อที่ต้องทบทวน' : '🎉 เคลียร์ครบทุกข้อแล้ว เก่งมาก!';
  }

  document.addEventListener('ds:ready', (e) => {
    const data = e.detail, ready = data.lessons.filter((l) => l.status === 'ready'), misses = S.get('misses', {});
    const find = (id) => { for (const l of ready) { const p = (l.practice || []).find((x) => x.id === id); if (p) return { item: p, kind: 'practice', no: l.no }; const q = (l.quiz || []).find((x) => x.id === id); if (q) return { item: q, kind: 'quiz', no: l.no }; } return null; };
    const open = Object.keys(misses).filter((id) => !misses[id].cleared).map((id) => Object.assign({ id }, find(id), { miss: misses[id] })).filter((x) => x.item)
      .sort((a, b) => (b.miss.n - a.miss.n) || (b.miss.t || 0) - (a.miss.t || 0));
    const types = (S.get('drills', {}) || {}).types || {};
    const weak = Object.keys(types).filter((k) => types[k].t >= 2 && types[k].c / types[k].t < 0.7).sort((a, b) => types[a].c / types[a].t - types[b].c / types[b].t);

    let html = '<section class="card rv-sec"><h2>📌 ข้อที่ควรทบทวน</h2>';
    html += open.length ? '<p id="rv-left" aria-live="polite"></p>' + open.map((x) => missCard(x.item, x.kind, x.no, x.miss)).join('') :
      '<p class="rv-empty">ยังไม่มีข้อที่ต้องทบทวน 🎉 ข้อที่ตอบผิดในคาบเรียนจะมาอยู่ที่นี่ให้ลองใหม่ (ข้อมูลนี้เก็บไว้ในเครื่องที่ใช้เรียนเท่านั้น)</p>';
    html += '</section>';
    html += '<section class="card rv-sec"><h2>⚡ เรื่องที่ยังอ่อนในโจทย์ฝึกสุ่ม</h2>';
    html += weak.length ? '<p>ตอบถูกน้อยกว่า 70% (ฝึกอย่างน้อย 2 ข้อ) กดเพื่อไปฝึกเฉพาะเรื่องนั้น</p><div class="rv-weak">' + weak.map((k) => {
      const t = types[k], pct = Math.round(t.c * 100 / t.t);
      return '<a class="btn btn-ghost" href="lessons/lesson-' + pad(t.lesson) + '.html?kind=' + k + '#sec-drill"><b>' + esc(NAMES[k] || k) + '</b> <small>ถูก ' + t.c + '/' + t.t + ' (' + pct + '%) · ' + esc(DS.lessonName(data, t.lesson)) + '</small></a>';
    }).join('') + '</div>' : '<p class="rv-empty">ยังไม่พบเรื่องที่อ่อนชัดเจน — ลองฝึกเพิ่มในแต่ละคาบ ระบบจะสรุปให้ตรงนี้</p>';
    html += '</section>';
    html += '<section class="rv-sec"><div class="rv-sumhead"><h2>🗂️ การ์ดสรุปทุกคาบ</h2><div class="no-print"><button class="btn btn-ghost btn-sm" type="button" onclick="window.print()">🖨️ พิมพ์ / บันทึก PDF</button> <a class="btn btn-ghost btn-sm" href="formula.html">📐 สูตรทั้งหมด</a></div></div><div class="rv-sums">' +
      ready.map((l) => '<article class="card rv-sum"><h3><a href="lessons/lesson-' + pad(l.no) + '.html">' + esc(DS.lessonName(data, l.no)) + '</a> ' + DS.fmtTitle(l.title) + '</h3><ul>' + l.summary.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul></article>').join('') + '</div></section>';
    root.innerHTML = html;
    open.forEach((x) => { const c = root.querySelector('.rv-card[data-id="' + x.id + '"]'); if (c) wireCard(c, x.item, x.kind); });
    left();
    DS.renderMath(root); DS.observeReveal(root);
  });
})();
