/* ตรวจคำตอบของโจทย์ทุกข้อใน data/lessons.json ด้วยการคำนวณใหม่อิสระจากตัวเว็บ
   วิธีใช้: node tools/verify-answers.js
   ตรวจอะไรบ้าง
   1) calcs ของตัวอย่าง/ลองทำเอง: คำนวณจากชุดข้อมูลแล้วเทียบกับค่าที่คาดไว้ (expect)
   2) คำตอบตัวเลขของ "ลองทำเอง" ตรงกับผลคำนวณ และข้อความเฉลยของตัวอย่างมีตัวเลขเหล่านั้นอยู่
   3) ปรนัย: ดัชนีคำตอบอยู่ในช่วง มี 4 ตัวเลือก ไม่ซ้ำกัน และมีคำอธิบาย
   4) โครงสร้าง: จำนวนตัวอย่าง 4–6 ข้อ ลองทำเอง 3–5 ข้อ ปรนัย 3–5 ข้อ ไม่มีข้อความ placeholder
   ออกด้วย exit code 1 ถ้าพบข้อผิดพลาด */
const fs = require('fs');
const path = require('path');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'lessons.json'), 'utf8'));

let errors = 0, checks = 0;
const fail = (m) => { errors++; console.log('  ✗ ' + m); };
const ok = () => { checks++; };

/* ---- ฟังก์ชันสถิติ (เขียนใหม่ทั้งหมดที่นี่ ไม่ใช้โค้ดของเว็บ) ---- */
const sum = (a) => a.reduce((x, y) => x + y, 0);
const sorted = (a) => a.slice().sort((x, y) => x - y);
const freq = (a) => { const m = new Map(); a.forEach((v) => m.set(v, (m.get(v) || 0) + 1)); return m; };
const near = (x, y) => Math.abs(x - y) < 1e-9;
const OPS = {
  count: (d) => d.length,
  min: (d) => Math.min(...d),
  max: (d) => Math.max(...d),
  range: (d) => Math.max(...d) - Math.min(...d),
  sum: (d) => sum(d),
  mean: (d) => sum(d) / d.length,
  median: (d) => { const s = sorted(d), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; },
  mode: (d) => { const f = freq(d); const mx = Math.max(...f.values()); const ms = [...f].filter(([, c]) => c === mx).map(([v]) => v); return ms.length === 1 ? ms[0] : NaN; },
  modeCount: (d) => Math.max(...freq(d).values()),
  countGt: (d, a) => d.filter((v) => v > a).length,
  countGe: (d, a) => d.filter((v) => v >= a).length,
  countLt: (d, a) => d.filter((v) => v < a).length,
  countLe: (d, a) => d.filter((v) => v <= a).length,
  countBetween: (d, a) => d.filter((v) => v >= a[0] && v <= a[1]).length,
  countEq: (d, a) => d.filter((v) => v === a).length,
  pctGt: (d, a) => (d.filter((v) => v > a).length / d.length) * 100,
  distinctAll: (d) => new Set(d).size === d.length,
  // ควอร์ไทล์ข้อมูลไม่แจกแจง: ตำแหน่ง r(N+1)/4 แล้วไล่ค่าระหว่างตัวที่คร่อม
  q: (d, r) => { const s = sorted(d), n = s.length, pos = r * (n + 1) / 4; if (pos <= 1) return s[0]; if (pos >= n) return s[n - 1]; const i = Math.floor(pos); return s[i - 1] + (pos - i) * (s[i] - s[i - 1]); },
  iqr: (d) => OPS.q(d, 3) - OPS.q(d, 1),
  fenceLo: (d) => OPS.q(d, 1) - 1.5 * OPS.iqr(d),
  fenceHi: (d) => OPS.q(d, 3) + 1.5 * OPS.iqr(d),
  outlierCount: (d) => d.filter((v) => v < OPS.fenceLo(d) || v > OPS.fenceHi(d)).length,
  whiskerHi: (d) => Math.max(...d.filter((v) => v <= OPS.fenceHi(d))),
  whiskerLo: (d) => Math.min(...d.filter((v) => v >= OPS.fenceLo(d))),
  qpos: (d, a) => a[0] * (a[1] + 1) / 4
};
/* ตารางแจกแจงความถี่: table = {half, classes:[[lo,hi,f]...]} */
const half = (t) => (t.half == null ? 0.5 : t.half);
const tN = (t) => sum(t.classes.map((c) => c[2]));
const cumTo = (t, i) => sum(t.classes.slice(0, i + 1).map((c) => c[2]));
function gPos(t, pos) {            // สูตร L + I * (pos - F) / f
  let F = 0;
  for (let i = 0; i < t.classes.length; i++) {
    const [lo, hi, f] = t.classes[i];
    if (F + f >= pos) return (lo - half(t)) + ((hi + half(t)) - (lo - half(t))) * (pos - F) / f;
    F += f;
  }
  return NaN;
}
const TOPS = {
  tblN: (t) => tN(t),
  tblLower: (t, i) => t.classes[i][0] - half(t),
  tblUpper: (t, i) => t.classes[i][1] + half(t),
  tblMid: (t, i) => (t.classes[i][0] + t.classes[i][1]) / 2,
  tblCum: (t, i) => cumTo(t, i),
  tblWidth: (t) => t.classes[0][1] - t.classes[0][0] + 2 * half(t),
  tblMax: (t) => Math.max(...t.classes.map((c) => c[2])),
  tblSumIdx: (t, a) => sum(t.classes.slice(a[0], a[1] + 1).map((c) => c[2])),
  tblPctIdx: (t, a) => sum(t.classes.slice(a[0], a[1] + 1).map((c) => c[2])) / tN(t) * 100,
  gQ: (t, r) => gPos(t, r * tN(t) / 4),
  gP: (t, r) => gPos(t, r * tN(t) / 100)
};

