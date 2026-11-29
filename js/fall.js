/* ==========================================================
   fall.js — ของตกลงมาตามฤดูกาล (หน้าแรก)
   - 25 พ.ย.–31 ม.ค. หิมะ · 7–15 ก.พ. หัวใจ · 7–14 มี.ค. เลขพาย · 6–17 เม.ย. หยดน้ำ
     ช่วงอื่นเป็นสัญลักษณ์ทางสถิติ
   - 25 พ.ย.–5 ม.ค. มีไฟคริสต์มาสห้อยใต้เมนู (ปุ่มเดียวกันปิด/เปิดพร้อมของตกลงมา)
   - ไม่บังการกดปุ่ม · มีปุ่มปิด/เปิด จำค่าไว้ในเครื่อง
   - เครื่องที่ตั้ง "ลดการเคลื่อนไหว" จะไม่แสดง
   ========================================================== */
(function (root) {
  'use strict';

  const THEMES = {
    snow: { name: 'หิมะ', icon: '❄️', items: ['❄', '❅', '❆', '•'] },
    love: { name: 'หัวใจ', icon: '💗', items: ['💗', '💕', '🩷'] },
    pi: { name: 'เลขพาย', icon: 'π', items: ['π', '3', '1', '4', 'π'] },
    water: { name: 'หยดน้ำ', icon: '💧', items: ['💧', '💦', '💧', '🌼'] },
    stats: { name: 'สัญลักษณ์สถิติ', icon: '📊', items: ['Σ', 'x̄', 'μ', 'σ', 'π', '%'] }
  };
  // [เดือน*100+วัน เริ่ม, สิ้นสุด, ธีม] — ช่วงข้ามปีเขียนแยกสองแถว
  const RANGES = [[1125, 1231, 'snow'], [101, 131, 'snow'], [207, 215, 'love'], [307, 314, 'pi'], [406, 417, 'water']];
  function themeFor(date) {
    const md = (date.getMonth() + 1) * 100 + date.getDate();
    const hit = RANGES.find((r) => md >= r[0] && md <= r[1]);
    return hit ? hit[2] : 'stats';
  }

  // ไฟคริสต์มาส: 25 พ.ย. ถึง 5 ม.ค. (คลุมช่วงปีใหม่)
  function lightsFor(date) {
    const md = (date.getMonth() + 1) * 100 + date.getDate();
    return md >= 1125 || md <= 105;
  }

  if (typeof module !== 'undefined' && module.exports) { module.exports = { themeFor, lightsFor, THEMES }; return; }

  const DS = root.DS;
  if (!DS || !root.matchMedia || root.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const key = themeFor(new Date()), theme = THEMES[key];
  const festive = lightsFor(new Date()), label = theme.name + (festive ? 'และไฟคริสต์มาส' : 'ตกลงมา');
  let layer = null, lights = null;
  const rand = (a, b) => a + Math.random() * (b - a);

  function start() {
    layer = document.createElement('div');
    layer.className = 'fall-layer fall-' + key;
    layer.setAttribute('aria-hidden', 'true');
    const count = root.innerWidth < 600 ? 14 : 28;
    for (let i = 0; i < count; i++) {
      const drop = document.createElement('span'), inner = document.createElement('i');
      const time = rand(9, 18);
      drop.style.cssText = 'left:' + ((i + Math.random()) * 100 / count).toFixed(2) + '%;animation-duration:' + time.toFixed(1) + 's;animation-delay:-' + rand(0, time).toFixed(1) + 's';
      inner.style.cssText = 'font-size:' + rand(12, 24).toFixed(0) + 'px;opacity:' + rand(.45, .85).toFixed(2) + ';animation-duration:' + rand(2.5, 5).toFixed(1) + 's';
      inner.textContent = theme.items[i % theme.items.length];
      drop.appendChild(inner);
      layer.appendChild(drop);
    }
    document.body.appendChild(layer);
    hang();
  }
  // แขวนไว้ในแถบเมนู จึงอยู่ใต้เมนูเสมอแม้เลื่อนหน้าจอ
  function hang() {
    const header = document.getElementById('site-header');
    if (!festive || !header) return;
    lights = document.createElement('div');
    lights.className = 'xmas-lights';
    lights.setAttribute('aria-hidden', 'true');
    const count = Math.max(8, Math.min(48, Math.round(root.innerWidth / 44)));
    for (let i = 0; i < count; i++) lights.appendChild(document.createElement('span')).appendChild(document.createElement('i'));
    header.appendChild(lights);
  }
  function stop() {
    if (layer) { layer.remove(); layer = null; }
    if (lights) { lights.remove(); lights = null; }
  }

  document.addEventListener('ds:ready', () => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fall-btn';
    const paint = () => {
      btn.textContent = theme.icon;
      btn.setAttribute('aria-pressed', String(!!layer));
      btn.title = (layer ? 'ปิด' : 'เปิด') + label;
      btn.setAttribute('aria-label', btn.title);
    };
    if (DS.Store.get('fall', true)) start();
    btn.addEventListener('click', () => {
      if (layer) stop(); else start();
      DS.Store.set('fall', !!layer);
      paint();
      DS.toast((layer ? 'เปิด' : 'ปิด') + theme.name + (festive ? 'และไฟคริสต์มาส' : '') + 'แล้ว');
    });
    paint();
    document.body.appendChild(btn);
  });
})(typeof window !== 'undefined' ? window : this);
