/* ==========================================================
   tts.js — เสียงอ่านประกอบบทเรียน (Text-to-Speech ของเบราว์เซอร์ ไม่ต้องอัดเสียง ไม่ใช้อินเทอร์เน็ตภายนอก)
   - อ่านจุดประสงค์ ชวนคิด เนื้อหา/สูตร ตัวอย่างโจทย์ (อ่านวิธีทำเมื่อเปิดอยู่) และสรุปท้ายคาบ ทีละส่วน พร้อมไฮไลต์ส่วนที่กำลังอ่าน
   - สูตรแปลงเป็นคำอ่านภาษาไทยด้วย js/tts-math.js · ข้ามกราฟ ช่องกรอก ปุ่ม และส่วนฝึก/ควิซ (ต้องคิดเอง)
   - ใช้ได้เมื่อเครื่องมีเสียงภาษาไทย (Windows/Android/iOS/macOS ส่วนใหญ่มี) ถ้าไม่มีจะแจ้งให้ทราบ
   - อยู่ร่วมกับโหมดนำเสนอได้: อ่านเฉพาะสไลด์ที่แสดงอยู่
   ========================================================== */
(function () {
  'use strict';
  if (document.body.dataset.page !== 'lesson') return;
  const DS = window.DS, S = DS && DS.Store, TM = window.TTSMath;
  if (!('speechSynthesis' in window) || !TM) return;
  const synth = window.speechSynthesis;
  const READ = ['sec-obj', 'sec-warm', 'sec-concept', 'sec-ex', 'sec-sum'];
  const SKIP_SEL = 'script,style,button,input,textarea,select,svg,canvas,[hidden],.katex-html,.sr-only,.num,.ic,.tts-sec-btn,.btn,.chart-fig svg,.answer-row,.play,.drill,.lp2,.hl-hint';
  let list = [], idx = 0, chunkList = [], ci = 0, state = 'stop', token = 0, rate = S ? S.get('ttsRate', 0.95) : 0.95, voice = null, bar = null;
  const root = () => document.getElementById('lesson-root');

  /* ---------- ดึงข้อความที่ "พูดได้" จาก DOM ---------- */
  function say(node) {
    if (node.nodeType === 3) return node.nodeValue;
    if (node.nodeType !== 1) return '';
    if (node.matches(SKIP_SEL) && !node.classList.contains('katex')) return '';
    if (node.classList.contains('katex')) {
      const a = node.querySelector('annotation[encoding="application/x-tex"]');
      return a ? ' ' + TM.tex(a.textContent.replace(/\\textcolor\{#\w+\}\{([^{}]*)\}/g, '$1')) + ' ' : '';
    }
    if (node.classList.contains('katex-display')) return ' ' + Array.from(node.childNodes).map(say).join('') + ' ';
    if (node.tagName === 'TABLE') {
      const cell = (c) => say(c).replace(/\s+/g, ' ').replace(/( \.)+\s*$/, '').trim();   // ผ่าน say เพื่อให้สูตรในช่องตารางอ่านเป็นคำ
      const heads = Array.from(node.querySelectorAll('thead th')).map(cell);
      return ' ตาราง ' + Array.from(node.querySelectorAll('tbody tr')).map((tr) => Array.from(tr.children).map((td, k) => (heads[k] ? heads[k] + ' ' : '') + TM.plain(cell(td))).join(' , ') + ' . ').join(' ') + ' ';
    }
    if (node.tagName === 'FIGURE') { const cap = node.querySelector('figcaption'); return cap ? ' ภาพ ' + say(cap) + ' . ' : ''; }
    let t = Array.from(node.childNodes).map(say).join('');
    if (/^(P|LI|H[1-6]|DIV|DT|DD|TR|ARTICLE|SECTION)$/.test(node.tagName)) t += ' . ';
    if (node.classList.contains('lvl')) t = t.trim() + ' . ';
    if (node.classList.contains('sn')) t = t.trim() + ' , ';
    return t;
  }
  const clean = (t) => TM.plain(t).replace(/(\s*\.\s*){2,}/g, ' . ').replace(/\s+/g, ' ').trim();

  function build() {
    list = [];
    READ.forEach((id) => {
      const sec = document.getElementById(id); if (!sec) return;
      const card = sec.querySelector(':scope > .card'); if (!card) return;
      const h = card.querySelector('h2'), title = h ? clean(Array.from(h.childNodes).filter((n) => !(n.nodeType === 1 && n.matches('.num,.tts-sec-btn'))).map(say).join('')) : '';
      list.push({ el: h || card, text: title, sec: id, label: title, head: true });
      Array.from(card.children).forEach((el) => {
        if (el === h) return;
        const t = clean(say(el)); if (t) list.push({ el, text: t, sec: id, label: title });
      });
    });
  }
  const visible = (u) => u.el.getClientRects().length > 0 && !u.el.closest('[hidden]') && getComputedStyle(u.el).display !== 'none';

  /* ---------- เสียง ---------- */
  function pickVoice() {
    const v = synth.getVoices().filter((x) => /^th/i.test(x.lang));
    voice = v.find((x) => /premwadee|achara|niwat|google/i.test(x.name)) || v[0] || null;
    return voice;
  }
  if (synth.addEventListener) synth.addEventListener('voiceschanged', pickVoice);
  pickVoice();

  /* ---------- เล่น ---------- */
  function highlight(on) {
    const u = list[idx]; if (!u) return;
    document.querySelectorAll('.tts-now').forEach((e) => e.classList.remove('tts-now'));
    if (on) { u.el.classList.add('tts-now'); u.el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  }
  function nextVisible(from, dir) { let i = from; while (i >= 0 && i < list.length) { if (visible(list[i])) return i; i += dir; } return -1; }

  function playUnit(i) {
    const j = nextVisible(i, 1);
    if (j < 0) return stop();
    idx = j; chunkList = TM.chunks(list[idx].text, 130); ci = 0;
    highlight(true); paint(); speakChunk();
  }
  function speakChunk() {
    const my = ++token;
    if (ci >= chunkList.length) return playUnit(idx + 1);
    const u = new SpeechSynthesisUtterance(chunkList[ci]);
    u.lang = (voice && voice.lang) || 'th-TH'; if (voice) u.voice = voice; u.rate = rate;
    u.onend = () => { if (my !== token || state !== 'play') return; ci++; speakChunk(); };
    u.onerror = (e) => { if (my !== token) return; if (e.error === 'canceled' || e.error === 'interrupted') return; ci++; if (state === 'play') speakChunk(); };
    synth.speak(u);
  }
  function start(fromSec) {
    stopSpeech(); build();
    if (!list.length) return;
    if (!pickVoice() && DS && DS.toast) DS.toast('ไม่พบเสียงภาษาไทยในเครื่องนี้ เสียงอาจอ่านไม่ถูก ลองเปิดด้วย Chrome/Edge หรือติดตั้งเสียงไทยในระบบ');
    let i = fromSec ? list.findIndex((u) => u.sec === fromSec) : 0; if (i < 0) i = 0;
    state = 'play'; ensureBar(); playUnit(i);
  }
  function stopSpeech() { token++; synth.cancel(); }
  function stop() { stopSpeech(); state = 'stop'; highlight(false); if (bar) { bar.remove(); bar = null; } paintHero(); }
  function toggle() {
    if (state === 'play') { synth.pause(); state = 'pause'; } else if (state === 'pause') { synth.resume(); state = 'play'; if (!synth.speaking) speakChunk(); }
    paint();
  }
  function jump(dir) {
    if (state === 'stop') return;
    const j = nextVisible(idx + dir, dir); if (j < 0) return;
    stopSpeech(); state = 'play'; playUnit(j);
  }
  function setRate(r) { rate = r; if (S) S.set('ttsRate', r); if (state === 'play') { stopSpeech(); speakChunk(); } }

  /* ---------- ปุ่มและเครื่องเล่นเล็ก ---------- */
  function ensureBar() {
    if (bar) return;
    bar = document.createElement('div'); bar.className = 'tts-bar no-print'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'เสียงอ่านประกอบ');
    bar.innerHTML = '<button type="button" data-a="prev" aria-label="ส่วนก่อนหน้า">⏮</button><button type="button" data-a="play" aria-label="หยุดชั่วคราว/เล่นต่อ">⏸</button><button type="button" data-a="next" aria-label="ส่วนถัดไป">⏭</button><button type="button" data-a="stop" aria-label="หยุดอ่าน">⏹</button>' +
      '<label class="tts-rate">ความเร็ว <select aria-label="ความเร็วเสียง">' + [[0.75, 'ช้า'], [0.95, 'ปกติ'], [1.2, 'เร็ว'], [1.5, 'เร็วมาก']].map((r) => '<option value="' + r[0] + '"' + (Math.abs(r[0] - rate) < 0.01 ? ' selected' : '') + '>' + r[1] + '</option>').join('') + '</select></label><span class="tts-label" aria-live="polite"></span>';
    bar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; ({ prev: () => jump(-1), next: () => jump(1), play: toggle, stop })[b.dataset.a](); });
    bar.querySelector('select').addEventListener('change', (e) => setRate(Number(e.target.value)));
    document.body.appendChild(bar);
  }
  function paint() { if (!bar) return; bar.querySelector('[data-a=play]').textContent = state === 'pause' ? '▶' : '⏸'; bar.querySelector('.tts-label').textContent = '🔊 ' + (list[idx] ? list[idx].label : ''); paintHero(); }
  function paintHero() { const b = document.getElementById('tts-btn'); if (b) b.setAttribute('aria-pressed', state !== 'stop'); }

  function addButtons() {
    const hero = document.querySelector('.lesson-hero .container');
    if (!hero || document.getElementById('tts-btn')) return;
    const b = document.createElement('button');
    b.id = 'tts-btn'; b.type = 'button'; b.className = 'btn btn-ghost btn-sm no-print tts-btn'; b.setAttribute('aria-pressed', 'false');
    b.textContent = '🔊 ฟังบทเรียน'; b.title = 'ให้เบราว์เซอร์อ่านเนื้อหาให้ฟังเป็นภาษาไทย (ไม่รวมแบบฝึกหัดและควิซ)';
    b.addEventListener('click', () => { if (state === 'stop') start(); else stop(); });
    (document.getElementById('present-btn') ? document.getElementById('present-btn').after(b) : hero.appendChild(b));
    READ.forEach((id) => {
      const h = document.querySelector('#' + id + ' > .card > h2'); if (!h || h.querySelector('.tts-sec-btn')) return;
      const s = document.createElement('button'); s.type = 'button'; s.className = 'tts-sec-btn no-print'; s.textContent = '🔊'; s.setAttribute('aria-label', 'ฟังตั้งแต่ส่วนนี้'); s.title = 'ฟังตั้งแต่ส่วนนี้';
      s.addEventListener('click', () => start(id)); h.appendChild(s);
    });
  }
  let tries = 0;
  const t = setInterval(() => { if (document.querySelector('.lesson-hero .container') && document.getElementById('sec-obj')) { addButtons(); clearInterval(t); } else if (++tries > 40) clearInterval(t); }, 250);
  window.addEventListener('pagehide', () => synth.cancel());
  window.TTS = { start, stop, build: () => { build(); return list.map((u) => ({ sec: u.sec, text: u.text })); } };
})();
