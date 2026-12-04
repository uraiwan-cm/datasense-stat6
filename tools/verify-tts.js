/* ตรวจคำอ่านออกเสียงสูตร (js/tts-math.js): ตัวอย่างที่กำหนดคำอ่านไว้ และสูตรทุกสูตรในบทเรียน
   วิธีใช้: node tools/verify-tts.js          (เพิ่ม --show เพื่อดูตัวอย่างคำอ่านไว้ให้ครูฟังตรวจ) */
const T = require('../js/tts-math.js');
const data = require('../data/lessons.json');
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; if (bad < 30) console.log('ผิด:', m); } };
const norm = (s) => s.replace(/\s*,\s*/g, ' , ').replace(/\s+/g, ' ').replace(/^ , | , $|^, | ,$/g, '').trim();
const say = (src, want) => ok(norm(T.tex(src)) === norm(want), JSON.stringify(src) + '\n   ได้  ' + norm(T.tex(src)) + '\n   ควร ' + norm(want));
const r = String.raw;

/* ลิมิต */
say(r`\lim_{n \to \infty} a_n`, 'ลิมิตเมื่อ n เข้าสู่อนันต์ ของ a ตัวที่ n');
say(r`\displaystyle\lim_{x \to 2} f(x) = 5`, 'ลิมิตเมื่อ x เข้าใกล้ 2 ของ f ของ x เท่ากับ 5');
say(r`\lim_{x \to a^-} f(x)`, 'ลิมิตเมื่อ x เข้าใกล้ a ทางซ้าย ของ f ของ x');
say(r`\lim_{x \to 2^{+}} x`, 'ลิมิตเมื่อ x เข้าใกล้ 2 ทางขวา ของ x');
say(r`\lim_{x \to -\infty} x`, 'ลิมิตเมื่อ x เข้าสู่ลบอนันต์ ของ x');
say(r`\lim_{h \to 0} \dfrac{f(a+h)-f(a)}{h}`, 'ลิมิตเมื่อ h เข้าใกล้ 0 ของ , f ของ วงเล็บเปิด a บวก h วงเล็บปิด ลบ f ของ a ส่วน h');
say(r`a_n \to 0`, 'a ตัวที่ n เข้าใกล้ 0');
/* อนุพันธ์ */
say(r`f'(x)`, 'f ไพรม์ ของ x');
say(r`f''(2) = 6`, 'f ดับเบิลไพรม์ ของ 2 เท่ากับ 6');
say(r`y' = 2x`, 'y ไพรม์ เท่ากับ 2x');
say(r`\dfrac{dy}{dx}`, 'ดี y ดี x');
say(r`\dfrac{d}{dx} x^4 = 4x^3`, 'อนุพันธ์เทียบกับ x ของ x ยกกำลัง 4 เท่ากับ 4x ยกกำลังสาม');
say(r`\dfrac{d^2y}{dx^2}`, 'อนุพันธ์อันดับสองของ y เทียบกับ x');
say(r`f(g(x))`, 'f ของ g ของ x');
say(r`s'(t) = 6t - 4`, 's ไพรม์ ของ t เท่ากับ 6t ลบ 4');
say(r`x(x-1)`, 'x วงเล็บเปิด x ลบ 1 วงเล็บปิด');
say(r`h(2x+h)`, 'h วงเล็บเปิด 2x บวก h วงเล็บปิด');
say(r`kf(x)`, 'k f ของ x');
/* ปริพันธ์ */
say(r`\int_{0}^{2} x^2 \,dx`, 'อินทิกรัลจาก 0 ถึง 2 ของ x ยกกำลังสอง ดี x');
say(r`\int 2t\,dt = t^2 + C`, 'อินทิกรัลของ 2t ดี t เท่ากับ t ยกกำลังสอง บวก C');
say(r`\int_a^b = -\int_b^a`, 'อินทิกรัลจาก a ถึง b เท่ากับ ลบ อินทิกรัลจาก b ถึง a');
say(r`\int`, 'อินทิกรัล');
say(r`\int_a^b f(x)\,dx`, 'อินทิกรัลจาก a ถึง b ของ f ของ x ดี x');
say(r`\Big[ x^2 \Big]_0^4`, 'วงเล็บเหลี่ยมเปิด x ยกกำลังสอง วงเล็บเหลี่ยมปิด แทนค่าจาก 0 ถึง 4');
say(r`[-2, 0]`, 'วงเล็บเหลี่ยมเปิด ลบ 2 , 0 วงเล็บเหลี่ยมปิด');
/* เครื่องหมาย */
say(r`x \ne 2`, 'x ไม่เท่ากับ 2');
say(r`\lvert r \rvert < 1`, 'ค่าสัมบูรณ์ของ r น้อยกว่า 1');
say(r`0.\overline{6}`, '0. 6 ซ้ำ');
say(r`\bar{x}`, 'x บาร์');
say(r`360^\circ`, '360 องศา');
say(r`x^{-3}`, 'x ยกกำลัง ลบ 3');
say(r`A = \pi r^2`, 'A เท่ากับ พาย r ยกกำลังสอง');
say(r`n \in \mathbb{N}`, 'n เป็นสมาชิกของ จำนวนนับ');
say(r`\begin{gathered}a=1\\[8pt] b=2\end{gathered}`, 'a เท่ากับ 1 , b เท่ากับ 2');
ok(T.plain('x → ∞') === 'x ไปเป็น อนันต์', 'สัญลักษณ์ในข้อความ: ' + T.plain('x → ∞'));