/* ตัวดำเนินการที่ใช้ทั้ง item (data/pairs/table) */
const calcExpr = require('./calc-expr.js');
const ITEM_OPS = {
  expr: (it, a) => calcExpr(a),   // ลำดับ อนุกรม แคลคูลัส (ดู tools/calc-expr.js)
  var: (it) => { const m = OPS.mean(it.data); return sum(it.data.map((v) => (v - m) ** 2)) / it.data.length; },
  varS: (it) => { const m = OPS.mean(it.data); return sum(it.data.map((v) => (v - m) ** 2)) / (it.data.length - 1); },
  sd: (it) => Math.sqrt(ITEM_OPS.var(it)),
  sdS: (it) => Math.sqrt(ITEM_OPS.varS(it)),
  cv: (it) => ITEM_OPS.sd(it) / OPS.mean(it.data) * 100,
  sdFromSums: (it, a) => Math.sqrt(a[2] / a[0] - (a[1] / a[0]) ** 2),
  sdLin: (it, a) => Math.abs(a[0]) * (a[2] != null ? a[2] : ITEM_OPS.sd(it)),
  varLin: (it, a) => (a[0] * (a[2] != null ? a[2] : ITEM_OPS.sd(it))) ** 2,
  cvPair: (it, i) => it.pairs[i][1] / it.pairs[i][0] * 100,
  cvSolve: (it, a) => a[0] * a[1] / 100,
  gIqr: (it) => gPos(it.table, 3 * tN(it.table) / 4) - gPos(it.table, tN(it.table) / 4),
  gVar: (it) => { const t = it.table, N = tN(t), mu = ITEM_OPS.gMean(it); return sum(t.classes.map(([lo, hi, f]) => f * ((lo + hi) / 2 - mu) ** 2)) / N; },
  gSd: (it) => Math.sqrt(ITEM_OPS.gVar(it)),
  gVarS: (it) => { const t = it.table, n = tN(t), mu = ITEM_OPS.gMean(it); return sum(t.classes.map(([lo, hi, f]) => f * ((lo + hi) / 2 - mu) ** 2)) / (n - 1); },
  gSdS: (it) => Math.sqrt(ITEM_OPS.gVarS(it)),
  gCv: (it) => ITEM_OPS.gSd(it) / ITEM_OPS.gMean(it) * 100,
  sub: (it, a) => a[0] - a[1],
  ratio: (it, a) => a[0] / a[1],
  pctOf: (it, a) => a[0] / a[1] * 100,
  scaleUp: (it, a) => a[0] * a[2] / a[1],
  countIn: (it, a) => it.data.filter((x) => a.includes(x)).length,
  minus: (it, a) => a[0] - a[1],
  fromPct: (it, a) => a[0] * a[1] / 100,
  chartItem: (it, a) => it.problemVisual.items.find((x) => x[0] === a)[1],
  iconTotal: (it) => it.problemVisual.items.reduce((s, x) => s + x[1], 0) / it.problemVisual.per,
  angleOf: (it, a) => a[0] / a[1] * 360,
  chartTotal: (it, a) => a.reduce((s, x) => s + x[1], 0),
  chartDiff: (it, a) => ITEM_OPS.chartItem(it, a[0]) - ITEM_OPS.chartItem(it, a[1]),
  chartPct: (it, a) => ITEM_OPS.chartItem(it, a) / it.problemVisual.items.reduce((s, x) => s + x[1], 0) * 100,
  ratio: (it, a) => a[0] / a[1],
  remain: (it, a) => a.slice(1).reduce((r, x) => r - x, a[0]),
  pctWhere: (it, a) => it.data.filter((x) => x === a).length / it.data.length * 100,
  pctChange: (it, a) => (a[1] - a[0]) / a[0] * 100,
  pctDrop: (it, a) => (a[0] - a[1]) / a[0] * 100,
  visualRatio: (it, a) => (a[1] - a[2]) / (a[0] - a[2]),
  chainPct: (it, a) => (a.reduce((p, x) => p * (1 + x / 100), 1) - 1) * 100,
  chainPrice: (it, a) => a.slice(1).reduce((p, x) => p * (1 + x / 100), a[0]),
  medianGap: (it) => OPS.median(it.data.B) - OPS.median(it.data.A),
  meanDiffs: (it) => sum(it.data.B.map((v, i) => v - it.data.A[i])) / it.data.A.length,
  medDiffs: (it) => OPS.median(it.data.B.map((v, i) => v - it.data.A[i])),
  countPosDiffs: (it) => it.data.B.filter((v, i) => v - it.data.A[i] > 0).length,
  sdCv: (it, a) => Math.sqrt(a[0]) / a[1] * 100,
  sumDev: (it) => { const m = OPS.mean(it.data); return sum(it.data.map((v) => v - m)); },
  solveMissing: (it, a) => a[1] * a[0] - sum(it.data),
  wmean: (it) => sum(it.pairs.map(([x, w]) => x * w)) / sum(it.pairs.map((p) => p[1])),
  pairsMeanX: (it) => sum(it.pairs.map((p) => p[0])) / it.pairs.length,
  cmbMean: (it) => sum(it.pairs.map(([n, m]) => n * m)) / sum(it.pairs.map((p) => p[0])),
  cmbNeed: (it, a) => (a[0] * (sum(it.pairs.map((p) => p[0])) + a[1]) - sum(it.pairs.map(([n, m]) => n * m))) / a[1],
  meanExcludeMax: (it) => { const m = Math.max(...it.data); const r = it.data.filter((v) => v !== m); return sum(r) / r.length; },
  countLtMean: (it) => { const m = OPS.mean(it.data); return it.data.filter((v) => v < m).length; },
  modeList: (it) => { const f = freq(it.data); const mx = Math.max(...f.values()); return [...f].filter(([, c]) => c === mx).map(([v]) => v).sort((x, y) => x - y); },
  gMean: (it) => sum(it.table.classes.map(([lo, hi, f]) => f * (lo + hi) / 2)) / tN(it.table),
  gMed: (it) => gPos(it.table, tN(it.table) / 2),
  gMode: (it) => {
    const cs = it.table.classes, mx = Math.max(...cs.map((c) => c[2])), i = cs.findIndex((c) => c[2] === mx);
    const d1 = cs[i][2] - (i > 0 ? cs[i - 1][2] : 0), d2 = cs[i][2] - (i < cs.length - 1 ? cs[i + 1][2] : 0);
    const L = cs[i][0] - half(it.table), I = cs[i][1] - cs[i][0] + 2 * half(it.table);
    return L + I * d1 / (d1 + d2);
  }
};
function datasetFor(item, calc) {
  if (Array.isArray(item.data)) return item.data;
  if (item.data && calc.on) return item.data[calc.on];
  throw new Error('ไม่พบชุดข้อมูลสำหรับ calc ' + calc.label);
}
function runCalcs(item, label) {
  (item.calcs || []).forEach((c) => {
    let got;
    if (ITEM_OPS[c.op]) got = ITEM_OPS[c.op](c.on && item.data && !Array.isArray(item.data) ? Object.assign({}, item, { data: item.data[c.on] }) : item, c.arg);
    else if (TOPS[c.op]) { if (!item.table) return fail(label + ': ' + c.op + ' ต้องมี table'); got = TOPS[c.op](item.table, c.arg); }
    else if (c.op === 'qpos') got = OPS.qpos(null, c.arg);
    else { const f = OPS[c.op]; if (!f) return fail(label + ': ไม่รู้จัก op ' + c.op); got = f(datasetFor(item, c), c.arg); }
    const match = typeof c.expect === 'boolean' ? got === c.expect
      : Array.isArray(c.expect) ? JSON.stringify(got) === JSON.stringify(c.expect)
      : c.tol ? Math.abs(got - c.expect) <= c.tol : near(got, c.expect);
    if (match) ok(); else fail(label + ' [' + c.label + ']: คำนวณได้ ' + got + ' แต่ในไฟล์เขียน ' + c.expect);
  });
}
// ตรวจว่าคำนวณข้อมูลตรงกับ placeholder ในโจทย์ ({{data}} / {{data:A}}) เพื่อไม่ให้ข้อมูลหลุดชุด
function checkPlaceholders(text, item, label) {
  if (/\{\{table\}\}/.test(text)) { if (item.table && item.table.classes) ok(); else fail(label + ': {{table}} แต่ไม่มี table'); }
  const used = [...text.matchAll(/\{\{data(?::(\w+))?\}\}/g)];
  used.forEach((m) => {
    if (m[1] && !(item.data && item.data[m[1]])) fail(label + ': {{data:' + m[1] + '}} ไม่มีชุดข้อมูล');
    else if (!m[1] && !Array.isArray(item.data)) fail(label + ': {{data}} แต่ data ไม่ใช่อาร์เรย์');
    else ok();
  });
}
// ถ้าโจทย์สร้างตารางจากข้อมูลดิบ (tableFromData) ความถี่ในตารางต้องตรงกับที่นับจากข้อมูลดิบ
function checkTable(item, lab) {
  if (!item.table) return;
  if (item.tableFromData) {
    item.table.classes.forEach(([lo, hi, f]) => {
      const cnt = item.data.filter((v) => v >= lo && v <= hi).length;
      if (cnt === f) ok(); else fail(lab + ': ชั้น ' + lo + '–' + hi + ' นับจากข้อมูลได้ ' + cnt + ' แต่ในตารางเขียน ' + f);
    });
    if (tN(item.table) === item.data.length) ok(); else fail(lab + ': N ในตารางไม่เท่าจำนวนข้อมูลดิบ');
  }
  // ชั้นต้องกว้างเท่ากันและต่อเนื่องกัน (ไม่ซ้อน ไม่เว้น)
  const cs = item.table.classes;
  for (let i = 1; i < cs.length; i++) {
    if (cs[i][0] !== cs[i - 1][1] + 1 && Math.abs(cs[i][0] - cs[i - 1][1] - 2 * half(item.table)) > 1e-9) fail(lab + ': ชั้นที่ ' + (i + 1) + ' ไม่ต่อเนื่องกับชั้นก่อนหน้า');
    else ok();
    if (cs[i][1] - cs[i][0] !== cs[0][1] - cs[0][0]) fail(lab + ': ความกว้างชั้นไม่เท่ากัน'); else ok();
  }
}
const PLACEHOLDER = /(เนื้อหาจะเพิ่ม|coming soon|lorem|TODO|TBD|xxx)/i;
// คาบทบทวน/สอบ: ยอมให้ควิซหรือสรุปยาวกว่าเกณฑ์ได้เฉพาะจำนวนที่ระบุไว้ (จำนวนอื่นยังถือว่าผิด)
const REVIEW_COUNTS = { 420: { summary: 6 }, 538: { quiz: 10 }, 540: { quiz: 12 } };

