/* ==========================================================
   misses.js — ข้อที่ค้างทบทวน (จาก Store 'misses') ใช้ร่วมกันระหว่างหน้าแรกกับ review.html
   - open(data, misses) → รายการข้อที่ตอบผิดและยังไม่เคลียร์ และยังมีอยู่ในบทเรียน เรียงผิดมากสุดก่อน
   - หน้าแรก: แถบ "มีข้อค้างทบทวน N ข้อ" ใต้ภารกิจประจำวัน (ไม่แสดงถ้าไม่มีข้อค้าง) และตัวเลขบนการ์ดทางเข้า
   ข้อมูลอยู่ในเครื่องนักเรียน ไม่ส่งออกไปไหน · ตรวจด้วย node tools/verify-review.js
   ========================================================== */
(function (root) {
  'use strict';

  function find(data, id) {
    for (const l of data.lessons) {
      if (l.status !== 'ready') continue;
      const p = (l.practice || []).find((x) => x.id === id);
      if (p) return { item: p, kind: 'practice', no: l.no };
      const q = (l.quiz || []).find((x) => x.id === id);
      if (q) return { item: q, kind: 'quiz', no: l.no };
    }
    return null;
  }

  function open(data, misses) {
    misses = misses || {};
    return Object.keys(misses).filter((id) => !misses[id].cleared).map((id) => Object.assign({ id: id }, find(data, id), { miss: misses[id] }))
      .filter((x) => x.item)
      .sort((a, b) => (b.miss.n - a.miss.n) || (b.miss.t || 0) - (a.miss.t || 0));
  }

  const api = { open, find };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.Misses = api;

  /* ================= ฝั่งเบราว์เซอร์: หน้าแรก ================= */
  if (!root.document || !root.DS) return;
  const DS = root.DS;

  function paint(data) {
    const n = open(data, DS.Store.get('misses', {})).length;
    const link = document.querySelector('a.tool-card[href="review.html"]');
    if (link) {
      let pill = link.querySelector('.rv-pill');
      if (!pill) { pill = document.createElement('span'); pill.className = 'rv-pill'; link.querySelector('h3').appendChild(pill); }
      pill.hidden = !n;
      pill.textContent = n ? 'ค้าง ' + n + ' ข้อ' : '';
    }
    let el = document.getElementById('review-strip');
    if (!n) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('a');
      el.id = 'review-strip'; el.className = 'daily-strip rv-strip'; el.href = 'review.html';
      const after = document.getElementById('daily-strip') || document.getElementById('go-card');
      if (!after) return;
      after.after(el);
    }
    el.innerHTML = '<span class="ds-ic" aria-hidden="true">🔁</span><span class="ds-text"><b>มีข้อค้างทบทวน ' + n + ' ข้อ</b><small>ข้อที่เคยตอบผิด ลองใหม่ให้ถูกแล้วข้อนั้นจะหายไป</small></span><span class="ds-go">ทบทวน ➜</span>';
  }

  document.addEventListener('ds:ready', (e) => {
    if (document.body.dataset.page !== 'home') return;
    const data = e.detail, go = () => paint(data);
    go();
    setTimeout(go, 600);   // รอให้แถบภารกิจประจำวันสร้างเสร็จก่อน จะได้วางต่อท้ายถูกที่
    window.addEventListener('pageshow', (ev) => { if (ev.persisted) go(); });
  });
})(typeof window !== 'undefined' ? window : this);
