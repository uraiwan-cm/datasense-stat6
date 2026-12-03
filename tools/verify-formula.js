/* ตรวจหน้าสรุปสูตร (formula.html): ครบทุกบท ป้ายคาบถูกต้อง และโครงสร้างสูตรสมบูรณ์
   วิธีใช้: node tools/verify-formula.js */
const fs = require('fs');
const path = require('path');
const data = require('../data/lessons.json');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('ผิด:', m); } };
const html = read('formula.html');
const secs = [...html.matchAll(/<section class="f-chapter" id="ch(\d)" data-ch="(\d)">([\s\S]*?)<\/section>/g)];
const tabs = [...html.matchAll(/class="ch-tab" type="button" data-ch="(\w+)"/g)].map((m) => m[1]);

ok(secs.map((s) => s[1]).join() === '4,5,1,2,3', 'มีครบ 5 บท เรียงตามภาคเรียน');
ok(tabs.join() === '4,5,1,2,3,all', 'ปุ่มเลือกบทครบ');
// คาบที่ต้องมีการ์ดครอบคลุม (คาบฝึกและทบทวนท้ายบท 2 ภาคเรียนที่ 1 ไม่มีสูตรใหม่ · บทที่ 3 ใช้การ์ดเดิม)
const need = { 4: [1, 18], 5: [1, 30], 1: [1, 6], 2: [1, 4], 3: [2, 11] };
secs.forEach(([, id, key, body]) => {
  const ch = Number(id), c = data.chapters.find((x) => x.no === ch), total = data.lessons.filter((l) => l.chapter === ch).length;
  ok(id === key, 'รหัสบทตรงกัน ' + id);
  ok(body.includes((c.term === 1 ? 'ภาคเรียนที่ 1' : 'ภาคเรียนที่ 2') + ' บทที่ ' + c.termNo + ' ' + c.title), 'ชื่อบทตรงกับข้อมูล ' + id);
  const cards = body.split('<article class="f-card">').slice(1), seen = new Set();
  ok(cards.length >= 8, 'มีการ์ดพอ บท ' + id);
  cards.forEach((card) => {
    const title = (card.match(/<h4>(.*?)<\/h4>/) || [])[1], tag = card.match(/<span class="lesson-tag">คาบที่ (\d+)(?:–(\d+))?<\/span>/);
    ok(title && /<p>[^]+?<\/p>/.test(card) && tag, 'การ์ดครบส่วน ' + id + ' ' + title);
    if (!tag) return;
    const from = Number(tag[1]), to = Number(tag[2] || tag[1]);
    ok(from >= 1 && from <= to && to <= total, 'ป้ายคาบอยู่ในบท ' + id + ' ' + title);
    for (let p = from; p <= to; p++) seen.add(p);
  });
  for (let p = need[ch][0]; p <= need[ch][1]; p++) ok(seen.has(p), 'บท ' + id + ' ไม่มีการ์ดของคาบ ' + p);
});
// สูตร: วงเล็บ คู่คำสั่ง และเครื่องหมาย $ ต้องครบคู่ ไม่มี < ดิบที่ทำให้ HTML เพี้ยน
const texes = [...html.matchAll(/\$\$([\s\S]*?)\$\$/g)].map((m) => m[1]);
const count = (s, re) => (s.match(re) || []).length;
texes.forEach((t) => {
  const s = t.replace(/\\[{}]/g, '');
  ok(count(s, /\{/g) === count(s, /\}/g), 'ปีกกาไม่ครบ ' + t.slice(0, 50));
  ok(count(t, /\\left(?![a-z])/g) === count(t, /\\right(?![a-z])/g), '\\left/\\right ไม่ครบ ' + t.slice(0, 50));
  ok(count(t, /\\begin\{/g) === count(t, /\\end\{/g), 'begin/end ไม่ครบ ' + t.slice(0, 50));
  ok(!/</.test(t), 'มี < ดิบในสูตร ' + t.slice(0, 50));
});
(html.match(/<(p|h4)>.*?<\/\1>/g) || []).forEach((p) => ok(count(p, /\$/g) % 2 === 0 && !/\$[^$]*<[^$]*\$/.test(p.slice(p.indexOf('>') + 1, p.lastIndexOf('<'))), '$ ในข้อความไม่ครบคู่ ' + p.slice(0, 60)));
ok(html.indexOf('js/formula.js') > html.indexOf('js/app.js'), 'เรียกใช้ js/formula.js หลัง app.js');
ok(!/ภาคเรียนที่ 2 บทที่ 3 \| DataSense|ไว้ในหน้าเดียว พร้อม/.test(html), 'หัวเรื่องเดิมถูกแก้แล้ว');
ok(!read('index.html').includes('ภาคเรียนที่ 2 บทที่ 3 รวมสูตร'), 'การ์ดหน้าแรกถูกแก้แล้ว');
console.log('ตรวจ ' + n + ' รายการ, ผิด ' + bad);
process.exit(bad ? 1 : 0);
