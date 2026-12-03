/* ==========================================================
   trail.js — แผนที่ผจญภัย: เส้นทางคดเคี้ยว คาบละ 1 ด่าน (หน้าแรก)
   - ด่านที่เรียนจบแล้วสว่างเป็นสีทอง เส้นทางหลังด่านนั้นสว่างตาม · ด่านต่อไปมีธง
   - ดาวใต้ชื่อด่านมาจากคะแนน "เช็กความเข้าใจ" ที่เก็บในเครื่อง
   - ท้ายแต่ละกลุ่มมีหีบสมบัติ เปิดเมื่อเรียนจบครบทุกคาบในกลุ่ม
   - ทุกด่านกดเข้าเรียนได้ ไม่มีการล็อกลำดับ · ไม่ส่งข้อมูลใด ๆ เพิ่ม
   ========================================================== */
(function (root) {
  'use strict';

  const BENDS = [30, 44, 70, 56];   // ตำแหน่งแนวนอนของด่าน (เปอร์เซ็นต์) วนซ้ำให้เส้นทางคดเคี้ยว
  const bend = (i) => BENDS[i % BENDS.length];
  const DECOR = { 4: ['🌲', '🍄', '🌼'], 5: ['⛰️', '☁️', '🦅'], other: ['🌴', '🐚', '⛵'] };
  const TEXT = { done: 'ผ่านด่านแล้ว', next: 'ด่านต่อไป', doing: 'กำลังเรียน', todo: 'ยังไม่เริ่ม', soon: 'ยังไม่เปิด' };

  // ดาวจากคะแนนเช็กความเข้าใจ: ยังไม่ทำ = 0 · ต่ำกว่าครึ่ง = 1 · ครึ่งขึ้นไป = 2 · ตั้งแต่ 80% = 3
  function stars(p) {
    const q = p && p.quiz;
    if (!q || !q.total) return 0;
    const r = q.score / q.total;
    return r >= 0.8 ? 3 : r >= 0.5 ? 2 : 1;
  }
  function state(lesson, p, nextNo) {
    if (lesson.status !== 'ready') return 'soon';
    if (p && p.done) return 'done';
    if (lesson.no === nextNo) return 'next';
    return p && p.visited ? 'doing' : 'todo';
  }

  /* opt = { chapter, nextNo, last (กลุ่มสุดท้ายของบท), progress(no), url(no), title(lesson), esc } */
  function html(lessons, opt) {
    const esc = opt.esc, decor = DECOR[opt.chapter] || DECOR.other;
    const way = (i, lit) => '<svg class="way' + (lit ? ' lit' : '') + '" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M' + bend(i) + ' 0 C' + bend(i) + ' 55 ' + bend(i + 1) + ' 45 ' + bend(i + 1) + ' 100"/></svg>';
    const place = (i) => ' style="--x:' + bend(i) + '"';
    const side = (i) => bend(i) < 50 ? 'to-right' : 'to-left';
    let got = 0;
    const stops = lessons.map((l, i) => {
      const p = opt.progress(l.no), st = state(l, p, opt.nextNo), n = stars(p), title = opt.title(l);
      if (st === 'done') got++;
      const label = 'คาบที่ ' + l.period + ' ' + title + ' · ' + TEXT[st] + (n ? ' · ได้ ' + n + ' ดาว' : '');
      const inner = '<span class="node" aria-hidden="true">' + (st === 'soon' ? '🔒' : l.period) + (st === 'done' ? '<i>✓</i>' : st === 'next' ? '<i class="flag">🚩</i>' : '') + '</span>' +
        '<span class="tag" aria-hidden="true"><small>' + (st === 'next' ? '<em>ด่านต่อไป</em> ' : '') + 'คาบที่ ' + l.period + '</small><b>' + esc(title) + '</b>' +
        (n ? '<span class="stars">' + '★'.repeat(n) + '<s>' + '★'.repeat(3 - n) + '</s></span>' : '') + '</span>';
      const open = st === 'soon' ? '<span class="hop" role="img"' : '<a class="hop" href="' + opt.url(l.no) + '"';
      return '<li class="stop is-' + st + ' ' + side(i) + '"' + place(i) + '>' + way(i, st === 'done') +
        (i % 3 === 1 ? '<span class="decor" aria-hidden="true">' + decor[((i - 1) / 3) % decor.length] + '</span>' : '') +
        open + ' aria-label="' + esc(label) + '">' + inner + (st === 'soon' ? '</span>' : '</a>') + '</li>';
    }).join('');
    const i = lessons.length, all = i > 0 && got === i;
    const prize = opt.last ? '🏆' : '🎁';
    const chest = '<li class="stop chest ' + (all ? 'is-done ' : '') + side(i) + '"' + place(i) + '><div class="hop">' +
      '<span class="node" aria-hidden="true">' + prize + '</span>' +
      '<span class="tag"><small>' + (opt.last ? 'ปลายทางของบท' : 'หีบสมบัติ') + '</small><b>' + (all ? '🎉 ผ่านครบทุกด่านแล้ว' : 'อีก ' + (i - got) + ' ด่านจะเปิดได้') + '</b></span></div></li>';
    return '<ol class="trail">' + stops + chest + '</ol>';
  }

  const api = { html, stars, state, bend };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Trail = api;
})(typeof window !== 'undefined' ? window : this);
