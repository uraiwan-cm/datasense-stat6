/* หน้าสรุปสูตร: เลือกแสดงทีละบทหรือทุกบท
   บทเริ่มต้น = ที่ระบุท้ายลิงก์ (#ch4, #all) · ถ้าไม่ระบุ = บทที่เลือกไว้ล่าสุดในหน้าแรก */
(function () {
  'use strict';
  document.addEventListener('ds:ready', function () {
    const main = document.getElementById('main');
    const tabs = Array.from(main.querySelectorAll('.ch-tab'));
    const secs = Array.from(main.querySelectorAll('.f-chapter'));
    const keys = tabs.map((b) => b.dataset.ch);
    // สูตรที่ยังกว้างกว่าการ์ด (จอแคบ) ย่อตัวอักษรลงให้พอดี ถ้าย่อสุดแล้วยังไม่พอจึงเลื่อนดูได้
    function fit() {
      main.querySelectorAll('.f-chapter:not([hidden]) .f-card .tex').forEach((box) => {
        box.style.fontSize = '';
        const over = box.scrollWidth / box.clientWidth;
        if (over > 1) box.style.fontSize = Math.max(0.72, Math.floor(98 / over) / 100) + 'em';
      });
    }
    function show(key) {
      secs.forEach((s) => { s.hidden = key !== 'all' && s.dataset.ch !== key; });
      tabs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ch === key)));
      fit();
    }
    let timer = 0;
    window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(fit, 150); });
    window.addEventListener('load', () => setTimeout(fit, 0));
    if (document.fonts) document.fonts.ready.then(fit);
    const fromHash = () => { const m = /^#(?:ch([1-5])|(all))$/.exec(location.hash); return m ? m[1] || m[2] : ''; };
    const saved = String(DS.Store.get('chapter', 3));
    show(fromHash() || (keys.includes(saved) ? saved : '3'));
    tabs.forEach((b) => b.addEventListener('click', () => {
      const key = b.dataset.ch;
      history.replaceState(null, '', key === 'all' ? '#all' : '#ch' + key);
      show(key);
    }));
    window.addEventListener('hashchange', () => { if (fromHash()) show(fromHash()); });
    DS.renderMath(main);
    fit();
    if (document.fonts) document.fonts.ready.then(fit);
  });
})();
