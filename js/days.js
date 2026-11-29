/* ==========================================================
   days.js — แถบ "วันสำคัญ" ในหน้าแรก (ไทย · โลก · คณิตศาสตร์/สถิติ · ห้องเรา)
   อ่านวันที่จากเครื่องของผู้ใช้ · แสดงวันนี้ และวันที่จะถึงภายใน AHEAD วัน
   ดูตัวอย่างวันอื่น: เปิด index.html?today=2026-12-05
   ========================================================== */
(function (root) {
  'use strict';
  const AHEAD = 7;      // ขึ้นป้ายล่วงหน้ากี่วัน
  const LIST = 60;      // ปฏิทินย่อแสดงล่วงหน้ากี่วัน

  /* ---------- ✏️ วันของห้องเรา (สอบ/ส่งงาน) ครูเพิ่มเองตรงนี้ ----------
     ตัวอย่าง: { date: '2027-01-12', name: 'สอบกลางภาค', icon: '✏️', note: 'มาทบทวนข้อที่ผิดบ่อยกัน', link: 'review.html' },
     วันหยุดตามจันทรคติ (ลอยกระทง มาฆบูชา วิสาขบูชา ฯลฯ) เปลี่ยนทุกปี ใส่ที่นี่ได้หลังตรวจกับปฏิทินปีนั้น */
  const CLASS_DAYS = [
  ];

  /* ---------- วันที่ตรงกันทุกปี: [เดือน, วัน, ประเภท, ไอคอน, ชื่อ, เกร็ด] ---------- */
  const FIXED = [
    // ไทย
    [1, 1, 'th', '🎆', 'วันขึ้นปีใหม่'],
    [1, 16, 'th', '🙏', 'วันครู'],
    [1, 18, 'th', '🛡️', 'วันกองทัพไทย'],
    [2, 2, 'th', '💡', 'วันนักประดิษฐ์'],
    [3, 13, 'th', '🐘', 'วันช้างไทย'],
    [4, 2, 'th', '🏛️', 'วันอนุรักษ์มรดกไทย'],
    [4, 6, 'th', '🇹🇭', 'วันจักรี'],
    [4, 13, 'th', '💦', 'เทศกาลสงกรานต์ (13–15 เม.ย.)'],
    [5, 4, 'th', '🇹🇭', 'วันฉัตรมงคล'],
    [6, 3, 'th', '🇹🇭', 'วันเฉลิมพระชนมพรรษาสมเด็จพระราชินี'],
    [6, 26, 'th', '📜', 'วันสุนทรภู่'],
    [7, 28, 'th', '🇹🇭', 'วันเฉลิมพระชนมพรรษาพระบาทสมเด็จพระเจ้าอยู่หัว รัชกาลที่ 10'],
    [7, 29, 'th', '🔤', 'วันภาษาไทยแห่งชาติ'],
    [8, 12, 'th', '🤍', 'วันแม่แห่งชาติ'],
    [8, 18, 'th', '🔬', 'วันวิทยาศาสตร์แห่งชาติ'],
    [9, 20, 'th', '🧑‍🎓', 'วันเยาวชนแห่งชาติ'],
    [10, 13, 'th', '🇹🇭', 'วันนวมินทรมหาราช'],
    [10, 23, 'th', '🇹🇭', 'วันปิยมหาราช'],
    [12, 5, 'th', '💛', 'วันพ่อแห่งชาติ และวันชาติ'],
    [12, 10, 'th', '📘', 'วันรัฐธรรมนูญ'],
    [12, 31, 'th', '🎉', 'วันสิ้นปี'],
    // โลก
    [1, 24, 'world', '📚', 'วันการศึกษาสากล'],
    [2, 11, 'world', '👩‍🔬', 'วันสตรีและเด็กหญิงในวิทยาศาสตร์สากล'],
    [2, 14, 'world', '💗', 'วันวาเลนไทน์'],
    [3, 8, 'world', '🌷', 'วันสตรีสากล'],
    [3, 22, 'world', '💧', 'วันน้ำโลก'],
    [4, 7, 'world', '🩺', 'วันอนามัยโลก'],
    [4, 22, 'world', '🌍', 'วันคุ้มครองโลก'],
    [5, 1, 'world', '🛠️', 'วันแรงงาน'],
    [5, 31, 'world', '🚭', 'วันงดสูบบุหรี่โลก'],
    [6, 5, 'world', '🌳', 'วันสิ่งแวดล้อมโลก'],
    [7, 11, 'world', '👥', 'วันประชากรโลก', 'ข้อมูลประชากรอ่านได้ด้วยฮิสโทแกรมและแผนภาพต่าง ๆ'],
    [9, 8, 'world', '📖', 'วันสากลแห่งการรู้หนังสือ'],
    [9, 21, 'world', '🕊️', 'วันสันติภาพสากล'],
    [10, 5, 'world', '🍎', 'วันครูโลก'],
    [10, 16, 'world', '🌾', 'วันอาหารโลก'],
    [10, 24, 'world', '🇺🇳', 'วันสหประชาชาติ'],
    [11, 20, 'world', '🧒', 'วันเด็กสากล'],
    [12, 1, 'world', '🎗️', 'วันเอดส์โลก'],
    [12, 10, 'world', '⚖️', 'วันสิทธิมนุษยชนสากล'],
    // คณิตศาสตร์และสถิติ
    [2, 17, 'math', '🧬', 'วันเกิด R. A. Fisher (พ.ศ. 2433)', 'นักสถิติผู้วางรากฐานการออกแบบการทดลองและการวิเคราะห์ความแปรปรวน'],
    [3, 14, 'math', '🥧', 'วันพาย (π) และวันคณิตศาสตร์สากล', 'เขียนแบบเดือน/วันได้ 3/14 ตรงกับ π ≈ 3.14'],
    [3, 27, 'math', '📈', 'วันเกิด Karl Pearson (พ.ศ. 2400)', 'ผู้บุกเบิกสถิติสมัยใหม่ และเป็นผู้ใช้คำว่า “ส่วนเบี่ยงเบนมาตรฐาน”'],
    [4, 15, 'math', '♾️', 'วันเกิด Leonhard Euler (พ.ศ. 2250)', 'นักคณิตศาสตร์ผู้ทำให้สัญลักษณ์ e และ f(x) เป็นที่แพร่หลาย'],
    [4, 30, 'math', '🔔', 'วันเกิด Carl Friedrich Gauss (พ.ศ. 2320)', 'ชื่อของเขาอยู่ในการแจกแจงแบบเกาส์ ซึ่งมีกราฟรูประฆัง'],
    [5, 12, 'math', '👩‍🏫', 'วันสตรีในคณิตศาสตร์สากล', 'ตรงกับวันเกิดของ Maryam Mirzakhani สตรีคนแรกที่ได้เหรียญฟิลด์ส'],
    [5, 12, 'math', '🌹', 'วันเกิด Florence Nightingale (พ.ศ. 2363)', 'ใช้แผนภาพนำเสนอข้อมูลเพื่อผลักดันการปรับปรุงสุขอนามัยในโรงพยาบาลทหาร'],
    [6, 16, 'math', '📦', 'วันเกิด John Tukey (พ.ศ. 2458)', 'ผู้คิดแผนภาพกล่อง (Box Plot) และเผยแพร่แผนภาพต้น-ใบ ที่เราเรียนในบทนี้'],
    [6, 28, 'math', '⭕', 'วันเทา (τ)', 'τ = 2π ≈ 6.28 ตรงกับ 6/28'],
    [7, 22, 'math', '➗', 'วันประมาณค่าพาย', '22/7 เป็นค่าประมาณของ π'],
    [10, 20, 'math', '📊', 'วันสถิติโลก', 'สหประชาชาติจัดเป็นทางการทุก 5 ปี (เช่น ค.ศ. 2020 และ 2025)'],
    [11, 23, 'math', '🐚', 'วันฟีโบนัชชี', 'เขียนแบบเดือน/วันได้ 11/23 ตรงกับ 1, 1, 2, 3 ต้นลำดับฟีโบนัชชี']
  ];
  const LENGTH = { '4-13': 3 };
  // คำอวยพรและของตกแต่ง ใส่เฉพาะเทศกาลรื่นเริง
  const PARTY = {
    'วันขึ้นปีใหม่': ['สวัสดีปีใหม่ ขอให้มีความสุขและเรียนสนุกตลอดปี', '🎆'],
    'วันสิ้นปี': ['ส่งท้ายปีเก่า ขอบคุณที่ตั้งใจเรียนมาตลอดปี', '🎉'],
    'วันเด็กแห่งชาติ': ['สุขสันต์วันเด็ก', '🎈'],
    'เทศกาลสงกรานต์ (13–15 เม.ย.)': ['สุขสันต์วันสงกรานต์ เดินทางปลอดภัยนะ', '💦'],
    'วันวาเลนไทน์': ['สุขสันต์วันแห่งความรัก', '💗'],
    'วันพาย (π) และวันคณิตศาสตร์สากล': ['สุขสันต์วันคณิตศาสตร์', 'π']
  };
  const CAT = { th: 'ไทย', world: 'โลก', math: 'คณิต/สถิติ', cls: 'ห้องเรา' };
  const MONTH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

  /* ---------- คำนวณ (ใช้ UTC ล้วน กันเรื่องเขตเวลา) ---------- */
  const day = (y, m, d) => Date.UTC(y, m - 1, d);
  const secondSaturdayOfJan = (y) => day(y, 1, 1 + ((6 - new Date(day(y, 1, 1)).getUTCDay() + 7) % 7) + 7);
  /** คืนรายการวันสำคัญครั้งถัดไป (รวมที่กำลังอยู่ในช่วง) เรียงตามใกล้สุด; today = เวลา UTC เที่ยงคืนของวันนี้ */
  function upcoming(today) {
    const y = new Date(today).getUTCFullYear(), out = [];
    const push = (starts, len, ev) => {
      const t = starts.find((s) => s + (len - 1) * 864e5 >= today);
      if (t !== undefined) out.push(Object.assign({ time: t, inDays: Math.max(0, Math.round((t - today) / 864e5)) }, ev));
    };
    FIXED.forEach((f) => push([day(y, f[0], f[1]), day(y + 1, f[0], f[1])], LENGTH[f[0] + '-' + f[1]] || 1,
      { cat: f[2], icon: f[3], name: f[4], note: f[5] || '' }));
    push([secondSaturdayOfJan(y), secondSaturdayOfJan(y + 1)], 1, { cat: 'th', icon: '🎈', name: 'วันเด็กแห่งชาติ', note: '' });
    CLASS_DAYS.forEach((c) => {
      const p = c.date.split('-').map(Number);
      push([day(p[0], p[1], p[2])], 1, { cat: 'cls', icon: c.icon || '📌', name: c.name, note: c.note || '', link: c.link || '' });
    });
    const rank = { cls: 0, math: 1, th: 2, world: 3 };
    return out.sort((a, b) => a.time - b.time || rank[a.cat] - rank[b.cat]);
  }

  if (typeof module !== 'undefined' && module.exports) { module.exports = { upcoming, FIXED, secondSaturdayOfJan }; return; }

  /* ---------- แสดงผล ---------- */
  const DS = root.DS, esc = DS.esc;
  const dateText = (t) => { const d = new Date(t); return d.getUTCDate() + ' ' + MONTH[d.getUTCMonth()]; };
  const when = (n) => n === 0 ? 'วันนี้' : n === 1 ? 'พรุ่งนี้' : 'อีก ' + n + ' วัน';

  function item(e) {
    return '<li class="d-item is-' + e.cat + (e.inDays === 0 ? ' is-today' : '') + '"><span class="d-ic" aria-hidden="true">' + e.icon + '</span><div>' +
      '<p><b class="d-when">' + when(e.inDays) + '</b> <b>' + esc(e.name) + '</b> <small>' + dateText(e.time) + ' · ' + CAT[e.cat] + '</small></p>' +
      (e.inDays === 0 && PARTY[e.name] ? '<p class="d-note">🎊 ' + esc(PARTY[e.name][0]) + '</p>' : '') +
      (e.note ? '<p class="d-note">' + esc(e.note) + '</p>' : '') +
      (e.link ? '<a class="d-link" href="' + DS.BASE + esc(e.link) + '">ไปกันเลย →</a>' : '') + '</div></li>';
  }

  const queryDate = () => /[?&]today=(\d{4})-(\d{2})-(\d{2})/.exec(location.search);
  function todayUTC() {
    const q = queryDate(), now = new Date();
    return q ? day(+q[1], +q[2], +q[3]) : day(now.getFullYear(), now.getMonth() + 1, now.getDate());
  }

  function render() {
    const host = document.getElementById('days');
    if (!host) return;
    const q = queryDate(), today = todayUTC();
    const all = upcoming(today);
    let show = all.filter((e) => e.inDays <= AHEAD);
    if (!show.length) show = all.slice(0, 1);
    const first = show.slice(0, 3), rest = show.slice(3);
    const later = all.filter((e) => e.inDays <= LIST && show.indexOf(e) < 0);
    const more = rest.concat(later);
    host.innerHTML =
      '<div class="d-box reveal"><h2>📅 วัน<em>สำคัญ</em></h2>' +
        (q ? '<p class="d-note">(กำลังดูตัวอย่างของวันที่ ' + dateText(today) + ' ' + (new Date(today).getUTCFullYear() + 543) + ')</p>' : '') +
        '<ul class="d-list">' + first.map(item).join('') + '</ul>' +
        (more.length ? '<details class="d-more"><summary>ดูวันสำคัญถัดไป (' + more.length + ' รายการ)</summary><ul class="d-list">' + more.map(item).join('') + '</ul></details>' : '') +
      '</div>';
    // ของตกแต่งบนท้องฟ้าของสวน เฉพาะวันเทศกาลจริง
    const party = show.find((e) => e.inDays === 0 && PARTY[e.name]), sky = document.querySelector('.g-sky');
    if (party && sky) {
      for (let i = 0; i < 6; i++) {
        const s = document.createElement('span');
        s.className = 'd-deco'; s.setAttribute('aria-hidden', 'true'); s.textContent = PARTY[party.name][1];
        s.style.cssText = 'left:' + [4, 20, 33, 63, 74, 86][i] + '%;top:' + [66, 8, 52, 12, 62, 70][i] + 'px;animation-delay:-' + i * .7 + 's';
        sky.appendChild(s);
      }
    }
  }

  // ให้ js/music.js ใช้วันเดียวกัน (รวมโหมดดูตัวอย่าง ?today=)
  root.DSDays = { upcoming, today: todayUTC, AHEAD };
  document.addEventListener('ds:ready', render);
})(typeof window !== 'undefined' ? window : this);
