/* สร้างหน้าชุดข้อสอบฝึก A-Level (set1–set5.html) ให้หน้าตาเหมือนเว็บ DataSense — รัน: node alevel-practice/build-shell.js
   เนื้อหาโจทย์/เฉลยอยู่ใน data-setN.js ส่วนเฉลยละเอียด (วิธีคิด สูตร ขั้นตอน) อยู่ใน rich-setN.js ถ้ามีไฟล์นั้น หน้าจะใช้อัตโนมัติ */
'use strict';
const fs = require('fs'), path = require('path');
const TOTAL = 5;
const CSS = `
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
    .al-ans { background: var(--ok-bg); color: var(--ok); border-radius: 10px; padding: 8px 14px; font-weight: 700; font-size: 1.05rem; }
    .al-flag { background: var(--warn-bg); color: var(--warn-ink); border-radius: 10px; padding: 8px 14px; }
    .al-tbl, .katex-display { overflow-x: auto; overflow-y: hidden; }
    .al-tbl table { border-collapse: collapse; margin: 8px auto; }
    .al-tbl td, .al-tbl th { border: 1px solid var(--border); padding: 4px 12px; text-align: center; }
    .pad { margin: 14px 0 6px; border: 1.5px solid var(--border); border-radius: 14px; overflow: hidden; background: var(--card); }
    .pad-bar { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; padding: 6px 10px; background: rgba(139, 92, 246, .10); font-size: .85rem; }
    .pad-bar b { margin-right: 4px; color: var(--pink-ink); }
    .pad-bar button { font: inherit; font-size: .82rem; padding: 3px 10px; border-radius: 999px; border: 1px solid var(--border); background: var(--card); color: var(--text); cursor: pointer; }
    .pad-bar button.on { border-color: var(--pink-ink); background: rgba(236, 72, 153, .15); color: var(--pink-ink); font-weight: 700; }
    .pad-bar button.sw { width: 22px; height: 22px; padding: 0; border-radius: 50%; border: 2px solid var(--border); }
    .pad-bar button.sw.on { outline: 2px solid var(--pink-ink); outline-offset: 1px; }
    .pad-bar .sp { flex: 1; }
    .pad canvas { display: block; width: 100%; background-color: #fffdf7; touch-action: pan-y; }
    .pad.writing canvas { touch-action: none; cursor: crosshair; }
    .pad canvas.g-grid { background-image: linear-gradient(#e5e1d3 1px, transparent 1px), linear-gradient(90deg, #e5e1d3 1px, transparent 1px); background-size: 5% calc(100% / 6.5); }
    .pad canvas.g-line { background-image: linear-gradient(#cfd9ec 1px, transparent 1px); background-size: 100% calc(100% / 6.5); }
    .sol-box { border-radius: 12px; padding: 10px 14px; margin: 10px 0; line-height: 1.8; border-left: 5px solid; }
    .sol-h { font-family: var(--font-head); font-weight: 700; font-size: .95rem; margin-bottom: 2px; }
    .sol-idea { background: rgba(59, 130, 246, .12); border-color: #3b82f6; } .sol-idea .sol-h { color: #3b82f6; }
    .sol-formula { background: rgba(139, 92, 246, .12); border-color: #8b5cf6; } .sol-formula .sol-h { color: #8b5cf6; }
    .fchips { display: grid; gap: 8px; } .fchip { background: var(--card); border: 1px dashed #8b5cf6; border-radius: 10px; padding: 4px 12px; }
    .fchip > span { font-size: .85rem; color: var(--muted); } .fchip .fm { overflow-x: auto; overflow-y: hidden; }
    .sol-label { font-family: var(--font-head); font-weight: 700; margin: 14px 0 4px; color: var(--pink-ink); }
    ol.sol-steps { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
    ol.sol-steps > li { display: flex; gap: 12px; align-items: flex-start; background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 10px 12px; margin: 0; line-height: 1.8; }
    .sn { flex: none; width: 2em; height: 2em; border-radius: 50%; color: #fff; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; font-family: var(--font-head); }
    .c0 .sn { background: #3b82f6; } .c1 .sn { background: #8b5cf6; } .c2 .sn { background: #ec4899; } .c3 .sn { background: #14b8a6; }
    .c0 .st { color: #3b82f6; } .c1 .st { color: #8b5cf6; } .c2 .st { color: #ec4899; } .c3 .st { color: #14b8a6; }
    .st { font-weight: 700; display: block; margin-bottom: 2px; } ol.sol-steps > li > div { min-width: 0; overflow-x: auto; overflow-y: hidden; }
    .sol-tip { background: rgba(245, 158, 11, .14); border-color: #f59e0b; } .sol-tip .sol-h { color: #f59e0b; }
    .sol-check { background: rgba(20, 184, 166, .12); border-color: #14b8a6; } .sol-check .sol-h { color: #14b8a6; }
    .al-nav { display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin: 28px 0 8px; }
    .al-nav a { padding: 10px 20px; border-radius: 999px; border: 1px solid var(--border); background: var(--card); color: var(--text); text-decoration: none; font-weight: 700; }
    .al-nav a:hover { border-color: var(--pink-ink); color: var(--pink-ink); }
    @media (max-width: 560px) { .al-q { padding: 14px 12px 10px; } ol.ch li { padding: 8px 10px; } .al-bar { position: static; } }
    @media print { .pad-bar, .al-tools, .al-nav { display: none; } .al-q { break-inside: avoid; } }
`;
const SCRIPT = `
    var list = document.getElementById('list');
    var RICHD = window.RICH || {};
    function sw(c, t) { return '<button type="button" class="sw' + (c === '#111' ? ' on' : '') + '" data-act="color" data-c="' + c + '" style="background:' + c + '" title="' + t + '" aria-label="' + t + '"></button>'; }
    function padHtml(n) {
      return '<div class="pad" data-n="' + n + '"><div class="pad-bar"><b>✍️ ที่ทด</b><button type="button" data-act="write">เปิดโหมดเขียน</button>' +
        sw('#111', 'ดำ') + sw('#1d4ed8', 'น้ำเงิน') + sw('#dc2626', 'แดง') + sw('#16a34a', 'เขียว') +
        '<button type="button" data-act="erase">ยางลบ</button><button type="button" data-act="undo">ย้อน</button><button type="button" data-act="bg">ตาราง</button><span class="sp"></span>' +
        '<button type="button" data-act="more">+ ขยาย</button><button type="button" data-act="save">บันทึกภาพ</button><button type="button" data-act="clear">ล้าง</button></div>' +
        '<canvas class="g-grid" aria-label="พื้นที่ทดเลขสำหรับเขียนด้วยปากกา"></canvas></div>';
    }
    function solHtml(it) {
      var rc = RICHD[it.n], h = '';
      var answer = it.choices ? 'ตอบตัวเลือก ' + it.ans + ': ' + it.choices[it.ans - 1] : 'ตอบ ' + (it.fillText || it.fill);
      if (rc) {
        h += '<div class="sol-box sol-idea"><div class="sol-h">💭 วิธีคิด</div><div>' + rc.idea + '</div></div>';
        if (rc.formula && rc.formula.length) h += '<div class="sol-box sol-formula"><div class="sol-h">📐 สูตรที่ใช้</div><div class="fchips">' + rc.formula.map(function (f) { return '<div class="fchip"><span>' + f[0] + '</span><div class="fm">\\\\[' + f[1] + '\\\\]</div></div>'; }).join('') + '</div></div>';
        h += '<div class="sol-label">🪜 ขั้นตอนทีละขั้น</div><ol class="sol-steps">' + rc.steps.map(function (s, i) { return '<li class="c' + (i % 4) + '"><span class="sn">' + (i + 1) + '</span><div><b class="st">' + s[0] + '</b>' + s[1] + '</div></li>'; }).join('') + '</ol>';
        h += '<p class="al-ans">✅ ' + answer + '</p>';
        if (rc.tip) h += '<div class="sol-box sol-tip"><div class="sol-h">💡 ข้อสังเกต / ข้อควรระวัง</div><div>' + rc.tip + '</div></div>';
        if (rc.check) h += '<div class="sol-box sol-check"><div class="sol-h">🔎 ตรวจคำตอบ</div><div>' + rc.check + '</div></div>';
      } else {
        h += '<div class="sol-label">🪜 วิธีทำ</div><ol class="sol-steps">' + it.steps.map(function (s, i) { return '<li class="c' + (i % 4) + '"><span class="sn">' + (i + 1) + '</span><div>' + s + '</div></li>'; }).join('') + '</ol><p class="al-ans">✅ ' + answer + '</p>';
      }
      if (it.flag) h += '<p class="al-flag"><b>ข้อสังเกตถึงครู:</b> ' + it.flag + '</p>';
      return h;
    }
    list.innerHTML = EXAM.map(function (it) {
      var choices = it.choices ? '<ol class="ch" data-n="' + it.n + '">' + it.choices.map(function (c) { return '<li>' + c + '</li>'; }).join('') + '</ol>'
        : '<div class="al-fill">ข้อเติมคำตอบเป็นตัวเลข: คิดบนกระดาษแล้วเปิดเฉลยเพื่อเทียบ</div>';
      return '<section class="al-q" id="q' + it.n + '"><h2><span class="no">' + it.n + '</span><small>' + it.topic + '</small></h2><div class="stem">' + it.q + '</div>' + choices + padHtml(it.n) +
        '<details data-n="' + it.n + '"><summary>ดูเฉลยละเอียด</summary>' + solHtml(it) + '</details></section>';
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
    var SETNO = (/set([0-9]+)[.]html/.exec(location.pathname) || [0, 0])[1];
    list.addEventListener('toggle', function (e) {
      if (e.target.tagName !== 'DETAILS') return;
      var n = e.target.getAttribute('data-n'); mark(n); count();
      // XP: ดูเฉลยหลังเลือกตอบเอง ได้ 2 · ตอบถูกได้ 5 (นับครั้งแรกของแต่ละข้อ เปิดทุกข้อพร้อมกันโดยไม่ได้เลือกไม่นับ)
      if (e.target.open && picks[n] && window.Rewards && window.Rewards.act) window.Rewards.act('al:' + SETNO + ':' + n, picks[n] === byN[n].ans ? 5 : 2, true);
    }, true);
    function setAll(open) { list.querySelectorAll('details').forEach(function (d) { d.open = open; }); }
    document.getElementById('openAll').onclick = function () { setAll(true); };
    document.getElementById('closeAll').onclick = function () { setAll(false); };
    document.getElementById('reset').onclick = function () { picks = {}; setAll(false); EXAM.forEach(function (it) { mark(it.n); }); count(); };
    (function () {
      var fine = window.matchMedia && matchMedia('(pointer:fine)').matches;
      Array.prototype.forEach.call(document.querySelectorAll('.pad'), function (root) {
        var cv = root.querySelector('canvas'), ctx = cv.getContext('2d'), W = 800, H = 260, strokes = [], cur = null, color = '#111', erase = false, writing = false, bgs = ['g-grid', 'g-line', 'g-none'], bgNames = ['ตาราง', 'เส้นบรรทัด', 'ว่าง'], bi = 0;
        function redraw() { ctx.clearRect(0, 0, W, H); strokes.forEach(function (s) { seg(s, s.p[0], [s.p[0][0] + 0.01, s.p[0][1]]); for (var i = 1; i < s.p.length; i++) seg(s, s.p[i - 1], s.p[i]); }); }
        function size() { cv.width = W * 2; cv.height = H * 2; cv.style.aspectRatio = W + ' / ' + H; ctx.setTransform(2, 0, 0, 2, 0, 0); redraw(); }
        function seg(s, a, b) { ctx.globalCompositeOperation = s.e ? 'destination-out' : 'source-over'; ctx.strokeStyle = s.c; ctx.lineWidth = s.e ? 22 : 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
        function pt(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; }
        function setWriting(on) { writing = on; root.classList.toggle('writing', on); var w = root.querySelector('[data-act=write]'); w.classList.toggle('on', on); w.textContent = on ? 'โหมดเขียน: เปิด' : 'เปิดโหมดเขียน'; }
        cv.addEventListener('pointerdown', function (e) { if (!writing) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); cur = { c: color, e: erase, p: [pt(e)] }; strokes.push(cur); seg(cur, cur.p[0], [cur.p[0][0] + 0.01, cur.p[0][1]]); });
        cv.addEventListener('pointermove', function (e) { if (!cur) return; var p = pt(e); seg(cur, cur.p[cur.p.length - 1], p); cur.p.push(p); });
        ['pointerup', 'pointercancel'].forEach(function (ev) { cv.addEventListener(ev, function () { cur = null; }); });
        root.querySelector('.pad-bar').addEventListener('click', function (e) {
          var b = e.target.closest('button'); if (!b) return; var a = b.getAttribute('data-act');
          if (a === 'write') setWriting(!writing);
          else if (a === 'color') { color = b.getAttribute('data-c'); erase = false; root.querySelector('[data-act=erase]').classList.remove('on'); Array.prototype.forEach.call(root.querySelectorAll('.sw'), function (x) { x.classList.toggle('on', x === b); }); if (!writing) setWriting(true); }
          else if (a === 'erase') { erase = !erase; b.classList.toggle('on', erase); if (erase && !writing) setWriting(true); }
          else if (a === 'undo') { strokes.pop(); redraw(); }
          else if (a === 'clear') { strokes = []; redraw(); }
          else if (a === 'more') { H += 200; size(); }
          else if (a === 'bg') { cv.classList.remove(bgs[bi]); bi = (bi + 1) % 3; cv.classList.add(bgs[bi]); b.textContent = bgNames[bi]; }
          else if (a === 'save') { var t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height; var c2 = t.getContext('2d'); c2.fillStyle = '#fffdf7'; c2.fillRect(0, 0, t.width, t.height); c2.drawImage(cv, 0, 0); var l = document.createElement('a'); l.href = t.toDataURL('image/png'); l.download = 'ที่ทด-ข้อ' + root.getAttribute('data-n') + '.png'; l.click(); }
        });
        size(); if (fine) setWriting(true);
      });
    })();
    count();
    (function () { var h = document.getElementById('site-header'), b = document.querySelector('.al-bar'); function fit() { b.style.top = (h && getComputedStyle(h).position === 'sticky' ? h.offsetHeight : 0) + 'px'; } fit(); addEventListener('resize', fit); addEventListener('load', fit); })();
`;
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
  <style>${CSS}  </style>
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
    <div class="al-note"><b>ข้อสอบฝึกที่จัดทำขึ้นใหม่ ไม่ใช่ข้อสอบจริงของ ทปอ.</b> โจทย์ ตัวเลือก และเฉลยเป็นของเว็บ DataSense แตะตัวเลือกเพื่อทำเครื่องหมายคำตอบของตัวเอง ทดเลขในช่อง "ที่ทด" ด้วยปากกา นิ้ว หรือเมาส์ แล้วกด "ดูเฉลยละเอียด" เพื่อเทียบ (ระบบไม่บันทึกคะแนนและลายมือ)</div>
    <div class="al-tools">
      <div class="al-jump" id="jump" aria-label="ไปยังข้อ"></div>
      <div class="al-bar"><button type="button" id="openAll">เปิดเฉลยทุกข้อ</button><button type="button" id="closeAll">ซ่อนเฉลยทุกข้อ</button><button type="button" id="reset">ล้างคำตอบของฉัน</button><span class="cnt" id="cnt"></span></div>
    </div>
    <div id="list"></div>
    <nav class="al-nav" aria-label="เปลี่ยนชุด">${n > 1 ? '<a href="set' + (n - 1) + '.html">← ชุดที่ ' + (n - 1) + '</a>' : '<span></span>'}<a href="../assessment.html#alevel">กลับหน้าทดสอบ</a>${n < TOTAL ? '<a href="set' + (n + 1) + '.html">ชุดที่ ' + (n + 1) + ' →</a>' : '<span></span>'}</nav>
  </div></main>
  <footer id="site-footer"></footer>
  <script src="data-set${n}.js"></script>
${fs.existsSync(path.join(__dirname, 'rich-set' + n + '.js')) ? '  <script src="rich-set' + n + '.js"></script>\n' : ''}  <script src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/contrib/auto-render.min.js"></script>
  <script src="../js/config.js"></script>
  <script src="../js/app.js"></script>
  <script src="../js/auth.js"></script>
  <script src="../js/sync.js"></script>
  <script src="../js/tracker.js"></script>
  <script src="../js/rewards.js"></script>
  <script>${SCRIPT}  </script>
</body>
</html>
`;
for (let n = 1; n <= TOTAL; n++) fs.writeFileSync(path.join(__dirname, 'set' + n + '.html'), tpl(n));
console.log('เขียน set1–set' + TOTAL + '.html แล้ว');
