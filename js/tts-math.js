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
    min: 'ค่าต่ำสุดของ', max: 'ค่าสูงสุดของ', sum: 'ผลรวมของ', Sigma: 'ผลรวม', alpha: 'แอลฟา', beta: 'เบตา', bar: '', '%': 'เปอร์เซ็นต์',
    ne: 'ไม่เท่ากับ', infty: 'อนันต์', to: 'เข้าใกล้', pi: 'พาย', Delta: 'เดลตา', ln: 'ล็อกธรรมชาติของ', cup: 'ยูเนียน', in: 'เป็นสมาชิกของ', equiv: 'เท่ากับทุกค่า',
    iff: 'ก็ต่อเมื่อ', Longleftrightarrow: 'ก็ต่อเมื่อ', circ: 'องศา', lim: 'ลิมิต'
  };
  const SKIP = new Set(['left', 'right', 'big', 'Big', 'qquad', 'quad', ',', ';', '!', ' ', ':', 'displaystyle']);
  const PRIME = ['', 'ไพรม์', 'ดับเบิลไพรม์', 'ทริปเปิลไพรม์'];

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

  /** อ่านขีดล่าง/ขีดบนที่ตามหลังเครื่องหมาย (ผลรวม อินทิกรัล การแทนค่า) คืน [ล่าง, บน, ตำแหน่งถัดไป] */
  function bounds(s, i) {
    let lo = '', hi = '', j = i;
    for (let k = 0; k < 2; k++) {
      while (s[j] === ' ') j++;
      if (s[j] === '_') { const g = group(s, j + 1); lo = g[0]; j = g[1]; } else if (s[j] === '^') { const g = group(s, j + 1); hi = g[0]; j = g[1]; }
    }
    return [lo, hi, j];
  }
  /** อนุพันธ์ที่เขียนเป็นเศษส่วน เช่น d/dx, dy/dx, d²y/dx² (ถ้าไม่ใช่คืน null) */
  function derivative(num, den) {
    const a = /^\s*d\s*(\^\{?2\}?)?\s*([a-zA-Z])?\s*$/.exec(num), b = /^\s*d\s*([a-z])\s*(\^\{?2\}?)?\s*$/.exec(den);
    if (!a || !b || !!a[1] !== !!b[2]) return null;
    const second = a[1] ? 'อันดับสอง' : '';
    if (!a[2]) return ' อนุพันธ์' + second + 'เทียบกับ ' + b[1] + ' ของ ';
    return second ? ' อนุพันธ์อันดับสองของ ' + a[2] + ' เทียบกับ ' + b[1] + ' ' : ' ดี ' + a[2] + ' ดี ' + b[1] + ' ';
  }
  /** ฟังก์ชัน เช่น f(x), f'(a), s(t) อ่านว่า "f ของ x" คืน [คำอ่าน, ตำแหน่งถัดไป] หรือ null */
  function call(s, i) {
    const name = s[i];
    if (!/[a-zA-Z]/.test(name)) return null;
    // ตัวอักษรติดกันไม่ใช่ชื่อฟังก์ชัน ยกเว้นค่าคงตัวคูณฟังก์ชัน เช่น kf(x), cf(x)
    if (/[a-zA-Z]/.test(s[i - 1] || '') && !(/[fg]/.test(name) && /[kc]/.test(s[i - 1]) && !/[a-zA-Z]/.test(s[i - 2] || ''))) return null;
    let j = i + 1, p = 0;
    while (s[j] === "'") { p++; j++; }
    while (s[j] === ' ') j++;
    if (s.startsWith('\\left', j)) j += 5;
    if (s[j] !== '(') return null;
    let d = 0, k = j;
    for (; k < s.length; k++) { if (s[k] === '(') d++; else if (s[k] === ')') { d--; if (!d) break; } }
    if (d) return null;
    const arg = s.slice(j + 1, k).replace(/\\right\s*$/, '').trim();
    if (!arg || /=|,/.test(arg)) return null;
    const known = /[fghFG]/.test(name) || (p > 0) || (/[sv]/.test(name) && /^(t|\d+)$/.test(arg)) || (/[APRCVS]/.test(name) && /^[a-z]$/.test(arg));
    if (!known || (name === 'h' && !/^([a-z]|\d+)$/.test(arg))) return null;   // h(2x + h) คือการคูณ
    const simple = /^(-?\s*\d+(\.\d+)?|[a-zA-Z]|[fgh]'*\s*\([a-z]\))$/.test(arg);
    return [' ' + name + ' ' + (PRIME[p] || '') + ' ของ ' + (simple ? tex(arg) : 'วงเล็บเปิด ' + tex(arg) + ' วงเล็บปิด') + ' ', k + 1];
  }

  function tex(src) {
    // ดิฟเฟอเรนเชียล เช่น \,dx อ่านว่า "ดี x" · ลบเครื่องหมายสภาพแวดล้อมและการขึ้นบรรทัด
    const s = String(src)
      .replace(/\\(begin|end)\{\w+\*?\}/g, ' ').replace(/\\\\(\[[^\]]*\])?/g, ' , ').replace(/&/g, ' ')
      .replace(/(^|\\,|\\ |\s|[)\]}\d])d([xturAV])(?![a-zA-Z{])/g, '$1 \\text{ดี $2} ');
    let out = '', i = 0, abs = false;
    const rec = (t) => tex(t);
    while (i < s.length) {
      const c = s[i];
      if (c === '\\') {
        const m = /^\\([a-zA-Z]+|.)/.exec(s.slice(i)); const cmd = m[1]; i += m[0].length;
        if (cmd === 'text' || cmd === 'mathrm' || cmd === 'mathbf') { const g = group(s, i); out += ' ' + g[0] + ' '; i = g[1]; }
        else if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac') { const a = group(s, i), b = group(s, a[1]), dv = derivative(a[0], b[0]); out += dv || ' , ' + rec(a[0]) + ' ส่วน ' + rec(b[0]) + ' , '; i = b[1]; }
        else if (cmd === 'sqrt') { const g = group(s, i); out += ' รากที่สองของ ' + rec(g[0]) + ' '; i = g[1]; }
        else if (cmd === 'bar' || cmd === 'overline') { const g = group(s, i); out += ' ' + rec(g[0]) + (cmd === 'overline' && /^\d+$/.test(g[0]) ? ' ซ้ำ ' : ' บาร์ '); i = g[1]; }
        else if (cmd === 'mathbb') { const g = group(s, i); out += g[0] === 'N' ? ' จำนวนนับ ' : ' ' + g[0] + ' '; i = g[1]; }
        else if (cmd === 'lim') {
          const b = bounds(s, i), m = /^([\s\S]*?)\\to(?![a-zA-Z])([\s\S]*)$/.exec(b[0]); i = b[2];
          if (m) out += ' ลิมิตเมื่อ ' + rec(m[1]) + (/\\infty/.test(m[2]) ? ' เข้าสู่' : ' เข้าใกล้ ') + rec(m[2]).replace(/ลบ อนันต์/, 'ลบอนันต์') + ' ของ ';
          else out += ' ลิมิต ';
        } else if (cmd === 'int') {
          const b = bounds(s, i); i = b[2];
          const of = /^\s*($|[=+])/.test(s.slice(i)) ? '' : 'ของ';   // ไม่มีตัวถูกอินทิเกรตตามมา
          out += b[0] || b[1] ? ' อินทิกรัลจาก ' + rec(b[0]) + ' ถึง ' + rec(b[1]) + (of ? ' ' + of : '') + ' ' : ' อินทิกรัล' + of + ' ';
        }
        else if (cmd === 'lvert' || cmd === 'rvert') out += cmd === 'lvert' ? ' ค่าสัมบูรณ์ของ ' : ' ';
        else if (cmd === '{' || cmd === '}') out += cmd === '{' ? ' เซต ' : ' ';
        else if (cmd === 'sum') {
          const b = bounds(s, i), lo = b[0], hi = b[1];
          i = b[2]; out += ' ผลรวมของ' + (lo || hi ? ' จาก ' + rec(lo) + (hi ? ' ถึง ' + rec(hi) : '') + ' ของ' : '') + ' ';
        } else if (Object.prototype.hasOwnProperty.call(WORDS, cmd)) out += ' ' + WORDS[cmd] + ' ';
        else if (cmd === '%') out += ' เปอร์เซ็นต์ ';
        else if (SKIP.has(cmd)) out += cmd === 'qquad' || cmd === 'quad' ? ' , ' : ' ';
        // คำสั่งอื่นที่ไม่รู้จัก: ข้ามไป
      } else if (c === '^') {
        const g = group(s, i + 1); i = g[1];
        out += g[0] === '-' ? ' ทางซ้าย ' : g[0] === '+' ? ' ทางขวา ' : g[0] === '\\circ' ? ' องศา ' : g[0] === '2' ? ' ยกกำลังสอง ' : g[0] === '3' ? ' ยกกำลังสาม ' : ' ยกกำลัง ' + rec(g[0]) + ' ';
      } else if (c === '_') {
        const g = group(s, i + 1); i = g[1]; const t = g[0].replace(/\\/g, '');
        out += t === 'max' ? ' สูงสุด ' : t === 'min' ? ' ต่ำสุด ' : ' ตัวที่ ' + rec(g[0]) + ' ';
      } else if (c === "'") {
        let p = 0; while (s[i] === "'") { p++; i++; }
        out += ' ' + (PRIME[p] || 'ไพรม์') + ' ';
      } else if (c === ']') {
        const b = bounds(s, i + 1);
        if (b[0] && b[1]) { out += ' วงเล็บเหลี่ยมปิด แทนค่าจาก ' + rec(b[0]) + ' ถึง ' + rec(b[1]) + ' '; i = b[2]; } else { out += ' วงเล็บเหลี่ยมปิด '; i++; }
      } else {
        const fn = call(s, i);
        if (fn) { out += fn[0]; i = fn[1]; continue; }
        i++;
        if (c === '=') out += ' เท่ากับ '; else if (c === '+') out += ' บวก '; else if (c === '-') out += ' ลบ ';
        else if (c === '<') out += ' น้อยกว่า '; else if (c === '>') out += ' มากกว่า ';
        else if (c === '[') out += ' วงเล็บเหลี่ยมเปิด ';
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
    // ตัวห้อยที่พิมพ์เป็นข้อความธรรมดา เช่น x_i, x_{i+1}, x_max, σ_y
    return String(t)
      .replace(/([A-Za-zσμ])_(max|min)/g, (m, v, k) => v + (k === 'max' ? ' สูงสุด ' : ' ต่ำสุด '))
      .replace(/([σμ]²?)_([a-z])/g, '$1 ของ $2 ')
      .replace(/([A-Za-z]\u0304?)_(?:\{([^{}]*)\}|([a-z0-9]))/g, (m, v, a, b) => v + ' ตัวที่ ' + (a || b).replace(/\+/g, ' บวก ') + ' ')
      .replace(/x̄/g, 'เอกซ์บาร์').replace(/ȳ/g, 'วายบาร์')
      .replace(/[₀-₉]/g, (d) => ' ' + SUB.indexOf(d) + ' ')
      .replace(/²/g, ' ยกกำลังสอง ').replace(/³/g, ' ยกกำลังสาม ')
      .replace(/×/g, ' คูณ ').replace(/÷/g, ' หาร ').replace(/≥/g, ' มากกว่าหรือเท่ากับ ').replace(/≤/g, ' น้อยกว่าหรือเท่ากับ ')
      .replace(/≈/g, ' ประมาณ ').replace(/≠/g, ' ไม่เท่ากับ ').replace(/[→⇒]/g, ' ไปเป็น ').replace(/√/g, ' รากที่สองของ ')
      .replace(/∞/g, ' อนันต์ ').replace(/∫/g, ' อินทิกรัล ').replace(/π/g, ' พาย ').replace(/Δ/g, ' เดลตา ').replace(/′/g, ' ไพรม์ ')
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
