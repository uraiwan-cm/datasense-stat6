/* ตรวจเครื่องมือข้อมูลเชิงคุณภาพ (js/tool-category.js)
   วิธีใช้: node tools/verify-category.js */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const K = require(path.join(root, 'js', 'tool-category.js'));

let count = 0, fail = 0;
const ok = (cond, msg) => { count++; if (!cond) { fail++; if (fail <= 30) console.log('ผิด: ' + msg); } };
const throws = (fn, msg) => { let t = false; try { fn(); } catch (e) { t = /[ก-๙]/.test(e.message); } ok(t, 'ต้องแจ้งข้อผิดพลาดภาษาไทย: ' + msg); };
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
let seed = 4321;
const rnd = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };

/* อ่านข้อมูล */
ok(JSON.stringify(K.parseRaw(' เดิน, เดิน\nรถ  รับส่ง;;​เดิน ,')) === JSON.stringify([['เดิน', 1], ['เดิน', 1], ['รถ รับส่ง', 1], ['เดิน', 1]]), 'คำตอบดิบ');
ok(JSON.stringify(K.parseTable('กีฬา 18\n\nรถ รับส่ง: 5\nดนตรี,12\nอื่น ๆ = 0\nม.6/1 7')) === JSON.stringify([['กีฬา', 18], ['รถ รับส่ง', 5], ['ดนตรี', 12], ['อื่น ๆ', 0], ['ม.6/1', 7]]), 'ตาราง ' + JSON.stringify(K.parseTable('กีฬา 18\n\nรถ รับส่ง: 5\nดนตรี,12\nอื่น ๆ = 0\nม.6/1 7')));
for (const bad of ['กีฬา', 'กีฬา สิบ', '12', 'กีฬา -3', 'กีฬา 1.5', 'กีฬา 1\nกีฬา 2']) throws(() => K.parseTable(bad), bad);
throws(() => K.parseRules('ไม่มีเครื่องหมาย'), 'เกณฑ์ไม่มี =');
throws(() => K.parseRules('= ใหม่'), 'เกณฑ์ไม่มีคำเดิม');
const rules = K.parseRules('มอเตอร์ไซค์ = รถจักรยานยนต์\n- =\nไม่มีจริง = x');
const S0 = K.summarize(K.parseRaw('มอเตอร์ไซค์,รถจักรยานยนต์,-,เดิน,-'), rules);
ok(S0.N === 3 && S0.total === 5 && S0.removed === 2 && S0.rows.length === 2 && S0.rows[0].f === 2 && S0.modes.join() === 'รถจักรยานยนต์' && S0.unused.join() === 'ไม่มีจริง' && S0.log.length === 2, 'เกณฑ์แก้ไข ' + JSON.stringify(S0));
throws(() => K.summarize([], null), 'ไม่มีข้อมูล');
throws(() => K.summarize([['ก', 0]], null), 'รวมเป็นศูนย์');
throws(() => K.summarize(Array.from({ length: 13 }, (_, i) => ['ห' + i, 1]), null), 'เกิน 12 หมวด');
throws(() => K.summarize([['ก'.repeat(31), 1]], null), 'ชื่อยาว');

/* ตารางความถี่: สุ่ม */
for (let t = 0; t < 600; t++) {
  const k = 1 + rnd(12), unit = [1, 1, 2, 5, 10][rnd(5)];
  const entries = Array.from({ length: k }, (_, i) => ['หมวด' + i, (rnd(30) + (i ? 0 : 1)) * unit]);
  const S = K.summarize(entries, null, t % 2 ? 'desc' : 'found');
  const N = entries.reduce((a, e) => a + e[1], 0), top = Math.max(...entries.map((e) => e[1]));
  ok(S.N === N && S.rows.length === k, 'ผลรวม');
  const sum = (key) => S.rows.reduce((a, r) => a + r[key], 0);
  ok(Math.abs(sum('rel') - 1) < 1e-9 && Math.abs(sum('pct') - 100) < 1e-7 && Math.abs(sum('angle') - 360) < 1e-7, 'ผลรวมสัดส่วน');
  const expect = entries.filter((e) => e[1] === top).map((e) => e[0]);
  ok(k > 1 && expect.length === k ? S.modes.length === 0 : S.modes.slice().sort().join() === expect.sort().join(), 'ฐานนิยม ' + JSON.stringify(entries));
  if (t % 2) ok(S.rows.every((r, i) => !i || S.rows[i - 1].f >= r.f), 'เรียงมากไปน้อย');
  else ok(S.rows.every((r, i) => r.name === entries[i][0]), 'เรียงตามที่ใส่');
  for (const p of K.perOptions(S.rows)) ok(S.rows.every((r) => Number.isInteger(r.f * 2 / p)) && top / p <= K.PG_ICONS, 'ค่าของหนึ่งรูป ' + p);
  const cut = K.cutStart(S.rows);
  ok(cut >= 0 && cut <= Math.min(...S.rows.map((r) => r.f)) && Number.isInteger(cut), 'จุดเริ่มแกน ' + cut);
}

/* ตัดบรรทัดชื่อหมวด: ตัวอักษรครบ และบรรทัดใหม่ไม่ขึ้นต้นด้วยสระบน/ล่าง วรรณยุกต์ หรือสระตาม */
for (const name of ['รถจักรยานยนต์', 'เครื่องดื่มรสผลไม้ปั่น', 'คอมพิวเตอร์และเทคโนโลยี', 'รถ รับส่ง ของโรงเรียน', 'Computer Science Club', 'น้ำ', 'เดิน']) for (const w of [3, 5, 8, 12]) {
  const lines = K.wrap(name, w).split('\n');
  ok(lines.join('').replace(/ /g, '') === name.replace(/ /g, ''), 'ตัวอักษรครบ ' + name + ' ' + w);
  ok(lines.every((l) => l && !/^[ัิ-ฺ็-๎ะาำๅ]/.test(l) && !/[เ-ไ]$/.test(l)), 'จุดตัด ' + name + ' ' + w + ' ' + lines.join('|'));
}

/* หน้าเว็บ */
const page = read('tools/category.html'), js = read('js/tool-category.js');
ok(page.includes('data-tool="category"') && page.includes('../js/charts.js') && page.includes('../js/tool-category.js') && page.includes('../css/tools-t1.css') && !page.includes('js/tools.js'), 'หน้าเครื่องมือ');
new Set([...js.matchAll(/\$\('([a-z-]+)'\)/g)].map((m) => m[1])).forEach((id) => ok(page.includes('id="' + id + '"') || js.includes('id="' + id + '"'), 'ไม่มีช่อง ' + id));
for (const m of page.matchAll(/data-sample="([a-z]+)"/g)) ok(js.includes('    ' + m[1] + ': { mode:'), 'ตัวอย่าง ' + m[1]);
ok(read('tools/index.html').includes('href="category.html"') && read('index.html').includes('href="tools/category.html"'), 'ลิงก์หน้ารวมและหน้าแรก');
for (const no of [201, 202, 203, 204]) ok(read('lessons/lesson-' + no + '.html').includes('drill-ui.js'), 'คาบ ' + no);

console.log('ตรวจ ' + count + ' รายการ, ผิด ' + fail);
process.exit(fail ? 1 : 0);
