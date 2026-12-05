/* ==========================================================
   tool-category.js — เครื่องมือข้อมูลเชิงคุณภาพ (tools/category.html) ภาคเรียนที่ 2 บทที่ 2
   จัดระเบียบคำตอบ → ตารางความถี่ ร้อยละ มุม ฐานนิยม → แผนภูมิแท่ง วงกลม รูปภาพ
   ใช้ Charts (charts.js) · ไม่เก็บและไม่ส่งข้อมูลใด ๆ · ตรวจด้วย node tools/verify-category.js
   ========================================================== */
(function (root) {
  'use strict';

  const MAX_ITEMS = 2000, MAX_CATS = 12, MAX_NAME = 30, PIE_MAX = 5, PG_ICONS = 12;
  const tidy = (s) => String(s).normalize('NFC').replace(/[​-‍﻿]/g, '').replace(/\s+/g, ' ').trim();

  // คำตอบดิบ คั่นด้วยบรรทัดใหม่ จุลภาค หรืออัฒภาค (เว้นวรรคอยู่ในชื่อหมวดได้)
  const parseRaw = (text) => String(text).split(/[\n\r,;，\t]+/).map(tidy).filter(Boolean).map((name) => [name, 1]);
  // ตารางที่นับแล้ว บรรทัดละ "หมวด จำนวน"
  function parseTable(text) {
    const out = [], seen = new Set();
    String(text).split(/\r?\n/).forEach((line, i) => {
      if (!tidy(line)) return;
      const m = /^(.*?)\s*[\s,:=]\s*(\d{1,6})$/.exec(tidy(line));
      const name = m && tidy(m[1].replace(/[,:=]+$/, ''));
      if (!name) throw new Error('บรรทัดที่ ' + (i + 1) + ' ต้องเป็น "ชื่อหมวด จำนวนเต็ม" เช่น รถจักรยานยนต์ 18');
      if (seen.has(name)) throw new Error('ชื่อหมวด "' + name + '" ซ้ำในตาราง');
      seen.add(name); out.push([name, Number(m[2])]);
    });
    return out;
  }
  // เกณฑ์แก้ไข บรรทัดละ "คำเดิม = คำใหม่" ถ้าไม่ใส่คำใหม่แปลว่าไม่นำมานับ
  function parseRules(text) {
    const map = new Map();
    String(text).split(/\r?\n/).forEach((line, i) => {
      if (!tidy(line)) return;
      const at = line.indexOf('=');
      const from = at < 0 ? '' : tidy(line.slice(0, at));
      if (!from) throw new Error('เกณฑ์บรรทัดที่ ' + (i + 1) + ' ต้องเป็น "คำเดิม = คำใหม่"');
      map.set(from, tidy(line.slice(at + 1)));
    });
    return map;
  }
  function summarize(entries, rules, order) {
    const map = rules || new Map(), f = new Map(), log = new Map();
    let removed = 0, total = 0;
    entries.forEach(([name, n]) => {
      total += n;
      const to = map.has(name) ? map.get(name) : name;
      if (map.has(name)) log.set(name, (log.get(name) || 0) + n);
      if (!to) { removed += n; return; }
      f.set(to, (f.get(to) || 0) + n);
    });
    const cats = Array.from(f.entries());
    if (!cats.length) throw new Error('ยังไม่มีข้อมูลที่นับได้');
    if (cats.length > MAX_CATS) throw new Error('พบ ' + cats.length + ' หมวด ใส่ได้ไม่เกิน ' + MAX_CATS + ' หมวด ลองใช้เกณฑ์แก้ไขรวมหมวดที่ใกล้กัน');
    const long = cats.find((c) => c[0].length > MAX_NAME);
    if (long) throw new Error('ชื่อหมวด "' + long[0].slice(0, 20) + '…" ยาวเกิน ' + MAX_NAME + ' ตัวอักษร');
    const N = cats.reduce((a, c) => a + c[1], 0);
    if (!N) throw new Error('ความถี่รวมเป็นศูนย์');
    if (total > MAX_ITEMS * 100) throw new Error('จำนวนข้อมูลมากเกินไป');
    if (order === 'desc') cats.sort((a, b) => b[1] - a[1]);
    const rows = cats.map(([name, n]) => ({ name, f: n, rel: n / N, pct: n * 100 / N, angle: n * 360 / N }));
    const top = Math.max(...rows.map((r) => r.f));
    const modes = rows.length > 1 && rows.every((r) => r.f === top) ? [] : rows.filter((r) => r.f === top).map((r) => r.name);
    return { rows, N, total, removed, modes, top, log: Array.from(log.entries()).map(([from, n]) => ({ from, to: map.get(from), n })), unused: Array.from(map.keys()).filter((k) => !log.has(k)) };
  }
  // ค่าของ 1 รูป: ทุกหมวดต้องลงตัวเป็นรูปเต็มหรือครึ่งรูป และแถวยาวสุดไม่เกิน PG_ICONS รูป
  function perOptions(rows) {
    const top = Math.max(...rows.map((r) => r.f)), list = [];
    [1, 2, 4, 5, 10, 20, 25, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000].forEach((p) => {
      if (top / p <= PG_ICONS && top / p >= 0.5 && rows.every((r) => Number.isInteger(r.f * 2 / p))) list.push(p);
    });
    return list;
  }
  // ตัดชื่อยาวเป็นหลายบรรทัดโดยไม่แยกสระบน/ล่างและวรรณยุกต์ออกจากพยัญชนะ
  function wrap(name, width) {
    const vis = (s) => s.replace(/[ัิ-ฺ็-๎]/g, '').length;
    const clusters = (s) => s.match(/[เ-ไ]?[^ัิ-ฺ็-๎][ัิ-ฺ็-๎]*[ะาำๅ]*|./g) || [];
    // ตัดตามคำก่อน (ถ้าเบราว์เซอร์รองรับ) คำที่ยาวเกินบรรทัดจึงตัดตามพยางค์ตัวอักษร
    const words = typeof Intl !== 'undefined' && Intl.Segmenter ? Array.from(new Intl.Segmenter('th', { granularity: 'word' }).segment(String(name)), (x) => x.segment) : [String(name)];
    const units = [];
    words.forEach((w) => units.push(...(vis(w) <= width && words.length > 1 ? [w] : clusters(w))));
    const lines = [''];
    units.forEach((u) => {
      const now = lines[lines.length - 1];
      if (now && vis((now + u).trim()) > width) lines.push(u.trim());
      else lines[lines.length - 1] = now + u;
    });
    return lines.map((l) => l.trim()).filter(Boolean).join('\n');
  }
  const round = (v, dp) => String(Number(v.toFixed(dp)));
  // จุดเริ่มแกนสำหรับสาธิตแกนที่ไม่เริ่มที่ศูนย์
  const cutStart = (rows) => { const lo = Math.min(...rows.map((r) => r.f)); if (lo < 4) return 0; const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(lo)) - 1)); return Math.floor(lo * 0.8 / p) * p; };

  if (typeof module !== 'undefined' && module.exports) { module.exports = { parseRaw, parseTable, parseRules, summarize, perOptions, wrap, cutStart, MAX_CATS, PIE_MAX, PG_ICONS }; return; }

  /* ---------- หน้าจอ ---------- */
  const C = root.Charts, esc = C.esc, $ = (id) => document.getElementById(id);
  const st = { chart: 'barh', order: 'found', per: 0, cut: false };
  const SAMPLES = {
    travel: { mode: 'raw', data: 'รถจักรยานยนต์, รถจักรยานยนต์, รถรับส่ง, เดิน, รถยนต์, มอเตอร์ไซค์, รถรับส่ง, รถจักรยานยนต์, เดิน, รถยนต์, รถจักรยานยนต์, -, จักรยาน, รถรับส่ง, มอเตอร์ไซค์, รถยนต์', rules: 'มอเตอร์ไซค์ = รถจักรยานยนต์\n- =' },
    club: { mode: 'table', data: 'กีฬา 18\nดนตรี 12\nคอมพิวเตอร์ 20\nศิลปะ 10', rules: '' },
    drink: { mode: 'table', data: 'น้ำเปล่า 40\nนม 25\nน้ำผลไม้ 15\nชาเย็น 30\nน้ำอัดลม 10', rules: '' }
  };
  function table(S) {
    const sumPct = S.rows.reduce((a, r) => a + Number(r.pct.toFixed(2)), 0);
    return '<div class="scroll-x"><table class="data-table"><tr><th>หมวด</th><th>ความถี่ (f)</th><th>ความถี่สัมพัทธ์</th><th>ร้อยละ</th><th>มุม (องศา)</th></tr>' +
      S.rows.map((r) => '<tr><th scope="row">' + esc(r.name) + '</th><td>' + r.f + '</td><td>' + round(r.rel, 4) + '</td><td>' + round(r.pct, 2) + '</td><td>' + round(r.angle, 2) + '</td></tr>').join('') +
      '<tr><th scope="row">รวม</th><td><b>' + S.N + '</b></td><td><b>1</b></td><td><b>100</b></td><td><b>360</b></td></tr></table></div>' +
      (Math.abs(sumPct - 100) > 1e-9 ? '<p class="hint">ร้อยละที่ปัดแล้วบวกกันได้ ' + round(sumPct, 2) + ' ไม่ครบ 100 พอดีเพราะการปัดเศษ</p>' : '');
  }
  function chart(S) {
    const box = $('graph'), t = st.chart;
    $('per-box').hidden = t !== 'pg'; $('cut-box').hidden = t === 'pie' || t === 'pg';
    const title = '<p class="cat-title">' + esc($('title').value.trim() || 'แผนภูมิจากข้อมูล ' + S.N + ' รายการ') + '</p>';
    const fig = (h, note) => '<figure class="chart-fig go cat-fig">' + title + h + '</figure>' + (note ? '<p class="hint">' + note + '</p>' : '');
    if (t === 'pie') {
      const parts = S.rows.filter((r) => r.f > 0);
      if (parts.length > PIE_MAX) { box.innerHTML = '<p class="hint">มี ' + parts.length + ' หมวด แผนภูมิวงกลมจะอ่านยาก เครื่องนี้แสดงได้ไม่เกิน ' + PIE_MAX + ' หมวด ให้ใช้แผนภูมิแท่ง หรือรวมหมวดเล็กเป็น "อื่น ๆ" ด้วยเกณฑ์แก้ไข</p>'; return; }
      box.innerHTML = fig(C.pieChart(parts.map((r) => [r.name, r.f]), { show: 'pct' }), 'ร้อยละปัดเป็นทศนิยม 1 ตำแหน่ง · มุมของแต่ละส่วนดูในตาราง');
    } else if (t === 'pg') {
      const list = perOptions(S.rows), sel = $('per');
      if (!list.length) { sel.innerHTML = ''; box.innerHTML = '<p class="hint">ความถี่ชุดนี้เลือกค่าของ 1 รูปให้ลงตัว (เต็มรูปหรือครึ่งรูป) และแถวไม่ยาวเกินไม่ได้ ให้ใช้แผนภูมิแท่ง</p>'; return; }
      if (list.indexOf(st.per) < 0) st.per = list[list.length > 1 && Math.max(...S.rows.map((r) => r.f)) / list[0] > 8 ? 1 : 0];
      sel.innerHTML = list.map((p) => '<option value="' + p + '"' + (p === st.per ? ' selected' : '') + '>' + p + ' รายการ</option>').join('');
      box.innerHTML = fig(C.pictograph(S.rows.map((r) => [r.name, r.f]), { per: st.per, unit: 'รายการ', counts: true }));
    } else {
      const horiz = t === 'barh', start = st.cut ? cutStart(S.rows) : 0;
      const slot = Math.max(3, Math.floor(258 / S.rows.length / 8));
      const items = S.rows.map((r) => [wrap(r.name, horiz ? 12 : slot), r.f]);
      let note = '';
      if (st.cut) note = start ? '⚠️ แกนจำนวนเริ่มที่ ' + start + ' ไม่ใช่ 0 ความยาวแท่งจึงทำให้ผลต่างดูมากเกินจริง (ใช้เพื่อเรียนรู้การจับผิดเท่านั้น)' : 'ข้อมูลชุดนี้มีหมวดที่ความถี่น้อยมาก จึงยังตัดแกนให้ดูไม่ได้';
      else if (!horiz && items.some((x) => x[0].includes('\n'))) note = 'ชื่อหมวดยาวหรือมีหลายหมวด แผนภูมิแท่งแนวนอนจะอ่านง่ายกว่า';
      box.innerHTML = fig(C.barChart(items, { dir: horiz ? 'h' : 'v', unit: 'ความถี่', values: true, start }), note);
    }
  }
  function draw() {
    $('err').textContent = '';
    try {
      const raw = $('mode').value === 'raw', entries = raw ? parseRaw($('data').value) : parseTable($('data').value);
      if (raw && entries.length > MAX_ITEMS) throw new Error('ใส่คำตอบได้ไม่เกิน ' + MAX_ITEMS + ' รายการ');
      const S = summarize(entries, parseRules($('rules').value), st.order);
      chart(S);
      let h = '<div class="result-grid"><div class="stat-tile" id="t-n"><small>จำนวนที่นำมานับ</small><b>' + S.N + '</b></div><div class="stat-tile" id="t-k"><small>จำนวนหมวด</small><b>' + S.rows.length + '</b></div>' +
        '<div class="stat-tile" id="t-mode"><small>ฐานนิยม</small><b>' + (S.modes.length ? esc(S.modes.join(', ')) : 'ไม่มี') + '</b></div></div>' +
        '<p>' + (S.modes.length ? 'ฐานนิยมคือ <b>' + esc(S.modes.join(' และ ')) + '</b> ความถี่ ' + S.top + (S.modes.length > 1 ? ' เท่ากัน' : '') + ' (ร้อยละ ' + round(S.top * 100 / S.N, 2) + ')' : 'ทุกหมวดมีความถี่เท่ากัน จึงไม่มีฐานนิยม') + '</p>' +
        '<h3>ตารางความถี่</h3>' + table(S);
      if (S.log.length || S.unused.length) {
        h += '<h3>บันทึกการแก้ไขข้อมูล</h3><ul id="log">' + S.log.map((x) => '<li>"' + esc(x.from) + '" ' + (x.to ? 'นับเป็น "' + esc(x.to) + '"' : '<b>ไม่นำมานับ</b>') + ' จำนวน ' + x.n + ' รายการ</li>').join('') +
          S.unused.map((x) => '<li class="hint">ไม่พบคำว่า "' + esc(x) + '" ในข้อมูล</li>').join('') + '</ul>' +
          '<p class="hint">ข้อมูลทั้งหมด ' + S.total + ' รายการ ไม่นำมานับ ' + S.removed + ' รายการ เหลือ ' + S.N + ' รายการ</p>';
      }
      $('out').innerHTML = h;
    } catch (e) { $('err').textContent = e.message; $('out').innerHTML = ''; $('graph').innerHTML = ''; }
  }
  function modeText() {
    const raw = $('mode').value === 'raw';
    $('data-label').textContent = raw ? 'คำตอบดิบ (คั่นด้วยจุลภาคหรือขึ้นบรรทัดใหม่)' : 'ตาราง บรรทัดละ "หมวด จำนวน"';
  }
  function load(key) { const s = SAMPLES[key]; $('mode').value = s.mode; $('data').value = s.data; $('rules').value = s.rules; st.per = 0; modeText(); draw(); }
  function init() {
    ['data', 'rules', 'title'].forEach((id) => $(id).addEventListener('input', draw));
    $('mode').addEventListener('change', () => { $('data').value = ''; $('rules').value = ''; modeText(); draw(); $('data').focus(); });
    $('per').addEventListener('change', () => { st.per = Number($('per').value); draw(); });
    $('cut').addEventListener('change', () => { st.cut = $('cut').checked; draw(); });
    ['chart', 'order'].forEach((k) => {
      const all = document.querySelectorAll('[data-' + k + ']'), paint = () => all.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset[k] === st[k])));
      all.forEach((b) => b.addEventListener('click', () => { st[k] = b.dataset[k]; paint(); draw(); }));
      paint();
    });
    document.querySelectorAll('[data-sample]').forEach((b) => b.addEventListener('click', () => load(b.dataset.sample)));
    load('travel');
  }
  init();
})(typeof window !== 'undefined' ? window : this);
