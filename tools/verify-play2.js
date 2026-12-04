/* ตรวจกิจกรรมโต้ตอบภาคเรียนที่ 2 (js/play2.js): ตัวเลขในข้อสรุป การคำนวณ การวาดทุกค่า และหน้าคาบที่ใช้
   ตัวเลขอ้างอิงในไฟล์นี้คำนวณแยกจากโค้ดของหน้าเว็บ
   วิธีใช้: node tools/verify-play2.js */
const fs = require('fs');
const path = require('path');
const { KINDS, LESSONS, setBoard, board } = require('../js/play2.js');
const data = require('../data/lessons.json');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; if (bad < 30) console.log('ผิด:', m); } };
const near = (a, b, t) => Math.abs(a - b) <= (t || 1e-6);

const sum = (a) => a.reduce((x, y) => x + y, 0);
const sorted = (a) => a.slice().sort((x, y) => x - y);
const mean = (a) => sum(a) / a.length;
const sd = (a) => Math.sqrt(sum(a.map((v) => (v - mean(a)) ** 2)) / a.length);
const q = (a, r) => { const s = sorted(a), p = r * (s.length + 1) / 4, i = Math.floor(p); return p <= 1 ? s[0] : p >= s.length ? s[s.length - 1] : s[i - 1] + (p - i) * (s[i] - s[i - 1]); };
const med = (a) => q(a, 2);
const iqr = (a) => q(a, 3) - q(a, 1);
const modes = (a) => { const c = {}; a.forEach((v) => (c[v] = (c[v] || 0) + 1)); const m = Math.max(...Object.values(c)); return m === 1 ? [] : Object.keys(c).filter((k) => c[k] === m).map(Number); };
const P = (no, i) => LESSONS[no].presets[i];
const withX = (no, i, x) => P(no, i).data.concat([x]);

/* ครบทุกคาบของภาคเรียนที่ 2 (คาบ 1 และ 3 ของบทที่ 3 มีกิจกรรมในเนื้อหาอยู่แล้ว) */
data.lessons.filter((l) => l.chapter <= 3).forEach((l) => {
  const own = /"type":"(playground|boxplayground)"/.test(JSON.stringify(l));
  ok(!!LESSONS[l.no] !== own, 'คาบ ' + l.no + ' ต้องมีกิจกรรมหนึ่งชุดพอดี');
});
ok(Object.keys(LESSONS).length === 22, 'กิจกรรม 22 คาบ');

