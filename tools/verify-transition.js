/* ตรวจการเปลี่ยนหน้าแบบนุ่มนวล (js/transition.js)
   วิธีใช้: node tools/verify-transition.js */
const fs = require('fs');
const path = require('path');
const T = require('../js/transition.js');
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('ผิด:', m); } };
const root = path.join(__dirname, '..');
const B = 'https://x.test/site/';
const L = (f) => B + 'lessons/lesson-' + f + '.html';

[[L('501'), L('502'), 'next'], [L('502'), L('501'), 'prev'], [L('09'), L('10'), 'next'], [L('14'), L('01'), 'prev'],
 [L('420'), L('501'), ''], [L('501'), L('501') + '#sec-quiz', ''], [L('106'), L('201'), ''],
 [B + 'index.html', L('501'), 'in'], [B, L('01'), 'in'], [L('501'), B + 'index.html?ch=5#path', 'out'],
 [B + 'tools/index.html', L('01'), ''], [L('01'), B + 'tools/index.html', ''], [B + 'index.html', B + 'formula.html', ''],
 [undefined, L('01'), ''], ['ไม่ใช่ลิงก์', L('01'), '']
].forEach(([a, b, want]) => ok(T.direction(a, b) === want, 'ทิศ ' + a + ' → ' + b + ' ได้ ' + T.direction(a, b)));

const here = B + 'index.html';
const ev = { button: 0 };
const go = (link, e) => T.leaves(link, here, e || ev);
ok(go({ href: L('01') }) && go({ href: B + 'test.html?set=pre' }) && go({ href: L('01'), target: '_self' }), 'ลิงก์ภายในเว็บ');
ok(!go({ href: here + '#path' }) && !go({ href: here }), 'ลิงก์ในหน้าเดิม');
ok(!go({ href: 'https://other.test/a.html' }) && !go({ href: 'mailto:a@b.c' }), 'ลิงก์ออกนอกเว็บ');
ok(!go({ href: L('01'), target: '_blank' }) && !go({ href: L('01'), hasDownload: true }), 'แท็บใหม่และดาวน์โหลด');
ok(!go({ href: L('01') }, { button: 0, ctrlKey: true }) && !go({ href: L('01') }, { button: 1 }) && !go({ href: L('01') }, { button: 0, defaultPrevented: true }), 'กดพร้อมปุ่มพิเศษหรือถูกยกเลิก');

let pages = 0;
['', 'tools/', 'lessons/'].forEach((d) => fs.readdirSync(path.join(root, d)).filter((f) => f.endsWith('.html')).forEach((f) => {
  const s = fs.readFileSync(path.join(root, d, f), 'utf8'), base = d ? '../' : '', head = s.slice(0, s.indexOf('</head>'));
  pages++;
  ok(head.includes(base + 'css/transition.css') && head.split(base + 'js/transition.js').length === 2, d + f + ' เรียกใช้ใน <head>');
}));
const css = fs.readFileSync(path.join(root, 'css', 'transition.css'), 'utf8');
ok(css.indexOf('@view-transition') > css.indexOf('prefers-reduced-motion: no-preference'), 'เคารพการตั้งค่าลดการเคลื่อนไหว');
ok((css.match(/\{/g) || []).length === (css.match(/\}/g) || []).length, 'วงเล็บ CSS ครบ');
console.log('ตรวจ ' + n + ' รายการ (' + pages + ' หน้า), ผิด ' + bad);
process.exit(bad ? 1 : 0);
