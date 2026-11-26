/* ==========================================================
   present.js — โหมดนำเสนอสำหรับครู (ฉายผ่านโปรเจกเตอร์) ในหน้าบทเรียน
   - แสดงทีละ "สไลด์": จุดประสงค์ · ชวนคิด · เนื้อหาแยกตามหัวข้อย่อย · ตัวอย่างทีละข้อ · ลองทำเอง · สรุป · เช็กความเข้าใจ
   - ใช้ DOM ที่ lesson.js สร้างไว้แล้ว (ไม่สร้างเนื้อหาซ้ำ) แค่ซ่อน/แสดงและขยายตัวอักษร
   - คีย์ลัด: → PageDown ไปสไลด์ถัดไป · ← PageUp ย้อนกลับ · ↑ ↓ เลื่อนอ่านในสไลด์ที่ยาว · Home/End · S เปิด/ปิดวิธีทำ · F เต็มจอ · + − ขนาดตัวอักษร · Esc ออก · P เข้า/ออกโหมดนำเสนอ
   ========================================================== */
(function () {
  'use strict';
  if (document.body.dataset.page !== 'lesson') return;
  const DS = window.DS, S = DS && DS.Store;
  let slides = [], cur = 0, on = false, bar = null, zoom = S ? S.get('presentZoom', 1.25) : 1.25;
  const root = () => document.getElementById('lesson-root');
  const isField = (t) => t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || (t && t.isContentEditable);

  const titleOf = (sec) => { const h = sec.querySelector('h2'); if (!h) return ''; const c = h.cloneNode(true); c.querySelectorAll('.num').forEach((n) => n.remove()); return c.textContent.trim(); };

  /* ---------- แบ่งสไลด์จาก DOM ที่มีอยู่ ---------- */
  function build() {
    slides = [];
    root().querySelectorAll('.lsec').forEach((sec) => {
      const card = sec.querySelector(':scope > .card');
      sec.removeAttribute('data-multi');
      if (sec.id === 'sec-concept') {
        let g = -1; sec.dataset.multi = '1';
        Array.from(card.children).forEach((el) => {
          if (el.tagName === 'H2') return;
          if (el.tagName === 'H3' || g < 0) g++;
          el.dataset.sl = g;
        });
        for (let i = 0; i <= g; i++) slides.push({ sec, sl: String(i), label: 'เนื้อหา ' + (i + 1) });
      } else if (sec.id === 'sec-ex') {
        sec.dataset.multi = '1';
        card.querySelectorAll(':scope > .ex').forEach((ex, i) => { ex.dataset.sl = i; slides.push({ sec, sl: String(i), label: 'ตัวอย่างที่ ' + (i + 1) }); });
      } else {
        slides.push({ sec, sl: null, label: titleOf(sec) });
      }
    });
  }

  function show(i) {
    cur = Math.max(0, Math.min(slides.length - 1, i));
    const s = slides[cur];
    root().querySelectorAll('.lsec').forEach((x) => x.classList.toggle('sl-on', x === s.sec));
    root().querySelectorAll('[data-sl]').forEach((x) => x.classList.toggle('sl-cur', s.sl !== null && x.parentElement.parentElement === s.sec && x.dataset.sl === s.sl));
    s.sec.scrollTop = 0;
    paintBar();
    try { history.replaceState(null, '', '#present-' + (cur + 1)); } catch (e) { /* ignore */ }
  }
  const next = () => show(cur + 1), prev = () => show(cur - 1);

  function toggleSolution() {
    const s = slides[cur]; if (!s) return;
    const scope = s.sl !== null ? s.sec.querySelector('.ex.sl-cur') : s.sec;
    const b = scope && scope.querySelector('.reveal-btn, #warm-btn');
    if (b) b.click();
  }

  /* ---------- แถบควบคุม ---------- */
  function paintBar() {
    if (!bar) return;
    bar.querySelector('.pr-count').textContent = (cur + 1) + ' / ' + slides.length;
    bar.querySelector('.pr-label').textContent = slides[cur].label;
    bar.querySelector('.pr-prog i').style.width = ((cur + 1) / slides.length * 100) + '%';
    bar.querySelector('[data-a="prev"]').disabled = cur === 0;
    bar.querySelector('[data-a="next"]').disabled = cur === slides.length - 1;
  }
  function mkBar() {
    bar = document.createElement('div');
    bar.className = 'pr-bar no-print'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'ควบคุมโหมดนำเสนอ');
    bar.innerHTML = '<div class="pr-prog"><i></i></div><div class="pr-row">' +
      '<button type="button" data-a="prev" aria-label="สไลด์ก่อนหน้า">◀</button><span class="pr-count" aria-live="polite"></span><button type="button" data-a="next" aria-label="สไลด์ถัดไป">▶</button>' +
      '<span class="pr-label"></span><span class="pr-sp"></span>' +
      '<button type="button" data-a="sol" title="เปิด/ปิดวิธีทำ (S)">👀 วิธีทำ</button><button type="button" data-a="dec" aria-label="ลดขนาดตัวอักษร">A−</button><button type="button" data-a="inc" aria-label="เพิ่มขนาดตัวอักษร">A+</button>' +
      '<button type="button" data-a="fs" title="เต็มจอ (F)">⛶</button><button type="button" data-a="exit" title="ออก (Esc)">✕ ออก</button></div>';
    bar.addEventListener('click', (e) => {
      const a = e.target.closest('button'); if (!a) return;
      ({ prev, next, sol: toggleSolution, dec: () => setZoom(zoom - 0.1), inc: () => setZoom(zoom + 0.1), fs: fullscreen, exit })[a.dataset.a]();
    });
    document.body.appendChild(bar);
  }
  function setZoom(z) { zoom = Math.max(0.9, Math.min(2, Math.round(z * 100) / 100)); document.documentElement.style.setProperty('--pz', zoom); if (S) S.set('presentZoom', zoom); }
  function fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => { /* ผู้ใช้ปฏิเสธ */ });
  }

  /* ---------- เข้า/ออก ---------- */
  function enter(start) {
    if (on || !root().querySelector('.lsec')) return;
    build(); if (!slides.length) return;
    on = true; setZoom(zoom);
    document.documentElement.classList.add('presenting');
    mkBar(); show(start || 0);
    if (DS && DS.toast) DS.toast('โหมดนำเสนอ: กด → เพื่อไปต่อ · S ดูวิธีทำ · Esc ออก');
  }
  function exit() {
    if (!on) return;
    on = false; document.documentElement.classList.remove('presenting');
    root().querySelectorAll('.sl-on, .sl-cur').forEach((x) => x.classList.remove('sl-on', 'sl-cur'));
    if (bar) { bar.remove(); bar = null; }
    if (document.fullscreenElement) document.exitFullscreen();
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ }
  }

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (isField(e.target)) return;
    const k = e.key;
    if (!on) { if (k === 'p' || k === 'P') { enter(0); e.preventDefault(); } return; }
    if (k === 'ArrowRight' || k === 'PageDown') { next(); e.preventDefault(); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { prev(); e.preventDefault(); }
    else if (k === 'Home') { show(0); e.preventDefault(); }
    else if (k === 'End') { show(slides.length - 1); e.preventDefault(); }
    else if (k === 's' || k === 'S') toggleSolution();
    else if (k === 'f' || k === 'F') fullscreen();
    else if (k === '+' || k === '=') setZoom(zoom + 0.1);
    else if (k === '-' || k === '_') setZoom(zoom - 0.1);
    else if (k === 'Escape') { if (!document.fullscreenElement) exit(); }
    else if (k === 'p' || k === 'P') exit();
  });

  /* ---------- ปุ่มเข้าโหมดนำเสนอ ---------- */
  function addButton() {
    const hero = document.querySelector('.lesson-hero .container');
    if (!hero || document.getElementById('present-btn')) return;
    const b = document.createElement('button');
    b.id = 'present-btn'; b.type = 'button'; b.className = 'btn btn-ghost btn-sm no-print present-btn';
    b.innerHTML = '🎬 โหมดนำเสนอ <kbd>P</kbd>'; b.title = 'ฉายทีละสไลด์ ตัวอักษรใหญ่ สำหรับครูใช้กับโปรเจกเตอร์';
    b.addEventListener('click', () => enter(0));
    hero.appendChild(b);
    const m = /^#present-(\d+)$/.exec(location.hash);
    if (m) setTimeout(() => enter(Number(m[1]) - 1), 600);
  }
  let tries = 0;
  const t = setInterval(() => { addButton(); if (document.getElementById('present-btn') || ++tries > 40) clearInterval(t); }, 250);
})();