const ui = require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'tts.js'), 'utf8');
ok(ui.includes('TM.plain(cell(td))') && !ui.includes('td.textContent'), 'สูตรในตารางต้องอ่านผ่านตัวแปลง');

ok(T.plain('x_i') === 'x ตัวที่ i' && T.plain('x_{i+1}') === 'x ตัวที่ i บวก 1' && T.plain('x_max') === 'x สูงสุด' && T.plain('σ_y') === 'ซิกมา ของ y' && T.plain('σ²_x') === 'ซิกมา ยกกำลังสอง ของ x' && T.plain('x̄_j') === 'เอกซ์บาร์ ตัวที่ j', 'ตัวห้อยในข้อความ: ' + [T.plain('x_i'), T.plain('x_{i+1}'), T.plain('x_max'), T.plain('σ_y')].join(' | '));

/* ทุกสูตรในบทเรียน */
const all = [];
const walk = (v, key) => {
  if (typeof v === 'string') { if (key === 'tex' && !v.includes('$')) all.push(v); (v.match(/\$\$[\s\S]+?\$\$|\$[^$]+\$/g) || []).forEach((m) => all.push(m.replace(/^\$+|\$+$/g, ''))); }
  else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
  else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, k));
};
walk(data.lessons);
const uniq = [...new Set(all.map((x) => x.replace(/\\textcolor\{#\w+\}\{([^{}]*)\}/g, '$1')))];
const KNOWN = /^\\(text|mathrm|mathbf|mathbb|frac|dfrac|tfrac|sqrt|bar|overline|sum|lim|int|lvert|rvert|begin|end|textcolor|times|cdot|div|cdots|ldots|sigma|mu|pm|Rightarrow|rightarrow|le|leq|ge|geq|neq|ne|approx|min|max|Sigma|alpha|beta|infty|to|pi|Delta|ln|cup|in|equiv|iff|Longleftrightarrow|circ|left|right|big|Big|qquad|quad|displaystyle|[,;!: %{}\\])$/;
const must = [[/\\lim(?![a-z])/, 'ลิมิต'], [/\\int(?![a-z])/, 'อินทิกรัล'], [/\\ne(?![a-z])/, 'ไม่เท่ากับ'], [/\\infty/, 'อนันต์'], [/[a-zA-Z]'/, 'ไพรม์'], [/\\pi(?![a-z])/, 'พาย'], [/\\sqrt/, 'รากที่สอง'], [/\\sum(?![a-z])/, 'ผลรวม']];
uniq.forEach((src) => {
  const out = T.tex(src);
  (src.match(/\\([a-zA-Z]+|.)/g) || []).forEach((c) => ok(KNOWN.test(c), 'คำสั่งที่ไม่มีคำอ่าน ' + c + ' ใน ' + src));
  ok(out && !/[\\{}^_&']|gathered|cases|\d+pt|NaN|undefined/.test(out), 'แปลงไม่สมบูรณ์: ' + src + ' → ' + out);
  const bare = src.replace(/\\text\{[^{}]*\}/g, '');
  must.forEach(([re, word]) => { if (re.test(bare)) ok(out.includes(word), 'ไม่มีคำว่า ' + word + ': ' + src + ' → ' + out); });
});
if (process.argv.includes('--show')) uniq.filter((x) => /lim|int|'|\{d/.test(x)).filter((_, i) => i % 97 === 0).forEach((x) => console.log(x.slice(0, 90) + '\n   → ' + T.tex(x)));
console.log('สูตรไม่ซ้ำ ' + uniq.length + ' · ตรวจ ' + n + ' รายการ, ผิด ' + bad);
process.exit(bad ? 1 : 0);