data.lessons.forEach((L) => {
  if (L.status !== 'ready') return;
  console.log('คาบที่ ' + L.no + ': ' + L.title.replace(/\*/g, ''));
  const ex = L.examples, pr = L.practice, qz = L.quiz;
  if (ex.length >= 4 && ex.length <= 6) ok(); else fail('ตัวอย่างโจทย์ต้อง 4–6 ข้อ (มี ' + ex.length + ')');
  if (pr.length >= 3 && pr.length <= 5) ok(); else fail('ลองทำเอง ต้อง 3–5 ข้อ (มี ' + pr.length + ')');
  const review = REVIEW_COUNTS[L.no] || {};
  if (review.quiz ? qz.length === review.quiz : qz.length >= 3 && qz.length <= 5) ok(); else fail('เช็กความเข้าใจต้อง ' + (review.quiz || '3–5') + ' ข้อ (มี ' + qz.length + ')');
  if (L.objectives.length >= 2 && L.objectives.length <= 3) ok(); else fail('จุดประสงค์ต้อง 2–3 ข้อ');
  if (review.summary ? L.summary.length === review.summary : L.summary.length >= 3 && L.summary.length <= 5) ok(); else fail('สรุปท้ายคาบต้อง ' + (review.summary || '3–5') + ' บรรทัด (มี ' + L.summary.length + ')');
  if (PLACEHOLDER.test(JSON.stringify(L))) fail('พบข้อความ placeholder'); else ok();

  ex.forEach((e) => {
    const lab = e.id;
    runCalcs(e, lab);
    checkTable(e, lab);
    checkPlaceholders(e.problem, e, lab);
    e.steps.forEach((s) => checkPlaceholders(s.body, e, lab));
    if (!e.steps.length || !e.steps.every((s) => s.t && s.body && s.why)) fail(lab + ': ขั้นตอนต้องมี t/body/why ครบทุกขั้น'); else ok();
    if (!e.answer || !e.check || !e.pitfall) fail(lab + ': ขาด answer/check/pitfall'); else ok();
    // ตรวจแผนภาพต้น-ใบที่ครูเขียนอธิบายในขั้นตอน: ใบของทุกต้นต้องตรงกับที่คำนวณจากข้อมูล
    e.steps.filter((s) => s.visual && /^stemleaf/.test(s.visual.type)).forEach((s) => {
      const u = s.visual.leafUnit || 1;
      const sets = [s.visual.use].concat(s.visual.use2 ? [s.visual.use2] : []);
      const allText = e.steps.map((x) => x.body).join(' | ');
      sets.forEach((k) => {
        const arr = k === 'data' ? e.data : e.data[k];
        const rows = new Map();
        sorted(arr).forEach((v) => { const n = Math.round(v / u); const st = Math.floor(n / 10); if (!rows.has(st)) rows.set(st, []); rows.get(st).push(n % 10); });
        rows.forEach((leaves, st) => {
          const spaced = leaves.join(' '), comma = leaves.join(', ');
          if (leaves.length > 1 && !(allText.includes(spaced) || allText.includes(comma))) fail(lab + ': ใบของต้น ' + st + ' (' + spaced + ') ไม่ตรงกับข้อความอธิบาย');
          else ok();
        });
      });
    });
    // ตัวเลขที่คาดหวังใน calcs ที่ตอบคำถามต้องปรากฏในข้อความคำตอบ
    (e.calcs || []).forEach((c) => {
      if (typeof c.expect === 'number' && c.op !== 'range' && !String(e.answer).includes(String(c.expect)) && !/พิสัย|ต่าง/.test(c.label)) {
        // ผลของ pctGt/countGt ฯลฯ ต้องอยู่ในคำตอบ ยกเว้นค่าที่เป็นขั้นกลาง
        console.log('  ℹ ' + lab + ': ค่า ' + c.expect + ' (' + c.label + ') ไม่ปรากฏตรง ๆ ในข้อความคำตอบ — ตรวจด้วยตาอีกครั้ง');
      }
    });
  });

  pr.forEach((p) => {
    const lab = p.id;
    checkPlaceholders(p.q, p, lab);
    runCalcs(p, lab);
    checkTable(p, lab);
    if (p.type === 'number') {
      const c = (p.calcs || [])[0];
      if (!c) fail(lab + ': โจทย์ตัวเลขต้องมี calcs'); else if (Math.abs(c.expect - p.answer) > (p.tol || 1e-9)) fail(lab + ': answer ' + p.answer + ' ไม่ตรง calcs ' + c.expect); else ok();
    } else if (p.type === 'choice') {
      if (p.choices.length === 4 && p.correct >= 0 && p.correct < 4 && new Set(p.choices).size === 4) ok(); else fail(lab + ': ตัวเลือกไม่ถูกต้อง');
    } else fail(lab + ': type ไม่รู้จัก');
    if (!p.solution) fail(lab + ': ไม่มีเฉลย');
  });

  qz.forEach((q) => {
    if (q.choices.length === 4 && q.correct >= 0 && q.correct < 4 && new Set(q.choices).size === 4 && q.explain) ok(); else fail(q.id + ': ปรนัยไม่ถูกต้อง (ต้อง 4 ตัวเลือกไม่ซ้ำ มีคำอธิบาย)');
  });
  // ตรวจเฉพาะเนื้อหาที่คำนวณได้ของ L1-Q2: ต้น 4 ใบ 0 3 3 8 = 40,43,43,48
  const q2 = qz.find((q) => q.id === 'L1-Q2');
  if (q2) { const expected = '40, 43, 43, 48'; if (q2.choices[q2.correct] === expected) ok(); else fail('L1-Q2: ตัวเลือกที่ถูกควรเป็น ' + expected); }

  // ข้อมูลของ warmup ต้องตรงกับตัวอย่างที่ 1 (ข้อความโจทย์บอกว่าเป็นชุดเดียวกัน)
  const e1 = ex[0];
  if (L.no === 1) {
    if (JSON.stringify(sorted(L.warmup.data)) === JSON.stringify(sorted(e1.data))) ok(); else fail('ข้อมูลชวนคิดไม่ตรงตัวอย่างที่ 1');
  }
});

