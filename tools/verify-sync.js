/* ตรวจระบบจำความก้าวหน้าข้ามเครื่อง (การรวมข้อมูล + ฝั่ง Apps Script ด้วยชีตจำลอง): node tools/verify-sync.js */
const { load, claims } = require('./gs-mock.js');
const { merge, stable } = require('../js/sync.js');
let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('ผิด:', m); } };
const same = (a, b) => stable(a) === stable(b);

/* ---------- การรวมข้อมูล ---------- */
const A = {
  progress: { 0: { visits: 5, seconds: 50 }, 1: { visits: 3, seconds: 600, done: true, practice: { p1: true, p2: false }, quiz: { score: 4, total: 5 } } },
  drills: { stats: { correct: 10, total: 14, best: 6, cur: 2 }, lessons: { 1: { level: 3, streak: 2, miss: 0, correct: 10, total: 14 } }, types: { mean: { c: 10, t: 14, lesson: 1, last: 500 } } },
  misses: { q1: { lesson: 1, n: 2, cleared: true, t: 100 } },
  badges: { first: '2026-11-20T01:00:00.000Z' },
  detective: { m1: { miss: 1, trick: true, first: true } },
  tools: { histogram: true }, tests: [{ id: 't1', mode: 'pre', score: 8, at: '2026-11-20' }],
  surveys: [{ id: 's1', at: '2026-11-21' }], lastLevel: 4,
  board: { on: true, nick: 'กล้วยหอม', avatar: 'a1-1-1', uid: 'bzzz', t: 1000 },
  weekBase: { week: '2026-11-30', xp: 200 }
};
const B = {
  progress: { 1: { visits: 1, seconds: 30, practice: { p2: true }, quiz: { score: 2, total: 5 } }, 2: { visits: 1, seconds: 90, practice: { a: true } } },
  drills: { stats: { correct: 2, total: 2, best: 2, cur: 2 }, lessons: { 2: { level: 1, streak: 2, miss: 0, correct: 2, total: 2 } }, types: {} },
  misses: { q1: { lesson: 1, n: 3, cleared: false, t: 900 }, q2: { lesson: 2, n: 1, cleared: false, t: 50 } },
  badges: { first: '2026-11-25T01:00:00.000Z', two: '2026-11-26T01:00:00.000Z' },
  detective: { m1: { miss: 3, num: true }, m2: { miss: 0 } },
  tools: { boxplot: true }, tests: [{ id: 't2', mode: 'post', score: 15, at: '2026-11-29' }],
  lastLevel: 2, board: { on: false, nick: '', avatar: 'a2-2-2' }, weekBase: { week: '2026-11-30', xp: 20 }
};
const m = merge(A, B);
ok(m.progress[1].done === true && m.progress[1].seconds === 600 && m.progress[1].visits === 3, 'คาบ 1 เก็บค่ามากสุด');
ok(m.progress[1].practice.p1 && m.progress[1].practice.p2, 'ข้อที่ถูกรวมกัน');
ok(m.progress[1].quiz.score === 4 && m.progress[2].practice.a && m.progress[0].seconds === 50, 'quiz ดีสุด และคาบของแต่ละเครื่องอยู่ครบ');
ok(m.drills.stats.correct === 10 && m.drills.stats.cur === 2 && m.drills.lessons[1].level === 3 && m.drills.lessons[2].correct === 2 && m.drills.types.mean.t === 14, 'ผลฝึกเพิ่ม');
ok(m.misses.q1.n === 3 && m.misses.q1.cleared === false && !!m.misses.q2, 'ข้อที่เคยผิด');
ok(m.badges.first === A.badges.first && !!m.badges.two, 'เหรียญใช้วันแรกสุด');
ok(m.detective.m1.trick && m.detective.m1.num && m.detective.m1.first && m.detective.m1.miss === 3 && !!m.detective.m2, 'ภารกิจ');
ok(m.tools.histogram && m.tools.boxplot && m.tests.length === 2 && m.surveys.length === 1 && m.lastLevel === 4, 'เครื่องมือ ผลทดสอบ แบบประเมิน ระดับ');
ok(m.board.nick === 'กล้วยหอม' && m.board.on && m.board.uid === 'bzzz', 'ชื่อบนตารางคะแนน');
ok(m.weekBase.xp === 200, 'XP ต้นสัปดาห์ใช้ค่ามาก');
ok(same(merge(B, A), m), 'สลับลำดับได้ผลเท่ากัน');
ok(same(merge(m, A), m) && same(merge(m, B), m) && same(merge(m, m), m) && same(merge({}, m), m), 'รวมซ้ำไม่เปลี่ยน');

