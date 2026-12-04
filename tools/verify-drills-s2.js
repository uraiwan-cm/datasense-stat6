/* ตรวจโจทย์ฝึกสุ่มของภาคเรียนที่ 2 บทที่ 1–2 (js/drills.js)
   โจทย์ตัวเลข: อ่านเฉพาะข้อความโจทย์ (และตารางในโจทย์) แล้วคำนวณคำตอบใหม่เอง
   โจทย์เลือกตอบ: ตรวจโครงสร้าง ความคงเส้นคงวาของเฉลย และคำนวณฐานนิยมจากตารางใหม่เอง
   ความถูกต้องเชิงเนื้อหาของการ์ดจำแนกต้องให้ครูอ่าน: node tools/verify-drills-s2.js --list
   วิธีใช้: node tools/verify-drills-s2.js */
const fs = require('fs');
const path = require('path');
const D = require('../js/drills.js');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const LESSONS = [101, 102, 103, 104, 105, 106, 201, 202, 203, 204];
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; if (bad < 25) console.log('ผิด:', m); } };

if (process.argv.includes('--list')) {
  let md = '# โจทย์เลือกตอบแบบสุ่ม ภาคเรียนที่ 2 บทที่ 1–2 (สำหรับครูตรวจ)\n\nคำในวงเล็บปีกกาจะถูกสุ่มเปลี่ยน: {who} = ชื่อ, {room} = ห้อง, {n} และ {y} = ตัวเลข\n';
  Object.keys(D.BANK).forEach((t) => {
    const b = D.BANK[t], no = LESSONS.filter((x) => D.BY_LESSON[x].includes(t));
    md += '\n## ' + D.NAMES[t] + ' (คาบ ' + no.join(', ') + ')\n\n' + b.ask + '\n\n| ข้อความ | เฉลย | เหตุผล | ระดับ |\n|---|---|---|---|\n' + b.items.map((i) => '| ' + [i[0], b.choices[i[1]], i[2], i[3]].join(' | ') + ' |').join('\n') + '\n';
  });
  fs.writeFileSync(path.join(__dirname, '..', 'docs', 'โจทย์สุ่ม-เทอม2-ตรวจทาน.md'), md);
  console.log('เขียน docs/โจทย์สุ่ม-เทอม2-ตรวจทาน.md แล้ว');
  process.exit(0);
}

const strip = (s) => s.replace(/<small>.*?<\/small>/g, '').replace(/<br>/g, ' \n ').replace(/<\/(tr|table|div)>/g, ' \n ').replace(/<\/t[dh]>/g, ' | ').replace(/<[^>]+>/g, '');
const nums = (s) => (s.match(/\d+(\.\d+)?/g) || []).map(Number);
const bold = (q) => [...q.matchAll(/<b>(.*?)<\/b>/g)].map((m) => m[1]);
const sum = (a) => a.reduce((x, y) => x + y, 0);
const rows = (q) => [...q.matchAll(/<tr><td>(.*?)<\/td><td>(\d+)<\/td><\/tr>/g)].map((m) => [m[1], Number(m[2])]);
const grab = (t, re) => { const m = t.match(re); if (!m) throw new Error('อ่านโจทย์ไม่ได้ ' + re); return m.slice(1); };
const QUANT = { c: ['ส่วนสูง', 'น้ำหนักกระเป๋า', 'เวลาวิ่ง 100 เมตร', 'อุณหภูมิร่างกาย', 'ปริมาณน้ำที่ดื่ม'], d: ['จำนวนพี่น้อง', 'จำนวนหนังสือที่ยืม', 'จำนวนวันที่มาสาย', 'จำนวนสัตว์เลี้ยง', 'จำนวนข้อที่ตอบถูก'], q: ['หมู่เลือด', 'สีที่ชอบ', 'เลขประจำตัวนักเรียน', 'หมายเลขเสื้อกีฬา', 'รหัสไปรษณีย์', 'วิธีเดินทาง'] };

