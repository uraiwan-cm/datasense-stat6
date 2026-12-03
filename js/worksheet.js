/* ==========================================================
   worksheet.js — ใบกิจกรรมคาบ 13 (เวิร์กชอปวิเคราะห์ข้อมูลจริง) แบบพิมพ์ A4
   - ข้อมูล 3 ชุดอ่านจาก data/lessons.json (คาบ 13 ตัวอย่างที่ 1–3) จึงตรงกับในบทเรียนเสมอ
   - ใส่ข้อมูลของกลุ่มเอง (เช่น จากหน้า "ข้อมูลของห้องเรา") ได้ 1 ชุด
   - หน้าเฉลยสำหรับครู คำนวณสดด้วย Stats (ตรวจกับโค้ดอีกชุดใน tools/verify-answers.js)
   ========================================================== */
(function () {
  'use strict';
  const DS = window.DS, S = window.Stats, C = window.Charts, esc = DS.esc, fmt = S.fmt;
  const $ = (id) => document.getElementById(id);
  const root = $('ws-root');
  let sets = [];                                         // [{id,title,unit,data}]
  const sel = { ids: new Set(['d1', 'd2', 'd3']), key: false, custom: null };

  const lined = (n) => '<div class="ws-lines" style="height:' + (n * 9) + 'mm"></div>';

  function dataTable(set) {
    const d = set.data, cols = 10, rows = Math.ceil(d.length / cols);
    let h = '<table class="ws-data"><caption>' + esc(set.title) + ' <small>(n = ' + d.length + (set.unit ? ' · หน่วย: ' + esc(set.unit) : '') + ')</small></caption><tbody>';
    for (let r = 0; r < rows; r++) {
      h += '<tr>';
      for (let c = 0; c < cols; c++) { const i = r * cols + c; h += i < d.length ? '<td><sup>' + (i + 1) + '</sup>' + d[i] + '</td>' : '<td class="e"></td>'; }
      h += '</tr>';
    }
    return h + '</tbody></table>';
  }

  /* ---------- เฉลยครู ---------- */
  function keyFor(set) {
    const x = S.describe(set.data), skew = Math.abs(x.mean - x.median) > 0.1 * x.iqr;
    const useRobust = x.outliers.length > 0 || skew;
    return { x, rec: useRobust ? 'มัธยฐานและ IQR (' + (x.outliers.length ? 'มีค่าผิดปกติ ' + x.outliers.map((v) => fmt(v)).join(', ') : 'ข้อมูลเบ้: ค่าเฉลี่ยต่างจากมัธยฐานมาก') + ')' : 'ค่าเฉลี่ยและ σ (ข้อมูลค่อนข้างสมมาตร ไม่มีค่าผิดปกติ)' };
  }
  function keyPage(chosen) {
    const rows = [['จำนวนข้อมูล (n)', (k) => k.x.n], ['ต่ำสุด – สูงสุด', (k) => fmt(k.x.min) + ' – ' + fmt(k.x.max)], ['Q₁ (ตำแหน่ง (N+1)/4)', (k) => fmt(k.x.q1)], ['Q₃', (k) => fmt(k.x.q3)], ['IQR', (k) => fmt(k.x.iqr)],
      ['รั้วล่าง / รั้วบน', (k) => fmt(k.x.fenceLo) + ' / ' + fmt(k.x.fenceHi)], ['ค่าผิดปกติ', (k) => k.x.outliers.length ? k.x.outliers.map((v) => fmt(v)).join(', ') : 'ไม่มี'],
      ['ค่าเฉลี่ย', (k) => fmt(k.x.mean, 2)], ['มัธยฐาน', (k) => fmt(k.x.median)], ['ฐานนิยม', (k) => k.x.modes.length ? k.x.modes.map((v) => fmt(v)).join(', ') : 'ไม่มี'],
      ['σ (ข้อมูลทั้งหมด) / s (ตัวอย่าง)', (k) => fmt(k.x.sdP, 2) + ' / ' + fmt(k.x.sdS, 2)], ['C.V. (σ/μ×100)', (k) => fmt(k.x.cvP, 2) + '%'], ['ควรรายงานด้วย', (k) => k.rec]];
    const keys = chosen.map(keyFor);
    return '<section class="ws-page key"><h2>🔑 เฉลยสำหรับครู (ไม่แจกนักเรียน)</h2><p class="ws-note">ค่าที่คำนวณจากข้อมูลจริงของแต่ละชุด ใช้ตำแหน่งควอร์ไทล์ r(N+1)/4 · ค่าอาจต่างเล็กน้อยถ้านักเรียนปัดทศนิยมต่างกัน</p>' +
      '<table class="ws-table"><thead><tr><th>ค่าสถิติ</th>' + chosen.map((s) => '<th>' + esc(s.title) + '</th>').join('') + '</tr></thead><tbody>' +
      rows.map((r) => '<tr><td>' + r[0] + '</td>' + keys.map((k) => '<td>' + esc(String(r[1](k))) + '</td>').join('') + '</tr>').join('') + '</tbody></table>' +
      '<h3>แนวทางสรุป 5 บรรทัด (ตัวอย่าง)</h3><ol class="ws-note">' + chosen.map((s, i) => { const k = keys[i]; return '<li><b>' + esc(s.title) + ':</b> ' + esc('จาก ' + k.x.n + ' ค่า รายงานด้วย ' + (k.rec.startsWith('มัธยฐาน') ? 'มัธยฐาน ' + fmt(k.x.median) + ' และ IQR ' + fmt(k.x.iqr) : 'ค่าเฉลี่ย ' + fmt(k.x.mean, 2) + ' และ σ ' + fmt(k.x.sdP, 2)) + (k.x.outliers.length ? ' พบค่าผิดปกติ ' + k.x.outliers.map((v) => fmt(v)).join(', ') + ' ซึ่งต้องตรวจสอบก่อนตัดสินใจ' : '') + ' (ข้อมูลสมมติ ควรบอกข้อจำกัดเรื่องจำนวนตัวอย่าง)') + '</li>'; }).join('') + '</ol></section>';
  }

  /* ---------- สร้างใบกิจกรรม ---------- */
  function build(L) {
    const chosen = sets.filter((s) => sel.ids.has(s.id));
    const rubric = L.concept.find((b) => b.type === 'table');
    const pages = [];
    const head = (t) => '<header class="ws-head"><div class="ws-brand"><img src="assets/school-logo.png" alt="" width="40" height="40"><div><b>DataSense คณิตศาสตร์พื้นฐาน ม.6</b><br><small>โรงเรียนบุรีรัมย์พิทยาคม · ภาคเรียนที่ 2 บทที่ 3 การวิเคราะห์และนำเสนอข้อมูลเชิงปริมาณ</small></div></div><div class="ws-title">คาบที่ 13 · ' + t + '</div></header>';

    // หน้า 1
    pages.push('<section class="ws-page">' + head('ใบกิจกรรมกลุ่ม (1/3)') +
      '<table class="ws-meta"><tr><td>ชื่อกลุ่ม ......................................</td><td>ห้อง ............</td><td>วันที่ ..................</td></tr>' +
      '<tr><td colspan="3">สมาชิก 1) ......................................... 2) ......................................... 3) ......................................... 4) .........................................</td></tr></table>' +
      '<h2><span class="n">1</span> เลือกชุดข้อมูลและตั้งคำถาม</h2>' +
      '<p class="ws-note">กลุ่มเลือก <b>1 ชุด</b> (วงกลมชุดที่เลือก) ทำตามขั้นตอนวิเคราะห์ 6 ขั้น วาดกราฟอย่างน้อย 1 ชนิด และคำนวณค่าสถิติอย่างน้อย 4 ค่า</p>' +
      chosen.map((s) => dataTable(s)).join('') +
      '<p class="ws-field">ชุดข้อมูลที่เลือก: ' + chosen.map((s) => '○ ' + esc(s.title)).join(' &nbsp; ') + '</p>' +
      '<p class="ws-field"><b>คำถามวิจัย</b> (ต้องตอบได้ด้วยข้อมูลชุดนี้) 1) ........................................................................................................................</p>' +
      '<p class="ws-field">2) ...........................................................................................................................................</p>' +
      '<h2><span class="n">2</span> ตรวจข้อมูลก่อนคำนวณ</h2>' +
      '<table class="ws-table"><thead><tr><th>รายการตรวจ</th><th style="width:34%">ผลที่พบ</th><th>มีสิ่งผิดปกติหรือไม่ / จะจัดการอย่างไร เพราะอะไร</th></tr></thead><tbody>' +
      ['นับจำนวนข้อมูล (n)', 'ค่าต่ำสุด และค่าสูงสุด', 'ค่าที่แปลก (พิมพ์ผิด หน่วยปนกัน ติดลบ)', 'ค่าซ้ำ / ฐานนิยมเบื้องต้น'].map((t) => '<tr><td>' + t + '</td><td></td><td></td></tr>').join('') + '</tbody></table>' +
      '<p class="ws-note">⚠️ ค่าผิดปกติต้อง <b>ตรวจสอบและบันทึกเหตุผล</b> ก่อนตัดหรือแก้ ห้ามตัดทิ้งเพียงเพราะไม่ชอบผลที่ได้</p></section>');

    // หน้า 2
    pages.push('<section class="ws-page">' + head('ใบกิจกรรมกลุ่ม (2/3)') +
      '<h2><span class="n">3</span> วาดกราฟ</h2>' +
      '<p class="ws-note">ชนิดกราฟที่เลือก: ○ แผนภาพกล่อง ○ ฮิสโทแกรม ○ แผนภาพจุด &nbsp; ○ ต้น-ใบ &nbsp; (ใส่ชื่อกราฟ ชื่อแกน หน่วย และตัวเลขกำกับแกน)</p>' +
      '<div class="ws-grid-paper"><span class="ax-y">แกนตั้ง ......................</span><span class="ax-x">แกนนอน .............................................. (หน่วย ..........)</span></div>' +
      '<p class="ws-field"><b>รูปร่างข้อมูลที่เห็นจากกราฟ</b> ○ สมมาตร ○ เบ้ขวา ○ เบ้ซ้าย ○ มีค่าผิดปกติ ........................................................</p>' +
      '<h2><span class="n">4</span> เลือกและคำนวณค่าสถิติ</h2>' +
      '<table class="ws-table"><thead><tr><th style="width:30%">ค่าสถิติ</th><th style="width:20%">ผลที่ได้</th><th>แสดงวิธีคิด (สูตร/ตำแหน่ง/แทนค่า)</th></tr></thead><tbody>' +
      ['ค่ากลาง: ........................', 'การกระจาย: ........................', 'Q₁ และ Q₃', 'IQR และรั้วตรวจค่าผิดปกติ', 'ค่าอื่นที่จำเป็น: ................', 'ค่าอื่นที่จำเป็น: ................'].map((t) => '<tr class="tall"><td>' + t + '</td><td></td><td></td></tr>').join('') + '</tbody></table>' +
      '<p class="ws-field"><b>เหตุผลที่เลือกค่ากลางและการกระจายคู่นี้</b> (ดูรูปร่างข้อมูล/ค่าผิดปกติ) .......................................................</p>' +
      '<p class="ws-field">........................................................................................................................................................</p></section>');

    // หน้า 3
    const rub = rubric ? rubric.rows : [];
    pages.push('<section class="ws-page">' + head('ใบกิจกรรมกลุ่ม (3/3)') +
      '<h2><span class="n">5</span> ตีความ ตอบคำถามวิจัยด้วยตัวเลข</h2>' + lined(3) +
      '<h2><span class="n">6</span> บอกข้อจำกัด</h2><p class="ws-note">ตัวอย่างน้อยไหม ช่วงเวลาสั้นไหม ข้อมูลมาจากไหน ข้ออ้างเกินข้อมูลหรือไม่</p>' + lined(2) +
      '<h2>📝 สรุปรายงาน (ไม่เกิน 5 บรรทัด ใส่ตัวเลขและข้อจำกัด)</h2>' + lined(5) +
      '<h2>🎯 เกณฑ์ประเมิน (ระดับ 1–4) — ครูและกลุ่มประเมิน</h2>' +
      '<table class="ws-table rub"><thead><tr><th>เกณฑ์</th><th>น้ำหนัก</th><th>ระดับ 4 (ดีมาก)</th><th>ระดับ 2 (พอใช้)</th><th class="c">ระดับที่ได้<br>(วงกลม)</th></tr></thead><tbody>' +
      rub.map((r) => '<tr><td><b>' + esc(r[0]) + '</b></td><td class="c">' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td><td>' + esc(r[3]) + '</td><td class="c">1 &nbsp;2 &nbsp;3 &nbsp;4</td></tr>').join('') + '</tbody></table>' +
      '<p class="ws-field"><b>คะแนนรวม (เต็ม 100)</b> = Σ (ระดับที่ได้ ÷ 4 × น้ำหนัก%) = ............................ &nbsp;&nbsp; ความเห็นครู ..........................................................</p>' +
      '<p class="ws-note">สะท้อนคิด: ถ้าทำใหม่ จะเปลี่ยนอะไร 1 อย่าง? ......................................................................................</p></section>');

    if (sel.key) pages.push(keyPage(chosen.length ? chosen : sets.slice(0, 3)));
    $('ws-pages').innerHTML = pages.join('');
    DS.renderMath($('ws-pages'));
  }

  /* ---------- แผงควบคุม ---------- */
  function controls(L) {
    root.innerHTML =
      '<div class="panel no-print"><h2>เตรียมใบกิจกรรมก่อนพิมพ์</h2>' +
      '<p class="hint">ใบกิจกรรมมี 3 หน้า A4 (ขั้น 1–6 + เกณฑ์ประเมิน) ข้อมูลตรงกับบทเรียนคาบที่ 13 เลือกชุดข้อมูลที่จะพิมพ์ให้กลุ่มเลือก</p>' +
      '<div class="chips" id="ws-sets">' + sets.map((s) => '<label class="chip-btn"><input type="checkbox" data-id="' + s.id + '" ' + (sel.ids.has(s.id) ? 'checked' : '') + ' style="width:auto;min-height:0"> ' + esc(s.title) + '</label>').join('') + '</div>' +
      '<details><summary>➕ ใส่ข้อมูลของกลุ่มเอง (เช่น คัดลอกจากหน้า "ข้อมูลของห้องเรา")</summary>' +
      '<label for="ws-ct">ชื่อชุดข้อมูล</label><input id="ws-ct" type="text" placeholder="เช่น ส่วนสูงนักเรียนห้อง 6/1 (ซม.)">' +
      '<label for="ws-cd">ข้อมูล (คั่นด้วยเว้นวรรคหรือจุลภาค)</label><textarea id="ws-cd" rows="3" inputmode="decimal"></textarea><div id="ws-err" class="err" role="alert"></div>' +
      '<button class="btn btn-ghost btn-sm" id="ws-add" type="button">เพิ่มเข้าใบกิจกรรม</button></details>' +
      '<label class="chip-btn" style="margin-top:12px"><input type="checkbox" id="ws-key" style="width:auto;min-height:0"> แนบ "เฉลยสำหรับครู" ต่อท้าย (อย่าพิมพ์แจกนักเรียน)</label>' +
      '<div class="row" style="margin-top:14px"><button class="btn btn-primary" id="ws-print" type="button">🖨️ พิมพ์ / บันทึกเป็น PDF</button><a class="btn btn-ghost" href="lessons/lesson-13.html">← กลับไปคาบที่ 13</a></div>' +
      '<p class="hint">เคล็ดลับพิมพ์: เลือกขนาดกระดาษ A4, ขอบ "ค่าเริ่มต้น", ปิด "ส่วนหัวและท้ายกระดาษ" และถ้าพิมพ์ขาวดำเลือก "ขาวดำ" ได้เลย</p></div>' +
      '<div id="ws-pages" class="ws-pages"></div>';
    $('ws-sets').addEventListener('change', (e) => { const id = e.target.dataset.id; e.target.checked ? sel.ids.add(id) : sel.ids.delete(id); build(L); });
    $('ws-key').addEventListener('change', (e) => { sel.key = e.target.checked; build(L); });
    $('ws-print').addEventListener('click', () => window.print());
    $('ws-add').addEventListener('click', () => {
      const v = C.parseNumbers($('ws-cd').value), t = $('ws-ct').value.trim();
      if (!v || v.length < 4) { $('ws-err').textContent = 'ใส่ตัวเลขอย่างน้อย 4 ค่า'; return; }
      if (v.length > 40) { $('ws-err').textContent = 'ใส่ได้ไม่เกิน 40 ค่า (เพื่อให้พอดีหน้ากระดาษ)'; return; }
      $('ws-err').textContent = '';
      sets = sets.filter((s) => s.id !== 'dc'); sets.push({ id: 'dc', title: t || 'ข้อมูลของกลุ่ม', unit: '', data: v }); sel.ids.add('dc');
      controls(L); build(L);
    });
  }

  document.addEventListener('ds:ready', (e) => {
    const L = e.detail.lessons.find((l) => l.no === 13);
    if (!L) { root.innerHTML = '<div class="err" style="display:block">ไม่พบข้อมูลคาบที่ 13</div>'; return; }
    const ex = (i) => L.examples[i].data;
    sets = [{ id: 'd1', title: 'ชุด 1 ฝุ่น PM2.5', unit: 'µg/m³ รายวัน 30 วัน', data: ex(0) }, { id: 'd2', title: 'ชุด 2 เวลานอนต่อคืน', unit: 'ชั่วโมง นักเรียน 30 คน', data: ex(1) }, { id: 'd3', title: 'ชุด 3 เงินที่ใช้ต่อวัน', unit: 'บาท นักเรียน 30 คน', data: ex(2) }];
    controls(L); build(L);
  });
})();