/* ---------- โครงสร้างหลายบท: เลขคาบ กลุ่ม และไฟล์หน้าบทเรียน ---------- */
{
  console.log('โครงสร้างหลายบท');
  const nos = new Set(), ids = new Set();
  data.lessons.forEach((L) => {
    const lab = 'คาบรหัส ' + L.no;
    if (nos.has(L.no)) fail(lab + ': รหัสคาบซ้ำ'); else { nos.add(L.no); ok(); }
    const want = L.chapter === 3 ? L.period : L.chapter * 100 + L.period;   // บทที่ 3 คงรหัสเดิม 1–14 เพื่อไม่ให้ความก้าวหน้าเดิมหาย
    if (L.no === want) ok(); else fail(lab + ': รหัสไม่ตรงกับบท ' + L.chapter + ' คาบ ' + L.period);
    const g = data.groups.find((x) => x.id === L.group);
    if (g && g.chapter === L.chapter && L.period >= g.from && L.period <= g.to) ok(); else fail(lab + ': กลุ่ม ' + L.group + ' ไม่ตรงกับบทหรือช่วงคาบ');
    (L.examples || []).concat(L.practice || [], L.quiz || []).forEach((it) => { if (ids.has(it.id)) fail('id ซ้ำ: ' + it.id); else { ids.add(it.id); ok(); } });
    // ตัวแทนข้อมูลต้องเป็นรูปแบบที่หน้าเว็บแทนค่าได้ (ชื่อชุดเป็นอักษรอังกฤษหรือตัวเลข)
    const odd = (JSON.stringify(L).match(/\{\{[^}]*\}\}/g) || []).filter((m) => !/^\{\{(table|data(:\w+)?)\}\}$/.test(m));
    if (odd.length) fail(lab + ': ตัวแทนข้อมูลผิดรูป ' + odd.join(' ')); else ok();
    // สูตรที่เครื่องหมาย \ หายจะกลายเป็นอักขระควบคุม (เช่น \b \t \f) ทำให้หน้าเว็บแสดงสูตรผิด
    let ctrl = 0;
    const scan = (o) => { if (typeof o === 'string') { if (/[\u0000-\u0009\u000b-\u001f]/.test(o)) ctrl++; } else if (o && typeof o === 'object') Object.values(o).forEach(scan); };
    scan(L);
    if (ctrl) fail(lab + ': พบอักขระควบคุมในข้อความ ' + ctrl + ' แห่ง'); else ok();
    // แผนภูมิรูปภาพต้องแสดงได้ด้วยรูปเต็มหรือครึ่งรูป ส่วนวงกลมมีได้ไม่เกิน 5 หมวด (ชุดสีที่ตรวจแล้ว)
    const charts = (o) => {
      if (!o || typeof o !== 'object') return;
      if (o.type === 'pictograph') { if (o.per > 0 && o.items.every(([, n]) => n >= 0 && Number.isInteger(n * 2 / o.per))) ok(); else fail(lab + ': แผนภูมิรูปภาพมีจำนวนที่ใช้รูปเต็มหรือครึ่งรูปไม่ได้'); }
      if (o.type === 'pie') { if (o.items.length >= 1 && o.items.length <= 5 && o.items.every(([, n]) => n > 0) && ['pct', 'angle', 'count', 'none'].includes(o.show)) ok(); else fail(lab + ': ข้อกำหนดแผนภูมิวงกลมไม่ถูกต้อง'); }
      if (o.type === 'bar') {
        const lo = o.start || 0, step = o.step, hasStep = step > 0;
        // ถ้าไม่แสดงตัวเลขปลายแท่ง ค่าทุกค่าต้องตรงขีดบนแกน นักเรียนจึงอ่านได้แน่นอน
        const readable = o.values || (hasStep && o.items.every(([, n]) => Number.isInteger((n - lo) / step)));
        if (['v', 'h'].includes(o.dir) && o.items.length >= 1 && o.items.every(([, n]) => n >= lo) && readable) ok(); else fail(lab + ': ข้อกำหนดแผนภูมิแท่งไม่ถูกต้อง หรืออ่านค่าจากแกนไม่ได้');
      }
      Object.values(o).forEach(charts);
    };
    charts(L);
    if (L.status === 'ready') {
      const file = path.join(__dirname, '..', 'lessons', 'lesson-' + String(L.no).padStart(2, '0') + '.html');
      if (fs.existsSync(file) && fs.readFileSync(file, 'utf8').includes('data-lesson="' + L.no + '"')) ok(); else fail(lab + ': ไม่พบไฟล์หน้าบทเรียน หรือ data-lesson ไม่ตรง');
    }
  });
  data.chapters.forEach((c) => {
    const ps = data.lessons.filter((l) => l.chapter === c.no).map((l) => l.period);
    if (ps.length && ps.every((p, i) => p === i + 1)) ok(); else fail('บทที่ ' + c.no + ': เลขคาบต้องเรียง 1, 2, 3, … (' + ps.join(',') + ')');
  });
  const three = data.lessons.filter((l) => l.chapter === 3);
  if (three.length === 14 && three.every((l, i) => l.no === i + 1 && l.status === 'ready')) ok(); else fail('บทที่ 3 ต้องมีคาบรหัส 1–14 เปิดครบ');
}

