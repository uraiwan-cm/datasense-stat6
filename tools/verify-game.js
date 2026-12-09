/* ตรวจเกมผจญภัยปราบบอส: ด่าน กติกาการสู้ การรวมดาวสองเครื่อง และการต่อไฟล์ — node tools/verify-game.js */
const fs = require('fs');
const path = require('path');
const R = path.join(__dirname, '..');
const G = require(R + '/js/game.js');
const { merge, stable } = require(R + '/js/sync.js');
const data = require(R + '/data/lessons.json');

let n = 0, bad = 0;
const check = (ok, msg) => { n++; if (!ok) { bad++; console.log('ผิด: ' + msg); } };
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const ready = data.lessons.filter((l) => l.status === 'ready');
const ids = ready.map((l) => 'L' + l.no).concat(data.chapters.map((c) => 'C' + c.no));
ids.forEach((id) => {
  const s = G.stage(data, id, rnd);
  check(!!s, 'ต้องมีด่าน ' + id);
  if (!s) return;
  const qids = s.items.map((x) => x.q.id);
  check(s.items.length >= 4 && new Set(qids).size === qids.length, id + ' จำนวนข้อ/ไม่ซ้ำ ' + qids.length);
  check(s.items.every((x) => { const l = data.lessons.find((y) => y.no === x.no); return l && l.chapter === s.chapter && l.quiz.some((q) => q.id === x.q.id); }), id + ' ข้อต้องมาจากบท/คาบของด่าน');
  check(s.items.every((x) => x.q.choices.length >= 2 && x.q.correct >= 0 && x.q.correct < x.q.choices.length && x.q.explain), id + ' ข้อต้องมีตัวเลือก เฉลย คำอธิบาย');
  if (id[0] === 'L') check(s.items.length === data.lessons.find((l) => 'L' + l.no === id).quiz.length, id + ' ด่านคาบใช้ครบทุกข้อ');
  else check(s.boss && s.items.length === G.BOSS_SIZE && !!s.face, id + ' บอสมี ' + G.BOSS_SIZE + ' ข้อ');
});
['L999', 'C9', 'X1', '', 'L'].forEach((id) => check(G.stage(data, id, rnd) === null, 'ด่านที่ไม่มี ' + id));

/* ---------- กติกา ---------- */
let s = G.start(5);
check(s.hp === 5 && s.hearts === 3 && s.queue.join() === '0,1,2,3,4' && !s.over, 'เริ่ม');
const a1 = G.answer(s, true);
check(a1 !== s && s.hp === 5 && s.queue.length === 5, 'ไม่แก้สถานะเดิม');
check(a1.hp === 4 && a1.dmg === 1 && a1.combo === 1, 'ถูกข้อแรกลด 1');
const a3 = G.answer(G.answer(a1, true), true);
check(a3.dmg === 2 && a3.hp === 1 && a3.combo === 3, 'ถูกติดกันข้อที่ 3 ลด 2');
const a4 = G.answer(a3, true);
check(a4.dmg === 1 && a4.hp === 0 && a4.over === 'win' && G.stars(a4) === 3, 'ดาเมจไม่เกินพลังที่เหลือ และชนะ 3 ดาว');
check(G.answer(a4, false) === a4, 'จบแล้วตอบต่อไม่ได้');
const w1 = G.answer(a1, false);
check(w1.hearts === 2 && w1.combo === 0 && w1.hp === 4 && w1.dmg === 0 && w1.queue.join() === '2,3,4,1', 'ผิดเสียหัวใจ ข้อวนไปท้ายคิว ' + w1.queue.join());
const lose = G.answer(G.answer(G.answer(s, false), false), false);
check(lose.over === 'lose' && lose.hearts === 0 && G.stars(lose) === 0, 'ผิด 3 ครั้งแพ้');
// เล่นสุ่มทุกขนาดด่าน ต้องจบเสมอและคิวไม่หมดก่อนจบ
for (let t = 0; t < 3000; t++) {
  const size = 4 + (t % 9);
  let st = G.start(size), steps = 0, emptied = false;
  while (!st.over && steps < 100) { if (!st.queue.length) { emptied = true; break; } st = G.answer(st, rnd() < 0.7); steps++; }
  check(!emptied && !!st.over && st.hp >= 0 && st.hearts >= 0 && (st.over === 'win') === (st.hp === 0), 'เล่นสุ่มรอบ ' + t);
}

