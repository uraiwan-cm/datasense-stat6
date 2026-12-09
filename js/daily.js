/* ==========================================================
   daily.js — ภารกิจประจำวัน: วันละ 3 ข้อ นับวันที่ทำครบติดต่อกัน
   - ข้อมาจาก "เช็กความเข้าใจ" ของคาบที่เคยเรียน ให้ข้อที่เคยผิดและยังไม่แก้ได้ 1 ข้อก่อน แล้วเลือกข้อที่ไม่ได้เจอนานที่สุด
   - ตอบผิดลองใหม่ได้ ครบ 3 ข้อถูก = ผ่านภารกิจของวันนั้น
   - เก็บในเครื่อง ds6.daily = { day, ids, ok: {id:true}, days: [วันที่ทำครบ], best, seen: {id: วันที่เจอล่าสุด} }
     บัญชีที่ล็อกอินซิงก์ข้ามเครื่องผ่าน js/sync.js · ไม่ส่งข้อมูลให้ครู
   ใช้ทั้งหน้าแรก (แถบภารกิจใต้การ์ดเรียนต่อ) และหน้า daily.html · ตรวจด้วย node tools/verify-daily.js
   ========================================================== */
(function (root) {
  'use strict';

  const SIZE = 3, KEEP_DAYS = 400;
  const started = (p) => !!(p && (p.visited || p.done || p.quiz || Object.keys(p.practice || {}).length));

  // วันที่แบบ YYYY-MM-DD ของวันก่อนหน้า (คิดแบบ UTC จึงไม่เพี้ยนตามเขตเวลา)
  function before(day) {
    const t = new Date(day + 'T00:00:00Z');
    t.setUTCDate(t.getUTCDate() - 1);
    return t.toISOString().slice(0, 10);
  }
  /* จำนวนวันติดกันถึงวันนี้ (วันนี้ยังไม่ทำ ให้นับถึงเมื่อวาน เพราะยังมีเวลาทำต่อ) */
  function streak(days, today) {
    const has = new Set(days || []);
    let d = has.has(today) ? today : before(today), n = 0;
    while (has.has(d)) { n++; d = before(d); }
    return n;
  }
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

  /* เลือกข้อของวันนี้ → รหัสข้อ SIZE ข้อ (วันเดียวกันและข้อมูลเดียวกันได้ชุดเดิม) */
  function pick(data, progress, misses, seen, day, fallbackNo) {
    const ready = data.lessons.filter((l) => l.status === 'ready' && (l.quiz || []).length);
    const itemsOf = (list) => [].concat(...list.map((l) => l.quiz.map((q) => ({ id: q.id, no: l.no }))));
    let lessons = ready.filter((l) => started(progress[l.no]));
    if (!lessons.length) lessons = ready.filter((l) => l.no === fallbackNo);
    if (!lessons.length) lessons = ready.slice(0, 1);
    let pool = itemsOf(lessons);
    for (let i = 0; pool.length < SIZE && i < ready.length; i++) if (!lessons.includes(ready[i])) pool = pool.concat(itemsOf([ready[i]]));
    const order = (a, b) => String((seen || {})[a.id] || '').localeCompare(String((seen || {})[b.id] || '')) || hash(day + a.id) - hash(day + b.id);
    pool.sort(order);
    const out = [];
    const wrong = pool.filter((x) => (misses || {})[x.id] && !misses[x.id].cleared).sort((a, b) => misses[b.id].n - misses[a.id].n || order(a, b));
    if (wrong.length) out.push(wrong[0]);
    // รอบแรกเอาคาบละข้อ จะได้ทบทวนหลายเรื่อง ถ้าไม่พอจึงซ้ำคาบ
    [true, false].forEach((spread) => pool.forEach((x) => {
      if (out.length < SIZE && !out.includes(x) && !(spread && out.some((y) => y.no === x.no))) out.push(x);
    }));
    return out.map((x) => x.id);
  }

  /* บันทึกว่าทำครบแล้วในวันนั้น (เรียกซ้ำได้) */
  function complete(state, day) {
    const days = Array.from(new Set((state.days || []).concat(day))).sort().slice(-KEEP_DAYS);
    return Object.assign({}, state, { days: days, best: Math.max(state.best || 0, streak(days, day)) });
  }
  const allDone = (state) => !!(state && state.ids && state.ids.length && state.ids.every((id) => (state.ok || {})[id]));

  const api = { SIZE, pick, streak, before, complete, allDone, started };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.Daily = api;

  /* ================= ฝั่งเบราว์เซอร์ ================= */
  const DS = root.DS, S = DS.Store, esc = DS.esc;
  const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const peek = () => S.get('daily', {}) || {};

  // ชุดของวันนี้ (สร้างใหม่เมื่อขึ้นวันใหม่ หรือข้อเดิมถูกถอดออกจากบทเรียน)
  function load(data) {
    const day = todayKey(), known = new Map();
    data.lessons.forEach((l) => (l.quiz || []).forEach((q) => known.set(q.id, { q: q, l: l })));
    let st = peek();
    if (st.day !== day || !(st.ids || []).length || !st.ids.every((id) => known.has(id))) {
      const fallback = root.DSContinue ? (root.DSContinue.pick(data, DS.Progress.all(), S.get('lastLesson', null), DS.currentChapter(data)).lesson || {}).no : 1;
      const ids = pick(data, DS.Progress.all(), S.get('misses', {}), st.seen, day, fallback);
      const seen = Object.assign({}, st.seen);
      ids.forEach((id) => { seen[id] = day; });
      st = { day: day, ids: ids, ok: {}, days: st.days || [], best: st.best || 0, seen: seen };
      S.set('daily', st);
    }
    if (allDone(st) && !st.days.includes(day)) { st = complete(st, day); S.set('daily', st); }   // ครบจากการรวมข้อมูลสองเครื่อง
    return { st: st, known: known, day: day };
  }

  const dots = (st) => st.ids.map((id) => '<i class="' + ((st.ok || {})[id] ? 'on' : '') + '"></i>').join('');
  const flame = (n) => n ? '🔥 ติดต่อกัน <b>' + n + '</b> วัน' : '🔥 เริ่มนับวันแรกได้วันนี้';

  /* ---------- หน้าแรก: แถบใต้การ์ดเรียนต่อ ---------- */
  function paintStrip(data) {
    const card = document.getElementById('go-card');
    if (!card) return;
    let el = document.getElementById('daily-strip');
    if (!el) {
      el = document.createElement('a');
      el.id = 'daily-strip'; el.className = 'daily-strip'; el.href = 'daily.html';
      card.after(el);
    }
    const t = load(data), got = t.st.ids.filter((id) => t.st.ok[id]).length, full = allDone(t.st);
    el.classList.toggle('is-done', full);
    el.innerHTML = '<span class="ds-ic" aria-hidden="true">' + (full ? '🏅' : '🎯') + '</span><span class="ds-text"><b>ภารกิจวันนี้</b> ' +
      (full ? 'ครบแล้ว เก่งมาก' : 'ถูกแล้ว ' + got + ' จาก ' + t.st.ids.length + ' ข้อ') +
      '<small>' + flame(streak(t.st.days, t.day)) + '</small></span><span class="ds-go">' + (full ? 'ดู' : got ? 'ทำต่อ' : 'ทำเลย') + ' ➜</span>';
  }

  /* ---------- หน้าภารกิจ ---------- */
  function week(st, day) {
    const list = [];
    for (let d = day, i = 0; i < 7; i++, d = before(d)) list.unshift(d);
    const name = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
    return '<ol class="dy-week" aria-label="เจ็ดวันล่าสุด">' + list.map((d) => {
      const on = st.days.includes(d);
      return '<li class="' + (on ? 'on' : '') + (d === day ? ' today' : '') + '"><span aria-hidden="true">' + (on ? '🔥' : '·') + '</span><small>' + name[new Date(d + 'T00:00:00Z').getUTCDay()] + '</small>' +
        '<span class="sr-only">' + d + (on ? ' ทำครบ' : ' ยังไม่ครบ') + '</span></li>';
    }).join('') + '</ol>';
  }

  function logMiss(id, no, ok) {
    const m = S.get('misses', {}), old = m[id];
    if (ok && !old) return;
    const e = old || { kind: 'quiz', lesson: no, n: 0, cleared: true };
    if (ok) e.cleared = true; else { e.n++; e.cleared = false; e.t = Date.now(); }
    m[id] = e; S.set('misses', m);
  }

  function paintPage(data) {
    const host = document.getElementById('dy-root');
    if (!host) return;
    const t = load(data), SRC = {};
    const cards = t.st.ids.map((id, i) => {
      const item = t.known.get(id), q = item.q, l = item.l, got = !!t.st.ok[id];
      let text = DS.fmtQ(q.q), sol = esc(q.explain);
      const src = root.SrcNum ? root.SrcNum.colorize([text], [sol]) : null;
      if (src && src.count) { sol = src.solutions[0] + root.SrcNum.LEGEND; SRC[id] = src.problems[0]; }
      return '<div class="qa dy-card' + (got ? ' is-ok' : '') + '" data-id="' + id + '"><div class="rv-meta"><a href="' + DS.lessonUrl(l.no) + '#sec-quiz">' + esc(DS.lessonName(data, l.no)) + '</a></div>' +
        '<div class="q"><span class="qn">ข้อ ' + (i + 1) + '</span>' + text + '</div>' +
        '<fieldset class="opts" aria-label="ตัวเลือกข้อ ' + (i + 1) + '"' + (got ? ' disabled' : '') + '>' + q.choices.map((c, k) =>
          '<label class="opt"><input type="radio" name="' + id + '" value="' + k + '"' + (got && k === q.correct ? ' checked' : '') + '><span>' + esc(c) + '</span></label>').join('') + '</fieldset>' +
        '<div class="btn-row"' + (got ? ' hidden' : '') + '><button class="btn btn-primary btn-sm" type="button" data-a="chk">ตรวจคำตอบ</button><button class="sol-link" type="button" data-a="sol" hidden>ดูเฉลยวิธีคิด</button></div>' +
        '<div class="feedback' + (got ? ' ok' : '') + '" role="status"' + (got ? '' : ' hidden') + '>' + (got ? '✅ ข้อนี้ผ่านแล้ว' : '') + '</div>' +
        '<div class="callout tip" data-s' + (got ? '' : ' hidden') + '><span class="ic" aria-hidden="true">📝</span><div><b class="t">เฉลย</b>' + sol + '</div></div></div>';
    }).join('');
    host.innerHTML = '<div class="dy-head card"><div class="dy-streak" id="dy-streak"></div>' + week(t.st, t.day) + '<p class="dy-count" id="dy-count" aria-live="polite"></p></div>' +
      cards + '<div class="dy-end card" id="dy-end" hidden></div>';

    const head = (st) => {
      const got = st.ids.filter((id) => st.ok[id]).length, n = streak(st.days, t.day);
      host.querySelector('#dy-streak').innerHTML = flame(n) + (st.best > n ? ' <small>(ดีที่สุด ' + st.best + ' วัน)</small>' : '');
      host.querySelector('#dy-count').innerHTML = '<span class="dy-dots" aria-hidden="true">' + dots(st) + '</span> ถูกแล้ว ' + got + ' จาก ' + st.ids.length + ' ข้อ';
      const end = host.querySelector('#dy-end');
      end.hidden = !allDone(st);
      if (!end.hidden) end.innerHTML = '<h2>🎉 ภารกิจวันนี้ครบแล้ว</h2><p>ติดต่อกัน <b>' + n + '</b> วัน กลับมาพรุ่งนี้เพื่อต่อไฟให้ยาวขึ้น</p>' +
        '<div class="btn-row"><a class="btn btn-primary" href="index.html">📖 กลับไปเรียนต่อ</a><a class="btn btn-ghost" href="review.html">🔁 ทบทวนข้อที่เคยผิด</a></div>';
    };
    head(t.st);

    host.querySelectorAll('.dy-card').forEach((card) => {
      const id = card.dataset.id, item = t.known.get(id), q = item.q, fb = card.querySelector('.feedback'), sol = card.querySelector('[data-s]'), more = card.querySelector('[data-a="sol"]');
      let tries = 0;
      const colour = (on) => { if (SRC[id]) { const el = card.querySelector('.q'); root.SrcNum.toggle(el, '<span class="qn">' + el.querySelector('.qn').textContent + '</span>' + SRC[id], on); } };
      const show = (ok, msg) => { fb.hidden = false; fb.className = 'feedback ' + (ok ? 'ok' : 'no'); fb.innerHTML = msg; };
      if (t.st.ok[id]) colour(true);
      more.addEventListener('click', () => { sol.hidden = !sol.hidden; colour(!sol.hidden); });
      card.querySelector('[data-a="chk"]').addEventListener('click', () => {
        if (todayKey() !== t.day) { paintPage(data); DS.toast('ขึ้นวันใหม่แล้ว นี่คือภารกิจของวันนี้'); return; }
        // ข้อมูลที่ซิงก์มาจากอีกเครื่องอาจเปลี่ยนชุดข้อของวันนี้ไปแล้ว
        if (!(peek().ids || []).includes(id)) { paintPage(data); DS.toast('อัปเดตภารกิจจากอีกเครื่องแล้ว'); return; }
        const c = card.querySelector('input:checked');
        if (!c) return show(false, 'เลือกคำตอบก่อนนะ');
        const given = Number(c.value), ok = given === q.correct;
        logMiss(id, item.l.no, ok);
        document.dispatchEvent(new CustomEvent('ds:answer', { detail: { kind: 'quiz', ok: ok } }));
        if (!ok) {
          tries++;
          const note = DS.wrongNote(q, given);
          if (tries >= 2) more.hidden = false;
          show(false, (note ? '🔍 ' + esc(note) : '🤔 ยังไม่ใช่ ลองอีกครั้ง') + (tries >= 2 ? ' · กด "ดูเฉลยวิธีคิด" ได้' : ''));
          DS.renderMath(fb);
          return;
        }
        let st = peek();
        st.ok = Object.assign({}, st.ok, { [id]: true });
        const finished = allDone(st) && !(st.days || []).includes(t.day);
        if (finished) st = complete(st, t.day);
        S.set('daily', st);
        if (root.Rewards) { root.Rewards.act('daily:' + t.day + ':' + id, 3); if (finished) root.Rewards.act('daily:' + t.day, 10); root.Rewards.check(); }
        show(true, '🎉 ถูกต้อง!');
        card.classList.add('is-ok'); card.querySelector('.opts').disabled = true; card.querySelector('.btn-row').hidden = true;
        sol.hidden = false; colour(true);
        if (finished) { host.querySelector('.dy-head').outerHTML = '<div class="dy-head card"><div class="dy-streak" id="dy-streak"></div>' + week(st, t.day) + '<p class="dy-count" id="dy-count" aria-live="polite"></p></div>'; }
        head(st);
        if (finished) DS.confetti(host.querySelector('#dy-end'));
      });
    });
    DS.renderMath(host);
  }

  document.addEventListener('ds:ready', (e) => {
    const data = e.detail, strip = () => paintStrip(data);
    if (document.body.dataset.page === 'home') {
      strip();
      setTimeout(strip, 400);
      window.addEventListener('pageshow', (ev) => { if (ev.persisted) strip(); });
    } else paintPage(data);
  });
})(typeof window !== 'undefined' ? window : this);
