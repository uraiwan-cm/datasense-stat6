/* ==========================================================
   hero.js — ภาพใหญ่หน้าแรกแบบลากเล่นได้ 3 เรื่อง
   - อนุกรม (ภาคเรียนที่ 1 บทที่ 1) · แคลคูลัส (ภาคเรียนที่ 1 บทที่ 2) · สถิติ (ภาคเรียนที่ 2)
   - เปลี่ยนตามบท/ภาคเรียนที่เลือกบนหน้าแรก และกดสลับเองได้
   - ปรับค่าได้ด้วยแถบเลื่อน (ใช้แป้นพิมพ์ได้) หรือแตะลากบนกราฟ
   - ไม่ใช้ไลบรารีภายนอก ไม่เก็บและไม่ส่งข้อมูลใด ๆ
   ========================================================== */
(function (root) {
  'use strict';

  const f2 = (v) => String(Math.round(v * 100) / 100);
  const line = (x1, y1, x2, y2, cls) => '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" class="' + cls + '"/>';
  const text = (x, y, s, cls, anchor) => '<text x="' + x + '" y="' + y + '" class="' + (cls || 'hp-tick') + '" text-anchor="' + (anchor || 'middle') + '">' + s + '</text>';

  /* ---------- อนุกรมเรขาคณิต 1/2 + 1/4 + 1/8 + … ---------- */
  const series = {
    key: 'series', tab: '🔢 อนุกรม', min: 1, max: 10, step: 1, start: 3,
    control: 'จำนวนพจน์ที่บวก',
    value: (n) => { const d = Math.pow(2, n); return { sum: (d - 1) / d, num: d - 1, den: d }; },
    read(n) { const v = this.value(n); return 'บวก <b>' + n + '</b> พจน์ ได้ผลบวก <b>' + v.num + '/' + v.den + '</b> ≈ ' + v.sum.toFixed(4); },
    note: '½ + ¼ + ⅛ + … ยิ่งบวกมาก ยิ่งเข้าใกล้ 1 แต่ไม่เกิน 1',
    draw(n) {
      let s = line(38, 20, 38, 230, 'hp-axis') + line(38, 230, 410, 230, 'hp-axis') + line(38, 50, 410, 50, 'hp-goal') +
        text(28, 54, '1') + text(28, 144, '½') + text(28, 234, '0');
      for (let i = 1; i <= 10; i++) {
        const h = 180 * this.value(i).sum, x = 48 + (i - 1) * 36;
        s += '<rect x="' + x + '" y="' + (230 - h) + '" width="26" height="' + h + '" rx="5" class="' + (i === n ? 'hp-bar now' : i < n ? 'hp-bar' : 'hp-bar off') + '"/>' + text(x + 13, 250, i);
      }
      return s + text(224, 276, 'จำนวนพจน์ n');
    },
    fromX: (x) => (x - 61) / 36 + 1
  };

  /* ---------- ความชันเส้นสัมผัสของ y = x² ---------- */
  const X = (x) => 220 + x * 62, Y = (y) => 232 - y * 30;
  const calculus = {
    key: 'calculus', tab: '📈 แคลคูลัส', min: -2.5, max: 2.5, step: 0.25, start: 1,
    control: 'ตำแหน่ง x ของจุด',
    value: (a) => ({ y: a * a, slope: 2 * a }),
    read(a) { const v = this.value(a); return 'ที่ x = <b>' + f2(a) + '</b> เส้นสัมผัสมีความชัน <b>' + f2(v.slope) + '</b>'; },
    note: 'y = x² มีอนุพันธ์ 2x ลองเลื่อนจุดไปที่ x = 0 แล้วดูเส้นสัมผัส',
    draw(a) {
      let s = line(30, Y(0), 410, Y(0), 'hp-axis') + line(X(0), 14, X(0), 262, 'hp-axis');
      for (let i = -2; i <= 2; i++) if (i) s += text(X(i), Y(0) + 18, i);
      let d = '';
      for (let i = 0; i <= 108; i++) { const x = -2.7 + i * 0.05; d += (i ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(x * x).toFixed(1); }
      const v = this.value(a), at = (x) => v.y + v.slope * (x - a);
      s += '<path d="' + d + '" class="hp-curve"/>';
      s += '<g clip-path="url(#hp-clip)">' + line(X(a - 3), Y(at(a - 3)), X(a + 3), Y(at(a + 3)), 'hp-tangent') + '</g>';
      return s + '<circle cx="' + X(a) + '" cy="' + Y(v.y) + '" r="8" class="hp-point"/>' + text(40, 30, 'y = x²', 'hp-label', 'start');
    },
    fromX: (x) => (x - 220) / 62
  };

  /* ---------- ค่าผิดปกติกับค่าเฉลี่ยและมัธยฐาน ---------- */
  const BASE_DATA = [4, 5, 6, 7, 8];
  const DX = (v) => 30 + v * 12.4;
  const stats = {
    key: 'stats', tab: '📊 สถิติ', min: 9, max: 30, step: 1, start: 9,
    control: 'ค่าของข้อมูลจุดสีชมพู',
    value(v) { const a = BASE_DATA.concat(v).sort((p, q) => p - q); return { mean: a.reduce((p, q) => p + q, 0) / a.length, median: (a[2] + a[3]) / 2 }; },
    read(v) { const r = this.value(v); return 'ค่าเฉลี่ย <b class="hp-c-mean">' + r.mean.toFixed(2) + '</b> · มัธยฐาน <b class="hp-c-med">' + r.median.toFixed(2) + '</b>'; },
    note: 'ข้อมูล 4, 5, 6, 7, 8 และอีก 1 ค่า ลากให้ไกลออกไป ค่ากลางตัวไหนขยับตาม',
    draw(v) {
      const r = this.value(v);
      let s = line(24, 200, 416, 200, 'hp-axis');
      for (let i = 0; i <= 30; i += 5) s += line(DX(i), 200, DX(i), 206, 'hp-axis') + text(DX(i), 224, i);
      BASE_DATA.forEach((d) => { s += '<circle cx="' + DX(d) + '" cy="184" r="6" class="hp-dot"/>'; });
      s += line(DX(r.median), 92, DX(r.median), 200, 'hp-median') + line(DX(r.mean), 58, DX(r.mean), 200, 'hp-mean');
      s += text(DX(r.median), 84, 'มัธยฐาน', 'hp-label hp-c-med', 'end') + text(DX(r.mean), 50, 'ค่าเฉลี่ย', 'hp-label hp-c-mean', 'start');
      return s + '<circle cx="' + DX(v) + '" cy="' + (v === 9 ? 184 : 176) + '" r="10" class="hp-point"/>' + text(220, 264, 'ลากจุดสีชมพูไปทางขวา');
    },
    fromX: (x) => (x - 30) / 12.4
  };

  const DEMOS = [series, calculus, stats];
  const demoForChapter = (ch) => ch === 4 ? 'series' : ch === 5 ? 'calculus' : 'stats';
  // ปัดค่าที่ได้จากการลากให้ตรงขั้นของแถบเลื่อน
  const snap = (d, v) => Math.min(d.max, Math.max(d.min, Math.round((v - d.min) / d.step) * d.step + d.min));

  if (typeof module !== 'undefined' && module.exports) { module.exports = { DEMOS, demoForChapter, snap }; return; }

  const DS = root.DS;
  function init(data) {
    const host = document.getElementById('hero-play');
    if (!host || !DS) return;
    const values = {};
    let cur;
    host.innerHTML =
      '<div class="hp-tabs" role="group" aria-label="เลือกเรื่องที่จะลองเล่น">' + DEMOS.map((d) => '<button type="button" class="hp-tab" data-demo="' + d.key + '">' + d.tab + '</button>').join('') + '</div>' +
      '<svg class="hp-svg" viewBox="0 0 440 284" role="img" aria-labelledby="hp-read"><defs><clipPath id="hp-clip"><rect x="30" y="14" width="380" height="248"/></clipPath></defs><g id="hp-art"></g></svg>' +
      '<p class="hp-read" id="hp-read"></p>' +
      '<input type="range" class="hp-range" id="hp-range">' +
      '<figcaption class="hp-note" id="hp-note"></figcaption>';
    const art = host.querySelector('#hp-art'), svg = host.querySelector('.hp-svg'), range = host.querySelector('#hp-range'),
      read = host.querySelector('#hp-read'), note = host.querySelector('#hp-note');

    function paint() {
      const v = values[cur.key];
      art.innerHTML = cur.draw(v);
      read.innerHTML = cur.read(v);
      range.value = v;
      range.setAttribute('aria-valuetext', read.textContent);
    }
    function show(key) {
      cur = DEMOS.find((d) => d.key === key) || DEMOS[2];
      if (values[cur.key] === undefined) values[cur.key] = cur.start;
      range.min = cur.min; range.max = cur.max; range.step = cur.step;
      range.setAttribute('aria-label', cur.control);
      note.textContent = cur.note;
      host.querySelectorAll('.hp-tab').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.demo === cur.key)));
      paint();
    }
    const set = (v) => { values[cur.key] = snap(cur, v); paint(); };

    host.querySelector('.hp-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-demo]'); if (b) show(b.dataset.demo); });
    range.addEventListener('input', () => set(Number(range.value)));
    let dragging = false;
    const drag = (e) => {
      const m = svg.getScreenCTM();
      if (m) set(cur.fromX((e.clientX - m.e) / m.a));
    };
    svg.addEventListener('pointerdown', (e) => { dragging = true; try { svg.setPointerCapture(e.pointerId); } catch (err) { /* ไม่เป็นไร */ } drag(e); });
    svg.addEventListener('pointermove', (e) => { if (dragging) drag(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => svg.addEventListener(n, () => { dragging = false; }));

    document.addEventListener('ds:chapter', () => show(demoForChapter(DS.currentChapter(data))));
    show(demoForChapter(DS.currentChapter(data)));
  }
  document.addEventListener('ds:ready', (e) => init(e.detail));
})(typeof window !== 'undefined' ? window : this);
