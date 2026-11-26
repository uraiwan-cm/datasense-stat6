/* ==========================================================
   classdata.js — "ข้อมูลของห้องเรา": นักเรียนกรอกข้อมูลของตัวเองแบบไม่ระบุชื่อ
   แล้วนำข้อมูลทั้งห้องไปวิเคราะห์ด้วยกราฟและสถิติในคาบ
   - ส่งขึ้น Google Sheets (type = 'classdata', ไม่ส่งชื่อ/เลขที่) และดึงกลับมาเฉพาะตัวเลขรวม (action=class)
   - ถ้ายังไม่ตั้ง endpoint จะใช้ "ข้อมูลตัวอย่างจำลอง" (ระบุชัดว่าไม่ใช่ข้อมูลจริง) ผสมกับค่าของตัวเอง
   ========================================================== */
(function () {
  'use strict';
  const DS = window.DS, S = window.Stats, C = window.Charts, esc = DS.esc, CFG = window.DS_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const root = $('cd-root');
  const FIELDS = [
    { k: 'height', label: 'ส่วนสูง', unit: 'เซนติเมตร', min: 120, max: 210, step: 1, ex: 165 },
    { k: 'sleep', label: 'เวลานอนต่อคืน', unit: 'ชั่วโมง', min: 0, max: 16, step: 0.5, ex: 7 },
    { k: 'screen', label: 'เวลาใช้หน้าจอมือถือต่อวัน', unit: 'ชั่วโมง', min: 0, max: 24, step: 0.5, ex: 5 },
    { k: 'commute', label: 'เวลาเดินทางมาโรงเรียน (เที่ยวเดียว)', unit: 'นาที', min: 0, max: 240, step: 1, ex: 20 },
    { k: 'spend', label: 'ค่าใช้จ่ายที่โรงเรียนต่อวัน', unit: 'บาท', min: 0, max: 1000, step: 1, ex: 60 }
  ];
  let rows = [], source = 'demo', room = 'ทั้งหมด', field = 'height';

  /* ---------- ข้อมูลตัวอย่างจำลอง (ไม่ใช่ข้อมูลจริง) ---------- */
  function demoRows() {
    const r = window.Drills.rng(2569), g = () => { let s = 0; for (let i = 0; i < 6; i++) s += r.next(); return (s - 3) / 0.7071; };   // ประมาณการแจกแจงปกติ
    return Array.from({ length: 36 }, (_, i) => ({
      room: i < 18 ? '6/1' : '6/2', height: Math.round(163 + 8 * g()), sleep: Math.round((6.5 + 1.2 * g()) * 2) / 2,
      screen: Math.max(0.5, Math.round((5 + 2 * g()) * 2) / 2), commute: Math.max(2, Math.round(22 + 14 * Math.abs(g()))), spend: Math.max(10, Math.round((70 + 25 * g()) / 5) * 5)
    }));
  }
  const mine = () => DS.Store.get('classdata', null);

  /* ---------- ฟอร์มกรอกข้อมูล ---------- */
  function form() {
    const m = mine(), st = DS.Store.get('student', null) || {};
    return '<div class="form-card"><h2 style="font-family:var(--font-head);margin-top:0">1) กรอกข้อมูลของฉัน</h2>' +
      '<p class="hint">กรอกเฉพาะข้อที่สบายใจ (อย่างน้อย 1 ข้อ) ข้อมูลที่ส่งจะ<b>ไม่มีชื่อ</b> มีเพียงห้องกับตัวเลข ครูจะนำไปวิเคราะห์เป็นภาพรวมของห้อง ' + (m ? '· <b>คุณส่งไปแล้ว</b> กรอกใหม่เพื่อแก้ไขได้' : '') + '</p>' +
      '<form id="cd-form" novalidate><label>ห้อง (เช่น 6/1)<input name="room" required value="' + esc((m && m.room) || st.room || '') + '" autocomplete="off"></label>' +
      FIELDS.map((f) => '<label>' + f.label + ' (' + f.unit + ')<input name="' + f.k + '" type="number" inputmode="decimal" min="' + f.min + '" max="' + f.max + '" step="' + f.step + '" placeholder="เช่น ' + f.ex + '" value="' + esc(m && m.values[f.k] != null ? m.values[f.k] : '') + '"></label>').join('') +
      '<div id="cd-err" class="err" role="alert"></div><div class="row" style="margin-top:12px"><button class="btn btn-primary" type="submit">บันทึกและส่งข้อมูล</button></div></form></div>';
  }

  /* ---------- ส่วนวิเคราะห์ข้อมูลห้อง ---------- */
  function values() {
    const f = FIELDS.find((x) => x.k === field);
    return rows.filter((r) => (room === 'ทั้งหมด' || r.room === room) && r[field] != null && r[field] !== '' && isFinite(r[field])).map((r) => Number(r[field]));
  }
  function view() {
    const rooms = ['ทั้งหมด'].concat(Array.from(new Set(rows.map((r) => r.room).filter(Boolean))).sort());
    const f = FIELDS.find((x) => x.k === field), v = values();
    let h = '<div class="form-card" style="max-width:960px"><h2 style="font-family:var(--font-head);margin-top:0">2) วิเคราะห์ข้อมูลของห้องเรา</h2>' +
      (source === 'demo' ? '<div class="drill-note">⚠️ ตอนนี้เป็น<b>ข้อมูลตัวอย่างจำลอง</b> (ไม่ใช่ข้อมูลจริงของใคร) เพราะยังไม่ได้เชื่อมต่อ Google Sheets เมื่อครูตั้งค่า endpoint แล้วจะเห็นข้อมูลจริงของห้อง</div>' : '<p class="hint">☁️ ข้อมูลจริงจากห้องเรียน (ไม่ระบุชื่อ) ' + rows.length + ' คน</p>') +
      '<div class="row"><div><label for="cd-field">ตัวแปร</label><select id="cd-field">' + FIELDS.map((x) => '<option value="' + x.k + '"' + (x.k === field ? ' selected' : '') + '>' + x.label + ' (' + x.unit + ')</option>').join('') + '</select></div>' +
      '<div><label for="cd-room">ห้อง</label><select id="cd-room">' + rooms.map((x) => '<option' + (x === room ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select></div></div>';
    if (v.length < 4) return h + '<p class="hint">ยังมีข้อมูลน้อยเกินไป (' + v.length + ' ค่า) ต้องมีอย่างน้อย 4 ค่า</p></div>';
    const d = S.describe(v), mn = d.min, mx = d.max, dec = v.some((x) => !Number.isInteger(x));
    const w = dec ? Math.max(0.5, Math.ceil((mx - mn) / 6 * 2) / 2) : Math.max(1, Math.ceil((mx - mn + 1) / 6));
    const bd = S.binData(v, dec ? Math.floor(mn) : Math.floor(mn), w);
    const hash = '#d=' + encodeURIComponent(v.join(',')) + '&u=' + encodeURIComponent(f.unit);
    h += '<div class="result-grid">' + [['จำนวน', d.n], ['เฉลี่ย', S.fmt(d.mean, 2)], ['มัธยฐาน', S.fmt(d.median)], ['ต่ำสุด–สูงสุด', S.fmt(mn) + '–' + S.fmt(mx)], ['σ', S.fmt(d.sdP, 2)], ['IQR', S.fmt(d.iqr)], ['C.V.', S.fmt(d.cvP, 1) + '%'], ['ค่าผิดปกติ', d.outliers.length ? d.outliers.map((x) => S.fmt(x)).join(', ') : 'ไม่มี']].map((t) => '<div class="stat-tile"><small>' + t[0] + '</small><b>' + t[1] + '</b></div>').join('') + '</div>' +
      '<figure class="chart-fig go">' + C.histogram({ half: bd.half, classes: bd.classes }, { unit: f.label + ' (' + f.unit + ')' }) + '</figure>' +
      '<figure class="chart-fig go">' + C.boxPlot([{ label: '', data: v }], { unit: f.unit, values: true }) + '</figure>' +
      '<h3 style="font-family:var(--font-head)">ชวนคิด</h3><ul><li>ข้อมูลชุดนี้สมมาตรหรือเบ้ไปทางไหน? ค่าเฉลี่ยกับมัธยฐานต่างกันมากไหม?</li><li>มีค่าผิดปกติหรือไม่ ถ้ามี ควรใช้ค่ากลางตัวไหนรายงาน เพราะอะไร?</li><li>เลือกสองห้องมาเทียบกัน ใช้ C.V. หรือ IQR สรุปว่าห้องไหนสม่ำเสมอกว่า?</li></ul>' +
      '<div class="row no-print" style="margin-top:12px"><a class="btn btn-primary btn-sm" href="tools/graph.html' + hash + '">📈 เปิดในเครื่องสร้างกราฟ</a><a class="btn btn-ghost btn-sm" href="tools/calculator.html' + hash + '">🧮 เปิดในเครื่องคำนวณสถิติ</a>' +
      '<button class="btn btn-ghost btn-sm" id="cd-csv" type="button">⬇️ CSV (ไม่ระบุชื่อ)</button></div></div>';
    return h;
  }
  function paint() {
    root.innerHTML = form() + '<div id="cd-view">' + view() + '</div>';
    wireForm(); wireView();
  }
  function paintView() { $('cd-view').innerHTML = view(); wireView(); }
  function wireView() {
    const f = $('cd-field'), r = $('cd-room');
    if (f) f.addEventListener('change', () => { field = f.value; paintView(); });
    if (r) r.addEventListener('change', () => { room = r.value; paintView(); });
    const c = $('cd-csv');
    if (c) c.addEventListener('click', () => {
      const lines = [['ห้อง'].concat(FIELDS.map((x) => x.label + ' (' + x.unit + ')'))].concat(rows.map((x) => [x.room].concat(FIELDS.map((q) => x[q.k] == null ? '' : x[q.k]))));
      const csv = '﻿' + lines.map((l) => l.map((x) => '"' + String(x).replace(/"/g, '""') + '"').join(',')).join('\r\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'class-data.csv'; document.body.appendChild(a); a.click(); a.remove();
    });
  }
  function wireForm() {
    $('cd-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target), rm = String(fd.get('room')).trim(), vals = {}, err = $('cd-err');
      if (!rm) { err.textContent = 'กรุณากรอกห้อง'; return; }
      for (const f of FIELDS) {
        const raw = String(fd.get(f.k)).trim();
        if (raw === '') continue;
        const x = Number(raw);
        if (!isFinite(x) || x < f.min || x > f.max) { err.textContent = f.label + ' ต้องอยู่ระหว่าง ' + f.min + ' ถึง ' + f.max + ' ' + f.unit; return; }
        vals[f.k] = x;
      }
      if (!Object.keys(vals).length) { err.textContent = 'กรอกอย่างน้อย 1 ข้อ'; return; }
      err.textContent = '';
      const rec = { room: rm, values: vals, at: new Date().toISOString() };
      DS.Store.set('classdata', rec);
      const sent = window.Tracker ? window.Tracker.post('classdata', Object.assign({ room: rm }, vals), true) : false;
      DS.toast(sent ? '✅ ส่งข้อมูลแล้ว ขอบคุณที่ร่วมกิจกรรม' : '✅ บันทึกในเครื่องแล้ว');
      if (window.Rewards) window.Rewards.check();
      load();
    });
  }

  /* ---------- โหลดข้อมูลห้อง ---------- */
  function load() {
    const m = mine();
    const finish = (list, src) => {
      rows = list; source = src;
      if (src === 'demo' && m) rows = rows.concat([Object.assign({ room: m.room }, m.values)]);
      paint();
    };
    if (!CFG.endpoint) return finish(demoRows(), 'demo');
    fetch(CFG.endpoint + (CFG.endpoint.indexOf('?') < 0 ? '?' : '&') + 'action=class')
      .then((r) => r.json()).then((j) => { if (!j.ok) throw new Error(j.error); finish(j.rows || [], 'sheet'); })
      .catch(() => { finish(demoRows(), 'demo'); DS.toast('ดึงข้อมูลห้องไม่ได้ ใช้ข้อมูลตัวอย่างแทน'); });
  }
  document.addEventListener('ds:ready', load);
})();
