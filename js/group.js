/* ==========================================================
   group.js — ใบกิจกรรมกลุ่มพิมพ์ A4 (group.html)
   ข้อมูลอยู่ใน data/group-*.js · คาบ 13–14 ใช้ใบกิจกรรมเดิม (worksheet13.html, worksheet14.html)
   ไม่บันทึกคะแนนและไม่ส่งข้อมูลใด ๆ · ตรวจด้วย node tools/verify-group.js
   ========================================================== */
(function (root) {
  'use strict';

  const OLD = { 13: 'worksheet13.html', 14: 'worksheet14.html' };
  const MINUTES = 20;
  const ROLES = ['หัวหน้ากลุ่ม (คุมเวลา แบ่งงาน)', 'ผู้ลงมือทำ / ผู้คำนวณ', 'ผู้ตรวจคำตอบ', 'ผู้บันทึกและนำเสนอ'];
  const RUBRIC = [
    ['ความถูกต้องของคำตอบ (4)', 'ถูกเกือบทุกข้อ (4)', 'ถูกประมาณครึ่งหนึ่ง (2–3)', 'ถูกเล็กน้อย (0–1)'],
    ['วิธีคิดและเหตุผล (3)', 'แสดงขั้นตอนและเหตุผลครบ (3)', 'ขาดบางขั้นหรือเหตุผลไม่ชัด (2)', 'มีแต่คำตอบ (0–1)'],
    ['การทำงานร่วมกัน (2)', 'ทุกคนทำตามบทบาท (2)', 'บางคนมีส่วนน้อย (1)', 'ทำอยู่คนเดียว (0)'],
    ['การนำเสนอ (1)', 'สื่อสารชัดและตอบคำถามได้ (1)', 'ยังไม่ชัด (0.5)', 'ไม่ได้นำเสนอ (0)']
  ];

  const hasSheet = (G, no) => Boolean(G[no] || OLD[no]);

  // อ่านค่าจากพารามิเตอร์ในลิงก์ ค่าที่ไม่ถูกต้องใช้ค่าเริ่มต้น
  function readOptions(search, G, fallbackNo) {
    const q = new URLSearchParams(search), no = Number(q.get('no'));
    return { no: G[no] ? no : fallbackNo, key: q.get('key') === '1' };
  }

  if (typeof module !== 'undefined' && module.exports) { module.exports = { OLD, ROLES, RUBRIC, MINUTES, hasSheet, readOptions }; return; }

  const DS = root.DS, G = root.GroupData || {}, esc = DS.esc;
  const $ = (id) => document.getElementById(id);
  const host = $('ws-root');
  let data = null, opt = null;

  const table = (tb, ready) => { const f = ready ? (c) => c : esc; return '<div class="scroll-x"><table class="ws-table gp-data"><tr>' + tb[0].map((c) => '<th>' + f(c) + '</th>').join('') + '</tr>' +
    tb.slice(1).map((r) => '<tr>' + r.map((c) => '<td>' + f(c) + '</td>').join('') + '</tr>').join('') + '</table></div>'; };

  // หน้าแนวคำตอบ: สีเดียวกันทั้งใบ ตั้งแต่สถานการณ์ ตาราง คำถาม ถึงคำตอบ
  function keySource(A) {
    const s = esc(A.s), q = A.q.map((x) => esc(x[0])), a = A.q.map((x) => esc(x[1])), cells = A.tb ? [].concat(...A.tb).map((c) => esc(c)) : [];
    const r = root.SrcNum ? root.SrcNum.colorize([s].concat(q, cells), a) : null;
    if (!r || !r.count) return { note: '', s: s, q: q, a: a, tb: A.tb ? A.tb.map((row) => row.map((c) => esc(c))) : null };
    let n = 1 + q.length;
    return { note: root.SrcNum.LEGEND, s: r.problems[0], q: r.problems.slice(1, n), a: r.solutions, tb: A.tb ? A.tb.map((row) => row.map(() => r.problems[n++])) : null };
  }

  function space(q) {
    const lines = q[2] || 3;
    if (q[0].includes('วาด') && lines >= 8) return '<div class="ws-grid-paper gp-grid" style="height:' + lines * 7 + 'mm"></div>';
    return '<div class="ws-lines" style="height:' + lines * 9 + 'mm"></div>';
  }

  function sheet() {
    const L = data.lessons.find((l) => l.no === opt.no), A = G[opt.no], ch = DS.chapterInfo(data, L.chapter);
    const head = (t) => '<header class="ws-head"><div class="ws-brand"><img src="assets/school-logo.png" alt="" width="40" height="40"><div><b>DataSense คณิตศาสตร์พื้นฐาน ม.6</b><br><small>โรงเรียนบุรีรัมย์พิทยาคม · ' +
      esc(DS.chLabel(data, L.chapter)) + (ch && ch.title ? ' ' + esc(DS.plainTitle(ch.title)) : '') + '</small></div></div><div class="ws-title">' + t + '<br><small>เวลาประมาณ ' + MINUTES + ' นาที</small></div></header>';
    let h = '<section class="ws-page ws-flow">' + head('ใบกิจกรรมกลุ่ม คาบที่ ' + L.period) +
      '<h2 class="wa-name">' + esc(A.t) + '</h2><p class="ws-note">เรื่อง ' + esc(DS.plainTitle(L.title)) + '</p>' +
      '<table class="ws-meta"><tr><td>ชื่อกลุ่ม ................................................</td><td>ชั้น ม.6/........</td><td>วันที่ ........................</td></tr></table>' +
      '<table class="ws-table gp-team"><tr><th>บทบาท</th><th>ชื่อ–สกุล</th><th class="c">เลขที่</th></tr>' + ROLES.map((r) => '<tr><td>' + r + '</td><td></td><td></td></tr>').join('') + '</table>' +
      '<div class="wa-goal"><b>เป้าหมาย</b> ' + esc(DS.plainTitle(L.goal)) + (A.m ? '<br><b>อุปกรณ์</b> ' + esc(A.m) : '') + '</div>' +
      '<p><b>สถานการณ์</b> ' + esc(A.s) + '</p>' + (A.tb ? table(A.tb) : '') +
      A.q.map((q, i) => '<div class="wq gp-q"><div class="wq-n">' + (i + 1) + '.</div><div class="wq-body"><div class="wq-q">' + esc(q[0]) + '</div>' + space(q) + '</div></div>').join('') +
      '<div class="wq gp-q"><div class="wq-n">★</div><div class="wq-body"><div class="wq-q">สะท้อนคิด: กลุ่มติดตรงไหน และแก้ได้อย่างไร</div><div class="ws-lines" style="height:18mm"></div></div></div></section>';
    if (opt.key) {
      const k = keySource(A);
      h += '<section class="ws-page ws-flow key">' + head('สำหรับครู คาบที่ ' + L.period) + '<h2>🔑 แนวคำตอบ: ' + esc(A.t) + ' (ไม่แจกนักเรียน)</h2>' + k.note +
        '<p><b>สถานการณ์</b> ' + k.s + '</p>' + (k.tb ? table(k.tb, true) : '') +
        A.q.map((q, i) => '<div class="wq"><div class="wq-n">' + (i + 1) + '.</div><div class="wq-body"><div class="wq-solq">' + k.q[i] + '</div>' + k.a[i] + '</div></div>').join('') +
        (A.tip ? '<div class="wa-goal"><b>ข้อแนะนำสำหรับครู</b> ' + esc(A.tip) + '</div>' : '') +
        '<h3>เกณฑ์ประเมินกลุ่ม (10 คะแนน)</h3><div class="scroll-x"><table class="ws-table rub"><tr><th>ด้าน</th><th>ดี</th><th>พอใช้</th><th>ปรับปรุง</th></tr>' +
        RUBRIC.map((r) => '<tr>' + r.map((c) => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</table></div>' +
        '<p>คะแนนรวม ........ / 10 &nbsp; ข้อเสนอแนะ ..............................................................................</p></section>';
    }
    $('ws-pages').innerHTML = h;
  }

  function sync() {
    history.replaceState(null, '', '?no=' + opt.no + (opt.key ? '&key=1' : ''));
    $('gp-lesson').value = opt.no; $('gp-key').checked = opt.key;
    $('gp-back').href = DS.lessonUrl(opt.no);
    sheet();
  }

  function controls() {
    const groups = DS.termsOf(data).slice().sort((a, b) => a.no - b.no).map((t) => data.chapters.filter((c) => DS.termOf(c) === t.no).sort((a, b) => DS.chNo(a) - DS.chNo(b))).reduce((a, b) => a.concat(b), []);
    host.innerHTML =
      '<div class="panel no-print"><h2>เลือกใบกิจกรรมกลุ่ม</h2>' +
      '<label class="wa-f">คาบเรียน<select id="gp-lesson">' + groups.map((c) => '<optgroup label="' + esc(DS.chLabel(data, c.no) + (c.title ? ' ' + DS.plainTitle(c.title) : '')) + '">' +
        DS.lessonsOf(data, c.no).filter((l) => hasSheet(G, l.no)).map((l) => '<option value="' + l.no + '">คาบ ' + l.period + ' · ' + esc(OLD[l.no] ? DS.plainTitle(l.title) + ' (ใบกิจกรรมฉบับเต็ม)' : G[l.no].t) + '</option>').join('') + '</optgroup>').join('') + '</select></label>' +
      '<label class="gp-check"><input type="checkbox" id="gp-key"> แนบหน้าครู (แนวคำตอบและเกณฑ์ประเมิน)</label>' +
      '<div class="row" style="margin-top:10px"><button class="btn btn-primary" id="gp-print" type="button">🖨️ พิมพ์ / บันทึกเป็น PDF</button><a class="btn btn-ghost" id="gp-back" href="index.html">← ไปหน้าคาบนี้</a></div>' +
      '<p class="hint">พิมพ์กลุ่มละ 1 ชุด · เลือกกระดาษ A4 ขอบ "ค่าเริ่มต้น" และปิด "ส่วนหัวและท้ายกระดาษ" · คาบฝึกทบทวนและสอบไม่มีใบกิจกรรมกลุ่ม</p></div>' +
      '<div id="ws-pages" class="ws-pages"></div>';
    $('gp-lesson').addEventListener('change', (e) => { const no = Number(e.target.value); if (OLD[no]) { root.location.href = OLD[no]; return; } opt.no = no; sync(); });
    $('gp-key').addEventListener('change', (e) => { opt.key = e.target.checked; sync(); });
    $('gp-print').addEventListener('click', () => root.print());
  }

  document.addEventListener('ds:ready', (e) => {
    data = e.detail;
    const first = DS.lessonsOf(data, DS.currentChapter(data)).find((l) => G[l.no]) || data.lessons.find((l) => G[l.no]);
    opt = readOptions(root.location.search, G, first.no);
    controls(); sync();
  });
})(typeof window !== 'undefined' ? window : this);