/* ---------- แบบทดสอบก่อน/หลังเรียน (data/pretest*.json) ---------- */
['pretest', 'pretest-c1', 'pretest-c2', 'pretest-c4', 'pretest-c5'].forEach((name) => {
  const pre = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', name + '.json'), 'utf8'));
  console.log('แบบทดสอบก่อน/หลังเรียน (' + name + ')');
  const built = fs.readFileSync(path.join(__dirname, '..', 'data', name + '.js'), 'utf8');
  if (built.includes(JSON.stringify(pre))) ok(); else fail(name + '.js ไม่ตรงกับ ' + name + '.json (รัน node tools/build-data.js)');
  if (pre.items.length === 20) ok(); else fail('แบบทดสอบต้องมี 20 ข้อ (มี ' + pre.items.length + ')');
  const topicIds = new Set(pre.topics.map((t) => t.id));
  const ids = new Set();
  pre.items.forEach((it) => {
    const lab = it.id;
    if (ids.has(it.id)) fail(lab + ': id ซ้ำ'); else { ids.add(it.id); ok(); }
    if (topicIds.has(it.topic)) ok(); else fail(lab + ': topic ไม่ถูกต้อง');
    if (it.choices.length === 4 && it.correct >= 0 && it.correct < 4 && new Set(it.choices).size === 4 && it.explain && it.q) ok(); else fail(lab + ': ตัวเลือกไม่ถูกต้อง (ต้อง 4 ตัวเลือกไม่ซ้ำ มีเฉลยอธิบาย)');
    checkPlaceholders(it.q, it, lab);
    runCalcs(it, lab);
    checkTable(it, lab);
    if (it.answerNum != null) {
      const c = (it.calcs || [])[0];
      if (!c) fail(lab + ': มี answerNum แต่ไม่มี calcs');
      else if (Math.abs(c.expect - it.answerNum) > 1e-9) fail(lab + ': answerNum ' + it.answerNum + ' ไม่ตรง calcs ' + c.expect);
      else ok();
      const val = (ch) => parseFloat(String(ch).replace(/,/g, ''));
      if (Math.abs(val(it.choices[it.correct]) - it.answerNum) < 1e-9) ok(); else fail(lab + ': ตัวเลือกที่ถูก "' + it.choices[it.correct] + '" ไม่ตรงค่าที่คำนวณได้ ' + it.answerNum);
      it.choices.forEach((ch, i) => { if (i !== it.correct && Math.abs(val(ch) - it.answerNum) < 1e-9) fail(lab + ': ตัวเลือกที่ ' + (i + 1) + ' เท่ากับคำตอบที่ถูก'); });
      if (!String(it.explain).includes(String(it.answerNum))) console.log('  ℹ ' + lab + ': ค่า ' + it.answerNum + ' ไม่ปรากฏตรง ๆ ในคำอธิบาย — ตรวจด้วยตาอีกครั้ง');
    }
    if (it.pairs && !(it.calcs || []).length) fail(lab + ': มี pairs แต่ไม่มี calcs');
  });
  const per = {}; pre.items.forEach((it) => { per[it.topic] = (per[it.topic] || 0) + 1; });
  console.log('  จำนวนข้อต่อหัวข้อ: ' + JSON.stringify(per));
  console.log('  ตำแหน่งคำตอบ ก/ข/ค/ง: ' + [0, 1, 2, 3].map((k) => pre.items.filter((it) => it.correct === k).length).join('/'));
});

/* ---------- โจทย์ฝึกเพิ่มที่สุ่มตัวเลข (js/drills.js) ----------
   สุ่มโจทย์ทุกชนิด ทุกระดับ หลายร้อยชุด แล้วคำนวณเฉลยใหม่ด้วยโค้ดชุดอื่น (OPS/TOPS/ITEM_OPS ด้านบน) เทียบกับเฉลยของตัวสร้างโจทย์ */
{
  const Drills = require(path.join(__dirname, '..', 'js', 'drills.js'));
  console.log('โจทย์ฝึกเพิ่ม (สุ่ม)');
  const SEEDS = 120;
  let bad = 0;
  // ชนิดของภาคเรียนที่ 1 (calc.op = 't1') และภาคเรียนที่ 2 บทที่ 1–2 ('s2') ตรวจแยกด้วย tools/verify-drills-t1.js และ verify-drills-s2.js
  const statTypes = Drills.TYPES.filter((t) => !['t1', 's2'].includes(Drills.make(t, 1, 1).calc.op));
  statTypes.forEach((type) => {
    for (let lv = 1; lv <= 3; lv++) {
      for (let k = 1; k <= SEEDS; k++) {
        const o = Drills.make(type, lv, k * 7919 + lv * 31);
        const lab = type + ' L' + lv + ' seed ' + o.seed;
        if (!o || o.answer == null || !isFinite(o.answer) || !o.solution || !o.q) { fail(lab + ': โจทย์ไม่สมบูรณ์'); bad++; continue; }
        const item = { data: o.data, table: o.table, pairs: o.pairs };
        const c = o.calc;
        let got;
        if (c.op === 'minCv') got = Math.min(ITEM_OPS.cvPair(item, 0), ITEM_OPS.cvPair(item, 1));
        else if (ITEM_OPS[c.op]) got = ITEM_OPS[c.op](item, c.arg);
        else if (TOPS[c.op]) got = TOPS[c.op](item.table, c.arg);
        else if (OPS[c.op]) got = OPS[c.op](item.data, c.arg);
        else { fail(lab + ': ไม่รู้จัก op ' + c.op); bad++; continue; }
        if (near(got, o.answer)) ok(); else { fail(lab + ': คำนวณซ้ำได้ ' + got + ' แต่ตัวสร้างเฉลย ' + o.answer + '\n    ' + o.q); bad++; }
        // ข้อมูลที่ใช้ต้องปรากฏในข้อความโจทย์ (กันข้อมูลหลุดชุด); ตารางต้องมี {{table}}
        if (o.data && type !== 'meanAdd') { const t = o.q.replace(/<[^>]+>/g, ''); if (o.data.every((v) => new RegExp('(^|[^0-9.-])' + String(v).replace('-', '\\-') + '([^0-9.]|$)').test(t))) ok(); else { fail(lab + ': ข้อมูลไม่ครบในข้อความโจทย์'); bad++; } }
        if (o.table) { if (/\{\{table\}\}/.test(o.q)) ok(); else fail(lab + ': ไม่มี {{table}}'); checkTable({ table: o.table }, lab); }
        if (o.pairs && !o.pairs.every((p) => o.q.replace(/<[^>]+>/g, '').includes(String(p[0])))) { fail(lab + ': ค่าใน pairs ไม่ตรงโจทย์'); bad++; }
        if (type === 'outCount' && (o.answer < 1)) fail(lab + ': ต้องมีค่าผิดปกติอย่างน้อย 1 ค่า');
        if (type === 'sdpop' && lv === 1 && !Number.isInteger(o.answer)) fail(lab + ': ระดับง่ายควรได้ σ ลงตัว');
      }
    }
  });
  // ทุกคาบที่อ้างถึงต้องมีชนิดโจทย์ที่มีจริง
  Object.keys(Drills.BY_LESSON).forEach((no) => Drills.BY_LESSON[no].forEach((t) => { if (Drills.TYPES.includes(t)) ok(); else fail('คาบ ' + no + ': ไม่มีชนิดโจทย์ ' + t); }));
  console.log('  สุ่มแล้ว ' + statTypes.length + ' ชนิด × 3 ระดับ × ' + SEEDS + ' ชุด');
}

