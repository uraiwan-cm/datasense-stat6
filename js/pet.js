/* ==========================================================
   pet.js — "น้องจุด" เพื่อนเรียนมุมจอ (หน้าแรก หน้าบทเรียน หน้าทบทวน)
   - ตอบสนองตอนตอบข้อลองทำเอง / เช็กความเข้าใจ / โจทย์ฝึกสุ่ม และตอนกดเรียนจบคาบ (เหตุการณ์ ds:answer)
   - กดที่ตัวเพื่อฟังเกร็ดของบทที่กำลังเรียน · กด "ซ่อน" ได้ จำค่าไว้ในเครื่อง
   - ไม่บอกคำตอบ ไม่ส่งข้อมูลใด ๆ · ไม่ใส่ในหน้าแบบทดสอบก่อน/หลังเรียน แบบสอบถาม และหน้าครู
   ========================================================== */
(function (root) {
  'use strict';

  const TIPS = {
    4: [
      'ลำดับเลขคณิตมีผลต่างของพจน์ที่ติดกันคงที่ พจน์ทั่วไปคือ aₙ = a₁ + (n − 1)d',
      'ลำดับเรขาคณิตมีอัตราส่วนของพจน์ที่ติดกันคงที่ พจน์ทั่วไปคือ aₙ = a₁rⁿ⁻¹',
      'ผลบวก n พจน์แรกของอนุกรมเลขคณิตคือ Sₙ = n(a₁ + aₙ) ÷ 2',
      'อนุกรมเรขาคณิตอนันต์ที่ |r| < 1 ลู่เข้า ผลบวกคือ a₁ ÷ (1 − r)',
      'พจน์เข้าใกล้ 0 ยังสรุปไม่ได้ว่าอนุกรมลู่เข้า เช่น 1 + 1/2 + 1/3 + … ลู่ออก'
    ],
    5: [
      'ลิมิตดูว่า f(x) เข้าใกล้ค่าใดเมื่อ x เข้าใกล้ a ค่านั้นไม่จำเป็นต้องเท่ากับ f(a)',
      'ลิมิตที่จุดหนึ่งหาค่าได้ เมื่อลิมิตซ้ายและลิมิตขวาหาค่าได้และเท่ากัน',
      'แทนค่าแล้วได้ 0/0 ยังสรุปคำตอบไม่ได้ ลองแยกตัวประกอบหรือคูณด้วยสังยุค',
      'f′(a) คือความชันของเส้นสัมผัสกราฟที่ x = a',
      'หาปริพันธ์ไม่จำกัดเขตแล้ว อย่าลืมบวกค่าคงตัว c'
    ],
    stats: [
      'ฉันคือ “ค่าผิดปกติ” ถ้าข้อมูลต่ำกว่า Q₁ − 1.5×IQR หรือสูงกว่า Q₃ + 1.5×IQR จะนับว่าหลุดกรอบแบบฉัน',
      'ก่อนหามัธยฐาน อย่าลืมเรียงข้อมูลจากน้อยไปมาก',
      'ถ้ามีค่าสูงมาก ๆ ค่าเฉลี่ยจะถูกดึงตาม แต่มัธยฐานมักเปลี่ยนน้อยกว่า',
      'IQR = Q₃ − Q₁ บอกความกว้างของข้อมูลช่วงกลางประมาณครึ่งหนึ่ง',
      'เจอค่าผิดปกติอย่าเพิ่งตัดทิ้ง ตรวจก่อนว่าบันทึกผิด หรือเป็นค่าจริงที่น่าสนใจ'
    ]
  };
  const tipsFor = (chapter) => TIPS[chapter] || TIPS.stats;

  const GOOD = ['ถูกต้อง! เก่งมากเลย', 'ใช่เลย! คิดได้ดีมาก', 'เยี่ยม! ไปต่อกันเลย', 'ทำได้แล้ว ฉันดีใจด้วย'];
  const TRY = 'ไม่เป็นไรนะ ลองคิดอีกรอบ';

  // 25 พ.ย.–5 ม.ค. ใส่หมวกซานตา (ช่วงเดียวกับไฟคริสต์มาส)
  function hatFor(date) {
    const md = (date.getMonth() + 1) * 100 + date.getDate();
    return md >= 1125 || md <= 105;
  }

  /* state = {good, bad} นับตอบถูก/ผิดติดกัน · ev = {kind:'practice'|'quiz'|'drill'|'quizAll'|'done', ok, hint, right, total} */
  function react(state, ev) {
    if (ev.kind === 'done') return { mood: 'cheer', text: 'จบคาบแล้ว! เก่งที่สุดเลย 🎉' };
    if (ev.kind === 'quizAll') {
      const r = ev.total ? ev.right / ev.total : 0, score = ev.right + ' / ' + ev.total;
      if (r >= 0.8) return { mood: 'cheer', text: 'สุดยอด! เช็กความเข้าใจได้ ' + score };
      if (r >= 0.5) return { mood: 'happy', text: 'ได้ ' + score + ' ดีเลย ลองดูคำอธิบายข้อที่พลาดนะ' };
      return { mood: 'think', text: 'ได้ ' + score + ' ลองทบทวนเนื้อหา แล้วกด “ทำใหม่” ได้นะ' };
    }
    if (ev.ok) {
      state.good++; state.bad = 0;
      return state.good >= 3
        ? { mood: 'cheer', text: 'ถูกติดกัน ' + state.good + ' ข้อแล้ว! ฟอร์มดีมาก 🔥' }
        : { mood: 'happy', text: GOOD[(state.good - 1) % GOOD.length] };
    }
    state.bad++; state.good = 0;
    if (state.bad >= 2) {
      if (ev.kind === 'practice' && ev.hint) return { mood: 'think', text: 'ลองกด “💡 ขอคำใบ้” ดูไหม' };
      if (ev.kind === 'drill') return { mood: 'think', text: 'ลองอ่าน “วิธีคิด” ของข้อนี้ก่อนไปข้อต่อไปนะ' };
      return { mood: 'think', text: 'ลองย้อนอ่านเนื้อหาหรือตัวอย่างอีกรอบ แล้วค่อยตอบใหม่นะ' };
    }
    // โจทย์ฝึกสุ่มเฉลยทันที จึงไม่ชวนให้ตอบข้อเดิมอีก
    if (ev.kind === 'drill') return { mood: 'think', text: 'ไม่เป็นไรนะ ดูวิธีคิดแล้วลองข้อต่อไป' };
    return { mood: 'think', text: TRY };
  }

  /* ctx = {page, period, done, visited, nextPeriod} */
  function hello(ctx) {
    if (ctx.page === 'lesson') {
      if (ctx.done) return 'คาบที่ ' + ctx.period + ' เรียนจบแล้ว มาทบทวนกันนะ';
      return ctx.visited ? 'กลับมาแล้ว! เรียนคาบที่ ' + ctx.period + ' ต่อกันนะ' : 'สวัสดี! คาบที่ ' + ctx.period + ' ฉันจะเรียนเป็นเพื่อนเอง';
    }
    if (ctx.page === 'review') return 'ข้อที่เคยผิดคือขุมทรัพย์ ค่อย ๆ เคลียร์ทีละข้อนะ';
    return ctx.nextPeriod ? 'สวัสดี! ด่านต่อไปคือคาบที่ ' + ctx.nextPeriod : 'สวัสดี! กดตัวฉันเพื่อฟังเกร็ดได้นะ';
  }

  const api = { TIPS, tipsFor, hatFor, react, hello };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  /* ---------- หน้าตาและพฤติกรรมในหน้าเว็บ ---------- */
  const DS = root.DS;
  if (!DS) return;
  const eye = (x) => '<g class="pet-eye"><circle cx="' + x + '" cy="33" r="5.4" fill="#fff"/><circle cx="' + (x + 1) + '" cy="34" r="2.7" fill="#0f1b3d"/><circle cx="' + (x + 2) + '" cy="32.8" r="1" fill="#fff"/></g>';
  const line = (d, w) => '<path d="' + d + '" fill="none" stroke="#fff" stroke-width="' + (w || 3) + '" stroke-linecap="round"/>';
  const HAT = '<g><path d="M22 20 C26 3 46 0 56 12 L48 19 Z" fill="#dc2626" stroke="#fff" stroke-width="1.5"/><rect x="19" y="16" width="34" height="8" rx="4" fill="#fff" stroke="#cbd5e1"/><circle cx="57" cy="13" r="5" fill="#fff" stroke="#cbd5e1"/></g>';
  const face = (hat) => '<svg viewBox="0 0 72 66" aria-hidden="true">' +
    '<ellipse class="pet-wing w1" cx="12" cy="29" rx="12" ry="7.5"/><ellipse class="pet-wing w2" cx="60" cy="29" rx="12" ry="7.5"/>' +
    '<circle cx="36" cy="40" r="23" fill="#ec4899" stroke="#fff" stroke-width="3"/>' +
    '<circle cx="21" cy="45" r="3.6" fill="#fbcfe8"/><circle cx="51" cy="45" r="3.6" fill="#fbcfe8"/>' +
    '<g class="f f-happy">' + eye(28) + eye(44) + line('M29 47 q7 7 14 0') + '</g>' +
    '<g class="f f-cheer">' + line('M23 35 q5 -7 10 0') + line('M39 35 q5 -7 10 0') + '<path d="M28 45 h16 q-2 12 -8 12 q-6 0 -8 -12 Z" fill="#fff"/></g>' +
    '<g class="f f-think">' + eye(28) + eye(44) + line('M30 51 q6 -3 12 0') + line('M23 24 l9 2', 2.4) + '</g>' +
    '<g class="f f-sleep">' + line('M23 34 q5 4 10 0') + line('M39 34 q5 4 10 0') + '<circle cx="36" cy="50" r="2.6" fill="#fff"/></g>' +
    (hat ? HAT : '') + '</svg>';

  function init(data) {
    const page = document.body.dataset.page || 'home';
    const state = { good: 0, bad: 0 };
    const reduced = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const chapter = () => DS.currentChapter(data);
    let on = DS.Store.get('pet', true), tip = -1, hideTimer = 0, moodTimer = 0, idleTimer = 0;

    const box = document.createElement('aside');
    box.className = 'pet no-print';
    box.dataset.page = page;
    box.setAttribute('aria-label', 'น้องจุด เพื่อนเรียน');
    box.innerHTML =
      '<div class="pet-bubble" hidden><p class="pet-text"></p><div class="pet-acts" hidden>' +
        '<button type="button" data-a="tip">อีกเกร็ดหนึ่ง</button><a data-a="go" hidden>ไปด่านต่อไป ➜</a><button type="button" data-a="off">ซ่อนน้องจุด</button></div></div>' +
      '<button type="button" class="pet-body" data-a="body">' + face(hatFor(new Date())) + '<span class="pet-z" aria-hidden="true">z z</span></button>';
    document.body.appendChild(box);
    const bubble = box.querySelector('.pet-bubble'), text = box.querySelector('.pet-text'), acts = box.querySelector('.pet-acts'),
      body = box.querySelector('.pet-body'), go = box.querySelector('[data-a="go"]');

    const next = () => {
      const list = DS.lessonsOf(data, chapter()).filter((l) => l.status === 'ready');
      return list.find((l) => DS.Progress.status(l.no) === 'doing') || list.find((l) => DS.Progress.status(l.no) === 'todo');
    };
    function mood(m, ms) {
      clearTimeout(moodTimer);
      box.dataset.mood = m;
      if (ms) moodTimer = setTimeout(() => { box.dataset.mood = 'happy'; }, ms);
    }
    function close() { clearTimeout(hideTimer); bubble.hidden = true; }
    function say(msg, opt) {
      const o = opt || {};
      clearTimeout(hideTimer);
      text.setAttribute('aria-live', o.menu ? 'polite' : 'off');   // ผลตอบทันทีมีข้อความในบทเรียนอยู่แล้ว ไม่ต้องอ่านซ้ำ
      text.textContent = msg;
      acts.hidden = !o.menu;
      bubble.classList.toggle('menu', !!o.menu);
      bubble.hidden = false;
      if (!o.menu) hideTimer = setTimeout(close, o.ms || 4200);
    }
    function paintOn() {
      box.classList.toggle('off', !on);
      const label = on ? 'น้องจุด กดเพื่อฟังเกร็ด' : 'เรียกน้องจุดกลับมา';
      body.setAttribute('aria-label', label); body.title = label;
      if (!on) { close(); mood('happy'); }
    }
    function showTip() {
      const tips = tipsFor(chapter());
      tip = (tip + 1) % tips.length;
      const n = page === 'home' && next();
      go.hidden = !n;
      if (n) go.href = DS.lessonUrl(n.no);
      mood('happy');
      say(tips[tip], { menu: true });
    }
    function jump() {
      if (reduced) return;
      box.classList.remove('jump'); void box.offsetWidth; box.classList.add('jump');
    }
    // ไม่มีการใช้งานในหน้าบทเรียน 2 นาที น้องจุดจะหลับ
    function awake() {
      clearTimeout(idleTimer);
      if (box.dataset.mood === 'sleep') mood('happy');
      if (page === 'lesson') idleTimer = setTimeout(() => { if (on && bubble.hidden) mood('sleep'); }, 120000);
    }

    box.addEventListener('click', (e) => {
      const el = e.target.closest('[data-a]');
      if (!el) return;
      const a = el.dataset.a;
      if (a === 'body') {
        if (!on) { on = true; DS.Store.set('pet', true); paintOn(); jump(); say('กลับมาแล้ว! คิดถึงจัง'); return; }
        if (!bubble.hidden && !acts.hidden) close(); else showTip();
      } else if (a === 'tip') showTip();
      else if (a === 'off') { on = false; DS.Store.set('pet', false); paintOn(); body.focus(); }
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !bubble.hidden) close(); });
    document.addEventListener('ds:answer', (e) => {
      if (!on) return;
      const r = react(state, e.detail);
      mood(r.mood, 5000);
      if (r.mood === 'cheer') jump();
      say(r.text);
    });
    document.addEventListener('ds:chapter', () => { tip = -1; close(); });
    ['pointerdown', 'keydown', 'scroll'].forEach((t) => root.addEventListener(t, awake, { passive: true }));

    // หน้าแรกมีน้องจุดบินอยู่ในสวนแล้ว เมื่อเลื่อนถึงสวนให้ตัวมุมจอหลบ
    const garden = document.querySelector('#garden');
    if (garden && root.IntersectionObserver) new IntersectionObserver((es) => { box.classList.toggle('away', es[0].isIntersecting); }, { threshold: 0.05 }).observe(garden);

    mood('happy');
    paintOn();
    awake();
    if (on) setTimeout(() => {
      if (!bubble.hidden) return;
      const no = Number(document.body.dataset.lesson), l = data.lessons.find((x) => x.no === no), p = l ? DS.Progress.get(no) : {}, n = next();
      say(hello({ page, period: l && l.period, done: p.done, visited: DS.openedBefore, nextPeriod: n && n.period }));
    }, 1200);
  }

  // จำไว้ก่อน lesson.js จะบันทึกว่า "เคยเปิด" ว่าคาบนี้เคยเปิดมาแล้วหรือไม่
  const first = Number(document.body.dataset.lesson);
  if (first) DS.openedBefore = !!DS.Progress.get(first).visited;
  document.addEventListener('ds:ready', (e) => init(e.detail));
})(typeof window !== 'undefined' ? window : this);
