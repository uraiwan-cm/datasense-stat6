/* ==========================================================
   music.js — เพลงตามเทศกาล (หน้าแรก)
   - เพลงตามเทศกาล: ทำนองสั้นแต่งขึ้นสำหรับเว็บนี้ สร้างเสียงสดด้วย Web Audio ไม่มีไฟล์
   - เพลงที่เป็นไฟล์ (assets/music): DataSense, Focused Flow, Grace in the Details · ปุ่ม 🎶 เปิดเมนูเลือกเพลง ไฟล์ยังไม่ถูกโหลดจนกว่าจะกดเล่น
   - ปุ่มเพลงอยู่ทุกหน้า (js/app.js โหลดไฟล์นี้) เปิดอยู่แล้วเปลี่ยนหน้า จะเล่นต่อจากตำแหน่งเดิม (ถ้าเบราว์เซอร์ไม่ให้เล่นเอง จะเล่นต่อเมื่อแตะหน้าจอครั้งแรก)
   - ปิดเสียงไว้ก่อนเสมอ ผู้ใช้กดเปิดเอง
   - ถ้ามีเทศกาลภายใน 7 วัน (จาก js/days.js) ใช้เพลงเทศกาลนั้น ไม่มีก็ใช้เพลงประจำสวน
   โน้ต: ชื่อโน้ต+ช่วงเสียง:จำนวนจังหวะ  ( - = ตัวหยุด )
   ========================================================== */
