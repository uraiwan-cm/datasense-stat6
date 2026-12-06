/* ==========================================================
   week.js — สรุปประจำสัปดาห์ (สัปดาห์ = จันทร์–อาทิตย์ ตามเวลาเครื่อง)
   - ตัวบันทึก (ทุกหน้า): ฟังเหตุการณ์ ds:answer แล้วจดลง ds6.weeklog = { 'YYYY-MM-DD': { q: ตอบกี่ครั้ง, ok: ถูกกี่ครั้ง, done: [คาบที่เรียนจบ] } }
     เริ่มนับตั้งแต่เปิดฟีเจอร์นี้ (ข้อมูลเก่าไม่มีวันที่จึงย้อนไม่ได้) เก็บย้อนหลัง 120 วัน
   - วันที่เข้าเรียนอ่านจาก ds6.acts ('visit:วันที่') · ภารกิจประจำวันอ่านจาก ds6.daily.days · เหรียญจาก ds6.badges (มีเวลาที่ได้)
   - เป้าหมาย ds6.weekGoal = { n: จำนวนวันที่อยากเข้าเรียนต่อสัปดาห์, t: เวลาที่ตั้ง }
   ข้อมูลอยู่ในเครื่องนักเรียน (บัญชีที่ล็อกอินซิงก์ข้ามเครื่องผ่าน js/sync.js) ไม่ส่งให้ครู · ตรวจด้วย node tools/verify-week.js
   ========================================================== */
