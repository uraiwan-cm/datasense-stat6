/* ==========================================================
   tts-math.js — แปลงสูตร TeX และสัญลักษณ์ในบทเรียนเป็น "ข้อความที่อ่านออกเสียงเป็นภาษาไทยได้"
   ใช้กับเสียงอ่านประกอบ (js/tts.js) · ทดสอบใน Node ได้ (tools/verify-answers.js)
   ========================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TTSMath = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const WORDS = {
    times: 'คูณ', cdot: 'คูณ', div: 'หาร', cdots: 'ไป', ldots: 'ไป', sigma: 'ซิกมา', mu: 'มิว', pm: 'บวกลบ', Rightarrow: 'ดังนั้น', rightarrow: 'ไปเป็น',
    le: 'น้อยกว่าหรือเท่ากับ', leq: 'น้อยกว่าหรือเท่ากับ', ge: 'มากกว่าหรือเท่ากับ', geq: 'มากกว่าหรือเท่ากับ', neq: 'ไม่เท่ากับ', approx: 'ประมาณ',
    min: 'ค่าต่ำสุดของ', max: 'ค่าสูงสุดของ', sum: 'ผลรวมของ', Sigma: 'ผลรวม', alpha: 'แอลฟา', beta: 'เบตา', bar: '', '%': 'เปอร์เซ็นต์'
  };
  const SKIP = new Set(['left', 'right', 'qquad', 'quad', ',', ';', '!', ' ', ':', 'displaystyle']);

  /** อ่านกลุ่ม {…} หรือตัวอักษร/คำสั่ง 1 ตัวที่ตำแหน่ง i คืน [เนื้อหา, ตำแหน่งถัดไป] */
  function group(s, i) {
    while (s[i] === ' ') i++;
    if (s[i] === '{') {
      let d = 0, j = i;
      for (; j < s.length; j++) { if (s[j] === '{') d++; else if (s[j] === '}') { d--; if (!d) break; } }
      return [s.slice(i + 1, j), j + 1];
    }
    if (s[i] === '\\') { const m = /^\\([a-zA-Z]+|.)/.exec(s.slice(i)); return [m[0], i + m[0].length]; }
    return [s[i] || '', i + 1];
  }

  function tex(s) {
    let out = '', i = 0, abs = false;
    const rec = (t) => tex(t);
    while (i < s.length) {
      const c = s[i];
      if (c === '\\') {
        const m = /^\\([a-zA-Z]+|.)/.exec(s.slice(i)); const cmd = m[1]; i += m[0].length;
        if (cmd === 'text' || cmd === 'mathrm' || cmd === 'mathbf') { const g = group(s, i); out += ' ' + g[0] + ' '; i = g[1]; }
        else if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac') { const a = group(s, i), b = group(s, a[1]); out += ' , ' + rec(a[0]) + ' ส่วน ' + rec(b[0]) + ' , '; i = b[1]; }
        else if (cmd === 'sqrt') { const g = group(s, i); out += ' รากที่สองของ ' + rec(g[0]) + ' '; i = g[1]; }
        else if (cmd === 'bar' || cmd === 'overline') { const g = group(s, i); out += ' ' + rec(g[0]) + ' บาร์ '; i = g[1]; }
        else if (cmd === 'sum') {
          let lo = '', hi = '', j = i;
          for (let k = 0; k < 2; k++) {
            while (s[j] === ' ') j++;
            if (s[j] === '_') { const g = group(s, j + 1); lo = g[0]; j = g[1]; } else if (s[j] === '^') { const g = group(s, j + 1); hi = g[0]; j = g[1]; }
          }
          i = j; out += ' ผลรวมของ' + (lo || hi ? ' จาก ' + rec(lo) + (hi ? ' ถึง ' + rec(hi) : '') + ' ของ' : '') + ' ';
        } else if (Object.prototype.hasOwnProperty.call(WORDS, cmd)) out += ' ' + WORDS[cmd] + ' ';
        else if (cmd === '%') out += ' เปอร์เซ็นต์ ';
        else if (SKIP.has(cmd)) out += cmd === 'qquad' || cmd === 'quad' ? ' , ' : ' ';
        // คำสั่งอื่นที่ไม่รู้จัก: ข้ามไป
      } else if (c === '^') {
        const g = group(s, i + 1); i = g[1];
        out += g[0] === '2' ? ' ยกกำลังสอง ' : g[0] === '3' ? ' ยกกำลังสาม ' : ' ยกกำลัง ' + rec(g[0]) + ' ';
      } else if (c === '_') {
        const g = group(s, i + 1); i = g[1]; const t = g[0].replace(/\\/g, '');
        out += t === 'max' ? ' สูงสุด ' : t === 'min' ? ' ต่ำสุด ' : ' ตัวที่ ' + rec(g[0]) + ' ';
      } else {
        i++;
        if (c === '=') out += ' เท่ากับ '; else if (c === '+') out += ' บวก '; else if (c === '-') out += ' ลบ ';
        else if (c === '<') out += ' น้อยกว่า '; else if (c === '>') out += ' มากกว่า ';
        else if (c === '(') out += ' วงเล็บเปิด '; else if (c === ')') out += ' วงเล็บปิด ';
        else if (c === '|') { out += abs ? ' ' : ' ค่าสัมบูรณ์ของ '; abs = !abs; }
        else if (c === '%') out += ' เปอร์เซ็นต์ ';
        else if (c === '{' || c === '}') out += ' ';
        else if (c === ',') out += ' , ';
        else out += c;
      }
    }
    return out.replace(/\s+/g, ' ').replace(/( ,)+/g, ' ,').trim();
  }

  const SUB = '₀₁₂₃₄₅₆₇₈₉';
  /** สัญลักษณ์ในข้อความธรรมดา → คำอ่าน */
  function plain(t) {
    return String(t)
      .replace(/x̄/g, 'เอกซ์บาร์').replace(/ȳ/g, 'วายบาร์')
      .replace(/[₀-₉]/g, (d) => ' ' + SUB.indexOf(d) + ' ')
      .replace(/²/g, ' ยกกำลังสอง ').replace(/³/g, ' ยกกำลังสาม ')
      .replace(/×/g, ' คูณ ').replace(/÷/g, ' หาร ').replace(/≥/g, ' มากกว่าหรือเท่ากับ ').replace(/≤/g, ' น้อยกว่าหรือเท่ากับ ')
      .replace(/≈/g, ' ประมาณ ').replace(/≠/g, ' ไม่เท่ากับ ').replace(/[→⇒]/g, ' ไปเป็น ').replace(/√/g, ' รากที่สองของ ')
      .replace(/σ/g, ' ซิกมา ').replace(/μ/g, ' มิว ').replace(/Σ/g, ' ผลรวม ').replace(/±/g, ' บวกลบ ').replace(/−/g, ' ลบ ')
      .replace(/(\d)\s*%/g, '$1 เปอร์เซ็นต์').replace(/%/g, ' เปอร์เซ็นต์ ')
      .replace(/[✅✔🔎💭💡⚠️🤔👀📌🎯🏁✏️⚡🔒📝]/gu, ' ')
      .replace(/\s+/g, ' ').trim();
  }

  /** แบ่งข้อความยาวเป็นท่อน ≤ max ตัวอักษร ตัดที่ช่องว่าง/เครื่องหมายวรรคตอน (เสียงอ่านของเบราว์เซอร์สะดุดถ้าท่อนยาวเกินไป) */
  function chunks(text, max) {
    max = max || 140;
    const out = []; let cur = '';
    String(text).split(/\s+/).filter(Boolean).forEach((w) => {
      while (w.length > max) { if (cur) { out.push(cur); cur = ''; } out.push(w.slice(0, max)); w = w.slice(max); }
      if (cur && (cur + ' ' + w).length > max) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w;
      if (/[.!?;]$/.test(w) && cur.length > max * 0.6) { out.push(cur); cur = ''; }
    });
    if (cur) out.push(cur);
    return out;
  }
  return { tex, plain, chunks };
});
