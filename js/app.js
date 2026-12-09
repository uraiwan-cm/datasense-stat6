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

  /* ---------- หลายบทเรียน ----------
     แต่ละคาบมี chapter (บทที่) และ period (คาบที่ของบทนั้น) ส่วน no คือรหัสภายในที่ใช้เก็บความคืบหน้าและตั้งชื่อไฟล์
     บทที่ 3 ใช้ no 1–14 ตามเดิม · บทอื่นใช้ บท×100 + คาบ (เช่น บทที่ 1 คาบที่ 1 = 101) */
  const DEFAULT_CHAPTER = 3;
  const lessonsOf = (data, ch) => data.lessons.filter((l) => l.chapter === ch);
  const chapterInfo = (data, ch) => data.chapters.find((c) => c.no === ch);
  // ภาคเรียน: บท 4–5 = ภาคเรียนที่ 1 (ลำดับและอนุกรม · แคลคูลัส) · บท 1–3 = ภาคเรียนที่ 2 (สถิติ) · ตัวเลขบทที่แสดง = termNo ของบทนั้น
  const termOf = (c) => (c && c.term) || 2;
  const chNo = (c) => (c && (c.termNo || c.no)) || 0;
  const termsOf = (data) => data.terms || [{ no: 2, title: 'ภาคเรียนที่ 2', topic: 'สถิติ', emoji: '📊' }];
  const chaptersOfTerm = (data, t) => data.chapters.filter((c) => termOf(c) === t);
  const chLabel = (data, ch) => { const c = chapterInfo(data, ch); return c ? 'ภาคเรียนที่ ' + termOf(c) + ' บทที่ ' + chNo(c) : 'บทที่ ' + ch; };
  // ชื่อสั้นที่ใช้ในที่ที่แสดงหลายบทปนกัน (หน้าครู หน้าทบทวน)
  function lessonName(data, no) {
    const l = data && data.lessons.find((x) => x.no === Number(no));
    const c = l && chapterInfo(data, l.chapter);
    return l ? 'เทอม ' + termOf(c) + ' บท ' + chNo(c) + ' คาบ ' + l.period : 'คาบ ' + no;
  }
  // บทที่กำลังดูอยู่: หน้าบทเรียน = บทของคาบนั้น · หน้าอื่น = บทที่เลือกล่าสุด (ครั้งแรกคือบทที่ 3)
  function currentChapter(data) {
    const page = Number(document.body.dataset.lesson);
    const here = page && data.lessons.find((l) => l.no === page);
    if (here) return here.chapter;
    const saved = Number(Store.get('chapter', DEFAULT_CHAPTER));
    return chapterInfo(data, saved) ? saved : DEFAULT_CHAPTER;
  }

  /* ---------- 2) ตัวช่วยทั่วไป ---------- */
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // โจทย์ "เช็กความเข้าใจ" ใช้ <b> เน้นคำได้ ส่วนอย่างอื่นแสดงเป็นตัวหนังสือ
  const fmtQ = (s) => esc(s).replace(/&lt;(\/?)b&gt;/g, '<$1b>');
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
    const open = (ch) => lessonsOf(data, ch).filter((l) => l.status === 'ready');
    let ready = open(currentChapter(data));
    if (!ready.length) ready = open(DEFAULT_CHAPTER);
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
          '<a href="' + BASE + 'index.html#path"' + (page === 'lesson' ? ' aria-current="page"' : '') + '>บทเรียน</a>' +
          '<a href="' + BASE + 'tools/index.html"' + (page === 'tool' || page === 'tools' ? ' aria-current="page"' : '') + '>เครื่องมือช่วยคิด</a>' +
          '<a href="' + BASE + 'formula.html"' + (page === 'formula' ? ' aria-current="page"' : '') + '>สรุปสูตร</a>' +
          '<a href="' + BASE + 'assessment.html"' + (page === 'assess' ? ' aria-current="page"' : '') + '>ทดสอบ/ประเมิน</a>' +
          '<a href="' + BASE + 'leaderboard.html"' + (page === 'board' ? ' aria-current="page"' : '') + '>🏆 ตารางคะแนน</a>' +
          '<a href="' + BASE + 'index.html#about">เกี่ยวกับ</a>' +
          '<a class="btn btn-primary btn-sm header-cta" id="header-cta" href="' + lessonUrl(nextLessonNo(data)) + '">เริ่มเรียน</a>' +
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
          '<p>เรียน' + esc(m.subject) + ' ' + termsOf(data).map((t) => t.title + ' ' + t.topic).join(' · ') + ' ทีละคาบ ด้วยตัวอย่างที่อธิบายขั้นตอนและเหตุผล มีแบบฝึกหัดให้ลองทำพร้อมเฉลยทันที และเครื่องมือให้ลองใส่ข้อมูลของตัวเอง เหมือนมีครูนั่งอยู่ข้าง ๆ</p></div>' +
        '<div><h4>ผู้จัดทำ</h4><ul><li>' + esc(m.teacher || 'ครูผู้สอนรายวิชาคณิตศาสตร์') + '</li>' +
          (m.school ? '<li>' + esc(m.school) + '</li>' : '') + (m.contact ? '<li>' + esc(m.contact) + '</li>' : '') + '</ul></div>' +
        '<div><h4>ลิงก์</h4><ul><li><a href="' + BASE + 'index.html#path">บทเรียน</a></li><li><a href="' + BASE + 'index.html#faq">คำถามที่พบบ่อย</a></li><li><a href="' + BASE + 'tools/index.html">เครื่องมือช่วยคิด</a></li><li><a href="' + BASE + 'group.html">ใบกิจกรรมกลุ่ม</a></li><li><a href="' + BASE + 'classdata.html">ข้อมูลของห้องเรา</a></li><li><a href="' + BASE + 'leaderboard.html">ตารางคะแนนประจำสัปดาห์</a></li><li><a href="' + BASE + 'detective.html">ภารกิจนักสืบข้อมูล</a></li><li><a href="' + BASE + 'formula.html">สรุปสูตร</a></li><li><a href="' + BASE + 'worksheet.html">ใบงานพิมพ์ได้</a></li><li><a href="' + BASE + 'daily.html">ภารกิจประจำวัน</a></li><li><a href="' + BASE + 'week.html">สรุปประจำสัปดาห์</a></li><li><a href="' + BASE + 'game.html">เกมผจญภัยปราบบอส</a></li><li><a href="' + BASE + 'review.html">ทบทวนข้อที่ผิดบ่อย</a></li><li><a href="' + BASE + 'assessment.html">ทดสอบ/ประเมิน</a></li><li><a href="' + BASE + 'teacher.html">สำหรับครู</a></li><li><a href="' + BASE + 'privacy.html">นโยบายความเป็นส่วนตัว</a></li></ul></div>' +
      '</div><small>© ' + new Date().getFullYear() + ' ' + esc(m.siteName) + ' — ใช้เพื่อการศึกษา</small></div>';
  }

  /* ---------- 6) หน้าแรก ---------- */
  const STATUS_LABEL = { todo: '⚪ ยังไม่เริ่ม', doing: '🟡 กำลังเรียน', done: '✅ เรียนจบแล้ว', soon: '🔒 เร็ว ๆ นี้' };

  // สรุปสถานะของบทสำหรับการ์ดเลือกบท
  function chapterState(data, ch) {
    const all = lessonsOf(data, ch), ready = all.filter((l) => l.status === 'ready').length;
    const done = all.filter((l) => Progress.get(l.no).done).length;
    if (!ready) return { cls: 'soon', text: STATUS_LABEL.soon };
    if (ready < all.length) return { cls: 'doing', text: '🟢 เปิดแล้ว ' + ready + ' จาก ' + all.length + ' คาบ' + (done ? ' · จบ ' + done : '') };
    return done === all.length ? { cls: 'done', text: '✅ เรียนครบทุกคาบแล้ว' } : { cls: done ? 'doing' : 'todo', text: 'เรียนจบแล้ว ' + done + ' จาก ' + all.length + ' คาบ' };
  }

  function renderHome(data) {
    const asked = Number((/[?&]ch=(\d+)/.exec(location.search) || [])[1]);
    if (chapterInfo(data, asked)) Store.set('chapter', asked);
    paintHomeChapter(data);
    // กลับมาจากหน้าบทเรียนด้วยปุ่มย้อนกลับ ให้ด่านที่เพิ่งผ่านสว่างทันที
    window.addEventListener('pageshow', (e) => { if (e.persisted) { paintHomeChapter(data); observeReveal(); } });
    const pick = (e) => {
      const b = e.target.closest('[data-ch]');
      if (!b) return;
      const ch = Number(b.dataset.ch), fromTab = !!b.closest('#chapter-tabs');
      Store.set('chapter', ch);
      paintHomeChapter(data);
      if (fromTab) { const t = document.querySelector('#chapter-tabs [data-ch="' + ch + '"]'); if (t) t.focus({ preventScroll: true }); }
      const cta = document.getElementById('header-cta');
      if (cta) cta.href = lessonUrl(nextLessonNo(data));
      document.dispatchEvent(new CustomEvent('ds:chapter', { detail: data }));
      observeReveal();
    };
    const tt = document.getElementById('term-tabs');
    if (tt) tt.addEventListener('click', (e) => {
      const b = e.target.closest('[data-term]');
      if (!b) return;
      const t = Number(b.dataset.term), cur = chapterInfo(data, currentChapter(data));
      if (cur) Store.set('chapter_t' + termOf(cur), cur.no);
      const back = Number(Store.get('chapter_t' + t, 0)), list = chaptersOfTerm(data, t);
      const next = list.find((c) => c.no === back) || list.find((c) => c.no === DEFAULT_CHAPTER) || list[0];
      if (next) Store.set('chapter', next.no);
      paintHomeChapter(data);
      const cta = document.getElementById('header-cta');
      if (cta) cta.href = lessonUrl(nextLessonNo(data));
      document.dispatchEvent(new CustomEvent('ds:chapter', { detail: data }));
      observeReveal();
    });
    ['chapters', 'chapter-tabs'].forEach((id) => { const el = document.getElementById(id); if (el) el.addEventListener('click', pick); });
    const stat = document.getElementById('stat-ready');
    if (stat) stat.dataset.count = data.lessons.filter((l) => l.status === 'ready').length;
    const all = document.getElementById('stat-all');
    if (all) all.dataset.count = data.lessons.length;
  }

  // ปุ่มเปิด/พับทุกกลุ่มในแผนที่การเรียนรู้
  function wirePathAll(host) {
    const btn = host.querySelector('#path-all'), all = Array.from(host.querySelectorAll('details.path-group'));
    const paint = () => { btn.textContent = all.every((d) => d.open) ? '▴ พับทุกกลุ่ม' : '▾ เปิดทุกกลุ่ม'; };
    btn.hidden = all.length < 2;
    btn.addEventListener('click', () => { const open = !all.every((d) => d.open); all.forEach((d) => { d.open = open; }); paint(); });
    all.forEach((d) => d.addEventListener('toggle', paint));
    paint();
  }

  function paintHomeChapter(data) {
    const ch = currentChapter(data), info = chapterInfo(data, ch), mine = lessonsOf(data, ch), term = termOf(info), inTerm = chaptersOfTerm(data, term);
    const cardsEl = document.getElementById('chapters');
    if (cardsEl) {
      let tt = document.getElementById('term-tabs');
      if (!tt) { cardsEl.insertAdjacentHTML('beforebegin', '<div class="term-tabs" id="term-tabs" role="group" aria-label="เลือกภาคเรียน"></div>'); tt = document.getElementById('term-tabs'); }
      tt.innerHTML = termsOf(data).map((t) => '<button type="button" class="term-tab" data-term="' + t.no + '" aria-pressed="' + (t.no === term) + '"><b>' + t.emoji + ' ' + esc(t.title) + '</b><small>' + esc(t.topic) + '</small></button>').join('');
    }
    const sub = document.getElementById('learn-sub');
    if (sub) sub.textContent = 'ภาคเรียนที่ ' + term + ' · ' + termsOf(data).find((t) => t.no === term).topic + ' · ' + inTerm.length + ' บท กดเลือกบทเพื่อดูแผนที่การเรียนรู้ ความก้าวหน้านับแยกกันแต่ละบท';
    if (cardsEl) {
      cardsEl.innerHTML = inTerm.map((c) => {
        const st = chapterState(data, c.no);
        return '<a class="card hoverable group-card chapter-card" href="#path" data-ch="' + c.no + '"' + (c.no === ch ? ' aria-current="true"' : '') + '>' +
          '<span class="emoji" aria-hidden="true">' + c.emoji + '</span>' +
          '<span class="range">บทที่ ' + chNo(c) + ' · ' + lessonsOf(data, c.no).length + ' คาบ</span>' +
          '<h3>' + esc(c.title) + '</h3><p>' + esc(c.desc) + '</p><span class="status ' + st.cls + '">' + st.text + '</span></a>';
      }).join('');
    }
    const tabs = document.getElementById('chapter-tabs');
    if (tabs) {
      tabs.innerHTML = inTerm.map((c) => '<button type="button" class="ch-tab" data-ch="' + c.no + '" aria-pressed="' + (c.no === ch) + '">บทที่ ' + chNo(c) + '</button>').join('');
    }
    const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
    set('path-eyebrow', data.meta.subject + ' · ' + chLabel(data, ch));
    set('path-title', info.title);
    set('path-count', String(mine.length));
    const pathEl = document.getElementById('path-list');
    if (pathEl) {
      // เปิดไว้เฉพาะกลุ่มที่มีคาบถัดไปที่ต้องเรียน กลุ่มอื่นพับไว้ให้หน้าไม่ยาว
      const groups = data.groups.filter((g) => g.chapter === ch);
      const nextUp = mine.find((l) => l.status === 'ready' && !Progress.get(l.no).done);
      const openId = nextUp ? nextUp.group : groups.length ? groups[0].id : null;
      // สองมุมมอง: แผนที่ผจญภัย (js/trail.js) หรือรายการการ์ดแบบเดิม จำที่เลือกไว้ในเครื่อง
      const view = window.Trail && Store.get('pathView', 'map') !== 'list' ? 'map' : 'list';
      pathEl.dataset.view = view;
      const views = window.Trail ? '<div class="path-views" role="group" aria-label="เลือกมุมมองของแผนที่">' + [['map', '🗺️ แผนที่ผจญภัย'], ['list', '☰ รายการ']].map((v) => '<button type="button" class="path-view" data-view="' + v[0] + '" aria-pressed="' + (v[0] === view) + '">' + v[1] + '</button>').join('') + '</div>' : '';
      pathEl.innerHTML = '<div class="path-tools">' + views + '<button type="button" class="btn btn-ghost btn-sm" id="path-all"></button></div>' + groups.map((g, gi) => {
        const cards = mine.filter((l) => l.group === g.id).map((l) => {
          const soon = l.status !== 'ready';
          const st = soon ? 'soon' : Progress.status(l.no);
          const inner =
            '<span class="no" aria-hidden="true">' + l.period + '</span>' +
            '<span class="emoji" aria-hidden="true">' + l.emoji + '</span>' +
            '<div><h4>คาบที่ ' + l.period + ' · ' + esc(plainTitle(l.title)) + '</h4><p>' + esc(l.goal) + '</p>' +
            '<span class="status ' + st + '">' + STATUS_LABEL[st] + '</span></div>';
          return soon
            ? '<div class="card lesson-card is-soon reveal" aria-label="คาบที่ ' + l.period + ' เร็ว ๆ นี้">' + inner + '</div>'
            : '<a class="card lesson-card reveal" href="' + lessonUrl(l.no) + '">' + inner + '</a>';
        }).join('');
        const inGroup = mine.filter((l) => l.group === g.id), got = inGroup.filter((l) => Progress.get(l.no).done).length;
        return '<details class="path-group" id="group-' + g.id + '"' + (g.id === openId ? ' open' : '') + '><summary><span class="pg-ic" aria-hidden="true">' + g.emoji + '</span>' +
          '<div class="pg-text"><h3>' + esc(g.title) + '</h3><small>คาบ ' + g.from + (g.to !== g.from ? '–' + g.to : '') + ' · เรียนจบแล้ว ' + got + ' จาก ' + inGroup.length + ' คาบ</small></div></summary>' +
          '<div class="pg-body"><p class="group-desc">' + esc(g.desc) + '</p>' +
          (window.Trail ? window.Trail.html(inGroup, { chapter: ch, nextNo: nextUp ? nextUp.no : null, last: gi === groups.length - 1, progress: Progress.get, url: lessonUrl, title: (l) => plainTitle(l.title), esc }) : '') +
          '<div class="path-grid">' + cards + '</div></div></details>';
      }).join('');
      wirePathAll(pathEl);
      pathEl.querySelectorAll('.path-view').forEach((b) => b.addEventListener('click', () => {
        pathEl.dataset.view = b.dataset.view;
        Store.set('pathView', b.dataset.view);
        pathEl.querySelectorAll('.path-view').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        observeReveal(pathEl);
      }));
    }
    // แถบความคืบหน้าของบทที่เลือก
    const total = mine.length;
    const done = mine.filter((l) => Progress.get(l.no).done).length;
    const pct = Math.round((done / total) * 100);
    const txt = document.getElementById('overall-text'), bar = document.getElementById('overall-bar'), wrap = document.getElementById('overall-wrap');
    if (txt) txt.textContent = 'เรียนจบแล้ว ' + done + ' จาก ' + total + ' คาบ (' + pct + '%)';
    set('overall-label', 'ความคืบหน้า' + chLabel(data, ch));
    if (bar) requestAnimationFrame(() => { bar.style.width = pct + '%'; });
    if (wrap) wrap.setAttribute('aria-valuenow', String(pct));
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

  /* ---------- ชุดแบบทดสอบก่อน/หลังเรียน ----------
     สถิติบทที่ 3 ใช้ชนิด pre / post ตามเดิม ผลที่เก็บไว้แล้วจึงยังใช้ได้ · บทอื่นต่อท้ายด้วยเลขบทภายใน เช่น pre1 / post4 */
  const TEST_SETS = [
    { key: 'c4', file: 'pretest-c4', global: '__PRETEST_C4__', pre: 'pre4', post: 'post4', term: 1, label: 'ภาคเรียนที่ 1 บทที่ 1', name: 'ลำดับและอนุกรม', periods: 20 },
    { key: 'c5', file: 'pretest-c5', global: '__PRETEST_C5__', pre: 'pre5', post: 'post5', term: 1, label: 'ภาคเรียนที่ 1 บทที่ 2', name: 'แคลคูลัสเบื้องต้น', periods: 40 },
    { key: 'c1', file: 'pretest-c1', global: '__PRETEST_C1__', pre: 'pre1', post: 'post1', term: 2, label: 'ภาคเรียนที่ 2 บทที่ 1', name: 'ความหมายของสถิติและข้อมูล', periods: 6 },
    { key: 'c2', file: 'pretest-c2', global: '__PRETEST_C2__', pre: 'pre2', post: 'post2', term: 2, label: 'ภาคเรียนที่ 2 บทที่ 2', name: 'ข้อมูลเชิงคุณภาพ', periods: 4 },
    { key: 'c3', file: 'pretest', global: '__PRETEST__', pre: 'pre', post: 'post', term: 2, label: 'ภาคเรียนที่ 2 บทที่ 3', name: 'สถิติเชิงปริมาณ', periods: 14 }
  ];
  const testSet = (key) => TEST_SETS.find((s) => s.key === key) || TEST_SETS.find((s) => s.key === 'c3');   // ลิงก์เดิมที่ไม่ระบุชุด = บทที่ 3
  const loadTest = (set) => fetch(BASE + 'data/' + set.file + '.json').then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .catch(() => loadScript(BASE + 'data/' + set.file + '.js').then(() => { if (!window[set.global]) throw new Error('ไม่พบข้อมูลแบบทดสอบ'); return window[set.global]; }));

  window.DS = { fmtQ, TEST_SETS, testSet, loadTest, termOf, chNo, chLabel, termsOf, Store, Progress, lessonsOf, chapterInfo, lessonName, currentChapter, esc, fmtTitle, plainTitle, pad, lessonUrl, toast, loadData, observeReveal, renderMath, confetti, wrongNote, BASE };
  initTheme();

  document.addEventListener('DOMContentLoaded', () => {
    loadData().then((data) => {
      window.DS.data = data;
      const here = data.lessons.find((l) => l.no === Number(document.body.dataset.lesson));
      if (here) { Store.set('chapter', here.chapter); Store.set('lastLesson', here.no); }   // การ์ด "เรียนต่อ" หน้าแรก
      renderHeader(data);
      renderFooter(data);
      if (document.body.dataset.page === 'home') renderHome(data);
      document.dispatchEvent(new CustomEvent('ds:ready', { detail: data }));
      // ปุ่มเพลงอยู่ทุกหน้า (หน้าแรกโหลดเองใน index.html) ยกเว้นหน้าของครู
      if (!window.DSMusic && document.body.dataset.page !== 'teacher' && !document.querySelector('script[src$="js/music.js"]')) loadScript(BASE + 'js/music.js').catch(() => {});
      // จดข้อที่ตอบและคาบที่จบรายวัน ไว้ทำสรุปประจำสัปดาห์ (week.html)
      if (!window.Week && document.body.dataset.page !== 'teacher' && !document.querySelector('script[src$="js/week.js"]')) loadScript(BASE + 'js/week.js').catch(() => {});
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
