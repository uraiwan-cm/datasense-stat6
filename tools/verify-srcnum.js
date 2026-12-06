// ตรวจสีบอกที่มาของตัวเลข (js/srcnum.js): node tools/verify-srcnum.js
'use strict';
const path = require('path');
const R = path.join(__dirname, '..');
const N = require(R + '/js/srcnum.js');
const D = require(R + '/js/drills.js');
const L = require(R + '/data/lessons.json').lessons;
let ok = 0, bad = 0;
const check = (cond, msg) => { if (cond) ok++; else { bad++; if (bad < 25) console.log('✗', msg); } };

// แปลงผลกลับเป็นรูปอ่านง่าย: เลขที่ระบายสีอยู่ใน [ ]
const mark = (s) => s.replace(/<span class="srcn" style="--c:#\w+">([^<]*)<\/span>/g, '[$1]').replace(/\\textcolor\{#\w+\}\{((?:[^{}]|\{,\})*)\}/g, '[$1]');
const one = (q, sol, data) => mark(N.colorize([q], [sol], data).solutions[0]);

/* ---- กรณีตัวอย่าง ---- */
const CASES = [
  ['คะแนนเฉลี่ย 72 สอบ 5 วิชา', 'Σx = x̄ × N = 72 × 5 = 360', null, 'Σx = x̄ × N = [72] × [5] = 360'],
  ['ข้อมูล 4 ค่า หา Q3', 'ตำแหน่ง = 3(N + 1)/4', null, 'ตำแหน่ง = 3(N + 1)/4'],             // ÷ 4 ของสูตรไม่ระบาย
  ['เพิ่มจาก 20 เป็น 40 คน จาก 100 คน', '(40 − 20) ÷ 20 × 100', null, '([40] − [20]) ÷ [20] × 100'],
  ['ข้อมูล {{data}}', '12 + 15 + 9 + 18 = 54', [12, 15, 9, 18], '[12] + [15] + [9] + [18] = 54'],
  ['ได้ 2 คะแนน', '$\\dfrac{n}{2}(2a_1 + 3)$', null, '$\\dfrac{n}{2}(2a_1 + 3)$'],          // 2 ในสูตรไม่ระบาย
  ['เลข 5 กับ 3', '2 + 3 = 5', null, '2 + [3] = 5'],                                        // ผลลัพธ์ไม่ระบาย
  ['สูง 6 เมตร', 'ม.6 ขั้นที่ 6', null, 'ม.6 ขั้นที่ 6'],
  ['$9x^{2} - 4x$', '$66 - 2 = 64$', null, '$66 - 2 = 64$'],                                 // เลขชี้กำลังไม่ใช่ที่มาของผลคำนวณ
  ['$x^{5}$', '$5x^{5 - 1}$', null, '$[5]x^{[5] - 1}$'],
  ['อนุกรม 6 + 12', 'พจน์สุดท้ายคือพจน์ที่ 6', null, 'พจน์สุดท้ายคือพจน์ที่ 6'],
  ['$f(x) = \\dfrac{x^2 - 4}{x - 2}$ ที่ $x = 2$', '$f(2) = \\dfrac{0}{0}$', null, '$f([2]) = \\dfrac{0}{0}$'],  // ใช้เฉพาะ x = 2
  ['$f(x) = \\dfrac{x^2 - 4}{x - 2}$ ที่ $x = 2$', '$\\lim_{x \\to 2} \\dfrac{(x - 2)(x + 2)}{x - 2} = 4$', null, '$\\lim_{x \\to [2]} \\dfrac{(x - 2)(x + 2)}{x - 2} = 4$'],
  ['$f(x) = \\dfrac{x^2 - 4}{x - 2}$ ที่ $x = 2$', 'มีรูที่ $(2, 4)$', null, 'มีรูที่ $([2], 4)$'],
  ['นักเรียน 20 คน ได้คนละ 20 บาท', 'รวม 20 × 20', null, 'รวม 20 × 20'],                       // ค่าเท่ากันหลายแห่ง ไม่เดา
  ['นักเรียน 40 คน ส่งคำตอบ 42 รายการ', '42 − 2 = 40 เหลือ 40 รายการ', null, '[42] − 2 = 40 เหลือ 40 รายการ'],   // ค่าที่คำนวณได้
  ['$f(x) = x^3 - 3x$', "$f'(1) = -3 < 0$", null, "$f'(1) = -3 < 0$"],
  ['$f(x) = \\dfrac{x^2 - 4}{x + 2}$ และ $f(-2) = k$', '$\\dfrac{(x - 2)(x + 2)}{x + 2} = x - 2 \\to -4$ จึง $k = -4$', null, '$\\dfrac{(x - 2)(x + 2)}{x + 2} = x - 2 \\to -4$ จึง $k = -4$'],  // ค่าหลังลูกศรคือผลลัพธ์
  ['$f(x) = \\dfrac{x^2 - 4}{x + 2}$ และ $f(-2) = k$', '$x - 2 \\to (-2) - 2 = -4$', null, '$x - 2 \\to (-[2]) - 2 = -4$'],  // แทนค่าแล้วได้ผลลัพธ์
  ['$f(x) = \\dfrac{x^2 - 9}{x - 3}$ ที่ $x = 3$', '$\\dfrac{(3)^2 - 9}{(3) - 3}$', null, '$\\dfrac{([3])^2 - [9]}{([3]) - 3}$'],  // ค่าที่แทนในตัวส่วน
  ['$x$ เข้าใกล้ $3$','$\\lim_{x \\to 3} x$', null, '$\\lim_{x \\to [3]} x$'],
  ['ห้อง ม.6/2 มี 12 คน', 'ม.6/2: 12 คน และ 2 คน', null, 'ม.6/2: [12] คน และ 2 คน'],              // เลขห้องเป็นชื่อ
  ['ฝุ่น 30 และ 33', 'ใส่ตัวเลข 30 → 33', null, 'ใส่ตัวเลข [30] → [33]'],                     // ลูกศรในข้อความ
  ['พจน์ $a_4 = 14$ และ $a_9 = 34$', '$(9-4)d = 34 - 14$ ได้ $d = 4$', null, '$([9]-[4])d = [34] - [14]$ ได้ $d = 4$'],
  ['พจน์แรก $5$ และ $41$', '$\\dfrac{10}{2}(5 + 41) = {}5 \\times 46$', null, '$\\dfrac{10}{2}([5] + [41]) = {}5 \\times 46$']  // {} หน้าเลข = ค่าที่คำนวณได้ ไม่ระบาย
  ,['หาตำแหน่งของ 7 และ 9', 'ตัวที่ 7 คือ 9', null, 'ตัวที่ 7 คือ [9]'],                         // ลำดับของข้อมูลไม่ระบาย
  ['ตอบเป็นทศนิยม 2 ตำแหน่ง', 'ผลต่าง 2 และทศนิยม 2 ตำแหน่ง', null, 'ผลต่าง 2 และทศนิยม 2 ตำแหน่ง']   // จำนวนตำแหน่งทศนิยมไม่ใช่ที่มา
  ,['ไม่เกิน 2 ครั้ง {{data}}', '0, 1, 2, 2', [0, 1, 2, 2, 3], '0, 1, [2], [2]']                  // ชุดข้อมูลที่มีค่า 0
];
CASES.forEach(([q, s, data, want]) => check(one(q, s, data) === want, 'case: ' + s + ' → ' + one(q, s, data)));

const E = N.colorize(['$f(x) = \\dfrac{x^2 - 4}{x - 2}$ ที่ $x = 2$'], ['$f(2) = \\dfrac{0}{0}$', '$\\lim_{x \\to 2} \\dfrac{(x - 2)(x + 2)}{x - 2} = 4$']);
check(mark(E.problems[0]) === '$f(x) = \\dfrac{x^2 - 4}{x - 2}$ ที่ $x = [2]$', 'โจทย์ต้องระบายเฉพาะ x = 2 → ' + mark(E.problems[0]));

const F = N.colorize(['$f(-2) = k$ ต่อเนื่องที่ $x = -2$'], ['$x - 2 \\to (-2) - 2 = -4$']);
check(mark(F.problems[0]) === '$f(-[2]) = k$ ต่อเนื่องที่ $x = -[2]$', 'f(−2) กับ x = −2 ต้องสีเดียวกัน → ' + mark(F.problems[0]));

/* ---- ทุกข้อในบทเรียน โจทย์สุ่ม ใบกิจกรรม และแบบทดสอบ: ระบายสีแล้วเนื้อความต้องไม่เปลี่ยน ---- */
const bare = (s) => s.replace(/<span class="srcn" style="--c:#\w+">([^<]*)<\/span>/g, '$1').replace(/\\textcolor\{#\w+\}\{((?:[^{}]|\{,\})*)\}/g, '$1').replace(/[{}]/g, '');
const stat = {};
function run(kind, id, problems, solutions, data) {
  const r = N.colorize(problems, solutions, data);
  const s = stat[kind] || (stat[kind] = { all: 0, colored: 0, numbers: 0 });
  s.all++; if (r.count) s.colored++; s.numbers += r.count;
  r.problems.forEach((p, i) => check(bare(p) === problems[i].replace(/[{}]/g, ''), kind + ' ' + id + ' โจทย์เพี้ยน'));
  r.solutions.forEach((p, i) => check(bare(p) === solutions[i].replace(/[{}]/g, ''), kind + ' ' + id + ' เฉลยเพี้ยน'));
  check(r.problems.concat(r.solutions).every((x) => !/\{\{<|\\textcolor\{#\w+\}\{[^}]*<span/.test(x)), kind + ' ' + id + ' ครอบซ้อน');
  // มีสีในเฉลยต้องมีที่มาในโจทย์ (ข้อความหรือชุดข้อมูล)
  if (r.count && !r.usedData) check(r.problems.some((p) => /srcn|textcolor/.test(p)), kind + ' ' + id + ' ไม่มีที่มาในโจทย์');
}
L.forEach((l) => {
  l.examples.forEach((e) => run('ตัวอย่าง', e.id, [e.problem], e.steps.map((s) => s.body), e.data));
  l.practice.forEach((p) => run('ลองทำเอง', p.id, [p.q], [p.solution], p.data));
  l.quiz.forEach((q) => run('เช็กความเข้าใจ', q.id, [q.q], [q.explain], null));
});
Object.keys(D.BY_LESSON).forEach((no) => D.BY_LESSON[no].forEach((t) => {
  for (let lv = 1; lv <= 3; lv++) for (let seed = 1; seed <= 15; seed++) {
    const c = D.make(t, lv, seed * 977 + lv);
    if (c) run('โจทย์สุ่ม', no + ' ' + t, [c.q], [String(c.solution)], [c.data || [], c.pairs || []]);
  }
}));
['t1a', 't1b', 't1c', 't1d', 't2a', 't2b'].forEach((f) => {
  const G = require(R + '/data/group-' + f + '.js');
  Object.keys(G).forEach((no) => run('ใบกิจกรรม', no, [G[no].s].concat(G[no].q.map((q) => q[0])), G[no].q.map((q) => q[1]), null));
});
['pretest', 'pretest-c1', 'pretest-c2', 'pretest-c4', 'pretest-c5'].forEach((f) => {
  require(R + '/data/' + f + '.json').items.forEach((it, i) => run('แบบทดสอบ', f + '#' + i, [it.q], [it.explain], it.data));
});

console.table(stat);
console.log('ตรวจ ' + (ok + bad) + ' รายการ · ผ่าน ' + ok + ' · ผิด ' + bad);
process.exit(bad ? 1 : 0);
