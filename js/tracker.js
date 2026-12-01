/* ==========================================================
   tracker.js — บันทึกว่าใครเข้ามาเรียน เรียนนานกี่นาที ทำแบบฝึกหัดได้เท่าไร
   - เก็บในเครื่องนักเรียนเสมอ (localStorage) และแสดงสถิติของตัวเอง + ดาวน์โหลด CSV
   - ถ้าตั้ง endpoint ใน js/config.js จะส่งสรุปรายคาบไป Google Sheets ผ่าน Apps Script ด้วย
   - นับเวลาเฉพาะตอนที่หน้าจออยู่หน้าเว็บ และมีการขยับ/เลื่อน/พิมพ์ภายใน 60 วินาที
   ========================================================== */
(function () {
  'use strict';
  const DS = window.DS, S = DS.Store, esc = DS.esc;
  const CFG = window.DS_CONFIG || {};
  const PAGE = document.body.dataset.lesson ? Number(document.body.dataset.lesson) : 0;   // 0 = หน้าแรก
  const IDLE_MS = 60000, SEND_EVERY = 30000;

  /* ---------- ตัวตนนักเรียน ---------- */
  function uid() {
    let u = S.get('uid', null);
    if (!u) { u = 'u' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); S.set('uid', u); }
    return u;
  }
  const student = () => S.get('student', null);
  // ระบบ login (js/auth.js) เมื่อเปิดใช้: ส่งข้อมูลที่ระบุตัวตนได้เฉพาะตอนมี session
  const A = window.DSAuth || { enabled: false };
  // ข้อมูลแบบไม่ระบุชื่อใช้รหัสสุ่มคนละตัวกับบัญชีที่ login จึงโยงกลับถึงอีเมลไม่ได้จากค่านี้
  function anonUid() {
    if (!A.enabled) return uid();
    let u = S.get('anonUid', null);
    if (!u) { u = 'a' + Math.random().toString(36).slice(2, 12); S.set('anonUid', u); }
    return u;
  }

  /* ---------- สรุปรายคาบ (ใช้ทั้งส่ง Sheets และ CSV) ---------- */
  function snapshot(no, data) {
    const p = DS.Progress.get(no), st = student() || {};
    const L = data && data.lessons.find((x) => x.no === no);
    const solved = p.practice ? Object.keys(p.practice).filter((k) => p.practice[k]).length : 0;
    return {
      key: CFG.key || '', uid: uid(), name: st.name || '(ไม่ระบุ)', number: st.number || '', room: st.room || '',
      lesson: no, seconds: Math.round(p.seconds || 0), visits: p.visits || 0,
      practiceCorrect: solved, practiceTotal: L && L.practice ? L.practice.length : '',
      quizScore: p.quiz ? p.quiz.score : '', quizTotal: p.quiz ? p.quiz.total : '',
      drillCorrect: ((S.get('drills', {}).lessons || {})[no] || {}).correct || 0, drillTotal: ((S.get('drills', {}).lessons || {})[no] || {}).total || 0,
      done: p.done ? 1 : 0, lastSeen: new Date().toISOString()
    };
  }

  /* ---------- ส่งข้อมูลไป Google Sheets ---------- */
  const dirty = new Set();
  function send(no) {
    if (!CFG.endpoint) return;
    const snap = snapshot(no, DS.data);
    if (A.enabled) { const a = A.session(); if (!a) return; snap.session = a.session; }
    const body = JSON.stringify(snap);
    try {
      // text/plain ทำให้เป็น "simple request" ไม่ติด CORS preflight ของ Apps Script
      if (!(navigator.sendBeacon && navigator.sendBeacon(CFG.endpoint, new Blob([body], { type: 'text/plain;charset=UTF-8' })))) {
        fetch(CFG.endpoint, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body, keepalive: true });
      }
    } catch (e) { /* เงียบไว้ ข้อมูลยังอยู่ในเครื่อง ส่งใหม่รอบถัดไป */ }
  }
  function flush() { dirty.forEach(send); dirty.clear(); }
  function markDirty(no) { dirty.add(no); }
  setInterval(() => { if (dirty.size) flush(); }, SEND_EVERY);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  window.addEventListener('pagehide', flush);

  /* ---------- จับเวลาเรียนจริง ---------- */
  let lastAct = Date.now(), pending = 0;
  ['pointermove', 'pointerdown', 'keydown', 'scroll', 'touchstart'].forEach((ev) =>
    window.addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true }));
  setInterval(() => {
    if (document.hidden || Date.now() - lastAct > IDLE_MS) return;
    pending += 1;
    if (pending >= 5) {
      const p = DS.Progress.get(PAGE);
      DS.Progress.update(PAGE, { seconds: (p.seconds || 0) + pending });
      pending = 0; markDirty(PAGE); renderMe();
    }
  }, 1000);

  /* ---------- API ให้ lesson.js เรียกเมื่อมีเหตุการณ์ ---------- */
  window.Tracker = {
    event(no) { markDirty(no); if (CFG.endpoint) setTimeout(flush, 800); renderMe(); },
    snapshot, uid, student, flush,
    /** ส่งข้อมูลชนิดอื่น (type = 'test' | 'survey') ไป Google Sheets; คืน true ถ้าตั้ง endpoint แล้วและส่งออกไปแล้ว
        (ส่งแบบ no-cors จึงยืนยันผลจากฝั่งเว็บไม่ได้ — สำรองไว้ใน localStorage เสมอ) */
    post(type, payload, anon) {
      if (!CFG.endpoint) return false;
      const a = A.enabled ? A.session() : null;
      if (A.enabled && (A.muted() || (!anon && !a))) return false;
      const st = student() || {};
      const base = anon ? { type, key: CFG.key || '', uid: anonUid() } : { type, key: CFG.key || '', uid: uid(), name: st.name || '', number: st.number || '', room: st.room || '' };   // anon = ไม่ส่งชื่อ/เลขที่
      const body = JSON.stringify(Object.assign(base, payload, !anon && a ? { session: a.session } : {}));
      try {
        if (!(navigator.sendBeacon && navigator.sendBeacon(CFG.endpoint, new Blob([body], { type: 'text/plain;charset=UTF-8' })))) {
          fetch(CFG.endpoint, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body, keepalive: true });
        }
        return true;
      } catch (e) { return false; }
    }
  };

  /* ---------- กล่องกรอกชื่อ ---------- */
  function askStudent(force) {
    if (A.enabled) { if (force) A.open(); return; }   // เปิดระบบ login แล้ว ไม่ใช้กล่องกรอกชื่อ
    if (!force && (student() || sessionStorage.getItem('ds6.skip'))) return;
    const old = student() || {};
    const wrap = document.createElement('div');
    wrap.className = 'modal-back';
    wrap.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="m-title">' +
      '<div class="modal-logo"><img src="' + DS.BASE + 'assets/school-logo.png" alt="" width="84" height="84"></div>' +
      '<h2 id="m-title">สวัสดี! ขอรู้จักหน่อยนะ 👋</h2>' +
      '<p>กรอกชื่อเพื่อให้ครูเห็นความก้าวหน้าของนักเรียน (เวลาเรียน คะแนนแบบฝึกหัด) ข้อมูลใช้เพื่อการวิจัยในชั้นเรียนเท่านั้น</p>' +
      '<form id="m-form"><label>ชื่อ-นามสกุล<input name="name" required autocomplete="name" value="' + esc(old.name || '') + '"></label>' +
      '<div class="m-row"><label>เลขที่<input name="number" inputmode="numeric" required value="' + esc(old.number || '') + '"></label>' +
      '<label>ห้อง (เช่น 6/1)<input name="room" required value="' + esc(old.room || '') + '"></label></div>' +
      '<div class="btn-row"><button class="btn btn-primary" type="submit">เริ่มเรียนเลย 🚀</button>' +
      '<button class="btn btn-ghost" type="button" id="m-skip">' + (force ? 'ยกเลิก' : 'ข้ามไปก่อน') + '</button></div></form></div>';
    document.body.appendChild(wrap);
    wrap.querySelector('input').focus();
    const close = () => wrap.remove();
    wrap.querySelector('#m-skip').addEventListener('click', () => { if (!force) sessionStorage.setItem('ds6.skip', '1'); close(); });
    wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') wrap.querySelector('#m-skip').click(); });
    wrap.querySelector('#m-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      S.set('student', { name: String(f.get('name')).trim(), number: String(f.get('number')).trim(), room: String(f.get('room')).trim() });
      close(); paintChip(); markDirty(PAGE); renderMe(); flush();
      DS.toast('ยินดีต้อนรับ ' + student().name + ' 🎉');
    });
  }

  function paintChip() {
    const nav = document.getElementById('main-nav');
    if (!nav) return;
    let chip = document.getElementById('who-chip');
    if (!chip) {
      chip = document.createElement('button');
      chip.id = 'who-chip'; chip.type = 'button'; chip.className = 'who-chip';
      chip.addEventListener('click', () => askStudent(true));
      document.querySelector('.nav-wrap').insertBefore(chip, document.getElementById('theme-btn'));
    }
    const s = student();
    chip.textContent = A.enabled ? A.label() : s ? '👤 ' + s.name.split(/\s+/)[0] : '👤 ใส่ชื่อ';
    chip.classList.toggle('is-login', A.enabled && !A.session() && !A.isGuest());
    chip.setAttribute('aria-label', A.enabled ? chip.textContent : s ? 'บัญชีของ ' + s.name + ' (กดเพื่อแก้ไข)' : 'ใส่ชื่อนักเรียน');
  }

  /* ---------- แผงสถิติของฉัน (หน้าแรก) + ดาวน์โหลด CSV ---------- */
  const fmtMin = (sec) => sec < 60 ? sec + ' วินาที' : Math.round(sec / 60) + ' นาที';
  function rows() {
    const d = DS.data; if (!d) return [];
    return d.lessons.filter((l) => l.status === 'ready').map((l) => snapshot(l.no, d));
  }
  function totals() {
    const r = rows();
    const sum = (k) => r.reduce((a, x) => a + (Number(x[k]) || 0), 0);
    return { seconds: sum('seconds') + (DS.Progress.get(0).seconds || 0), pc: sum('practiceCorrect'), pt: sum('practiceTotal'), qs: sum('quizScore'), qt: sum('quizTotal'), done: sum('done') };
  }
  function renderMe() {
    const el = document.getElementById('me-stats');
    if (!el || !DS.data) return;
    const t = totals(), s = student();
    const ch = DS.currentChapter(DS.data), mine = DS.lessonsOf(DS.data, ch), chDone = mine.filter((l) => DS.Progress.get(l.no).done).length;
    el.innerHTML =
      '<div class="me-card"><span class="me-ic">⏱️</span><b>' + fmtMin(t.seconds) + '</b><small>เวลาที่เรียนแล้ว</small></div>' +
      '<div class="me-card"><span class="me-ic">✏️</span><b>' + t.pc + ' / ' + (t.pt || 0) + '</b><small>ข้อลองทำเองที่ถูก</small></div>' +
      '<div class="me-card"><span class="me-ic">🎯</span><b>' + t.qs + ' / ' + (t.qt || 0) + '</b><small>คะแนนเช็กความเข้าใจ</small></div>' +
      '<div class="me-card"><span class="me-ic">🏅</span><b>' + chDone + ' / ' + mine.length + '</b><small>คาบที่เรียนจบ (บทที่ ' + ch + ')</small></div>';
    const who = document.getElementById('me-who');
    if (who) who.textContent = s ? s.name + ' · เลขที่ ' + s.number + ' · ห้อง ' + s.room : A.enabled ? (A.muted() ? 'โหมดผู้เยี่ยมชม ไม่ส่งผลให้ครู' : 'ยังไม่ได้เข้าสู่ระบบ — กดปุ่ม "เข้าสู่ระบบ" ด้านบนเพื่อให้ครูเห็นความก้าวหน้า') : 'ยังไม่ได้ใส่ชื่อ — กดปุ่ม "ใส่ชื่อ" ด้านบนเพื่อให้ครูเห็นความก้าวหน้า';
  }
  function downloadCsv() {
    const head = ['uid', 'ชื่อ', 'เลขที่', 'ห้อง', 'บทที่', 'คาบ', 'เวลาเรียน(วินาที)', 'เวลาเรียน(นาที)', 'จำนวนครั้งที่เข้า', 'ลองทำเองถูก', 'ลองทำเองทั้งหมด', 'คะแนนเช็กความเข้าใจ', 'เต็มเช็กความเข้าใจ', 'ฝึกเพิ่มถูก', 'ฝึกเพิ่มทั้งหมด', 'เรียนจบ', 'เวลาบันทึก'];
    const at = (no) => DS.data.lessons.find((l) => l.no === no);
    const lines = [head].concat(rows().map((r) => [r.uid, r.name, r.number, r.room, at(r.lesson).chapter, at(r.lesson).period, r.seconds, (r.seconds / 60).toFixed(1), r.visits, r.practiceCorrect, r.practiceTotal, r.quizScore, r.quizTotal, r.drillCorrect, r.drillTotal, r.done, r.lastSeen]));
    const csv = '﻿' + lines.map((l) => l.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'my-progress.csv'; document.body.appendChild(a); a.click(); a.remove();
  }

  document.addEventListener('ds:chapter', renderMe);
  document.addEventListener('ds:ready', () => {
    paintChip();
    const p = DS.Progress.get(PAGE);
    DS.Progress.update(PAGE, { visits: (p.visits || 0) + 1 });
    markDirty(PAGE);
    renderMe();
    const dl = document.getElementById('me-csv');
    if (dl) dl.addEventListener('click', downloadCsv);
    setTimeout(() => askStudent(false), 700);
    setTimeout(flush, 1500);
  });
})();
