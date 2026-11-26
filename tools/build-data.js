/* สร้าง data/lessons.js จาก data/lessons.json
   ใช้เป็นตัวสำรอง เพื่อให้เปิดไฟล์ index.html ตรง ๆ (file://) ได้ โดยไม่ต้องมีเว็บเซิร์ฟเวอร์
   วิธีใช้: node tools/build-data.js   (รันทุกครั้งหลังแก้ lessons.json) */
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..', 'data');
const json = JSON.parse(fs.readFileSync(path.join(dir, 'lessons.json'), 'utf8'));   // ตรวจว่า JSON ถูกต้องด้วย
fs.writeFileSync(path.join(dir, 'lessons.js'),
  '/* ไฟล์นี้สร้างอัตโนมัติจาก lessons.json — อย่าแก้ตรงนี้ (รัน node tools/build-data.js) */\nwindow.__LESSONS__ = ' + JSON.stringify(json) + ';\n');
console.log('สร้าง data/lessons.js เรียบร้อย (' + json.lessons.length + ' คาบ)');

// แบบทดสอบก่อน/หลังเรียน → data/pretest.js (สำรองสำหรับ file://)
const pre = JSON.parse(fs.readFileSync(path.join(dir, 'pretest.json'), 'utf8'));
fs.writeFileSync(path.join(dir, 'pretest.js'),
  '/* ไฟล์นี้สร้างอัตโนมัติจาก pretest.json — อย่าแก้ตรงนี้ (รัน node tools/build-data.js) */\nwindow.__PRETEST__ = ' + JSON.stringify(pre) + ';\n');
console.log('สร้าง data/pretest.js เรียบร้อย (' + pre.items.length + ' ข้อ)');