/* คำนวณคำตอบใหม่จากข้อความโจทย์ */
const SOLVE = {
  s2Count(q) { const d = nums(bold(q)[0]), t = strip(q), n0 = +grab(t, /นักเรียน (\d+) คน/)[0]; ok(d.length === n0, 'จำนวนข้อมูลตรง'); let m;
    if ((m = t.match(/น้อยกว่า (\d+) วัน/))) return d.filter((v) => v < +m[1]).length;
    const k = +grab(t, /ตั้งแต่ (\d+) วันขึ้นไป/)[0], c = d.filter((v) => v >= k).length; return /ร้อยละ/.test(t) ? c / d.length * 100 : c; },
  s2SampleMean(q) { const d = nums(bold(q)[0]), t = strip(q); ok(d.length === +grab(t, /สุ่มมา (\d+) คน/)[0], 'ขนาดตัวอย่างตรง'); return sum(d) / d.length; },
  s2Change(q) { const d = nums(bold(q)[0]), a = d[0], b = d[d.length - 1], dir = bold(q)[1]; ok(dir === (b < a ? 'ลดลง' : 'เพิ่มขึ้น') && a !== b, 'ทิศทางตรง'); ok(d.length === +grab(strip(q), /ถึงสัปดาห์ที่ (\d+)/)[0], 'จำนวนสัปดาห์ตรง'); return Math.abs(b - a) / a * 100; },
  s2CountVar(q) { const label = bold(q)[0], a = strip(q).split('\n')[1].trim().split(' · '); ok(a.length === +grab(strip(q), /จากตัวแปร (\d+) ตัว/)[0] && new Set(a).size === a.length, 'จำนวนตัวแปร');
    a.forEach((v) => ok(Object.values(QUANT).some((l) => l.includes(v)), 'รู้จักตัวแปร ' + v));
    const keys = /เชิงคุณภาพ/.test(label) ? ['q'] : /ไม่ต่อเนื่อง/.test(label) ? ['d'] : /ต่อเนื่อง/.test(label) ? ['c'] : ['c', 'd']; return a.filter((v) => keys.some((k) => QUANT[k].includes(v))).length; },
  s2Percent(q) { const t = strip(q), N = +grab(t, /สำรวจนักเรียน (\d+) คน/)[0], pairs = [...t.split(' ได้ ')[1].split(' นักเรียนที่เลือก')[0].matchAll(/(\S+) (\d+) คน/g)].map((m) => [m[1], +m[2]]), who = bold(q)[0];
    ok(pairs.length === 4 && sum(pairs.map((p) => p[1])) === N && pairs.every((p) => p[1] > 0), 'ผลรวมความถี่เท่ากับ N'); return pairs.find((p) => p[0] === who)[1] / N * 100; },
  s2Estimate(q) { const t = strip(q), N = +grab(t, /มีนักเรียน (\d+) คน/)[0], n0 = +grab(t, /มา (\d+) คน/)[0], k = +grab(t, /พบว่า\S+ (\d+) คน/)[0]; return (/ที่ไม่ได้/.test(t) ? n0 - k : k) / n0 * N; },
  s2Clean(q) { const d = bold(q)[0].split(', '), target = bold(q)[1]; return d.filter((x) => x === target || x === 'สี' + target).length; },
  s2RawPct(q) { const d = bold(q)[0].split(', '), t = bold(q)[1]; ok(d.length === +grab(strip(q), /นักเรียน (\d+) คน/)[0], 'จำนวนข้อมูล'); return d.filter((x) => x === t).length / d.length * 100; },
  s2RelFreq(q) { const t = strip(q); let m;
    if ((m = t.match(/ผู้ตอบแบบสำรวจ (\d+) คน .*มีความถี่สัมพัทธ์ ([\d.]+) หมวดนี้/))) return +m[1] * +m[2];
    if ((m = t.match(/ผู้ตอบแบบสำรวจ (\d+) คน .*มี (\d+) คน ความถี่สัมพัทธ์/))) return +m[2] / +m[1];
    m = grab(t, /มี (\d+) คน คิดเป็นร้อยละ ([\d.]+)/); return +m[0] / (+m[1] / 100); },
  s2Angle(q) { const t = strip(q); let m; if ((m = t.match(/ร้อยละ (\d+)/))) return +m[1] / 100 * 360; m = grab(t, /ผู้ตอบ (\d+) คน มี (\d+) คน/); return +m[1] / +m[0] * 360; },
  s2FromAngle(q) { const t = strip(q), ang = parseFloat(grab(t, /มุม ([\d.]+)°/)[0]); let m;
    if ((m = t.match(/แทนผู้ตอบ (\d+) คน/))) return +m[1] * 360 / ang;
    return ang / 360 * +grab(t, /ผู้ตอบ (\d+) คน/)[0]; },
  s2Picto(q) { const t = strip(q), u = +grab(t, /1 รูป แทน (\d+) คน/)[0], pics = [...t.matchAll(/มี ([\d.]+) รูป/g)].map((m) => +m[1]);
    if (/ต้องวาดกี่รูป/.test(t)) return +grab(t, /มี ([\d.]+) คน ต้องวาด/)[0] / u;
    ok(pics.every((p) => p * 2 === Math.round(p * 2)), 'จำนวนรูปเป็นครึ่งหรือเต็ม'); return pics.length === 2 ? (pics[0] - pics[1]) * u : pics[0] * u; },
  s2BarDiff(q) { const r = rows(q), v = r.map((x) => x[1]), b = bold(q); ok(r.length === 4 && new Set(v).size === 4, 'ตารางสี่หมวด'); const of = (name) => r.find((x) => x[0] === name)[1];
    if (b.length === 2) return of(b[0]) - of(b[1]);
    if (b.length === 1) return Math.abs(sum(v) - 2 * of(b[0]));
    return Math.max(...v) - Math.min(...v); },
  s2BarPct(q) { const r = rows(q); ok(r.length === 4, 'ตารางสี่หมวด'); return r.find((x) => x[0] === bold(q)[0])[1] / sum(r.map((x) => x[1])) * 100; },
  s2Axis(q) { const b = bold(q), a = +b[0], c = +b[1], s = +grab(b[2], /เริ่มที่ (\d+)/)[0]; ok(s > 0 && s < a && a < c, 'จุดเริ่มแกนต่ำกว่าแท่ง'); return (c - s) / (a - s); }
};

