/* ==========================================================
   teacher.js — หน้าสำหรับครู (ป้องกันด้วยรหัสผ่านฝั่งเบราว์เซอร์ — ไม่ใช่ความปลอดภัยจริง)
   แหล่งข้อมูล: (1) ผลที่เก็บในเครื่องนี้  (2) ดึงจาก Google Sheets ผ่าน Apps Script (action=read)
   ========================================================== */
(function () {
  'use strict';
  const DS = window.DS, S = window.Stats, C = window.Charts, esc = DS.esc, CFG = window.DS_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const root = $('teacher-root');
  const MODE_TH = { pre: 'ก่อนเรียน', post: 'หลังเรียน' };
  let T = null, ALL = {}, setKey = 'c3', src = 'local', tests = [], surveys = [], progress = [], confused = [], students = [], tab = 'tests';

  function cyrb53(str, seed) {
    seed = seed || 0;
    let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (let i = 0, ch; i < str.length; i++) { ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507); h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507); h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 4294967296 * (2097151 & h2) + (h1 >>> 0);
  }
  const authed = () => { try { return sessionStorage.getItem('ds6.tauth') === '1'; } catch (e) { return false; } };
  // บัญชี Google ที่ Apps Script บอกว่าเป็นครู (ค่านี้ใช้เลือกหน้าจอเท่านั้น ฝั่ง Apps Script ตรวจสิทธิ์ซ้ำทุกครั้งที่ขอข้อมูล)
  const teacherSession = () => { const a = window.DSAuth && window.DSAuth.enabled && window.DSAuth.session(); return a && a.teacher ? a : null; };

  /* ---------- หน้าล็อกอิน ---------- */
  function login() {
    root.innerHTML = '<div class="form-card" style="max-width:480px"><h2 style="font-family:var(--font-head);margin-top:0">🔐 สำหรับครูผู้สอน</h2>' +
      '<form id="lg"><label for="pw">รหัสผ่าน</label><input id="pw" type="password" autocomplete="current-password" required><div id="lg-err" class="err" role="alert"></div>' +
      '<div class="row" style="margin-top:12px"><button class="btn btn-primary" type="submit">เข้าสู่ระบบ</button></div></form>' +
      (window.DSAuth && window.DSAuth.enabled ? '<p class="hint" style="margin-top:16px">หรือใช้บัญชี Google ของครู (ไม่ต้องใช้รหัสผ่านและรหัสครู)</p><button class="btn btn-ghost btn-sm" type="button" id="lg-google">เข้าสู่ระบบด้วย Google</button>' : '') +
      '<details style="margin-top:18px"><summary>ตั้งรหัสผ่านใหม่ (สร้างค่าแฮช)</summary><p class="hint">พิมพ์รหัสที่ต้องการ แล้วนำค่าที่ได้ไปวางที่ <code>teacherHash</code> ในไฟล์ js/config.js</p>' +
      '<input id="newpw" type="text" placeholder="รหัสใหม่" autocomplete="off"><p>ค่าแฮช: <code id="newhash">–</code></p></details></div>';
    $('lg').addEventListener('submit', (e) => {
      e.preventDefault();
      if (cyrb53($('pw').value) === Number(CFG.teacherHash)) { try { sessionStorage.setItem('ds6.tauth', '1'); } catch (x) { /* ไม่เป็นไร */ } dash(); }
      else $('lg-err').textContent = 'รหัสผ่านไม่ถูกต้อง';
    });
    const g = $('lg-google'); if (g) g.addEventListener('click', () => window.DSAuth.open('login'));
    $('newpw').addEventListener('input', (e) => { $('newhash').textContent = e.target.value ? cyrb53(e.target.value) : '–'; });
  }

  /* ---------- ข้อมูล ---------- */
  function loadLocal() {
    src = 'local'; students = [];
    tests = DS.Store.get('tests', []); surveys = DS.Store.get('surveys', []).filter((r) => r.scores); progress = [];   // รายการที่ซิงก์จากเครื่องอื่นมีแค่ว่าตอบแล้ว
    confused = Object.values(DS.Store.get('confused', {})).map((c) => Object.assign({ flag: 1, uid: 'local' }, c));
  }
  // ใช้ครั้งล่าสุดของแต่ละคนในแต่ละชนิด
  function latest(rows, mode) {
    const m = new Map();
    rows.filter((r) => r.mode === mode).sort((a, b) => String(a.at).localeCompare(String(b.at))).forEach((r) => m.set((r.uid || r.name + '|' + r.number + '|' + r.room), r));
    return Array.from(m.values());
  }
  const key = (r) => r.uid || r.name + '|' + r.number + '|' + r.room;
  const letter = (k) => 'กขคง'.charAt(k);
  function tile(k, v) { return '<div class="stat-tile"><small>' + k + '</small><b>' + v + '</b></div>'; }
  function csv(name, rows) {
    const blob = new Blob(['﻿' + rows.map((r) => r.map((c) => '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"').join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  const setChips = () => '<div class="chips no-print" role="group" aria-label="เลือกชุดแบบทดสอบ" style="margin-bottom:12px">' + DS.TEST_SETS.map((x) => '<button type="button" class="chip-btn" data-set="' + x.key + '" aria-pressed="' + (x.key === setKey) + '">' + esc(x.label + ' · ' + x.name) + '</button>').join('') + '</div>';
  const rowsOf = (x) => tests.filter((r) => r.mode === x.pre || r.mode === x.post);
  const modeTh = (x, r) => MODE_TH[r.mode === x.pre ? 'pre' : 'post'];

  /* ---------- แท็บ 1: ผลแบบทดสอบ ---------- */
  function tabTests() {
    const X = DS.testSet(setKey), pre = latest(tests, X.pre), post = latest(tests, X.post);
    const sum = (rows) => { if (!rows.length) return '<p class="hint">ยังไม่มีข้อมูล</p>'; const d = S.describe(rows.map((r) => Number(r.score))); return '<div class="result-grid">' + tile('จำนวนคน', d.n) + tile('เฉลี่ย', S.fmt(d.mean, 2)) + tile('S.D. (ตัวอย่าง)', S.fmt(d.sdS, 2)) + tile('ต่ำสุด–สูงสุด', d.min + '–' + d.max) + '</div>'; };
    const pm = new Map(pre.map((r) => [key(r), r]));
    const pairs = post.filter((r) => pm.has(key(r))).map((r) => { const p = pm.get(key(r)); return { name: r.name, pre: Number(p.score), post: Number(r.score), total: Number(r.total) }; });
    let pairHtml = '<p class="hint">ยังไม่มีนักเรียนที่ทำครบทั้งก่อนและหลังเรียน</p>';
    if (pairs.length) {
      const gains = pairs.map((p) => p.post - p.pre), ng = pairs.filter((p) => p.pre < p.total).map((p) => (p.post - p.pre) / (p.total - p.pre));
      const d = S.describe(gains), g = ng.length ? ng.reduce((a, b) => a + b, 0) / ng.length : NaN;
      let t = NaN;                                             // paired t = mean(d) / (s_d / sqrt(n))
      if (pairs.length > 1 && d.sdS > 0) t = d.mean / (d.sdS / Math.sqrt(d.n));
      pairHtml = '<div class="result-grid">' + tile('จำนวนคู่ที่เทียบได้', pairs.length) + tile('คะแนนที่เพิ่มเฉลี่ย', (d.mean >= 0 ? '+' : '') + S.fmt(d.mean, 2)) + tile('N-gain เฉลี่ย', S.fmt(g, 2)) + tile('t (paired, df=' + (pairs.length - 1) + ')', S.fmt(t, 2)) + '</div>' +
        '<p class="hint">N-gain = (หลัง − ก่อน) ÷ (เต็ม − ก่อน) · ≥ 0.70 สูง, 0.30–0.69 ปานกลาง, &lt; 0.30 ต่ำ · ค่า t ใช้เทียบกับตาราง t ที่ระดับนัยสำคัญที่ต้องการ (ต้องมีข้อมูลหลายคู่)</p>';
    }
    let box = '';
    if (pre.length > 1 && post.length > 1) box = '<figure class="chart-fig go">' + C.boxPlot([{ label: 'ก่อนเรียน', data: pre.map((r) => Number(r.score)) }, { label: 'หลังเรียน', data: post.map((r) => Number(r.score)) }], { unit: 'คะแนน (เต็ม 20)', values: true }) + '</figure>';
    const rows = rowsOf(X).sort((a, b) => String(b.at).localeCompare(String(a.at)));
    return setChips() + '<div class="panel"><h2>ก่อนเรียน</h2>' + sum(pre) + '<h2>หลังเรียน</h2>' + sum(post) + '<h2>เปรียบเทียบรายบุคคล</h2>' + pairHtml + box + '</div>' +
      '<div class="panel"><h2>ผลทั้งหมด (' + rows.length + ' รายการ)</h2><div class="table-wrap"><table class="data-table"><thead><tr><th>เวลา</th><th>ชื่อ</th><th>เลขที่</th><th>ห้อง</th><th>ชนิด</th><th>คะแนน</th>' + T.topics.map((t) => '<th>' + esc(t.title) + '</th>').join('') + '</tr></thead><tbody>' +
      (rows.map((r) => '<tr><td>' + esc(String(r.at).slice(0, 16).replace('T', ' ')) + '</td><td>' + esc(r.name) + '</td><td>' + esc(r.number) + '</td><td>' + esc(r.room) + '</td><td>' + modeTh(X, r) + '</td><td><b>' + esc(r.score) + '/' + esc(r.total) + '</b></td>' +
        T.topics.map((t) => '<td>' + esc((r.topics && r.topics[t.id] || []).join('/')) + '</td>').join('') + '</tr>').join('') || '<tr><td colspan="' + (6 + T.topics.length) + '">ยังไม่มีข้อมูล</td></tr>') + '</tbody></table></div></div>';
  }

  /* ---------- แท็บ 2: เฉลยและวิเคราะห์ข้อสอบ ---------- */
  function tabItems() {
    const pct = (rows, i) => { const a = rows.filter((r) => r.answers && r.answers.length > i); if (!a.length) return null; return a.filter((r) => r.answers.charAt(i) === String.fromCharCode(65 + T.items[i].correct)).length / a.length * 100; };
    const X = DS.testSet(setKey), pre = latest(tests, X.pre), post = latest(tests, X.post);
    const lv = (p) => p == null ? '–' : p >= 80 ? 'ง่าย' : p >= 40 ? 'ปานกลาง' : 'ยาก';
    return setChips() + '<div class="panel"><h2>เฉลยและร้อยละผู้ตอบถูกรายข้อ</h2><p class="hint">ร้อยละผู้ตอบถูก (p) ใช้ดูความยากง่าย: ≥ 80 ง่าย, 40–79 ปานกลาง, &lt; 40 ยาก — ข้อที่หลังเรียนถูกน้อยกว่า 40% ควรทบทวนการสอนหัวข้อนั้น</p>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>ข้อ</th><th>หัวข้อ</th><th>เฉลย</th><th>ก่อน %</th><th>หลัง %</th><th>ระดับ (หลัง)</th><th>คำอธิบาย</th></tr></thead><tbody>' +
      T.items.map((it, i) => { const a = pct(pre, i), b = pct(post, i), tp = T.topics.find((t) => t.id === it.topic); return '<tr><td>' + (i + 1) + '</td><td>' + esc(tp ? tp.title : '') + '</td><td><b>' + letter(it.correct) + '</b> ' + esc(it.choices[it.correct]) + '</td><td>' + (a == null ? '–' : Math.round(a)) + '</td><td>' + (b == null ? '–' : Math.round(b)) + '</td><td>' + lv(b) + '</td><td>' + esc(it.explain) + '</td></tr>'; }).join('') +
      '</tbody></table></div></div>';
  }

  /* ---------- แท็บ 3: ความพึงพอใจ ---------- */
  function tabSurvey() {
    const items = window.SURVEY_ITEMS || [];
    const lvl = (m) => m >= 4.51 ? 'มากที่สุด' : m >= 3.51 ? 'มาก' : m >= 2.51 ? 'ปานกลาง' : m >= 1.51 ? 'น้อย' : 'น้อยที่สุด';
    if (!surveys.length) return '<div class="panel"><h2>ความพึงพอใจ</h2><p class="hint">ยังไม่มีข้อมูลแบบประเมิน</p></div>';
    const rows = items.map((it, i) => { const d = S.describe(surveys.map((s) => Number(s.scores[i]))); return '<tr><td>' + (i + 1) + '</td><td>' + esc(it[1]) + '</td><td>' + S.fmt(d.mean, 2) + '</td><td>' + S.fmt(d.sdS, 2) + '</td><td>' + lvl(d.mean) + '</td></tr>'; });
    const all = S.describe(surveys.map((s) => Number(s.mean)));
    const cm = (k) => surveys.filter((s) => s[k]).map((s) => '<li>' + esc(s[k]) + '</li>').join('') || '<li>–</li>';
    return '<div class="panel"><h2>ความพึงพอใจ (' + surveys.length + ' คน)</h2><div class="table-wrap"><table class="data-table"><thead><tr><th>ข้อ</th><th>รายการ</th><th>เฉลี่ย</th><th>S.D.</th><th>ระดับ</th></tr></thead><tbody>' + rows.join('') +
      '<tr><td></td><td><b>รวม</b></td><td><b>' + S.fmt(all.mean, 2) + '</b></td><td>' + S.fmt(all.sdS, 2) + '</td><td><b>' + lvl(all.mean) + '</b></td></tr></tbody></table></div></div>' +
      '<div class="panel"><h2>สิ่งที่ชอบ</h2><ul>' + cm('liked') + '</ul><h2>สิ่งที่อยากให้ปรับปรุง</h2><ul>' + cm('improve') + '</ul></div>';
  }

  /* ---------- แท็บ: ขั้นที่นักเรียนติด (จากปุ่ม "ไม่เข้าใจขั้นนี้") ---------- */
  function tabConf() {
    const m = new Map();
    confused.filter((c) => Number(c.flag) === 1).forEach((c) => {
      const k = c.lesson + '|' + c.ex + '|' + c.step, o = m.get(k) || { lesson: c.lesson, ex: c.ex, step: c.step, title: c.title, who: new Set() };
      o.who.add(c.uid); m.set(k, o);
    });
    const list = Array.from(m.values()).sort((a, b) => b.who.size - a.who.size || a.lesson - b.lesson);
    if (!list.length) return '<div class="panel"><h2>ขั้นที่นักเรียนติด</h2><p class="hint">ยังไม่มีนักเรียนกดปุ่ม "🙋 ไม่เข้าใจขั้นนี้" ในตัวอย่างโจทย์ (ไม่ระบุชื่อ นับเป็นจำนวนคน)</p></div>';
    const top = list[0].who.size;
    return '<div class="panel"><h2>ขั้นที่นักเรียนติดมากที่สุด</h2><p class="hint">นับจำนวนคนที่กด "ไม่เข้าใจขั้นนี้" (ไม่ระบุชื่อ) — ใช้เลือกขั้นที่ควรทบทวนหน้าชั้นเรียน · แหล่งข้อมูล: ' + (src === 'sheet' ? 'Google Sheets' : 'เครื่องนี้') + '</p>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>คาบ</th><th>ตัวอย่าง</th><th>ขั้นที่</th><th>ชื่อขั้น</th><th>จำนวนคน</th></tr></thead><tbody>' +
      list.slice(0, 30).map((o) => '<tr><td><a href="' + DS.BASE + 'lessons/lesson-' + DS.pad(o.lesson) + '.html#sec-ex">' + esc(DS.lessonName(DS.data, o.lesson)) + '</a></td><td>' + esc(o.ex) + '</td><td>' + o.step + '</td><td>' + esc(o.title || '') + '</td><td><b>' + o.who.size + '</b> ' + '▮'.repeat(Math.max(1, Math.round(o.who.size * 10 / top))) + '</td></tr>').join('') + '</tbody></table></div></div>';
  }

  /* ---------- แท็บ: ผู้เข้าเรียน (บัญชีที่เข้าสู่ระบบด้วย Google) ---------- */
  // 1 แถวต่อ 1 บัญชี พร้อมสรุปจากแผ่น Progress (คาบ 0 = หน้าแรก นับเฉพาะเวลา)
  function studentRows() {
    return students.map((s) => {
      const mine = progress.filter((p) => String(p.uid) === String(s.uid));
      const lessons = mine.filter((p) => Number(p['คาบ (0=หน้าแรก)']) > 0);
      return { name: s.name, number: s.number, room: s.room, email: s.email, last: String(s.last).slice(0, 16).replace('T', ' '),
        opened: lessons.length, done: lessons.filter((p) => Number(p['เรียนจบ (1=จบ)']) === 1).length,
        minutes: Math.round(mine.reduce((a, p) => a + (Number(p['เวลาเรียน (วินาที)']) || 0), 0) / 60) };
    }).sort((a, b) => String(a.room).localeCompare(String(b.room), 'th', { numeric: true }) || Number(a.number) - Number(b.number));
  }
  function tabStudents() {
    if (src !== 'sheet') return '<div class="panel"><h2>ผู้เข้าเรียน</h2><p class="hint">ไปที่แท็บ "ข้อมูล / Google Sheets" ใส่รหัสครู แล้วกดดึงข้อมูลล่าสุด</p></div>';
    const rows = studentRows();
    return '<div class="panel"><h2>ผู้เข้าเรียน (' + rows.length + ' บัญชี)</h2><p class="hint">แสดงเฉพาะคนที่เคยเข้าสู่ระบบด้วย Google · จำนวนคาบนับรวมทุกบท · เวลาเข้าล่าสุดเป็นเวลาสากล (UTC) · ใครยังไม่อยู่ในตาราง = ยังไม่เคยเข้า ให้เทียบกับรายชื่อห้อง</p>' +
      '<div class="row"><button class="btn btn-ghost btn-sm" id="c-students" type="button">⬇️ ดาวน์โหลด CSV</button></div>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>ห้อง</th><th>เลขที่</th><th>ชื่อ</th><th>อีเมล</th><th>คาบที่เปิด</th><th>คาบที่จบ</th><th>เวลารวม (นาที)</th><th>เข้าสู่ระบบล่าสุด</th></tr></thead><tbody>' +
      (rows.map((r) => '<tr><td>' + esc(r.room) + '</td><td>' + esc(r.number) + '</td><td>' + esc(r.name) + '</td><td>' + esc(r.email) + '</td><td>' + r.opened + '</td><td><b>' + r.done + '</b></td><td>' + r.minutes + '</td><td>' + esc(r.last) + '</td></tr>').join('') || '<tr><td colspan="8">ยังไม่มีใครเข้าสู่ระบบ</td></tr>') +
      '</tbody></table></div></div>';
  }
  function wireStudents() {
    const b = $('c-students');
    if (b) b.addEventListener('click', () => csv('students.csv', [['ห้อง', 'เลขที่', 'ชื่อ', 'อีเมล', 'คาบที่เปิด', 'คาบที่จบ', 'เวลารวม(นาที)', 'เข้าล่าสุด(UTC)']].concat(studentRows().map((r) => [r.room, r.number, r.name, r.email, r.opened, r.done, r.minutes, r.last]))));
  }

  /* ---------- แท็บ 4: ข้อมูล / Google Sheets ---------- */
  function tabData() {
    return '<div class="panel"><h2>แหล่งข้อมูลที่กำลังแสดง: ' + (src === 'sheet' ? '☁️ Google Sheets' : '💻 เครื่องนี้') + '</h2>' +
      '<p class="hint">ผลที่นักเรียนทำจะเก็บในเครื่องของนักเรียนเอง จึงเห็นรวมทั้งห้องได้ต้องดึงจาก Google Sheets (ตั้ง <code>endpoint</code> ใน js/config.js ตามคู่มือ)</p>' +
      '<div class="row"><button class="btn btn-ghost btn-sm" id="d-local" type="button">ใช้ข้อมูลในเครื่องนี้</button>' +
      (CFG.sheetUrl ? '<a class="btn btn-ghost btn-sm" href="' + esc(CFG.sheetUrl) + '" target="_blank" rel="noopener">เปิด Google Sheets ↗</a>' : '') + '</div>' +
      '<h3>ดึงข้อมูลจาก Google Sheets</h3>' + (teacherSession() ? '<p class="hint">เข้าสู่ระบบด้วยบัญชีครู ' + esc(teacherSession().email) + ' ไม่ต้องใส่รหัสครู</p>' : '<label for="tk">รหัสครู (TEACHER_KEY ที่ตั้งใน Apps Script)</label><input id="tk" type="password" autocomplete="off">') +
      '<div class="row" style="margin-top:10px"><button class="btn btn-primary btn-sm" id="d-fetch" type="button"' + (CFG.endpoint ? '' : ' disabled') + '>ดึงข้อมูลล่าสุด</button></div><div id="d-msg" class="hint" role="status">' + (CFG.endpoint ? '' : 'ยังไม่ได้ตั้งค่า endpoint') + '</div>' +
      '<p class="hint">คอลัมน์ "คาบ" ใน Google Sheets: 401–420 = เทอม 1 บทที่ 1 · 501–540 = เทอม 1 บทที่ 2 · 101–106 = เทอม 2 บทที่ 1 · 201–204 = เทอม 2 บทที่ 2 · 1–14 = เทอม 2 บทที่ 3<br>คอลัมน์ชนิดแบบทดสอบ: pre4/post4 = ลำดับและอนุกรม · pre5/post5 = แคลคูลัส · pre1/post1 = เทอม 2 บทที่ 1 · pre2/post2 = เทอม 2 บทที่ 2 · pre/post = เทอม 2 บทที่ 3</p>' +
      '<h3>ดาวน์โหลด CSV</h3><div class="row">' + DS.TEST_SETS.map((x) => '<button class="btn btn-ghost btn-sm" data-csv="' + x.key + '" type="button">⬇️ ผลแบบทดสอบ ' + esc(x.name) + '</button>').join('') + '<button class="btn btn-ghost btn-sm" id="c-survey" type="button">⬇️ แบบประเมิน</button>' +
      (src === 'sheet' ? '<button class="btn btn-ghost btn-sm" id="c-prog" type="button">⬇️ การเข้าเรียน/ฝึกหัด</button>' : '') + '</div>' +
      '<h3>ล้างข้อมูลในเครื่องนี้</h3><p class="hint">ลบเฉพาะผลแบบทดสอบ/แบบประเมินที่เก็บในเบราว์เซอร์เครื่องนี้ (ไม่ลบข้อมูลใน Google Sheets)</p><button class="btn btn-ghost btn-sm" id="d-clear" type="button" style="color:var(--bad)!important">🗑️ ล้างข้อมูลในเครื่อง</button></div>';
  }
  function wireData() {
    $('d-local').addEventListener('click', () => { loadLocal(); render(); DS.toast('ใช้ข้อมูลในเครื่องนี้'); });
    root.querySelectorAll('[data-csv]').forEach((el) => el.addEventListener('click', () => {
      const x = DS.testSet(el.dataset.csv), t = ALL[x.key];
      csv('test-results-' + x.key + '.csv', [['ชนิด', 'ชื่อ', 'เลขที่', 'ห้อง', 'คะแนน', 'เต็ม'].concat(t.topics.map((p) => p.title)).concat(['คำตอบ', 'เวลา(วินาที)', 'เวลาที่ทำ'])].concat(rowsOf(x).map((r) => [modeTh(x, r), r.name, r.number, r.room, r.score, r.total].concat(t.topics.map((p) => (r.topics && r.topics[p.id] || []).join('/'))).concat([r.answers, r.seconds, r.at]))));
    }));
    $('c-survey').addEventListener('click', () => csv('survey.csv', [['ชื่อ', 'เลขที่', 'ห้อง'].concat((window.SURVEY_ITEMS || []).map((x, i) => (i + 1) + '. ' + x[1])).concat(['เฉลี่ย', 'ชอบ', 'ปรับปรุง', 'เวลา'])].concat(surveys.map((s) => [s.name, s.number, s.room].concat(s.scores).concat([Number(s.mean).toFixed(2), s.liked, s.improve, s.at])))));
    const cp = $('c-prog'); if (cp && progress.length) cp.addEventListener('click', () => csv('progress.csv', [Object.keys(progress[0])].concat(progress.map((r) => Object.values(r)))));
    $('d-clear').addEventListener('click', () => {
      if (!confirm('ลบผลแบบทดสอบและแบบประเมินในเครื่องนี้ทั้งหมด? การลบนี้ย้อนกลับไม่ได้')) return;
      DS.Store.set('tests', []); DS.Store.set('surveys', []); if (src === 'local') loadLocal(); render(); DS.toast('ล้างข้อมูลในเครื่องแล้ว');
    });
    $('d-fetch').addEventListener('click', fetchSheet);
  }
  const TERR = { 'not teacher': 'บัญชีนี้ไม่มีสิทธิ์ครูแล้ว', 'login required': 'หมดเวลาการเข้าสู่ระบบ กรุณาเข้าใหม่', unauthorized: 'รหัสครูไม่ถูกต้อง' };
  function requestData() {
    const a = teacherSession();
    if (a) return fetch(CFG.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ key: CFG.key || '', type: 'teacherRead', session: a.session }) });
    return fetch(CFG.endpoint + (CFG.endpoint.indexOf('?') < 0 ? '?' : '&') + 'action=read&tk=' + encodeURIComponent($('tk').value));
  }
  function fetchSheet() {
    const say = (t) => { const m = $('d-msg'); if (m) m.textContent = t; else DS.toast(t); };
    say('กำลังดึงข้อมูล…');
    requestData().then((r) => r.json()).then((j) => {
      if (!j.ok) throw new Error(TERR[j.error] || j.error || 'ดึงข้อมูลไม่สำเร็จ');
      const parse = (r) => Object.assign({}, r, { topics: typeof r.topics === 'string' ? safeJson(r.topics, {}) : r.topics || {} });
      tests = (j.tests || []).map(parse); surveys = (j.surveys || []).map((s) => Object.assign({}, s, { scores: typeof s.scores === 'string' ? safeJson(s.scores, []) : s.scores || [] }));
      progress = j.progress || []; confused = j.confused || []; students = j.students || []; src = 'sheet'; tab = 'students'; render(); DS.toast('ดึงข้อมูลแล้ว: ผู้เข้าเรียน ' + students.length + ' บัญชี · ผลทดสอบ ' + tests.length + ' รายการ');
    }).catch((e) => { say('ผิดพลาด: ' + e.message + ' (ตรวจอินเทอร์เน็ต การ deploy Apps Script และสิทธิ์ครู)'); });
  }
  const safeJson = (s, d) => { try { return JSON.parse(s); } catch (e) { return d; } };

  /* ---------- กรอบหน้า ---------- */
  function render() {
    T = ALL[setKey];
    const tabs = [['students', 'ผู้เข้าเรียน'], ['tests', 'ผลแบบทดสอบ'], ['items', 'เฉลย/วิเคราะห์ข้อสอบ'], ['survey', 'ความพึงพอใจ'], ['conf', 'ขั้นที่นักเรียนติด'], ['data', 'ข้อมูล / Google Sheets']];
    root.innerHTML = '<div class="tabs no-print" role="tablist">' + tabs.map((t) => '<button type="button" class="chip-btn" role="tab" data-tab="' + t[0] + '" aria-pressed="' + (tab === t[0]) + '">' + t[1] + '</button>').join('') +
      '<button type="button" class="chip-btn" id="logout" style="margin-left:auto">ออกจากระบบ</button></div>' +
      '<div class="tool-wrap">' + (tab === 'students' ? tabStudents() : tab === 'tests' ? tabTests() : tab === 'items' ? tabItems() : tab === 'survey' ? tabSurvey() : tab === 'conf' ? tabConf() : tabData()) + '</div>';
    root.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; render(); }));
    root.querySelectorAll('[data-set]').forEach((b) => b.addEventListener('click', () => { setKey = b.dataset.set; render(); }));
    if (tab === 'items') DS.renderMath(root);
    $('logout').addEventListener('click', () => { try { sessionStorage.removeItem('ds6.tauth'); } catch (e) { /* ไม่เป็นไร */ } if (teacherSession()) window.DSAuth.logout(); else login(); });
    if (tab === 'data') wireData();
    if (tab === 'students') wireStudents();
  }
  function dash() { loadLocal(); render(); }

  document.addEventListener('ds:ready', () => {
    Promise.all(DS.TEST_SETS.map((x) => DS.loadTest(x).then((t) => { ALL[x.key] = t; }))).then(() => { T = ALL[setKey]; if (teacherSession()) { dash(); tab = 'data'; render(); fetchSheet(); } else if (authed()) dash(); else login(); }).catch(() => { root.innerHTML = '<div class="err" style="display:block">โหลดข้อมูลแบบทดสอบไม่สำเร็จ</div>'; });
  });
})();
