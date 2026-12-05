/* ==========================================================
   worksheet-all.js — ใบงานฝึกทักษะพิมพ์ A4 ได้ทุกคาบ (worksheet.html)
   โจทย์มาจากตัวสร้างโจทย์สุ่ม (js/drills.js) เลขชุดเดียวกันได้โจทย์และเฉลยชุดเดิมเสมอ
   ไม่บันทึกคะแนนและไม่ส่งข้อมูลใด ๆ · ตรวจด้วย node tools/verify-worksheet.js
   ========================================================== */
(function (root) {
  'use strict';

  const LETTERS = ['ก', 'ข', 'ค', 'ง', 'จ', 'ฉ'];
  const COUNTS = [5, 10, 15, 20];
  const LEVELS = [['mix', 'ไล่จากง่ายไปยาก'], ['1', 'ง่าย'], ['2', 'ปานกลาง'], ['3', 'ท้าทาย']];
  const SPACES = [['0', 'ไม่เว้น'], ['2', 'น้อย'], ['4', 'ปานกลาง'], ['7', 'มาก']];
  const KEYS = [['none', 'ไม่แนบเฉลย'], ['ans', 'เฉลยคำตอบ'], ['full', 'เฉลยพร้อมวิธีคิด']];

  const seedOf = (no, set, i, attempt) => ((Math.imul(no, 2654435761) + Math.imul(set, 40503) + Math.imul(i + 1, 7919) + Math.imul(attempt, 104729)) >>> 0) || 1;
  const keyOf = (c) => c.q + JSON.stringify([c.data || 0, c.table || 0, c.pairs || 0, c.choices ? c.choices.slice().sort() : 0]);

  // เลือกโจทย์ไม่ซ้ำกัน โดยเวียนชนิดโจทย์ของคาบ
  function pick(D, no, level, count, set) {
    const types = D.BY_LESSON[no] || [], seen = new Set(), items = [];
    if (!types.length) return items;
    for (let i = 0; i < count; i++) {
      const lv = level === 'mix' ? 1 + Math.floor(i * 3 / count) : Number(level);
      for (let attempt = 0; attempt < 80; attempt++) {
        const t = types[(i + set + (attempt > 25 ? attempt : 0)) % types.length];
        const c = D.make(t, lv, seedOf(no, set, i, attempt));
        if (!c || seen.has(keyOf(c))) continue;
        seen.add(keyOf(c)); items.push(c); break;
      }
    }
    return items;
  }

  function answerText(S, c) {
    if (c.choices) return LETTERS[c.answer] + '. ' + c.choices[c.answer];
    const dp = c.tol < 0.0001 ? 6 : c.tol < 0.001 ? 3 : 2;
    return S.fmt(c.answer, dp) + (c.unit ? ' ' + c.unit : '');
  }

  // อ่านค่าจากพารามิเตอร์ในลิงก์ ค่าที่ไม่ถูกต้องใช้ค่าเริ่มต้น
  function readOptions(search, lessons, fallbackNo) {
    const q = new URLSearchParams(search), has = (list, v) => list.some((x) => String(x[0] === undefined ? x : x[0]) === v);
    const no = Number(q.get('no')), set = Math.floor(Number(q.get('set')));
    return {
      no: lessons.some((l) => l.no === no) ? no : fallbackNo,
      lv: has(LEVELS, q.get('lv')) ? q.get('lv') : 'mix',
      n: has(COUNTS, q.get('n')) ? Number(q.get('n')) : 10,
      set: set >= 1 && set <= 9999 ? set : 1,
      space: has(SPACES, q.get('space')) ? q.get('space') : '4',
      key: has(KEYS, q.get('key')) ? q.get('key') : 'none'
    };
  }

  if (typeof module !== 'undefined' && module.exports) { module.exports = { pick, answerText, readOptions, seedOf, keyOf, LETTERS, COUNTS, LEVELS, SPACES, KEYS }; return; }

  // เฉลยพร้อมวิธีคิด: ยกโจทย์มาด้วย ให้เห็นว่าเลขสีเดียวกันมาจากตรงไหน
  function fullKey(c) {
    const e = root.DS.esc, r = root.SrcNum ? root.SrcNum.colorize([c.q], [e(c.solution)], [c.data || [], c.pairs || []]) : null;
    if (!r || !r.count) return '<div class="wq-sol">' + e(c.solution) + '</div>';
    return '<div class="wq-sol"><div class="wq-solq">โจทย์: ' + r.problems[0].replace('{{table}}', '(ตารางในโจทย์)') + '</div>' + r.solutions[0] + '</div>';
  }

  const DS = root.DS, D = root.Drills, S = root.Stats, C = root.Charts, esc = DS.esc;
  const $ = (id) => document.getElementById(id);
  const host = $('ws-root');
  let data = null, opt = null;

  const qHtml = (c) => c.q.replace('{{table}}', () => C.freqTable(c.table, ['limit', 'f']));
  const level = () => LEVELS.find((x) => x[0] === opt.lv)[1];

  function sheet() {
    const L = data.lessons.find((l) => l.no === opt.no), ch = DS.chapterInfo(data, L.chapter);
    const items = pick(D, opt.no, opt.lv, opt.n, opt.set);
    const head = (t) => '<header class="ws-head"><div class="ws-brand"><img src="assets/school-logo.png" alt="" width="40" height="40"><div><b>DataSense คณิตศาสตร์พื้นฐาน ม.6</b><br><small>โรงเรียนบุรีรัมย์พิทยาคม · ' +
      esc(DS.chLabel(data, L.chapter)) + (ch && ch.title ? ' ' + esc(DS.plainTitle(ch.title)) : '') + '</small></div></div><div class="ws-title">' + t + '<br><small>ชุดที่ ' + opt.set + '</small></div></header>';
    let h = '<section class="ws-page ws-flow">' + head('ใบงานฝึกทักษะ คาบที่ ' + L.period) +
      '<h2 class="wa-name">' + esc(DS.plainTitle(L.title)) + '</h2>' +
      '<table class="ws-meta"><tr><td>ชื่อ–สกุล ................................................................</td><td>ชั้น ม.6/........</td><td>เลขที่ ........</td></tr></table>' +
      '<div class="wa-goal"><b>จุดประสงค์การเรียนรู้</b><ul>' + L.objectives.map((o) => '<li>' + o + '</li>').join('') + '</ul></div>' +
      '<p class="ws-note"><b>คำชี้แจง</b> ทำทุกข้อ ข้อที่มีตัวเลือกให้วงกลมคำตอบ ข้ออื่นให้แสดงวิธีคิดและเขียนคำตอบ · ระดับ: ' + level() + ' · คะแนน ............ / ' + items.length + '</p>';
    items.forEach((c, i) => {
      h += '<div class="wq"><div class="wq-n">' + (i + 1) + '.</div><div class="wq-body"><div class="wq-q">' + qHtml(c) + '</div>' +
        (c.choices ? '<ol class="wq-opts">' + c.choices.map((x, j) => '<li><b>' + LETTERS[j] + '.</b> ' + esc(x) + '</li>').join('') + '</ol>'
          : (Number(opt.space) ? '<div class="ws-lines" style="height:' + (Number(opt.space) * 9) + 'mm"></div>' : '') +
            '<p class="wq-ans">ตอบ ......................................................' + (c.unit ? ' ' + esc(c.unit) : '') + '</p>') +
        '</div></div>';
    });
    h += '</section>';
    if (opt.key !== 'none') {
      h += '<section class="ws-page ws-flow key">' + head('เฉลยคาบที่ ' + L.period) + '<h2>🔑 เฉลยสำหรับครู (ไม่แจกนักเรียน)</h2>' +
        (opt.key === 'full' && root.SrcNum ? root.SrcNum.LEGEND : '') +
        items.map((c, i) => '<div class="wq"><div class="wq-n">' + (i + 1) + '.</div><div class="wq-body"><b>' + esc(answerText(S, c)) + '</b>' +
          (opt.key === 'full' ? fullKey(c) : '') + '</div></div>').join('') + '</section>';
    }
    $('ws-pages').innerHTML = h;
    $('wa-count').textContent = items.length < opt.n ? 'คาบนี้สร้างโจทย์ไม่ซ้ำได้ ' + items.length + ' ข้อ' : '';
    DS.renderMath($('ws-pages'));
  }

  function sync() {
    const q = new URLSearchParams({ no: opt.no, lv: opt.lv, n: opt.n, set: opt.set, space: opt.space, key: opt.key });
    history.replaceState(null, '', '?' + q.toString());
    $('wa-lesson').value = opt.no; $('wa-set').value = opt.set;
    $('wa-back').href = DS.lessonUrl(opt.no);
    sheet();
  }

  function controls() {
    const select = (id, label, list, value) => '<label class="wa-f">' + label + '<select id="' + id + '">' + list.map((x) => '<option value="' + x[0] + '"' + (String(x[0]) === String(value) ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select></label>';
    const groups = DS.termsOf(data).slice().sort((a, b) => a.no - b.no).map((t) => data.chapters.filter((c) => DS.termOf(c) === t.no).sort((a, b) => DS.chNo(a) - DS.chNo(b))).reduce((a, b) => a.concat(b), []);
    host.innerHTML =
      '<div class="panel no-print"><h2>เลือกใบงาน</h2>' +
      '<label class="wa-f">คาบเรียน<select id="wa-lesson">' + groups.map((c) => '<optgroup label="' + esc(DS.chLabel(data, c.no) + (c.title ? ' ' + DS.plainTitle(c.title) : '')) + '">' +
        DS.lessonsOf(data, c.no).filter((l) => D.BY_LESSON[l.no]).map((l) => '<option value="' + l.no + '">คาบ ' + l.period + ' · ' + esc(DS.plainTitle(l.title)) + '</option>').join('') + '</optgroup>').join('') + '</select></label>' +
      '<div class="wa-grid">' + select('wa-lv', 'ระดับความยาก', LEVELS, opt.lv) + select('wa-n', 'จำนวนข้อ', COUNTS.map((n) => [n, n + ' ข้อ']), opt.n) +
        select('wa-space', 'ที่ว่างแสดงวิธีทำ', SPACES, opt.space) + select('wa-key', 'เฉลยท้ายใบงาน', KEYS, opt.key) + '</div>' +
      '<div class="wa-setrow"><label class="wa-f">ชุดที่<input id="wa-set" type="number" min="1" max="9999" inputmode="numeric"></label><button class="btn btn-ghost" type="button" id="wa-new">🎲 ชุดถัดไป</button></div>' +
      '<p class="hint">เลขชุดเดียวกันได้โจทย์เดิมทุกครั้ง จึงพิมพ์เฉลยทีหลังได้ · ทำหลายชุดเพื่อแจกสลับกันในห้อง</p>' +
      '<p class="hint" id="wa-count" role="status"></p>' +
      '<div class="row" style="margin-top:10px"><button class="btn btn-primary" id="wa-print" type="button">🖨️ พิมพ์ / บันทึกเป็น PDF</button><a class="btn btn-ghost" id="wa-back" href="index.html">← ไปหน้าคาบนี้</a></div>' +
      '<p class="hint">เคล็ดลับพิมพ์: เลือกกระดาษ A4 ขอบ "ค่าเริ่มต้น" และปิด "ส่วนหัวและท้ายกระดาษ"</p></div>' +
      '<div id="ws-pages" class="ws-pages"></div>';
    $('wa-lesson').addEventListener('change', (e) => { opt.no = Number(e.target.value); sync(); });
    [['wa-lv', 'lv'], ['wa-space', 'space'], ['wa-key', 'key']].forEach(([id, k]) => $(id).addEventListener('change', (e) => { opt[k] = e.target.value; sync(); }));
    $('wa-n').addEventListener('change', (e) => { opt.n = Number(e.target.value); sync(); });
    $('wa-set').addEventListener('change', (e) => { const v = Math.floor(Number(e.target.value)); opt.set = v >= 1 && v <= 9999 ? v : 1; sync(); });
    $('wa-new').addEventListener('click', () => { opt.set = opt.set >= 9999 ? 1 : opt.set + 1; sync(); });
    $('wa-print').addEventListener('click', () => root.print());
  }

  document.addEventListener('ds:ready', (e) => {
    data = e.detail;
    const first = DS.lessonsOf(data, DS.currentChapter(data))[0] || data.lessons[0];
    opt = readOptions(root.location.search, data.lessons.filter((l) => D.BY_LESSON[l.no]), first.no);
    controls(); sync();
  });
})(typeof window !== 'undefined' ? window : this);
