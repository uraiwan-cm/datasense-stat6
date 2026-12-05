/* ==========================================================
   drill-ui.js — แผง "ฝึกเพิ่ม" ท้ายส่วนลองทำเองของแต่ละคาบ
   โจทย์สุ่มตัวเลขใหม่ไม่จำกัด (js/drills.js) ปรับระดับอัตโนมัติ:
   ตอบถูกติดกัน 2 ข้อ → ขึ้นระดับ · ตอบผิดติดกัน 2 ข้อ → ลดระดับ
   ========================================================== */
(function () {
  'use strict';
  const DS = window.DS, D = window.Drills, C = window.Charts, esc = DS.esc, S = DS.Store;
  const LV = ['ง่าย', 'ปานกลาง', 'ท้าทาย'];
  const NAMES = {
    countGt: 'นับข้อมูล', tblBound: 'ขอบชั้น', tblMid: 'จุดกึ่งกลาง', tblCum: 'ความถี่สะสม', quart: 'ควอร์ไทล์', fence: 'รั้วค่าผิดปกติ', outCount: 'นับค่าผิดปกติ',
    mean: 'ค่าเฉลี่ย', wmean: 'ถ่วงน้ำหนัก', gmean: 'ค่าเฉลี่ย (ตาราง)', median: 'มัธยฐาน', gmedian: 'มัธยฐาน (ตาราง)', range: 'พิสัย', iqr: 'IQR',
    sdpop: 'σ ประชากร', sds: 's ตัวอย่าง', gvar: 'σ² (ตาราง)', cv: 'C.V.', cvCmp: 'เทียบ C.V.', meanAdd: 'ผลของค่าผิดปกติ', pct: 'ร้อยละเปลี่ยนแปลง'
  };
  Object.assign(NAMES, D && D.NAMES);   // ชื่อชนิดโจทย์ของภาคเรียนที่ 1 อยู่ใน drills.js
  // รับเลขไทย เครื่องหมายลบแบบยาว และเศษส่วน เช่น -3/4
  const toNumber = (s) => {
    const t = s.replace(/[๐-๙]/g, (d) => String('๐๑๒๓๔๕๖๗๘๙'.indexOf(d))).replace(/[−–]/g, '-').replace(/[,\s%]/g, '');
    const f = t.match(/^(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)$/);
    if (f) return Number(f[2]) ? Number(f[1]) / Number(f[2]) : NaN;
    return t === '' ? NaN : Number(t);
  };

  const load = () => { const d = S.get('drills', null) || {}; d.stats = d.stats || { correct: 0, total: 0, best: 0, cur: 0 }; d.lessons = d.lessons || {}; return d; };

  function init(no, root) {
    const types = D.BY_LESSON[no];
    let state = load(), ls = state.lessons[no] = Object.assign({ level: 1, streak: 0, miss: 0, correct: 0, total: 0 }, state.lessons[no]);
    let kind = 'all', cur = null, curType = '', answered = false, note = '';
    const qk = new URLSearchParams(location.search).get('kind'); if (qk && types.indexOf(qk) >= 0) kind = qk;   // จากหน้าทบทวน: ?kind=ชนิดโจทย์

    function persist() { state.lessons[no] = ls; S.set('drills', state); if (window.Rewards) window.Rewards.check(); }
    function nextQ() {
      const t = kind === 'all' ? types[Math.floor(Math.random() * types.length)] : kind;
      curType = t; cur = D.make(t, ls.level, Math.floor(Math.random() * 2147483647) + 1);
      answered = false; draw();
    }
    function qHtml() {
      return cur.q.replace('{{table}}', () => C.freqTable(cur.table, ['limit', 'f']));
    }
    const statHtml = () => 'คาบนี้ถูก <b>' + ls.correct + '</b> / ' + ls.total + ' ข้อ · ถูกติดกัน ' + ls.streak + ' ข้อ · เป้าหมายคาบ: ถูกครบ 3 ข้อ ' + (ls.correct >= 3 ? '✅' : '');
    function draw() {
      const prac = DS.Progress.get(no).practice || {};
      const hint = (!ls.total && Object.keys(prac).filter((k) => prac[k]).length === 0) ? '<div class="drill-note">💡 ลองทำเองด้านบนก่อนก็ได้ ถ้ายังไม่คล่องมาฝึกตรงนี้ต่อ โจทย์ใหม่ทุกครั้ง เฉลยพร้อมวิธีคิด</div>' : '';
      root.innerHTML =
        '<div class="drill">' + hint +
        '<div class="drill-top"><div class="lvl-pills" aria-label="ระดับความยาก">' + LV.map((l, i) => '<span class="' + (ls.level === i + 1 ? 'on' : '') + '">' + (i + 1) + ' ' + l + '</span>').join('') + '</div>' +
        (types.length > 1 ? '<div class="chips" role="group" aria-label="เลือกชนิดโจทย์"><button type="button" class="chip-btn" data-kind="all" aria-pressed="' + (kind === 'all') + '">สุ่มทุกแบบ</button>' +
          types.map((t) => '<button type="button" class="chip-btn" data-kind="' + t + '" aria-pressed="' + (kind === t) + '">' + esc(NAMES[t] || t) + '</button>').join('') + '</div>' : '') + '</div>' +
        (note ? '<div class="drill-note" role="status">' + note + '</div>' : '') +
        '<div class="q">' + qHtml() + '</div>' +
        // แป้นตัวเลขของ iPhone ไม่มีเครื่องหมายลบและ / จึงใช้แป้นปกติเมื่อคำตอบอาจติดลบหรือเป็นเศษส่วน
        (cur.choices ? '<div class="drill-opts" role="group" aria-label="ตัวเลือก">' + cur.choices.map((c, i) => '<button type="button" class="drill-opt" data-opt="' + i + '">' + esc(c) + '</button>').join('') + '</div>' :
        '<div class="answer-row"><input type="text" inputmode="' + (no >= 401 || curType === 'pct' ? 'text' : 'decimal') + '" autocomplete="off" id="drill-in" aria-label="คำตอบ" ' + (answered ? 'disabled' : '') + '>' + (cur.unit ? '<span>' + esc(cur.unit) + '</span>' : '') + '</div>') +
        '<div class="btn-row"><button class="btn btn-primary btn-sm" type="button" id="drill-check" ' + (answered || cur.choices ? 'hidden' : '') + '>ตรวจคำตอบ</button>' +
        '<button class="btn btn-ghost btn-sm" type="button" id="drill-skip" ' + (answered ? 'hidden' : '') + '>ข้ามข้อนี้</button>' +
        '<button class="btn btn-primary btn-sm" type="button" id="drill-next" hidden>ข้อต่อไป ➜</button></div>' +
        '<div class="feedback" id="drill-fb" hidden role="status"></div>' +
        '<div class="drill-stat" id="drill-stat">' + statHtml() + '</div></div>';
      root.querySelectorAll('[data-kind]').forEach((b) => b.addEventListener('click', () => { kind = b.dataset.kind; note = ''; nextQ(); }));
      const inp = $('drill-in');
      $('drill-check').addEventListener('click', () => check());
      root.querySelectorAll('[data-opt]').forEach((b) => b.addEventListener('click', () => { if (!answered) check(Number(b.dataset.opt)); }));
      $('drill-skip').addEventListener('click', () => { note = ''; nextQ(); });
      $('drill-next').addEventListener('click', () => { nextQ(); });
      if (inp) inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (!answered) check(); else nextQ(); } });
      DS.renderMath(root); DS.observeReveal(root);
    }
    const $ = (id) => root.querySelector('#' + id);
    function check(opt) {
      const v = cur.choices ? opt : toNumber($('drill-in').value), fb = $('drill-fb');
      if (isNaN(v)) { fb.hidden = false; fb.className = 'feedback no'; fb.textContent = 'พิมพ์คำตอบเป็นตัวเลขก่อนนะ'; return; }
      const ok = Math.abs(v - cur.answer) <= cur.tol;
      answered = true; note = '';
      ls.total++; state.stats.total++;
      const ty = (state.types = state.types || {}), tt = (ty[curType] = ty[curType] || { c: 0, t: 0, lesson: no }); tt.t++; if (ok) tt.c++; else tt.last = Date.now();
      if (ok) {
        ls.correct++; ls.streak++; ls.miss = 0; state.stats.correct++; state.stats.cur++; state.stats.best = Math.max(state.stats.best, state.stats.cur);
        if (ls.streak >= 2 && ls.level < 3) { ls.level++; ls.streak = 0; note = '🚀 เก่งมาก! ถูกติดกัน 2 ข้อ เลื่อนขึ้นเป็นระดับ ' + ls.level + ' (' + LV[ls.level - 1] + ')'; }
      } else {
        ls.streak = 0; ls.miss++; state.stats.cur = 0;
        if (ls.miss >= 2 && ls.level > 1) { ls.level--; ls.miss = 0; note = '🌱 ไม่เป็นไร ปรับให้ง่ายลงเป็นระดับ ' + ls.level + ' (' + LV[ls.level - 1] + ') ค่อย ๆ ไปทีละขั้น'; }
      }
      persist();
      document.dispatchEvent(new CustomEvent('ds:answer', { detail: { kind: 'drill', ok } }));
      $('drill-stat').innerHTML = statHtml();
      root.querySelectorAll('.lvl-pills span').forEach((sp, i) => sp.classList.toggle('on', ls.level === i + 1));
      if (cur.choices) root.querySelectorAll('[data-opt]').forEach((b, i) => {
        b.disabled = true;
        if (i === cur.answer) { b.classList.add('right'); b.textContent = '✅ ' + cur.choices[i]; } else if (i === v) { b.classList.add('wrong'); b.textContent = '❌ ' + cur.choices[i]; }
      });
      else $('drill-in').disabled = true;
      $('drill-check').hidden = true; $('drill-skip').hidden = true; $('drill-next').hidden = false; $('drill-next').focus();
      fb.hidden = false; fb.className = 'feedback ' + (ok ? 'ok' : 'no');
      const src = window.SrcNum ? window.SrcNum.colorize([cur.q], [esc(cur.solution)], [cur.data || [], cur.pairs || []]) : null;
      fb.innerHTML = (ok ? '🎉 ถูกต้อง!' + (ls.streak > 1 ? '<span class="streak">🔥 ติดกัน ' + ls.streak + ' ข้อ</span>' : '') : '🤔 ยังไม่ใช่ คำตอบที่ถูกคือ <b>' + esc(cur.choices ? cur.choices[cur.answer] : S2(cur.answer)) + '</b>') + '<br><b>วิธีคิด:</b> ' + (src && src.count ? src.solutions[0] + window.SrcNum.LEGEND : esc(cur.solution)) + (note ? '<br>' + note : '');
      if (src && src.count) window.SrcNum.toggle(root.querySelector('.drill .q'), src.problems[0].replace('{{table}}', () => C.freqTable(cur.table, ['limit', 'f'])), true);
      DS.renderMath(fb);
      if (ok && ls.correct === 3) DS.confetti(fb);
      if (window.Tracker) window.Tracker.event(no);
    }
    const S2 = (a) => (window.Stats ? window.Stats.fmt(a, cur.tol > 0.0001 && cur.tol < 0.001 ? 3 : 2) : String(a)) + (cur.unit && cur.unit !== 'ค่า' ? ' ' + cur.unit : '');
    const print = document.createElement('p');
    print.className = 'btn-row no-print';
    print.innerHTML = '<a class="btn btn-ghost btn-sm" href="' + DS.BASE + 'worksheet.html?no=' + no + '">🖨️ พิมพ์ใบงานคาบนี้</a>';
    // ใบกิจกรรมกลุ่ม: คาบเนื้อหาทุกคาบ (คาบ 13–14 ใช้ใบกิจกรรมเดิมที่ลิงก์อยู่ในบทเรียน)
    const hasGroup = (no >= 101 && no <= 106) || (no >= 201 && no <= 204) || (no >= 1 && no <= 12) || (no >= 401 && no <= 418) || (no >= 501 && no <= 530);
    if (hasGroup) print.insertAdjacentHTML('beforeend', ' <a class="btn btn-ghost btn-sm" href="' + DS.BASE + 'group.html?no=' + no + '">👥 ใบกิจกรรมกลุ่ม</a>');
    // เครื่องมือสถิติของภาคเรียนที่ 2 บทที่ 2 (คาบ 201–204) และบทที่ 3 (คาบ 1–14) เลือกให้ตรงหัวข้อ
    const T2_NAMES = { category: '🗂️ เครื่องมือข้อมูลเชิงคุณภาพ', graph: '📊 เครื่องสร้างกราฟ', calculator: '🧮 เครื่องคำนวณสถิติ', compare: '⚖️ เปรียบเทียบข้อมูลสองชุด', grouped: '🧱 ตารางแจกแจงความถี่', outlier: '🎚️ ตัวเลื่อนค่าผิดปกติ' };
    const T2_TOOLS = { 201: ['category'], 202: ['category'], 203: ['category'], 204: ['category'], 1: ['graph'], 2: ['graph', 'grouped'], 3: ['graph', 'calculator'], 4: ['calculator', 'outlier'], 5: ['calculator', 'grouped'], 6: ['calculator', 'compare'], 7: ['calculator'], 8: ['grouped'], 9: ['calculator', 'compare'], 10: ['calculator', 'outlier'], 11: ['compare'], 12: ['graph', 'calculator'], 13: ['graph', 'calculator', 'compare'], 14: ['graph', 'compare'] };
    (T2_TOOLS[no] || []).forEach((t) => print.insertAdjacentHTML('beforeend', ' <a class="btn btn-ghost btn-sm" href="' + DS.BASE + 'tools/' + t + '.html">' + T2_NAMES[t] + '</a>'));
    // คาบภาคเรียนที่ 1 มีเครื่องมือช่วยคิดของหัวข้อนั้น
    const t1 = no >= 401 && no <= 418 ? 'sequence' : no >= 501 && no <= 510 ? 'limit' : no >= 511 && no <= 522 ? 'derivative' : no >= 523 && no <= 530 ? 'integral' : '';
    if (t1) print.insertAdjacentHTML('beforeend', ' <a class="btn btn-ghost btn-sm" href="' + DS.BASE + 'tools/' + t1 + '.html">🧮 เปิดเครื่องมือช่วยคิดของหัวข้อนี้</a>');
    root.after(print);
    window.DrillUI = { current: () => cur };   // ใช้ทดสอบอัตโนมัติ
    nextQ();
  }

  function tryInit(n) {
    const root = document.getElementById('drill-root'), no = Number(document.body.dataset.lesson);
    if (root) return init(no, root);
    if (n < 50) setTimeout(() => tryInit(n + 1), 100);
  }
  document.addEventListener('ds:ready', () => { if (document.body.dataset.page === 'lesson' && D) tryInit(0); });
})();