(function (root) {
  'use strict';

  const KEEP_DAYS = 120, GOALS = [2, 3, 4, 5, 7];
  const dayOf = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  // บวกลบวันแบบ UTC จึงไม่เพี้ยนตามเขตเวลา/เวลาออมแสง
  function shift(day, n) {
    const t = new Date(day + 'T00:00:00Z');
    t.setUTCDate(t.getUTCDate() + n);
    return t.toISOString().slice(0, 10);
  }
  const monday = (day) => shift(day, -((new Date(day + 'T00:00:00Z').getUTCDay() + 6) % 7));
  const daysOf = (mon) => [0, 1, 2, 3, 4, 5, 6].map((i) => shift(mon, i));

  /* จดหนึ่งเหตุการณ์ลงบันทึก (ไม่แก้ของเดิม) · detail = รายละเอียดของ ds:answer */
  function record(log, day, detail, lessonNo) {
    detail = detail || {};
    const out = Object.assign({}, log), cur = out[day] || { q: 0, ok: 0, done: [] };
    const e = { q: cur.q || 0, ok: cur.ok || 0, done: (cur.done || []).slice() };
    if (detail.kind === 'quizAll') { e.q += Number(detail.total) || 0; e.ok += Math.min(Number(detail.right) || 0, Number(detail.total) || 0); }
    else if (detail.kind === 'done') { if (!lessonNo) return log; if (!e.done.includes(lessonNo)) e.done.push(lessonNo); }
    else if (['practice', 'quiz', 'drill'].includes(detail.kind)) { e.q++; if (detail.ok) e.ok++; }
    else return log;
    out[day] = e;
    const keys = Object.keys(out).sort();
    keys.slice(0, Math.max(0, keys.length - KEEP_DAYS)).forEach((k) => delete out[k]);
    return out;
  }

  /* สรุปหนึ่งสัปดาห์ */
  function weekOf(mon, src) {
    const log = src.log || {}, acts = src.acts || {}, daily = (src.daily && src.daily.days) || [], list = daysOf(mon);
    const days = list.map((d) => ({ day: d, visit: ('visit:' + d) in acts, mission: daily.includes(d), q: (log[d] || {}).q || 0, ok: (log[d] || {}).ok || 0 }));
    const done = [];
    list.forEach((d) => ((log[d] || {}).done || []).forEach((n) => { if (!done.includes(n)) done.push(n); }));
    const badges = Object.keys(src.badges || {}).filter((k) => {
      const t = new Date(src.badges[k]);
      return !isNaN(t) && list.includes(dayOf(t));
    });
    const q = days.reduce((s, d) => s + d.q, 0), ok = days.reduce((s, d) => s + d.ok, 0);
    return { mon: mon, days: days, studyDays: days.filter((d) => d.visit).length, missions: days.filter((d) => d.mission).length, q: q, ok: ok, pct: q ? Math.round(ok * 100 / q) : null, done: done, badges: badges };
  }
  function summary(src, today) {
    const mon = monday(today), cur = weekOf(mon, src), prev = weekOf(shift(mon, -7), src);
    const first = Object.keys(src.log || {}).sort()[0] || null;
    const goal = src.goal && GOALS.includes(src.goal.n) ? src.goal.n : null;
    return { cur: cur, prev: prev, goal: goal, goalMet: goal ? cur.studyDays >= goal : false, since: first, today: today };
  }
  // ข้อความให้กำลังใจแบบตรงไปตรงมา ไม่ตัดสินคน
  function note(s) {
    const c = s.cur, p = s.prev;
    if (s.goal && c.studyDays >= s.goal) return 'ครบเป้าหมายสัปดาห์นี้แล้ว 🎉 เข้าเรียนครบ ' + s.goal + ' วัน';
    if (s.goal) return 'อีก ' + (s.goal - c.studyDays) + ' วันจะครบเป้าหมาย ' + s.goal + ' วันของสัปดาห์นี้';
    if (c.studyDays > p.studyDays) return 'สัปดาห์นี้เข้าเรียนมากกว่าสัปดาห์ที่แล้ว ' + (c.studyDays - p.studyDays) + ' วัน';
    if (!c.studyDays) return 'สัปดาห์นี้ยังไม่ได้เข้าเรียน เริ่มวันนี้ก็ยังทัน';
    return 'ลองตั้งเป้าหมายจำนวนวันที่จะเข้าเรียนในสัปดาห์นี้ดูนะ';
  }

  const api = { KEEP_DAYS, GOALS, dayOf, shift, monday, daysOf, record, weekOf, summary, note };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.Week = api;

  /* ================= ฝั่งเบราว์เซอร์ ================= */
  const DS = root.DS;
  if (!DS || !root.document) return;
  const S = DS.Store, esc = DS.esc;
  const today = () => dayOf(new Date());
  const MONTH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const DOW = ['จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส', 'อา'];
  const fmt = (d) => Number(d.slice(8)) + ' ' + MONTH[Number(d.slice(5, 7)) - 1];

  /* ---------- ตัวบันทึก ---------- */
  document.addEventListener('ds:answer', (e) => {
    const log = S.get('weeklog', {}) || {}, next = record(log, today(), e.detail, Number(document.body.dataset.lesson) || 0);
    if (next !== log) S.set('weeklog', next);
  });

  /* ---------- หน้า week.html ---------- */
  const inputs = () => ({ log: S.get('weeklog', {}), acts: S.get('acts', {}), daily: S.get('daily', {}), badges: S.get('badges', {}), goal: S.get('weekGoal', null) });
  const trend = (a, b, unit) => { const d = a - b; return d === 0 ? '<small>เท่ากับสัปดาห์ที่แล้ว</small>' : '<small>' + (d > 0 ? '▲ มากกว่า' : '▼ น้อยกว่า') + 'สัปดาห์ที่แล้ว ' + Math.abs(d) + ' ' + unit + '</small>'; };

  function paintPage(data) {
    const host = document.getElementById('wk-root');
    if (!host) return;
    const s = summary(inputs(), today()), c = s.cur, p = s.prev;
    const hasPrev = !!s.since && s.since <= shift(c.mon, -1);   // สัปดาห์ก่อนหน้ามีบันทึกข้อที่ตอบ/คาบที่จบแล้วจึงเทียบได้
    const names = c.done.map((n) => '<li><a href="' + DS.lessonUrl(n) + '">' + esc(DS.lessonName(data, n)) + '</a></li>').join('');
    const badge = c.badges.map((id) => { const b = root.Rewards && root.Rewards.BADGES.find((x) => x[0] === id); return b ? '<span class="wk-badge">' + b[1] + ' ' + esc(b[2]) + '</span>' : ''; }).join('');
    const xp = root.Rewards ? root.Rewards.weekXp() : null;
    host.innerHTML =
      '<section class="card wk-head"><h2>สัปดาห์ ' + fmt(c.mon) + ' – ' + fmt(shift(c.mon, 6)) + '</h2>' +
      '<ol class="dy-week wk-days" aria-label="เจ็ดวันของสัปดาห์นี้">' + c.days.map((d, i) => '<li class="' + (d.visit ? 'on' : '') + (d.day === s.today ? ' today' : '') + '"><span aria-hidden="true">' + (d.visit ? '✅' : d.day > s.today ? '·' : '○') + '</span><small>' + DOW[i] + '</small><span class="sr-only">' + d.day + (d.visit ? ' เข้าเรียน' : ' ไม่ได้เข้า') + '</span></li>').join('') + '</ol>' +
      '<p class="wk-note" aria-live="polite">' + esc(note(s)) + '</p>' +
      '<div class="wk-goal"><span>เป้าหมายวันเข้าเรียนต่อสัปดาห์:</span> ' + GOALS.map((n) => '<button type="button" class="btn btn-ghost btn-sm' + (s.goal === n ? ' is-on' : '') + '" data-goal="' + n + '" aria-pressed="' + (s.goal === n) + '">' + n + ' วัน</button>').join(' ') + '</div></section>' +
      '<div class="result-grid wk-tiles">' +
      '<div class="stat-tile"><small>วันที่เข้าเรียน</small><b>' + c.studyDays + '/7</b>' + trend(c.studyDays, p.studyDays, 'วัน') + '</div>' +
      '<div class="stat-tile"><small>ตอบข้อ (ครั้ง)</small><b>' + c.q + '</b>' + (hasPrev ? trend(c.q, p.q, 'ครั้ง') : '') + '</div>' +
      '<div class="stat-tile"><small>ตอบถูก</small><b>' + (c.pct == null ? '–' : c.pct + '%') + '</b><small>' + c.ok + ' จาก ' + c.q + ' ครั้ง</small></div>' +
      '<div class="stat-tile"><small>ภารกิจประจำวันครบ</small><b>' + c.missions + ' วัน</b>' + trend(c.missions, p.missions, 'วัน') + '</div>' +
      (xp == null ? '' : '<div class="stat-tile"><small>XP สัปดาห์นี้</small><b>' + xp + '</b></div>') +
      '<div class="stat-tile"><small>เรียนจบ (คาบ)</small><b>' + c.done.length + '</b>' + (hasPrev ? trend(c.done.length, p.done.length, 'คาบ') : '') + '</div></div>' +
      (names ? '<section class="card"><h3>คาบที่เรียนจบสัปดาห์นี้</h3><ul>' + names + '</ul></section>' : '') +
      (badge ? '<section class="card"><h3>เหรียญใหม่สัปดาห์นี้</h3><p>' + badge + '</p></section>' : '') +
      '<p class="hint">' + (s.since ? 'จำนวนข้อที่ตอบและคาบที่เรียนจบ เริ่มนับตั้งแต่ ' + fmt(s.since) + ' (วันที่เริ่มใช้หน้านี้) ส่วนวันที่เข้าเรียนและภารกิจประจำวันนับจากข้อมูลที่มีอยู่แล้ว' : 'จำนวนข้อที่ตอบและคาบที่เรียนจบจะเริ่มนับตั้งแต่ตอนนี้ ส่วนวันที่เข้าเรียนและภารกิจประจำวันนับจากข้อมูลที่มีอยู่แล้ว') + ' · ข้อมูลอยู่ในเครื่องของเธอ ไม่ส่งให้ใคร</p>' +
      '<div class="btn-row"><a class="btn btn-primary" href="index.html">📖 กลับไปเรียนต่อ</a><a class="btn btn-ghost" href="daily.html">🎯 ภารกิจประจำวัน</a><a class="btn btn-ghost" href="review.html">🔁 ทบทวนข้อที่เคยผิด</a></div>';
    host.querySelectorAll('[data-goal]').forEach((b) => b.addEventListener('click', () => { S.set('weekGoal', { n: Number(b.dataset.goal), t: Date.now() }); paintPage(data); }));
  }

  document.addEventListener('ds:ready', (e) => { if (document.body.dataset.page === 'week') paintPage(e.detail); });
})(typeof window !== 'undefined' ? window : this);