// เครื่องใหม่ที่ยังว่าง ต้องไม่ลบหรือเปลี่ยนของเดิม
const fresh = { progress: { 0: { visits: 1 } }, weekBase: { week: '2026-11-30', xp: 0 } };
const f = merge(fresh, A);
ok(f.progress[0].visits === 5 && f.progress[1].done && f.weekBase.xp === 200 && f.board.nick === 'กล้วยหอม', 'เครื่องว่างได้ของเดิมคืน');
ok(merge(fresh, { progress: A.progress }).weekBase === undefined, 'ไม่ใช้ XP ต้นสัปดาห์ของเครื่องว่าง (ไม่ให้คะแนนเก่ากลายเป็นของสัปดาห์นี้)');
ok(merge({ progress: A.progress, weekBase: { week: '2026-11-23', xp: 999 } }, A).weekBase.week === '2026-11-30', 'สัปดาห์ใหม่กว่าชนะ');
// เลิกเข้าร่วมภายหลัง ต้องชนะ
ok(merge(A, { board: { on: false, nick: '', avatar: '', t: 2000 } }).board.on === false, 'การบันทึกชื่อล่าสุดชนะ');
ok(merge({ misses: { q: { n: 2, cleared: true } } }, { misses: { q: { n: 2, cleared: false } } }).misses.q.cleared === true, 'แก้ข้อที่ผิดได้แล้ว');
ok(same(merge({}, {}), {}), 'ว่างกับว่าง');

/* ---------- Apps Script ---------- */
const CID = 'test-client';
const S = load({ GOOGLE_CLIENT_ID: CID, SECRET_KEY: 'k', TEACHER_KEY: 'tk' });
S.tokens.a = claims(CID, '111', 'a@example.com', 'A');
S.tokens.b = claims(CID, '222', 'b@example.com', 'B');
const post = (o) => S.post(Object.assign({ key: 'k' }, o));
const ra = post({ type: 'login', credential: 'a' }), rb = post({ type: 'login', credential: 'b' });
ok(ra.sync === 1 && post({ type: 'profile', session: ra.session, name: 'ก', number: '1', room: '6/1' }).sync === 1, 'บอกว่ารองรับการซิงก์');
const save = (session, device, data, extra) => post(Object.assign({ type: 'stateSave', session, device, data: typeof data === 'string' ? data : JSON.stringify(data) }, extra));
const get = (session, extra) => post(Object.assign({ type: 'stateGet', session }, extra));
ok(save(undefined, 'dphone001', A).error === 'login required' && get(undefined).error === 'login required' && get('x.9999999999999.y').error === 'login required', 'ไม่มี session อ่าน/เขียนไม่ได้');
ok(get(ra.session, { key: 'wrong' }).error === 'bad key' && save(ra.session, 'dphone001', A, { key: 'wrong' }).ok === false, 'key ผิด');
ok(!S.sheets.State && !S.sheets.Progress, 'คำขอที่ถูกปฏิเสธไม่สร้างแถว');
ok(save(ra.session, 'dphone001', A).ok && same(JSON.parse(get(ra.session).states[0]), A), 'บันทึกแล้วได้คืนเหมือนเดิม');
ok(save(ra.session, 'dphone001', m).ok && S.sheets.State.rows.length === 2, 'เครื่องเดิมเขียนทับแถวตัวเอง');
ok(save(ra.session, 'dlaptop01', B).ok && S.sheets.State.rows.length === 3 && get(ra.session).states.length === 2, 'เครื่องที่สองได้แถวของตัวเอง');
ok(get(rb.session).states.length === 0, 'บัญชีอื่นมองไม่เห็น');
ok(save(rb.session, 'dphone001', { lastLevel: 9 }, { uid: ra.uid }).ok && get(ra.session, { uid: rb.uid }).states.length === 2 && S.sheets.State.rows[3][0] === rb.uid, 'ใช้ uid จาก session เท่านั้น');
ok(save(ra.session, '=cmd', A).error === 'bad device' && save(ra.session, 'dx', A).ok === false, 'รหัสเครื่องผิดรูปแบบ');
ok(save(ra.session, 'dphone001', '[1]').ok === false && save(ra.session, 'dphone001', '{broken').ok === false, 'ข้อมูลเสียไม่ถูกบันทึก');
const big = { x: 'ก'.repeat(100000) };
ok(save(ra.session, 'dphone001', big).ok && S.sheets.State.rows[1].slice(3).every((c) => c.length <= 45001) && get(ra.session).states.some((t) => JSON.parse(t).x === big.x), 'ข้อมูลยาวแบ่งหลายช่องและต่อกลับได้');
ok(save(ra.session, 'dphone001', { x: 'a'.repeat(200000) }).error === 'too large', 'ใหญ่เกินกำหนด');
ok(save(ra.session, 'dphone001', { lastLevel: 1 }).ok && S.sheets.State.rows[1].slice(4).every((c) => c === ''), 'ข้อมูลสั้นลง ช่องเก่าถูกล้าง');
for (let i = 0; i < 12; i++) { save(ra.session, 'dmany000' + (10 + i), { lastLevel: i }); S.sheets.State.rows[S.sheets.State.rows.length - 1][2] = new Date(Date.now() + i * 1000); }
ok(get(ra.session).states.length === 8 && get(rb.session).states.length === 1, 'จำกัด 8 เครื่องต่อบัญชี ไม่ลบของคนอื่น');
ok(S.get({ action: 'read', tk: 'tk' }).state === undefined && JSON.stringify(S.get({ action: 'board' })).indexOf('lastLevel') < 0, 'ไม่เปิดผ่านการอ่านแบบ GET');
const O = load({});
ok(O.post({ type: 'stateGet', session: 'x' }).ok === false && O.post({ type: 'stateSave', session: 'x', device: 'dphone001', data: '{}' }).ok === false && !O.sheets.State, 'ปิด login = ปิดการซิงก์');

console.log('ตรวจ ' + n + ' รายการ, ผิด ' + bad);
process.exit(bad ? 1 : 0);
