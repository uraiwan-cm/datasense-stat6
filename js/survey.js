/* ==========================================================
   survey.js — แบบประเมินความพึงพอใจ (Likert 5 ระดับ 10 ข้อ + ข้อเสนอแนะ)
   เก็บใน localStorage 'ds6.surveys' และส่ง Google Sheets (type = 'survey')
   ========================================================== */
(function () {
  'use strict';
  const DS = window.DS, esc = DS.esc, $ = (id) => document.getElementById(id);
  const ITEMS = [
    ['content', 'เนื้อหาในแต่ละคาบอ่านแล้วเข้าใจง่าย'],
    ['examples', 'ตัวอย่างโจทย์พร้อมวิธีทำช่วยให้เข้าใจมากขึ้น'],
    ['practice', 'แบบฝึกหัดและเฉลยอัตโนมัติช่วยให้ฝึกได้ด้วยตนเอง'],
    ['visual', 'ภาพ แผนภาพ และแอนิเมชันช่วยให้เห็นภาพชัดเจน'],
    ['tools', 'เครื่องมือช่วยคิด (กราฟ/เครื่องคำนวณ) เป็นประโยชน์'],
    ['usable', 'เว็บไซต์ใช้งานง่าย หาเมนูและบทเรียนได้สะดวก'],
    ['pace', 'เรียนด้วยตนเองตามจังหวะของฉันได้'],
    ['confidence', 'ฉันมั่นใจมากขึ้นในการวิเคราะห์ข้อมูลเชิงปริมาณ'],
    ['real', 'ฉันนำสิ่งที่เรียนไปใช้อ่านข้อมูลในชีวิตจริงได้'],
    ['overall', 'โดยรวมแล้วฉันพึงพอใจกับการเรียนด้วยเว็บไซต์นี้']
  ];
  const LEVELS = ['น้อยที่สุด', 'น้อย', 'ปานกลาง', 'มาก', 'มากที่สุด'];
  window.SURVEY_ITEMS = ITEMS;
  const root = $('survey-root');

  function form() {
    const st = DS.Store.get('student', null) || {};
    root.innerHTML =
      '<form id="sv" novalidate><div class="form-card"><h2 style="font-family:var(--font-head);margin-top:0">ข้อมูลผู้ตอบ</h2>' +
      '<label>ชื่อ-นามสกุล<input name="name" required value="' + esc(st.name || '') + '" autocomplete="name"></label>' +
      '<div class="m-row"><label>เลขที่<input name="number" inputmode="numeric" required value="' + esc(st.number || '') + '"></label><label>ห้อง<input name="room" required value="' + esc(st.room || '') + '"></label></div>' +
      '<p class="hint">เลือกระดับความคิดเห็น 1 (น้อยที่สุด) ถึง 5 (มากที่สุด) คำตอบไม่มีถูกผิด และไม่มีผลต่อคะแนน</p></div>' +
      ITEMS.map((it, i) =>
        '<fieldset class="q-card" id="s-' + i + '" style="border:1px solid var(--border)"><legend class="sr-only">ข้อ ' + (i + 1) + '</legend><span class="q-no">' + (i + 1) + '</span><span class="q-text">' + esc(it[1]) + '</span>' +
        '<div class="likert">' + LEVELS.map((l, k) => '<label><input type="radio" name="s' + i + '" value="' + (k + 1) + '"><b>' + (k + 1) + '</b>' + l + '</label>').join('') + '</div></fieldset>').join('') +
      '<div class="form-card"><label>สิ่งที่ชอบที่สุดในเว็บไซต์นี้<textarea name="liked" rows="3"></textarea></label><label>สิ่งที่อยากให้ปรับปรุง<textarea name="improve" rows="3"></textarea></label>' +
      '<div id="sv-err" class="err" role="alert"></div><div class="row" style="margin-top:12px"><button class="btn btn-primary" type="submit">ส่งแบบประเมิน</button></div></div></form>';
    $('sv').addEventListener('change', (e) => { const c = e.target.closest('.q-card'); if (c) c.classList.remove('missing'); });
    $('sv').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(e.target), name = String(f.get('name')).trim(), number = String(f.get('number')).trim(), room = String(f.get('room')).trim();
      const miss = ITEMS.map((_, i) => i).filter((i) => !f.get('s' + i));
      miss.forEach((i) => $('s-' + i).classList.add('missing'));
      if (!name || !number || !room) { $('sv-err').textContent = 'กรุณากรอกชื่อ เลขที่ และห้อง'; return; }
      if (miss.length) { $('sv-err').textContent = 'ยังไม่ได้ตอบข้อ ' + miss.map((i) => i + 1).join(', '); $('s-' + miss[0]).scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      DS.Store.set('student', { name, number, room });
      const scores = ITEMS.map((_, i) => Number(f.get('s' + i)));
      const rec = { id: 's' + Date.now().toString(36), uid: window.Tracker ? window.Tracker.uid() : '', name, number, room, scores, mean: scores.reduce((a, b) => a + b, 0) / scores.length,
        liked: String(f.get('liked')).trim(), improve: String(f.get('improve')).trim(), at: new Date().toISOString(), sent: false };
      if (window.Tracker) rec.sent = window.Tracker.post('survey', rec);
      const all = DS.Store.get('surveys', []); all.push(rec); DS.Store.set('surveys', all);
      thanks(rec);
    });
  }
  function thanks(rec) {
    root.innerHTML = '<div class="form-card score-big"><div style="font-size:3rem" aria-hidden="true">🙏</div><h2 style="font-family:var(--font-head)">ขอบคุณสำหรับความคิดเห็น</h2>' +
      '<p>คะแนนเฉลี่ยที่คุณให้ <b>' + rec.mean.toFixed(2) + '</b> จาก 5</p>' +
      '<p class="hint">' + (rec.sent ? '📤 ส่งให้ครูแล้ว (สำรองในเครื่องด้วย)' : '💾 บันทึกในเครื่องนี้แล้ว') + '</p>' +
      '<div class="row" style="justify-content:center"><a class="btn btn-primary btn-sm" href="index.html">กลับหน้าแรก</a></div></div>';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  document.addEventListener('ds:ready', () => { if (root) form(); });
})();
