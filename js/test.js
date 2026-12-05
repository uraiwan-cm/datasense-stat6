/* ==========================================================
   test.js — แบบทดสอบก่อนเรียน / หลังเรียน (ชุดละ 20 ข้อ เลือกชุดด้วย ?set=c4 | c5 | c1 | c2 | c3)
   - กรอกชื่อ เลขที่ ห้อง → ทำข้อสอบ → ตรวจอัตโนมัติ → สรุปคะแนนรายหัวข้อ
   - ก่อนเรียน: ไม่แสดงเฉลย  หลังเรียน: แสดงเฉลยพร้อมคำอธิบาย และคำนวณคะแนนพัฒนาการ (N-gain)
   - เก็บผลในเครื่อง (localStorage 'ds6.tests'), ดาวน์โหลด CSV, ส่งขึ้น Google Sheets ถ้าตั้ง endpoint
   ========================================================== */
(function () {
  'use strict';
  const DS = window.DS, C = window.Charts, esc = DS.esc;
  const $ = (id) => document.getElementById(id);
  const root = $('test-root');
  let T = null, SET = null, mode = 'pre', started = 0, student = null;

  /* ---------- ที่เก็บผล ---------- */
  const results = () => DS.Store.get('tests', []);
  const saveResult = (r) => { const all = results(); all.push(r); DS.Store.set('tests', all); };
  const setResults = () => results().filter((r) => r.mode === SET.pre || r.mode === SET.post);   // เฉพาะผลของชุดที่เปิดอยู่
  const MODE_TH = { pre: 'ก่อนเรียน', post: 'หลังเรียน' };
  const letterTh = (k) => 'กขคง'.charAt(k);

  /* ---------- แสดงโจทย์ ---------- */
  function questionHtml(it, text) {
    let q = text === undefined ? esc(it.q) : text;
    q = q.replace(/\{\{data(?::(\w+))?\}\}/g, (m, k) => '<b>' + (k ? it.data[k] : it.data).join(', ') + '</b>');
    q = q.replace(/\{\{table\}\}/g, () => '<div class="scroll-x">' + C.freqTable(it.table, ['limit', 'f']) + '</div>');
    return q;
  }

  /* ---------- หน้ากรอกข้อมูล ---------- */
  function showStart() {
    const st = DS.Store.get('student', null) || {};
    const prevPre = results().filter((r) => r.mode === SET.pre).pop();
    root.innerHTML =
      '<nav class="chips" aria-label="เลือกชุดแบบทดสอบ" style="justify-content:center;margin-bottom:14px">' + DS.TEST_SETS.map((x) => '<a class="chip-btn" href="test.html?set=' + x.key + '&mode=' + mode + '"' + (x.key === SET.key ? ' aria-current="page" aria-pressed="true"' : '') + '>' + esc(x.label + ' · ' + x.name) + '</a>').join('') + '</nav>' +
      '<div class="form-card"><h2 style="font-family:var(--font-head);margin-top:0">ก่อนเริ่มทำแบบทดสอบ</h2>' +
      '<p>' + esc(T.subtitle) + ' · ' + T.items.length + ' ข้อ · ประมาณ ' + T.timeMinutes + ' นาที · เลือกคำตอบที่ถูกที่สุดเพียงข้อเดียว</p>' +
      '<form id="start-form" novalidate>' +
      '<label for="f-name">ชื่อ-นามสกุล</label><input id="f-name" name="name" required autocomplete="name" value="' + esc(st.name || '') + '">' +
      '<div class="m-row"><label>เลขที่<input name="number" inputmode="numeric" required value="' + esc(st.number || '') + '"></label>' +
      '<label>ห้อง (เช่น 6/1)<input name="room" required value="' + esc(st.room || '') + '"></label></div>' +
      '<fieldset style="border:0;padding:0;margin:14px 0 0"><legend style="font-weight:600">ชนิดแบบทดสอบ</legend>' +
      '<div class="chips"><label class="chip-btn" style="margin:0"><input type="radio" name="mode" value="pre" ' + (mode === 'pre' ? 'checked' : '') + ' style="width:auto;min-height:0"> ก่อนเรียน</label>' +
      '<label class="chip-btn" style="margin:0"><input type="radio" name="mode" value="post" ' + (mode === 'post' ? 'checked' : '') + ' style="width:auto;min-height:0"> หลังเรียน</label></div></fieldset>' +
      (prevPre ? '<p class="hint">ทำแบบทดสอบก่อนเรียนไว้แล้ว (' + prevPre.score + '/' + prevPre.total + ') เมื่อทำหลังเรียนจะเห็นพัฒนาการ</p>' : '') +
      '<div id="start-err" class="err" role="alert"></div>' +
      '<p class="hint">ผลคะแนนใช้เพื่อดูพัฒนาการของนักเรียนในชั้นเรียน ไม่ใช่การตัดสินผลการเรียน</p>' +
      '<div class="row" style="margin-top:12px"><button class="btn btn-primary" type="submit">เริ่มทำแบบทดสอบ</button></div></form></div>';
    $('start-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(e.target), n = String(f.get('name')).trim(), no = String(f.get('number')).trim(), room = String(f.get('room')).trim();
      if (!n || !no || !room) { $('start-err').textContent = 'กรุณากรอกชื่อ เลขที่ และห้องให้ครบ'; return; }
      student = { name: n, number: no, room }; mode = String(f.get('mode'));
      DS.Store.set('student', student);
      showQuiz();
    });
  }

  /* ---------- หน้าทำข้อสอบ ---------- */
  function showQuiz() {
    started = Date.now();
    const items = T.items;
    root.innerHTML =
      '<div class="form-card" style="padding:14px 20px"><b>' + esc(student.name) + '</b> · เลขที่ ' + esc(student.number) + ' · ห้อง ' + esc(student.room) + ' · <span class="pill">' + MODE_TH[mode] + '</span>' +
      '<div class="progress-mini" style="margin-top:8px" aria-hidden="true"><i id="pbar"></i></div><small id="ptext" class="hint">ตอบแล้ว 0 / ' + items.length + ' ข้อ</small></div>' +
      '<form id="quiz-form" novalidate>' + items.map((it, i) => {
        const tp = T.topics.find((t) => t.id === it.topic);
        return '<fieldset class="q-card" id="q-' + i + '" style="border:1px solid var(--border)"><legend class="sr-only">ข้อ ' + (i + 1) + '</legend>' +
          '<span class="q-no">ข้อ ' + (i + 1) + '</span><span class="q-topic">' + esc(tp ? tp.title : '') + '</span>' +
          '<div class="q-text">' + questionHtml(it) + '</div>' +
          '<div class="opts">' + it.choices.map((c, k) =>
            '<label class="opt"><input type="radio" name="q' + i + '" value="' + k + '"><span>' + letterTh(k) + '. ' + esc(c) + '</span></label>').join('') + '</div></fieldset>';
      }).join('') + '<div class="sticky-bar"><div class="container" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><button class="btn btn-primary" type="submit">ส่งคำตอบ</button><span id="submit-hint" class="hint" role="status"></span></div></div></form>';
    DS.renderMath(root);
    const form = $('quiz-form');
    const answered = () => items.filter((_, i) => form.querySelector('input[name="q' + i + '"]:checked')).length;
    form.addEventListener('change', (e) => {
      const n = answered();
      $('pbar').style.width = (n / items.length * 100) + '%'; $('ptext').textContent = 'ตอบแล้ว ' + n + ' / ' + items.length + ' ข้อ';
      const card = e.target.closest('.q-card'); if (card) card.classList.remove('missing');
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const miss = items.map((_, i) => i).filter((i) => !form.querySelector('input[name="q' + i + '"]:checked'));
      miss.forEach((i) => $('q-' + i).classList.add('missing'));
      if (miss.length && !form.dataset.warned) {
        form.dataset.warned = '1';
        $('submit-hint').textContent = 'ยังไม่ได้ตอบข้อ ' + miss.map((i) => i + 1).join(', ') + ' — กดส่งอีกครั้งเพื่อส่งทั้งที่ยังไม่ครบ (ข้อที่ไม่ตอบได้ 0 คะแนน)';
        $('q-' + miss[0]).scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      submit(items.map((_, i) => { const c = form.querySelector('input[name="q' + i + '"]:checked'); return c ? Number(c.value) : -1; }));
    });
  }

  /* ---------- ตรวจและบันทึก ---------- */
  function submit(ans) {
    const per = {};
    T.topics.forEach((t) => { per[t.id] = [0, 0]; });
    let score = 0;
    T.items.forEach((it, i) => { per[it.topic][1]++; if (ans[i] === it.correct) { score++; per[it.topic][0]++; } });
    const rec = {
      id: 't' + Date.now().toString(36), mode: SET[mode], uid: window.Tracker ? window.Tracker.uid() : '', name: student.name, number: student.number, room: student.room,
      score, total: T.items.length, topics: per, answers: ans.map((a) => (a < 0 ? '' : String.fromCharCode(65 + a))).join(''),
      seconds: Math.round((Date.now() - started) / 1000), at: new Date().toISOString(), sent: false
    };
    if (window.Tracker) rec.sent = window.Tracker.post('test', rec);
    saveResult(rec);
    showResult(rec, ans);
  }

  /* ---------- หน้าผลลัพธ์ ---------- */
  function nGain(pre, post, total) {
    if (pre >= total) return null;
    const g = (post - pre) / (total - pre);
    return { g, level: g >= 0.7 ? 'สูง' : g >= 0.3 ? 'ปานกลาง' : 'ต่ำ' };
  }
  function showResult(rec, ans) {
    const pct = Math.round(rec.score / rec.total * 100);
    const pre = mode === 'post' ? results().filter((r) => r.mode === SET.pre && r.uid === rec.uid).pop() : null;
    const ng = pre ? nGain(pre.score, rec.score, rec.total) : null;
    let h = '<div class="form-card"><div class="score-big"><small class="hint">คะแนน' + MODE_TH[mode] + ' ของ ' + esc(rec.name) + '</small><br><b>' + rec.score + ' / ' + rec.total + '</b><div>คิดเป็นร้อยละ ' + pct + '</div></div>';
    if (pre) h += '<p style="text-align:center">ก่อนเรียนได้ <b>' + pre.score + '</b> → หลังเรียนได้ <b>' + rec.score + '</b> (' + (rec.score - pre.score >= 0 ? '+' : '') + (rec.score - pre.score) + ' คะแนน)' + (ng ? ' · ค่าพัฒนาการสัมพัทธ์ (N-gain) = <b>' + ng.g.toFixed(2) + '</b> ระดับ' + ng.level : '') + '</p>';
    else if (mode === 'post') h += '<p class="hint" style="text-align:center">ยังไม่พบผลก่อนเรียนของเครื่องนี้ จึงยังไม่คำนวณพัฒนาการ</p>';
    h += '<h3 style="font-family:var(--font-head)">คะแนนรายหัวข้อ</h3>' + T.topics.map((t) => {
      const [c, n] = rec.topics[t.id], p = n ? Math.round(c / n * 100) : 0;
      return '<div class="bar-row"><span>' + esc(t.title) + ' <small class="hint">(' + esc(t.lessons) + ')</small></span><div class="bar"><i style="width:' + p + '%"></i></div><b>' + c + '/' + n + '</b></div>';
    }).join('');
    const weak = T.topics.filter((t) => rec.topics[t.id][0] / rec.topics[t.id][1] < 0.6);
    h += weak.length ? '<p class="hint">หัวข้อที่ควรทบทวน: <b>' + weak.map((t) => esc(t.title) + ' (' + esc(t.lessons) + ')').join(', ') + '</b></p>' : '<p class="hint">ทุกหัวข้อได้ตั้งแต่ร้อยละ 60 ขึ้นไป เยี่ยมมาก!</p>';
    h += '<p class="hint">' + (rec.sent ? '📤 ส่งคะแนนไปยังครูแล้ว (บันทึกสำรองในเครื่องด้วย)' : '💾 บันทึกในเครื่องนี้แล้ว (ยังไม่ได้ตั้งค่าการส่งไป Google Sheets — กดดาวน์โหลด CSV ส่งครูได้)') + '</p>' +
      '<div class="row no-print" style="margin-top:10px"><button class="btn btn-ghost btn-sm" id="r-csv" type="button">⬇️ ดาวน์โหลดผลของฉัน (CSV)</button>' +
      '<button class="btn btn-ghost btn-sm" id="r-again" type="button">ทำแบบทดสอบอีกครั้ง</button><a class="btn btn-primary btn-sm" href="index.html#path">ไปเรียนต่อ</a></div></div>';
    if (mode === 'post') {
      const srcs = T.items.map((it) => (window.SrcNum ? window.SrcNum.colorize([esc(it.q)], [esc(it.explain)], it.data) : { problems: [esc(it.q)], solutions: [esc(it.explain)] }));
      h += '<h2 style="text-align:center;font-family:var(--font-head)">เฉลยและคำอธิบาย</h2>' + (window.SrcNum ? window.SrcNum.LEGEND : '') + T.items.map((it, i) =>
        '<div class="q-card"><span class="q-no">ข้อ ' + (i + 1) + '</span> ' + (ans[i] === it.correct ? '<span class="pill ok">ถูก</span>' : '<span class="pill no">' + (ans[i] < 0 ? 'ไม่ได้ตอบ' : 'ผิด') + '</span>') +
        '<div class="q-text">' + questionHtml(it, srcs[i].problems[0]) + '</div><div class="opts">' + it.choices.map((c, k) =>
          '<div class="opt ' + (k === it.correct ? 'right' : k === ans[i] ? 'wrong' : '') + '">' + letterTh(k) + '. ' + esc(c) + (k === it.correct ? ' ✓' : k === ans[i] ? ' ✗ (คำตอบของคุณ)' : '') + '</div>').join('') +
        '</div><p class="hint"><b>อธิบาย:</b> ' + srcs[i].solutions[0] + '</p></div>').join('');
    } else {
      h += '<p class="hint" style="text-align:center">เฉลยของแบบทดสอบจะแสดงเมื่อทำ "แบบทดสอบหลังเรียน" เพื่อให้เห็นพัฒนาการที่แท้จริง</p>';
    }
    root.innerHTML = h;
    DS.renderMath(root);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    $('r-again').addEventListener('click', () => { mode = 'pre'; showStart(); window.scrollTo(0, 0); });
    $('r-csv').addEventListener('click', downloadMine);
  }

  /* ---------- CSV ของฉัน ---------- */
  function downloadMine() {
    const head = ['ชนิด', 'ชื่อ', 'เลขที่', 'ห้อง', 'คะแนน', 'เต็ม'].concat(T.topics.map((t) => t.title)).concat(['คำตอบ (A=ก ...)', 'เวลา(วินาที)', 'เวลาที่ทำ']);
    const lines = [head].concat(setResults().map((r) => [MODE_TH[r.mode === SET.pre ? 'pre' : 'post'], r.name, r.number, r.room, r.score, r.total].concat(T.topics.map((t) => (r.topics[t.id] || [0, 0]).join('/'))).concat([r.answers, r.seconds, r.at])));
    const csv = '﻿' + lines.map((l) => l.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'my-test-results-' + SET.key + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
  }

  document.addEventListener('ds:ready', () => {
    const p = new URLSearchParams(location.search), m = p.get('mode');
    if (m === 'post' || m === 'pre') mode = m;
    SET = DS.testSet(p.get('set'));
    document.title = 'แบบทดสอบก่อนเรียน / หลังเรียน ' + SET.label + ' ' + SET.name + ' | DataSense';
    $('test-title').textContent = 'แบบทดสอบก่อนเรียน / หลังเรียน · ' + SET.name;
    $('test-lead').textContent = SET.label + ' · วัดความรู้ 20 ข้อ ใช้เทียบพัฒนาการก่อนและหลังเรียนครบ ' + SET.periods + ' คาบ';
    DS.loadTest(SET).then((t) => { T = t; showStart(); }).catch((e) => { root.innerHTML = '<div class="err" style="display:block">' + esc(e.message) + '</div>'; });
  });
})();
