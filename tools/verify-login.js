/* ตรวจฝั่ง Apps Script ของระบบ login ด้วยชีตจำลอง: node tools/verify-login.js */
const { load, claims } = require('./gs-mock.js');
let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('ผิด:', m); } };
const CID = 'test-client';
const S = load({ GOOGLE_CLIENT_ID: CID, TEACHER_KEY: 'tk', SECRET_KEY: 'k' });
const T = S.tokens;
T.a = claims(CID, '111', 'A@Example.com', 'Student A');
T.otherApp = claims('someone-else', '111', 'a@example.com', 'x');
T.old = claims(CID, '111', 'a@example.com', 'x', { exp: '1000' });
T.unverified = claims(CID, '111', 'a@example.com', 'x', { email_verified: 'false' });
T.badIss = claims(CID, '111', 'a@example.com', 'x', { iss: 'https://evil.example' });
T.formula = claims(CID, '222', 'b@example.com', '=HYPERLINK("x")');
const post = (o) => S.post(Object.assign({ key: 'k' }, o));

ok(post({ type: 'login', credential: 'nope' }).ok === false, 'token มั่ว');
['otherApp', 'old', 'unverified', 'badIss'].forEach((t) => ok(post({ type: 'login', credential: t }).ok === false, 'ต้องปฏิเสธ ' + t));
ok(S.post({ type: 'login', credential: 'a', key: 'wrong' }).ok === false, 'key ผิด');
const r = post({ type: 'login', credential: 'a' });
ok(r.ok && r.email === 'a@example.com' && /^g[0-9a-f]{16}$/.test(r.uid) && r.number === '', 'login ครั้งแรก');
ok(post({ type: 'login', credential: 'a' }).uid === r.uid && S.sheets.Students.rows.length === 2, 'login ซ้ำไม่เพิ่มแถว');
ok(post({ type: 'profile', session: r.session, name: '', number: '1', room: '6/1' }).ok === false, 'ข้อมูลไม่ครบ');
const p = post({ type: 'profile', session: r.session, name: 'นักเรียน หนึ่ง', number: '7', room: '6/9' });
ok(p.ok && p.room === '6/9' && p.name === 'นักเรียน หนึ่ง', 'บันทึกข้อมูลนักเรียน');

const prog = (extra) => Object.assign({ type: 'progress', uid: 'fake', name: 'ชื่อปลอม', room: '1/1', number: '99', lesson: 3, seconds: 600, visits: 4, practiceCorrect: 3, practiceTotal: 4, quizScore: 4, quizTotal: 5, done: 1 }, extra);
ok(post(prog({})).error === 'login required' && !S.sheets.Progress, 'ไม่มี session บันทึกไม่ได้');
const forged = r.session.split('.'); forged[0] = 'g0000000000000000';
ok(post(prog({ session: forged.join('.') })).ok === false, 'session ปลอม');
const [u, e] = r.session.split('.');
ok(post(prog({ session: u + '.' + (Number(e) + 999999) + '.' + r.session.split('.')[2] })).ok === false, 'แก้วันหมดอายุ');
const expiredBody = u + '.1000';
ok(post(prog({ session: expiredBody + '.' + S.ctx.sign_(expiredBody) })).ok === false, 'session หมดอายุ');
['test', 'survey'].forEach((type) => ok(post({ type, id: type + '1', uid: 'fake' }).ok === false, type + ' ต้อง login'));

ok(post(prog({ session: r.session })).ok, 'บันทึกเมื่อมี session');
let row = S.sheets.Progress.rows[1];
ok(row[0] === r.uid && row[1] === 'นักเรียน หนึ่ง' && row[2] === '7' && row[3] === '6/9', 'ใช้ตัวตนจากชีต ไม่ใช่ค่าที่เครื่องส่งมา: ' + row.slice(0, 4));
// เครื่องที่สองส่งค่าน้อยกว่า
post(prog({ session: r.session, seconds: 30, visits: 1, practiceCorrect: 0, quizScore: '', quizTotal: '', done: 0 }));
row = S.sheets.Progress.rows[1];
ok(S.sheets.Progress.rows.length === 2 && row[5] === 600 && row[6] === 10 && row[7] === 4 && row[8] === 3 && row[10] === 4 && row[12] === 1, 'ค่าน้อยกว่าไม่เขียนทับ: ' + row.slice(5, 13));

ok(post({ type: 'classdata', uid: 'a123', room: '6/9', height: 160 }).ok && S.sheets.ClassData.rows[1][0] === 'a123', 'ข้อมูลไม่ระบุชื่อยังส่งได้');
const f = post({ type: 'login', credential: 'formula' });
ok(f.ok && S.sheets.Students.rows[2][2].charAt(0) !== "'" , 'ชื่อแบบสูตรถูกเก็บเป็นข้อความ');
ok(S.ctx.clean_('=1+1', 50) === "'=1+1" && S.ctx.clean_('+66', 50) === "'+66" && S.ctx.clean_('สมชาย', 50) === 'สมชาย', 'clean_');