/* ข้อสรุปที่เป็นตัวเลข */
ok(sum(P(4, 1).data) === 83 && mean(withX(4, 1, 15)) === 14, 'คาบ 4 ต้องได้ 15');
ok(near(sum(withX(4, 0, 17).map((v) => v - mean(withX(4, 0, 17)))), 0), 'คาบ 4 ผลรวมเบี่ยงเบนเป็น 0');
ok(med(withX(5, 0, 40)) === 5 && mean(withX(5, 0, 40)) === 10.5, 'คาบ 5 ค่าสุดโต่ง');
ok(modes(withX(5, 1, 4)).join() === '2,7' && modes(withX(5, 1, 7)).join() === '7', 'คาบ 5 ฐานนิยม');
ok(Math.max(...withX(6, 0, 60)) - Math.min(...withX(6, 0, 60)) === 50 && iqr(withX(6, 0, 60)) === 6, 'คาบ 6 พิสัยกับ IQR');
KINDS.points.values(P(6, 1)).forEach((x) => ok(Math.max(...withX(6, 1, x)) - Math.min(...withX(6, 1, x)) === 20, 'คาบ 6 พิสัยคงที่ ' + x));
ok(mean(withX(7, 0, 9)) === 5 && sd(withX(7, 0, 9)) === 2, 'คาบ 7 μ=5 σ=2');
ok(sd(withX(7, 1, 6)) === 0 && sd(withX(7, 1, 5)) > 0 && sd(withX(7, 1, 7)) > 0, 'คาบ 7 σ=0');
ok(near(mean(withX(10, 0, 120)), 37.86, 0.005) && med(withX(10, 0, 120)) === 25 && P(10, 0).data.every((v) => v < mean(withX(10, 0, 120))), 'คาบ 10 รายได้');
ok(mean(withX(10, 1, 165)) === 165 && med(withX(10, 1, 165)) === 165, 'คาบ 10 สมมาตร');
const fenceHi = (a) => q(a, 3) + 1.5 * iqr(a), fenceLo = (a) => q(a, 1) - 1.5 * iqr(a);
KINDS.points.values(P(13, 0)).forEach((x) => { if (x >= 9) ok((x > fenceHi(withX(13, 0, x))) === (x >= 14), 'คาบ 13 รั้วบนที่ ' + x); });
ok(fenceHi(withX(13, 0, 20)) === 13.75, 'คาบ 13 รั้วบน 13.75');
KINDS.points.values(P(13, 1)).forEach((x) => { if (x <= 20) ok((x < fenceLo(withX(13, 1, x))) === (x <= 12), 'คาบ 13 รั้วล่างที่ ' + x); });
ok(fenceLo(withX(13, 1, 5)) === 12.625, 'คาบ 13 รั้วล่าง 12.625');
const g = (no, i) => P(no, i).f, mid = P(8, 0).classes.map((c) => (c[0] + c[1]) / 2);
const gm = (f) => sum(f.map((v, i) => v * mid[i])) / sum(f), gsd = (f) => Math.sqrt(sum(f.map((v, i) => v * (mid[i] - gm(f)) ** 2)) / sum(f));
ok(gm(g(8, 0)) === 34.5 && gm([5, 6, 10, 6, 5]) === 34.5 && gsd([5, 6, 10, 6, 5]) > gsd(g(8, 0)), 'คาบ 8 สมมาตร');
ok(gm([10, 8, 4, 2, 5]) > gm(g(8, 1)), 'คาบ 8 เบ้');
const cv = (a) => sd(a) / mean(a);
const d9 = P(9, 0).data;
ok(mean(d9) === 7 && near(cv(d9.map((v) => v + 7)), cv(d9) / 2) && near(cv(d9.map((v) => v * 3)), cv(d9)), 'คาบ 9 บวกและคูณ');
ok(cv(P(9, 1).data.map((v) => v + 5)) < cv(P(9, 1).data), 'คาบ 9 บวกแล้ว C.V. ลด');
ok(med(P(11, 1).A) === med(P(11, 1).B) && iqr(P(11, 1).B) > 3 * iqr(P(11, 1).A), 'คาบ 11 มัธยฐานเท่ากันกระจายต่าง');
const seen = (p, s) => (Math.max(...p.f) - s) / (Math.min(...p.f) - s);
ok(seen(P(12, 0), 94) === 3 && near(100 / 96, 1.04, 0.002) && seen(P(12, 1), 47) === 5, 'คาบ 12 อัตราส่วนที่ตาเห็น');
[0, 1].forEach((i) => {
  const p = P(2, i);
  p.widths.forEach((w) => { const c = KINDS.hist.classes(p, w); ok(sum(c.map((x) => x[2])) === p.data.length && p.data.length === 30 && Math.min(...p.data) >= p.from, 'คาบ 2 ความถี่รวม I=' + w); });
});
const c20 = KINDS.hist.classes(P(2, 1), 20);
ok(c20.length === 2 && c20[0][2] === c20[1][2], 'คาบ 2 I=20 สองแท่งเท่ากัน ' + c20.map((x) => x[2]));
ok(KINDS.hist.classes(P(2, 1), 5).some((x, i, a) => x[2] === 0 && i > 0 && i < a.length - 1), 'คาบ 2 I=5 เห็นช่องว่าง');
ok(KINDS.cats.angles({ f: P(203, 0).f }).join() === '180,120,60', 'คาบ 203 มุมกีฬา');
ok(KINDS.cats.angles({ f: P(203, 1).f })[1] === 180, 'คาบ 203 การ์ตูน 180');
ok(KINDS.cats.modeOf({ f: [14, 14, 6, 10] }).join() === '0,1' && KINDS.cats.modeOf({ f: [9, 9, 9, 9] }).length === 0 && KINDS.cats.modeOf({ f: [0, 0] }).length === 0, 'ฐานนิยมหมวด');

/* การสุ่มตัวอย่าง */
[102, 106].forEach((no) => LESSONS[no].presets.forEach((p) => {
  const k = KINDS.sample, st = k.init(p), ms = p.modes ? p.modes.map((m) => m[0]) : [''];
  const mu = mean(p.pop) * (p.prop ? 100 : 1);
  ok(p.pop.length === 100 && near(k.param(p), mu), no + ' พารามิเตอร์');
  ms.forEach((m) => p.sizes.forEach((size) => {
    for (let s = 1; s <= 40; s++) {
      st.n = size; st.seed = s;
      const idx = k.pick(p, st, m);
      ok(idx.length === Math.min(size, m === 'biased' ? p.biasN : 100) && new Set(idx).size === idx.length && (m !== 'biased' || idx.every((i) => i < p.biasN)), no + ' สุ่ม n=' + size);
      ok(near(k.stat(p, idx), mean(idx.map((i) => p.pop[i])) * (p.prop ? 100 : 1)), no + ' ค่าสถิติ');
      if (size === 100) ok(near(k.stat(p, idx), mu), no + ' n=N ต้องเท่าพารามิเตอร์');
      if (no === 106 && p === LESSONS[106].presets[0] && m === 'biased') ok(k.stat(p, idx) > mu + 1, '106 ตัวอย่างเอนเอียงต้องสูงกว่าจริง (n=' + size + ')');
    }
  }));
}));