(function (root) {
  'use strict';

  const SONGS = {
    garden: { icon: '🌻', name: 'เพลงประจำสวน', bpm: 84, wave: 'triangle',
      melody: 'E5:1 G5:1 A5:2 G5:1 E5:1 D5:2 C5:1 D5:1 E5:1 G5:1 D5:4 E5:1 G5:1 C6:2 A5:1 G5:1 E5:2 D5:1 E5:1 D5:1 C5:1 C5:4',
      bass: 'C3:4 A2:4 F2:4 G2:4 C3:4 A2:4 F2:2 G2:2 C3:4' },
    newyear: { icon: '🎆', name: 'เพลงปีใหม่', bpm: 126, wave: 'triangle',
      melody: 'G5:1 G5:.5 A5:.5 B5:1 D6:1 C6:1 B5:1 A5:2 B5:1 B5:.5 C6:.5 D6:1 G5:1 A5:1 F#5:1 G5:2',
      bass: 'G2:2 G3:2 C3:2 D3:2 G2:2 B2:2 D3:2 G2:2' },
    children: { icon: '🎈', name: 'เพลงวันเด็ก', bpm: 132, wave: 'square',
      melody: 'C5:.5 E5:.5 G5:1 E5:.5 G5:.5 C6:1 A5:.5 G5:.5 E5:.5 G5:.5 D5:2 E5:.5 F5:.5 G5:1 A5:.5 G5:.5 E5:1 D5:.5 E5:.5 D5:.5 B4:.5 C5:2',
      bass: 'C3:2 G2:2 F2:2 G2:2 C3:2 A2:2 G2:2 C3:2' },
    songkran: { icon: '💦', name: 'เพลงสงกรานต์', bpm: 118, wave: 'triangle',
      melody: 'D5:.5 E5:.5 G5:1 A5:.5 B5:.5 A5:1 G5:.5 E5:.5 D5:.5 E5:.5 G5:2 B5:.5 D6:.5 B5:1 A5:.5 G5:.5 A5:1 B5:.5 A5:.5 G5:.5 E5:.5 D5:2',
      bass: 'G2:1 D3:1 G2:1 D3:1 E2:1 B2:1 G2:2 G2:1 D3:1 D3:1 A2:1 E2:2 D3:2' },
    love: { icon: '💗', name: 'เพลงแห่งความรัก', bpm: 80, wave: 'sine',
      melody: 'A4:1 C#5:1 E5:2 F#5:1 E5:1 C#5:2 D5:1 F#5:1 A5:1.5 G#5:.5 E5:4',
      bass: 'A2:4 F#2:4 D3:4 E3:4' },
    warm: { icon: '🤍', name: 'เพลงอบอุ่นใจ', bpm: 70, wave: 'sine',
      melody: 'F5:2 A5:1 G5:1 F5:2 C5:2 D5:1 F5:1 A#5:1 A5:1 G5:4 A5:2 C6:1 A5:1 G5:2 F5:1 D5:1 C5:1 F5:1 G5:1 E5:1 F5:4',
      bass: 'F2:4 D3:4 A#2:4 C3:4 F2:4 D3:4 A#2:2 C3:2 F2:4' }
  };
  // เพลงวันพาย: เอาเลขโดดของ π ตัวแรก ๆ มาแปลงเป็นโน้ต (0–9)
  const PI = '31415926535897932384626433832795';
  const SCALE = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6', 'G6', 'A6'];
  SONGS.pi = { icon: 'π', name: 'เพลงเลขพาย', bpm: 108, wave: 'triangle',
    melody: PI.split('').map((d) => SCALE[d] + ':1').join(' '), bass: 'C3:4 A2:4 F2:4 G2:4 C3:4 A2:4 F2:4 G2:4' };

  // ชื่อวันสำคัญใน days.js → เพลง
  const BY_DAY = {
    'วันขึ้นปีใหม่': 'newyear', 'วันสิ้นปี': 'newyear', 'วันเด็กแห่งชาติ': 'children',
    'เทศกาลสงกรานต์ (13–15 เม.ย.)': 'songkran', 'วันวาเลนไทน์': 'love',
    'วันพาย (π) และวันคณิตศาสตร์สากล': 'pi',
    'วันพ่อแห่งชาติ และวันชาติ': 'warm', 'วันแม่แห่งชาติ': 'warm', 'วันครู': 'warm'
  };

  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function freq(n) {
    const m = /^([A-G])(#?)(\d)$/.exec(n);
    if (!m) throw new Error('โน้ตไม่ถูกต้อง: ' + n);
    const midi = (Number(m[3]) + 1) * 12 + SEMI[m[1]] + (m[2] ? 1 : 0);
    return 440 * Math.pow(2, (midi - 69) / 12);
  }
  /** แปลงข้อความโน้ตเป็นรายการ { at, len, f } (หน่วยจังหวะ) */
  function parse(text) {
    let at = 0;
    const notes = text.split(/\s+/).map((t) => {
      const p = t.split(':'), len = Number(p[1]);
      if (!(len > 0)) throw new Error('ความยาวโน้ตไม่ถูกต้อง: ' + t);
      const n = { at, len, f: p[0] === '-' ? 0 : freq(p[0]) };
      at += len;
      return n;
    });
    return { notes, beats: at };
  }
  /** เลือกเพลงจากรายการวันสำคัญที่เรียงตามใกล้สุดแล้ว */
  function pick(list, ahead) {
    const e = list.find((x) => x.inDays <= ahead && BY_DAY[x.name]);
    return e ? { key: BY_DAY[e.name], event: e } : { key: 'garden', event: null };
  }

  // เพลงที่ให้เลือกสลับ: auto = เพลงตามเทศกาล/เพลงประจำสวนด้านบน ที่เหลือเป็นไฟล์เสียง
  const TRACKS = [
    { key: 'auto' },
    { key: 'datasense', icon: '🎵', name: 'เพลง DataSense', file: 'assets/music/datasense.mp3' },
    { key: 'focus', icon: '🎧', name: 'Focused Flow', file: 'assets/music/focused-flow.mp3' },
    { key: 'grace', icon: '🌿', name: 'Grace in the Details', file: 'assets/music/grace-in-the-details.mp3' }
  ];

  if (typeof module !== 'undefined' && module.exports) { module.exports = { SONGS, BY_DAY, TRACKS, parse, pick }; return; }

  /* ---------- เล่นเสียง ---------- */
  let ctx = null, master = null, timer = 0, parts = [], played = 0;

  function tone(f, start, dur, wave, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = wave; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol, start + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur * 0.95);
    o.connect(g); g.connect(master);
    o.start(start); o.stop(start + dur);
  }
  // จองเสียงล่วงหน้าทีละนิด แล้ววนซ้ำเมื่อจบเพลง
  function schedule() {
    parts.forEach((p) => {
      for (;;) {
        const n = p.notes[p.i], when = p.start + n.at * p.spb;
        if (when > ctx.currentTime + 0.4) break;
        if (n.f) { tone(n.f, Math.max(when, ctx.currentTime), n.len * p.spb, p.wave, p.vol); played++; }
        if (++p.i >= p.notes.length) { p.i = 0; p.start += p.beats * p.spb; }
      }
    });
  }
  function play(key) {
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return false;
    const s = SONGS[key], spb = 60 / s.bpm;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    ctx.resume();
    const t0 = ctx.currentTime + 0.1;
    // คลื่นสี่เหลี่ยมฟังดังกว่าคลื่นอื่น จึงลดระดับลง
    parts = [[s.melody, s.wave, s.wave === 'square' ? 0.07 : 0.2], [s.bass, 'sine', 0.16]]
      .map((v) => Object.assign(parse(v[0]), { wave: v[1], vol: v[2], spb, start: t0, i: 0 }));
    schedule();
    timer = setInterval(schedule, 100);
    return true;
  }
  function stop() {
    clearInterval(timer);
    if (ctx) ctx.close();
    ctx = null; parts = [];
  }

  function init() {
    if (root.DSMusic) return;
    const D = root.DSDays, S = root.DS.Store, BASE = root.DS.BASE || '';
    if (!document.querySelector('link[href$="css/music.css"]')) {
      const l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = BASE + 'css/music.css';
      document.head.appendChild(l);
    }
    const chosen = D ? pick(D.upcoming(D.today()), D.AHEAD) : { key: 'garden', event: null };
    const auto = SONGS[chosen.key];
    let idx = Math.max(0, TRACKS.findIndex((t) => t.key === S.get('musicTrack', 'auto'))), audio = null;
    const track = (i) => { const t = TRACKS[i === undefined ? idx : i]; return t.key === 'auto' ? { key: 'auto', icon: auto.icon, name: auto.name } : t; };
    const isOn = () => !!ctx || !!audio;
    const box = document.createElement('div');
    box.className = 'music-box';
    const btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'music-btn'; btn.className = 'music-btn';
    const pick_ = document.createElement('button');
    pick_.type = 'button'; pick_.id = 'music-pick'; pick_.className = 'music-next';
    pick_.setAttribute('aria-haspopup', 'true'); pick_.setAttribute('aria-expanded', 'false'); pick_.setAttribute('aria-controls', 'music-menu');
    pick_.setAttribute('aria-label', 'เลือกเพลง'); pick_.title = 'เลือกเพลง';
    pick_.innerHTML = '<span aria-hidden="true">🎶</span>';
    const menu = document.createElement('div');
    menu.id = 'music-menu'; menu.className = 'music-menu'; menu.hidden = true;
    menu.setAttribute('role', 'group'); menu.setAttribute('aria-label', 'เลือกเพลง');
    function paint() {
      const on = isOn(), t = track();
      btn.setAttribute('aria-pressed', String(on));
      btn.setAttribute('aria-label', (on ? 'ปิดเพลง: ' : 'เปิดเพลง: ') + t.name);
      btn.innerHTML = '<span class="m-ic" aria-hidden="true">' + (on ? '⏸️' : t.icon) + '</span><span><b>' + (on ? 'ปิดเพลง' : 'เปิดเพลง') + '</b><small>' + t.name + '</small></span>';
      menu.innerHTML = '<b class="mm-t">เลือกเพลง</b>' + TRACKS.map((_, k) => {
        const x = track(k), cur = k === idx;
        return '<button type="button" class="mm-i' + (cur ? ' cur' : '') + '" data-k="' + k + '"' + (cur ? ' aria-current="true"' : '') + '><span class="mm-ic" aria-hidden="true">' + x.icon + '</span><span class="mm-n">' + x.name + '</span>' +
          (cur ? '<span class="mm-on">' + (on ? '▶ กำลังเล่น' : '✓ เลือกอยู่') + '</span>' : '') + '</button>';
      }).join('');
    }
    function savePos() {
      if (audio && audio.currentTime > 0) { const p = S.get('musicPos', {}); p[TRACKS[idx].key] = Math.round(audio.currentTime * 10) / 10; S.set('musicPos', p); }
    }
    function begin(resume) {
      if (!idx) { if (!play(chosen.key)) { root.DS.toast('เบราว์เซอร์นี้เล่นเสียงไม่ได้'); return false; } S.set('musicOn', true); return true; }
      const a = new Audio(BASE + TRACKS[idx].file), pos = resume ? Number((S.get('musicPos', {}) || {})[TRACKS[idx].key]) || 0 : 0;
      audio = a; a.loop = true; a.volume = 0.6;
      if (pos) a.addEventListener('loadedmetadata', () => { if (isFinite(a.duration) && pos < a.duration - 1) a.currentTime = pos; }, { once: true });
      let last = 0;
      a.addEventListener('timeupdate', () => { if (a === audio && (a.currentTime - last > 2 || a.currentTime < last)) { last = a.currentTime; savePos(); } });
      const p = a.play();
      if (p && p.catch) p.catch(() => { if (audio === a) audio = null; paint(); if (!resume) root.DS.toast('เล่นเพลงไม่ได้ ลองกดอีกครั้ง'); });
      S.set('musicOn', true);
      return true;
    }
    function end() {
      savePos();
      stop();
      if (audio) { const a = audio; audio = null; a.pause(); a.removeAttribute('src'); a.load(); }
    }
    const closeMenu = () => { menu.hidden = true; pick_.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', () => { closeMenu(); if (isOn()) { end(); S.set('musicOn', false); } else begin(true); paint(); });
    pick_.addEventListener('click', () => {
      menu.hidden = !menu.hidden; pick_.setAttribute('aria-expanded', String(!menu.hidden));
      if (!menu.hidden) { paint(); const c = menu.querySelector('.cur'); if (c) c.focus(); }
    });
    menu.addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]');
      if (!b) return;
      end();
      idx = Number(b.dataset.k);
      S.set('musicTrack', TRACKS[idx].key);
      begin(false);
      closeMenu(); paint(); pick_.focus();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { closeMenu(); pick_.focus(); } });
    document.addEventListener('pointerdown', (e) => { if (!menu.hidden && !box.contains(e.target)) closeMenu(); });
    // สลับไปแท็บอื่น = พักเพลง กลับมาแล้วเล่นต่อ
    document.addEventListener('visibilitychange', () => {
      if (ctx) document.hidden ? ctx.suspend() : ctx.resume();
      if (audio) document.hidden ? audio.pause() : audio.play().catch(() => {});
    });
    window.addEventListener('pagehide', () => { end(); paint(); });
    paint();
    box.appendChild(menu); box.appendChild(pick_); box.appendChild(btn);
    document.body.appendChild(box);
    root.DSMusic = { key: chosen.key, state: () => ctx ? ctx.state : audio ? (audio.paused ? 'paused' : 'file') : 'off', count: () => played };

    // เปิดอยู่ตอนอยู่หน้าก่อน: เล่นต่อ ถ้าเบราว์เซอร์ไม่ให้เล่นเอง จะเล่นต่อเมื่อแตะหน้าจอครั้งแรก
    if (S.get('musicOn', false)) {
      if (idx) begin(true);
      if (!isOn() || idx === 0) {
        const go = (e) => {
          if (box.contains(e.target)) { off(); return; }
          off();
          if (S.get('musicOn', false) && !isOn()) { begin(true); paint(); }
        };
        const off = () => { document.removeEventListener('pointerdown', go, true); document.removeEventListener('keydown', go, true); };
        document.addEventListener('pointerdown', go, true); document.addEventListener('keydown', go, true);
      }
      paint();
    }
  }

  if (root.DS && root.DS.data) init(); else document.addEventListener('ds:ready', init);
})(typeof window !== 'undefined' ? window : this);