const xp = (extra) => post(Object.assign({ type: 'xp', uid: 'a1', week: '2026-11-23', nick: 'กล้วยหอม', room: '6/9', weekXp: 10, totalXp: 20, level: 'มือใหม่', avatar: 'a3-2-1' }, extra));
ok(xp({}).ok && S.sheets.Weekly.rows[1][8] === 'a3-2-1' && S.sheets.Weekly.rows[0][8] === 'อวตาร', 'บันทึก avatar');
ok(S.get({ action: 'board' }).rows[0].avatar === 'a3-2-1', 'ตารางคะแนนคืน avatar');
xp({ avatar: '<img src=x>' });
ok(S.sheets.Weekly.rows.length === 2 && S.sheets.Weekly.rows[1][8] === '', 'avatar รูปแบบผิดไม่ถูกเก็บ');
S.sheets.Weekly.rows[0].length = 8; xp({});
ok(S.sheets.Weekly.rows[0][8] === 'อวตาร', 'เติมหัวคอลัมน์ให้แผ่นเก่า');
const rd = S.get({ action: 'read', tk: 'tk' });
ok(rd.ok && rd.students.length === 2 && rd.students[0].email === 'a@example.com', 'หน้าครูอ่านรายชื่อผู้เข้าเรียน');
ok(S.get({ action: 'read', tk: 'x' }).ok === false, 'รหัสครูผิดอ่านไม่ได้');
['class', 'board'].forEach((a) => ok(JSON.stringify(S.get({ action: a })).indexOf('@') < 0, a + ' ต้องไม่มีอีเมล'));

// สิทธิ์ครูตามอีเมล (ใช้อีเมลสมมติ)
const tr = (extra) => post(Object.assign({ type: 'teacherRead', session: r.session }, extra));
const props = S.ctx.PropertiesService.getScriptProperties();
ok(r.teacher === 0 && tr().error === 'not teacher', 'ยังไม่ตั้งรายชื่อ = ไม่มีใครเป็นครู');
props.setProperty('TEACHER_EMAILS', ' other@school.ac.th ,  A@EXAMPLE.com');
ok(post({ type: 'login', credential: 'a' }).teacher === 1, 'อีเมลครูได้สิทธิ์ (ไม่สนตัวพิมพ์เล็กใหญ่)');
const td = tr();
ok(td.ok && td.students.length === 2 && Array.isArray(td.progress) && Array.isArray(td.tests), 'ครูอ่านข้อมูลด้วย session');
const fb = post({ type: 'login', credential: 'formula' });
ok(fb.teacher === 0 && tr({ session: fb.session }).error === 'not teacher' && !tr({ session: fb.session }).students, 'นักเรียนอ่านไม่ได้');
ok(tr({ session: 'x.y.z' }).error === 'login required' && tr({ session: forged.join('.') }).ok === false, 'session ปลอมอ่านไม่ได้');
ok(S.post({ type: 'teacherRead', session: r.session, key: 'wrong' }).ok === false, 'key ผิด');
ok(tr({ email: 'a@example.com', session: fb.session }).ok === false, 'ส่งอีเมลมาเองไม่ได้สิทธิ์');
props.setProperty('TEACHER_EMAILS', 'a@example.co, example.com');
ok(tr().error === 'not teacher', 'อีเมลคล้ายกันไม่นับ และถอดรายชื่อแล้วหมดสิทธิ์ทันที');

const D = load({ GOOGLE_CLIENT_ID: CID, ALLOWED_DOMAINS: ['school.ac.th'] });
D.tokens.in = claims(CID, '1', 'x@school.ac.th', 'x'); D.tokens.out = claims(CID, '2', 'x@gmail.com', 'x'); D.tokens.trick = claims(CID, '3', 'x@evilschool.ac.th', 'x');
ok(D.post({ type: 'login', credential: 'in' }).ok, 'โดเมนที่อนุญาต');
ok(D.post({ type: 'login', credential: 'out' }).error === 'domain not allowed' && D.post({ type: 'login', credential: 'trick' }).ok === false, 'โดเมนอื่นถูกปฏิเสธ');

const O = load({});
ok(O.post(prog({})).ok && O.sheets.Progress.rows[1][1] === 'ชื่อปลอม' && !O.sheets.Students, 'ไม่ตั้ง Client ID = ทำงานแบบเดิม');
ok(O.post({ type: 'login', credential: 'a' }).ok === false, 'ปิด login อยู่');
console.log('ตรวจ ' + n + ' รายการ, ผิด ' + bad);
process.exit(bad ? 1 : 0);
