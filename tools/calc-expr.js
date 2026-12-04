/* ตัวช่วยคิดคำตอบซ้ำแบบอิสระสำหรับ calc ชนิด 'expr' (ลำดับ อนุกรม และแคลคูลัส)
   นิพจน์เขียนจากข้อความโจทย์ แล้วคิดเชิงตัวเลข (วนบวกจริง ประมาณลิมิต อนุพันธ์ ปริพันธ์) ไม่ใช้สูตรลัดของเฉลย
   ใช้เฉพาะในตัวตรวจ ไม่ได้โหลดบนหน้าเว็บ */
const H = {
  /* พจน์ที่ n เมื่อรู้พจน์แรกและวิธีหาพจน์ถัดไป */
  seq: (a1, next, n) => { let a = a1; for (let k = 1; k < n; k++) a = next(a, k); return a; },
  /* ผลบวก f(k) ตั้งแต่ k = a ถึง b */
  S: (a, b, f) => { let s = 0; for (let k = a; k <= b; k++) s += f(k); return s; },
  /* ผลบวก a, a+d, … จนถึง last (ต้องลงตัวพอดี) */
  upto: (a, d, last) => { let s = 0, v = a; for (let k = 0; k < 100000; k++, v += d) { s += v; if (v === last) return s; } return NaN; },
  count: (a, b, ok) => { let n = 0; for (let k = a; k <= b; k++) if (ok(k)) n++; return n; },
  find: (a, b, ok) => { for (let k = a; k <= b; k++) if (ok(k)) return k; return NaN; },
  /* คำตอบของ f(x) = 0 ในช่วง [a, b] ที่เครื่องหมายต่างกัน (แบ่งครึ่งช่วง) */
  root: (f, a, b) => {
    let fa = f(a); const fb = f(b);
    if (fa === 0) return a; if (fb === 0) return b;
    if (!(fa * fb < 0)) return NaN;
    for (let i = 0; i < 200; i++) { const m = (a + b) / 2, fm = f(m); if (fm === 0) return m; if (fa * fm < 0) b = m; else { a = m; fa = fm; } }
    return (a + b) / 2;
  },
  limL: (f, a) => f(a - 1e-7),
  limR: (f, a) => f(a + 1e-7),
  /* ลิมิตสองข้าง: ถ้าซ้ายขวาไม่เท่ากันคืน NaN */
  lim: (f, a) => { const l = f(a - 1e-6), r = f(a + 1e-6); return Math.abs(l - r) < 1e-4 ? (l + r) / 2 : NaN; },
  limInf: (f) => f(1e7),
  converges: (f) => Math.abs(f(1000) - f(1001)) < 1e-3 && Math.abs(f(2000) - f(1000)) < 1e-2,
  der: (f, x) => (f(x + 1e-5) - f(x - 1e-5)) / 2e-5,
  der2: (f, x) => (f(x + 1e-4) - 2 * f(x) + f(x - 1e-4)) / 1e-8,
  /* ปริพันธ์จำกัดเขตด้วยกฎของซิมป์สัน */
  integ: (f, a, b) => { const n = 20000, h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return s * h / 3; },
  /* ค่าต่ำสุด/สูงสุดบนช่วง [a, b] (ไล่ตารางแล้วขยายรอบจุดที่ดีที่สุด) */
  minOn: (f, a, b) => {
    let lo = a, hi = b, best = Infinity;
    for (let pass = 0; pass < 4; pass++) {
      const n = 2000, h = (hi - lo) / n; let bx = lo;
      for (let i = 0; i <= n; i++) { const x = lo + i * h, y = f(x); if (y < best) { best = y; bx = x; } else if (y === best) bx = x; }
      lo = Math.max(a, bx - 2 * h); hi = Math.min(b, bx + 2 * h);
    }
    return best;
  },
  maxOn: (f, a, b) => -H.minOn((x) => -f(x), a, b)
};
const names = Object.keys(H);
module.exports = function calcExpr(src) {
  return new Function(...names, '"use strict"; const { abs, sqrt } = Math; return (' + src + ');')(...names.map((k) => H[k]));
};
