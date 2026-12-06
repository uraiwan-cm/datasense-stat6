/* ==========================================================
   continue.js — การ์ด "เรียนต่อ" บนสุดของหน้าแรก
   - เปิดคาบล่าสุดถ้ายังไม่จบ · จบแล้วพาไปคาบถัดไปของบทเดียวกัน
   - ใช้ข้อมูลที่เก็บในเครื่องอยู่แล้ว (ความก้าวหน้า XP) และ ds6.lastLesson (รหัสคาบที่เปิดล่าสุด) ไม่ส่งข้อมูลใด ๆ เพิ่ม
   ตรวจด้วย node tools/verify-continue.js
   ========================================================== */
(function (root) {
  'use strict';

  const started = (p) => !!(p && (p.visited || p.done || p.quiz || Object.keys(p.practice || {}).length));

  /* เลือกคาบที่จะพาไปต่อ
     คืน { lesson, why } · why = new (ยังไม่เคยเรียน) · resume (เรียนค้างไว้) · next (คาบถัดไป) · all (เรียนครบทุกคาบแล้ว lesson = null) */
  function pick(data, progress, lastNo, chapter) {
    const get = (no) => progress[no] || {};
    const ready = data.lessons.filter((l) => l.status === 'ready');
    if (!ready.length) return { lesson: null, why: 'all' };
    const inChapter = (ch) => ready.filter((l) => l.chapter === ch).sort((a, b) => a.period - b.period);
    const open = (l) => !get(l.no).done;
    const any = ready.some((l) => started(get(l.no)));
    const last = ready.find((l) => l.no === Number(lastNo));
    if (last && open(last)) return { lesson: last, why: started(get(last.no)) ? 'resume' : any ? 'next' : 'new' };
    const home = last ? last.chapter : chapter;
    const list = inChapter(home);
    let found = null;
    if (last) found = list.find((l) => l.period > last.period && open(l)) || list.find(open);
    else {
      // ยังไม่รู้คาบล่าสุด (ใช้เว็บมาก่อนมีการ์ดนี้ หรือเปิดจากเครื่องอื่น): คาบที่ค้างไว้ไกลที่สุดของบท ไม่มีก็คาบแรกที่ยังไม่จบ
      const doing = list.filter((l) => open(l) && started(get(l.no)));
      if (doing.length) return { lesson: doing[doing.length - 1], why: 'resume' };
      found = list.find(open);
    }
    if (!found) {
      // บทนี้จบครบแล้ว: ไปบทอื่น เริ่มจากภาคเรียนเดียวกัน เรียงตามเลขบทที่แสดง
      const info = (no) => data.chapters.find((c) => c.no === no) || {};
      const term = info(home).term || 2;
      const rank = (l) => { const c = info(l.chapter); return ((c.term || 2) === term ? 0 : 1000000) + (c.term || 2) * 10000 + (c.termNo || c.no) * 100 + l.period; };
      found = ready.filter(open).sort((a, b) => rank(a) - rank(b))[0] || null;
    }
    if (!found) return { lesson: null, why: 'all' };
    return { lesson: found, why: !any ? 'new' : started(get(found.no)) ? 'resume' : 'next' };
  }

  if (typeof module !== 'undefined' && module.exports) { module.exports = { pick, started }; return; }
  root.DSContinue = { pick };

  /* ================= ฝั่งเบราว์เซอร์ ================= */
  const DS = root.DS, S = DS.Store, esc = DS.esc;
  const KICKER = { new: '🚀 เริ่มต้นที่คาบนี้', resume: '📖 เรียนต่อจากที่ค้างไว้', next: '✨ คาบถัดไปของคุณ', all: '🎉 เรียนครบทุกคาบแล้ว' };
  const BUTTON = { new: '▶ เริ่มเรียนคาบที่ ', resume: '▶ เรียนต่อคาบที่ ', next: '▶ ไปคาบที่ ' };

  function html(data) {
    const progress = DS.Progress.all(), r = pick(data, progress, S.get('lastLesson', null), DS.currentChapter(data));
    const l = r.lesson;
    let level = '';
    if (root.Rewards && r.why !== 'new') {
      const x = root.Rewards.xp(), lv = root.Rewards.level(x);
      level = '<a class="go-level" href="#me"><span aria-hidden="true">' + lv.emoji + '</span><span class="go-lv"><span>ระดับ <b>' + esc(lv.name) + '</b> · ' + x + ' XP</span>' +
        '<span class="go-bar xp" aria-hidden="true"><i style="width:' + lv.pct + '%"></i></span>' +
        '<small>' + (lv.to ? 'อีก ' + (lv.to - x) + ' XP ถึงระดับถัดไป' : 'ถึงระดับสูงสุดแล้ว') + '</small></span></a>';
    }
    if (!l) {
      return { href: 'review.html', html: '<p class="go-kicker">' + KICKER.all + '</p>' + level +
        '<a class="btn btn-primary go-btn" href="review.html">🔁 ทบทวนข้อที่เคยผิด</a><a class="go-other" href="#learn">เลือกคาบที่อยากอ่านซ้ำ</a>' };
    }
    const list = DS.lessonsOf(data, l.chapter), done = list.filter((x) => (progress[x.no] || {}).done).length;
    const p = progress[l.no] || {}, right = Object.keys(p.practice || {}).filter((k) => p.practice[k]).length;
    const url = DS.lessonUrl(l.no);
    return { href: url, html: '<p class="go-kicker">' + KICKER[r.why] + '</p>' +
      '<div class="go-lesson"><span class="go-emoji" aria-hidden="true">' + l.emoji + '</span><div>' +
      '<b class="go-title">คาบที่ ' + l.period + ' · ' + esc(DS.plainTitle(l.title)) + '</b>' +
      '<small>' + esc(DS.chLabel(data, l.chapter)) + (right ? ' · ลองทำเองถูกแล้ว ' + right + ' จาก ' + l.practice.length + ' ข้อ' : '') + '</small></div></div>' +
      '<div class="go-progress"><span class="go-bar" role="progressbar" aria-label="ความคืบหน้าของบทนี้" aria-valuemin="0" aria-valuemax="' + list.length + '" aria-valuenow="' + done + '"><i style="width:' + Math.round(done / list.length * 100) + '%"></i></span>' +
      '<small>บทนี้จบแล้ว ' + done + ' จาก ' + list.length + ' คาบ</small></div>' +
      '<a class="btn btn-primary go-btn" href="' + url + '">' + BUTTON[r.why] + l.period + '</a>' + level +
      '<a class="go-other" href="#learn">เลือกคาบอื่น</a>' };
  }

  function paint(data) {
    const title = document.querySelector('.hero-text h1');
    if (!title) return;
    let card = document.getElementById('go-card');
    if (!card) {
      card = document.createElement('div');
      card.id = 'go-card'; card.className = 'go-card';
      card.setAttribute('role', 'region'); card.setAttribute('aria-label', 'เรียนต่อ');
      title.after(card);
      // มีปุ่มใหญ่ในการ์ดแล้ว ปุ่มเลือกบทเรียนเดิมจึงเป็นปุ่มรอง
      const old = document.querySelector('.hero-cta .btn-primary');
      if (old) old.classList.replace('btn-primary', 'btn-ghost');
    }
    const out = html(data);
    if (card._html !== out.html) { card.innerHTML = out.html; card._html = out.html; }
    const cta = document.getElementById('header-cta');
    if (cta) cta.href = out.href;
  }

  document.addEventListener('ds:ready', (e) => {
    const data = e.detail, again = () => paint(data);
    again();
    setTimeout(again, 400);                                   // หลัง rewards.js ให้แต้มเข้าเว็บประจำวัน
    document.addEventListener('ds:chapter', again);
    window.addEventListener('pageshow', (ev) => { if (ev.persisted) again(); });
  });
})(typeof window !== 'undefined' ? window : this);
