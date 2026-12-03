/* ==========================================================
   transition.js — เปลี่ยนหน้าแบบนุ่มนวล (โหลดใน <head> ของทุกหน้า)
   - เบราว์เซอร์ที่รองรับ View Transitions: หน้าเก่าจางออก หน้าใหม่เลื่อนเข้า
     คาบถัดไปเลื่อนจากขวา คาบก่อนหน้าเลื่อนจากซ้าย (กติกาแอนิเมชันอยู่ใน css/transition.css)
   - ทุกเบราว์เซอร์: แถบโหลดเล็ก ๆ ด้านบนตอนกดลิงก์ และเนื้อหาบทเรียนค่อย ๆ ปรากฏ
   - ไม่ดักหรือหน่วงการกดลิงก์ เบราว์เซอร์ที่ไม่รองรับก็เปลี่ยนหน้าตามปกติ · ไม่ส่งข้อมูลใด ๆ
   ========================================================== */
(function (root) {
  'use strict';

  function place(url) {
    let p = '';
    try { p = new URL(url).pathname; } catch (e) { return null; }
    const m = p.match(/\/lessons\/lesson-(\d+)\.html$/);
    if (m) { const no = Number(m[1]); return { lesson: no, chapter: no < 100 ? 3 : Math.floor(no / 100) }; }
    return { home: /\/(index\.html)?$/.test(p) && !/\/tools\/(index\.html)?$/.test(p) };
  }

  // ทิศของการเปลี่ยนหน้า: next/prev = คาบถัดไป/ก่อนหน้าในบทเดียวกัน · in/out = เข้า/ออกจากบทเรียนจากหน้าแรก · '' = จางธรรมดา
  function direction(from, to) {
    const a = from && place(from), b = to && place(to);
    if (!a || !b) return '';
    if (a.lesson && b.lesson) return a.chapter === b.chapter && a.lesson !== b.lesson ? (b.lesson > a.lesson ? 'next' : 'prev') : '';
    if (a.home && b.lesson) return 'in';
    if (a.lesson && b.home) return 'out';
    return '';
  }

  // ลิงก์ที่จะพาไปหน้าอื่นของเว็บนี้ในแท็บเดิม (ใช้ตัดสินว่าจะแสดงแถบโหลดไหม)
  function leaves(link, here, ev) {
    if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return false;
    if (!link.href || link.hasDownload || (link.target && link.target !== '_self')) return false;
    let u, h;
    try { u = new URL(link.href); h = new URL(here); } catch (e) { return false; }
    return u.protocol === h.protocol && u.host === h.host && (u.pathname !== h.pathname || u.search !== h.search);
  }

  const api = { direction, leaves };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  const doc = root.document, html = doc.documentElement;

  // ต้องผูกก่อนหน้าใหม่ถูกวาดครั้งแรก ไฟล์นี้จึงอยู่ใน <head>
  root.addEventListener('pagereveal', (e) => {
    if (!e.viewTransition) return;
    const act = root.navigation && root.navigation.activation;
    const dir = direction(act && act.from && act.from.url, root.location.href);
    if (!dir) return;
    html.dataset.nav = dir;
    const clear = () => { delete html.dataset.nav; };
    e.viewTransition.finished.then(clear, clear);
  });

  let timer = 0, bar = null;
  function done() { clearTimeout(timer); if (bar) { bar.remove(); bar = null; } }
  function loading() {
    done();
    timer = setTimeout(() => {                       // หน้าที่โหลดเร็วมากไม่ต้องกะพริบแถบ
      bar = doc.createElement('div');
      bar.className = 'nav-bar';
      bar.setAttribute('aria-hidden', 'true');
      doc.body.appendChild(bar);
      timer = setTimeout(done, 10000);
    }, 120);
  }
  root.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (a && leaves({ href: a.href, target: a.target, hasDownload: a.hasAttribute('download') }, root.location.href, e)) loading();
  });
  root.addEventListener('pageshow', done);
  root.addEventListener('pagehide', done);

  // หน้าบทเรียนสร้างเนื้อหาหลังโหลดข้อมูล ให้ค่อย ๆ ปรากฏแทนการเด้งขึ้นมา
  doc.addEventListener('ds:ready', () => {
    const main = doc.body.dataset.page === 'lesson' && doc.querySelector('main');
    if (!main) return;
    main.classList.add('ds-arrive');
    setTimeout(() => main.classList.remove('ds-arrive'), 900);
  });
})(typeof window !== 'undefined' ? window : this);
