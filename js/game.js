/* ==========================================================
   game.js — เกม "ผจญภัยปราบบอส" (game.html)
   - ด่านคาบ (L<รหัสคาบ>): ข้อ "เช็กความเข้าใจ" ทุกข้อของคาบ · บอสประจำบท (C<บท>): สุ่ม 10 ข้อจากทั้งบท
   - พลังบอส = จำนวนข้อ · ตอบถูกลด 1 (ถูกติดกันตั้งแต่ข้อที่ 3 ลด 2) · ตอบผิดเสียหัวใจ 1 แล้วข้อนั้นวนกลับมาถามใหม่
   - หัวใจ 3 ดวง · ชนะได้ดาวเท่าหัวใจที่เหลือ · เก็บดาวดีที่สุดใน ds6.game = { ด่าน: ดาว } (ซิงก์ข้ามเครื่องผ่าน js/sync.js)
   - ข้อที่ตอบผิดเข้าหน้าทบทวน (ds6.misses) · ไม่ส่งข้อมูลให้ครู · ตรวจด้วย node tools/verify-game.js
   ========================================================== */
(function (root) {
  'use strict';

  const HEARTS = 3, BOSS_SIZE = 10, COMBO = 3;
  const BOSS = { 4: ['🐍', 'งูลำดับไม่รู้จบ'], 5: ['🐉', 'มังกรแคลคูลัส'], 1: ['👾', 'สัตว์ประหลาดข้อมูลมั่ว'], 2: ['🦑', 'หมึกแผนภูมิลวงตา'], 3: ['🦖', 'ไดโนค่าผิดปกติ'] };
  const MINIONS = ['👻', '🤖', '👹', '🦂', '🕷️', '🦇', '🐺', '🧟'];

  // ข้อความในข้อมูลใช้ <b> ได้ ส่วนอย่างอื่นแสดงเป็นตัวหนังสือ
  const fmt = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/&lt;(\/?)b&gt;/g, '<$1b>');

  function shuffle(list, rnd) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor((rnd || Math.random)() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /* ด่าน → { id, name, face, boss, chapter, items: [{q, no}] } หรือ null */
  function stage(data, id, rnd) {
    const ready = data.lessons.filter((l) => l.status === 'ready' && (l.quiz || []).length);
    const kind = String(id).charAt(0), n = Number(String(id).slice(1));
    if (kind === 'L') {
      const l = ready.find((x) => x.no === n);
      if (!l) return null;
      return { id: id, name: l.title, face: MINIONS[l.period % MINIONS.length], boss: false, chapter: l.chapter, no: l.no, items: shuffle(l.quiz, rnd).map((q) => ({ q: q, no: l.no })) };
    }
    if (kind === 'C') {
      const pool = [].concat(...ready.filter((l) => l.chapter === n).map((l) => l.quiz.map((q) => ({ q: q, no: l.no }))));
      if (!pool.length || !BOSS[n]) return null;
      return { id: id, name: BOSS[n][1], face: BOSS[n][0], boss: true, chapter: n, items: shuffle(pool, rnd).slice(0, BOSS_SIZE) };
    }
    return null;
  }

  const start = (count) => ({ hp: count, max: count, hearts: HEARTS, combo: 0, queue: Array.from({ length: count }, (_, i) => i), over: null, dmg: 0 });

  /* ตอบข้อแรกในคิว → สถานะใหม่ (ไม่แก้ของเดิม) */
  function answer(s, ok) {
    if (s.over) return s;
    const queue = s.queue.slice(), cur = queue.shift();
    const combo = ok ? s.combo + 1 : 0, dmg = ok ? Math.min(s.hp, combo >= COMBO ? 2 : 1) : 0;
    const hp = s.hp - dmg, hearts = s.hearts - (ok ? 0 : 1);
    if (!ok) queue.push(cur);
    return { hp: hp, max: s.max, hearts: hearts, combo: combo, queue: queue, over: hp <= 0 ? 'win' : hearts <= 0 ? 'lose' : null, dmg: dmg };
  }
  const stars = (s) => (s.over === 'win' ? s.hearts : 0);

  const api = { HEARTS, BOSS_SIZE, COMBO, BOSS, fmt, shuffle, stage, start, answer, stars };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.Game = api;

  /* ================= ฝั่งเบราว์เซอร์ ================= */
  const DS = root.DS, S = DS.Store;
  const starsText = (n) => '<span class="gm-stars" aria-label="ได้ ' + n + ' ดาว">' + '★'.repeat(n) + '<i>' + '★'.repeat(HEARTS - n) + '</i></span>';
  const won = () => S.get('game', {}) || {};
  let data = null, host = null;

  function logMiss(id, no, ok) {
    const m = S.get('misses', {}), old = m[id];
    if (ok && !old) return;
    const e = old || { kind: 'quiz', lesson: no, n: 0, cleared: true };
    if (ok) e.cleared = true; else { e.n++; e.cleared = false; e.t = Date.now(); }
    m[id] = e; S.set('misses', m);
  }

  /* ---------- หน้าเลือกด่าน ---------- */
  function menu(focusId) {
    const w = won(), last = DS.currentChapter(data);
    const chapters = [].concat(...DS.termsOf(data).map((t) => data.chapters.filter((c) => DS.termOf(c) === t.no)));
    host.innerHTML = '<p class="gm-how">ตอบถูกเพื่อโจมตี ตอบถูกติดกัน ' + COMBO + ' ข้อขึ้นไปโจมตีแรงสองเท่า ตอบผิดเสียหัวใจ มีหัวใจ ' + HEARTS + ' ดวง</p>' +
      chapters.map((c) => {
        const lessons = DS.lessonsOf(data, c.no).filter((l) => l.status === 'ready' && (l.quiz || []).length);
        if (!lessons.length) return '';
        const total = lessons.reduce((t, l) => t + (w['L' + l.no] || 0), 0) + (w['C' + c.no] || 0);
        return '<details class="card gm-ch"' + (c.no === last ? ' open' : '') + '><summary><span class="gm-face" aria-hidden="true">' + BOSS[c.no][0] + '</span><span><b>' + fmt(DS.chLabel(data, c.no)) + '</b><small>' + fmt(c.title) + ' · สะสม ' + total + '/' + (lessons.length + 1) * HEARTS + ' ดาว</small></span></summary>' +
          '<button type="button" class="gm-boss" data-stage="C' + c.no + '"><span aria-hidden="true">' + BOSS[c.no][0] + '</span> <b>บอสประจำบท: ' + fmt(BOSS[c.no][1]) + '</b> ' + starsText(w['C' + c.no] || 0) + '</button>' +
          '<div class="gm-grid">' + lessons.map((l) => '<button type="button" class="gm-lesson" data-stage="L' + l.no + '"><small>คาบ ' + l.period + '</small><span>' + fmt(DS.plainTitle(l.title)) + '</span>' + starsText(w['L' + l.no] || 0) + '</button>').join('') + '</div></details>';
      }).join('');
    host.querySelectorAll('[data-stage]').forEach((b) => b.addEventListener('click', () => play(b.dataset.stage)));
    if (focusId) { const b = host.querySelector('[data-stage="' + focusId + '"]'); if (b) { b.closest('details').open = true; b.focus(); } }
  }

  /* ---------- สู้ ---------- */
  function play(id) {
    const st = stage(data, id);
    if (!st) return menu();
    let state = start(st.items.length);
    const name = DS.plainTitle(st.name);
    host.innerHTML = '<div class="card gm-arena' + (st.boss ? ' is-boss' : '') + '">' +
      '<div class="gm-top"><button type="button" class="btn btn-ghost btn-sm" data-a="quit">← เลือกด่าน</button><span class="gm-hearts" id="gm-hearts"></span></div>' +
      '<div class="gm-foe"><span class="gm-monster" id="gm-monster" aria-hidden="true">' + st.face + '</span><b>' + fmt(name) + '</b>' +
      '<div class="gm-hp" role="progressbar" aria-label="พลังของบอส" aria-valuemin="0" aria-valuemax="' + st.items.length + '"><i></i></div><small id="gm-hptext"></small><div class="gm-pop" id="gm-pop" aria-live="polite"></div></div>' +
      '<div id="gm-q"></div></div>';
    const $ = (s) => host.querySelector(s);
    $('[data-a="quit"]').addEventListener('click', () => menu(id));

    const bars = () => {
      $('#gm-hearts').innerHTML = '<span aria-label="หัวใจเหลือ ' + state.hearts + ' ดวง">' + '❤️'.repeat(state.hearts) + '🖤'.repeat(HEARTS - state.hearts) + '</span>';
      const hp = $('.gm-hp');
      hp.setAttribute('aria-valuenow', state.hp);
      hp.firstChild.style.width = (state.hp * 100 / state.max) + '%';
      $('#gm-hptext').textContent = 'พลังบอส ' + state.hp + '/' + state.max;
    };
    const effect = (cls) => { const m = $('#gm-monster'); m.classList.remove('hit', 'crit', 'taunt'); void m.offsetWidth; m.classList.add(cls); };

    const ask = () => {
      const item = st.items[state.queue[0]], q = item.q, order = shuffle(q.choices.map((_, k) => k));
      $('#gm-pop').textContent = state.combo >= COMBO - 1 ? '🔥 ถูกติดกัน ' + state.combo + ' ข้อ ข้อนี้โจมตีแรงสองเท่า' : '';
      $('#gm-q').innerHTML = '<div class="gm-question">' + fmt(q.q) + '</div><div class="gm-choices" role="group" aria-label="ตัวเลือก">' +
        order.map((k, i) => '<button type="button" class="gm-choice" data-k="' + k + '"><span class="gm-key" aria-hidden="true">' + (i + 1) + '</span><span>' + fmt(q.choices[k]) + '</span></button>').join('') + '</div><div id="gm-after"></div>';
      DS.renderMath($('#gm-q'));
      $('#gm-q').querySelectorAll('.gm-choice').forEach((b) => b.addEventListener('click', () => pick(item, Number(b.dataset.k))));
    };

    const pick = (item, k) => {
      const q = item.q, ok = k === q.correct;
      state = answer(state, ok);
      logMiss(q.id, item.no, ok);
      document.dispatchEvent(new CustomEvent('ds:answer', { detail: { kind: 'quiz', ok: ok } }));
      $('#gm-q').querySelectorAll('.gm-choice').forEach((b) => {
        const i = Number(b.dataset.k);
        b.disabled = true;
        if (ok && i === q.correct) b.classList.add('right');
        if (!ok && i === k) b.classList.add('wrong');
      });
      bars();
      effect(ok ? (state.dmg > 1 ? 'crit' : 'hit') : 'taunt');
      $('#gm-pop').textContent = ok ? (state.dmg > 1 ? '💥 โจมตีแรง −' + state.dmg : '⚔️ โจมตีโดน −' + state.dmg) : '🛡️ พลาด! เสียหัวใจ 1 ดวง';
      const note = ok ? q.explain : DS.wrongNote(q, k) || 'ลองคิดใหม่ ข้อนี้จะวนกลับมาอีกครั้ง';
      const after = $('#gm-after');
      after.innerHTML = '<div class="feedback ' + (ok ? 'ok' : 'no') + '" role="status">' + (ok ? '🎉 ถูกต้อง! ' : '🔍 ') + fmt(note) + (ok || state.over ? '' : ' <small>(ข้อนี้จะวนกลับมาอีกครั้ง)</small>') + '</div>' +
        '<button type="button" class="btn btn-primary" data-a="next">' + (state.over ? 'ดูผล' : 'ข้อต่อไป') + ' ➜</button>';
      DS.renderMath(after);
      const next = after.querySelector('[data-a="next"]');
      next.addEventListener('click', () => (state.over ? end() : ask()));
      next.focus();
    };

    const end = () => {
      const got = stars(state), w = won(), win = state.over === 'win';
      if (win && got > (w[id] || 0)) { w[id] = got; S.set('game', w); }
      if (win && root.Rewards) { root.Rewards.act('game:' + id, got * 5); root.Rewards.check(); }
      $('#gm-pop').textContent = '';
      effect(win ? 'crit' : 'taunt');
      if (win) $('#gm-monster').classList.add('down');
      $('#gm-q').innerHTML = '<div class="gm-end"><h2 tabindex="-1">' + (win ? '🏆 ชนะแล้ว!' : '💔 หัวใจหมด') + '</h2>' +
        (win ? '<p>' + starsText(got) + '</p>' : '<p>บอสเหลือพลัง ' + state.hp + ' ลองอีกครั้ง หรือกลับไปอ่านบทเรียนก่อน</p>') +
        '<div class="btn-row"><button type="button" class="btn btn-primary" data-a="again">🔁 สู้อีกครั้ง</button>' +
        (st.no ? '<a class="btn btn-ghost" href="' + DS.lessonUrl(st.no) + '">📖 อ่านบทเรียน</a>' : '') +
        (win ? '' : '<a class="btn btn-ghost" href="review.html">📝 ทบทวนข้อที่ผิด</a>') +
        '<button type="button" class="btn btn-ghost" data-a="menu">เลือกด่านอื่น</button></div></div>';
      $('[data-a="again"]').addEventListener('click', () => play(id));
      $('[data-a="menu"]').addEventListener('click', () => menu(id));
      $('.gm-end h2').focus();
      if (win) DS.confetti($('.gm-end'));
    };

    bars();
    ask();
    host.scrollIntoView({ block: 'start' });
  }

  document.addEventListener('ds:ready', (e) => {
    host = document.getElementById('gm-root');
    if (!host) return;
    data = e.detail;
    menu();
    document.addEventListener('keydown', (ev) => {
      const list = host.querySelectorAll('.gm-choice:not([disabled])'), i = Number(ev.key) - 1;
      if (!ev.ctrlKey && !ev.metaKey && !ev.altKey && list[i]) list[i].click();
    });
  });
})(typeof window !== 'undefined' ? window : this);
