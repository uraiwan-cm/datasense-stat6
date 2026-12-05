/* ==========================================================
   srcnum.js — ระบายสี "เลขในเฉลยมาจากเลขตัวไหนของโจทย์"
   เลขเดียวกันได้สีเดียวกันทั้งในโจทย์และในเฉลย · ค่าจากชุดข้อมูลใช้สีเดียว (สีฟ้าอมเขียว)
   หลัก: ไม่แน่ใจ = ไม่ระบายสี (เช่น ÷ 4 ในสูตรควอร์ไทล์ · × 100 · n − 1 · ผลลัพธ์หลังเครื่องหมาย =)
   ใช้กับข้อความก่อนเรนเดอร์สูตร (ในสูตรใช้ \textcolor) · ตรวจด้วย node tools/verify-srcnum.js
   ========================================================== */
(function (root) {
  'use strict';

  const PAL = ['#2563eb', '#d97706', '#16a34a', '#9333ea', '#db2777', '#dc2626', '#4f46e5', '#a16207'];
  const DATA = '#0891b2';
  const NUM = /\d{1,3}(?:(?:,|\{,\})\d{3})+(?!\d)(?:\.\d+)?|\d+(?:\.\d+)?/g;
  // ส่วนที่ห้ามแตะ: แท็ก HTML, ช่องที่ระบายสีไว้แล้ว, ตัวยึด {{data}}, รหัสอักขระ
  const SKIP = /<span class="hlt[^>]*>[\s\S]*?<\/span>|<[^<>]*>|\\textcolor\{[^{}]*\}\{(?:[^{}]|\{[^{}]*\})*\}|\{\{[\w:]+\}\}|&#?\w+;/g;
  const RUN = /\d+(?:\.\d+)?(?:(?:\s*\+\s*|\s*,\s*)\d+(?:\.\d+)?){2,}/g;
  const OPER = /[+\-−×÷*\/^√Σ]|\\(?:times|cdot|d?frac|div|sqrt|sum|pm)/;

  const value = (s) => parseFloat(s.replace(/\{,\}|,/g, ''));

  function ranges(s, re) {
    const out = [];
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(s))) out.push([m.index, m.index + m[0].length]);
    return out;
  }
  const within = (list, i) => list.some((r) => i >= r[0] && i < r[1]);

  // ช่วง {...} ที่เริ่มตำแหน่ง i (คืนตำแหน่งหลังปีกกาปิด)
  function group(s, i) {
    if (s[i] !== '{') return i + 1;
    let d = 0;
    for (let k = i; k < s.length; k++) { if (s[k] === '{') d++; else if (s[k] === '}' && !--d) return k + 1; }
    return s.length;
  }
  function denominators(s) {
    const out = [], re = /\\[dt]?frac/g;
    let m;
    while ((m = re.exec(s))) {
      let i = m.index + m[0].length;
      while (s[i] === ' ') i++;
      i = group(s, i);
      while (s[i] === ' ') i++;
      out.push([i, group(s, i)]);
    }
    return out;
  }

  function tokens(s) {
    const skip = ranges(s, SKIP), den = denominators(s), math = ranges(s, /\$\$[^$]+\$\$|\$[^$]+\$/g), out = [];
    NUM.lastIndex = 0;
    let m;
    while ((m = NUM.exec(s))) {
      const i = m.index, e = i + m[0].length;
      if (within(skip, i)) continue;
      const before = s.slice(Math.max(0, i - 24), i), after = s.slice(e, e + 12);
      const t = { s: i, e: e, v: value(m[0]), math: within(math, i), before: before, after: after };
      const cmd = /\\[a-zA-Z]+$/.test(before);
      t.label = (/[A-Za-zΑ-ωก-ฮ]\.$/.test(before)) ||                      // ม.6 · พ.ศ.
        (/[A-Za-zΑ-ω]$/.test(before) && !cmd) ||                            // PM2 · x2
        /\\[dt]?frac$/.test(before) ||
        /(?:ขั้น|ข้อ|คาบ|บท|ห้อง|ชุด)(?:ที่)?\s*$/.test(before);
      // ดัชนีหรือเลขชี้กำลังที่เป็นเลขตัวเดียว (มีเครื่องหมายลบนำได้)
      const sc = before.match(/([_^])(\{\s*[−-]?\s*)?$/);
      t.sub = /_\{?$/.test(before) && (/_$/.test(before) || after[0] === '}');
      t.script = !!sc && (!sc[2] || after[0] === '}');
      t.bare = /[_^]$/.test(before);                                       // ต้องครอบ {…} เมื่อระบายสี
      t.den = within(den, i) || /(?:\/|÷|\\div)\s*\(?$/.test(before);
      const coef = after.match(/^(?:\\,)?([A-Za-z])/);
      t.coef = coef ? coef[1] : /^\\(?!times|cdot|div|%|,|;|quad|le|ge|ne|approx|text|\)|\})[a-zA-Z]+/.test(after) ? '\\' : '';
      t.percent = t.v === 100 && (/(?:×|\\times|\\cdot|\*)\s*$/.test(before) || /^\s*\\?%/.test(after));
      // ผลลัพธ์: ตามหลัง = ที่ฝั่งซ้ายมีการคำนวณ
      const eq = s.slice(0, i).match(/(?:=|≈|\\approx)\s*(?:\$\s*)?[−-]?$/);
      if (eq) {
        const lhs = s.slice(0, i - eq[0].length).split(/=|≈|\\approx|·|\\quad|,\s|จึง|ได้|ดังนั้น|<[^>]*>|\n/).pop();
        // เป็นสมการ (ฝั่งซ้ายมีตัวแปร) หรือยังคำนวณต่อ ไม่นับเป็นผลลัพธ์
        const plain = lhs.replace(/[_^]\{[^{}]*\}|[_^]\w/g, '');
        const goesOn = /^\s*(?:[+\-−×÷*\/(]|\\(?:times|cdot|div))/.test(after);
        t.result = OPER.test(plain) && !/[A-Za-zΑ-ω]/.test(plain.replace(/\\[a-zA-Z]+/g, '')) && !goesOn;
        // "… ได้ d = 4" คือค่าที่เพิ่งคำนวณได้ ไม่ใช่เลขจากโจทย์
        const head = s.slice(0, i - eq[0].length);
        if (!goesOn && /(?:ได้|จึง|ดังนั้น)\s*\$?\s*[A-Za-z](?:_\{?\w+\}?|')?\s*$/.test(head)) t.result = true;
      }
      out.push(t);
    }
    return out;
  }

  // เลขต้นทางในโจทย์: ตามลำดับที่ปรากฏ
  function givens(problems, dataValues) {
    const list = [], data = new Set(dataValues), coefs = new Set(), subs = new Set(), plain = new Set(), power = new Set();
    problems.forEach((p) => {
      const runs = ranges(p, /\d+(?:\.\d+)?(?:\s*,\s+\d+(?:\.\d+)?){4,}/g);
      tokens(p).forEach((t) => {
        if (t.label || t.v === 0 || t.v === 1 || t.percent) return;
        if (t.sub) { subs.add(t.v); return; }                              // ดัชนีพจน์ ใช้เฉพาะรูป (9 − 4)
        if (t.coef) coefs.add(t.v + t.coef);
        if (within(runs, t.s)) { data.add(t.v); return; }
        (t.script ? power : plain).add(t.v);
        if (!list.includes(t.v)) list.push(t.v);
      });
    });
    const powerOnly = new Set([...power].filter((v) => !plain.has(v)));     // มีในโจทย์เฉพาะเป็นเลขชี้กำลัง
    return { list: list, data: data, coefs: coefs, subs: subs, powerOnly: powerOnly };
  }

  // (9 − 4) ที่มาจากดัชนีของ a₉ และ a₄ ในโจทย์
  function fromIndex(t, g) {
    if (!g.subs.has(t.v)) return false;
    const a = t.after.match(/^\s*[-−]\s*(\d+)\)/), b = t.before.match(/\((\d+)\s*[-−]\s*$/);
    return !!((a && /\($/.test(t.before) && g.subs.has(+a[1])) || (b && t.after[0] === ')' && g.subs.has(+b[1])));
  }

  function pickSolution(s, g, color, indexOnly) {
    const runs = ranges(s, RUN).filter((r) => s.slice(r[0], r[1]).split(/\s*[+,]\s*/).every((x) => g.data.has(parseFloat(x))));
    return tokens(s).map((t) => {
      if (t.label || t.script || t.v === 0 || t.v === 1 || t.percent) return null;
      const run = within(runs, t.s);
      // เลขชี้กำลังของโจทย์ ใช้เมื่อถูกดึงลงมาเป็นสัมประสิทธิ์ หรือเขียนเป็น n ± 1 เท่านั้น
      if (g.powerOnly.has(t.v) && !t.coef && !/^\s*[−+-]\s*1(?!\d)/.test(t.after)) return null;
      if (/คือพจน์ที่\s*\$?\s*$/.test(t.before)) return null;                 // ลำดับพจน์ที่หาได้
      if (!run && t.result) return null;
      const small = Number.isInteger(t.v) && t.v <= 4;
      if (!run && small && (t.den || (t.coef && !g.coefs.has(t.v + t.coef)))) return null;
      if (fromIndex(t, g)) return { t: t, c: color.get(t.v) || DATA, index: true };
      if (color.has(t.v) && !(indexOnly && indexOnly.has(t.v))) return { t: t, c: color.get(t.v) };
      if (g.data.has(t.v) && (run || (!t.den && (t.v >= 10 || !Number.isInteger(t.v))))) return { t: t, c: DATA, data: true };
      return null;
    }).filter(Boolean);
  }

  function wrap(s, picks) {
    picks.slice().sort((a, b) => b.t.s - a.t.s).forEach((p) => {
      const seg = s.slice(p.t.s, p.t.e);
      let x = p.t.math ? '\\textcolor{' + p.c + '}{' + seg + '}' : '<span class="srcn" style="--c:' + p.c + '">' + seg + '</span>';
      if (p.t.math && p.t.bare) x = '{' + x + '}';
      s = s.slice(0, p.t.s) + x + s.slice(p.t.e);
    });
    return s;
  }

  const flat = (d) => (!d ? [] : Array.isArray(d) ? [].concat(...d.map(flat)) : typeof d === 'object' ? flat(Object.values(d)) : [Number(d)].filter((x) => !isNaN(x)));

  /* problems: ข้อความโจทย์ (หนึ่งหรือหลายข้อความ) · solutions: ข้อความเฉลย · data: ชุดข้อมูลของข้อนั้น
     คืน { problems, solutions, usedData, count } */
  function colorize(problems, solutions, data) {
    const g = givens(problems, flat(data));
    // ให้สีเฉพาะเลขที่ถูกใช้ในเฉลยจริง (สีไม่เปลืองกับเลขที่ไม่ได้ใช้)
    const all = new Map(g.list.map((v) => [v, '?']));
    const idx = new Set();
    const used = new Set();
    let usedData = false;
    solutions.forEach((s) => pickSolution(s, g, all).forEach((p) => { if (p.data) usedData = true; else if (p.index) idx.add(p.t.v); else used.add(p.t.v); }));
    const color = new Map();
    const indexOnly = new Set([...idx].filter((v) => !used.has(v)));
    const ordered = g.list.filter((v) => used.has(v)).concat([...indexOnly]);
    ordered.forEach((v, i) => color.set(v, i < PAL.length ? PAL[i] : DATA));
    const sols = [], pros = [];
    let count = 0;
    solutions.forEach((s) => { const picks = pickSolution(s, g, color, indexOnly); count += picks.length; sols.push(wrap(s, picks)); });
    problems.forEach((p) => {
      const picks = count ? tokens(p).filter((t) => !t.label && !t.percent && (t.sub ? idx.has(t.v) : (used.has(t.v) && color.has(t.v)) || (usedData && g.data.has(t.v) && !t.script)))
        .map((t) => ({ t: t, c: color.get(t.v) || DATA })) : [];
      pros.push(wrap(p, picks));
    });
    return { problems: pros, solutions: sols, usedData: usedData, count: count };
  }

  // สลับโจทย์ระหว่างแบบปกติกับแบบระบายสี (ระบายเฉพาะตอนเปิดเฉลย โจทย์จะได้ไม่บอกใบ้ก่อนตอบ)
  function toggle(el, coloredHtml, on) {
    if (!el) return;
    if (el.dataset.srcOn === (on ? '1' : '0')) return;
    if (el._plain === undefined) el._plain = el.innerHTML;
    el.innerHTML = on ? coloredHtml : el._plain;
    el.dataset.srcOn = on ? '1' : '0';
    if (root.DS && root.DS.renderMath) root.DS.renderMath(el);
  }

  const LEGEND = '<p class="src-note">🎨 เลขสีเดียวกันคือเลขที่นำมาจากโจทย์ (สีฟ้าอมเขียว = ค่าจากชุดข้อมูล)</p>';
  const dataClass = (html, on) => (on ? html.replace(/class="databox"/g, 'class="databox srcdata"') : html);

  const api = { colorize: colorize, toggle: toggle, tokens: tokens, dataClass: dataClass, LEGEND: LEGEND, PAL: PAL, DATA: DATA };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SrcNum = api;
})(this);
