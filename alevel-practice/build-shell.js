/* สร้างหน้าชุดข้อสอบฝึก A-Level (set1–set5.html) ให้หน้าตาเหมือนเว็บ DataSense — รัน: node alevel-practice/build-shell.js
   เนื้อหาโจทย์/เฉลยอยู่ใน data-setN.js ไม่ถูกแตะต้อง */
'use strict';
const fs = require('fs'), path = require('path');
const TOTAL = 5;
const tpl = (n) => `<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>ข้อสอบฝึกแนว A-Level คณิตศาสตร์ประยุกต์ 1 ชุดที่ ${n} | DataSense</title>
  <link rel="icon" type="image/png" href="../assets/favicon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@400;500;700&family=Prompt:wght@500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css">
  <link rel="stylesheet" href="../css/style.css">
  <link rel="stylesheet" href="../css/effects.css">
  <link rel="stylesheet" href="../css/tools.css">
  <script>
    try { var t = JSON.parse(localStorage.getItem('ds6.theme')); if (!t && matchMedia('(prefers-color-scheme: dark)').matches) t = 'dark'; document.documentElement.setAttribute('data-theme', t || 'light'); } catch (e) {}
  </script>
  <style>
    .al-info { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0 0; padding: 0; list-style: none; }
    .al-info li { background: rgba(236, 72, 153, .12); color: var(--pink-ink); border-radius: 999px; padding: 4px 14px; font-size: .88rem; font-weight: 700; }
    .al-note { background: var(--warn-bg); color: var(--warn-ink); border-radius: 12px; padding: 12px 16px; margin: 0 0 18px; font-size: .95rem; }
    .al-tools { margin-bottom: 4px; }
    .al-jump { display: flex; flex-wrap: wrap; gap: 6px; }
    .al-jump a { min-width: 2.2em; text-align: center; padding: 3px 6px; border-radius: 8px; border: 1px solid var(--border); background: var(--card); color: var(--text); text-decoration: none; font-size: .85rem; font-weight: 700; }
    .al-jump a.fill { border-style: dashed; }
    .al-jump a.seen { background: var(--ok-bg); color: var(--ok); border-color: transparent; }
    .al-bar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 10px; padding: 8px 0; position: sticky; top: 56px; z-index: 20; background: var(--bg, var(--card)); border-bottom: 1px solid var(--border); }
    .al-bar button { font: inherit; font-size: .9rem; padding: 6px 16px; border-radius: 999px; border: 1px solid var(--border); background: var(--card); color: var(--text); cursor: pointer; }
    .al-bar button:hover { border-color: var(--pink-ink); color: var(--pink-ink); }
    .al-bar .cnt { margin-left: auto; font-size: .9rem; color: var(--muted); }
    .al-q { background: var(--card); border: 1px solid var(--border); border-radius: var(--radius); padding: 18px 20px 14px; margin: 16px 0; scroll-margin-top: 120px; box-shadow: var(--shadow, none); }
    .al-q h2 { font-size: 1.05rem; display: flex; gap: 12px; align-items: center; margin: 0 0 10px; }
    .al-q h2 .no { flex: none; min-width: 2.4em; height: 2.4em; display: inline-flex; align-items: center; justify-content: center; border-radius: 999px; padding: 0 6px; font-family: var(--font-head); font-weight: 700; color: #fff; background: linear-gradient(135deg, #ec4899, #8b5cf6); }
    .al-q h2 small { font-family: var(--font-body); font-weight: 600; color: var(--muted); font-size: .8rem; background: var(--border); border-radius: 999px; padding: 2px 10px; }
    .al-q .stem { line-height: 1.8; }
    ol.ch { list-style: none; padding: 0; margin: 12px 0 4px; display: grid; gap: 8px; counter-reset: c; }
    ol.ch li { counter-increment: c; display: flex; gap: 12px; align-items: center; border: 1.5px solid var(--border); border-radius: 12px; padding: 8px 14px; cursor: pointer; transition: border-color .15s, background .15s; }
    ol.ch li::before { content: counter(c); flex: none; width: 1.9em; height: 1.9em; border-radius: 50%; border: 1.5px solid var(--border); display: inline-flex; align-items: center; justify-content: center; font-weight: 700; font-size: .85rem; color: var(--muted); }
    ol.ch li:hover { border-color: var(--pink-ink); }
    ol.ch li.pick { border-color: var(--pink-ink); background: rgba(236, 72, 153, .08); }
    ol.ch li.pick::before { background: var(--pink-ink); border-color: var(--pink-ink); color: var(--card); }
    ol.ch li.right { border-color: var(--ok); background: var(--ok-bg); }
    ol.ch li.right::before { content: "✓"; background: var(--ok); border-color: var(--ok); color: var(--card); }
    ol.ch li.wrong { border-color: #dc2626; background: rgba(220, 38, 38, .1); }
    ol.ch li.wrong::before { content: "✗"; background: #dc2626; border-color: #dc2626; color: #fff; }
    .al-fill { margin: 12px 0 4px; padding: 10px 14px; border: 1.5px dashed var(--border); border-radius: 12px; color: var(--muted); font-size: .92rem; }
    .al-q img { display: block; margin: 10px auto; background: #fff; border-radius: 8px; padding: 6px; width: 100%; max-width: 640px; }
    .al-q img.small { max-width: 360px; }
    details { margin-top: 10px; border-top: 1px dashed var(--border); padding-top: 4px; }
    summary { cursor: pointer; font-weight: 700; color: var(--pink-ink); padding: 8px 0; }
    .al-steps { padding-left: 1.4em; } .al-steps li { margin: 8px 0; line-height: 1.8; }
    .al-ans { background: var(--ok-bg); color: var(--ok); border-radius: 10px; padding: 8px 14px; font-weight: 700; }
    .al-flag { background: var(--warn-bg); color: var(--warn-ink); border-radius: 10px; padding: 8px 14px; }
    .al-tbl, .katex-display { overflow-x: auto; overflow-y: hidden; }
    .al-tbl table { border-collapse: collapse; margin: 8px auto; }
    .al-tbl td, .al-tbl th { border: 1px solid var(--border); padding: 4px 12px; text-align: center; }
    .al-nav { display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin: 28px 0 8px; }
    .al-nav a { padding: 10px 20px; border-radius: 999px; border: 1px solid var(--border); background: var(--card); color: var(--text); text-decoration: none; font-weight: 700; }
    .al-nav a:hover { border-color: var(--pink-ink); color: var(--pink-ink); }
    @media (max-width: 560px) { .al-q { padding: 14px 12px 10px; } ol.ch li { padding: 8px 10px; } .al-bar { position: static; } }
  </style>
</head>
<body data-page="assess" data-base="../">
  <a class="skip-link" href="#main">ข้ามไปเนื้อหา</a>
  <header id="site-header"></header>
  <div class="page-hero"><div class="container">
    <div class="crumbs"><a href="../index.html">หน้าแรก</a> › <a href="../assessment.html#alevel">ทดสอบและประเมิน</a> › ชุดที่ ${n}</div>
    <h1>ข้อสอบฝึกแนว A-Level ชุดที่ ${n}</h1>
    <p>คณิตศาสตร์ประยุกต์ 1 · ลองทำเองก่อน แล้วจึงเปิดเฉลยละเอียดทีละข้อ</p>
    <ul class="al-info"><li>30 ข้อ</li><li>ข้อ 1–25 เลือกตอบ</li><li>ข้อ 26–30 เติมตัวเลข</li></ul>
  </div></div>
  <main id="main" class="tool-main"><div class="container" style="max-width:860px">
    <div class="al-note"><b>ข้อสอบฝึกที่จัดทำขึ้นใหม่ ไม่ใช่ข้อสอบจริงของ ทปอ.</b> โจทย์ ตัวเลือก และเฉลยเป็นของเว็บ DataSense แตะตัวเลือกเพื่อทำเครื่องหมายคำตอบของตัวเอง แล้วกด "ดูเฉลยละเอียด" เพื่อเทียบ (ระบบไม่บันทึกคะแนน)</div>
    <div class="al-tools">
      <div class="al-jump" id="jump" aria-label="ไปยังข้อ"></div>
      <div class="al-bar"><button type="button" id="openAll">เปิดเฉลยทุกข้อ</button><button type="button" id="closeAll">ซ่อนเฉลยทุกข้อ</button><button type="button" id="reset">ล้างคำตอบของฉัน</button><span class="cnt" id="cnt"></span></div>
    </div>
    <div id="list"></div>
    <nav class="al-nav" aria-label="เปลี่ยนชุด">${n > 1 ? '<a href="set' + (n - 1) + '.html">← ชุดที่ ' + (n - 1) + '</a>' : '<span></span>'}<a href="../assessment.html#alevel">กลับหน้าทดสอบ</a>${n < TOTAL ? '<a href="set' + (n + 1) + '.html">ชุดที่ ' + (n + 1) + ' →</a>' : '<span></span>'}</nav>
  </div></main>
  <footer id="site-footer"></footer>
  <script src="data-set${n}.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/contrib/auto-render.min.js"></script>
  <script src="../js/config.js"></script>
  <script src="../js/app.js"></script>
  <script src="../js/auth.js"></script>
  <script src="../js/sync.js"></script>
  <script src="../js/tracker.js"></script>
  <script src="../js/rewards.js"></script>
  <script>
    var list = document.getElementById('list');
    list.innerHTML = EXAM.map(function (it) {
      var choices = it.choices ? '<ol class="ch" data-n="' + it.n + '">' + it.choices.map(function (c) { return '<li>' + c + '</li>'; }).join('') + '</ol>'
        : '<div class="al-fill">ข้อเติมคำตอบเป็นตัวเลข: คิดบนกระดาษแล้วเปิดเฉลยเพื่อเทียบ</div>';
      var answer = it.choices ? 'ตอบตัวเลือก ' + it.ans + ': ' + it.choices[it.ans - 1] : 'ตอบ ' + (it.fillText || it.fill);
      return '<section class="al-q" id="q' + it.n + '"><h2><span class="no">' + it.n + '</span><small>' + it.topic + '</small></h2><div class="stem">' + it.q + '</div>' + choices +
        '<details data-n="' + it.n + '"><summary>ดูเฉลยละเอียด</summary><ol class="al-steps">' + it.steps.map(function (s) { return '<li>' + s + '</li>'; }).join('') +
        '</ol><p class="al-ans">' + answer + '</p>' + (it.flag ? '<p class="al-flag"><b>ข้อสังเกตถึงครู:</b> ' + it.flag + '</p>' : '') + '</details></section>';
    }).join('');
    document.getElementById('jump').innerHTML = EXAM.map(function (it) { return '<a href="#q' + it.n + '" id="j' + it.n + '"' + (it.choices ? '' : ' class="fill" title="ข้อเติมตัวเลข"') + '>' + it.n + '</a>'; }).join('');
    function math() { if (window.renderMathInElement) renderMathInElement(list, { delimiters: [{ left: '\\\\[', right: '\\\\]', display: true }, { left: '\\\\(', right: '\\\\)', display: false }], throwOnError: false }); }
    math();
    var byN = {}; EXAM.forEach(function (it) { byN[it.n] = it; });
    var picks = {};
    function mark(n) {
      var it = byN[n], ol = list.querySelector('ol.ch[data-n="' + n + '"]'); if (!ol) return;
      var open = list.querySelector('details[data-n="' + n + '"]').open;
      Array.prototype.forEach.call(ol.children, function (li, i) {
        li.className = '';
        if (picks[n] === i + 1) li.classList.add('pick');
        if (open) { if (i + 1 === it.ans) li.classList.add('right'); else if (picks[n] === i + 1) li.classList.add('wrong'); }
      });
    }
    function count() {
      var d = list.querySelectorAll('details[open]').length;
      document.getElementById('cnt').textContent = 'เปิดเฉลยแล้ว ' + d + '/' + EXAM.length + ' ข้อ';
      EXAM.forEach(function (it) { document.getElementById('j' + it.n).classList.toggle('seen', list.querySelector('details[data-n="' + it.n + '"]').open); });
    }
    list.addEventListener('click', function (e) {
      var li = e.target.closest('ol.ch > li'); if (!li) return;
      var ol = li.parentNode, n = ol.getAttribute('data-n'), i = Array.prototype.indexOf.call(ol.children, li) + 1;
      picks[n] = picks[n] === i ? 0 : i; mark(n);
    });
    list.addEventListener('toggle', function (e) { if (e.target.tagName === 'DETAILS') { mark(e.target.getAttribute('data-n')); count(); } }, true);
    function setAll(open) { list.querySelectorAll('details').forEach(function (d) { d.open = open; }); }
    document.getElementById('openAll').onclick = function () { setAll(true); };
    document.getElementById('closeAll').onclick = function () { setAll(false); };
    document.getElementById('reset').onclick = function () { picks = {}; setAll(false); EXAM.forEach(function (it) { mark(it.n); }); count(); };
    count();
    (function () { var h = document.getElementById('site-header'), b = document.querySelector('.al-bar'); function fit() { b.style.top = (h && getComputedStyle(h).position === 'sticky' ? h.offsetHeight : 0) + 'px'; } fit(); addEventListener('resize', fit); addEventListener('load', fit); })();
  </script>
</body>
</html>
`;
for (let n = 1; n <= TOTAL; n++) fs.writeFileSync(path.join(__dirname, 'set' + n + '.html'), tpl(n));
console.log('เขียน set1–set' + TOTAL + '.html แล้ว');
