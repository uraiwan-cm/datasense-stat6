/* ==========================================================
   srcnum.js — ระบายสี "เลขในเฉลยมาจากเลขตัวไหนของโจทย์"
   สีเดียวกัน = เลขตัวเดียวกันที่ถูกนำไปใช้ ไม่ใช่แค่ค่าเท่ากัน · ค่าจากชุดข้อมูลใช้สีเดียว (สีฟ้าอมเขียว)
   หน้าที่ของเลขในโจทย์: ค่าที่กำหนดให้ตัวแปร (x = 2) · ค่าคงตัว/สัมประสิทธิ์ในสูตร (x − 2) · เลขชี้กำลัง (x²) · ปริมาณในข้อความ
   หลัก: ไม่แน่ใจ = ไม่ระบายสี (เช่น ÷ 4 ในสูตรควอร์ไทล์ · × 100 · n − 1 · ผลลัพธ์หลังเครื่องหมาย =)
   ใช้กับข้อความก่อนเรนเดอร์สูตร (ในสูตรใช้ \textcolor) · ตรวจด้วย node tools/verify-srcnum.js
   ========================================================== */
(function (root) {
  'use strict';

  const PAL = ['#2563eb', '#d97706', '#16a34a', '#9333ea', '#db2777', '#dc2626', '#4f46e5', '#a16207'];
  const DATA = '#0891b2';
  const NUM = /\d{1,3}(?:(?:,|\{,\})\d{3})+(?!\d)(?:\.\d+)?|\d+(?:\.\d+)?/g;
  // ส่วนที่ห้ามแตะ: แท็ก HTML, ช่องที่ระบายสีไว้แล้ว, ตัวยึด {{data}}, รหัสอักขระ
  // และ {}5 ในสูตร = ผู้เขียนระบุว่าเลขนี้คำนวณได้ ไม่ได้ยกมาจากโจทย์ ({} ไม่แสดงบนหน้า)
  const SKIP = /<span class="hlt[^>]*>[\s\S]*?<\/span>|<[^<>]*>|\\textcolor\{[^{}]*\}\{(?:[^{}]|\{[^{}]*\})*\}|\{\{[\w:]+\}\}|\{\}\d+(?:\.\d+)?|&#?\w+;/g;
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
        /(?:ขั้น|ข้อ|คาบ|บท|ห้อง|ชุด)(?:ที่)?\s*$/.test(before) || /ม\.\s*\d\/$/.test(before) ||
        /ตัวที่\s*$/.test(before) ||                                          // ตัวที่ 7 = ลำดับของข้อมูล
        (/ทศนิยม\s*$/.test(before) && /^\s*ตำแหน่ง/.test(after));             // ทศนิยม 2 ตำแหน่ง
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
        const lhs = s.slice(0, i - eq[0].length).split(/=|≈|\\approx|\\to(?![a-z])|\\rightarrow|·|\\quad|,\s|จึง|ได้|ดังนั้น|<[^>]*>|\n/).pop();
        // เป็นสมการ (ฝั่งซ้ายมีตัวแปร) หรือยังคำนวณต่อ ไม่นับเป็นผลลัพธ์
        const plain = lhs.replace(/[_^]\{[^{}]*\}|[_^]\w/g, '');
        const goesOn = /^\s*(?:[+\-−×÷*\/(]|\\(?:times|cdot|div))/.test(after);
        t.result = OPER.test(plain) && !/[A-Za-zΑ-ω]/.test(plain.replace(/\\[a-zA-Z]+/g, '')) && !goesOn;
        // "… ได้ d = 4" คือค่าที่เพิ่งคำนวณได้ ไม่ใช่เลขจากโจทย์
        const head = s.slice(0, i - eq[0].length);
        if (!goesOn && /(?:ได้|จึง|ดังนั้น)\s*\$?\s*[A-Za-z](?:_\{?\w+\}?|')?\s*$/.test(head)) t.result = true;
      }
      // ผลของอนุพันธ์ ลิมิต อินทิกรัล เป็นค่าที่คำนวณได้ · f(a) = b ใช้เป็นที่มาได้เฉพาะเมื่อโจทย์กำหนดไว้
      if (eq) {
        const side = s.slice(0, i - eq[0].length).split(/=|≈|\\approx|\$|·|จึง|ได้|ดังนั้น|<[^>]*>|\n/).pop();
        const goes = /^\s*(?:[+\-−×÷*\/(]|\\(?:times|cdot|div|d?frac))/.test(after);
        if (/\)'|\\d?frac\{d\}\{d[a-z]\}/.test(side) && !goes) t.result = true;
        if (/\\lim|\\int/.test(side) && !goes && !/^[A-Za-z]/.test(after)) t.result = true;
        const fv = side.match(/([A-Za-z]'*)\s*\(\s*([−-]?\d+(?:\.\d+)?)\s*\)\s*$/);
        if (fv && !goes) t.fval = fv[1] + '(' + fv[2] + ')' + m[0];
      }
      t.sign = /[−-]\s*$/.test(before) ? '-' : /\+\s*$/.test(before) ? '+' : '';
      t.times = /^\s*(?:\(|\\left\(|\\cdot|\\times|×)/.test(after) || /(?:\\cdot|\\times|×)\s*\(?\s*$/.test(before);
      t.starts = /(?:^|=|\$|\(|\{)\s*$/.test(before) && /^\s*[+−-]/.test(after);
      const mono = after.match(/^(?:\\,)?([A-Za-z])(?:\^\{?(\d+)\}?)?/);
      t.mono = t.coef && mono ? mono[1] + '^' + (mono[2] || 1) : '';
      // ในสูตร "นิพจน์ \\to ค่า" คือค่าที่เข้าใกล้ ไม่ใช่เลขจากโจทย์ (x \\to a คือการกำหนดค่าตัวแปร · ลูกศรในข้อความไม่นับ)
      const arrow = t.math && s.slice(0, i).match(/(?:\\to|\\rightarrow|\\Rightarrow)\s*[−-]?\s*$/);
      if (arrow) {
        const left = s.slice(0, i - arrow[0].length).split('$').pop();
        const algebra = /[A-Za-z]|\\d?frac/.test(left.replace(/\\[a-zA-Z]+/g, (c) => (/frac/.test(c) ? c : ' ')));
        if (algebra && !/(?:^|[^A-Za-z\\])[A-Za-z]\s*$/.test(left) && !/^\s*(?:[+\-−×÷*\/(^]|\\(?:times|cdot|div))/.test(after)) t.result = true;
      }
      Object.assign(t, role(s, t));
      out.push(t);
    }
    return out;
  }

  /* หน้าที่ของเลขตัวหนึ่ง: point = ค่าของตัวแปร · call = ค่าที่แทนในวงเล็บ · letter = สัมประสิทธิ์หน้าตัวแปร
     term = ค่าคงตัวที่บวกลบติดกับตัวแปร · pair = ค่าที่สองของคู่อันดับ · plain = อื่น ๆ */
  function role(s, t) {
    const before = s.slice(Math.max(0, t.s - 40), t.s), after = s.slice(t.e, t.e + 24);
    const to = before.match(/(?:^|[^A-Za-z\\])([A-Za-z])\s*(?:\\to|\\rightarrow|→)\s*[−-]?\s*$/);
    if (to) return { role: 'point', name: to[1] };
    const as = before.match(/(?:^|[^A-Za-z\\])([A-Za-z](?:_\{?\w+\}?)?)\s*=\s*(?:\$\s*)?[−-]?\s*$/);
    if (as && !/^\s*(?:[A-Za-z(+\-−×÷*\/^]|\\(?!quad|qquad|,|;|text|\)|\]|\}|%|Rightarrow|right)[a-zA-Z])/.test(after)) return { role: 'point', name: as[1] };
    if (t.coef) return { role: 'letter' };
    const open = /\(\s*[−-]?\s*$/.test(before);
    if (open && /^\s*(?:\\right)?\)/.test(after)) return { role: 'call' };
    if (open && /^\s*,/.test(after)) return { role: 'call' };
    const second = t.math && /\([^()$]{1,30},\s*[−-]?\s*$/.test(before) && /^\s*(?:\\right)?\)/.test(after);
    if (second) return { role: 'pair' };
    if (/^\s*[+\-−]\s*h(?![A-Za-z])/.test(after)) return { role: 'plain' };
    const near = /(?:^|[^A-Za-z\\])[A-Za-z]'?(?:_\{?\w+\}?)?(?:\^(?:\{[^{}]*\}|\w))?\}?\s*[+\-−]\s*$/.test(before) ||
      /^\s*[+\-−]\s*(?:\d+(?:\.\d+)?)?\s*[A-Za-z](?![A-Za-z])/.test(after);
    return { role: near ? 'term' : 'plain' };
  }

  // หน้าที่ของเลขที่เป็นต้นทางในโจทย์: P:ชื่อตัวแปร · T ค่าคงตัว/สัมประสิทธิ์ในสูตร · X เลขชี้กำลัง · Q ปริมาณ
  function sourceKind(t) {
    if (t.script) return 'X';
    if (t.role === 'point') return 'P:' + t.name;
    if (t.role === 'call') return t.math ? 'P:' : 'Q';
    if (t.role === 'letter' || t.role === 'term') return t.math ? 'T' : 'Q';
    return 'Q';
  }

  // เลขต้นทางในโจทย์: ตามลำดับที่ปรากฏ
  function givens(problems, dataValues) {
    const data = new Set(dataValues), coefs = new Set(), subs = new Set(), kinds = new Map(), order = [], pairs = new Set(), signs = new Set(), monos = new Set(), fvals = new Set(), seen = new Set();
    problems.forEach((p) => {
      const runs = ranges(p, /\d+(?:\.\d+)?(?:\s*,\s+\d+(?:\.\d+)?){4,}/g);
      tokens(p).forEach((t) => {
        if (t.label || t.v === 0 || t.v === 1 || t.percent) return;
        if (t.sub) { subs.add(t.v); return; }                              // ดัชนีพจน์ ใช้เฉพาะรูป (9 − 4)
        if (t.coef) coefs.add(t.v + t.coef);
        if (t.role === 'pair') pairs.add(t.v);
        if (t.fval) fvals.add(t.fval);
        if (t.mono) monos.add(t.v + t.mono);
        if (within(runs, t.s)) { data.add(t.v); return; }
        const kind = sourceKind(t), key = t.v + '|' + kind;
        if (!kinds.has(t.v)) kinds.set(t.v, new Map());
        const m = kinds.get(t.v);
        // ข้อความเดิมที่โจทย์เขียนซ้ำ เช่น f'(2) = 4 สองครั้ง นับเป็นที่เดียว
        const same = key + '|' + t.before.slice(-10) + '|' + (t.math ? 'm' : t.after);
        if (kind === 'T') signs.add(t.v + t.sign);
        if (!m.has(kind) || !(t.math && /=\s*$/.test(t.before) && seen.has(same))) m.set(kind, (m.get(kind) || 0) + 1);
        seen.add(same);
        if (!order.includes(key)) order.push(key);
      });
    });
    // f(−2) กับ x = −2 คือจุดเดียวกัน ให้เป็นต้นทางเดียว ระบายทั้งคู่ในโจทย์
    const alias = new Map();
    kinds.forEach((m, v) => {
      const named = [...m.keys()].filter((k) => k[0] === 'P' && k !== 'P:');
      if (!m.has('P:') || named.length !== 1) return;
      alias.set(v + '|P:', v + '|' + named[0]);
      m.delete('P:');
      const at = order.indexOf(v + '|P:');
      if (at >= 0) order.splice(at, 1);
    });
    return { alias: alias, order: order, kinds: kinds, data: data, coefs: coefs, subs: subs, pairs: pairs, signs: signs, monos: monos, fvals: fvals };
  }

  /* เลขในเฉลยตัวนี้มาจากต้นทางไหนของโจทย์ (null = ไม่มี หรือบอกไม่ได้แน่ชัด) */
  function sourceOf(t, g) {
    const m = g.kinds.get(t.v);
    if (!m) return null;
    const all = [...m.keys()], key = (k) => t.v + '|' + k;
    // เลขชี้กำลังของโจทย์ ใช้เมื่อถูกดึงลงมาเป็นสัมประสิทธิ์ (กำลังลดลง 1) หรือเขียนเป็น n ± 1 เท่านั้น
    const copied = t.mono && g.monos.has(t.v + t.mono);
    const pulled = (t.mono && !copied && +t.mono.split('^')[1] === t.v - 1) || (t.coef && t.after.replace(/\s/g, '').indexOf('^{' + t.v + '-1}') === 1) || /^\s*[−-]\s*1\s*\}/.test(t.after);
    if (m.has('X') && (pulled || (all.length === 1 && t.coef && !t.mono))) return key('X');
    if (t.role === 'term') return null;                                    // ค่าคงตัวในนิพจน์ที่คัดลอกหรือแยกตัวประกอบ ยังไม่ได้นำไปคำนวณ
    const P = all.filter((k) => k[0] === 'P'), hasT = m.has('T'), hasQ = m.has('Q');
    const q = m.get('Q') === 1 ? key('Q') : null;                          // ปริมาณค่าเดียวกันหลายแห่ง บอกไม่ได้ว่าตัวไหน
    if (t.role === 'point' || t.role === 'call') {
      const same = P.filter((k) => k === 'P:' + (t.name || ''));
      if (same.length) return key(same[0]);
      if (P.length === 1 && (t.role === 'call' || P[0] === 'P:')) return key(P[0]);
      return P.length ? null : q;
    }
    if (t.role === 'letter') return hasT && copied ? key('T') : q;       // 6x ที่เพิ่งคำนวณได้ ไม่ใช่ 6 ของ x − 6
    const n = P.length + (hasT ? 1 : 0) + (hasQ ? 1 : 0);
    if (n !== 1) return null;
    // ค่าคงตัวในสูตรถือว่าถูกใช้เมื่อยังอยู่ในรูปการคำนวณเดิม (เครื่องหมายเดิม หรือนำไปคูณ)
    if (hasT && !(t.times || (t.sign && g.signs.has(t.v + t.sign)) || (t.starts && g.signs.has(t.v)))) return null;
    return hasQ ? q : key(hasT ? 'T' : P[0]);
  }

  // (9 − 4) ที่มาจากดัชนีของ a₉ และ a₄ ในโจทย์
  function fromIndex(t, g) {
    if (!g.subs.has(t.v)) return false;
    const a = t.after.match(/^\s*[-−]\s*(\d+)\)/), b = t.before.match(/\((\d+)\s*[-−]\s*$/);
    return !!((a && /\($/.test(t.before) && g.subs.has(+a[1])) || (b && t.after[0] === ')' && g.subs.has(+b[1])));
  }

  function pickSolution(s, g, color, indexOnly, made) {
    const runs = ranges(s, RUN).filter((r) => s.slice(r[0], r[1]).split(/\s*[+,]\s*/).every((x) => g.data.has(parseFloat(x))));
    return tokens(s).map((t) => {
      if (t.label || t.script || t.v === 0 || t.v === 1 || t.percent) return null;
      const run = within(runs, t.s);
      if (t.result) made.add(t.v);
      else if (!run && !t.sub && made.has(t.v) && !((t.role === 'point' || t.role === 'call') && [...(g.kinds.get(t.v) || new Map()).keys()].some((k) => k[0] === 'P'))) return null;
      if (/คือพจน์ที่\s*\$?\s*$/.test(t.before)) return null;                 // ลำดับพจน์ที่หาได้
      if (!run && (t.result || (t.fval && !g.fvals.has(t.fval) && !(g.kinds.get(t.v) || new Map()).has('Q')))) return null;
      if (!run && t.role === 'pair' && !g.pairs.has(t.v)) return null;       // ค่า y ของจุดเป็นค่าที่คำนวณได้
      const small = Number.isInteger(t.v) && t.v <= 4;
      // ค่าที่แทนในวงเล็บของตัวแปรที่โจทย์กำหนด เช่น (3) − 3 ในตัวส่วน นับว่านำมาใช้
      const placed = t.role === 'call' && [...(g.kinds.get(t.v) || new Map()).keys()].some((k) => k[0] === 'P');
      if (!run && small && !placed && (t.den || (t.coef && !g.coefs.has(t.v + t.coef)))) return null;
      if (fromIndex(t, g)) return { t: t, c: DATA, index: true };
      const key = run && g.data.has(t.v) ? null : sourceOf(t, g);
      if (key && !(indexOnly && indexOnly.has(t.v))) return { t: t, c: color.get(key) || DATA, key: key };
      if (g.data.has(t.v) && (run || (!t.den && t.role !== 'term' && (t.v >= 10 || !Number.isInteger(t.v))))) return { t: t, c: DATA, data: true };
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

  const flat = (d) => (d === null || d === undefined || d === '' ? [] : Array.isArray(d) ? [].concat(...d.map(flat)) : typeof d === 'object' ? flat(Object.values(d)) : [Number(d)].filter((x) => !isNaN(x)));

  /* problems: ข้อความโจทย์ (หนึ่งหรือหลายข้อความ) · solutions: ข้อความเฉลย · data: ชุดข้อมูลของข้อนั้น
     คืน { problems, solutions, usedData, count } */
  function colorize(problems, solutions, data) {
    const g = givens(problems, flat(data));
    // ให้สีเฉพาะเลขที่ถูกใช้ในเฉลยจริง (สีไม่เปลืองกับเลขที่ไม่ได้ใช้)
    const idx = new Set(), used = new Set();
    let usedData = false;
    let made = new Set();
    solutions.forEach((s) => pickSolution(s, g, new Map(), null, made).forEach((p) => { if (p.data) usedData = true; else if (p.index) idx.add(p.t.v); else used.add(p.key); }));
    const color = new Map(), usedValues = new Set([...used].map((k) => parseFloat(k)));
    const indexOnly = new Set([...idx].filter((v) => !usedValues.has(v)));
    g.order.filter((k) => used.has(k)).concat([...indexOnly].map((v) => v + '|I')).forEach((k, i) => color.set(k, i < PAL.length ? PAL[i] : DATA));
    const idxColor = (v) => color.get(v + '|I') || color.get([...used].find((k) => parseFloat(k) === v)) || DATA;
    const sols = [], pros = [];
    let count = 0;
    made = new Set();
    solutions.forEach((s) => {
      const picks = pickSolution(s, g, color, indexOnly, made);
      picks.forEach((p) => { if (p.index) p.c = idxColor(p.t.v); });
      count += picks.length;
      sols.push(wrap(s, picks));
    });
    problems.forEach((p) => {
      const runs = ranges(p, /\d+(?:\.\d+)?(?:\s*,\s+\d+(?:\.\d+)?){4,}/g);
      const picks = !count ? [] : tokens(p).map((t) => {
        if (t.label || t.percent) return null;
        if (t.sub) return idx.has(t.v) ? { t: t, c: idxColor(t.v) } : null;
        if (within(runs, t.s)) return usedData && g.data.has(t.v) ? { t: t, c: DATA } : null;
        const own = t.v + '|' + sourceKind(t), key = g.alias.get(own) || own;
        return used.has(key) ? { t: t, c: color.get(key) } : null;
      }).filter(Boolean);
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

  const LEGEND = '<p class="src-note">🎨 เลขสีเดียวกันคือเลขตัวเดียวกันที่นำจากโจทย์มาใช้ (สีฟ้าอมเขียว = ค่าจากชุดข้อมูล)</p>';
  const dataClass = (html, on) => (on ? html.replace(/class="databox"/g, 'class="databox srcdata"') : html);

  const api = { colorize: colorize, toggle: toggle, tokens: tokens, dataClass: dataClass, LEGEND: LEGEND, PAL: PAL, DATA: DATA };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SrcNum = api;
})(this);