/* การ์ดจัดหมวด */
const sorts = Object.entries(LESSONS).filter(([, c]) => c.kind === 'sort');
const seenText = new Set();
sorts.forEach(([no, c]) => c.presets.forEach((p) => {
  ok(p.bins.length >= 2 && new Set(p.bins).size === p.bins.length && p.items.length >= 6, no + ' ' + p.name + ' โครงสร้าง');
  p.items.forEach((it) => { ok(it[0] && it[2] && Number.isInteger(it[1]) && it[1] >= 0 && it[1] < p.bins.length, no + ' การ์ด ' + it[0]); ok(!seenText.has(no + it[0]), no + ' การ์ดซ้ำ ' + it[0]); seenText.add(no + it[0]); });
  p.bins.forEach((b, i) => ok(p.items.some((it) => it[1] === i), no + ' ' + p.name + ' หมวด ' + b + ' มีการ์ด'));
}));

/* วาดทุกกิจกรรม ทุกวิธี ทุกค่า ทั้งจอกว้างและแคบ */
[false, true].forEach((narrow) => Object.entries(LESSONS).forEach(([no, conf]) => {
  setBoard(narrow);
  const { W } = board(), kind = KINDS[conf.kind];
  ok(!!kind && conf.title && conf.presets.length >= 1, no + ' โครงสร้าง');
  conf.presets.forEach((p) => {
    const id = no + ' ' + p.name;
    ok(p.name && p.think && p.answer, id + ' มีคำถามและข้อสรุป');
    if (kind.cards) return;
    const ms = kind.modes && kind.modes(p) ? kind.modes(p).map((m) => m[0]) : [''];
    const sels = kind.items ? kind.items(p).map((_, i) => i) : [0];
    ms.forEach((m) => sels.forEach((sel) => {
      const st = kind.init(p); if (kind.items) st.sel = sel;
      const list = kind.values(p, m);
      ok(list.length > 1 && list.includes(kind.current(p, st, m)), id + ' ค่าเริ่มต้นอยู่ในแถบเลื่อน ' + m + ' ' + kind.current(p, st, m));
      list.forEach((v) => {
        kind.set(p, st, v, m);
        ok(kind.current(p, st, m) === v && kind.control(p, st, m), id + ' ตั้งค่า ' + v);
        const o = kind.draw(p, st, m), out = o.body + kind.read(p, st, m);
        ok(o.h > 50 && !/NaN|undefined|Infinity|\[object/.test(out), id + ' วาด ' + m + ' ' + v);
        const pts = [...o.body.matchAll(/ (?:cx|x|x1|x2)="(-?[\d.]+)"/g)].map((x) => +x[1]);
        ok(pts.every((x) => x >= -1 && x <= W + 1), id + ' อยู่ในกรอบแนวนอน ' + m + ' ' + v + ' ' + pts.filter((x) => x < -1 || x > W + 1));
        const ys = [...o.body.matchAll(/ (?:cy|y|y1|y2)="(-?[\d.]+)"/g)].map((x) => +x[1]);
        ok(ys.every((y) => y >= -1 && y <= o.h + 1), id + ' อยู่ในกรอบแนวตั้ง ' + m + ' ' + v + ' ' + ys.filter((y) => y < -1 || y > o.h + 1));
      });
    }));
    if (conf.kind === 'points') ok(p.range[0] >= p.axis[0] && p.range[1] <= p.axis[1] && Math.min(...p.data) >= p.axis[0] && Math.max(...p.data) <= p.axis[1], id + ' ข้อมูลอยู่ในแกน');
    if (conf.kind === 'axis') ok(p.starts.every((s) => s < Math.min(...p.f)) && p.top >= Math.max(...p.f), id + ' แกน');
    if (conf.kind === 'boxes') [-20, 20].forEach((shift) => [0.4, 1.6].forEach((scale) => { const b = KINDS.boxes.b(p, { shift, scale }); ok(Math.min(...b) >= p.axis[0] && Math.max(...b) <= p.axis[1], id + ' กลุ่ม B อยู่ในแกน ' + shift + ' ' + scale + ' ' + b); }));
  });
  const html = read('lessons/lesson-' + String(no).padStart(2, '0') + '.html');
  ok(html.includes('css/play.css') && html.indexOf('js/play2.js') > html.indexOf('js/lesson.js') && html.indexOf('js/stats.js') < html.indexOf('js/play2.js'), no + ' หน้าคาบเรียกใช้ play2');
  ok(!html.includes('js/play.js"'), no + ' ไม่โหลดกราฟเทอม 1 ซ้อน');
}));
ok(read('js/tts.js').includes('.lp2,'), 'เสียงอ่านข้ามกล่องกิจกรรม');
ok(!/localStorage|fetch\(|sendBeacon|Tracker|\.Store\b/.test(read('js/play2.js')), 'กิจกรรมไม่เก็บและไม่ส่งข้อมูล');
console.log('ตรวจ ' + n + ' รายการ, ผิด ' + bad);
process.exit(bad ? 1 : 0);
