/* ==========================================================
   sync.js — จำความก้าวหน้าข้ามเครื่อง (เฉพาะคนที่เข้าสู่ระบบ)
   - แต่ละเครื่องบันทึก "สำเนาของตัวเอง" ขึ้นชีต State (1 แถวต่อ 1 บัญชีต่อ 1 เครื่อง) จึงไม่เขียนทับกัน
   - ตอนเข้าสู่ระบบ/เปิดหน้าเว็บ จะดึงสำเนาของทุกเครื่องในบัญชีเดียวกันมารวมกับของในเครื่อง
   - ไม่ซิงก์: ข้อมูลที่ตั้งใจให้ไม่ระบุชื่อ (ข้อมูลของห้องเรา ปุ่ม "ไม่เข้าใจขั้นนี้" และรหัสสุ่ม anonUid)
     และข้อความในแบบประเมิน (เก็บแค่ว่าตอบแล้ว)
   - ทำงานเมื่อ Apps Script ตอบ sync = 1 ตอนเข้าสู่ระบบ (สคริปต์รุ่นเก่า = เว็บทำงานแบบเดิม)
   ========================================================== */
(function (root) {
  'use strict';

  /* ================= การรวมข้อมูล (ฟังก์ชันล้วน ๆ ทดสอบด้วย node tools/verify-sync.js) ================= */
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const num = (v) => Number(v) || 0;
  const max = (a, b) => Math.max(num(a), num(b));
  const keys = (a, b) => Array.from(new Set(Object.keys(obj(a)).concat(Object.keys(obj(b)))));
  // รวมสองอ็อบเจกต์ทีละคีย์ ถ้ามีฝั่งเดียวใช้ฝั่งนั้น
  function each(a, b, fn) {
    const out = {};
    keys(a, b).forEach((k) => {
      const x = obj(a)[k], y = obj(b)[k];
      out[k] = x === undefined ? y : y === undefined ? x : fn(x, y, k);
    });
    return out;
  }

  function lessonProgress(a, b) {
    return each(a, b, (x, y, k) => {
      if (k === 'practice') return each(x, y, (p, q) => p || q);
      if (k === 'quiz') return num(obj(y).score) > num(obj(x).score) ? y : x;
      if (typeof x === 'number' && typeof y === 'number') return Math.max(x, y);
      return x || y;
    });
  }
  // ชุดสถิติที่ต้องไปด้วยกัน (ระดับ/ถูกติดกัน): ใช้ฝั่งที่ทำมากกว่า แล้วตัวนับสะสมเอาค่ามากสุด
  function counters(x, y, fields) {
    const out = Object.assign({}, num(y.total) > num(x.total) ? y : x);
    fields.forEach((f) => { if (x[f] !== undefined || y[f] !== undefined) out[f] = max(x[f], y[f]); });
    return out;
  }
  function drills(a, b) {
    if (!a || !b) return a || b;
    const out = Object.assign({}, a, b);
    out.stats = counters(obj(a.stats), obj(b.stats), ['correct', 'total', 'best']);
    out.lessons = each(a.lessons, b.lessons, (x, y) => counters(x, y, ['correct', 'total']));
    if (a.types || b.types) {
      out.types = each(a.types, b.types, (x, y) => {
        const o = Object.assign({}, num(y.t) > num(x.t) ? y : x, { c: max(x.c, y.c), t: max(x.t, y.t) });
        if (x.last || y.last) o.last = max(x.last, y.last);
        return o;
      });
    }
    return out;
  }
  const misses = (a, b) => each(a, b, (x, y) => {
    const o = Object.assign({}, num(y.n) > num(x.n) ? y : x);
    if (num(x.n) === num(y.n)) o.cleared = !!(x.cleared || y.cleared);   // ผิดเท่ากัน ฝั่งที่แก้ได้แล้วชนะ
    if (x.t || y.t) o.t = max(x.t, y.t);
    return o;
  });
  const detective = (a, b) => each(a, b, (x, y) => {
    const o = Object.assign({}, x, y);
    o.miss = max(x.miss, y.miss);
    if (x.trick || y.trick) { o.trick = true; o.first = (!x.trick || !!x.first) && (!y.trick || !!y.first); }
    if (x.num || y.num) o.num = true;
    return o;
  });
  // ภารกิจประจำวัน: รวมวันที่ทำครบของทุกเครื่อง ส่วนชุดข้อของวันใช้วันล่าสุด (วันเดียวกันชุดเดียวกันรวมข้อที่ถูก)
  function daily(a, b) {
    if (!a || !b) return a || b;
    const days = Array.from(new Set([].concat(a.days || [], b.days || []))).sort().slice(-400);
    let run = 0, longest = 0, prev = 0;
    days.forEach((d) => { const t = Date.parse(d + 'T00:00:00Z') / 86400000; run = t === prev + 1 ? run + 1 : 1; prev = t; longest = Math.max(longest, run); });
    const key = (x) => [x.day || '', String(Object.keys(obj(x.ok)).length).padStart(3, '0'), (x.ids || []).join()].join('|');
    const win = key(b) > key(a) ? b : a, lose = win === a ? b : a;
    const same = a.day === b.day && (a.ids || []).join() === (b.ids || []).join();
    return { day: win.day, ids: win.ids || [], ok: same ? Object.assign({}, lose.ok, win.ok) : Object.assign({}, win.ok), days: days,
      best: Math.max(num(a.best), num(b.best), longest), seen: each(a.seen, b.seen, (x, y) => (String(y) > String(x) ? y : x)) };
  }
  // สรุปรายสัปดาห์: รวมรายวัน เอาค่ามากสุดของจำนวนครั้ง และรวมรายการคาบที่จบ (ลำดับไม่มีผล รวมซ้ำได้)
  const weeklog = (a, b) => each(a, b, (x, y) => ({ q: max(x.q, y.q), ok: Math.min(max(x.q, y.q), max(x.ok, y.ok)), done: Array.from(new Set([].concat(x.done || [], y.done || []))).sort((m, n) => m - n) }));
  // เป้าหมายประจำสัปดาห์: ตั้งล่าสุดชนะ
  const weekGoal = (a, b) => (!a || !b ? a || b : num(b.t) > num(a.t) ? b : a);
  function byId(a, b) {
    const m = new Map();
    [].concat(a || [], b || []).forEach((r) => { if (r && r.id && !m.has(r.id)) m.set(r.id, r); });
    return Array.from(m.values()).sort((x, y) => String(x.at).localeCompare(String(y.at)) || String(x.id).localeCompare(String(y.id)));
  }
  // ชื่อบนตารางคะแนน: การบันทึกครั้งล่าสุดชนะ (รวมถึงการเลิกเข้าร่วม)
  function board(a, b) {
    if (!a || !b) return a || b;
    const ta = num(a.t), tb = num(b.t);
    const win = tb > ta ? b : ta > tb ? a : (!a.nick && b.nick) || (!a.on && b.on) ? b : a;
    const out = Object.assign({}, win);
    const ids = [a.uid, b.uid].filter(Boolean).sort();
    if (ids.length) out.uid = ids[0];
    return out;
  }
  // มีข้อมูลการเรียนที่ได้ XP หรือยัง (เครื่องที่เพิ่งเปิดใหม่จะยังไม่มี)
  function hasXp(s) {
    const p = Object.values(obj(s.progress));
    return p.some((x) => x.done || x.quiz || Object.values(obj(x.practice)).some(Boolean)) || num(obj(obj(s.drills).stats).correct) > 0 ||
      (s.tests || []).length > 0 || (s.surveys || []).length > 0 || Object.keys(obj(s.tools)).length > 0 || Object.keys(obj(s.acts)).length > 0 || Object.keys(obj(s.detective)).length > 0 || !!s.clsDone;
  }
  // XP ตอนเริ่มสัปดาห์: ของเครื่องที่ยังไม่มีข้อมูลการเรียนเชื่อไม่ได้ (จะทำให้ XP ทั้งหมดกลายเป็นของสัปดาห์นี้)
  function weekBase(a, b) {
    const x = hasXp(a) ? a.weekBase : null, y = hasXp(b) ? b.weekBase : null;
    if (!x || !y) return x || y || undefined;
    if (x.week !== y.week) return x.week > y.week ? x : y;
    return y.xp > x.xp ? y : x;
  }

  function merge(a, b) {
    a = obj(a); b = obj(b);
    const out = {};
    const set = (k, v) => { if (v !== undefined && v !== null) out[k] = v; };
    if (a.progress || b.progress) set('progress', each(a.progress, b.progress, lessonProgress));
    set('drills', drills(a.drills, b.drills));
    if (a.misses || b.misses) set('misses', misses(a.misses, b.misses));
    if (a.badges || b.badges) set('badges', each(a.badges, b.badges, (x, y) => (String(y) < String(x) ? y : x)));
    if (a.detective || b.detective) set('detective', detective(a.detective, b.detective));
    if (a.acts || b.acts) set('acts', each(a.acts, b.acts, (x, y) => Math.max(Number(x) || 0, Number(y) || 0)));
    if (a.tools || b.tools) set('tools', each(a.tools, b.tools, (x, y) => x || y));
    if (a.tests || b.tests) set('tests', byId(a.tests, b.tests));
    if (a.surveys || b.surveys) set('surveys', byId(a.surveys, b.surveys));
    if (a.lastLevel !== undefined || b.lastLevel !== undefined) set('lastLevel', max(a.lastLevel, b.lastLevel));
    set('board', board(a.board, b.board));
    set('daily', daily(a.daily, b.daily));
    set('weekBase', weekBase(a, b));
    if (a.weeklog || b.weeklog) set('weeklog', weeklog(a.weeklog, b.weeklog));
    set('weekGoal', weekGoal(a.weekGoal, b.weekGoal));
    if (a.game || b.game) set('game', each(a.game, b.game, max));   // ดาวดีที่สุดของแต่ละด่าน
    if (a.clsDone || b.clsDone) set('clsDone', true);
    return out;
  }
  // ข้อความ JSON ที่เรียงคีย์แล้ว ใช้เทียบว่าข้อมูลเปลี่ยนหรือไม่
  const stable = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, key) => { o[key] = x[key]; return o; }, {}) : x));

  if (typeof module !== 'undefined' && module.exports) { module.exports = { merge, stable }; return; }

  /* ================= ฝั่งเบราว์เซอร์ ================= */
  const DS = root.DS, S = DS.Store, CFG = root.DS_CONFIG || {};
  const TIME_ONLY_EVERY = 5 * 60000;
  const PLAIN = ['acts', 'progress', 'drills', 'misses', 'badges', 'detective', 'tools', 'tests', 'lastLevel', 'board', 'weekBase', 'daily', 'weeklog', 'weekGoal', 'game'];
  const session = () => (root.DSAuth && root.DSAuth.enabled ? root.DSAuth.session() : null);
  const capable = () => { const a = session(); return a && a.sync === 1 ? a : null; };
  const ss = {
    get(k) { try { return sessionStorage.getItem('ds6.' + k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem('ds6.' + k, v); } catch (e) { /* ไม่เป็นไร */ } }
  };

  function device() {
    let d = S.get('device', null);
    if (!d) { d = 'd' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); S.set('device', d); }
    return d;
  }
  function collect() {
    const out = {};
    PLAIN.forEach((k) => { const v = S.get(k, undefined); if (v !== undefined && v !== null) out[k] = v; });
    const sv = S.get('surveys', []);
    if (sv.length) out.surveys = sv.map((r) => ({ id: r.id, at: r.at }));       // ไม่ซิงก์ข้อความและคะแนนแบบประเมิน
    if (S.get('classdata', null) || S.get('clsDone', false)) out.clsDone = true; // ไม่ซิงก์ตัวข้อมูลที่ส่งให้ห้อง
    return out;
  }
  function store(m) {
    const before = S.get('board', null);
    PLAIN.forEach((k) => {
      if (m[k] !== undefined) S.set(k, m[k]);
      else if (k === 'weekBase') { try { localStorage.removeItem('ds6.weekBase'); } catch (e) { /* ไม่เป็นไร */ } }
    });
    if (m.surveys) S.set('surveys', byId(S.get('surveys', []), m.surveys));
    if (m.clsDone) S.set('clsDone', true);
    if (m.board && stable(before) !== stable(m.board)) {
      S.set('boardSent', '');
      // เลิกเข้าร่วมจากอีกเครื่อง → ขอลบแถวที่เครื่องนี้เคยส่งด้วยรหัสของเครื่องเอง
      if (before && before.on && !m.board.on) setTimeout(() => { if (root.Tracker) root.Tracker.post('xp', { hide: 1 }, true); }, 1500);
    }
  }

  const payload = (type, extra) => JSON.stringify(Object.assign({ type: type, key: CFG.key || '' }, extra));
  const call = (body) => fetch(CFG.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: body }).then((r) => r.json());

  let ready = false, pushed = ss.get('pushed') || '', busy = null;
  const fresh = () => { const a = capable(), v = String(ss.get('pulled') || '').split('|'); return !!a && v[0] === a.uid && Date.now() - Number(v[1]) < 60000; };

  /** ดึงข้อมูลทุกเครื่องมารวมกับของในเครื่อง → คืน true ถ้าข้อมูลในเครื่องเปลี่ยน */
  function pull() {
    const a = capable();
    if (!a) return Promise.resolve(false);
    if (busy) return busy;
    busy = call(payload('stateGet', { session: a.session })).then((r) => {
      if (!r.ok || !Array.isArray(r.states)) throw new Error(r.error || 'sync failed');
      const now = capable();
      if (!now || now.uid !== a.uid) return false;                // เปลี่ยนผู้ใช้ระหว่างรอ
      let remote = {};
      r.states.forEach((text) => { try { remote = merge(remote, JSON.parse(text)); } catch (e) { /* ข้ามสำเนาที่อ่านไม่ได้ */ } });
      const local = collect(), merged = merge(local, remote), changed = r.states.length > 0 && stable(merged) !== stable(local);
      if (changed) store(merged);
      ready = true;
      ss.set('pulled', a.uid + '|' + Date.now());
      return changed;
    }).then((v) => { busy = null; return v; }, (e) => { busy = null; throw e; });
    return busy;
  }

  /** บันทึกสำเนาของเครื่องนี้ (leaving = กำลังออกจากหน้า ใช้ sendBeacon) */
  function push(leaving) {
    const a = capable();
    if (!a) return Promise.resolve(false);
    const all = collect(), data = stable(all), sig = a.uid + ':' + data.length + ':' + hash(data);
    if (sig === pushed || data === '{}') return Promise.resolve(false);
    // เวลาเรียนเดินตลอด: ถ้าเปลี่ยนแค่เวลา/จำนวนครั้งที่เข้า ส่งห่าง ๆ พอ (ทั้งห้องใช้พร้อมกัน Apps Script จะรับไม่ทัน)
    const core = a.uid + ':' + hash(JSON.stringify(all, (k, v) => (k === 'seconds' || k === 'visits' ? undefined : v)));
    if (!leaving && core === ss.get('core') && Date.now() - Number(ss.get('pushedAt')) < TIME_ONLY_EVERY) return Promise.resolve(false);
    const body = payload('stateSave', { session: a.session, device: device(), data: data });
    const mark = () => { pushed = sig; ss.set('pushed', sig); ss.set('core', core); ss.set('pushedAt', String(Date.now())); return true; };
    // sendBeacon/keepalive รับได้ราว 64KB ถ้าใหญ่กว่านั้นต้องใช้ fetch ปกติ
    if (leaving && navigator.sendBeacon && navigator.sendBeacon(CFG.endpoint, new Blob([body], { type: 'text/plain;charset=UTF-8' }))) return Promise.resolve(mark());
    return call(body).then((r) => (r.ok ? mark() : false)).catch(() => false);
  }
  function hash(t) { let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return h; }

  // pending = เข้าสู่ระบบอยู่แต่ยังไม่ได้ดึงข้อมูล: ช่วงนี้ยังไม่ตั้ง XP ต้นสัปดาห์และไม่ส่งตารางคะแนน
  root.DSSync = { merge, collect, pull, push, pending: () => !!capable() && !ready };

  if (!capable()) return;
  let touched = false;
  ['pointerdown', 'keydown'].forEach((ev) => root.addEventListener(ev, () => { touched = true; }, { once: true, passive: true }));
  const restored = '☁️ ดึงความก้าวหน้าจากอีกเครื่องแล้ว';
  function start() {
    return pull().then((changed) => {
      if (!changed) return push();
      const noReload = touched || /\/(test|survey)\.html$/.test(location.pathname);     // กำลังทำอยู่ ไม่โหลดหน้าใหม่
      return push().then(() => {
        if (noReload) { DS.toast(restored + ' เปิดหน้าใหม่อีกครั้งเพื่อดู'); return; }
        ss.set('flash', restored);
        location.reload();
      });
    }).catch(() => { /* ติดต่อไม่ได้ ลองใหม่รอบถัดไป */ });
  }
  if (fresh()) ready = true; else start();
  setInterval(() => { if (!capable()) return; if (!ready) start(); else push(); }, 20000);
  document.addEventListener('visibilitychange', () => { if (document.hidden && ready) push(true); });
  root.addEventListener('pagehide', () => { if (ready) push(true); });
})(typeof window !== 'undefined' ? window : this);