/* ---------- เฉลยครูในใบกิจกรรมคาบ 13 (js/worksheet.js คำนวณสดด้วย Stats) เทียบกับโค้ดตรวจอีกชุด ---------- */
{
  const Stats = require(path.join(__dirname, '..', 'js', 'stats.js'));
  const L13 = data.lessons.find((l) => l.no === 13);
  console.log('ใบกิจกรรมคาบ 13: เฉลยครู');
  [0, 1, 2].forEach((i) => {
    const d = L13.examples[i].data, x = Stats.describe(d), lab = 'ชุด ' + (i + 1);
    const pairs = [['n', x.n, d.length], ['min', x.min, OPS.min(d)], ['max', x.max, OPS.max(d)], ['Q1', x.q1, OPS.q(d, 1)], ['Q3', x.q3, OPS.q(d, 3)], ['IQR', x.iqr, OPS.iqr(d)], ['fenceLo', x.fenceLo, OPS.fenceLo(d)], ['fenceHi', x.fenceHi, OPS.fenceHi(d)],
      ['outliers', x.outliers.length, OPS.outlierCount(d)], ['mean', x.mean, OPS.mean(d)], ['median', x.median, OPS.median(d)], ['σ', x.sdP, ITEM_OPS.sd({ data: d })], ['s', x.sdS, ITEM_OPS.sdS({ data: d })], ['CV', x.cvP, ITEM_OPS.cv({ data: d })]];
    pairs.forEach(([k, a, b]) => { if (Math.abs(a - b) < 1e-9) ok(); else fail(lab + ' ' + k + ': worksheet ' + a + ' ≠ ตรวจซ้ำ ' + b); });
  });
  if (fs.existsSync(path.join(__dirname, '..', 'worksheet13.html')) && /worksheet13\.html/.test(JSON.stringify(L13.concept))) ok(); else fail('ไม่พบหน้า worksheet13.html หรือลิงก์จากคาบ 13');
}

/* ---------- ใบกิจกรรมคาบ 14: น้ำหนักเกณฑ์ที่ดึงจากโจทย์ L14-E5 ต้องตรงกับเฉลย ---------- */
{
  const L14 = data.lessons.find((l) => l.no === 14);
  console.log('ใบกิจกรรมคาบ 14: เกณฑ์ประเมินเพื่อน');
  const ex = L14.examples.find((e) => e.id === 'L14-E5');
  const cr = ex.problem.split('ดังนี้')[1].split('|').map((s) => s.trim().match(/^(.+?)\s+คะแนน\s+(\d+)\s+น้ำหนัก\s+(\d+)/)).filter(Boolean).map((m) => ({ eg: +m[2], w: +m[3] }));
  if (cr.length === 5) ok(); else fail('อ่านเกณฑ์ได้ ' + cr.length + ' ข้อ (ต้องเป็น 5)');
  if (cr.reduce((a, c) => a + c.w, 0) === 100) ok(); else fail('น้ำหนักรวมไม่เท่ากับ 100');
  const num = cr.reduce((a, c) => a + c.eg * c.w, 0), den = cr.reduce((a, c) => a + c.w, 0);
  const expected = ex.calcs.find((c) => c.op === 'wmean').expect;
  if (Math.abs(Math.round(num / den * 10) / 10 - expected) < 1e-9) ok(); else fail('เฉลี่ยถ่วงน้ำหนัก ' + num / den + ' ≠ ' + expected);
  if (/82\.5/.test(ex.answer) && Math.abs(num / den / 4 * 100 - 82.5) < 1e-9) ok(); else fail('ร้อยละในเฉลยไม่ตรง');
  const tables = L14.concept.filter((b) => b.type === 'table'), lists = L14.concept.filter((b) => b.type === 'list');
  if (tables.length >= 2 && tables[0].rows.length === 5 && tables[1].rows.length === 6 && lists.length >= 2) ok(); else fail('โครงสร้างบทเรียนคาบ 14 ไม่ตรงกับที่ worksheet14.js ใช้');
  if (fs.existsSync(path.join(__dirname, '..', 'worksheet14.html')) && /worksheet14\.html/.test(JSON.stringify(L14.concept))) ok(); else fail('ไม่พบหน้า worksheet14.html หรือลิงก์จากคาบ 14');
}

