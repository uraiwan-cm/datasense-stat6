/* ==========================================================
   detective.js — หน้า "ภารกิจนักสืบข้อมูล"
   5 ภารกิจ: ดูกราฟ/ข้ออ้างที่ชวนเข้าใจผิด → เลือกกลลวง → คำนวณตัวเลขที่แท้จริง → ดูกราฟที่ซื่อตรง
   ความคืบหน้าเก็บใน localStorage (ds6.detective) และนับเป็น XP/เหรียญใน rewards.js
   ========================================================== */
(function () {
  'use strict';
  const DS = window.DS, D = window.Detective, esc = DS.esc, S = DS.Store;
  const $ = (id) => document.getElementById(id);
  const root = $('dt-root');
  const load = () => S.get('detective', {});
  const save = (st) => { S.set('detective', st); if (window.Rewards) window.Rewards.check(); };
  const nf = (v) => String(Math.round(v * 100) / 100);
  const toNumber = (s) => { const t = s.replace(/[๐-๙]/g, (d) => String('๐๑๒๓๔๕๖๗๘๙'.indexOf(d))).replace(/[,\s%]/g, ''); return t === '' ? NaN : Number(t); };

  /* ---------- วาดกราฟ SVG ---------- */
  function chart(c) {
    const W = 440, H = 250, L = 52, R = 14, T = 30, B = 40, pw = W - L - R, ph = H - T - B;
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(c.title) + '" class="dt-svg"><text x="' + W / 2 + '" y="18" text-anchor="middle" class="t">' + esc(c.title) + '</text>';
    if (c.type === 'pie') {
      const tot = c.values.reduce((a, b) => a + b, 0), cx = 150, cy = 140, r = 85, col = ['#2563eb', '#f59e0b'];
      let a0 = -Math.PI / 2;
      c.values.forEach((v, i) => {
        const a1 = a0 + v / tot * Math.PI * 2, x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0), x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
        s += '<path d="M' + cx + ',' + cy + ' L' + x0 + ',' + y0 + ' A' + r + ',' + r + ' 0 ' + (v / tot > 0.5 ? 1 : 0) + ' 1 ' + x1 + ',' + y1 + ' Z" fill="' + col[i] + '"/>';
        s += '<rect x="270" y="' + (110 + i * 28) + '" width="14" height="14" fill="' + col[i] + '"/><text x="292" y="' + (122 + i * 28) + '" class="l">' + esc(c.labels[i]) + ' ' + v + c.unit + '</text>';
        a0 = a1;
      });
      return s + '</svg>';
    }
    const y = (v) => T + ph - (v - c.axisMin) / (c.axisMax - c.axisMin) * ph, n = c.values.length, step = pw / n;
    const ticks = 5;
    for (let i = 0; i <= ticks; i++) {
      const v = c.axisMin + (c.axisMax - c.axisMin) * i / ticks;
      s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="g"/><text x="' + (L - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end" class="l">' + nf(v) + '</text>';
    }
    s += '<text x="12" y="' + (T + ph / 2) + '" transform="rotate(-90 12 ' + (T + ph / 2) + ')" text-anchor="middle" class="l">' + esc(c.unit) + '</text>';
    if (c.type === 'bar') {
      const bw = Math.min(54, step * 0.62);
      c.values.forEach((v, i) => {
        const x = L + step * i + (step - bw) / 2;
        s += '<rect x="' + x + '" y="' + y(v) + '" width="' + bw + '" height="' + Math.max(0, y(c.axisMin) - y(v)) + '" fill="#2563eb" rx="3"/><text x="' + (x + bw / 2) + '" y="' + (y(v) - 5) + '" text-anchor="middle" class="l b">' + v + '</text>';
      });
      c.labels.forEach((t, i) => { s += '<text x="' + (L + step * i + step / 2) + '" y="' + (H - 18) + '" text-anchor="middle" class="l">' + esc(t) + '</text>'; });
    } else {
      const px = (i) => L + step * i + step / 2;
      if (c.mark) s += '<rect x="' + (px(c.mark[0]) - step / 2) + '" y="' + T + '" width="' + (px(c.mark[1]) - px(c.mark[0]) + step) + '" height="' + ph + '" fill="#f59e0b" opacity=".18"/>';
      s += '<polyline fill="none" stroke="#2563eb" stroke-width="3" points="' + c.values.map((v, i) => px(i) + ',' + y(v)).join(' ') + '"/>';
      c.values.forEach((v, i) => { s += '<circle cx="' + px(i) + '" cy="' + y(v) + '" r="4" fill="#2563eb"/>' + (n <= 4 ? '<text x="' + px(i) + '" y="' + (y(v) - 9) + '" text-anchor="middle" class="l b">' + v + '</text>' : ''); });
      c.labels.forEach((t, i) => { s += '<text x="' + px(i) + '" y="' + (H - 18) + '" text-anchor="middle" class="l">' + esc(t) + '</text>'; });
    }
    if (c.line != null) s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(c.line) + '" y2="' + y(c.line) + '" stroke="#e11d48" stroke-width="2" stroke-dasharray="6 4"/><text x="' + (W - R - 4) + '" y="' + (y(c.line) - 5) + '" text-anchor="end" class="l r">' + esc(c.lineLabel || '') + '</text>';
    return s + '</svg>';
  }

  /* ---------- การ์ดภารกิจ ---------- */
  function card(m, st) {
    const p = st[m.id] || {}, done = p.trick && p.num;
    const opts = Object.keys(D.TRICKS).map((k) => '<label class="dt-opt"><input type="radio" name="t-' + m.id + '" value="' + k + '"' + (p.trick ? ' disabled' : '') + (p.trick && k === m.trick ? ' checked' : '') + '> ' + esc(D.TRICKS[k]) + '</label>').join('');
    const lie = D.lieFactor(m), ans = D.answer(m);
    return '<article class="form-card dt-card' + (done ? ' solved' : '') + '" id="card-' + m.id + '" data-id="' + m.id + '">' +
      '<h2 style="font-family:var(--font-head);margin-top:0">' + m.emoji + ' ภารกิจ ' + m.id.slice(1) + ': ' + esc(m.title) + (done ? ' <span class="score-pill">ไขคดีแล้ว ✓</span>' : '') + '</h2>' +
      '<p>' + esc(m.story) + '</p><figure class="chart-fig go">' + chart(m.chart) + '</figure>' +
      '<h3>1) นักสืบสงสัยกลลวงข้อไหน?</h3><div class="dt-opts" role="radiogroup">' + opts + '</div>' +
      (p.trick ? '' : '<div class="row" style="margin-top:8px"><button class="btn btn-primary btn-sm" data-act="trick" type="button">ฟันธง</button></div><div class="err dt-fb" role="alert"></div>') +
      (p.trick ? '<p class="hint">✅ ถูกต้อง: <b>' + esc(D.TRICKS[m.trick]) + '</b>' + (p.first ? ' (ตอบถูกในครั้งแรก 🦅)' : '') + '</p>' +
        '<h3>2) ตรวจสอบตัวเลขที่แท้จริง</h3><p>' + esc(m.q2.prompt) + '</p>' +
        (p.num ? '<p class="hint">✅ เฉลย <b>' + nf(ans) + ' ' + esc(m.q2.unit) + '</b></p>'
          : '<form class="dt-num" data-id="' + m.id + '" novalidate><label>คำตอบ (' + esc(m.q2.unit) + ')<input name="v" inputmode="decimal" autocomplete="off" placeholder="พิมพ์ตัวเลข"></label><div class="row" style="margin-top:8px"><button class="btn btn-primary btn-sm" type="submit">ตรวจคำตอบ</button></div><div class="err dt-fb" role="alert"></div></form>') : '') +
      (done ? '<div class="dt-reveal"><h3>🔓 ความจริง</h3><p>' + esc(m.explain(m.chart, ans, lie)) + '</p><figure class="chart-fig go">' + chart(m.honest) + '</figure>' +
        '<div class="drill-note">🕵️ <b>คำถามที่ควรถามก่อนเชื่อ:</b> ' + esc(m.ask) + '</div></div>' : '') + '</article>';
  }

  function paint() {
    const st = load(), solved = D.MISSIONS.filter((m) => st[m.id] && st[m.id].trick && st[m.id].num).length, tot = D.MISSIONS.length;
    root.innerHTML = '<div class="form-card"><h2 style="font-family:var(--font-head);margin-top:0">🕵️ ภารกิจนักสืบข้อมูล</h2>' +
      '<p>มีกราฟและพาดหัวที่ชวนให้เข้าใจผิด 5 เรื่อง ให้คุณหาว่า<b>ใช้กลลวงอะไร</b> แล้ว<b>คำนวณตัวเลขจริง</b>เพื่อแก้ข้อมูล (เหตุการณ์ในภารกิจเป็นสถานการณ์สมมติ) เหมาะทำหลังเรียนคาบที่ 12</p>' +
      '<div class="lv-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + tot + '" aria-valuenow="' + solved + '"><i style="width:' + Math.round(solved / tot * 100) + '%"></i></div>' +
      '<p class="hint">ไขคดีแล้ว <b>' + solved + ' / ' + tot + '</b> · ไขคดีละ +10 XP' + (solved === tot ? ' · 🎉 ครบทุกคดีแล้ว! ได้เหรียญนักสืบเต็มตัว' : '') + '</p></div>' +
      D.MISSIONS.map((m) => card(m, st)).join('');
    root.querySelectorAll('[data-act="trick"]').forEach((b) => b.addEventListener('click', () => {
      const c = b.closest('.dt-card'), m = D.MISSIONS.find((x) => x.id === c.dataset.id), v = c.querySelector('input[type=radio]:checked'), fb = c.querySelector('.dt-fb');
      if (!v) { fb.textContent = 'เลือกกลลวงก่อนฟันธง'; return; }
      const stt = load(), p = stt[m.id] = Object.assign({ miss: 0 }, stt[m.id]);
      if (v.value === m.trick) { p.trick = true; p.first = p.miss === 0; save(stt); paint(); focusCard(m.id); }
      else { p.miss++; S.set('detective', stt); fb.textContent = 'ยังไม่ใช่ ลองดูใหม่: ' + hint(m); }
    }));
    root.querySelectorAll('form.dt-num').forEach((f) => f.addEventListener('submit', (e) => {
      e.preventDefault();
      const m = D.MISSIONS.find((x) => x.id === f.dataset.id), v = toNumber(f.elements.v.value), fb = f.querySelector('.dt-fb');
      if (!Number.isFinite(v)) { fb.textContent = 'พิมพ์เป็นตัวเลข'; return; }
      if (D.check(m, v)) { const stt = load(); stt[m.id].num = true; save(stt); paint(); focusCard(m.id); if (typeof DS.confetti === 'function') DS.confetti($('card-' + m.id)); DS.toast('🔎 ไขคดีสำเร็จ!'); }
      else fb.textContent = 'ยังไม่ตรง ลองคิดใหม่ (ดูสูตรร้อยละการเปลี่ยนแปลงหรือค่ากลางในคาบ 12 / 4–5) ปัดทศนิยมตามที่โจทย์ขอ';
    }));
  }
  const hint = (m) => ({ axis: 'ลองดูตัวเลขบนแกนตั้งก่อน', cherry: 'ลองถามว่ากราฟนี้เป็นข้อมูลช่วงไหนของทั้งหมด', sample: 'ลองคิดว่าใครเป็นคนตอบ และตอบกี่คน', avg: 'ลองดูว่ามีค่าไหนผิดปกติจากพวก', pct: 'ลองดูตัวเลขเริ่มต้นว่าเล็กแค่ไหน' }[m.trick]);
  function focusCard(id) { const el = $('card-' + id); if (el) el.scrollIntoView({ block: 'start' }); }

  document.addEventListener('ds:ready', paint);
})();
