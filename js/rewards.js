/* ==========================================================
   rewards.js — แต้มประสบการณ์ (XP) ระดับ เหรียญรางวัล และเป้าหมายประจำคาบ
   ใช้ข้อมูลที่ระบบเก็บอยู่แล้ว (ความก้าวหน้า แบบฝึกหัด ฝึกเพิ่ม แบบทดสอบ เครื่องมือ) ไม่มีอันดับเทียบกับเพื่อน
   เก็บเฉพาะในเครื่องนักเรียน: ds6.badges (เหรียญที่ได้) ds6.drills (สถิติฝึกเพิ่ม) ds6.tools (เครื่องมือที่เคยใช้)
   ========================================================== */
(function () {
  'use strict';
  const DS = window.DS, S = DS.Store, esc = DS.esc;
  const LEVELS = [[0, '🌱', 'มือใหม่'], [100, '🔍', 'นักสำรวจข้อมูล'], [250, '📊', 'นักอ่านกราฟ'], [450, '🧮', 'นักคำนวณ'], [700, '🧠', 'นักวิเคราะห์'], [1000, '🏆', 'ปรมาจารย์สถิติ']];

  /* ---------- ดึงตัวเลขสรุปจากข้อมูลที่เก็บไว้ ---------- */
  function facts() {
    const prog = DS.Progress.all(), dr = S.get('drills', { stats: {}, lessons: {} }), tests = S.get('tests', []), tools = S.get('tools', {});
    const nos = Object.keys(prog).filter((k) => Number(k) > 0);
    const f = { done: 0, done1: 0, done2: 0, done3: 0, practice: 0, quizPts: 0, perfect: false, seconds: 0, drillOk: (dr.stats && dr.stats.correct) || 0, bestStreak: (dr.stats && dr.stats.best) || 0, maxLevel: 1, tools: Object.keys(tools).length, pre: false, post: false, gain: null, cls: !!(S.get('classdata', null) || S.get('clsDone', false)), detective: 0, eagle: false };
    nos.forEach((k) => {
      const p = prog[k];
      if (p.done) { f.done++; const n = Number(k); if (n <= 14) f.done3++; else if (n >= 101 && n <= 106) f.done1++; else if (n >= 201 && n <= 204) f.done2++; }   // รหัสคาบ: บท 1 = 101–106, บท 2 = 201–204, บท 3 = 1–14
      f.practice += Object.keys(p.practice || {}).filter((x) => p.practice[x]).length;
      if (p.quiz) { f.quizPts += p.quiz.score; if (p.quiz.score === p.quiz.total) f.perfect = true; }
      f.seconds += p.seconds || 0;
    });
    f.seconds += (prog[0] && prog[0].seconds) || 0;
    Object.keys(dr.lessons || {}).forEach((k) => { f.maxLevel = Math.max(f.maxLevel, dr.lessons[k].level || 1); });
    const pre = tests.filter((t) => t.mode === 'pre').pop(), post = tests.filter((t) => t.mode === 'post').pop();
    f.pre = !!pre; f.post = !!post;
    if (pre && post && pre.score < pre.total) f.gain = (post.score - pre.score) / (pre.total - pre.score);
    f.survey = S.get('surveys', []).length > 0;
    const dt = S.get('detective', {}), dk = Object.keys(dt).filter((k) => dt[k].trick && dt[k].num);
    f.detective = dk.length; f.eagle = dk.length >= 5 && dk.every((k) => dt[k].first);
    return f;
  }
  function xp(f) { f = f || facts(); return f.practice * 10 + f.drillOk * 5 + f.quizPts * 3 + f.done * 30 + (f.pre ? 20 : 0) + (f.post ? 30 : 0) + (f.survey ? 10 : 0) + (f.cls ? 15 : 0) + f.tools * 5 + f.detective * 10; }
  function level(x) {
    let i = 0; LEVELS.forEach((l, k) => { if (x >= l[0]) i = k; });
    const cur = LEVELS[i], nxt = LEVELS[i + 1];
    return { idx: i, emoji: cur[1], name: cur[2], from: cur[0], to: nxt ? nxt[0] : null, pct: nxt ? Math.round((x - cur[0]) / (nxt[0] - cur[0]) * 100) : 100 };
  }

  const BADGES = [
    ['first', '👣', 'ก้าวแรก', 'เรียนจบ 1 คาบ', (f) => f.done >= 1],
    ['ch1', '🧭', 'จบบทที่ 1', 'เรียนจบบทที่ 1 ครบ 6 คาบ', (f) => f.done1 >= 6],
    ['ch2', '🗂️', 'จบบทที่ 2', 'เรียนจบบทที่ 2 ครบ 4 คาบ', (f) => f.done2 >= 4],
    ['half', '⛰️', 'ครึ่งทางบทที่ 3', 'เรียนจบบทที่ 3 แล้ว 7 คาบ', (f) => f.done3 >= 7],
    ['all', '🎓', 'จบบทที่ 3', 'เรียนจบบทที่ 3 ครบ 14 คาบ', (f) => f.done3 >= 14],
    ['grand', '🏅', 'ครบทั้ง 3 บท', 'เรียนจบครบทั้ง 24 คาบ (บทที่ 1–3)', (f) => f.done1 >= 6 && f.done2 >= 4 && f.done3 >= 14],
    ['perfect', '💯', 'เต็มสิบ', 'เช็กความเข้าใจได้เต็มในคาบใดคาบหนึ่ง', (f) => f.perfect],
    ['drill10', '💪', 'นักฝึก', 'ตอบฝึกเพิ่มถูก 10 ข้อ', (f) => f.drillOk >= 10],
    ['drill50', '🔥', 'ฝึกหนัก', 'ตอบฝึกเพิ่มถูก 50 ข้อ', (f) => f.drillOk >= 50],
    ['streak5', '⚡', 'สายฟ้า', 'ตอบฝึกเพิ่มถูกติดกัน 5 ข้อ', (f) => f.bestStreak >= 5],
    ['level3', '🚀', 'ก้าวขึ้นอีกขั้น', 'ฝึกเพิ่มถึงระดับท้าทายในคาบใดคาบหนึ่ง', (f) => f.maxLevel >= 3],
    ['tools', '🧰', 'นักสำรวจเครื่องมือ', 'ลองใช้เครื่องมือช่วยคิดครบ 4 อย่าง', (f) => f.tools >= 4],
    ['pre', '📝', 'เริ่มต้นดี', 'ทำแบบทดสอบก่อนเรียน', (f) => f.pre],
    ['gain', '📈', 'พัฒนาการเด่น', 'คะแนนหลังเรียนเพิ่มขึ้น (N-gain ตั้งแต่ 0.30)', (f) => f.gain != null && f.gain >= 0.3],
    ['mydata', '📋', 'นักเก็บข้อมูล', 'ส่งข้อมูลของตัวเองให้ห้อง', (f) => f.cls],
    ['det1', '🕵️', 'นักสืบฝึกหัด', 'ไขคดีนักสืบข้อมูลสำเร็จ 1 คดี', (f) => f.detective >= 1],
    ['det5', '🔎', 'นักสืบเต็มตัว', 'ไขคดีนักสืบข้อมูลครบ 5 คดี', (f) => f.detective >= 5],
    ['eagle', '🦅', 'ตาเหยี่ยว', 'ระบุกลลวงถูกในครั้งแรกทั้ง 5 คดี', (f) => f.eagle],
    ['hour', '⏰', 'ขยัน', 'เรียนรวมครบ 60 นาที', (f) => f.seconds >= 3600]
  ];

  /* ---------- ตารางคะแนนประจำสัปดาห์ (สมัครใจ) ----------
     XP รายสัปดาห์ = XP รวมตอนนี้ − XP ตอนเริ่มสัปดาห์ (เริ่มนับสัปดาห์แรกจากวันที่เปิดใช้ฟีเจอร์นี้)
     ส่งขึ้น Sheets เฉพาะคนที่เลือกเข้าร่วม โดยส่งเพียง avatar ชื่อเล่น ห้อง ระดับ และตัวเลข XP (ไม่ส่งชื่อจริง/เลขที่) */
  function weekKey(d) {
    d = d ? new Date(d) : new Date();
    const day = (d.getDay() + 6) % 7;                          // จันทร์ = 0
    const m = new Date(d.getFullYear(), d.getMonth(), d.getDate() - day);
    return m.getFullYear() + '-' + String(m.getMonth() + 1).padStart(2, '0') + '-' + String(m.getDate()).padStart(2, '0');
  }
  const syncPending = () => !!(window.DSSync && window.DSSync.pending());
  function weekXp(x) {
    x = x == null ? xp() : x;
    const wk = weekKey(); let b = S.get('weekBase', null);
    if (!b || b.week !== wk) {
      if (syncPending()) return 0;                            // รอดึงข้อมูลจากเครื่องอื่นก่อนจึงตั้งค่าต้นสัปดาห์
      b = { week: wk, xp: x }; S.set('weekBase', b);
    }
    return Math.max(0, x - b.xp);
  }
  const boardPrefs = () => S.get('board', { on: false, nick: '' });
  function syncBoard(x) {
    const pf = boardPrefs(), CFG = window.DS_CONFIG || {};
    if (!pf.on || !pf.nick || !CFG.endpoint || !window.Tracker || syncPending()) return;
    // รหัสของแถวบนตารางคะแนนใช้ร่วมกันทุกเครื่องของบัญชีเดียวกัน (คนละตัวกับรหัสข้อมูลไม่ระบุชื่ออื่น)
    const shared = window.DSSync && window.DSAuth && window.DSAuth.session() && window.DSAuth.session().sync === 1;
    if (shared && !pf.uid) { pf.uid = 'b' + Math.random().toString(36).slice(2, 12); S.set('board', pf); }
    const st = S.get('student', null) || {}, wx = weekXp(x), sig = [weekKey(), pf.nick, st.room || '', wx, x, pf.avatar || ''].join('|');
    if (S.get('boardSent', '') === sig) return;
    S.set('boardSent', sig);
    window.Tracker.post('xp', Object.assign(pf.uid ? { uid: pf.uid } : {}, { week: weekKey(), nick: pf.nick, room: st.room || '', weekXp: wx, totalXp: x, level: level(x).name, avatar: pf.avatar || '' }), true);
  }

  /* ---------- ตรวจเหรียญใหม่ ---------- */
  let checking = false;
  function check() {
    if (checking) return;
    checking = true;
    try {
      const f = facts(), have = S.get('badges', {}), fresh = [];
      BADGES.forEach((b) => { if (!have[b[0]] && b[4](f)) { have[b[0]] = new Date().toISOString(); fresh.push(b); } });
      if (fresh.length) {
        S.set('badges', have);
        fresh.forEach((b, i) => setTimeout(() => { DS.toast('🏅 ได้เหรียญใหม่: ' + b[1] + ' ' + b[2]); const t = document.querySelector('.toast'); if (t) DS.confetti(t); }, i * 2800));
      }
      const lv = level(xp(f)), prev = S.get('lastLevel', 0);
      if (lv.idx > prev) { S.set('lastLevel', lv.idx); setTimeout(() => DS.toast('⭐ ขึ้นระดับ ' + lv.emoji + ' ' + lv.name + '!'), fresh.length * 2800); }
      syncBoard(xp(f));
      paintHome(); paintGoals();
    } finally { checking = false; }
  }

  /* ---------- หน้าแรก: ระดับและเหรียญ ---------- */
  function paintHome() {
    const el = document.getElementById('rewards-box');
    if (!el) return;
    const f = facts(), x = xp(f), lv = level(x), have = S.get('badges', {});
    el.innerHTML =
      '<div class="lv-row"><div class="lv-emoji" aria-hidden="true">' + lv.emoji + '</div><div class="lv-main"><div class="lv-name">ระดับ: <b>' + esc(lv.name) + '</b> · ' + x + ' XP</div>' +
      '<div class="lv-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + lv.pct + '"><i style="width:' + lv.pct + '%"></i></div>' +
      '<small>' + (lv.to ? 'อีก ' + (lv.to - x) + ' XP ถึงระดับถัดไป' : 'ถึงระดับสูงสุดแล้ว 🎉') + '</small></div></div>' +
      '<div class="badge-grid">' + BADGES.map((b) => {
        const got = !!have[b[0]];
        return '<div class="badge' + (got ? ' got' : '') + '" title="' + esc(b[3]) + '"><span class="b-ic" aria-hidden="true">' + (got ? b[1] : '🔒') + '</span><b>' + esc(b[2]) + '</b><small>' + esc(b[3]) + '</small></div>';
      }).join('') + '</div>' +
      '<p class="hint" style="margin:10px 0 0">XP มาจาก: ลองทำเองถูก (10), ฝึกเพิ่มถูก (5), เช็กความเข้าใจ (3/ข้อ), จบคาบ (30), ทำแบบทดสอบและแบบประเมิน, ลองเครื่องมือ, ไขคดีนักสืบข้อมูล (10/คดี) — ' + (window.DSAuth && window.DSAuth.enabled && window.DSAuth.session() && window.DSAuth.session().sync === 1 ? 'บันทึกกับบัญชีของคุณ เปิดเครื่องอื่นก็เห็น' : 'เก็บไว้ในเครื่องนี้') + ' ไม่ต้องแข่งกับใคร</p>' +
      '<p class="hint" style="margin:6px 0 0">XP สัปดาห์นี้ <b>' + weekXp(x) + '</b> · <a href="leaderboard.html">🏆 ตารางคะแนนประจำสัปดาห์</a> (เข้าร่วมหรือไม่ก็ได้)</p>';
  }

  /* ---------- หน้าบทเรียน: เป้าหมายประจำคาบ ---------- */
  function goalsFor(no, data) {
    const p = DS.Progress.get(no), L = data && data.lessons.find((l) => l.no === no);
    const dr = S.get('drills', { lessons: {} }).lessons[no] || {};
    const pr = Object.keys(p.practice || {}).filter((k) => p.practice[k]).length, pt = L ? L.practice.length : 0;
    const q = p.quiz;
    const hasDrill = !!(window.Drills && window.Drills.BY_LESSON[no]);   // คาบที่ไม่มีโจทย์ฝึกสุ่ม ไม่ตั้งเป้าข้อนี้
    return [
      ['✏️', 'ลองทำเองถูกอย่างน้อยครึ่งหนึ่ง (' + pr + '/' + pt + ')', pt > 0 && pr >= Math.ceil(pt / 2)],
      ['🎯', 'เช็กความเข้าใจให้ครบ (' + (q ? q.score + '/' + q.total : 'ยังไม่ทำ') + ')', !!q],
      hasDrill && ['⚡', 'ฝึกเพิ่มถูก 3 ข้อ (' + Math.min(dr.correct || 0, 3) + '/3)', (dr.correct || 0) >= 3],
      ['🏁', 'ทำเครื่องหมายเรียนจบคาบ', !!p.done]
    ].filter(Boolean);
  }
  function paintGoals() {
    const root = document.getElementById('lesson-root');
    const no = Number(document.body.dataset.lesson);
    if (!root || !no || !DS.data) return;
    let box = document.getElementById('goal-box');
    if (!box) {
      const body = root.querySelector('.lesson-body');
      if (!body) return;
      box = document.createElement('aside');
      box.id = 'goal-box'; box.className = 'goal-box'; box.setAttribute('aria-label', 'เป้าหมายประจำคาบ');
      body.insertBefore(box, body.firstChild);
    }
    const g = goalsFor(no, DS.data), n = g.filter((x) => x[2]).length;
    box.innerHTML = '<div class="goal-head"><b>🎯 เป้าหมายประจำคาบ</b><span class="score-pill">' + n + ' / ' + g.length + '</span></div><ul>' +
      g.map((x) => '<li class="' + (x[2] ? 'ok' : '') + '"><span aria-hidden="true">' + (x[2] ? '✅' : x[0]) + '</span> ' + esc(x[1]) + '</li>').join('') + '</ul>' +
      (n === g.length ? '<p class="goal-done">🎉 ครบทุกเป้าหมายของคาบนี้แล้ว เก่งมาก!</p>' : '');
    if (n === g.length && !S.get('goalDone' + no, false)) { S.set('goalDone' + no, true); DS.confetti(box); }
  }

  window.Rewards = { check, facts, xp, level, BADGES, paintGoals, weekKey, weekXp, boardPrefs, syncBoard };
  document.addEventListener('ds:ready', () => { check(); setTimeout(check, 300); setTimeout(check, 1200); setInterval(check, 4000); });
})();