/* ---------- ภารกิจนักสืบข้อมูล: ตรวจเฉลยตัวเลขด้วยการคิดซ้ำแบบตรง ๆ ไม่ผ่านโค้ดของหน้าเว็บ ---------- */
{
  const Det = require(path.join(__dirname, '..', 'js', 'detective-data.js'));
  console.log('ภารกิจนักสืบข้อมูล');
  const sorted = (a) => a.slice().sort((x, y) => x - y);
  const expect = {
    m1: Math.round((56 - 52) / 52 * 1000) / 10,                       // 7.7
    m2: Math.round((120 - 84) / 84 * 1000) / 10,                      // 42.9
    m3: 200 / 1600 * 100,                                             // 12.5
    m4: (() => { const s = sorted([15, 15, 16, 18, 20, 186]); return (s[2] + s[3]) / 2; })(),   // 17
    m5: (6 - 4) / 4 * 100                                             // 50
  };
  if (Det.MISSIONS.length === 5) ok(); else fail('ต้องมี 5 ภารกิจ');
  Det.MISSIONS.forEach((m) => {
    if (Math.abs(Det.answer(m) - expect[m.id]) < 1e-9) ok(); else fail(m.id + ': เฉลย ' + Det.answer(m) + ' ≠ ' + expect[m.id]);
    if (Det.check(m, expect[m.id]) && !Det.check(m, expect[m.id] + 1) && !Det.check(m, NaN)) ok(); else fail(m.id + ': ตัวตรวจคำตอบผิด');
    if (Det.TRICKS[m.trick]) ok(); else fail(m.id + ': กลลวงไม่อยู่ในรายการ');
    const c = m.chart, h = m.honest;
    if ((c.type === 'pie' || c.values.every((v) => v >= c.axisMin && v <= c.axisMax)) && (h.type === 'pie' || h.values.every((v) => v >= h.axisMin && v <= h.axisMax))) ok(); else fail(m.id + ': ค่าอยู่นอกแกนกราฟ');
    if (m.trick === 'axis' ? (c.axisMin > 0 && h.axisMin === 0) : true) ok(); else fail(m.id + ': กราฟแกนตัดต้องมีกราฟจริงเริ่ม 0');
    if (/[<>]/.test(m.explain(m.chart, Det.answer(m), Det.lieFactor(m)))) fail(m.id + ': คำอธิบายมีอักขระ HTML'); else ok();
  });
  // ตัวเลขที่ปรากฏในเรื่องเล่า/คำอธิบายต้องตรงกับข้อมูล
  const M = (id) => Det.MISSIONS.find((m) => m.id === id);
  const lie1 = (56 - 50) / (52 - 50);
  if (Math.abs(Det.lieFactor(M('m1')) - lie1) < 1e-9 && lie1 === 3) ok(); else fail('m1: ตัวคูณภาพลวงตาไม่ตรง');
  if (M('m4').chart.values.reduce((a, b) => a + b, 0) / 6 === 45) ok(); else fail('m4: ค่าเฉลี่ยในโฆษณาต้องเป็น 45');
  if (/86/.test(M('m3').story) && M('m3').chart.values[0] + M('m3').chart.values[1] === 100 && /200/.test(M('m3').story) && /1,600/.test(M('m3').story)) ok(); else fail('m3: เรื่องเล่ากับข้อมูลไม่ตรงกัน');
  if ((4 - 1) / 1 * 100 === 300 && /300%/.test(M('m5').title)) ok(); else fail('m5: 300% ไม่ตรง');
  const y12 = M('m2').honest.values; if (y12.length === 12 && M('m2').chart.values.join() === y12.slice(5, 8).join()) ok(); else fail('m2: ช่วงที่ตัดมาไม่ตรงกับข้อมูลทั้งปี');
  if (/detective\.html/.test(JSON.stringify(data.lessons.find((l) => l.no === 12).concept)) && fs.existsSync(path.join(__dirname, '..', 'detective.html'))) ok(); else fail('ไม่พบหน้า detective.html หรือลิงก์จากคาบ 12');
}

/* ---------- เสียงอ่านประกอบ: แปลงสูตรเป็นคำอ่านต้องถูกต้อง และ "ทุกสูตรในบทเรียน" ต้องแปลงได้โดยไม่เหลือรหัส TeX ---------- */
{
  const T = require(path.join(__dirname, '..', 'js', 'tts-math.js'));
  console.log('เสียงอ่านประกอบ: คำอ่านสูตร');
  const cases = [
    ['\\bar{x}=\\dfrac{\\sum_{i=1}^{N} x_i}{N}', 'x บาร์ เท่ากับ , ผลรวมของ จาก i เท่ากับ 1 ถึง N ของ x ตัวที่ i ส่วน N ,'],
    ['\\text{IQR}=Q_3-Q_1', 'IQR เท่ากับ Q ตัวที่ 3 ลบ Q ตัวที่ 1'],
    ['\\sigma^2=\\sqrt{\\sigma^2}', 'ซิกมา ยกกำลังสอง เท่ากับ รากที่สองของ ซิกมา ยกกำลังสอง'],
    ['\\text{C.V.}=\\dfrac{\\sigma}{\\mu}\\times 100\\%', 'C.V. เท่ากับ , ซิกมา ส่วน มิว , คูณ 100 เปอร์เซ็นต์'],
    ['x_{\\max}-x_{\\min}', 'x สูงสุด ลบ x ต่ำสุด']
  ];
  cases.forEach(([src, want]) => { const got = T.tex(src).replace(/ ,/g, ' ,').replace(/, /g, ', '); const norm = (v) => v.replace(/\s*,\s*/g, ' , ').replace(/\s+/g, ' ').trim(); if (norm(got) === norm(want)) ok(); else fail('คำอ่าน "' + src + '" ได้ "' + got + '"'); });
  // ทุกสูตรในบทเรียน: ผลลัพธ์ต้องไม่มี \ { } ^ _ หลงเหลือ
  const texes = [];
  const scan = (o) => { if (Array.isArray(o)) o.forEach(scan); else if (o && typeof o === 'object') Object.keys(o).forEach((k) => { if (k === 'tex' && typeof o[k] === 'string') texes.push(o[k]); else scan(o[k]); }); };
  scan(data.lessons);
  const inline = JSON.stringify(data.lessons).match(/\$[^$]+\$/g) || [];
  texes.concat(inline.map((s) => s.replace(/\\\\/g, '\\').replace(/^\$|\$$/g, ''))).forEach((src) => {
    const g = T.tex(src);
    if (/[\\{}^_]/.test(g) || !g) fail('สูตรแปลงไม่สมบูรณ์: ' + src + ' → ' + g); else ok();
  });
  console.log('  ตรวจสูตร ' + (texes.length + inline.length) + ' สูตร');
  const longText = 'ก'.repeat(500) + ' ' + 'ข '.repeat(200);
  if (T.chunks(longText, 120).every((c) => c.length <= 120) && T.chunks(longText, 120).join('').replace(/\s/g, '').length === longText.replace(/\s/g, '').length) ok(); else fail('การแบ่งท่อนข้อความทำให้ข้อความหายหรือยาวเกิน');
}

