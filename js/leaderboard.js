/* ==========================================================
   leaderboard.js — ตารางคะแนน XP ประจำสัปดาห์ (สมัครใจ ใช้ชื่อเล่น)
   - นักเรียนเลือกเข้าร่วมเอง ตั้งชื่อเล่น (ไม่ใช้ชื่อจริง) ระบบส่งเฉพาะ ชื่อเล่น ห้อง XP ขึ้น Google Sheets (type = 'xp')
   - ดึงกลับด้วย action=board (ไม่มี uid) ถ้ายังไม่ตั้ง endpoint ใช้ข้อมูลตัวอย่างจำลอง (ระบุชัดว่าไม่ใช่ข้อมูลจริง)
   - แชมป์ประจำสัปดาห์ = XP สัปดาห์สูงสุดของสัปดาห์ล่าสุดที่จบแล้ว + ผู้นำสัปดาห์นี้ + ทำเนียบย้อนหลัง (เปลี่ยนตามห้องที่เลือก)
   - สัปดาห์เริ่มวันจันทร์ · อันดับเท่ากันได้ลำดับเดียวกัน · แสดง 10 อันดับแรก + อันดับของตัวเอง
   ========================================================== */
(function () {
  'use strict';
  const DS = window.DS, esc = DS.esc, CFG = window.DS_CONFIG || {}, R = window.Rewards, AV = window.DSAvatar;
  const $ = (id) => document.getElementById(id);
  const root = $('lb-root');
  const MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const TERM = 'term';
  let rows = [], source = 'demo', week = null, room = 'ทั้งหมด';

  /* ---------- ข้อมูลจำลอง (ไม่ใช่ข้อมูลจริง) ---------- */
  function demoRows() {
    const r = window.Drills.rng(1412), names = ['กล้วยหอม', 'มะลิ', 'ต้นกล้า', 'ฟ้าใส', 'ไผ่', 'น้ำตาล', 'พลอย', 'ภูเขา', 'ข้าวปั้น', 'ดาว', 'ใบเตย', 'เมฆ', 'ส้มโอ', 'ทะเล'];
    const w0 = R.weekKey(), prev = R.weekKey(new Date(new Date(w0 + 'T00:00').getTime() - 7 * 864e5)), out = [];
    names.forEach((n, i) => {
      const base = Math.round(40 + r.next() * 260), tot = Math.round(base * (1.3 + r.next()));
      const avatar = 'a' + i % 16 + '-' + i % 8 + '-' + i % 8;
      out.push({ week: w0, nick: n, room: i % 2 ? '6/2' : '6/1', weekXp: base, totalXp: tot, avatar });
      out.push({ week: prev, nick: n, room: i % 2 ? '6/2' : '6/1', weekXp: Math.round(30 + r.next() * 260), totalXp: Math.max(0, tot - base), avatar });
    });
    return out;
  }

  const fmtWeek = (k) => {
    const a = new Date(k + 'T00:00'), b = new Date(a.getTime() + 6 * 864e5);
    return a.getDate() + ' ' + MON[a.getMonth()] + ' – ' + b.getDate() + ' ' + MON[b.getMonth()] + ' ' + (b.getFullYear() + 543);
  };
  const medal = (n) => n === 1 ? '🥇' : n === 2 ? '🥈' : n === 3 ? '🥉' : n;
  const isMe = (x) => { const pf = R.boardPrefs(), st = DS.Store.get('student', null) || {}; return pf.on && x.nick === pf.nick && (x.room || '') === (st.room || ''); };

  /* ---------- จัดอันดับ ---------- */
  function avatarMap() {                                       // avatar ล่าสุดของแต่ละคน
    const ava = new Map();
    rows.slice().sort((a, b) => String(a.week).localeCompare(String(b.week))).forEach((x) => { if (x.avatar) ava.set(x.nick + '|' + x.room, x.avatar); });
    return ava;
  }
  function ranked() {
    let list;
    if (week === TERM) {                                       // รวมทั้งเทอม: ใช้ XP รวมล่าสุดของแต่ละคน (ชื่อเล่น+ห้อง)
      const m = new Map();
      rows.forEach((x) => { const k = x.nick + '|' + x.room, c = m.get(k); if (!c || x.totalXp > c.score) m.set(k, { nick: x.nick, room: x.room, score: Number(x.totalXp) || 0 }); });
      list = Array.from(m.values());
    } else {
      const m = new Map();                                     // คนเดียวกันอาจมีหลายแถว (หลายเครื่อง) นับแถวที่มากที่สุด
      rows.filter((x) => x.week === week).forEach((x) => { const k = x.nick + '|' + x.room, c = m.get(k); if (!c || Number(x.weekXp) > c.score) m.set(k, { nick: x.nick, room: x.room, score: Number(x.weekXp) || 0 }); });
      list = Array.from(m.values());
    }
    list = list.filter((x) => (room === 'ทั้งหมด' || x.room === room) && x.score > 0).sort((a, b) => b.score - a.score || String(a.nick).localeCompare(String(b.nick), 'th'));
    const ava = avatarMap();
    list.forEach((x) => { x.avatar = ava.get(x.nick + '|' + x.room) || ''; });
    let rk = 0; list.forEach((x, i) => { if (i === 0 || x.score !== list[i - 1].score) rk = i + 1; x.rank = rk; x.me = isMe(x); });
    return list;
  }

  /* ---------- แชมป์ประจำสัปดาห์ (ตามห้องที่เลือก) ---------- */
  function leaders(k, rm) {
    rm = rm || room;                                        // คนที่ XP สัปดาห์นั้นสูงสุด (คะแนนเท่ากันได้ร่วมกัน)
    const best = new Map();                                    // คนเดียวกันที่มีหลายแถว (หลายเครื่อง) นับแถวที่มากที่สุด
    rows.filter((x) => x.week === k && x.weekXp > 0 && (rm === 'ทั้งหมด' || x.room === rm)).forEach((x) => {
      const id = x.nick + '|' + x.room, c = best.get(id);
      if (!c || x.weekXp > c.weekXp) best.set(id, x);
    });
    const list = Array.from(best.values()), top = list.reduce((m, x) => Math.max(m, x.weekXp), 0), ava = avatarMap();
    return list.filter((x) => x.weekXp === top).sort((a, b) => String(a.nick).localeCompare(String(b.nick), 'th'))
      .map((x) => ({ nick: x.nick, room: x.room, score: x.weekXp, avatar: ava.get(x.nick + '|' + x.room) || '' }));
  }
  // แชมป์ = XP สัปดาห์สูงสุด (ทุกห้อง) ของ "สัปดาห์ก่อนหน้า" พอดี → ใช้ avatar พิเศษได้ตลอดสัปดาห์นี้ (จันทร์–อาทิตย์) แล้วหมดสิทธิ์เองเมื่อขึ้นสัปดาห์ใหม่
  let CH = { week: '', ids: new Set() };
  function champs() {
    const now = R.weekKey(), prev = R.weekKey(new Date(new Date(now + 'T00:00').getTime() - 7 * 864e5));
    return { week: prev, ids: new Set(leaders(prev, 'ทั้งหมด').map((x) => x.nick + '|' + x.room)) };
  }
  const av = (x, cls) => AV.html(x.avatar, cls, CH.ids.has(x.nick + '|' + x.room));
  const names = (list) => list.slice(0, 3).map((x) => x.nick + (x.room ? ' (' + x.room + ')' : '')).join(', ') + (list.length > 3 ? ' และอีก ' + (list.length - 3) + ' คน' : '');
  const winners = (list) => '<div class="champ-list">' + list.slice(0, 3).map((x) => '<div class="champ-who"><span class="champ-crown" aria-hidden="true">👑</span>' + av(x, 'ava-xl') +
    '<b>' + esc(x.nick) + '</b><small>' + (x.room ? 'ห้อง ' + esc(x.room) + ' · ' : '') + x.score + ' XP</small></div>').join('') + '</div>' +
    (list.length > 3 ? '<p class="hint">มีคะแนนสูงสุดเท่ากันอีก ' + (list.length - 3) + ' คน</p>' : '');
  function champion() {
    const now = R.weekKey();
    const past = Array.from(new Set(rows.map((x) => x.week))).filter((k) => k < now).sort().reverse()   // เฉพาะสัปดาห์ที่จบแล้ว
      .map((k) => ({ week: k, list: leaders(k) })).filter((w) => w.list.length);
    const last = past[0], older = past.slice(1, 9), leading = leaders(now);
    return '<section class="form-card champ" aria-labelledby="champ-title"><h2 id="champ-title">👑 แชมป์ประจำสัปดาห์</h2>' +
      '<p class="hint">' + (room === 'ทั้งหมด' ? 'ทุกห้อง' : 'ห้อง ' + esc(room)) + (source === 'demo' ? ' · <b>ข้อมูลตัวอย่างจำลอง</b>' : '') + '</p>' +
      (last ? '<p class="champ-week">สัปดาห์ ' + esc(fmtWeek(last.week)) + '</p>' + winners(last.list)
        : '<p class="champ-empty">ยังไม่มีแชมป์ จะประกาศเมื่อมีสัปดาห์ที่แข่งจบแล้ว</p>') +
      '<p class="champ-now">🔥 ' + (leading.length ? 'ผู้นำสัปดาห์นี้: <b>' + esc(names(leading)) + '</b> · ' + leading[0].score + ' XP (ยังเปลี่ยนได้ สัปดาห์ใหม่เริ่มวันจันทร์)' : 'สัปดาห์นี้ยังไม่มีผู้นำ ฝึกเก็บ XP เพื่อชิงตำแหน่งได้เลย') + '</p>' +
      (older.length ? '<details class="champ-hall"><summary>🏅 ทำเนียบแชมป์ย้อนหลัง</summary><ul>' + older.map((w) => '<li><small>สัปดาห์ ' + esc(fmtWeek(w.week)) + '</small><span class="lb-who">' + AV.html(w.list[0].avatar) + '<span>' + esc(names(w.list)) + ' · ' + w.list[0].score + ' XP</span></span></li>').join('') + '</ul></details>' : '') +
      '</section>';
  }

  /* ---------- ส่วนของฉัน ---------- */
  // เมื่อเปิดระบบ login ชื่อที่แสดงตั้งที่หน้าสมัคร/หน้าบัญชีเท่านั้น · ช่องพิมพ์ชื่อมีเฉพาะตอนปิดระบบ login
  const loginOn = () => !!(window.DSAuth && window.DSAuth.enabled);
  function mine() {
    const pf = R.boardPrefs(), x = R.xp(), lv = R.level(x);
    const st0 = DS.Store.get('student', null) || {}, mySp = pf.on && CH.ids.has(pf.nick + '|' + (st0.room || ''));
    const needName = loginOn() && !pf.nick, signed = loginOn() && !!window.DSAuth.session();
    const join = '<label class="chip-btn"><input type="checkbox" id="lb-on" style="width:auto;min-height:0"' + (pf.on ? ' checked' : '') + '> ฉันต้องการแสดงอันดับของฉันบนตารางคะแนน</label>';
    return '<div class="form-card"><h2 style="font-family:var(--font-head);margin-top:0">🏆 ของฉัน</h2>' +
      (mySp ? '<div class="champ-banner">🎉 คุณเป็นแชมป์ประจำสัปดาห์ที่แล้ว! ปลดล็อกของแต่ง avatar พิเศษ (ตัวละคร สีพื้น และกรอบเรืองแสง) ใช้ได้ตลอดสัปดาห์นี้ (' + esc(fmtWeek(R.weekKey())) + ')</div>' : '') +
      '<div class="ava-me">' + AV.html(pf.avatar, 'ava-xl', mySp) + '<b>' + esc(pf.nick || 'ยังไม่ได้ตั้งชื่อ') + '</b></div>' +
      '<div class="result-grid"><div class="stat-tile"><small>XP สัปดาห์นี้</small><b>' + R.weekXp(x) + '</b></div><div class="stat-tile"><small>XP รวม</small><b>' + x + '</b></div><div class="stat-tile"><small>ระดับ</small><b>' + lv.emoji + ' ' + esc(lv.name) + '</b></div></div>' +
      '<p class="hint">XP สัปดาห์นี้ = XP ที่ได้เพิ่มตั้งแต่วันจันทร์ (นับจากวันที่ครูเปิดตารางนี้) ได้จากการลองทำเองถูก ฝึกเพิ่ม เช็กความเข้าใจ และจบคาบ</p>' +
      '<form id="lb-form" novalidate>' +
      (needName ? '<div class="drill-note">' + (signed ? 'ยังไม่ได้ใส่ชื่อที่จะแสดง จึงยังไม่ขึ้นตารางคะแนน' : 'สมัครหรือเข้าสู่ระบบ แล้วใส่ชื่อที่จะแสดง จึงจะขึ้นตารางคะแนน') +
        '<div class="row" style="margin-top:8px"><button type="button" class="btn btn-ghost btn-sm" id="lb-setname">' + (signed ? '✏️ ใส่ชื่อในข้อมูลของฉัน' : '📝 สมัคร / เข้าสู่ระบบ') + '</button></div></div>' : join) +
      (loginOn() ? '' : '<label for="lb-nick">ชื่อเล่นที่จะแสดง (ไม่เกิน 20 ตัวอักษร · อย่าใช้ชื่อจริงหรือข้อมูลส่วนตัว)</label><input id="lb-nick" maxlength="20" autocomplete="off" value="' + esc(pf.nick) + '" placeholder="เช่น กล้วยหอม">') +
      '<details class="ava-details"' + (pf.avatar ? '' : ' open') + '><summary>🎨 สร้าง avatar ของฉัน</summary>' + AV.picker(pf.avatar || AV.random(), mySp) + '</details>' +
      '<div id="lb-err" class="err" role="alert"></div><div class="row" style="margin-top:10px"><button class="btn btn-primary btn-sm" type="submit">บันทึก</button></div>' +
      '<p class="hint">ถ้าไม่เข้าร่วม จะไม่มีข้อมูลของคุณถูกส่งไปที่ตารางนี้ · เลิกเข้าร่วมเมื่อไรก็ได้ ระบบจะขอลบข้อมูลของคุณออกจากตาราง</p></form></div>';
  }
  function wireMine() {
    AV.wire($('lb-form'));
    if ($('lb-setname')) $('lb-setname').addEventListener('click', () => window.DSAuth.setName());
    $('lb-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const was = R.boardPrefs(), field = $('lb-nick'), box = $('lb-on');
      const on = !!(box && box.checked), nick = field ? field.value.trim().replace(/\s+/g, ' ').slice(0, 20) : was.nick || '';
      if (on && !nick) { $('lb-err').textContent = 'ตั้งชื่อเล่นก่อนเข้าร่วม'; return; }
      $('lb-err').textContent = '';
      DS.Store.set('board', Object.assign({}, was, { on, nick, avatar: AV.picked($('lb-form')), t: Date.now() }));
      DS.Store.set('boardSent', '');
      if (on && R.act) R.act('board', 5);
      if (AV.valid(AV.picked($('lb-form'))) && R.act) R.act('avatar', 5);
      if (on) R.syncBoard(R.xp());
      else if (was.on && window.Tracker) {
        window.Tracker.post('xp', { hide: 1 }, true);
        if (was.uid) window.Tracker.post('xp', { hide: 1, uid: was.uid }, true);
      }
      DS.toast(on ? '✅ เข้าร่วมแล้ว ในชื่อ "' + nick + '"' : was.on ? 'ออกจากตารางคะแนนแล้ว' : '✅ บันทึก avatar แล้ว');
      setTimeout(load, on ? 1500 : 800);
    });
  }

  /* ---------- ตาราง ---------- */
  function board() {
    const weeks = Array.from(new Set(rows.map((x) => x.week))).sort().reverse();
    if (!week || (week !== TERM && weeks.indexOf(week) < 0)) week = weeks[0] || TERM;
    const rooms = ['ทั้งหมด'].concat(Array.from(new Set(rows.map((x) => x.room).filter(Boolean))).sort());
    const list = ranked(), top = list.filter((x) => x.rank <= 10), me = list.find((x) => x.me);
    const row = (x) => '<tr class="' + (x.me ? 'me' : '') + (x.rank <= 3 ? ' top' : '') + '"><td class="rk">' + medal(x.rank) + '</td><td><span class="lb-who">' + av(x) + '<span>' + esc(x.nick) + (x.me ? ' <span class="you">คุณ</span>' : '') + '</span></span></td><td>' + esc(x.room || '-') + '</td><td class="sc">' + x.score + '</td></tr>';
    return '<div class="form-card" style="max-width:960px"><h2 style="font-family:var(--font-head);margin-top:0">ตารางคะแนน</h2>' +
      (source === 'demo' ? '<div class="drill-note">⚠️ ตอนนี้เป็น<b>ข้อมูลตัวอย่างจำลอง</b> (ชื่อเล่นสมมติ ไม่ใช่นักเรียนจริง) เพราะยังไม่ได้เชื่อมต่อ Google Sheets เมื่อครูตั้งค่า endpoint แล้วจะเห็นอันดับจริงของผู้ที่สมัครใจเข้าร่วม</div>' : '<p class="hint">☁️ จากผู้ที่สมัครใจเข้าร่วม ' + new Set(rows.map((x) => x.nick + '|' + x.room)).size + ' คน · แสดงเฉพาะ avatar ชื่อเล่น ห้อง และ XP</p>') +
      '<div class="row"><div><label for="lb-week">ช่วงเวลา</label><select id="lb-week">' + weeks.map((k) => '<option value="' + k + '"' + (k === week ? ' selected' : '') + '>สัปดาห์ ' + esc(fmtWeek(k)) + '</option>').join('') + '<option value="' + TERM + '"' + (week === TERM ? ' selected' : '') + '>รวมทั้งเทอม (XP รวม)</option></select></div>' +
      '<div><label for="lb-room">ห้อง</label><select id="lb-room">' + rooms.map((x) => '<option' + (x === room ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select></div></div>' +
      (list.length ? '<table class="lb"><caption class="sr-only">อันดับ ' + (week === TERM ? 'รวมทั้งเทอม' : 'สัปดาห์ ' + fmtWeek(week)) + '</caption><thead><tr><th>อันดับ</th><th>ชื่อเล่น</th><th>ห้อง</th><th>' + (week === TERM ? 'XP รวม' : 'XP สัปดาห์') + '</th></tr></thead><tbody>' + top.map(row).join('') +
        (me && me.rank > 10 ? '<tr class="gap"><td colspan="4">⋯</td></tr>' + row(me) : '') + '</tbody></table>' +
        '<p class="hint">อันดับเท่ากันได้ลำดับเดียวกัน · ตารางนี้วัด "ความพยายามที่เก็บเป็น XP" ไม่ใช่ความเก่งโดยรวม เป้าหมายคือชวนกันฝึก ไม่ใช่เอาชนะเพื่อน' + (me ? ' · คุณอยู่อันดับ ' + me.rank + ' จาก ' + list.length + ' คน' : '') + '</p>'
        : '<p class="hint">ยังไม่มีข้อมูลในช่วงนี้</p>') + '</div>';
  }
  function paint() {
    CH = champs();
    const view = board();                                      // สร้างตารางก่อน เพื่อให้ตัวเลือกห้องพร้อมใช้
    root.innerHTML = '<div id="lb-champ">' + champion() + '</div>' + mine() + '<div id="lb-view">' + view + '</div>';
    wireMine(); wireBoard();
  }
  function wireBoard() {
    const w = $('lb-week'), r = $('lb-room');
    const redo = () => { $('lb-view').innerHTML = board(); wireBoard(); };
    if (w) w.addEventListener('change', () => { week = w.value; redo(); });
    if (r) r.addEventListener('change', () => { room = r.value; $('lb-champ').innerHTML = champion(); redo(); });
  }

  /* ---------- โหลดข้อมูล ---------- */
  function load() {
    const finish = (list, src) => { rows = list; source = src; if (src === 'demo') { const pf = R.boardPrefs(), st = DS.Store.get('student', null) || {}; if (pf.on) rows = rows.filter((x) => !(x.nick === pf.nick && x.room === (st.room || ''))).concat([{ week: R.weekKey(), nick: pf.nick, room: st.room || '', weekXp: R.weekXp(), totalXp: R.xp(), avatar: pf.avatar || '' }]); } paint(); };
    if (!CFG.endpoint) return finish(demoRows(), 'demo');
    fetch(CFG.endpoint + (CFG.endpoint.indexOf('?') < 0 ? '?' : '&') + 'action=board')
      .then((r) => r.json()).then((j) => { if (!j.ok) throw new Error(j.error); finish((j.rows || []).map((x) => ({ week: String(x.week), nick: String(x.nick), room: String(x.room || ''), weekXp: Number(x.weekXp) || 0, totalXp: Number(x.totalXp) || 0, avatar: String(x.avatar || '') })), 'sheet'); })
      .catch(() => { finish(demoRows(), 'demo'); DS.toast('ดึงตารางคะแนนไม่ได้ ใช้ข้อมูลตัวอย่างแทน'); });
  }
  document.addEventListener('ds:ready', load);
})();