const CHOICE = ['s2Meaning', 's2Process', 's2ParamStat', 's2Source', 's2Time', 's2VarType', 's2Chart', 's2Infer', 's2Issue', 's2Term', 's2Sampling', 's2Mode'];
const types = [...new Set([].concat(...LESSONS.map((x) => D.BY_LESSON[x] || [])))];
LESSONS.forEach((no) => ok((D.BY_LESSON[no] || []).length >= 2, 'คาบ ' + no + ' มีโจทย์อย่างน้อย 2 ชนิด'));
types.forEach((t) => ok(t === 'mean' || CHOICE.includes(t) || SOLVE[t], 'มีตัวตรวจของ ' + t));

types.filter((t) => t !== 'mean').forEach((type) => {
  ok(!!D.NAMES[type], type + ' มีชื่อชนิดโจทย์');
  for (let lv = 1; lv <= 3; lv++) {
    const seen = new Set(), keys = {}, pos = {};
    for (let k = 1; k <= 1500; k++) {
      const o = D.make(type, lv, k * 7919 + lv * 31), lab = type + ' L' + lv + ' seed ' + o.seed + '\n   ' + o.q;
      const all = o.q + ' ' + o.solution + ' ' + (o.choices || []).join(' ');
      ok(o.q && o.solution && o.calc.op === 's2' && !/NaN|undefined|Infinity|\{who\}|\{room\}|\{n\}|\{y\}|\[object/.test(all), lab + ' ข้อความสมบูรณ์');
      seen.add(o.q + (o.choices || []).join('|'));
      if (CHOICE.includes(type)) {
        const c = o.choices;
        ok(Array.isArray(c) && c.length >= 2 && new Set(c).size === c.length && Number.isInteger(o.answer) && o.answer >= 0 && o.answer < c.length && o.tol === 0 && o.unit === '', lab + ' ตัวเลือก');
        const key = o.q + [...c].sort().join('|'), right = c[o.answer];
        ok(keys[key] === undefined || keys[key] === right, lab + ' เฉลยไม่คงที่'); keys[key] = right;
        ok(o.solution.includes(right), lab + ' วิธีคิดระบุคำตอบ');
        pos[o.answer] = (pos[o.answer] || 0) + 1;
        if (type === 's2Mode') {
          const r = rows(o.q), mx = Math.max(...r.map((x) => x[1])), top = r.filter((x) => x[1] === mx).map((x) => x[0]);
          ok(r.length === 4 && right === (top.length === 4 ? 'ไม่มีฐานนิยม' : top.join(' และ ')) && top.length !== 3, lab + ' ฐานนิยมจากตาราง = ' + top);
          ok(c.filter((x) => x.split(' และ ').sort().join() === right.split(' และ ').sort().join()).length === 1, lab + ' ไม่มีตัวเลือกซ้ำความหมาย');
        }
        if (type === 's2Sampling') ok(/รายชื่อนักเรียนทั้งโรงเรียน|ทุกระดับชั้นตามสัดส่วน|จับสลากเลขประจำตัวนักเรียนทั้งโรงเรียน/.test(right) && c.filter((x) => /สุ่ม|จับสลาก/.test(x)).length === 1, lab + ' วิธีสุ่มที่ดีมีข้อเดียว');
        if (type === 's2Term') { const part = bold(o.q).pop().split('"')[1]; ok(right === (/นักเรียนทั้ง/.test(part) ? 'ประชากร' : /ที่ถูกสุ่ม/.test(part) ? 'ตัวอย่าง' : /^คำตอบ/.test(part) ? 'ข้อมูล' : 'ตัวแปร'), lab + ' คำสำคัญ'); }
      } else {
        let got;
        try { got = SOLVE[type](o.q); } catch (e) { got = NaN; if (bad < 5) console.log(e.message); }
        ok(!o.choices && isFinite(o.answer) && o.answer >= 0 && Math.abs(got - o.answer) <= 1e-6, lab + ' คำนวณใหม่ได้ ' + got + ' เฉลย ' + o.answer);
        const shown = Number(o.answer.toFixed(o.tol > 0.0001 && o.tol < 0.001 ? 3 : 2));
        ok(Math.abs(shown - o.answer) <= o.tol + 1e-9, lab + ' ค่าที่เฉลยแสดงต้องผ่านการตรวจ ' + shown);
        ok(Number.isInteger(o.answer) ? o.tol <= 1e-6 : o.tol > 0 && o.tol < 0.01, lab + ' ค่าคลาดเคลื่อน ' + o.tol);
      }
    }
    ok(seen.size >= 10, type + ' L' + lv + ' ความหลากหลาย ' + seen.size);
    if (['s2Term', 's2Sampling', 's2Mode'].includes(type)) ok(Object.keys(pos).length === 4 && Math.min(...Object.values(pos)) > 150, type + ' ตำแหน่งคำตอบกระจาย ' + JSON.stringify(pos));
    else if (CHOICE.includes(type)) ok(Object.keys(pos).length === D.BANK[type].choices.length, type + ' L' + lv + ' ทุกหมวดเคยเป็นคำตอบ ' + JSON.stringify(pos));
  }
});
Object.entries(D.BANK).forEach(([t, b]) => {
  ok(new Set(b.items.map((i) => i[0])).size === b.items.length, t + ' ไม่มีการ์ดซ้ำ');
  b.items.forEach((i) => ok(i[0] && i[2] && i[1] >= 0 && i[1] < b.choices.length && [1, 2, 3].includes(i[3]), t + ' การ์ด ' + i[0]));
});

LESSONS.forEach((no) => { const h = read('lessons/lesson-' + no + '.html'); ok(h.includes('js/drills.js') && h.includes('js/drill-ui.js') && h.indexOf('js/drills.js') < h.indexOf('js/drill-ui.js') && h.includes('css/effects.css'), 'lesson-' + no + ' โหลดสคริปต์โจทย์ฝึก'); });
const ui = read('js/drill-ui.js');
ok(ui.includes('data-opt') && ui.includes('cur.choices'), 'หน้าโจทย์ฝึกรองรับตัวเลือก');
console.log('ชนิดโจทย์เทอม 2 บท 1–2: ' + (types.length - 1) + ' (+ค่าเฉลี่ยเดิม) · ตรวจ ' + n + ' รายการ, ผิด ' + bad);
process.exit(bad ? 1 : 0);
