/* ==========================================================
   app.js — ส่วนแกนกลางที่ใช้ร่วมกันทุกหน้า
   - จัดเก็บความคืบหน้า (localStorage)   - โหมดมืด/สว่าง
   - Header/Footer   - โหลดข้อมูลบทเรียนจาก data/lessons.json
   - หน้าแรก (การ์ดกลุ่มเนื้อหา + แผนที่การเรียนรู้)
   ========================================================== */
(function () {
  'use strict';

  document.documentElement.classList.add('js');
  const BASE = document.body.dataset.base || '';      // '' สำหรับหน้าแรก, '../' สำหรับหน้าใน lessons/
  const PREFIX = 'ds6.';

  /* ---------- 1) ที่เก็บข้อมูลในเบราว์เซอร์ (ปลอดภัยถ้าเบราว์เซอร์บล็อก localStorage) ---------- */
  const Store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(PREFIX + key); return v === null ? fallback : JSON.parse(v); } catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); return true; } catch (e) { return false; }
    }
  };

  /* ความคืบหน้าราย "คาบ": { "1": {visited, done, practice:{id:true}, quiz:{score,total}} } */
  const Progress = {
    all() { return Store.get('progress', {}); },
    get(no) { return Progress.all()[no] || {}; },
    update(no, patch) {
      const all = Progress.all();
      all[no] = Object.assign({}, all[no], patch);
      Store.set('progress', all);
      return all[no];
    },
    status(no) {
      const p = Progress.get(no);
      return p.done ? 'done' : p.visited ? 'doing' : 'todo';
    }
  };

  /* ---------- 2) ตัวช่วยทั่วไป ---------- */
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // ข้อความในข้อมูลเขียน *คำสำคัญ* เพื่อให้แสดงเป็นตัวเอียงไฮไลต์ชมพู
  const fmtTitle = (t) => esc(t).replace(/\*(.+?)\*/g, '<em class="hl">$1</em>');
  const plainTitle = (t) => t.replace(/\*/g, '');
  const pad = (n) => String(n).padStart(2, '0');
  const lessonUrl = (no) => BASE + 'lessons/lesson-' + pad(no) + '.html';

  function toast(msg) {
    let t = document.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('show'), 2600);
  }

  /* ---------- 3) โหมดมืด ---------- */
  function applyTheme(mode) {
    document.documentElement.setAttribute('data-theme', mode);
    const b = document.getElementById('theme-btn');
    if (b) { b.textContent = mode === 'dark' ? '☀️' : '🌙'; b.setAttribute('aria-label', mode === 'dark' ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด'); }
  }
  function initTheme() {
    const saved = Store.get('theme', null);
    const mode = saved || (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    applyTheme(mode);
  }

  /* ---------- 4) โหลดข้อมูลบทเรียน ----------
     ลอง fetch data/lessons.json ก่อน (ใช้ได้บน GitHub Pages / เซิร์ฟเวอร์)
     ถ้าเปิดไฟล์ตรง ๆ แบบ file:// เบราว์เซอร์จะบล็อก fetch จึงสำรองด้วย data/lessons.js
     (สร้างจาก JSON ด้วยคำสั่ง  node tools/build-data.js) */
  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = () => rej(new Error('โหลด ' + src + ' ไม่สำเร็จ'));
      document.head.appendChild(s);
    });
  }
  let dataPromise = null;
  function loadData() {
    if (dataPromise) return dataPromise;
    dataPromise = fetch(BASE + 'data/lessons.json')
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .catch(() => loadScript(BASE + 'data/lessons.js').then(() => {
        if (!window.__LESSONS__) throw new Error('ไม่พบข้อมูลบทเรียน');
        return window.__LESSONS__;
      }));
    return dataPromise;
  }

  /* ---------- 5) Header / Footer ---------- */
  function nextLessonNo(data) {
    const ready = data.lessons.filter((l) => l.status === 'ready');
    const next = ready.find((l) => !Progress.get(l.no).done) || ready[0];
    return next ? next.no : 1;
  }

  function renderHeader(data) {
    const el = document.getElementById('site-header');
    if (!el) return;
    const m = data.meta, page = document.body.dataset.page;
    el.className = 'site-header';
    el.innerHTML =
      '<div class="container nav-wrap">' +
        '<a class="logo" href="' + BASE + 'index.html"><img src="' + BASE + 'assets/school-logo.png" alt="โลโก้โรงเรียนบุรีรัมย์พิทยาคม" width="44" height="44">' +
          '<span><b>' + esc(m.siteName) + '</b><small>' + esc(m.siteSub) + '</small></span></a>' +
        '<nav class="nav" id="main-nav" aria-label="เมนูหลัก">' +
          '<a href="' + BASE + 'index.html"' + (page === 'home' ? ' aria-current="page"' : '') + '>หน้าแรก</a>' +
          '<a href="' + BASE + 'index.html#path"' + (page === 'lesson' ? ' aria-current="page"' : '') + '>บทเรียน 14 คาบ</a>' +
          '<a href="' + BASE + 'tools/index.html"' + (page === 'tool' || page === 'tools' ? ' aria-current="page"' : '') + '>เครื่องมือช่วยคิด</a>' +
          '<a href="' + BASE + 'formula.html"' + (page === 'formula' ? ' aria-current="page"' : '') + '>สรุปสูตร</a>' +
          '<a href="' + BASE + 'assessment.html"' + (page === 'assess' ? ' aria-current="page"' : '') + '>ทดสอบ/ประเมิน</a>' +
          '<a href="' + BASE + 'leaderboard.html"' + (page === 'board' ? ' aria-current="page"' : '') + '>🏆 ตารางคะแนน</a>' +
          '<a href="' + BASE + 'index.html#about">เกี่ยวกับ</a>' +
          '<a class="btn btn-primary btn-sm header-cta" href="' + lessonUrl(nextLessonNo(data)) + '">เริ่มเรียน</a>' +
        '</nav>' +
        '<button class="icon-btn" id="theme-btn" type="button" aria-label="เปลี่ยนโหมดมืด/สว่าง"></button>' +
        '<button class="icon-btn menu-toggle" id="menu-btn" type="button" aria-expanded="false" aria-controls="main-nav" aria-label="เปิดเมนู">☰</button>' +
      '</div><div class="read-progress" id="read-progress"></div>';

    const nav = el.querySelector('#main-nav');
    document.getElementById('theme-btn').addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      Store.set('theme', next); applyTheme(next);
    });
    const mb = document.getElementById('menu-btn');
    mb.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      mb.setAttribute('aria-expanded', String(open));
    });
    applyTheme(document.documentElement.getAttribute('data-theme') || 'light');

    // แถบอ่านคืบหน้าตามการเลื่อนหน้า
    const bar = document.getElementById('read-progress');
    window.addEventListener('scroll', () => {
      const h = document.documentElement.scrollHeight - innerHeight;
      bar.style.width = (h > 0 ? Math.min(100, (scrollY / h) * 100) : 0) + '%';
    }, { passive: true });
  }

  function renderFooter(data) {
    const el = document.getElementById('site-footer');
    if (!el) return;
    const m = data.meta;
    el.className = 'site-footer';
    el.id = 'about';
    el.innerHTML =
      '<div class="container"><div class="footer-grid">' +
        '<div><img class="foot-logo" src="' + BASE + 'assets/school-logo.png" alt="" width="72" height="72"><h4>' + esc(m.siteName) + ' · ' + esc(m.siteSub) + '</h4>' +
          '<p>เรียน' + esc(m.subject) + ' บทที่ ' + m.chapter + ' ' + esc(m.course) + ' ทีละคาบ ด้วยตัวอย่างที่อธิบายขั้นตอนและเหตุผล มีแบบฝึกหัดให้ลองทำพร้อมเฉลยทันที และเครื่องมือให้ลองใส่ข้อมูลของตัวเอง เหมือนมีครูนั่งอยู่ข้าง ๆ</p></div>' +
        '<div><h4>ผู้จัดทำ</h4><ul><li>' + esc(m.teacher || 'ครูผู้สอนรายวิชาคณิตศาสตร์') + '</li>' +
          (m.school ? '<li>' + esc(m.school) + '</li>' : '') + (m.contact ? '<li>' + esc(m.contact) + '</li>' : '') + '</ul></div>' +
        '<div><h4>ลิงก์</h4><ul><li><a href="' + BASE + 'index.html#path">บทเรียน 14 คาบ</a></li><li><a href="' + BASE + 'index.html#faq">คำถามที่พบบ่อย</a></li><li><a href="' + BASE + 'tools/index.html">เครื่องมือช่วยคิด</a></li><li><a href="' + BASE + 'classdata.html">ข้อมูลของห้องเรา</a></li><li><a href="' + BASE + 'leaderboard.html">ตารางคะแนนประจำสัปดาห์</a></li><li><a href="' + BASE + 'detective.html">ภารกิจนักสืบข้อมูล</a></li><li><a href="' + BASE + 'formula.html">สรุปสูตร</a></li><li><a href="' + BASE + 'review.html">ทบทวนข้อที่ผิดบ่อย</a></li><li><a href="' + BASE + 'assessment.html">ทดสอบ/ประเมิน</a></li><li><a href="' + BASE + 'teacher.html">สำหรับครู</a></li><li><a href="' + BASE + 'privacy.html">นโยบายความเป็นส่วนตัว</a></li></ul></div>' +
      '</div><small>© ' + new Date().getFullYear() + ' ' + esc(m.siteName) + ' — ใช้เพื่อการศึกษา</small></div>';
  }

  /* ---------- 6) หน้าแรก ---------- */
  const STATUS_LABEL = { todo: '⚪ ยังไม่เริ่ม', doing: '🟡 กำลังเรียน', done: '✅ เรียนจบแล้ว', soon: '🔒 เร็ว ๆ นี้' };

  function renderHome(data) {
    const groupsEl = document.getElementById('groups');
    if (groupsEl) {
      groupsEl.innerHTML = data.groups.map((g) =>
        '<a class="card hoverable group-card reveal" href="#group-' + g.id + '">' +
          '<span class="emoji" aria-hidden="true">' + g.emoji + '</span>' +
          '<span class="range">คาบ ' + g.from + (g.to !== g.from ? '–' + g.to : '') + '</span>' +
          '<h3>' + esc(g.title) + '</h3><p>' + esc(g.desc) + '</p></a>').join('');
    }
    const pathEl = document.getElementById('path-list');
    if (pathEl) {
      pathEl.innerHTML = data.groups.map((g) => {
        const cards = data.lessons.filter((l) => l.group === g.id).map((l) => {
          const soon = l.status !== 'ready';
          const st = soon ? 'soon' : Progress.status(l.no);
          const inner =
            '<span class="no" aria-hidden="true">' + l.no + '</span>' +
            '<span class="emoji" aria-hidden="true">' + l.emoji + '</span>' +
            '<div><h4>คาบที่ ' + l.no + ' · ' + esc(plainTitle(l.title)) + '</h4><p>' + esc(l.goal) + '</p>' +
            '<span class="status ' + st + '">' + STATUS_LABEL[st] + '</span></div>';
          return soon
            ? '<div class="card lesson-card is-soon reveal" aria-label="คาบที่ ' + l.no + ' เร็ว ๆ นี้">' + inner + '</div>'
            : '<a class="card lesson-card reveal" href="' + lessonUrl(l.no) + '">' + inner + '</a>';
        }).join('');
        return '<div class="path-group" id="group-' + g.id + '"><h3><span aria-hidden="true">' + g.emoji + '</span> ' + esc(g.title) +
          ' <small style="color:var(--muted);font-weight:500">(คาบ ' + g.from + (g.to !== g.from ? '–' + g.to : '') + ')</small></h3>' +
          '<div class="path-grid">' + cards + '</div></div>';
      }).join('');
    }
    // แถบความคืบหน้ารวม (นับจากทั้ง 14 คาบ)
    const total = data.lessons.length;
    const done = data.lessons.filter((l) => Progress.get(l.no).done).length;
    const pct = Math.round((done / total) * 100);
    const txt = document.getElementById('overall-text'), bar = document.getElementById('overall-bar'), wrap = document.getElementById('overall-wrap');
    if (txt) txt.textContent = 'เรียนจบแล้ว ' + done + ' จาก ' + total + ' คาบ (' + pct + '%)';
    if (bar) requestAnimationFrame(() => { bar.style.width = pct + '%'; });
    if (wrap) wrap.setAttribute('aria-valuenow', String(pct));
    const stat = document.getElementById('stat-ready');
    if (stat) stat.dataset.count = data.lessons.filter((l) => l.status === 'ready').length;
  }

  /* ---------- 7) animation fade-in ตอนเลื่อนหน้า ---------- */
  function countUp(el) {
    const to = Number(el.dataset.count), dur = 1100, t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(to * e);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function observeReveal(root) {
    root = root || document;
    // ให้การ์ดที่อยู่แถวเดียวกันค่อย ๆ โผล่ทีละใบ (stagger)
    root.querySelectorAll('.reveal:not([data-staggered])').forEach((el) => {
      const sibs = Array.from(el.parentNode.children).filter((c) => c.classList.contains('reveal'));
      el.style.setProperty('--i', Math.min(sibs.indexOf(el), 8));
      el.dataset.staggered = '1';
    });
    const items = root.querySelectorAll('.reveal:not(.in), .chart-fig:not(.go), [data-count]:not([data-counted])');
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const show = (t) => {
      if (t.matches('[data-count]')) { t.dataset.counted = '1'; reduce ? (t.textContent = t.dataset.count) : countUp(t); }
      else if (t.classList.contains('chart-fig')) t.classList.add('go');
      else t.classList.add('in');
    };
    if (!('IntersectionObserver' in window)) { items.forEach(show); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.08 });
    items.forEach((i) => io.observe(i));
  }

  /* ดอกไม้ไฟเล็ก ๆ ตอนกดเรียนจบคาบ */
  function confetti(from) {
    const r = from.getBoundingClientRect(), colors = ['#2563eb', '#ec4899', '#f9a8d4', '#fbbf24', '#34d399'];
    for (let i = 0; i < 36; i++) {
      const p = document.createElement('i');
      p.className = 'confetti';
      p.style.cssText = 'left:' + (r.left + r.width / 2) + 'px;top:' + (r.top + r.height / 2) + 'px;background:' + colors[i % colors.length] +
        ';--dx:' + (Math.random() * 360 - 180) + 'px;--dy:' + (-120 - Math.random() * 180) + 'px;--r:' + (Math.random() * 720 - 360) + 'deg';
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 1400);
    }
  }

  /* สูตรคณิตศาสตร์ด้วย KaTeX (โหลดจาก CDN) — เรียกซ้ำได้หลังเนื้อหาถูกสร้างใหม่ */
  function renderMath(root) {
    const run = () => {
      if (!window.renderMathInElement) return;
      window.renderMathInElement(root || document.body, {
        delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }],
        throwOnError: false, strict: false
      });
    };
    if (window.renderMathInElement) run(); else window.addEventListener('load', run);
  }

  /* ---------- 8) เริ่มทำงาน ---------- */
  // คำอธิบายจุดผิดของคำตอบที่เลือก/พิมพ์ (จาก wrong = รายตัวเลือก หรือ traps = ค่าที่มักตอบผิด) ไม่มีให้คืนค่าว่าง
  function wrongNote(item, given) {
    if (Array.isArray(item.wrong)) return item.wrong[given] || '';
    const hit = (item.traps || []).find((t) => Math.abs(given - t.v) <= 1e-6);
    return hit ? hit.msg : '';
  }

  window.DS = { Store, Progress, esc, fmtTitle, plainTitle, pad, lessonUrl, toast, loadData, observeReveal, renderMath, confetti, wrongNote, BASE };
  initTheme();

  document.addEventListener('DOMContentLoaded', () => {
    loadData().then((data) => {
      window.DS.data = data;
      renderHeader(data);
      renderFooter(data);
      if (document.body.dataset.page === 'home') renderHome(data);
      document.dispatchEvent(new CustomEvent('ds:ready', { detail: data }));
      observeReveal();
    }).catch((err) => {
      const host = document.querySelector('main') || document.body;
      const box = document.createElement('div');
      box.className = 'container load-error';
      box.innerHTML = '<b>โหลดข้อมูลบทเรียนไม่สำเร็จ</b><br>' + esc(err.message) +
        '<br>วิธีแก้: เปิดผ่านเว็บเซิร์ฟเวอร์ (เช่น GitHub Pages) หรือรันคำสั่ง <code>node tools/build-data.js</code> เพื่อสร้างไฟล์ data/lessons.js แล้วรีเฟรช';
      host.prepend(box);
    });
  });
})();
