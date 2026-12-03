/* ==========================================================
   worksheet14.js — ใบกิจกรรมคาบ 14 (นำเสนอและสรุปบทที่ 3) แบบพิมพ์ A4
   - โครงสร้างการนำเสนอ เช็กลิสต์กราฟ ผังสรุปหน่วย อ่านจาก data/lessons.json (คาบ 14) จึงตรงกับบทเรียนเสมอ
   - น้ำหนักเกณฑ์ประเมินเพื่อนอ่านจากโจทย์ L14-E5
   - หน้าเฉลยครูคำนวณคะแนนเฉลี่ยถ่วงน้ำหนักสด (ตรวจซ้ำใน tools/verify-answers.js)
   ========================================================== */
(function () {
  'use strict';
  const DS = window.DS, esc = DS.esc;
  const $ = (id) => document.getElementById(id);
  const root = $('ws-root');
  const sel = { key: false, copies: 1 };
  const lined = (n) => '<div class="ws-lines" style="height:' + (n * 9) + 'mm"></div>';
  const box = '<span class="ws-box"></span>';

  /* เกณฑ์: {name, eg (คะแนนตัวอย่าง), w (น้ำหนัก)} จากโจทย์ในบทเรียน */
  function criteria(L) {
    const ex = L.examples.find((e) => e.id === 'L14-E5');
    const body = ex ? (ex.problem.split('ดังนี้')[1] || '') : '';
    return body.split('|').map((s) => {
      const m = s.trim().match(/^(.+?)\s+คะแนน\s+(\d+)\s+น้ำหนัก\s+(\d+)/);
      return m ? { name: m[1], eg: +m[2], w: +m[3] } : null;
    }).filter(Boolean);
  }
  const wmean = (cr) => cr.reduce((a, c) => a + c.eg * c.w, 0) / cr.reduce((a, c) => a + c.w, 0);

  const HINT = ['คำถามชัด บอกแหล่งข้อมูลและ N', 'ชนิดกราฟเหมาะสม ชื่อ แกน หน่วย อ่านง่าย', 'เลือกค่ากลางและการกระจายถูกคู่ พร้อมเหตุผล', 'ตอบคำถามด้วยตัวเลข บอกข้อจำกัด ไม่สรุปเกินข้อมูล', 'พูดชัด ตรงเวลา 3 นาที ตอบคำถามอ้างข้อมูล'];

  function head(t) {
    return '<header class="ws-head"><div class="ws-brand"><img src="assets/school-logo.png" alt="" width="40" height="40"><div><b>DataSense คณิตศาสตร์พื้นฐาน ม.6</b><br><small>โรงเรียนบุรีรัมย์พิทยาคม · ภาคเรียนที่ 2 บทที่ 3 การวิเคราะห์และนำเสนอข้อมูลเชิงปริมาณ</small></div></div><div class="ws-title">คาบที่ 14 · ' + t + '</div></header>';
  }

  function peerForm(cr, i) {
    const total = cr.reduce((a, c) => a + c.w, 0);
    return '<section class="ws-page">' + head('แบบประเมินการนำเสนอของเพื่อน' + (sel.copies > 1 ? ' (ใบที่ ' + i + ')' : '')) +
      '<table class="ws-meta"><tr><td>กลุ่มที่นำเสนอ ........................................</td><td>หัวข้อ ................................................</td></tr><tr><td>ผู้ประเมิน ................................................</td><td>ห้อง ........ วันที่ ..................</td></tr></table>' +
      '<p class="ws-note">ให้ระดับ 0–4 ต่อเกณฑ์ (4 = ดีมาก, 3 = ดี, 2 = พอใช้, 1 = ควรปรับปรุง, 0 = ไม่มี) วงกลมระดับที่ให้ แล้วคิดคะแนนตามน้ำหนัก</p>' +
      '<table class="ws-table rub"><thead><tr><th>เกณฑ์</th><th>ดูอะไร</th><th class="c">น้ำหนัก</th><th class="c">ระดับ (วงกลม)</th><th class="c">ระดับ ÷ 4 × น้ำหนัก</th></tr></thead><tbody>' +
      cr.map((c, k) => '<tr class="tall"><td><b>' + esc(c.name) + '</b></td><td>' + esc(HINT[k] || '') + '</td><td class="c">' + c.w + '</td><td class="c">0 &nbsp;1 &nbsp;2 &nbsp;3 &nbsp;4</td><td></td></tr>').join('') +
      '<tr><td colspan="2"><b>รวม</b></td><td class="c"><b>' + total + '</b></td><td></td><td class="c"><b>……… / ' + total + '</b></td></tr></tbody></table>' +
      '<p class="ws-field"><b>ร้อยละ</b> = คะแนนรวม ÷ ' + total + ' × 100 = ............ % &nbsp;&nbsp; <b>เฉลี่ยถ่วงน้ำหนัก (จาก 4)</b> = Σ(ระดับ × น้ำหนัก) ÷ ' + total + ' = ............</p>' +
      '<h3>✔ จุดที่ผู้นำเสนอมักพลาด — ทำเครื่องหมายถ้าพบ</h3>' +
      '<table class="ws-table"><tbody>' + ['ใส่กราฟและตัวเลขทุกอย่างจนข้อสรุปหาย', 'อ่านตัวเลขจากสไลด์โดยไม่อธิบายความหมาย', 'ตอบคำถามโดยไม่อ้างข้อมูล', 'ไม่บอกข้อจำกัด', 'สรุปเรื่องเหตุและผลเกินข้อมูล'].map((t) => '<tr><td style="width:8mm" class="c">' + box + '</td><td>' + t + '</td></tr>').join('') + '</tbody></table>' +
      '<h3>⭐ สิ่งที่ทำได้ดี (อ้างตัวเลขหรือกราฟของเขา)</h3>' + lined(2) +
      '<h3>💡 สิ่งที่อยากให้ปรับ 1 อย่าง</h3>' + lined(2) +
      '<h3>❓ คำถามที่ฉันถามผู้นำเสนอ และคำตอบที่ได้</h3>' + lined(2) + '</section>';
  }

  function build(L) {
    const tables = L.concept.filter((b) => b.type === 'table');
    const lists = L.concept.filter((b) => b.type === 'list');
    const plan = tables[0], mapT = tables[1], checks = lists[0], refl = lists[1];
    const cr = criteria(L);
    const pages = [];

    pages.push('<section class="ws-page">' + head('ใบวางแผนการนำเสนอ') +
      '<table class="ws-meta"><tr><td>ชื่อกลุ่ม ......................................</td><td>ห้อง ............</td><td>วันที่ ..................</td></tr>' +
      '<tr><td colspan="3">สมาชิก 1) ......................................... 2) ......................................... 3) ......................................... 4) .........................................</td></tr></table>' +
      '<h2><span class="n">1</span> วางโครงการนำเสนอ 3 นาที</h2>' +
      '<p class="ws-note">เขียนสิ่งที่จะพูดในแต่ละช่วงเป็นคำสั้น ๆ พร้อมตัวเลขที่ต้องใช้ (ไม่ต้องเขียนเป็นบทพูดทั้งหมด)</p>' +
      '<table class="ws-table"><thead><tr><th style="width:21%">ช่วง</th><th style="width:11%">เวลา</th><th style="width:26%">สิ่งที่ต้องมี</th><th>ที่กลุ่มเตรียม (ตัวเลข/กราฟ/ประโยค)</th></tr></thead><tbody>' +
      plan.rows.map((r) => '<tr class="tall"><td><b>' + esc(r[0]) + '</b></td><td class="c">' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td><td></td></tr>').join('') + '</tbody></table>' +
      '<h2><span class="n">2</span> เช็กลิสต์กราฟที่ดี — ตรวจกราฟของกลุ่มก่อนนำเสนอ</h2>' +
      '<table class="ws-table"><tbody>' + checks.items.map((t) => '<tr><td style="width:8mm" class="c">' + box + '</td><td>' + esc(t) + '</td></tr>').join('') + '</tbody></table>' +
      '<h2><span class="n">3</span> ข้อสรุปประโยคเดียว (ต้องมีตัวเลข)</h2>' + lined(2) +
      '<h2><span class="n">4</span> คำถามที่คาดว่าเพื่อนจะถาม และคำตอบสั้น ๆ ที่ใช้ตัวเลขของเรา</h2>' +
      '<table class="ws-table"><thead><tr><th style="width:42%">คำถามที่คาดไว้</th><th>คำตอบ (อ้างข้อมูล)</th></tr></thead><tbody>' +
      [1, 2, 3].map(() => '<tr class="tall"><td></td><td></td></tr>').join('') + '</tbody></table></section>');

    for (let i = 1; i <= sel.copies; i++) pages.push(peerForm(cr, i));

    pages.push('<section class="ws-page">' + head('สรุปทั้งหน่วยและสะท้อนคิด') +
      '<h2><span class="n">5</span> ผังหลักการวิเคราะห์ข้อมูลเชิงปริมาณ — เติมให้ครบด้วยคำพูดของตัวเอง</h2>' +
      '<p class="ws-note">แต่ละแถวมีเรื่องและคาบให้แล้ว เติมช่อง "เครื่องมือ" และ "ใช้เมื่อ" โดยไม่ดูสมุด จากนั้นตรวจกับบทเรียนด้วยปากกาอีกสี</p>' +
      '<table class="ws-table"><thead><tr><th style="width:20%">เรื่อง</th><th style="width:8%" class="c">คาบ</th><th style="width:32%">เครื่องมือ</th><th>ใช้เมื่อ</th></tr></thead><tbody>' +
      mapT.rows.map((r) => '<tr class="tall"><td><b>' + esc(r[0]) + '</b></td><td class="c">' + esc(r[3]) + '</td><td></td><td></td></tr>').join('') + '</tbody></table>' +
      '<h2><span class="n">6</span> คำถามสะท้อนการเรียนรู้</h2>' +
      refl.items.map((t) => '<p class="ws-field" style="margin-bottom:0">' + esc(t) + '</p>' + lined(2)).join('') +
      '<p class="ws-note">ประเมินตนเอง: ฉันทำได้ด้วยตัวเอง ○ อ่านกราฟ ○ เลือกค่ากลาง/การกระจายให้เหมาะกับข้อมูล ○ ตรวจค่าผิดปกติ ○ รู้ทันกราฟและตัวเลขในสื่อ ○ สรุปด้วยตัวเลขและข้อจำกัด</p></section>');

    if (sel.key) {
      const m = wmean(cr), tw = cr.reduce((a, c) => a + c.w, 0), sumP = cr.reduce((a, c) => a + c.eg * c.w, 0), plain = cr.reduce((a, c) => a + c.eg, 0) / cr.length;
      pages.push('<section class="ws-page key"><h2>🔑 เฉลยสำหรับครู (ไม่แจกนักเรียน)</h2>' +
        '<p class="ws-note">ตัวอย่างการคิดคะแนนจากโจทย์ L14-E5 (คะแนนเต็มข้อละ 4 น้ำหนักรวม ' + tw + ')</p>' +
        '<table class="ws-table"><thead><tr><th>เกณฑ์</th><th class="c">ระดับ</th><th class="c">น้ำหนัก</th><th class="c">ระดับ × น้ำหนัก</th></tr></thead><tbody>' +
        cr.map((c) => '<tr><td>' + esc(c.name) + '</td><td class="c">' + c.eg + '</td><td class="c">' + c.w + '</td><td class="c">' + (c.eg * c.w) + '</td></tr>').join('') +
        '<tr><td><b>รวม</b></td><td></td><td class="c"><b>' + tw + '</b></td><td class="c"><b>' + sumP + '</b></td></tr></tbody></table>' +
        '<p class="ws-field">เฉลี่ยถ่วงน้ำหนัก = ' + sumP + ' ÷ ' + tw + ' = <b>' + m.toFixed(1) + ' จาก 4</b> = <b>' + (m / 4 * 100).toFixed(1) + '%</b> · (เฉลี่ยธรรมดา ' + plain.toFixed(1) + ' ซึ่งต่างกัน เพราะเกณฑ์ไม่ได้สำคัญเท่ากัน)</p>' +
        '<h3>แนวทางใช้ในชั้นเรียน</h3><ol class="ws-note"><li>ให้กลุ่มซ้อม 3 นาทีโดยจับเวลา แล้วแลกกันประเมินด้วยแบบประเมินเพื่อน (พิมพ์ 1 ใบต่อผู้ประเมิน หรือให้ผู้ประเมินส่งคะแนนรวมมาสรุปบนกระดาน)</li>' +
        '<li>คะแนนของกลุ่ม = ค่าเฉลี่ยของคะแนนร้อยละที่เพื่อนให้ ถ้ามีผู้ประเมินตั้งแต่ 5 คนขึ้นไป ควรดูว่ามีค่าสูง/ต่ำผิดปกติหรือไม่ (ใช้หลักรั้วตรวจค่าผิดปกติที่เรียนมา) ก่อนสรุป</li>' +
        '<li>เน้นให้ข้อเสนอแนะอ้างตัวเลขหรือกราฟของผู้นำเสนอ ไม่ตัดสินตัวบุคคล</li></ol></section>');
    }
    $('ws-pages').innerHTML = pages.join('');
    DS.renderMath($('ws-pages'));
  }

  function controls(L) {
    root.innerHTML =
      '<div class="panel no-print"><h2>เตรียมใบกิจกรรมก่อนพิมพ์</h2>' +
      '<p class="hint">ชุดนี้มีใบวางแผนการนำเสนอ (1 หน้า) แบบประเมินเพื่อน (พิมพ์ได้หลายใบ) และผังสรุปทั้งหน่วยพร้อมสะท้อนคิด (1 หน้า) เนื้อหาตรงกับบทเรียนคาบที่ 14</p>' +
      '<label for="ws-n">จำนวนแบบประเมินเพื่อนที่จะพิมพ์ (ใบละ 1 หน้า)</label><select id="ws-n">' + [1, 2, 3, 4, 5].map((n) => '<option value="' + n + '">' + n + ' ใบ</option>').join('') + '</select>' +
      '<label class="chip-btn" style="margin-top:12px"><input type="checkbox" id="ws-key" style="width:auto;min-height:0"> แนบ "เฉลยสำหรับครู" ต่อท้าย (อย่าพิมพ์แจกนักเรียน)</label>' +
      '<div class="row" style="margin-top:14px"><button class="btn btn-primary" id="ws-print" type="button">🖨️ พิมพ์ / บันทึกเป็น PDF</button><a class="btn btn-ghost" href="lessons/lesson-14.html">← กลับไปคาบที่ 14</a></div>' +
      '<p class="hint">เคล็ดลับพิมพ์: เลือกขนาดกระดาษ A4, ขอบ "ค่าเริ่มต้น", ปิด "ส่วนหัวและท้ายกระดาษ" และถ้าพิมพ์ขาวดำเลือก "ขาวดำ" ได้เลย</p></div>' +
      '<div id="ws-pages" class="ws-pages"></div>';
    $('ws-n').addEventListener('change', (e) => { sel.copies = +e.target.value; build(L); });
    $('ws-key').addEventListener('change', (e) => { sel.key = e.target.checked; build(L); });
    $('ws-print').addEventListener('click', () => window.print());
  }

  document.addEventListener('ds:ready', (e) => {
    const L = e.detail.lessons.find((l) => l.no === 14);
    if (!L || criteria(L).length !== 5) { root.innerHTML = '<div class="err" style="display:block">ไม่พบข้อมูลคาบที่ 14</div>'; return; }
    controls(L); build(L);
  });
})();
