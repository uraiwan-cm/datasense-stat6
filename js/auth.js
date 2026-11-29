/* ==========================================================
   auth.js — เข้าสู่ระบบด้วย Google + โหมดผู้เยี่ยมชม
   - ทำงานเมื่อ js/config.js มี googleClientId และ endpoint (ว่างไว้ = เว็บทำงานแบบเดิม)
   - บังคับ login ที่หน้าบทเรียน แบบทดสอบ และแบบประเมิน
   - ตัวตนยืนยันที่ Apps Script (ฝั่งเว็บเก็บแค่ session ไม่เก็บรหัสผ่าน)
   - ความก้าวหน้าในเครื่องแยกตามคน กันเครื่องที่ใช้ร่วมกันปนกัน
   หมายเหตุ: ใช้ระบุว่าใครเข้าเรียน ไม่ใช่การซ่อนเนื้อหา (ไฟล์บน GitHub Pages เป็นสาธารณะ)
   ========================================================== */
(function () {
  'use strict';
  const DS = window.DS, S = DS.Store, esc = DS.esc, CFG = window.DS_CONFIG || {};
  const enabled = !!(CFG.googleClientId && CFG.endpoint);
  // ข้อมูลของ "คน" (สลับตามผู้ใช้) — ค่าของเครื่อง เช่น โหมดมืด ไม่อยู่ในนี้
  const USER_KEYS = ['progress', 'drills', 'misses', 'confused', 'badges', 'goalDone', 'lastLevel', 'weekBase', 'board', 'boardSent',
    'classdata', 'detective', 'surveys', 'tests', 'tools', 'student', 'uid', 'anonUid'];
  const GATED = !!document.body.dataset.lesson || /\/(test|survey)\.html$/.test(location.pathname);

  const session = () => { const a = S.get('auth', null); return a && a.exp > Date.now() && S.get('owner', null) === a.uid ? a : null; };
  const isGuest = () => { try { return sessionStorage.getItem('ds6.guest') === '1'; } catch (e) { return false; } };
  const setGuest = (on) => { try { on ? sessionStorage.setItem('ds6.guest', '1') : sessionStorage.removeItem('ds6.guest'); } catch (e) { /* ไม่เป็นไร */ } };

  /** เก็บข้อมูลของเจ้าของเดิมเข้าตู้ ล้างช่องใช้งาน แล้วนำข้อมูลของเจ้าของใหม่ออกมา */
  function switchOwner(next) {
    const prev = S.get('owner', null);
    if (prev === next && next !== null) return;
    const vault = S.get('vault', {});
    if (prev !== 'guest') {
      const box = {};
      USER_KEYS.forEach((k) => { const v = S.get(k, undefined); if (v !== undefined) box[k] = v; });
      // ข้อมูลที่ทำไว้ก่อนมีระบบ login ไม่รู้ว่าเป็นของใคร จึงเก็บแยกไว้ ไม่ยกให้บัญชีใด
      if (Object.keys(box).length) vault[prev || 'unowned'] = box;
    }
    USER_KEYS.forEach((k) => { try { localStorage.removeItem('ds6.' + k); } catch (e) { /* ไม่เป็นไร */ } });
    if (next && next !== 'guest' && vault[next]) Object.keys(vault[next]).forEach((k) => S.set(k, vault[next][k]));
    S.set('vault', vault);
    S.set('owner', next);
  }

  function apply(r) {
    setGuest(false);
    switchOwner(r.uid);
    S.set('auth', { uid: r.uid, email: r.email, name: r.name, number: r.number, room: r.room, session: r.session, exp: r.exp });
    S.set('uid', r.uid);
    if (r.number && r.room) S.set('student', { name: r.name, number: r.number, room: r.room });
  }
  function logout() {
    if (window.Tracker && window.Tracker.flush) window.Tracker.flush();
    switchOwner(null);
    try { localStorage.removeItem('ds6.auth'); } catch (e) { /* ไม่เป็นไร */ }
    setGuest(false);
    if (window.google && window.google.accounts) window.google.accounts.id.disableAutoSelect();
    location.reload();
  }
  function becomeGuest() { switchOwner('guest'); try { localStorage.removeItem('ds6.auth'); } catch (e) { /* ไม่เป็นไร */ } setGuest(true); location.reload(); }

  // text/plain = simple request จึงอ่านคำตอบจาก Apps Script ได้โดยไม่ติด preflight
  const call = (payload) => fetch(CFG.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(Object.assign({ key: CFG.key || '' }, payload)) })
    .then((r) => r.json());
  const ERR = {
    'invalid google token': 'ตรวจสอบบัญชี Google ไม่ผ่าน ลองเข้าสู่ระบบใหม่',
    'domain not allowed': 'บัญชีนี้ไม่ใช่บัญชีที่ครูอนุญาต ลองใช้บัญชีของโรงเรียน',
    'login required': 'หมดเวลาการเข้าสู่ระบบ กรุณาเข้าใหม่',
    'incomplete': 'กรอกให้ครบทุกช่อง'
  };

  function loadGoogle() {
    if (window.google && window.google.accounts) return Promise.resolve();
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = res; s.onerror = () => { s.remove(); rej(new Error('load')); };
      document.head.appendChild(s);
    });
  }

  let box = null;
  function modal(html) {
    if (!box) { box = document.createElement('div'); box.className = 'modal-back auth-back'; document.body.appendChild(box); }
    box.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="au-title">' +
      '<div class="modal-logo"><img src="' + DS.BASE + 'assets/school-logo.png" alt="" width="72" height="72"></div>' + html + '</div>';
    return box;
  }
  function close() { if (box) { box.remove(); box = null; document.body.style.overflow = ''; } }
  const $ = (id) => document.getElementById(id);
  // ปุ่มท้ายกล่อง: หน้าที่บังคับ login ออกได้ทางหน้าแรกเท่านั้น
  const footer = (forced) => forced
    ? '<a class="btn btn-ghost btn-sm" href="' + DS.BASE + 'index.html">← กลับหน้าแรก</a>'
    : '<button class="btn btn-ghost btn-sm" type="button" id="au-close">ปิด</button>';
  const wireClose = () => { const c = $('au-close'); if (c) c.addEventListener('click', close); };

  // ข้อความที่ต้องแสดงหลังหน้าโหลดใหม่
  const flash = (t) => { try { sessionStorage.setItem('ds6.flash', t); } catch (e) { /* ไม่เป็นไร */ } };
  const MODES = {
    register: { title: 'สมัครใช้งาน', google: 'signup_with', help: 'ครั้งแรก: กดปุ่ม Google ด้านล่าง แล้วกรอกชื่อ เลขที่ และห้อง ทำครั้งเดียว ไม่ต้องตั้งรหัสผ่านใหม่' },
    login: { title: 'เข้าสู่ระบบ', google: 'signin_with', help: 'สมัครแล้ว: กดปุ่ม Google แล้วเลือกบัญชีเดิมที่ใช้สมัคร' }
  };

  // สมัครและเข้าสู่ระบบใช้บัญชี Google เหมือนกัน ถ้ายังไม่เคยกรอกข้อมูลจะพาไปกรอก
  function showLogin(forced, mode) {
    mode = mode === 'register' ? 'register' : 'login';
    const M = MODES[mode];
    const tab = (k, text) => '<button type="button" class="au-tab" id="au-tab-' + k + '" aria-pressed="' + (mode === k) + '">' + text + '</button>';
    const inApp = /\bLine\/|FBAN|FBAV|Instagram/i.test(navigator.userAgent);
    modal('<div class="au-tabs">' + tab('register', '📝 สมัคร') + tab('login', '🔐 เข้าสู่ระบบ') + '</div>' +
      '<h2 id="au-title">' + M.title + '</h2><p><b>' + M.help + '</b></p><p>ครูจะเห็นว่าใครเข้าเรียน เวลาเรียน และคะแนน ระบบรับชื่อและอีเมลจากบัญชี Google เพื่อใช้ในการเรียนการสอนและวิจัยในชั้นเรียน</p>' +
      (inApp ? '<p class="err" style="display:block">เบราว์เซอร์ในแอป (เช่น LINE) เข้าสู่ระบบ Google ไม่ได้ กดเมนูแล้วเลือก “เปิดในเบราว์เซอร์” (Chrome หรือ Safari)</p>' : '') +
      '<div id="au-google" class="au-google"><span class="hint">กำลังโหลดปุ่มของ Google…</span></div><div id="au-msg" class="err" role="alert"></div>' +
      '<div class="btn-row"><button class="btn btn-ghost btn-sm" type="button" id="au-guest">👀 เข้าแบบผู้เยี่ยมชม (ไม่บันทึกผล)</button>' + footer(forced) + '</div>');
    if (forced) document.body.style.overflow = 'hidden';
    wireClose();
    ['register', 'login'].forEach((k) => $('au-tab-' + k).addEventListener('click', () => showLogin(forced, k)));
    $('au-guest').addEventListener('click', becomeGuest);
    const say = (t) => { const m = $('au-msg'); if (m) { m.textContent = t; m.style.display = t ? 'block' : 'none'; } };
    say('');
    loadGoogle().then(() => {
      window.google.accounts.id.initialize({
        client_id: CFG.googleClientId,
        callback: (res) => {
          say('กำลังตรวจสอบบัญชี…');
          call({ type: 'login', credential: res.credential }).then((r) => {
            if (!r.ok) throw new Error(ERR[r.error] || 'เข้าสู่ระบบไม่สำเร็จ');
            apply(r);
            if (r.number && r.room) {
              if (mode === 'register') flash('บัญชีนี้สมัครไว้แล้ว เข้าสู่ระบบให้เรียบร้อย');
              location.reload();
            } else showProfile(forced, true);
          }).catch((e) => say(e instanceof TypeError || e instanceof SyntaxError ? 'ติดต่อระบบของครูไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่' : e.message));
        }
      });
      const host = $('au-google');
      if (host) { host.innerHTML = ''; window.google.accounts.id.renderButton(host, { theme: 'outline', size: 'large', text: M.google, locale: 'th', width: 280 }); }
    }).catch(() => say('โหลดปุ่มเข้าสู่ระบบของ Google ไม่ได้ ตรวจอินเทอร์เน็ตแล้วรีเฟรชหน้า'));
  }

  function showProfile(forced, isNew) {
    const a = session();
    if (!a) return showLogin(forced);
    const signing = isNew || !a.number || !a.room;
    modal('<h2 id="au-title">' + (signing ? 'สมัครใช้งาน: กรอกข้อมูลนักเรียน' : 'แก้ข้อมูลนักเรียน') + '</h2><p>' + esc(a.email) + '</p>' +
      '<form id="au-form"><label>ชื่อ-นามสกุล (ภาษาไทย)<input name="name" required maxlength="80" value="' + esc(a.name || '') + '"></label>' +
      '<div class="m-row"><label>เลขที่<input name="number" inputmode="numeric" required maxlength="5" value="' + esc(a.number || '') + '"></label>' +
      '<label>ห้อง (เช่น 6/1)<input name="room" required maxlength="10" value="' + esc(a.room || '') + '"></label></div>' +
      '<div id="au-msg" class="err" role="alert"></div><div class="btn-row"><button class="btn btn-primary" type="submit">' + (signing ? 'สมัครแล้วเริ่มเรียน 🚀' : 'บันทึก') + '</button>' +
      '<button class="btn btn-ghost btn-sm" type="button" id="au-out">ออกจากระบบ</button></div></form>');
    if (forced) document.body.style.overflow = 'hidden';
    $('au-out').addEventListener('click', logout);
    $('au-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(e.target), btn = e.target.querySelector('[type=submit]'), msg = $('au-msg');
      btn.disabled = true;
      call({ type: 'profile', session: a.session, name: f.get('name'), number: f.get('number'), room: f.get('room') }).then((r) => {
        if (!r.ok) throw new Error(ERR[r.error] || 'บันทึกไม่สำเร็จ');
        apply(r); flash(signing ? '🎉 สมัครสำเร็จ ยินดีต้อนรับ' : 'บันทึกข้อมูลแล้ว'); location.reload();
      }).catch((err) => { btn.disabled = false; msg.style.display = 'block'; msg.textContent = err instanceof TypeError || err instanceof SyntaxError ? 'ติดต่อระบบของครูไม่ได้ ลองใหม่อีกครั้ง' : err.message; });
    });
  }

  function showAccount() {
    const a = session();
    if (!a) return showLogin(false);
    modal('<h2 id="au-title">บัญชีของฉัน</h2><p><b>' + esc(a.name) + '</b><br>เลขที่ ' + esc(a.number || '-') + ' · ห้อง ' + esc(a.room || '-') + '<br>' + esc(a.email) + '</p>' +
      '<p>ถ้าใช้เครื่องร่วมกับคนอื่น ให้ออกจากระบบเมื่อเรียนเสร็จ</p>' +
      '<div class="btn-row"><button class="btn btn-ghost btn-sm" type="button" id="au-edit">แก้ชื่อ/เลขที่/ห้อง</button><button class="btn btn-primary btn-sm" type="button" id="au-out">ออกจากระบบ</button>' + footer(false) + '</div>');
    wireClose();
    $('au-edit').addEventListener('click', () => { showProfile(false); });
    $('au-out').addEventListener('click', logout);
  }

  window.DSAuth = {
    enabled, session, isGuest, logout,
    /** true = ห้ามส่งข้อมูลใด ๆ (โหมดผู้เยี่ยมชม) */
    muted: () => enabled && isGuest(),
    open: (mode) => (session() ? showAccount() : showLogin(false, mode)),
    label: () => { const a = session(); return a ? '👤 ' + String(a.name).split(/\s+/)[0] : isGuest() ? '👀 ผู้เยี่ยมชม' : '🔐 Login'; }
  };

  if (!enabled) return;
  // แท็บอื่นเปลี่ยนผู้ใช้ → โหลดใหม่ กันเขียนข้อมูลลงของคนอื่น
  window.addEventListener('storage', (e) => { if (e.key === 'ds6.owner') location.reload(); });
  /** ปุ่ม "สมัคร" และ "เข้าสู่ระบบ" ในหน้าแรก (แถบบนมีปุ่ม Login ซึ่งสลับเป็นสมัครได้ในกล่อง) */
  function addButtons() {
    const make = (cls, mode, text) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = cls; b.textContent = text;
      b.addEventListener('click', () => showLogin(false, mode));
      return b;
    };
    const cta = document.querySelector('.hero-cta');
    if (cta) {
      const row = document.createElement('div');
      row.className = 'au-hero';
      row.appendChild(make('btn btn-primary', 'register', '📝 สมัครใช้งาน'));
      row.appendChild(make('btn btn-ghost', 'login', '🔐 เข้าสู่ระบบ'));
      cta.parentNode.insertBefore(row, cta);
    }
  }

  document.addEventListener('ds:ready', () => {
    // รอให้ tracker.js สร้างปุ่มชื่อบนแถบบนก่อน
    setTimeout(() => {
      if (!session()) addButtons();
      let msg = null;
      try { msg = sessionStorage.getItem('ds6.flash'); sessionStorage.removeItem('ds6.flash'); } catch (e) { /* ไม่เป็นไร */ }
      if (msg) DS.toast(msg);
    }, 0);
    const a = session();
    if (a && (!a.number || !a.room)) { if (GATED) showProfile(true); }
    else if (!a && !isGuest() && GATED) showLogin(true, 'login');
  });
})();