/* ---------- ข้อความ ---------- */
check(G.fmt('ก <b>ข</b> ค') === 'ก <b>ข</b> ค', 'ยอมให้ใช้ <b>');
check(G.fmt('<img src=x> a<b และ "q" & ') === '&lt;img src=x&gt; a&lt;b และ &quot;q&quot; &amp; ', 'อย่างอื่นถูกเปลี่ยนเป็นตัวหนังสือ ' + G.fmt('<img src=x> a<b และ "q" & '));
data.lessons.forEach((l) => (l.quiz || []).forEach((q) => {
  const all = [q.q, q.explain].concat(q.choices, (q.wrong || []).filter(Boolean));
  check(all.every((t) => (String(t).match(/<b>/g) || []).length === (String(t).match(/<\/b>/g) || []).length), 'แท็ก b ไม่ครบคู่ ' + q.id);
}));

/* ---------- รวมดาวสองเครื่อง ---------- */
const A = { game: { L1: 3, C3: 1 } }, B = { game: { L1: 1, L2: 2 } };
const m = merge(A, B);
check(m.game.L1 === 3 && m.game.L2 === 2 && m.game.C3 === 1, 'เก็บดาวดีที่สุด');
check(stable(merge(A, B)) === stable(merge(B, A)) && stable(merge(m, A)) === stable(m), 'สลับลำดับและรวมซ้ำได้');
check(merge({}, {}).game === undefined, 'ไม่มีข้อมูลไม่สร้างคีย์');

/* ---------- การต่อไฟล์ ---------- */
const read = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const html = read('game.html');
check(/data-page="game"/.test(html) && /id="gm-root"/.test(html) && /css\/game\.css/.test(html) && /js\/game\.js/.test(html) && /js\/rewards\.js/.test(html) && /katex/.test(html), 'game.html ครบ');
check(/href="game\.html"/.test(read('index.html')) && /game\.html">เกมผจญภัย/.test(read('js/app.js')), 'ลิงก์หน้าแรกและท้ายเว็บ');
check(/'game'\];/.test(read('js/sync.js')) && /'game'\];/.test(read('js/auth.js')), 'game อยู่ใน PLAIN และ USER_KEYS');
check(/เกมผจญภัยปราบบอส/.test(read('js/rewards.js')), 'ตาราง XP');

/* ---------- โจทย์ที่มี <b> ในหน้าเดิมต้องไม่โชว์แท็กเป็นตัวหนังสือ ---------- */
// DS.fmtQ ในหน้าเดิมใช้กติกาเดียวกับ Game.fmt: ยอมเฉพาะ <b>
check(read('js/app.js').includes("const fmtQ = (s) => esc(s).replace(/&lt;(\\/?)b&gt;/g, '<$1b>');"), 'app.js ต้องมี fmtQ');
data.lessons.forEach((l) => (l.quiz || []).forEach((q) => check(!/&lt;\/?[a-z]/i.test(G.fmt(q.q)), 'แท็กเหลือเป็นตัวหนังสือ ' + q.id)));
['js/lesson.js', 'js/daily.js', 'js/review.js'].forEach((f) => check(read(f).includes('DS.fmtQ(') && !/esc\((q|item)\.q\)/.test(read(f)), f + ' ต้องใช้ DS.fmtQ'));

console.log('ตรวจ ' + n + ' รายการ, ผิด ' + bad);
process.exit(bad ? 1 : 0);
