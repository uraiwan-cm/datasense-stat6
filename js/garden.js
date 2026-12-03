/* ==========================================================
   garden.js — "สวนข้อมูล" ของบทที่เลือก (หน้าแรก) แปลงละ 1 คาบ + มาสคอต "น้องจุด"
   - แปลงของแต่ละคาบ: ยังไม่เริ่ม = เมล็ด · กำลังเรียน = ต้นอ่อน · เรียนจบ = ดอกบาน
   - ใช้ความคืบหน้าที่เก็บในเครื่อง (DS.Progress) ไม่ส่งข้อมูลใด ๆ เพิ่ม
   - น้องจุด = ค่าผิดปกติที่ชอบบินออกนอกกรอบ กดแล้วให้เกร็ดสถิติ
   ========================================================== */
(function () {
  'use strict';
  const DS = window.DS, esc = DS.esc;
  // สีดอกตามกลุ่มเนื้อหา (เรียงตามลำดับกลุ่มใน data/lessons.json)
  const COLORS = ['#3b82f6', '#ec4899', '#f59e0b', '#8b5cf6', '#10b981'];
  const LABEL = { todo: 'ยังเป็นเมล็ด', doing: 'ต้นอ่อน (กำลังเรียน)', done: 'ดอกบานแล้ว (เรียนจบ)', soon: 'ยังไม่เปิด' };
  const TIPS = [
    'ฉันคือ “ค่าผิดปกติ” ถ้าข้อมูลต่ำกว่า Q₁ − 1.5×IQR หรือสูงกว่า Q₃ + 1.5×IQR จะนับว่าหลุดกรอบแบบฉัน',
    'IQR = Q₃ − Q₁ คือความกว้างของข้อมูลช่วงกลางประมาณครึ่งหนึ่ง',
    'ถ้าฉันมีค่าสูงมาก ๆ ค่าเฉลี่ยจะถูกดึงตามมา แต่มัธยฐานมักเปลี่ยนน้อยกว่า',
    'เจอฉันแล้วอย่าเพิ่งตัดทิ้งนะ ตรวจก่อนว่าบันทึกผิด หรือเป็นค่าจริงที่น่าสนใจ',
    'พิสัย = ค่ามากที่สุด − ค่าน้อยที่สุด ฉันตัวเดียวก็ทำให้พิสัยกว้างขึ้นได้',
    'ก่อนหามัธยฐาน อย่าลืมเรียงข้อมูลจากน้อยไปมาก'
  ];

  /* ---------- ภาพต้นไม้ในแปลง (SVG) ---------- */
  function plant(st, color) {
    const soil = '<ellipse cx="32" cy="68" rx="25" ry="7" class="g-soil"/>';
    const leaf = (x, y, r) => '<ellipse cx="' + x + '" cy="' + y + '" rx="9" ry="4.5" class="g-leaf" transform="rotate(' + r + ' ' + x + ' ' + y + ')"/>';
    let top = '';
    if (st === 'done') {
      let petals = '';
      for (let i = 0; i < 6; i++) petals += '<ellipse cx="32" cy="11" rx="7.5" ry="11" fill="' + color + '" transform="rotate(' + i * 60 + ' 32 23)"/>';
      top = '<g class="g-sway"><path d="M32 67 C30 52 34 42 32 28" class="g-stem"/>' + leaf(23, 52, 28) + leaf(41, 45, -28) +
        '<g class="g-bloom">' + petals + '<circle cx="32" cy="23" r="8" fill="#fde047" stroke="#ca8a04" stroke-width="1.5"/></g></g>';
    } else if (st === 'doing') {
      top = '<g class="g-sway"><path d="M32 67 C31 60 33 54 32 47" class="g-stem"/>' + leaf(24, 47, 32) + leaf(40, 47, -32) + '</g>';
    } else {
      top = '<ellipse cx="32" cy="63" rx="6" ry="4.5" class="g-seed"/>';
    }
    return '<svg viewBox="0 0 64 78" aria-hidden="true">' + soil + top + '</svg>';
  }

  function render(data) {
    const host = document.getElementById('garden');
    if (!host) return;
    let preview = false, tip = -1;
    // สวนแสดงทีละบท ตามบทที่เลือกบนหน้าแรก
    const mine = () => DS.lessonsOf(data, DS.currentChapter(data));
    const groupIndex = {};
    data.chapters.forEach((c) => data.groups.filter((g) => g.chapter === c.no).forEach((g, i) => { groupIndex[g.id] = i; }));
    const statusOf = (l) => l.status !== 'ready' ? 'soon' : DS.Progress.status(l.no);

    host.innerHTML =
      '<div class="g-box reveal">' +
        '<div class="g-head"><div><h2>สวน<em>ข้อมูล</em>ของฉัน <small id="g-chapter"></small></h2><p id="g-summary" aria-live="polite"></p></div>' +
          '<button class="btn btn-ghost btn-sm" type="button" id="g-preview" aria-pressed="false"></button></div>' +
        '<div class="g-scene">' +
          '<div class="g-sky">' +
            '<span class="g-sun" aria-hidden="true"></span><span class="g-cloud c1" aria-hidden="true"></span><span class="g-cloud c2" aria-hidden="true"></span>' +
            '<button type="button" class="g-dot" id="g-dot" aria-label="น้องจุด กดเพื่อฟังเกร็ดสถิติ"><svg viewBox="0 0 48 40" aria-hidden="true">' +
              '<ellipse class="g-wing w1" cx="11" cy="14" rx="10" ry="6"/><ellipse class="g-wing w2" cx="37" cy="14" rx="10" ry="6"/>' +
              '<circle cx="24" cy="23" r="14" fill="#ec4899" stroke="#fff" stroke-width="2.5"/>' +
              '<circle cx="19" cy="20" r="3.4" fill="#fff"/><circle cx="29" cy="20" r="3.4" fill="#fff"/>' +
              '<circle cx="19.8" cy="20.6" r="1.7" fill="#0f1b3d"/><circle cx="29.8" cy="20.6" r="1.7" fill="#0f1b3d"/>' +
              '<path d="M19 27 q5 5 10 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>' +
              '<span>น้องจุด</span></button>' +
            '<p class="g-bubble" id="g-bubble" role="status"></p>' +
          '</div>' +
          '<ul class="g-beds" id="g-beds"></ul>' +
        '</div>' +
        '<button class="btn btn-ghost btn-sm g-more" type="button" id="g-more" aria-controls="g-beds" hidden></button>' +
        '<div class="g-legend"><span>' + plant('todo') + 'ยังไม่เริ่ม</span><span>' + plant('doing') + 'กำลังเรียน</span><span>' + plant('done', COLORS[1]) + 'เรียนจบ ดอกบาน</span></div>' +
      '</div>';

    const beds = host.querySelector('#g-beds'), summary = host.querySelector('#g-summary'),
      btn = host.querySelector('#g-preview'), bubble = host.querySelector('#g-bubble'), more = host.querySelector('#g-more');
    let showAll = false;
    const FOLD_OVER = 14, SHOWN = 12;   // บทที่มีคาบมาก แสดงทีละ 12 แปลงรอบคาบถัดไป

    function nextLesson() { return mine().find((l) => statusOf(l) === 'doing') || mine().find((l) => statusOf(l) === 'todo'); }

    function paint() {
      let bloom = 0, sprout = 0;
      const list = mine();
      host.querySelector('#g-chapter').textContent = DS.chLabel(data, DS.currentChapter(data));
      beds.dataset.n = list.length;
      beds.innerHTML = list.map((l, i) => {
        const real = statusOf(l), st = preview ? 'done' : real;
        if (real === 'done') bloom++; else if (real === 'doing') sprout++;
        const title = 'คาบที่ ' + l.period + ' · ' + DS.plainTitle(l.title);
        const inner = plant(st, COLORS[(groupIndex[l.group] || 0) % COLORS.length]) + '<b>' + l.period + '</b>';
        const attr = ' class="g-bed is-' + st + '" style="--d:' + (i % 7) + '" title="' + esc(title + ' — ' + LABEL[st]) + '" aria-label="' + esc(title + ' — ' + LABEL[st]) + '"';
        return '<li>' + (st === 'soon' ? '<span role="img"' + attr + '>' + inner + '</span>' : '<a href="' + DS.lessonUrl(l.no) + '"' + attr + '>' + inner + '</a>') + '</li>';
      }).join('');
      // พับสวนของบทใหญ่ (ตอนดูตัวอย่างบานครบให้เห็นทั้งสวน)
      const foldable = list.length > FOLD_OVER, folded = foldable && !showAll && !preview;
      const at = Math.max(0, list.indexOf(nextLesson())), from = Math.min(Math.floor(at / SHOWN) * SHOWN, Math.max(0, list.length - SHOWN));
      Array.from(beds.children).forEach((li, i) => { li.hidden = folded && (i < from || i >= from + SHOWN); });
      more.hidden = !foldable || preview;
      more.textContent = folded ? '▾ ดูสวนทั้ง ' + list.length + ' แปลง' : '▴ พับสวน';
      more.setAttribute('aria-expanded', String(!folded));
      const total = list.length, open = list.some((l) => l.status === 'ready');
      btn.hidden = !open;
      summary.textContent = !open
        ? 'บทนี้ยังไม่เปิดให้เรียน (มี ' + total + ' แปลงรออยู่)'
        : preview
        ? 'นี่คือตัวอย่างตอนบานครบ ' + total + ' ดอก (ไม่ใช่ความก้าวหน้าจริง)'
        : bloom === total ? '🎉 สุดยอด! ดอกไม้บานครบทั้ง ' + total + ' คาบแล้ว'
          : 'บานแล้ว ' + bloom + ' ดอก · ต้นอ่อน ' + sprout + ' ต้น · จากทั้งหมด ' + total + ' แปลง (เรียนจบ 1 คาบ ดอกบาน 1 ดอก)';
      btn.textContent = preview ? '↩️ กลับไปสวนของฉัน' : '👀 ดูตัวอย่างตอนบานครบ';
      btn.setAttribute('aria-pressed', String(preview));
    }

    function hello() {
      const n = nextLesson();
      bubble.textContent = n ? 'สวัสดี! ฉันน้องจุด กดตัวฉันเพื่อฟังเกร็ดสถิติ · แปลงต่อไปที่รอรดน้ำคือคาบที่ ' + n.period
        : !mine().some((l) => l.status === 'ready') ? 'บทนี้กำลังเตรียมแปลงอยู่ กดตัวฉันเพื่อฟังเกร็ดสถิติระหว่างรอได้นะ'
        : mine().some((l) => l.status !== 'ready') ? 'เก่งมาก! เรียนครบคาบที่เปิดแล้ว แปลงที่เหลือกำลังเตรียมอยู่นะ'
        : 'เก่งมาก! สวนบานครบแล้ว กดตัวฉันเพื่อทบทวนเกร็ดสถิติได้นะ';
    }

    btn.addEventListener('click', () => { preview = !preview; paint(); });
    more.addEventListener('click', () => { showAll = !showAll; paint(); });
    host.querySelector('#g-dot').addEventListener('click', () => { tip = (tip + 1) % TIPS.length; bubble.textContent = TIPS[tip]; });
    // กลับมาจากหน้าบทเรียนด้วยปุ่มย้อนกลับ ให้สวนอัปเดตทันที
    window.addEventListener('pageshow', (e) => { if (e.persisted) { paint(); hello(); } });

    document.addEventListener('ds:chapter', () => { preview = false; showAll = false; paint(); hello(); });
    paint(); hello();
  }

  document.addEventListener('ds:ready', (e) => render(e.detail));
})();