// คำใบ้และคำอธิบายจุดผิด (ตรวจทุกข้อที่มี)
{
  let n = 0;
  const hasNum = (text, v) => (String(text).match(/\d+(\.\d+)?/g) || []).some((t) => Number(t) === v);
  // คำใบ้ที่ไม่เขียนตัวเลขคำตอบตรง ๆ แต่เขียนการคำนวณขั้นสุดท้ายไว้ครบ (เช่น 15 ÷ 3) หรือเขียนคำตอบติดลบ
  const spells = (text, ans) => {
    const s = String(text).replace(/\\d?frac\{(-?[\d.]+)\}\{(-?[\d.]+)\}/g, '($1)/($2)').replace(/\\times|×|\\cdot/g, '*').replace(/\\div|÷/g, '/').replace(/−/g, '-');
    if (ans < 0 && new RegExp('(=\\s*|\\$)-\\s?' + Math.abs(ans) + '(?![\\d.])\\s*(\\$|$)').test(s)) return true;
    return (s.match(/(?<![a-zA-Z\d_^{.\\])[-(]*\d+(?:\.\d+)?\)?(?:\s*[-+*/]\s*\(?-?\d+(?:\.\d+)?\)?)+(?![\d.a-zA-Z_^{(\\])/g) || []).some((e) => {
      try { return Math.abs(Function('return (' + e + ')')() - ans) < 1e-9; } catch (x) { return false; }   // วงเล็บไม่ครบ
    });
  };
  data.lessons.forEach((L) => {
    (L.practice || []).concat(L.quiz || []).forEach((it) => {
      if (!it.hints && !it.traps && !it.wrong) return;
      const ans = it.choices ? Number(String(it.choices[it.correct]).replace(/\$/g, '')) : it.answer;
      if (isFinite(ans)) { if ((it.hints || []).concat((it.traps || []).map((t) => t.msg)).some((t) => spells(t, ans))) fail(it.id + ' (คำใบ้): คำใบ้เขียนการคำนวณที่ได้คำตอบพอดี'); else ok(); }
      n++;
      const lab = it.id + ' (คำใบ้)', isChoice = !!it.choices;
      if (it.hints) {
        if (it.hints.length === 3 && it.hints.every((h) => typeof h === 'string' && h.trim())) ok(); else fail(lab + ': คำใบ้ต้องมี 3 ระดับ');
        if (!isChoice) { if (it.hints.some((h) => hasNum(h, it.answer))) fail(lab + ': คำใบ้มีตัวเลขคำตอบ'); else ok(); }
        else { if (it.hints.some((h) => h.includes(it.choices[it.correct]))) fail(lab + ': คำใบ้มีข้อความคำตอบ'); else ok(); }
      }
      if (it.traps) {
        if (isChoice) fail(lab + ': traps ใช้กับข้อเติมตัวเลขเท่านั้น'); else ok();
        const seen = new Set();
        it.traps.forEach((t) => {
          if (Math.abs(t.v - it.answer) <= (it.tol || 1e-6)) fail(lab + ': ค่าผิด ' + t.v + ' ตรงกับคำตอบที่ถูก'); else ok();
          if (seen.has(t.v)) fail(lab + ': ค่าผิดซ้ำ ' + t.v); else ok();
          seen.add(t.v);
          if (!t.msg || hasNum(t.msg, it.answer)) fail(lab + ': ข้อความของค่า ' + t.v + ' ว่างหรือบอกคำตอบ'); else ok();
        });
      }
      if (it.wrong) {
        if (isChoice && it.wrong.length === it.choices.length) ok(); else fail(lab + ': wrong ต้องมีครบทุกตัวเลือก');
        it.wrong.forEach((m, k) => {
          if (k === it.correct) { if (m === null) ok(); else fail(lab + ': ตัวเลือกที่ถูกต้องต้องเป็น null'); }
          else if (m && !m.includes(it.choices[it.correct])) ok(); else fail(lab + ': ตัวเลือกที่ ' + (k + 1) + ' ไม่มีคำอธิบาย หรือบอกคำตอบ');
        });
      }
    });
  });
  console.log('  ตรวจคำใบ้/จุดผิด ' + n + ' ข้อ');
}

/* ---- ที่มาของตัวเลขที่ไฮไลต์: ข้อความต้องมีจริง และเลขที่ครอบต้องตรงกับค่าในช่องที่ชี้ ---- */
{
  let n = 0;
  const nums = (t) => (String(t).replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(\.\d+)?/g) || []).map(Number);
  const near = (a, b) => Math.abs(a - b) < 1e-6;
  const cellValues = (table, r, col) => {
    const h = table.half == null ? 0.5 : table.half;
    let cum = 0;
    const rows = table.classes.map((c) => { cum += c[2]; const x = (c[0] + c[1]) / 2; return { limit: [c[0], c[1]], boundary: [c[0] - h, c[1] + h, c[1] - c[0] + 2 * h], mid: [x], f: [c[2]], cum: [cum], fx: [c[2] * x], fx2: [c[2] * x * x] }; });
    if (r === 'tot') return ['f', 'fx', 'fx2'].includes(col) ? [rows.reduce((a, o) => a + o[col][0], 0)] : null;
    return rows[r] && rows[r][col] ? rows[r][col] : null;
  };
  const check = (lab, it, text, refs) => {
    const used = [];
    refs.forEach((ref) => {
      n++;
      const [rows, col, tag, ...finds] = ref;
      let allowed = [];
      if (rows === 'd') {
        if (!Array.isArray(it.data) || !col.every((v) => it.data.includes(v))) fail(lab + ': ค่าข้อมูลดิบที่อ้างไม่มีในข้อมูล');
        allowed = col;
      } else {
        const list = rows === '*' ? it.table.classes.map((c, i) => i) : [].concat(rows);
        list.forEach((r) => { const v = it.table && cellValues(it.table, r, col); if (!v) fail(lab + ': ไม่มีช่อง แถว ' + r + ' คอลัมน์ ' + col); else allowed = allowed.concat(v); });
      }
      finds.forEach((f) => {
        const plain = f.replace(/[⟦⟧]/g, ''), at = text.indexOf(plain);
        if (at < 0) { fail(lab + ': ไม่พบข้อความ "' + plain + '"'); return; }
        let off = 0, m; const re = /⟦([^⟦⟧]+)⟧/g; let found = 0;
        while ((m = re.exec(f))) {
          const s = at + m.index - off, e = s + m[1].length; off += 2; found++;
          if (used.some((u) => s < u[1] && e > u[0])) fail(lab + ': ครอบเลขซ้อนกันที่ "' + f + '"');
          used.push([s, e]);
          if (/\d/.test(text[s - 1] || '') && /^\d/.test(m[1]) || /\d$/.test(m[1]) && /\d/.test(text[e] || '')) fail(lab + ': ครอบเลขไม่ครบทั้งจำนวนที่ "' + f + '"');
          nums(m[1]).forEach((v) => { if (!allowed.some((a) => near(a, v))) fail(lab + ': เลข ' + v + ' ใน "' + f + '" ไม่ตรงกับช่องที่ชี้ (' + col + ' แถว ' + JSON.stringify(rows) + ')'); });
        }
        if (!found) fail(lab + ': ไม่มี ⟦ ⟧ ใน "' + f + '"'); else ok();
      });
    });
  };
  data.lessons.forEach((L) => {
    (L.examples || []).forEach((e) => (e.steps || []).forEach((s, k) => { if (s.hl) check(e.id + ' ขั้น ' + (k + 1), e, s.body, s.hl); }));
    (L.practice || []).forEach((p) => { if (p.solHl) check(p.id + ' เฉลย', p, p.solution, p.solHl); });
  });
  console.log('  ตรวจที่มาของตัวเลขในตาราง ' + n + ' จุด');
}

console.log('\nตรวจแล้ว ' + checks + ' รายการ, ผิดพลาด ' + errors + ' รายการ');
if (errors) { console.log('❌ มีข้อผิดพลาด ต้องแก้ก่อนส่งงาน'); process.exit(1); }
console.log('✅ คำตอบทุกข้อผ่านการตรวจ');
