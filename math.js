// Mathematical reasoning and mental ability practice. Every question is made from a seed, so the same
// seed gives the same numbers in Bangla and English, and a wrong answer can be asked again later.
// The answer is computed, never typed in, and each question comes with its worked steps.
(function () {
  'use strict';
  const isEn = () => window.ektuporiPreferences?.language === 'en';
  const L = (bn, en) => isEn() ? en : bn;
  const num = v => isEn() ? String(v) : String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const REC = 'mathProgress', ROUND = 10;

  // ---------- small maths helpers ----------
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  const lcm = (a, b) => a / gcd(a, b) * b;
  const fact = n => n <= 1 ? 1 : n * fact(n - 1);
  const nPr = (n, r) => fact(n) / fact(n - r), C = (n, r) => nPr(n, r) / fact(r);
  const round2 = x => Math.round(x * 100) / 100;
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  // The context a generator writes with: random picks, and text in the language being shown.
  function context(r, en) {
    const n = x => { let s = typeof x === 'number' ? String(round2(x)) : String(x); if (!en) s = s.replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]); return s; };
    return {
      r, en, n, t: (bn, e) => en ? e : bn,
      int: (a, b) => a + Math.floor(r() * (b - a + 1)),
      pick: a => a[Math.floor(r() * a.length)],
      frac(a, b) { const g = gcd(a, b) || 1; a /= g; b /= g; if (b < 0) { a = -a; b = -b; } return b === 1 ? n(a) : n(a) + '/' + n(b); }
    };
  }
  // Three wrong options that differ from the answer and from each other.
  function options(c, answer, wrong) {
    const f = v => typeof v === 'number' ? c.n(v) : String(v), a = f(answer), out = [];
    for (const w of wrong) { const s = f(w); if (s !== a && !out.includes(s) && !/NaN|Infinity|undefined/.test(s)) out.push(s); }
    if (typeof answer === 'number') for (const d of [1, -1, 2, 10, -2, 5, 3, -3, 20, 7]) { if (out.length >= 3) break; const v = answer + d; if (v >= 0 || answer < 0) { const s = c.n(v); if (s !== a && !out.includes(s)) out.push(s); } }
    return { a, w: out.slice(0, 3) };
  }
  const days = [['রবিবার', 'Sunday'], ['সোমবার', 'Monday'], ['মঙ্গলবার', 'Tuesday'], ['বুধবার', 'Wednesday'], ['বৃহস্পতিবার', 'Thursday'], ['শুক্রবার', 'Friday'], ['শনিবার', 'Saturday']];
  const months = [['জানুয়ারি', 'January'], ['ফেব্রুয়ারি', 'February'], ['মার্চ', 'March'], ['এপ্রিল', 'April'], ['মে', 'May'], ['জুন', 'June'], ['জুলাই', 'July'], ['আগস্ট', 'August'], ['সেপ্টেম্বর', 'September'], ['অক্টোবর', 'October'], ['নভেম্বর', 'November'], ['ডিসেম্বর', 'December']];
  const dirs = [['উত্তর', 'north'], ['পূর্ব', 'east'], ['দক্ষিণ', 'south'], ['পশ্চিম', 'west']];

  // ---------- topics: formulas to read, and a generator for practice ----------
  // Each generator returns { q, a, w: [3 wrong], s: [steps] } in the context's language.
  const T = [
    { id: 'pct', g: 'm', t: ['শতকরা', 'Percentage'], notes: [
      ['x-এর y% = x × y ÷ ১০০', 'y% of x = x × y ÷ 100'],
      ['a, b-এর কত শতাংশ = a ÷ b × ১০০', 'a as a percentage of b = a ÷ b × 100'],
      ['প্রথমে x% বেড়ে পরে x% কমলে মোট x²/১০০ % কমে', 'Up x% then down x% gives a net fall of x²/100 %'],
      ['দাম r% বাড়লে খরচ ঠিক রাখতে ব্যবহার কমাতে হয় r ÷ (১০০ + r) × ১০০ %', 'If price rises r%, cut use by r ÷ (100 + r) × 100 % to keep spending the same'],
      ['পরপর a% ও b% বাড়লে মোট a + b + ab/১০০ %', 'Successive rises of a% and b% make a + b + ab/100 %']], gen(c) {
      const k = c.int(0, 3);
      if (k === 0) { const x = c.pick([5, 10, 12, 15, 20, 25, 30, 40, 75]), y = c.pick([80, 120, 160, 240, 360, 400, 480, 600, 840, 1200]), a = y * x / 100;
        return { q: c.t(`${c.n(y)}-এর ${c.n(x)}% কত?`, `What is ${c.n(x)}% of ${c.n(y)}?`), ...options(c, a, [y * x / 10, y - a, a / 10]), s: [c.t(`${c.n(y)} × ${c.n(x)} ÷ ১০০ = ${c.n(a)}`, `${c.n(y)} × ${c.n(x)} ÷ 100 = ${c.n(a)}`)] }; }
      if (k === 1) { const x = c.pick([10, 20, 30, 40, 50]), a = x * x / 100;
        return { q: c.t(`একটি জিনিসের দাম ${c.n(x)}% বাড়িয়ে পরে ${c.n(x)}% কমানো হলো। শেষে দাম আগের চেয়ে কত শতাংশ কম?`, `A price is raised by ${c.n(x)}% and then cut by ${c.n(x)}%. By what percentage is it lower than at first?`), ...options(c, c.n(a) + '%', [c.n(0) + '%', c.n(2 * x) + '%', c.n(x / 10) + '%', c.n(a * 2) + '%', c.n(a + 1) + '%']), s: [c.t('সূত্র: x²/১০০ %', 'Formula: x²/100 %'), c.t(`${c.n(x)} × ${c.n(x)} ÷ ১০০ = ${c.n(a)}%`, `${c.n(x)} × ${c.n(x)} ÷ 100 = ${c.n(a)}%`), c.t(`যাচাই: ১০০ → ${c.n(100 + x)} → ${c.n(round2((100 + x) * (100 - x) / 100))}`, `Check: 100 → ${c.n(100 + x)} → ${c.n(round2((100 + x) * (100 - x) / 100))}`)] }; }
      if (k === 2) { const b = c.pick([40, 50, 80, 120, 200, 250, 400]), p = c.pick([5, 10, 15, 20, 25, 40, 60, 75]), a = b * p / 100;
        return { q: c.t(`${c.n(a)}, ${c.n(b)}-এর কত শতাংশ?`, `${c.n(a)} is what percentage of ${c.n(b)}?`), ...options(c, c.n(p) + '%', [c.n(round2(b / a)) + '%', c.n(100 - p) + '%', c.n(2 * p) + '%', c.n(p + 5) + '%']), s: [c.t(`${c.n(a)} ÷ ${c.n(b)} × ১০০ = ${c.n(p)}%`, `${c.n(a)} ÷ ${c.n(b)} × 100 = ${c.n(p)}%`)] }; }
      const r = c.pick([25, 50, 100, 60, 150]), a = round2(r / (100 + r) * 100);
      return { q: c.t(`চালের দাম ${c.n(r)}% বাড়ল। খরচ আগের মতো রাখতে চালের ব্যবহার কত শতাংশ কমাতে হবে?`, `The price of rice rises by ${c.n(r)}%. By what percentage must use fall to keep spending the same?`), ...options(c, c.n(a) + '%', [c.n(r) + '%', c.n(round2(r / 2)) + '%', c.n(round2(100 - a)) + '%', c.n(round2(a + 5)) + '%', c.n(round2(a / 2)) + '%', c.n(round2(a + 10)) + '%']), s: [c.t('সূত্র: r ÷ (১০০ + r) × ১০০', 'Formula: r ÷ (100 + r) × 100'), c.t(`${c.n(r)} ÷ ${c.n(100 + r)} × ১০০ = ${c.n(a)}%`, `${c.n(r)} ÷ ${c.n(100 + r)} × 100 = ${c.n(a)}%`)] };
    } },
    { id: 'profit', g: 'm', t: ['লাভ-ক্ষতি', 'Profit and loss'], notes: [
      ['লাভ % = লাভ ÷ ক্রয়মূল্য × ১০০ (সবসময় ক্রয়মূল্যের ওপর)', 'Profit % = profit ÷ cost × 100 (always on the cost)'],
      ['বিক্রয়মূল্য = ক্রয়মূল্য × (১০০ + লাভ%) ÷ ১০০', 'Selling price = cost × (100 + profit%) ÷ 100'],
      ['ক্রয়মূল্য = বিক্রয়মূল্য × ১০০ ÷ (১০০ ± লাভ/ক্ষতি %)', 'Cost = selling price × 100 ÷ (100 ± profit or loss %)'],
      ['a টাকায় b টি কিনে b টাকায় a টি বেচলে লাভ = (a² − b²) ÷ b² × ১০০ %', 'Buy b for a taka and sell a for b taka: profit = (a² − b²) ÷ b² × 100 %']], gen(c) {
      const k = c.int(0, 2);
      if (k === 0) { const cost = c.pick([80, 120, 160, 200, 240, 320, 400, 500, 800]), p = c.pick([5, 10, 12.5, 20, 25, 30, 40, 50]), sell = cost * (100 + p) / 100;
        return { q: c.t(`একটি ঘড়ি ${c.n(cost)} টাকায় কিনে ${c.n(sell)} টাকায় বিক্রি করলে শতকরা কত লাভ?`, `A watch bought for ${c.n(cost)} taka is sold for ${c.n(sell)} taka. What is the profit percentage?`), ...options(c, c.n(p) + '%', [c.n(round2((sell - cost) / sell * 100)) + '%', c.n(sell - cost) + '%', c.n(p * 2) + '%', c.n(p + 5) + '%']), s: [c.t(`লাভ = ${c.n(sell)} − ${c.n(cost)} = ${c.n(sell - cost)} টাকা`, `Profit = ${c.n(sell)} − ${c.n(cost)} = ${c.n(sell - cost)} taka`), c.t(`লাভ % = ${c.n(sell - cost)} ÷ ${c.n(cost)} × ১০০ = ${c.n(p)}%`, `Profit % = ${c.n(sell - cost)} ÷ ${c.n(cost)} × 100 = ${c.n(p)}%`)] }; }
      if (k === 1) { const cost = c.pick([100, 200, 240, 400, 500, 600, 800, 1000]), l = c.pick([5, 10, 20, 25]), g = c.pick([10, 15, 20, 25, 30]), sell = cost * (100 - l) / 100, a = cost * (100 + g) / 100;
        return { q: c.t(`একটি বই ${c.n(sell)} টাকায় বিক্রি করায় ${c.n(l)}% ক্ষতি হলো। ${c.n(g)}% লাভ করতে হলে কত টাকায় বেচতে হতো?`, `Selling a book for ${c.n(sell)} taka gives a ${c.n(l)}% loss. At what price would it give a ${c.n(g)}% profit?`), ...options(c, a, [sell * (100 + g) / 100, cost, sell + sell * (l + g) / 100]), s: [c.t(`ক্রয়মূল্য = ${c.n(sell)} × ১০০ ÷ ${c.n(100 - l)} = ${c.n(cost)} টাকা`, `Cost = ${c.n(sell)} × 100 ÷ ${c.n(100 - l)} = ${c.n(cost)} taka`), c.t(`নতুন বিক্রয়মূল্য = ${c.n(cost)} × ${c.n(100 + g)} ÷ ১০০ = ${c.n(a)} টাকা`, `New price = ${c.n(cost)} × ${c.n(100 + g)} ÷ 100 = ${c.n(a)} taka`)] }; }
      const [x, y] = c.pick([[12, 10], [6, 5], [5, 4], [10, 8], [15, 12]]), a = round2((x * x - y * y) / (y * y) * 100);
      return { q: c.t(`${c.n(y)} টাকায় ${c.n(x)}টি লেবু কিনে ${c.n(x)} টাকায় ${c.n(y)}টি বিক্রি করলে শতকরা কত লাভ?`, `Lemons are bought at ${c.n(x)} for ${c.n(y)} taka and sold at ${c.n(y)} for ${c.n(x)} taka. What is the profit percentage?`), ...options(c, c.n(a) + '%', [c.n(round2((x - y) / y * 100)) + '%', c.n(round2((x * x - y * y) / (x * x) * 100)) + '%', c.n(x - y) + '%']), s: [c.t(`১টির ক্রয়মূল্য = ${c.n(y)}/${c.n(x)}, বিক্রয়মূল্য = ${c.n(x)}/${c.n(y)} টাকা`, `Cost of one = ${c.n(y)}/${c.n(x)}, price of one = ${c.n(x)}/${c.n(y)} taka`), c.t(`লাভ % = (${c.n(x)}² − ${c.n(y)}²) ÷ ${c.n(y)}² × ১০০ = ${c.n(a)}%`, `Profit % = (${c.n(x)}² − ${c.n(y)}²) ÷ ${c.n(y)}² × 100 = ${c.n(a)}%`)] };
    } },
    { id: 'interest', g: 'm', t: ['সরল ও চক্রবৃদ্ধি মুনাফা', 'Simple and compound interest'], notes: [
      ['সরল মুনাফা I = P × r × n ÷ ১০০; সবৃদ্ধিমূল A = P + I', 'Simple interest I = P × r × n ÷ 100; amount A = P + I'],
      ['চক্রবৃদ্ধি মূলধন A = P(১ + r/১০০)ⁿ; চক্রবৃদ্ধি মুনাফা = A − P', 'Compound amount A = P(1 + r/100)ⁿ; compound interest = A − P'],
      ['২ বছরে চক্রবৃদ্ধি ও সরল মুনাফার পার্থক্য = nPr(r/১০০)²', 'Over 2 years, compound minus simple interest = nPr(r/100)²'],
      ['সরল মুনাফায় n বছরে দ্বিগুণ হলে হার = ১০০/n %; তিনগুণ হতে লাগে 2n বছর', 'If money doubles in n years at simple interest, the rate is 100/n %; it triples in 2n years']], gen(c) {
      const k = c.int(0, 3);
      if (k === 0) { const p = c.pick([500, 800, 1000, 1200, 1500, 2000, 2500, 5000]), r = c.pick([4, 5, 6, 8, 10, 12]), y = c.int(2, 6), a = p * r * y / 100;
        return { q: c.t(`${c.n(p)} টাকার ${c.n(y)} বছরের সরল মুনাফা কত, যদি হার ${c.n(r)}% হয়?`, `What is the simple interest on ${c.n(p)} taka for ${c.n(y)} years at ${c.n(r)}%?`), ...options(c, a, [p + a, p * r / 100, a * 2]), s: [c.t(`I = ${c.n(p)} × ${c.n(r)} × ${c.n(y)} ÷ ১০০ = ${c.n(a)} টাকা`, `I = ${c.n(p)} × ${c.n(r)} × ${c.n(y)} ÷ 100 = ${c.n(a)} taka`)] }; }
      if (k === 1) { const p = c.pick([1000, 2000, 5000, 10000, 4000]), r = c.pick([5, 10, 20]), a = round2(p * ((1 + r / 100) ** 2) - p);
        return { q: c.t(`${c.n(p)} টাকার ${c.n(r)}% হারে ২ বছরের চক্রবৃদ্ধি মুনাফা কত?`, `What is the compound interest on ${c.n(p)} taka at ${c.n(r)}% for 2 years?`), ...options(c, a, [p * r * 2 / 100, round2(p * ((1 + r / 100) ** 2)), p * r / 100]), s: [c.t(`A = ${c.n(p)} × (১ + ${c.n(r)}/১০০)² = ${c.n(round2(p + a))}`, `A = ${c.n(p)} × (1 + ${c.n(r)}/100)² = ${c.n(round2(p + a))}`), c.t(`মুনাফা = ${c.n(round2(p + a))} − ${c.n(p)} = ${c.n(a)} টাকা`, `Interest = ${c.n(round2(p + a))} − ${c.n(p)} = ${c.n(a)} taka`), c.t(`সরল মুনাফা হতো ${c.n(p * r * 2 / 100)}; পার্থক্য nPr(r/১০০)² = ${c.n(round2(p * (r / 100) ** 2))}`, `Simple interest would be ${c.n(p * r * 2 / 100)}; the gap nPr(r/100)² = ${c.n(round2(p * (r / 100) ** 2))}`)] }; }
      if (k === 2) { const y = c.pick([5, 8, 10, 20, 25]), a = 100 / y;
        return { q: c.t(`সরল মুনাফায় কোনো টাকা ${c.n(y)} বছরে দ্বিগুণ হয়। মুনাফার হার কত?`, `At simple interest a sum doubles in ${c.n(y)} years. What is the rate?`), ...options(c, c.n(a) + '%', [c.n(y) + '%', c.n(2 * a) + '%', c.n(a / 2) + '%', c.n(a + 2) + '%']), s: [c.t(`দ্বিগুণ মানে মুনাফা = আসল, অর্থাৎ ১০০ টাকায় ১০০ টাকা`, `Doubling means interest = principal: 100 on every 100`), c.t(`হার = ১০০ ÷ ${c.n(y)} = ${c.n(a)}%`, `Rate = 100 ÷ ${c.n(y)} = ${c.n(a)}%`)] }; }
      const y = c.pick([4, 5, 6, 8, 10, 12]);
      return { q: c.t(`সরল মুনাফায় কোনো টাকা ${c.n(y)} বছরে দ্বিগুণ হয়। কত বছরে তিনগুণ হবে?`, `At simple interest a sum doubles in ${c.n(y)} years. In how many years will it triple?`), ...options(c, 2 * y, [y * 3, y * 1.5, y + 2]), s: [c.t(`দ্বিগুণ হতে মুনাফা লাগে ১ গুণ, ${c.n(y)} বছরে`, `Doubling needs interest equal to the sum once: ${c.n(y)} years`), c.t(`তিনগুণ হতে মুনাফা লাগে ২ গুণ: ২ × ${c.n(y)} = ${c.n(2 * y)} বছর`, `Tripling needs it twice: 2 × ${c.n(y)} = ${c.n(2 * y)} years`)] };
    } },
    { id: 'ratio', g: 'm', t: ['অনুপাত ও সমানুপাত', 'Ratio and proportion'], notes: [
      ['মোট T কে a : b : c অনুপাতে ভাগ করলে প্রথম অংশ = T × a ÷ (a + b + c)', 'Split T in a : b : c: the first share is T × a ÷ (a + b + c)'],
      ['a : b = p : q এবং b : c = r : s হলে a : c = pr : qs', 'If a : b = p : q and b : c = r : s, then a : c = pr : qs'],
      ['অংশীদারি কারবারে লাভ ভাগ হয় মূলধন × সময়ের অনুপাতে', 'In a partnership, profit is shared in the ratio of capital × time'],
      ['a : b = c : d হলে ad = bc (বাহ্যদ্বয়ের গুণফল = মধ্যদ্বয়ের গুণফল)', 'If a : b = c : d then ad = bc']], gen(c) {
      const k = c.int(0, 2);
      if (k === 0) { const r = [c.int(1, 5), c.int(1, 6), c.int(1, 7)], s = r[0] + r[1] + r[2], m = c.pick([10, 20, 30, 50, 100]), tot = s * m, i = c.int(0, 2), a = r[i] * m, name = [c.t('ক', 'A'), c.t('খ', 'B'), c.t('গ', 'C')];
        return { q: c.t(`${c.n(tot)} টাকা ক, খ ও গ-এর মধ্যে ${c.n(r[0])} : ${c.n(r[1])} : ${c.n(r[2])} অনুপাতে ভাগ করা হলো। ${name[i]} কত টাকা পাবে?`, `${c.n(tot)} taka is shared by A, B and C in the ratio ${c.n(r[0])} : ${c.n(r[1])} : ${c.n(r[2])}. How much does ${name[i]} get?`), ...options(c, a, r.filter((_, j) => j !== i).map(x => x * m).concat([tot / 3])), s: [c.t(`অনুপাতের যোগফল = ${c.n(s)}`, `Sum of the ratio = ${c.n(s)}`), c.t(`${name[i]}-এর অংশ = ${c.n(tot)} × ${c.n(r[i])} ÷ ${c.n(s)} = ${c.n(a)} টাকা`, `${name[i]}'s share = ${c.n(tot)} × ${c.n(r[i])} ÷ ${c.n(s)} = ${c.n(a)} taka`)] }; }
      if (k === 1) { const p = c.int(2, 7), q = c.int(2, 7), r = c.int(2, 7), s = c.int(2, 7), x = p * r, y = q * s, g = gcd(x, y);
        return { q: c.t(`ক : খ = ${c.n(p)} : ${c.n(q)} এবং খ : গ = ${c.n(r)} : ${c.n(s)} হলে ক : গ = কত?`, `If A : B = ${c.n(p)} : ${c.n(q)} and B : C = ${c.n(r)} : ${c.n(s)}, what is A : C?`), ...options(c, `${c.n(x / g)} : ${c.n(y / g)}`, [`${c.n(p)} : ${c.n(s)}`, `${c.n(p * s)} : ${c.n(q * r)}`, `${c.n(y / g)} : ${c.n(x / g)}`, `${c.n(p + r)} : ${c.n(q + s)}`]), s: [c.t('ক : গ = (ক : খ) × (খ : গ)', 'A : C = (A : B) × (B : C)'), c.t(`= ${c.n(p)} × ${c.n(r)} : ${c.n(q)} × ${c.n(s)} = ${c.n(x)} : ${c.n(y)} = ${c.n(x / g)} : ${c.n(y / g)}`, `= ${c.n(p)} × ${c.n(r)} : ${c.n(q)} × ${c.n(s)} = ${c.n(x)} : ${c.n(y)} = ${c.n(x / g)} : ${c.n(y / g)}`)] }; }
      const a = c.pick([2000, 3000, 4000, 5000, 6000]), b = c.pick([3000, 4000, 6000, 8000, 9000]), ta = c.pick([12, 6, 8, 9]), tb = c.pick([12, 6, 4, 8]), u = a * ta, v = b * tb, prof = (u + v) / gcd(u, v) * c.pick([100, 200, 50]), sa = prof * u / (u + v);
      return { q: c.t(`ক ${c.n(a)} টাকা ${c.n(ta)} মাসের জন্য, খ ${c.n(b)} টাকা ${c.n(tb)} মাসের জন্য ব্যবসায় দিল। মোট লাভ ${c.n(prof)} টাকা হলে ক কত পাবে?`, `A puts in ${c.n(a)} taka for ${c.n(ta)} months and B ${c.n(b)} taka for ${c.n(tb)} months. Of a profit of ${c.n(prof)} taka, how much does A get?`), ...options(c, sa, [prof * a / (a + b), prof - sa, prof / 2]), s: [c.t(`মূলধন × সময়: ক = ${c.n(u)}, খ = ${c.n(v)}`, `Capital × time: A = ${c.n(u)}, B = ${c.n(v)}`), c.t(`ক-এর অংশ = ${c.n(prof)} × ${c.n(u)} ÷ ${c.n(u + v)} = ${c.n(sa)} টাকা`, `A's share = ${c.n(prof)} × ${c.n(u)} ÷ ${c.n(u + v)} = ${c.n(sa)} taka`)] };
    } },
    { id: 'lcm', g: 'm', t: ['ল.সা.গু ও গ.সা.গু', 'LCM and HCF'], notes: [
      ['দুটি সংখ্যার গুণফল = ল.সা.গু × গ.সা.গু', 'Product of two numbers = LCM × HCF'],
      ['ভগ্নাংশের ল.সা.গু = লবগুলোর ল.সা.গু ÷ হরগুলোর গ.সা.গু', 'LCM of fractions = LCM of numerators ÷ HCF of denominators'],
      ['সবচেয়ে ছোট যে সংখ্যাকে a, b, c দিয়ে ভাগ করলে প্রতিবার r অবশিষ্ট থাকে = ল.সা.গু + r', 'The least number leaving remainder r when divided by a, b, c = LCM + r'],
      ['একসঙ্গে বাজা ঘণ্টা, একসঙ্গে ঘোরা চাকা: ল.সা.গু-এর প্রশ্ন', 'Bells ringing together, wheels meeting: LCM questions']], gen(c) {
      const k = c.int(0, 3);
      if (k === 0) { const x = c.pick([[12, 18, 24], [8, 12, 20], [6, 10, 15], [9, 12, 15], [16, 24, 36], [10, 15, 25], [14, 21, 28]]), a = lcm(lcm(x[0], x[1]), x[2]);
        return { q: c.t(`${x.map(c.n).join(', ')}-এর ল.সা.গু কত?`, `What is the LCM of ${x.map(c.n).join(', ')}?`), ...options(c, a, [a * 2, x[0] * x[1], gcd(gcd(x[0], x[1]), x[2]), a / 2]), s: [c.t(`${c.n(x[0])} ও ${c.n(x[1])}-এর ল.সা.গু = ${c.n(lcm(x[0], x[1]))}`, `LCM of ${c.n(x[0])} and ${c.n(x[1])} = ${c.n(lcm(x[0], x[1]))}`), c.t(`${c.n(lcm(x[0], x[1]))} ও ${c.n(x[2])}-এর ল.সা.গু = ${c.n(a)}`, `LCM of ${c.n(lcm(x[0], x[1]))} and ${c.n(x[2])} = ${c.n(a)}`)] }; }
      if (k === 1) { const g = c.pick([4, 6, 8, 12, 15]), m = c.pick([[2, 3], [3, 5], [4, 5], [2, 7], [5, 6]]), A = g * m[0], B = g * m[1], l = lcm(A, B);
        return { q: c.t(`দুটি সংখ্যার গুণফল ${c.n(A * B)} এবং গ.সা.গু ${c.n(g)}। ল.সা.গু কত?`, `The product of two numbers is ${c.n(A * B)} and their HCF is ${c.n(g)}. What is the LCM?`), ...options(c, l, [A * B * g, l * 2, A + B]), s: [c.t('গুণফল = ল.সা.গু × গ.সা.গু', 'Product = LCM × HCF'), c.t(`ল.সা.গু = ${c.n(A * B)} ÷ ${c.n(g)} = ${c.n(l)}`, `LCM = ${c.n(A * B)} ÷ ${c.n(g)} = ${c.n(l)}`)] }; }
      if (k === 2) { const x = c.pick([[6, 8, 12], [5, 6, 8], [4, 6, 9], [10, 12, 15], [12, 15, 20]]), r = c.int(1, Math.min(...x) - 1), l = lcm(lcm(x[0], x[1]), x[2]);
        return { q: c.t(`সবচেয়ে ছোট কোন সংখ্যাকে ${x.map(c.n).join(', ')} দিয়ে ভাগ করলে প্রতিবার ${c.n(r)} অবশিষ্ট থাকে?`, `What is the least number that leaves remainder ${c.n(r)} when divided by each of ${x.map(c.n).join(', ')}?`), ...options(c, l + r, [l, l - r, l * 2 + r]), s: [c.t(`ল.সা.গু = ${c.n(l)}`, `LCM = ${c.n(l)}`), c.t(`উত্তর = ${c.n(l)} + ${c.n(r)} = ${c.n(l + r)}`, `Answer = ${c.n(l)} + ${c.n(r)} = ${c.n(l + r)}`)] }; }
      const x = c.pick([[6, 8, 12], [10, 15, 20], [4, 6, 10], [12, 18, 30]]), l = lcm(lcm(x[0], x[1]), x[2]);
      return { q: c.t(`তিনটি ঘণ্টা যথাক্রমে ${x.map(c.n).join(', ')} মিনিট পরপর বাজে। একসঙ্গে বাজার কত মিনিট পর আবার একসঙ্গে বাজবে?`, `Three bells ring every ${x.map(c.n).join(', ')} minutes. After how many minutes do they ring together again?`), ...options(c, l, [x[0] + x[1] + x[2], l * 2, x[0] * x[1]]), s: [c.t(`একসঙ্গে বাজবে ল.সা.গু মিনিট পর: ${c.n(l)} মিনিট`, `They meet after the LCM: ${c.n(l)} minutes`)] };
    } },
    { id: 'avg', g: 'm', t: ['গড় ও বয়স', 'Averages and ages'], notes: [
      ['গড় = মোট ÷ সংখ্যা; মোট = গড় × সংখ্যা', 'Average = total ÷ count; total = average × count'],
      ['প্রথম n স্বাভাবিক সংখ্যার গড় = (n + ১) ÷ ২', 'Average of the first n natural numbers = (n + 1) ÷ 2'],
      ['নতুন একজন যোগ হয়ে গড় d বাড়লে তার মান = পুরোনো গড় + d × নতুন মোট সংখ্যা', 'If one more raises the average by d, that value = old average + d × new count'],
      ['বয়সের প্রশ্নে বর্তমান বয়স ধরো ak ও bk, তারপর সমীকরণ বানাও', 'For ages, take present ages as ak and bk and form an equation']], gen(c) {
      const k = c.int(0, 2);
      if (k === 0) { const n = c.pick([10, 20, 25, 50, 99, 100]), a = (n + 1) / 2;
        return { q: c.t(`১ থেকে ${c.n(n)} পর্যন্ত স্বাভাবিক সংখ্যার গড় কত?`, `What is the average of the natural numbers from 1 to ${c.n(n)}?`), ...options(c, a, [n / 2, n * (n + 1) / 2, a + 1]), s: [c.t(`গড় = (প্রথম + শেষ) ÷ ২ = (১ + ${c.n(n)}) ÷ ২ = ${c.n(a)}`, `Average = (first + last) ÷ 2 = (1 + ${c.n(n)}) ÷ 2 = ${c.n(a)}`)] }; }
      if (k === 1) { const n = c.int(5, 12), A = c.pick([20, 25, 30, 40, 45, 50]), d = c.int(1, 4), a = A + d * (n + 1);
        return { q: c.t(`${c.n(n)} জন ছাত্রের গড় বয়স ${c.n(A)} বছর। শিক্ষকের বয়স যোগ করলে গড় ${c.n(d)} বছর বাড়ে। শিক্ষকের বয়স কত?`, `The average age of ${c.n(n)} students is ${c.n(A)}. Adding the teacher raises it by ${c.n(d)}. How old is the teacher?`), ...options(c, a, [A + d, A + d * n, a + d]), s: [c.t(`আগের মোট = ${c.n(n)} × ${c.n(A)} = ${c.n(n * A)}`, `Old total = ${c.n(n)} × ${c.n(A)} = ${c.n(n * A)}`), c.t(`নতুন মোট = ${c.n(n + 1)} × ${c.n(A + d)} = ${c.n((n + 1) * (A + d))}`, `New total = ${c.n(n + 1)} × ${c.n(A + d)} = ${c.n((n + 1) * (A + d))}`), c.t(`শিক্ষকের বয়স = ${c.n((n + 1) * (A + d))} − ${c.n(n * A)} = ${c.n(a)} বছর`, `Teacher = ${c.n((n + 1) * (A + d))} − ${c.n(n * A)} = ${c.n(a)} years`)] }; }
      let a, b, kk, t, p, q;
      do { a = c.int(2, 5); b = c.int(a + 1, 8); kk = c.int(3, 8); t = c.int(2, 10); p = a * kk + t; q = b * kk + t; } while (gcd(a, b) !== 1);
      const g = gcd(p, q);
      return { q: c.t(`পিতা ও পুত্রের বর্তমান বয়সের অনুপাত ${c.n(b)} : ${c.n(a)}। ${c.n(t)} বছর পর অনুপাত হবে ${c.n(q / g)} : ${c.n(p / g)}। পুত্রের বর্তমান বয়স কত?`, `A father and son's ages are in the ratio ${c.n(b)} : ${c.n(a)}. In ${c.n(t)} years it will be ${c.n(q / g)} : ${c.n(p / g)}. How old is the son now?`), ...options(c, a * kk, [b * kk, a * kk + t, a * (kk + 1)]), s: [c.t(`ধরো পুত্র ${c.n(a)}x, পিতা ${c.n(b)}x`, `Let the son be ${c.n(a)}x and the father ${c.n(b)}x`), c.t(`(${c.n(a)}x + ${c.n(t)}) ÷ (${c.n(b)}x + ${c.n(t)}) = ${c.n(p / g)} ÷ ${c.n(q / g)} থেকে x = ${c.n(kk)}`, `(${c.n(a)}x + ${c.n(t)}) ÷ (${c.n(b)}x + ${c.n(t)}) = ${c.n(p / g)} ÷ ${c.n(q / g)} gives x = ${c.n(kk)}`), c.t(`পুত্রের বয়স = ${c.n(a)} × ${c.n(kk)} = ${c.n(a * kk)} বছর`, `Son = ${c.n(a)} × ${c.n(kk)} = ${c.n(a * kk)} years`)] };
    } },
    { id: 'work', g: 'm', t: ['সময় ও কাজ, নল ও চৌবাচ্চা', 'Time and work, pipes'], notes: [
      ['ক একা a দিনে, খ একা b দিনে করলে একসঙ্গে লাগে ab ÷ (a + b) দিন', 'If A takes a days and B takes b days, together they take ab ÷ (a + b) days'],
      ['লোক × দিন = কাজ: m₁d₁ = m₂d₂', 'Men × days = work: m₁d₁ = m₂d₂'],
      ['একটি নল a ঘণ্টায় ভরে, অন্যটি b ঘণ্টায় খালি করে (b > a) হলে দুটো খোলা থাকলে ab ÷ (b − a) ঘণ্টায় ভরে', 'A pipe fills in a hours, another empties in b (b > a): both open, it fills in ab ÷ (b − a) hours'],
      ['১ দিনের কাজ = ১ ÷ মোট দিন; সব ভগ্নাংশ যোগ করে উল্টে দাও', 'One day’s work = 1 ÷ days; add the fractions and turn the result over']], gen(c) {
      const k = c.int(0, 2);
      if (k === 0) { const [a, b] = c.pick([[10, 15], [12, 24], [20, 30], [6, 12], [18, 9], [40, 60], [12, 6], [15, 30], [8, 24]]), x = a * b / (a + b);
        return { q: c.t(`ক একটি কাজ ${c.n(a)} দিনে এবং খ ${c.n(b)} দিনে করতে পারে। একসঙ্গে কত দিনে করবে?`, `A can do a job in ${c.n(a)} days and B in ${c.n(b)} days. How long will they take together?`), ...options(c, x, [(a + b) / 2, a + b, Math.abs(a - b)]), s: [c.t(`১ দিনে কাজ: ১/${c.n(a)} + ১/${c.n(b)} = ${c.n(a + b)}/${c.n(a * b)}`, `Work per day: 1/${c.n(a)} + 1/${c.n(b)} = ${c.n(a + b)}/${c.n(a * b)}`), c.t(`সময় = ${c.n(a * b)} ÷ ${c.n(a + b)} = ${c.n(x)} দিন`, `Time = ${c.n(a * b)} ÷ ${c.n(a + b)} = ${c.n(x)} days`)] }; }
      if (k === 1) { const m1 = c.pick([10, 12, 15, 20, 24, 30]), d1 = c.pick([12, 15, 18, 20, 24]), m2 = c.pick([6, 8, 10, 12, 18, 20, 36, 40, 60].filter(x => x !== m1 && m1 * d1 % x === 0)) || m1 * 2, d2 = m1 * d1 / m2;
        return { q: c.t(`${c.n(m1)} জন লোক একটি কাজ ${c.n(d1)} দিনে করে। ${c.n(m2)} জন লোক সেটি কত দিনে করবে?`, `${c.n(m1)} workers finish a job in ${c.n(d1)} days. How long would ${c.n(m2)} workers take?`), ...options(c, d2, [m2 * d1 / m1, d1 + (m1 - m2), d1]), s: [c.t(`মোট কাজ = ${c.n(m1)} × ${c.n(d1)} = ${c.n(m1 * d1)} জন-দিন`, `Total work = ${c.n(m1)} × ${c.n(d1)} = ${c.n(m1 * d1)} worker-days`), c.t(`${c.n(m1 * d1)} ÷ ${c.n(m2)} = ${c.n(d2)} দিন`, `${c.n(m1 * d1)} ÷ ${c.n(m2)} = ${c.n(d2)} days`)] }; }
      const [a, b] = c.pick([[4, 6], [3, 6], [6, 9], [8, 12], [5, 20], [10, 15], [6, 10]]), x = a * b / (b - a);
      return { q: c.t(`একটি নল চৌবাচ্চা ${c.n(a)} ঘণ্টায় ভরে, আরেকটি ${c.n(b)} ঘণ্টায় খালি করে। দুটো একসঙ্গে খোলা থাকলে খালি চৌবাচ্চা কত ঘণ্টায় ভরবে?`, `One pipe fills a tank in ${c.n(a)} hours and another empties it in ${c.n(b)}. With both open, how long does the empty tank take to fill?`), ...options(c, x, [a * b / (a + b), b - a, a + b]), s: [c.t(`১ ঘণ্টায় ভরে: ১/${c.n(a)} − ১/${c.n(b)} = ${c.n(b - a)}/${c.n(a * b)}`, `Filled per hour: 1/${c.n(a)} − 1/${c.n(b)} = ${c.n(b - a)}/${c.n(a * b)}`), c.t(`সময় = ${c.n(a * b)} ÷ ${c.n(b - a)} = ${c.n(x)} ঘণ্টা`, `Time = ${c.n(a * b)} ÷ ${c.n(b - a)} = ${c.n(x)} hours`)] };
    } },
    { id: 'speed', g: 'm', t: ['সময়, দূরত্ব, ট্রেন ও স্রোত', 'Speed, trains and streams'], notes: [
      ['দূরত্ব = গতি × সময়; কিমি/ঘণ্টা থেকে মি/সেকেন্ড: × ৫/১৮', 'Distance = speed × time; km/h to m/s: × 5/18'],
      ['ট্রেন খুঁটি পার হয়: সময় = ট্রেনের দৈর্ঘ্য ÷ গতি; প্ল্যাটফর্ম পার হয়: (ট্রেন + প্ল্যাটফর্ম) ÷ গতি', 'A train passes a pole in length ÷ speed; a platform in (train + platform) ÷ speed'],
      ['স্রোতের অনুকূলে u + v, প্রতিকূলে u − v; স্থির পানিতে গতি = (অনুকূল + প্রতিকূল) ÷ ২', 'Downstream u + v, upstream u − v; still-water speed = (down + up) ÷ 2'],
      ['যাওয়া x, ফেরা y গতিতে হলে গড় গতি = ২xy ÷ (x + y)', 'Going at x and returning at y, the average speed is 2xy ÷ (x + y)']], gen(c) {
      const k = c.int(0, 3);
      if (k === 0) { const v = c.pick([36, 54, 72, 90, 108]), ms = v * 5 / 18, t = c.pick([6, 8, 9, 10, 12, 15]), len = ms * t;
        return { q: c.t(`${c.n(v)} কিমি/ঘণ্টা গতির একটি ট্রেন একটি খুঁটি ${c.n(t)} সেকেন্ডে পার হয়। ট্রেনটির দৈর্ঘ্য কত মিটার?`, `A train at ${c.n(v)} km/h passes a pole in ${c.n(t)} seconds. How long is the train in metres?`), ...options(c, len, [v * t, len * 2, ms]), s: [c.t(`${c.n(v)} কিমি/ঘণ্টা = ${c.n(v)} × ৫/১৮ = ${c.n(ms)} মি/সে`, `${c.n(v)} km/h = ${c.n(v)} × 5/18 = ${c.n(ms)} m/s`), c.t(`দৈর্ঘ্য = ${c.n(ms)} × ${c.n(t)} = ${c.n(len)} মিটার`, `Length = ${c.n(ms)} × ${c.n(t)} = ${c.n(len)} metres`)] }; }
      if (k === 1) { const v = c.pick([36, 54, 72]), ms = v * 5 / 18, tr = c.pick([100, 150, 200, 120]), pl = c.pick([200, 250, 300, 180]), t = (tr + pl) / ms;
        return { q: c.t(`${c.n(tr)} মিটার লম্বা একটি ট্রেন ${c.n(v)} কিমি/ঘণ্টা গতিতে ${c.n(pl)} মিটার লম্বা প্ল্যাটফর্ম কত সেকেন্ডে পার হবে?`, `A train ${c.n(tr)} m long at ${c.n(v)} km/h crosses a platform ${c.n(pl)} m long. How many seconds does it take?`), ...options(c, round2(t), [round2(pl / ms), round2(tr / ms), round2((tr + pl) / v)]), s: [c.t(`গতি = ${c.n(v)} × ৫/১৮ = ${c.n(ms)} মি/সে`, `Speed = ${c.n(v)} × 5/18 = ${c.n(ms)} m/s`), c.t(`মোট দূরত্ব = ${c.n(tr)} + ${c.n(pl)} = ${c.n(tr + pl)} মিটার`, `Distance = ${c.n(tr)} + ${c.n(pl)} = ${c.n(tr + pl)} m`), c.t(`সময় = ${c.n(tr + pl)} ÷ ${c.n(ms)} = ${c.n(round2(t))} সেকেন্ড`, `Time = ${c.n(tr + pl)} ÷ ${c.n(ms)} = ${c.n(round2(t))} s`)] }; }
      if (k === 2) { const u = c.int(6, 15), v = c.int(1, 5), d = u + v, up = u - v, askStream = c.r() < .5;
        return { q: c.t(`একটি নৌকা স্রোতের অনুকূলে ঘণ্টায় ${c.n(d)} কিমি এবং প্রতিকূলে ${c.n(up)} কিমি যায়। ${askStream ? 'স্রোতের বেগ' : 'স্থির পানিতে নৌকার বেগ'} কত?`, `A boat goes ${c.n(d)} km/h downstream and ${c.n(up)} km/h upstream. What is the speed of ${askStream ? 'the stream' : 'the boat in still water'}?`), ...options(c, askStream ? v : u, askStream ? [u, d - up, v * 3] : [v, d + up, d]), s: [c.t(`স্থির পানিতে বেগ = (${c.n(d)} + ${c.n(up)}) ÷ ২ = ${c.n(u)}`, `Still water = (${c.n(d)} + ${c.n(up)}) ÷ 2 = ${c.n(u)}`), c.t(`স্রোতের বেগ = (${c.n(d)} − ${c.n(up)}) ÷ ২ = ${c.n(v)}`, `Stream = (${c.n(d)} − ${c.n(up)}) ÷ 2 = ${c.n(v)}`)] }; }
      const [x, y] = c.pick([[40, 60], [30, 60], [20, 30], [60, 90], [50, 75], [12, 24]]), a = 2 * x * y / (x + y);
      return { q: c.t(`এক ব্যক্তি ঘণ্টায় ${c.n(x)} কিমি বেগে গিয়ে ${c.n(y)} কিমি বেগে একই পথে ফিরল। তার গড় গতি কত?`, `Someone goes at ${c.n(x)} km/h and returns the same way at ${c.n(y)} km/h. What is the average speed?`), ...options(c, a, [(x + y) / 2, x + y, Math.abs(y - x)]), s: [c.t(`সমান দূরত্বে গড় গতি = ২xy ÷ (x + y)`, `Equal distances: average = 2xy ÷ (x + y)`), c.t(`= ২ × ${c.n(x)} × ${c.n(y)} ÷ ${c.n(x + y)} = ${c.n(a)} কিমি/ঘণ্টা`, `= 2 × ${c.n(x)} × ${c.n(y)} ÷ ${c.n(x + y)} = ${c.n(a)} km/h`), c.t('সাধারণ গড় (x + y) ÷ ২ এখানে ভুল', 'The plain mean (x + y) ÷ 2 is wrong here')] };
    } },
    { id: 'algebra', g: 'm', t: ['বীজগণিতের সূত্র', 'Algebraic formulas'], notes: [
      ['(a + b)² = a² + 2ab + b²; (a − b)² = a² − 2ab + b²', '(a + b)² = a² + 2ab + b²; (a − b)² = a² − 2ab + b²'],
      ['a² + b² = (a + b)² − 2ab = (a − b)² + 2ab', 'a² + b² = (a + b)² − 2ab = (a − b)² + 2ab'],
      ['a³ + b³ = (a + b)³ − 3ab(a + b); a³ − b³ = (a − b)³ + 3ab(a − b)', 'a³ + b³ = (a + b)³ − 3ab(a + b); a³ − b³ = (a − b)³ + 3ab(a − b)'],
      ['x + 1/x = k হলে x² + 1/x² = k² − 2 এবং x³ + 1/x³ = k³ − 3k', 'If x + 1/x = k, then x² + 1/x² = k² − 2 and x³ + 1/x³ = k³ − 3k'],
      ['a² − b² = (a + b)(a − b)', 'a² − b² = (a + b)(a − b)']], gen(c) {
      const k = c.int(0, 3), s = c.int(3, 12), p = c.int(2, 20);
      if (k === 0) return { q: c.t(`a + b = ${c.n(s)} এবং ab = ${c.n(p)} হলে a² + b² = কত?`, `If a + b = ${c.n(s)} and ab = ${c.n(p)}, what is a² + b²?`), ...options(c, s * s - 2 * p, [s * s + 2 * p, s * s - p, s * s]), s: [c.t('a² + b² = (a + b)² − 2ab', 'a² + b² = (a + b)² − 2ab'), `= ${c.n(s * s)} − ${c.n(2 * p)} = ${c.n(s * s - 2 * p)}`] };
      if (k === 1) return { q: c.t(`a − b = ${c.n(s)} এবং ab = ${c.n(p)} হলে a² + b² = কত?`, `If a − b = ${c.n(s)} and ab = ${c.n(p)}, what is a² + b²?`), ...options(c, s * s + 2 * p, [s * s - 2 * p, s * s + p, s * s]), s: [c.t('a² + b² = (a − b)² + 2ab', 'a² + b² = (a − b)² + 2ab'), `= ${c.n(s * s)} + ${c.n(2 * p)} = ${c.n(s * s + 2 * p)}`] };
      if (k === 2) { const t = c.int(2, 7), cube = c.r() < .5, a = cube ? t ** 3 - 3 * t : t * t - 2;
        return { q: c.t(`x + 1/x = ${c.n(t)} হলে x${cube ? '³' : '²'} + 1/x${cube ? '³' : '²'} = কত?`, `If x + 1/x = ${c.n(t)}, what is x${cube ? '³' : '²'} + 1/x${cube ? '³' : '²'}?`), ...options(c, a, cube ? [t ** 3, t ** 3 + 3 * t, t * t - 2] : [t * t, t * t + 2, t * t - 1]), s: cube ? [c.t('x³ + 1/x³ = (x + 1/x)³ − ৩(x + 1/x)', 'x³ + 1/x³ = (x + 1/x)³ − 3(x + 1/x)'), `= ${c.n(t ** 3)} − ${c.n(3 * t)} = ${c.n(a)}`] : [c.t('x² + 1/x² = (x + 1/x)² − ২', 'x² + 1/x² = (x + 1/x)² − 2'), `= ${c.n(t * t)} − ${c.n(2)} = ${c.n(a)}`] }; }
      const a = s ** 3 - 3 * p * s;
      return { q: c.t(`a + b = ${c.n(s)} এবং ab = ${c.n(p)} হলে a³ + b³ = কত?`, `If a + b = ${c.n(s)} and ab = ${c.n(p)}, what is a³ + b³?`), ...options(c, a, [s ** 3 + 3 * p * s, s ** 3 - p * s, s ** 3]), s: [c.t('a³ + b³ = (a + b)³ − ৩ab(a + b)', 'a³ + b³ = (a + b)³ − 3ab(a + b)'), `= ${c.n(s ** 3)} − ${c.n(3 * p * s)} = ${c.n(a)}`] };
    } },
    { id: 'equation', g: 'm', t: ['সমীকরণ', 'Equations'], notes: [
      ['ax² + bx + c = ০ সমীকরণের মূলদ্বয়ের যোগফল = −b/a, গুণফল = c/a', 'For ax² + bx + c = 0, sum of roots = −b/a, product = c/a'],
      ['মূল = (−b ± √(b² − ৪ac)) ÷ ২a', 'Roots = (−b ± √(b² − 4ac)) ÷ 2a'],
      ['x + y = s ও x − y = d হলে x = (s + d)/২, y = (s − d)/২', 'If x + y = s and x − y = d, then x = (s + d)/2, y = (s − d)/2'],
      ['উত্তর থেকে পেছনে যাচাই: বিকল্পগুলো বসিয়ে দেখলে MCQ দ্রুত হয়', 'Work backwards: putting the options in is often the fastest way']], gen(c) {
      const k = c.int(0, 2);
      if (k === 0) { const r1 = c.int(1, 9), r2 = c.int(1, 9) * (c.r() < .4 ? -1 : 1), b = -(r1 + r2), cc = r1 * r2, sg = v => v < 0 ? ` − ${c.n(-v)}` : ` + ${c.n(v)}`, sol = [r1, r2].sort((a, b) => a - b), f = a => a.map(c.n).join(', ');
        return { q: c.t(`x²${b ? sg(b) + 'x' : ''}${sg(cc)} = ০ সমীকরণের মূলদ্বয় কত?`, `What are the roots of x²${b ? sg(b) + 'x' : ''}${sg(cc)} = 0?`), ...options(c, f(sol), [f(sol.map(x => -x)), f([sol[0], -sol[1]]), f([-sol[0], sol[1]]), f([sol[0] + 1, sol[1] - 1])]), s: [c.t(`এমন দুটি সংখ্যা খোঁজো যাদের যোগফল ${c.n(r1 + r2)} আর গুণফল ${c.n(cc)}`, `Find two numbers that add to ${c.n(r1 + r2)} and multiply to ${c.n(cc)}`), c.t(`(x − ${c.n(r1)})(x ${r2 < 0 ? '+ ' + c.n(-r2) : '− ' + c.n(r2)}) = ০, তাই x = ${f(sol)}`, `(x − ${c.n(r1)})(x ${r2 < 0 ? '+ ' + c.n(-r2) : '− ' + c.n(r2)}) = 0, so x = ${f(sol)}`)] }; }
      if (k === 1) { const x = c.int(3, 20), y = c.int(1, x - 1), s = x + y, d = x - y, askY = c.r() < .5;
        return { q: c.t(`x + y = ${c.n(s)} এবং x − y = ${c.n(d)} হলে ${askY ? 'y' : 'x'} = কত?`, `If x + y = ${c.n(s)} and x − y = ${c.n(d)}, what is ${askY ? 'y' : 'x'}?`), ...options(c, askY ? y : x, askY ? [x, s, d] : [y, s, d]), s: [c.t(`দুটি যোগ করলে ২x = ${c.n(s + d)}, x = ${c.n(x)}`, `Adding: 2x = ${c.n(s + d)}, x = ${c.n(x)}`), `y = ${c.n(s)} − ${c.n(x)} = ${c.n(y)}`] }; }
      const a = c.int(2, 9), x = c.int(-6, 12), b = c.int(1, 20), r = a * x + b;
      return { q: c.t(`${c.n(a)}x + ${c.n(b)} = ${c.n(r)} হলে x = কত?`, `If ${c.n(a)}x + ${c.n(b)} = ${c.n(r)}, what is x?`), ...options(c, x, [(r + b) / a, r - b, -x]), s: [c.t(`${c.n(a)}x = ${c.n(r)} − ${c.n(b)} = ${c.n(r - b)}`, `${c.n(a)}x = ${c.n(r)} − ${c.n(b)} = ${c.n(r - b)}`), `x = ${c.n(r - b)} ÷ ${c.n(a)} = ${c.n(x)}`] };
    } },
    { id: 'index', g: 'm', t: ['সূচক ও লগারিদম', 'Indices and logarithms'], notes: [
      ['aᵐ × aⁿ = aᵐ⁺ⁿ; aᵐ ÷ aⁿ = aᵐ⁻ⁿ; (aᵐ)ⁿ = aᵐⁿ; a⁰ = ১', 'aᵐ × aⁿ = aᵐ⁺ⁿ; aᵐ ÷ aⁿ = aᵐ⁻ⁿ; (aᵐ)ⁿ = aᵐⁿ; a⁰ = 1'],
      ['a^(m/n) = (ⁿ√a)ᵐ', 'a^(m/n) = (ⁿ√a)ᵐ'],
      ['logₐ x = y মানে aʸ = x; logₐ a = ১; logₐ ১ = ০', 'logₐ x = y means aʸ = x; logₐ a = 1; logₐ 1 = 0'],
      ['log(mn) = log m + log n; log(m/n) = log m − log n; log mʳ = r log m', 'log(mn) = log m + log n; log(m/n) = log m − log n; log mʳ = r log m']], gen(c) {
      const k = c.int(0, 2);
      if (k === 0) { const [b, e] = c.pick([[2, 5], [2, 6], [3, 4], [5, 3], [2, 8], [4, 3], [10, 3], [3, 5], [7, 2]]), x = b ** e;
        const sub = v => String(v).replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[d]);
        return { q: c.t(`log${sub(b)} ${c.n(x)} = কত?`, `What is log${sub(b)} ${c.n(x)}?`), ...options(c, e, [e + 1, e - 1, x / b]), s: [c.t(`${c.n(b)}^${c.n(e)} = ${c.n(x)}, তাই উত্তর ${c.n(e)}`, `${c.n(b)}^${c.n(e)} = ${c.n(x)}, so the answer is ${c.n(e)}`)] }; }
      if (k === 1) { const b = c.pick([2, 3, 5]), m = c.int(3, 7), n = c.int(2, 5), p = c.int(2, m + n - 1), e = m + n - p, a = b ** e;
        return { q: c.t(`${c.n(b)}^${c.n(m)} × ${c.n(b)}^${c.n(n)} ÷ ${c.n(b)}^${c.n(p)} = কত?`, `What is ${c.n(b)}^${c.n(m)} × ${c.n(b)}^${c.n(n)} ÷ ${c.n(b)}^${c.n(p)}?`), ...options(c, a, [b ** (m * n - p), b ** (m + n), b ** Math.max(1, e - 1)]), s: [c.t(`ঘাত যোগ-বিয়োগ: ${c.n(m)} + ${c.n(n)} − ${c.n(p)} = ${c.n(e)}`, `Add and subtract powers: ${c.n(m)} + ${c.n(n)} − ${c.n(p)} = ${c.n(e)}`), `${c.n(b)}^${c.n(e)} = ${c.n(a)}`] }; }
      const [base, top, bot, ans] = c.pick([[27, 2, 3, 9], [16, 3, 4, 8], [8, 2, 3, 4], [32, 2, 5, 4], [64, 2, 3, 16], [81, 3, 4, 27], [125, 2, 3, 25], [9, 3, 2, 27]]);
      return { q: c.t(`${c.n(base)}^(${c.n(top)}/${c.n(bot)}) = কত?`, `What is ${c.n(base)}^(${c.n(top)}/${c.n(bot)})?`), ...options(c, ans, [base * top / bot, Math.round(base ** (1 / bot)), ans * 2]), s: [c.t(`${c.n(bot)}-তম মূল আগে: ${c.n(base)}-এর ${c.n(bot)}-তম মূল = ${c.n(Math.round(base ** (1 / bot)))}`, `Root first: the ${c.n(bot)}th root of ${c.n(base)} = ${c.n(Math.round(base ** (1 / bot)))}`), c.t(`তারপর ঘাত ${c.n(top)}: ${c.n(Math.round(base ** (1 / bot)))}^${c.n(top)} = ${c.n(ans)}`, `Then the power ${c.n(top)}: ${c.n(Math.round(base ** (1 / bot)))}^${c.n(top)} = ${c.n(ans)}`)] };
    } },
    { id: 'series', g: 'm', t: ['ধারা', 'Series'], notes: [
      ['সমান্তর ধারার n-তম পদ = a + (n − ১)d; যোগফল = n/২ × [২a + (n − ১)d]', 'Arithmetic: nth term = a + (n − 1)d; sum = n/2 × [2a + (n − 1)d]'],
      ['গুণোত্তর ধারার n-তম পদ = arⁿ⁻¹', 'Geometric: nth term = arⁿ⁻¹'],
      ['১ + ২ + … + n = n(n + ১)/২; প্রথম n বিজোড় সংখ্যার যোগফল = n²', '1 + 2 + … + n = n(n + 1)/2; the first n odd numbers add to n²'],
      ['১² + ২² + … + n² = n(n + ১)(২n + ১)/৬', '1² + 2² + … + n² = n(n + 1)(2n + 1)/6']], gen(c) {
      const k = c.int(0, 3);
      if (k === 0) { const a = c.int(1, 15), d = c.int(2, 9), n = c.int(10, 40), x = a + (n - 1) * d;
        return { q: c.t(`${[0, 1, 2].map(i => c.n(a + i * d)).join(', ')}, … ধারার ${c.n(n)}-তম পদ কত?`, `What is the ${c.n(n)}th term of ${[0, 1, 2].map(i => c.n(a + i * d)).join(', ')}, …?`), ...options(c, x, [a + n * d, x - d, n * d]), s: [c.t(`a = ${c.n(a)}, d = ${c.n(d)}`, `a = ${c.n(a)}, d = ${c.n(d)}`), `${c.n(a)} + (${c.n(n)} − 1) × ${c.n(d)} = ${c.n(x)}`] }; }
      if (k === 1) { const a = c.int(1, 10), d = c.int(1, 6), n = c.int(8, 20), s = n / 2 * (2 * a + (n - 1) * d);
        return { q: c.t(`${[0, 1, 2].map(i => c.n(a + i * d)).join(' + ')} + … ধারার প্রথম ${c.n(n)}টি পদের যোগফল কত?`, `What is the sum of the first ${c.n(n)} terms of ${[0, 1, 2].map(i => c.n(a + i * d)).join(' + ')} + …?`), ...options(c, s, [n * (a + n * d), s - a, n / 2 * (a + (n - 1) * d)]), s: [c.t(`শেষ পদ = ${c.n(a + (n - 1) * d)}`, `Last term = ${c.n(a + (n - 1) * d)}`), c.t(`যোগফল = ${c.n(n)}/২ × (${c.n(a)} + ${c.n(a + (n - 1) * d)}) = ${c.n(s)}`, `Sum = ${c.n(n)}/2 × (${c.n(a)} + ${c.n(a + (n - 1) * d)}) = ${c.n(s)}`)] }; }
      if (k === 2) { const n = c.pick([10, 15, 20, 25, 30, 50, 100]), kind = c.int(0, 2), a = kind === 0 ? n * (n + 1) / 2 : kind === 1 ? n * n : n * (n + 1) * (2 * n + 1) / 6;
        const q = [c.t(`১ থেকে ${c.n(n)} পর্যন্ত সব স্বাভাবিক সংখ্যার যোগফল কত?`, `What is the sum of the natural numbers from 1 to ${c.n(n)}?`), c.t(`প্রথম ${c.n(n)}টি বিজোড় সংখ্যার যোগফল কত?`, `What is the sum of the first ${c.n(n)} odd numbers?`), c.t(`১² + ২² + … + ${c.n(n)}² = কত?`, `What is 1² + 2² + … + ${c.n(n)}²?`)][kind];
        return { q, ...options(c, a, kind === 0 ? [n * n, n * (n - 1) / 2, a + n] : kind === 1 ? [n * (n + 1) / 2, 2 * n * n, n * n - 1] : [n * (n + 1) / 2, a + n, (n * (n + 1) / 2) ** 2]), s: [[c.t('n(n + ১)/২', 'n(n + 1)/2'), 'n²', c.t('n(n + ১)(২n + ১)/৬', 'n(n + 1)(2n + 1)/6')][kind] + ` = ${c.n(a)}`] }; }
      const a = c.int(1, 5), r = c.pick([2, 3]), n = c.int(5, 8), x = a * r ** (n - 1);
      return { q: c.t(`${[0, 1, 2].map(i => c.n(a * r ** i)).join(', ')}, … ধারার ${c.n(n)}-তম পদ কত?`, `What is the ${c.n(n)}th term of ${[0, 1, 2].map(i => c.n(a * r ** i)).join(', ')}, …?`), ...options(c, x, [a * r ** n, x / r * (r + 1), a + (n - 1) * r]), s: [c.t(`গুণোত্তর ধারা: a = ${c.n(a)}, r = ${c.n(r)}`, `Geometric: a = ${c.n(a)}, r = ${c.n(r)}`), `${c.n(a)} × ${c.n(r)}^${c.n(n - 1)} = ${c.n(x)}`] };
    } },
    { id: 'geometry', g: 'm', t: ['জ্যামিতি', 'Geometry'], notes: [
      ['n বাহুর বহুভুজের অন্তঃকোণের সমষ্টি = (n − ২) × ১৮০°; সুষম হলে প্রতিটি বহিঃকোণ = ৩৬০°/n', 'Interior angles of an n-gon add to (n − 2) × 180°; each exterior angle of a regular one is 360°/n'],
      ['বহুভুজের কর্ণের সংখ্যা = n(n − ৩)/২', 'Number of diagonals = n(n − 3)/2'],
      ['ত্রিভুজের তিন কোণের সমষ্টি ১৮০°; বহিঃকোণ = বিপরীত দুই অন্তঃকোণের যোগফল', 'Angles of a triangle add to 180°; an exterior angle equals the two opposite interior angles'],
      ['পিথাগোরাস: অতিভুজ² = ভূমি² + লম্ব²; ৩-৪-৫, ৫-১২-১৩, ৮-১৫-১৭ মনে রাখো', 'Pythagoras: hypotenuse² = base² + height²; remember 3-4-5, 5-12-13, 8-15-17']], gen(c) {
      const k = c.int(0, 3), n = c.pick([5, 6, 8, 9, 10, 12, 15, 18, 20]);
      if (k === 0) return { q: c.t(`সুষম ${c.n(n)}-ভুজের প্রতিটি অন্তঃকোণ কত ডিগ্রি?`, `How many degrees is each interior angle of a regular ${c.n(n)}-sided polygon?`), ...options(c, round2(180 - 360 / n), [round2(360 / n), (n - 2) * 180, round2(180 / n)]), s: [c.t(`বহিঃকোণ = ৩৬০ ÷ ${c.n(n)} = ${c.n(round2(360 / n))}°`, `Exterior = 360 ÷ ${c.n(n)} = ${c.n(round2(360 / n))}°`), c.t(`অন্তঃকোণ = ১৮০ − ${c.n(round2(360 / n))} = ${c.n(round2(180 - 360 / n))}°`, `Interior = 180 − ${c.n(round2(360 / n))} = ${c.n(round2(180 - 360 / n))}°`)] };
      if (k === 1) return { q: c.t(`${c.n(n)} বাহুবিশিষ্ট বহুভুজের কর্ণ কয়টি?`, `How many diagonals does a ${c.n(n)}-sided polygon have?`), ...options(c, n * (n - 3) / 2, [n * (n - 1) / 2, n * (n - 3), n - 3]), s: [`n(n − 3)/2 = ${c.n(n)} × ${c.n(n - 3)} ÷ 2 = ${c.n(n * (n - 3) / 2)}`] };
      if (k === 2) { const e = c.pick([20, 24, 30, 36, 40, 45, 60, 72]), m = 360 / e;
        return { q: c.t(`কোনো সুষম বহুভুজের প্রতিটি বহিঃকোণ ${c.n(e)}° হলে বাহু কয়টি?`, `Each exterior angle of a regular polygon is ${c.n(e)}°. How many sides does it have?`), ...options(c, m, [180 / e, m + 2, Math.round((180 - e) / 10)]), s: [c.t(`বাহুর সংখ্যা = ৩৬০ ÷ ${c.n(e)} = ${c.n(m)}`, `Sides = 360 ÷ ${c.n(e)} = ${c.n(m)}`)] }; }
      const [a, b, h2] = c.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29]]), f = c.pick([1, 2, 3]);
      return { q: c.t(`একটি সমকোণী ত্রিভুজের সমকোণ সংলগ্ন বাহুদ্বয় ${c.n(a * f)} সেমি ও ${c.n(b * f)} সেমি। অতিভুজ কত সেমি?`, `The two sides by the right angle are ${c.n(a * f)} cm and ${c.n(b * f)} cm. How long is the hypotenuse?`), ...options(c, h2 * f, [(a + b) * f, (b - a + h2) * f + 1, h2 * f + 2]), s: [c.t(`অতিভুজ² = ${c.n(a * f)}² + ${c.n(b * f)}² = ${c.n((a * f) ** 2 + (b * f) ** 2)}`, `Hypotenuse² = ${c.n(a * f)}² + ${c.n(b * f)}² = ${c.n((a * f) ** 2 + (b * f) ** 2)}`), c.t(`বর্গমূল = ${c.n(h2 * f)} সেমি`, `Square root = ${c.n(h2 * f)} cm`)] };
    } },
    { id: 'mensuration', g: 'm', t: ['পরিমিতি', 'Mensuration'], notes: [
      ['আয়ত: ক্ষেত্রফল = দৈর্ঘ্য × প্রস্থ; পরিসীমা = ২(দৈর্ঘ্য + প্রস্থ); কর্ণ = √(দৈ² + প্র²)', 'Rectangle: area = l × b; perimeter = 2(l + b); diagonal = √(l² + b²)'],
      ['বর্গ: ক্ষেত্রফল = বাহু² = কর্ণ²/২', 'Square: area = side² = diagonal²/2'],
      ['বৃত্ত: ক্ষেত্রফল = πr², পরিধি = ২πr (π ≈ ২২/৭)', 'Circle: area = πr², circumference = 2πr (π ≈ 22/7)'],
      ['ঘনক: আয়তন = a³, সমগ্র তল = ৬a², কর্ণ = √৩ a; বেলন: আয়তন = πr²h', 'Cube: volume a³, surface 6a², diagonal √3 a; cylinder: volume πr²h'],
      ['ত্রিভুজ: ক্ষেত্রফল = ½ × ভূমি × উচ্চতা; সমবাহু ত্রিভুজ = (√৩/৪)a²', 'Triangle: area = ½ × base × height; equilateral = (√3/4)a²']], gen(c) {
      const k = c.int(0, 3);
      if (k === 0) { const r = c.pick([7, 14, 21, 28, 35]), a = 22 / 7 * r * r, circ = c.r() < .5;
        return { q: c.t(`${c.n(r)} সেমি ব্যাসার্ধের বৃত্তের ${circ ? 'পরিধি' : 'ক্ষেত্রফল'} কত? (π = ২২/৭)`, `What is the ${circ ? 'circumference' : 'area'} of a circle of radius ${c.n(r)} cm? (π = 22/7)`), ...options(c, circ ? 44 / 7 * r : a, circ ? [a, 22 / 7 * r, 44 / 7 * r * 2] : [44 / 7 * r, a * 2, 22 / 7 * r]), s: [circ ? `2πr = 2 × 22/7 × ${c.n(r)} = ${c.n(44 / 7 * r)}` : `πr² = 22/7 × ${c.n(r)} × ${c.n(r)} = ${c.n(a)}`] }; }
      if (k === 1) { const l = c.int(6, 30), b = c.int(3, l - 1), A = l * b;
        return { q: c.t(`একটি আয়তক্ষেত্রের ক্ষেত্রফল ${c.n(A)} বর্গমিটার এবং দৈর্ঘ্য ${c.n(l)} মিটার। পরিসীমা কত?`, `A rectangle has area ${c.n(A)} m² and length ${c.n(l)} m. What is its perimeter?`), ...options(c, 2 * (l + b), [l + b, 2 * l * b, 4 * l]), s: [c.t(`প্রস্থ = ${c.n(A)} ÷ ${c.n(l)} = ${c.n(b)}`, `Breadth = ${c.n(A)} ÷ ${c.n(l)} = ${c.n(b)}`), c.t(`পরিসীমা = ২(${c.n(l)} + ${c.n(b)}) = ${c.n(2 * (l + b))} মিটার`, `Perimeter = 2(${c.n(l)} + ${c.n(b)}) = ${c.n(2 * (l + b))} m`)] }; }
      if (k === 2) { const a = c.int(2, 12), kind = c.int(0, 1);
        return { q: c.t(`${c.n(a)} সেমি ধারের একটি ঘনকের ${kind ? 'সমগ্র তলের ক্ষেত্রফল' : 'আয়তন'} কত?`, `What is the ${kind ? 'total surface area' : 'volume'} of a cube with ${c.n(a)} cm edges?`), ...options(c, kind ? 6 * a * a : a ** 3, kind ? [4 * a * a, a ** 3, 6 * a] : [6 * a * a, 3 * a, a * a]), s: [kind ? `6a² = 6 × ${c.n(a * a)} = ${c.n(6 * a * a)}` : `a³ = ${c.n(a)}³ = ${c.n(a ** 3)}`] }; }
      const d = c.pick([4, 6, 8, 10, 12, 14, 20]);
      return { q: c.t(`একটি বর্গের কর্ণ ${c.n(d)} সেমি। ক্ষেত্রফল কত বর্গ সেমি?`, `A square's diagonal is ${c.n(d)} cm. What is its area in cm²?`), ...options(c, d * d / 2, [d * d, d * d / 4, 2 * d]), s: [c.t('ক্ষেত্রফল = কর্ণ² ÷ ২', 'Area = diagonal² ÷ 2'), `${c.n(d * d)} ÷ 2 = ${c.n(d * d / 2)}`] };
    } },
    { id: 'sets', g: 'm', t: ['সেট', 'Sets'], notes: [
      ['n(A ∪ B) = n(A) + n(B) − n(A ∩ B)', 'n(A ∪ B) = n(A) + n(B) − n(A ∩ B)'],
      ['n উপাদানের সেটের উপসেট ২ⁿটি, প্রকৃত উপসেট ২ⁿ − ১টি', 'A set of n elements has 2ⁿ subsets and 2ⁿ − 1 proper subsets'],
      ['কোনোটিই নয় = মোট − n(A ∪ B)', 'Neither = total − n(A ∪ B)'],
      ['ফাঁকা সেট সব সেটের উপসেট; A ⊂ B হলে A ∩ B = A', 'The empty set is a subset of every set; if A ⊂ B then A ∩ B = A']], gen(c) {
      const k = c.int(0, 2);
      if (k === 0) { const N = c.pick([50, 60, 80, 100, 120]), both = c.int(5, 20), a = c.int(both + 5, N / 2), b = c.int(both + 5, N / 2), none = N - (a + b - both);
        return { q: c.t(`একটি ক্লাসের ${c.n(N)} জনের মধ্যে ${c.n(a)} জন ফুটবল, ${c.n(b)} জন ক্রিকেট এবং ${c.n(both)} জন দুটোই খেলে। কতজন কোনোটিই খেলে না?`, `Of ${c.n(N)} students, ${c.n(a)} play football, ${c.n(b)} play cricket and ${c.n(both)} play both. How many play neither?`), ...options(c, none, [N - a - b, N - (a + b + both), a + b - both]), s: [c.t(`অন্তত একটি = ${c.n(a)} + ${c.n(b)} − ${c.n(both)} = ${c.n(a + b - both)}`, `At least one = ${c.n(a)} + ${c.n(b)} − ${c.n(both)} = ${c.n(a + b - both)}`), c.t(`কোনোটিই নয় = ${c.n(N)} − ${c.n(a + b - both)} = ${c.n(none)}`, `Neither = ${c.n(N)} − ${c.n(a + b - both)} = ${c.n(none)}`)] }; }
      if (k === 1) { const n = c.int(2, 7), proper = c.r() < .5, a = proper ? 2 ** n - 1 : 2 ** n, els = 'abcdefg'.slice(0, n).split('').join(', ');
        return { q: c.t(`A = {${els}} সেটের ${proper ? 'প্রকৃত উপসেট' : 'উপসেট'} কয়টি?`, `How many ${proper ? 'proper subsets' : 'subsets'} does A = {${els}} have?`), ...options(c, a, proper ? [2 ** n, n * n, 2 * n] : [2 ** n - 1, n * n, 2 * n]), s: [c.t(`উপাদান ${c.n(n)}টি, উপসেট ২^${c.n(n)} = ${c.n(2 ** n)}`, `${c.n(n)} elements, 2^${c.n(n)} = ${c.n(2 ** n)} subsets`)].concat(proper ? [c.t(`সেটটি নিজে বাদ: ${c.n(a)}`, `Leave out the set itself: ${c.n(a)}`)] : []) }; }
      const a = c.int(10, 40), b = c.int(10, 40), both = c.int(2, Math.min(a, b) - 1);
      return { q: c.t(`n(A) = ${c.n(a)}, n(B) = ${c.n(b)}, n(A ∩ B) = ${c.n(both)} হলে n(A ∪ B) = কত?`, `If n(A) = ${c.n(a)}, n(B) = ${c.n(b)} and n(A ∩ B) = ${c.n(both)}, what is n(A ∪ B)?`), ...options(c, a + b - both, [a + b, a + b + both, a - both]), s: [`${c.n(a)} + ${c.n(b)} − ${c.n(both)} = ${c.n(a + b - both)}`] };
    } },
    { id: 'perm', g: 'm', t: ['বিন্যাস ও সমাবেশ', 'Permutation and combination'], notes: [
      ['ⁿPᵣ = n! ÷ (n − r)! (সাজানো, ক্রম গুরুত্বপূর্ণ)', 'ⁿPᵣ = n! ÷ (n − r)! (arrangements, order matters)'],
      ['ⁿCᵣ = n! ÷ [r!(n − r)!] (বাছাই, ক্রম গুরুত্বপূর্ণ নয়); ⁿCᵣ = ⁿCₙ₋ᵣ', 'ⁿCᵣ = n! ÷ [r!(n − r)!] (choices, order does not matter); ⁿCᵣ = ⁿCₙ₋ᵣ'],
      ['শব্দের অক্ষর সাজানো: n! ÷ (একই অক্ষরের সংখ্যার ফ্যাক্টরিয়ালগুলোর গুণফল)', 'Arranging letters: n! ÷ (product of factorials of repeated letters)'],
      ['n জনের করমর্দন বা লিগের খেলা = ⁿC₂ = n(n − ১)/২', 'Handshakes among n people, or league matches = ⁿC₂ = n(n − 1)/2']], gen(c) {
      const k = c.int(0, 3);
      if (k === 0) { const [w, a] = c.pick([['DHAKA', 60], ['BANGLA', 360], ['PADMA', 60], ['SYLHET', 720], ['MEGHNA', 720], ['JAMUNA', 360], ['COMILLA', 1260], ['RAJSHAHI', 10080], ['KHULNA', 720], ['BARISAL', 2520]]);
        const counts = {}; for (const ch of w) counts[ch] = (counts[ch] || 0) + 1; const rep = Object.entries(counts).filter(([, v]) => v > 1);
        return { q: c.t(`${w} শব্দের অক্ষরগুলো কত রকমে সাজানো যায়?`, `In how many ways can the letters of ${w} be arranged?`), ...options(c, a, [fact(w.length), a / 2, a * 2]), s: [c.t(`অক্ষর ${c.n(w.length)}টি${rep.length ? '; ' + rep.map(([ch, v]) => `${ch} ${c.n(v)} বার`).join(', ') : ', সবগুলো আলাদা'}`, `${c.n(w.length)} letters${rep.length ? '; ' + rep.map(([ch, v]) => `${ch} ${c.n(v)} times`).join(', ') : ', all different'}`), `${c.n(w.length)}!${rep.map(([, v]) => ' ÷ ' + c.n(v) + '!').join('')} = ${c.n(a)}`] }; }
      if (k === 1) { const n = c.int(5, 20), a = n * (n - 1) / 2;
        return { q: c.t(`একটি অনুষ্ঠানে ${c.n(n)} জন প্রত্যেকে প্রত্যেকের সঙ্গে একবার করমর্দন করলে মোট করমর্দন কয়টি?`, `At a meeting ${c.n(n)} people each shake hands once with everyone else. How many handshakes are there?`), ...options(c, a, [n * (n - 1), n * n, n * (n + 1) / 2]), s: [`ⁿC₂ = ${c.n(n)} × ${c.n(n - 1)} ÷ 2 = ${c.n(a)}`] }; }
      if (k === 2) { const n = c.int(5, 10), r = c.int(2, 4), perm = c.r() < .5, a = perm ? nPr(n, r) : C(n, r);
        return { q: perm ? `${c.n(n)}P${c.n(r)} = ${c.t('কত?', '?')}` : `${c.n(n)}C${c.n(r)} = ${c.t('কত?', '?')}`, ...options(c, a, perm ? [C(n, r), n * r, nPr(n, r - 1)] : [nPr(n, r), C(n, r - 1), n * r]), s: [perm ? `${c.n(n)}! ÷ ${c.n(n - r)}! = ${c.n(a)}` : `${c.n(n)}! ÷ (${c.n(r)}! × ${c.n(n - r)}!) = ${c.n(a)}`] }; }
      const m = c.int(4, 7), w = c.int(3, 6), km = c.int(2, 3), kw = c.int(1, 2), a = C(m, km) * C(w, kw);
      return { q: c.t(`${c.n(m)} জন পুরুষ ও ${c.n(w)} জন নারী থেকে ${c.n(km)} জন পুরুষ ও ${c.n(kw)} জন নারী নিয়ে কত রকম কমিটি করা যায়?`, `From ${c.n(m)} men and ${c.n(w)} women, how many committees of ${c.n(km)} men and ${c.n(kw)} ${kw === 1 ? 'woman' : 'women'} can be formed?`), ...options(c, a, [C(m + w, km + kw), C(m, km) + C(w, kw), nPr(m, km) * nPr(w, kw)]), s: [`${c.n(m)}C${c.n(km)} × ${c.n(w)}C${c.n(kw)} = ${c.n(C(m, km))} × ${c.n(C(w, kw))} = ${c.n(a)}`] };
    } },
    { id: 'prob', g: 'm', t: ['সম্ভাব্যতা', 'Probability'], notes: [
      ['সম্ভাব্যতা = অনুকূল ফল ÷ মোট সম্ভাব্য ফল; মান ০ থেকে ১', 'Probability = favourable outcomes ÷ all outcomes; between 0 and 1'],
      ['একটি ছক্কা: ৬টি ফল; দুটি ছক্কা: ৩৬টি; n টি মুদ্রা: ২ⁿটি', 'One die: 6 outcomes; two dice: 36; n coins: 2ⁿ'],
      ['অন্তত একটি = ১ − একটিও না', 'At least one = 1 − none'],
      ['তাসে ৫২টি কার্ড: ৪ রং × ১৩; প্রতিটি রঙে ৩টি ছবির কার্ড', 'A deck has 52 cards: 4 suits × 13; 3 face cards in each suit']], gen(c) {
      const k = c.int(0, 3);
      if (k === 0) { const s = c.int(2, 12), ways = 6 - Math.abs(7 - s);
        return { q: c.t(`দুটি ছক্কা একসঙ্গে নিক্ষেপ করলে যোগফল ${c.n(s)} হওয়ার সম্ভাবনা কত?`, `Two dice are thrown. What is the probability that the total is ${c.n(s)}?`), ...options(c, c.frac(ways, 36), [c.frac(1, 6), c.frac(ways, 12), c.frac(ways + 1, 36), c.frac(1, 36)]), s: [c.t(`মোট ফল ৩৬টি; যোগফল ${c.n(s)} হয় ${c.n(ways)} ভাবে`, `36 outcomes in all; the total ${c.n(s)} comes up ${c.n(ways)} ways`), `${c.n(ways)}/36 = ${c.frac(ways, 36)}`] }; }
      if (k === 1) { const n = c.int(2, 4), a = c.frac(2 ** n - 1, 2 ** n);
        return { q: c.t(`${c.n(n)}টি মুদ্রা একসঙ্গে নিক্ষেপ করলে অন্তত একটি হেড পড়ার সম্ভাবনা কত?`, `${c.n(n)} coins are tossed. What is the probability of at least one head?`), ...options(c, a, [c.frac(1, 2 ** n), c.frac(1, 2), c.frac(n, 2 ** n)]), s: [c.t(`মোট ফল ২^${c.n(n)} = ${c.n(2 ** n)}; একটিও হেড নয় ১ ভাবে`, `${c.n(2 ** n)} outcomes; no head in only 1`), `1 − 1/${c.n(2 ** n)} = ${a}`] }; }
      if (k === 2) { const r = c.int(2, 9), b = c.int(2, 9), g2 = c.int(0, 5), tot = r + b + g2;
        return { q: c.t(`একটি থলিতে ${c.n(r)}টি লাল, ${c.n(b)}টি নীল${g2 ? ` ও ${c.n(g2)}টি সবুজ` : ''} বল আছে। দৈবভাবে একটি তুললে সেটি লাল হওয়ার সম্ভাবনা কত?`, `A bag has ${c.n(r)} red, ${c.n(b)} blue${g2 ? ` and ${c.n(g2)} green` : ''} balls. One is drawn at random. What is the probability it is red?`), ...options(c, c.frac(r, tot), [c.frac(r, b), c.frac(b, tot), c.frac(1, 2), c.frac(1, r)]), s: [`${c.n(r)} ÷ ${c.n(tot)} = ${c.frac(r, tot)}`] }; }
      const [q, f] = c.pick([[['একটি টেক্কা', 'an ace'], 4], [['একটি রাজা (King)', 'a king'], 4], [['হরতনের একটি কার্ড', 'a heart'], 13], [['একটি লাল কার্ড', 'a red card'], 26], [['একটি ছবির কার্ড (J, Q, K)', 'a face card (J, Q, K)'], 12], [['লাল রঙের একটি রাজা', 'a red king'], 2]]);
      return { q: c.t(`৫২টি তাসের প্যাকেট থেকে দৈবভাবে একটি তাস টানলে সেটি ${q[0]} হওয়ার সম্ভাবনা কত?`, `A card is drawn from a pack of 52. What is the probability it is ${q[1]}?`), ...options(c, c.frac(f, 52), [c.frac(1, 52), c.frac(f, 13), c.frac(1, 4), c.frac(1, 2)]), s: [`${c.n(f)} ÷ 52 = ${c.frac(f, 52)}`] };
    } },
    { id: 'stats', g: 'm', t: ['গড়, মধ্যক ও প্রচুরক', 'Mean, median and mode'], notes: [
      ['মধ্যক: ছোট থেকে বড় সাজাও; বিজোড় সংখ্যক হলে মাঝেরটি, জোড় হলে মাঝের দুটির গড়', 'Median: sort first; the middle value, or the mean of the middle two'],
      ['প্রচুরক: যে মান সবচেয়ে বেশিবার আছে', 'Mode: the value that appears most often'],
      ['পরিসর = সর্বোচ্চ − সর্বনিম্ন', 'Range = largest − smallest']], gen(c) {
      const k = c.int(0, 2), n = c.pick([5, 7, 6, 8]), xs = Array.from({ length: n }, () => c.int(3, 40));
      if (k === 2) xs[c.int(0, n - 1)] = xs[0];
      const sorted = [...xs].sort((a, b) => a - b), med = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2, mean = round2(xs.reduce((a, b) => a + b, 0) / n);
      if (k === 0) return { q: c.t(`${xs.map(c.n).join(', ')} সংখ্যাগুলোর মধ্যক কত?`, `What is the median of ${xs.map(c.n).join(', ')}?`), ...options(c, med, [xs[Math.floor(n / 2)], mean, sorted[Math.floor(n / 2)] + 1]), s: [c.t(`সাজালে: ${sorted.map(c.n).join(', ')}`, `Sorted: ${sorted.map(c.n).join(', ')}`), c.t(`মধ্যক = ${c.n(med)}`, `Median = ${c.n(med)}`)] };
      if (k === 1) return { q: c.t(`${xs.map(c.n).join(', ')} সংখ্যাগুলোর গড় কত?`, `What is the mean of ${xs.map(c.n).join(', ')}?`), ...options(c, mean, [med, round2(mean + 1), round2(xs.reduce((a, b) => a + b, 0) / (n - 1))]), s: [c.t(`যোগফল = ${c.n(xs.reduce((a, b) => a + b, 0))}`, `Total = ${c.n(xs.reduce((a, b) => a + b, 0))}`), `${c.n(xs.reduce((a, b) => a + b, 0))} ÷ ${c.n(n)} = ${c.n(mean)}`] };
      const counts = {}; for (const x of xs) counts[x] = (counts[x] || 0) + 1; const top = Math.max(...Object.values(counts)), modes = Object.keys(counts).filter(k2 => counts[k2] === top).map(Number);
      if (modes.length > 1) { const range = sorted[n - 1] - sorted[0]; return { q: c.t(`${xs.map(c.n).join(', ')} সংখ্যাগুলোর পরিসর কত?`, `What is the range of ${xs.map(c.n).join(', ')}?`), ...options(c, range, [sorted[n - 1], range + 1, med]), s: [`${c.n(sorted[n - 1])} − ${c.n(sorted[0])} = ${c.n(range)}`] }; }
      return { q: c.t(`${xs.map(c.n).join(', ')} সংখ্যাগুলোর প্রচুরক কত?`, `What is the mode of ${xs.map(c.n).join(', ')}?`), ...options(c, modes[0], [med, sorted[n - 1], sorted[0]]), s: [c.t(`${c.n(modes[0])} আছে ${c.n(top)} বার, অন্য কোনোটি এত বার নেই`, `${c.n(modes[0])} appears ${c.n(top)} times, more than any other`)] };
    } },
    // ---------- mental ability ----------
    { id: 'numseries', g: 'a', t: ['সংখ্যার ধারা', 'Number series'], notes: [
      ['আগে পাশাপাশি পদের পার্থক্য দেখো; পার্থক্যও না মিললে পার্থক্যের পার্থক্য দেখো', 'Look at the gaps first; if they do not fit, look at the gaps between gaps'],
      ['গুণ বা ভাগ: ×২, ×৩, ÷২; বর্গ ও ঘন: ১, ৪, ৯, ১৬; ১, ৮, ২৭', 'Multiplying or dividing: ×2, ×3, ÷2; squares and cubes: 1, 4, 9, 16; 1, 8, 27'],
      ['দুটি ধারা মিশে থাকতে পারে: বিজোড় স্থানের পদ আর জোড় স্থানের পদ আলাদা দেখো', 'Two series may be woven together: check odd and even places separately'],
      ['মৌলিক সংখ্যা: ২, ৩, ৫, ৭, ১১, ১৩, ১৭, ১৯, ২৩, ২৯', 'Primes: 2, 3, 5, 7, 11, 13, 17, 19, 23, 29']], gen(c) {
      const k = c.int(0, 7); let xs, a, why;
      if (k === 0) { const s = c.int(1, 20), d = c.int(3, 13); xs = [0, 1, 2, 3, 4].map(i => s + i * d); a = s + 5 * d; why = c.t(`প্রতিবার +${c.n(d)}`, `Add ${c.n(d)} each time`); }
      else if (k === 1) { const s = c.int(1, 5), r = c.pick([2, 3]); xs = [0, 1, 2, 3, 4].map(i => s * r ** i); a = s * r ** 5; why = c.t(`প্রতিবার ×${c.n(r)}`, `Multiply by ${c.n(r)} each time`); }
      else if (k === 2) { const s = c.int(1, 6), add = c.r() < .5 ? 1 : 0; xs = [0, 1, 2, 3, 4].map(i => (s + i) ** 2 + add); a = (s + 5) ** 2 + add; why = c.t(`বর্গ সংখ্যা${add ? ' + ১' : ''}: ${c.n(s)}², ${c.n(s + 1)}², …`, `Squares${add ? ' + 1' : ''}: ${c.n(s)}², ${c.n(s + 1)}², …`); }
      else if (k === 3) { const s = c.int(1, 10), d = c.int(1, 4); xs = [s]; for (let i = 1; i < 5; i++) xs.push(xs[i - 1] + d * i); a = xs[4] + d * 5; why = c.t(`পার্থক্য বাড়ছে: +${c.n(d)}, +${c.n(2 * d)}, +${c.n(3 * d)}, …`, `The gap grows: +${c.n(d)}, +${c.n(2 * d)}, +${c.n(3 * d)}, …`); }
      else if (k === 4) { const p = c.int(1, 4), q = c.int(1, 5); xs = [p, q]; for (let i = 2; i < 5; i++) xs.push(xs[i - 1] + xs[i - 2]); a = xs[3] + xs[4]; why = c.t('আগের দুটি পদের যোগফল', 'Each term is the sum of the two before'); }
      else if (k === 5) { const s = c.int(2, 6), m = c.pick([2, 3]), d = c.int(1, 4); xs = [s]; for (let i = 1; i < 5; i++) xs.push(i % 2 ? xs[i - 1] * m : xs[i - 1] + d); a = xs[4] * m; why = c.t(`পালাক্রমে ×${c.n(m)} ও +${c.n(d)}`, `Alternately ×${c.n(m)} and +${c.n(d)}`); }
      else if (k === 6) { const pr = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41], i = c.int(0, 7); xs = pr.slice(i, i + 5); a = pr[i + 5]; why = c.t('পরপর মৌলিক সংখ্যা', 'Consecutive primes'); }
      else { const s = c.int(1, 4); xs = [0, 1, 2, 3, 4].map(i => (s + i) ** 3); a = (s + 5) ** 3; why = c.t('ঘন সংখ্যা', 'Cubes'); }
      return { q: c.t(`${xs.map(c.n).join(', ')}, ? প্রশ্নবোধক স্থানে কোন সংখ্যা বসবে?`, `${xs.map(c.n).join(', ')}, ? What comes next?`), ...options(c, a, [a + 1, a - (xs[4] - xs[3]), xs[4] * 2, a + 2]), s: [why, c.t(`পরের পদ = ${c.n(a)}`, `Next term = ${c.n(a)}`)] };
    } },
    { id: 'coding', g: 'a', t: ['বর্ণের ধারা ও সংকেত', 'Letter series and coding'], notes: [
      ['অক্ষরের অবস্থান মুখস্থ রাখো: A১ E৫ J১০ O১৫ T২০ Y২৫ (EJOTY)', 'Learn the positions: A1 E5 J10 O15 T20 Y25 (EJOTY)'],
      ['উল্টো অবস্থান = ২৭ − অবস্থান (A ↔ Z, B ↔ Y)', 'Reverse position = 27 − position (A ↔ Z, B ↔ Y)'],
      ['সংকেতে প্রতিটি অক্ষর কত ঘর সরেছে তা দেখো; সব অক্ষরে একই সরণ হলে নিয়ম পেয়ে গেছ', 'In a code, see how far each letter moved; if all move the same, you have the rule']], gen(c) {
      const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', k = c.int(0, 2);
      if (k === 0) { const d = c.int(2, 5), s = c.int(0, 25 - 5 * d), xs = [0, 1, 2, 3].map(i => A[s + i * d]), a = A[s + 4 * d];
        return { q: c.t(`${xs.join(', ')}, ? পরের অক্ষর কোনটি?`, `${xs.join(', ')}, ? Which letter comes next?`), ...options(c, a, [A[s + 4 * d - 1], A[Math.min(25, s + 4 * d + 1)], A[s + 3 * d + 1]]), s: [c.t(`প্রতিবার ${c.n(d)} ঘর সামনে`, `${c.n(d)} letters forward each time`)] }; }
      const words = ['CAT', 'DOG', 'BOOK', 'PEN', 'TREE', 'FISH', 'LAMP', 'RICE', 'GOLD', 'MILK', 'BOAT', 'RAIN'];
      if (k === 1) { const d = c.pick([1, 2, 3, -1]), [w1, w2] = [c.pick(words), c.pick(words)], shift = w => w.split('').map(ch => A[(A.indexOf(ch) + d + 26) % 26]).join(''), w2b = w2 === w1 ? words[(words.indexOf(w1) + 1) % words.length] : w2;
        return { q: c.t(`কোনো সংকেতে ${w1} কে ${shift(w1)} লেখা হলে ${w2b} কে কী লেখা হবে?`, `In a code ${w1} is written ${shift(w1)}. How is ${w2b} written?`), ...options(c, shift(w2b), [w2b.split('').map(ch => A[(A.indexOf(ch) - d + 26) % 26]).join(''), shift(w2b).split('').reverse().join(''), w2b.split('').map(ch => A[(A.indexOf(ch) + d + 1 + 26) % 26]).join('')]), s: [c.t(`প্রতিটি অক্ষর ${c.n(Math.abs(d))} ঘর ${d > 0 ? 'সামনে' : 'পেছনে'}`, `Each letter moves ${c.n(Math.abs(d))} ${d > 0 ? 'forward' : 'back'}`), `${w2b} → ${shift(w2b)}`] }; }
      const w = c.pick(words), val = w.split('').reduce((s, ch) => s + A.indexOf(ch) + 1, 0);
      return { q: c.t(`A = ১, B = ২, … Z = ২৬ হলে ${w} শব্দের অক্ষরগুলোর মানের যোগফল কত?`, `If A = 1, B = 2, … Z = 26, what do the letters of ${w} add up to?`), ...options(c, val, [val + 1, val - 2, w.split('').reduce((s, ch) => s + 27 - (A.indexOf(ch) + 1), 0)]), s: [w.split('').map(ch => `${ch}=${c.n(A.indexOf(ch) + 1)}`).join(' + ') + ` = ${c.n(val)}`] };
    } },
    { id: 'clock', g: 'a', t: ['ঘড়ি ও ক্যালেন্ডার', 'Clocks and calendars'], notes: [
      ['ঘণ্টা ও মিনিটের কাঁটার কোণ = |৩০H − ৫.৫M|; ১৮০-র বেশি হলে ৩৬০ থেকে বাদ দাও', 'Angle between the hands = |30H − 5.5M|; if over 180, take it from 360'],
      ['মিনিটের কাঁটা মিনিটে ৬°, ঘণ্টার কাঁটা মিনিটে ০.৫° ঘোরে', 'The minute hand turns 6° a minute, the hour hand 0.5°'],
      ['N দিন পরের বার: N ÷ ৭-এর ভাগশেষ যত, তত দিন সামনে', 'The weekday N days later: move forward by the remainder of N ÷ 7'],
      ['অধিবর্ষ ৪ দিয়ে বিভাজ্য; শতাব্দী হলে ৪০০ দিয়ে বিভাজ্য হতে হবে (২০০০ অধিবর্ষ, ১৯০০ নয়)', 'Leap years divide by 4; century years must divide by 400 (2000 was, 1900 was not)']], gen(c) {
      if (c.r() < .5) { const H = c.int(1, 12), M = c.pick([0, 10, 15, 20, 25, 30, 40, 45, 50]), raw = Math.abs(30 * (H % 12) - 5.5 * M), a = raw > 180 ? 360 - raw : raw;
        return { q: c.t(`ঘড়িতে যখন ${c.n(H)}টা ${c.n(M)} মিনিট, তখন ঘণ্টা ও মিনিটের কাঁটার মধ্যে কোণ কত ডিগ্রি?`, `At ${c.n(H)}:${c.n(String(M).padStart(2, '0'))}, what is the angle between the hour and minute hands?`), ...options(c, a, [Math.abs(30 * (H % 12) - 6 * M) % 360 > 180 ? 360 - Math.abs(30 * (H % 12) - 6 * M) % 360 : Math.abs(30 * (H % 12) - 6 * M) % 360, 360 - a, a + 15]), s: [`|30 × ${c.n(H % 12)} − 5.5 × ${c.n(M)}| = ${c.n(raw)}°`].concat(raw > 180 ? [c.t(`১৮০-র বেশি, তাই ৩৬০ − ${c.n(raw)} = ${c.n(a)}°`, `Over 180, so 360 − ${c.n(raw)} = ${c.n(a)}°`)] : []) }; }
      const y = c.int(2024, 2028), m1 = c.int(0, 11), d1 = c.int(1, 28), gap = c.int(20, 300), t1 = Date.UTC(y, m1, d1), t2 = t1 + gap * 86400000, w1 = new Date(t1).getUTCDay(), w2 = new Date(t2).getUTCDay(), d2 = new Date(t2);
      return { q: c.t(`${c.n(d1)} ${months[m1][0]} ${c.n(y)} যদি ${days[w1][0]} হয়, তবে ${c.n(gap)} দিন পরে কোন বার?`, `If ${c.n(d1)} ${months[m1][1]} ${c.n(y)} is a ${days[w1][1]}, what day is it ${c.n(gap)} days later?`), ...options(c, c.t(days[w2][0], days[w2][1]), [1, 2, 6].map(x => c.t(days[(w2 + x) % 7][0], days[(w2 + x) % 7][1]))), s: [c.t(`${c.n(gap)} ÷ ৭ = ${c.n(Math.floor(gap / 7))} সপ্তাহ, ভাগশেষ ${c.n(gap % 7)}`, `${c.n(gap)} ÷ 7 = ${c.n(Math.floor(gap / 7))} weeks, remainder ${c.n(gap % 7)}`), c.t(`${days[w1][0]} থেকে ${c.n(gap % 7)} দিন সামনে: ${days[w2][0]} (${c.n(d2.getUTCDate())} ${months[d2.getUTCMonth()][0]})`, `${c.n(gap % 7)} days on from ${days[w1][1]}: ${days[w2][1]} (${c.n(d2.getUTCDate())} ${months[d2.getUTCMonth()][1]})`)] };
    } },
    { id: 'direction', g: 'a', t: ['দিক নির্ণয়', 'Directions'], notes: [
      ['উত্তরমুখী অবস্থায় ডানে পূর্ব, বামে পশ্চিম; প্রতিবার ডানে ঘুরলে দিক ঘড়ির কাঁটার দিকে এক ধাপ সরে', 'Facing north, east is on the right; each right turn moves you one step clockwise'],
      ['শুরু থেকে দূরত্ব: পূর্ব-পশ্চিমের মোট সরণ ও উত্তর-দক্ষিণের মোট সরণ দিয়ে পিথাগোরাস', 'Distance from the start: Pythagoras on the net east-west and net north-south moves'],
      ['সকালে সূর্য পূর্বে, তাই ছায়া পশ্চিমে; বিকেলে ছায়া পূর্বে', 'In the morning the sun is in the east and shadows point west; in the afternoon they point east']], gen(c) {
      if (c.r() < .5) { const start = c.int(0, 3), turns = Array.from({ length: c.int(2, 4) }, () => c.pick([1, -1, 2])), end = (start + turns.reduce((a, b) => a + b, 0) + 40) % 4, word = t => t === 1 ? c.t('ডানে', 'right') : t === -1 ? c.t('বামে', 'left') : c.t('পেছনে', 'about');
        return { q: c.t(`একজন ${dirs[start][0]} দিকে মুখ করে দাঁড়িয়ে পরপর ${turns.map(word).join(', ')} ঘুরল। এখন সে কোন দিকে মুখ করে আছে?`, `Someone facing ${dirs[start][1]} turns ${turns.map(word).join(', then ')}. Which way are they facing now?`), ...options(c, c.t(dirs[end][0], dirs[end][1]), [1, 2, 3].map(x => c.t(dirs[(end + x) % 4][0], dirs[(end + x) % 4][1]))), s: (() => { let cur = start; return turns.map(tn => { cur = (cur + tn + 40) % 4; return `${word(tn)} → ${c.t(dirs[cur][0], dirs[cur][1])}`; }); })() };
      }
      const [x, y, d] = c.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 6, 10], [12, 5, 13], [9, 12, 15]]), back = c.int(1, 5);
      return { q: c.t(`এক ব্যক্তি ${c.n(y + back)} কিমি উত্তরে, তারপর ${c.n(x)} কিমি পূর্বে, তারপর ${c.n(back)} কিমি দক্ষিণে গেল। শুরুর জায়গা থেকে সে কত দূরে?`, `Someone walks ${c.n(y + back)} km north, ${c.n(x)} km east, then ${c.n(back)} km south. How far are they from the start?`), ...options(c, d, [y + back + x - back, x + y, d + back]), s: [c.t(`উত্তরে মোট সরণ = ${c.n(y + back)} − ${c.n(back)} = ${c.n(y)}; পূর্বে ${c.n(x)}`, `Net north = ${c.n(y + back)} − ${c.n(back)} = ${c.n(y)}; east ${c.n(x)}`), `√(${c.n(x)}² + ${c.n(y)}²) = ${c.n(d)} ${c.t('কিমি', 'km')}`] };
    } },
    { id: 'verbal', g: 'a', t: ['যৌক্তিক বিচার ও সম্পর্ক', 'Verbal reasoning and analogies'], notes: [
      ['সিলোজিজম: বাক্যগুলোকে বৃত্ত (ভেন চিত্র) দিয়ে আঁকো; যে সিদ্ধান্ত সব আঁকায় সত্য, শুধু সেটিই ঠিক', 'Syllogisms: draw circles for each statement; only a conclusion true in every drawing follows'],
      ['সম্পর্ক (Analogy): প্রথম জোড়ার সম্পর্কটা বাক্যে বলো, তারপর দ্বিতীয় জোড়ায় বসাও', 'Analogies: say the first pair’s link as a sentence, then apply it to the second'],
      ['বেমানান খোঁজো: তিনটির মধ্যে মিল কী, সেটা আগে বের করো', 'Odd one out: find what three have in common first']], gen(c) {
      const it = c.pick(VERBAL);
      return { q: c.t(it[0], it[1]), ...options(c, c.t(it[2], it[3]), it[4].map(w => c.t(w[0], w[1]))), s: [c.t(it[5], it[6])] };
    } },
    { id: 'mechanical', g: 'a', t: ['যান্ত্রিক দক্ষতা', 'Mechanical reasoning'], notes: [
      ['পাশাপাশি দুটি গিয়ার উল্টো দিকে ঘোরে; সারিতে বিজোড়তম গিয়ার প্রথমটির দিকেই ঘোরে', 'Two meshed gears turn opposite ways; in a chain, odd-numbered gears turn like the first'],
      ['গিয়ারের দাঁত × ঘূর্ণন সমান থাকে: t₁ × r₁ = t₂ × r₂', 'Teeth × turns stays the same: t₁ × r₁ = t₂ × r₂'],
      ['লিভার: বল × বলবাহু = ভার × ভারবাহু', 'Lever: effort × effort arm = load × load arm'],
      ['বড় চাকা ধীরে ঘোরে কিন্তু বেশি দূর যায়; পুলি বাড়লে কম বলে বেশি ভার তোলা যায়', 'A big wheel turns slowly but covers more ground; more pulleys lift more load for less effort']], gen(c) {
      const k = c.int(0, 2);
      if (k === 0) { const n = c.int(3, 9), cw = c.r() < .5, same = n % 2 === 1, a = same === cw ? c.t('ঘড়ির কাঁটার দিকে', 'clockwise') : c.t('ঘড়ির কাঁটার উল্টো দিকে', 'anticlockwise');
        return { q: c.t(`একটি সারিতে ${c.n(n)}টি গিয়ার একটির সঙ্গে আরেকটি লাগানো। প্রথমটি ${cw ? 'ঘড়ির কাঁটার দিকে' : 'ঘড়ির কাঁটার উল্টো দিকে'} ঘুরলে শেষটি কোন দিকে ঘুরবে?`, `${c.n(n)} gears are meshed in a row. If the first turns ${cw ? 'clockwise' : 'anticlockwise'}, which way does the last turn?`), ...options(c, a, [same === cw ? c.t('ঘড়ির কাঁটার উল্টো দিকে', 'anticlockwise') : c.t('ঘড়ির কাঁটার দিকে', 'clockwise'), c.t('ঘুরবে না', 'it will not turn'), c.t('একবার এদিক, একবার ওদিক', 'back and forth')]), s: [c.t(`জোড় নম্বরের গিয়ার উল্টো দিকে, বিজোড় নম্বরের গিয়ার প্রথমটির দিকে; ${c.n(n)} ${same ? 'বিজোড়' : 'জোড়'}`, `Even-numbered gears turn the other way, odd ones like the first; ${c.n(n)} is ${same ? 'odd' : 'even'}`)] }; }
      if (k === 1) { const t1 = c.pick([20, 30, 40, 60]), t2 = c.pick([10, 15, 20, 30, 40].filter(x => x !== t1)), r1 = c.pick([30, 60, 90, 120]), a = t1 * r1 / t2;
        return { q: c.t(`${c.n(t1)} দাঁতের একটি গিয়ার মিনিটে ${c.n(r1)} বার ঘোরে। এর সঙ্গে লাগানো ${c.n(t2)} দাঁতের গিয়ার মিনিটে কতবার ঘুরবে?`, `A gear with ${c.n(t1)} teeth turns ${c.n(r1)} times a minute. How many times does a meshed ${c.n(t2)}-tooth gear turn?`), ...options(c, round2(a), [round2(t2 * r1 / t1), r1, r1 + t1 - t2]), s: [`${c.n(t1)} × ${c.n(r1)} = ${c.n(t2)} × r`, `r = ${c.n(t1 * r1)} ÷ ${c.n(t2)} = ${c.n(round2(a))}`] }; }
      const load = c.pick([100, 200, 300, 400, 600]), la = c.pick([1, 2, 3]), ea = c.pick([4, 5, 6, 8].filter(x => load * la % x === 0)) || 4, e = load * la / ea;
      return { q: c.t(`একটি লিভারে ${c.n(load)} নিউটন ভার আলম্ব থেকে ${c.n(la)} মিটার দূরে। আলম্বের অন্য পাশে ${c.n(ea)} মিটার দূরে কত বল দিলে ভার তোলা যাবে?`, `A load of ${c.n(load)} N sits ${c.n(la)} m from the fulcrum. What effort ${c.n(ea)} m away on the other side balances it?`), ...options(c, e, [load * ea / la, load / la, load - ea * 10]), s: [c.t('বল × বলবাহু = ভার × ভারবাহু', 'Effort × effort arm = load × load arm'), `E × ${c.n(ea)} = ${c.n(load)} × ${c.n(la)}, E = ${c.n(e)} N`] };
    } },
    { id: 'space', g: 'a', t: ['স্থানাঙ্ক সম্পর্ক', 'Space relations'], notes: [
      ['n × n × n ঘনকের সব তল রং করে ছোট ঘনকে কাটলে: ৩ তল রঙিন ৮টি, ২ তল ১২(n − ২)টি, ১ তল ৬(n − ২)²টি, কোনো তল নয় (n − ২)³টি', 'Paint an n × n × n cube and cut it: 8 with three faces painted, 12(n − 2) with two, 6(n − 2)² with one, (n − 2)³ with none'],
      ['সাধারণ ছক্কায় বিপরীত তলের যোগফল ৭ (১-৬, ২-৫, ৩-৪)', 'On a standard die, opposite faces add to 7 (1-6, 2-5, 3-4)'],
      ['ঘনকের তল ৬টি, ধার ১২টি, শীর্ষ ৮টি', 'A cube has 6 faces, 12 edges and 8 corners']], gen(c) {
      if (c.r() < .75) { const n = c.int(3, 6), k = c.int(0, 3), vals = [8, 12 * (n - 2), 6 * (n - 2) ** 2, (n - 2) ** 3], label = [['৩টি তল', 'three faces'], ['ঠিক ২টি তল', 'exactly two faces'], ['ঠিক ১টি তল', 'exactly one face'], ['কোনো তলই নয়', 'no face']][k];
        return { q: c.t(`${c.n(n)} সেমি ধারের একটি কাঠের ঘনকের সব তল রং করে ১ সেমি ধারের ছোট ঘনকে কাটা হলো। কয়টি ছোট ঘনকের ${label[0]} রঙিন?`, `A ${c.n(n)} cm wooden cube is painted on every face and cut into 1 cm cubes. How many small cubes have ${label[1]} painted?`), ...options(c, vals[k], vals.filter((_, i) => i !== k).concat([n ** 3])), s: [c.t(`মোট ছোট ঘনক ${c.n(n)}³ = ${c.n(n ** 3)}`, `${c.n(n)}³ = ${c.n(n ** 3)} small cubes`), [c.t('কোণের ৮টিতে ৩ তল', 'The 8 corners have three'), c.t(`ধারের মাঝের ঘনক: ১২ × (${c.n(n)} − ২) = ${c.n(vals[1])}`, `Edge cubes: 12 × (${c.n(n)} − 2) = ${c.n(vals[1])}`), c.t(`তলের মাঝের ঘনক: ৬ × (${c.n(n)} − ২)² = ${c.n(vals[2])}`, `Face centres: 6 × (${c.n(n)} − 2)² = ${c.n(vals[2])}`), c.t(`ভেতরের ঘনক: (${c.n(n)} − ২)³ = ${c.n(vals[3])}`, `Inside: (${c.n(n)} − 2)³ = ${c.n(vals[3])}`)][k]] }; }
      const f = c.int(1, 6);
      return { q: c.t(`একটি সাধারণ ছক্কার উপরের তলে ${c.n(f)} থাকলে নিচের তলে কত?`, `On a standard die, if ${c.n(f)} is on top, what is on the bottom?`), ...options(c, 7 - f, [1, 2, 3, 4, 5, 6].filter(x => x !== 7 - f && x !== f)), s: [c.t(`বিপরীত তলের যোগফল ৭: ৭ − ${c.n(f)} = ${c.n(7 - f)}`, `Opposite faces add to 7: 7 − ${c.n(f)} = ${c.n(7 - f)}`)] };
    } }
  ];
  // Hand-written reasoning items: [question bn, en, answer bn, en, [[wrong bn, en] × 3], why bn, en].
  const VERBAL = [
    ['সব গোলাপ ফুল। কিছু ফুল লাল। তাহলে নিশ্চিতভাবে কোনটি সত্য?', 'All roses are flowers. Some flowers are red. Which must be true?', 'কোনোটিই নিশ্চিত নয়', 'None of these is certain', [['কিছু গোলাপ লাল', 'Some roses are red'], ['সব গোলাপ লাল', 'All roses are red'], ['কোনো গোলাপ লাল নয়', 'No rose is red']], 'লাল ফুলগুলো গোলাপের বাইরেও থাকতে পারে, তাই গোলাপ লাল কি না নিশ্চিত বলা যায় না।', 'The red flowers may all lie outside the roses, so nothing about roses being red is certain.'],
    ['সব শিক্ষক শিক্ষিত। রহিম একজন শিক্ষক। তাহলে?', 'All teachers are educated. Rahim is a teacher. So?', 'রহিম শিক্ষিত', 'Rahim is educated', [['সব শিক্ষিত লোক শিক্ষক', 'All educated people are teachers'], ['রহিম শিক্ষিত নয়', 'Rahim is not educated'], ['কিছু বলা যায় না', 'Nothing follows']], 'শিক্ষকের বৃত্ত শিক্ষিতের বৃত্তের ভেতরে; রহিম শিক্ষকের বৃত্তে, তাই শিক্ষিতের বৃত্তেও।', 'The teachers’ circle sits inside the educated circle, and Rahim is in it.'],
    ['কোনো বিড়াল কুকুর নয়। সব কুকুর প্রাণী। তাহলে নিশ্চিতভাবে কোনটি সত্য?', 'No cat is a dog. All dogs are animals. Which must be true?', 'কিছু প্রাণী বিড়াল নয়', 'Some animals are not cats', [['কোনো বিড়াল প্রাণী নয়', 'No cat is an animal'], ['সব প্রাণী কুকুর', 'All animals are dogs'], ['সব বিড়াল প্রাণী', 'All cats are animals']], 'কুকুরেরা প্রাণী এবং তারা বিড়াল নয়; তাই অন্তত কিছু প্রাণী বিড়াল নয়। বিড়াল প্রাণী কি না তা এই দুই বাক্য থেকে বলা যায় না।', 'Dogs are animals and are not cats, so some animals are not cats. Whether cats are animals does not follow from these two lines.'],
    ['ডাক্তার : হাসপাতাল :: শিক্ষক : ?', 'Doctor : hospital :: teacher : ?', 'বিদ্যালয়', 'School', [['বই', 'Book'], ['ছাত্র', 'Student'], ['কলম', 'Pen']], 'ডাক্তার যেখানে কাজ করেন: হাসপাতাল; শিক্ষক যেখানে কাজ করেন: বিদ্যালয়।', 'Where each one works.'],
    ['পাখি : বাসা :: মৌমাছি : ?', 'Bird : nest :: bee : ?', 'মৌচাক', 'Hive', [['ফুল', 'Flower'], ['মধু', 'Honey'], ['গাছ', 'Tree']], 'যেখানে থাকে: পাখি বাসায়, মৌমাছি মৌচাকে।', 'Where each lives.'],
    ['চোখ : দেখা :: কান : ?', 'Eye : see :: ear : ?', 'শোনা', 'Hear', [['বলা', 'Speak'], ['গন্ধ', 'Smell'], ['মাথা', 'Head']], 'অঙ্গ ও তার কাজ।', 'An organ and what it does.'],
    ['কলম : লেখক :: তুলি : ?', 'Pen : writer :: brush : ?', 'চিত্রশিল্পী', 'Painter', [['রং', 'Paint'], ['ছবি', 'Picture'], ['কাগজ', 'Paper']], 'কাজের যন্ত্র ও যে ব্যবহার করে।', 'A tool and the person who uses it.'],
    ['বেমানানটি বেছে নাও: আম, কাঁঠাল, লিচু, আলু', 'Pick the odd one: mango, jackfruit, lychee, potato', 'আলু', 'Potato', [['আম', 'Mango'], ['কাঁঠাল', 'Jackfruit'], ['লিচু', 'Lychee']], 'আলু সবজি, বাকি তিনটি ফল।', 'Potato is a vegetable; the rest are fruits.'],
    ['বেমানানটি বেছে নাও: ২, ৩, ৫, ৯', 'Pick the odd one: 2, 3, 5, 9', '৯', '9', [['২', '2'], ['৩', '3'], ['৫', '5']], '৯ মৌলিক নয়, বাকিগুলো মৌলিক।', '9 is not prime; the rest are.'],
    ['বেমানানটি বেছে নাও: ঢাকা, চট্টগ্রাম, কলকাতা, খুলনা', 'Pick the odd one: Dhaka, Chattogram, Kolkata, Khulna', 'কলকাতা', 'Kolkata', [['ঢাকা', 'Dhaka'], ['চট্টগ্রাম', 'Chattogram'], ['খুলনা', 'Khulna']], 'কলকাতা ভারতে, বাকিগুলো বাংলাদেশে।', 'Kolkata is in India; the rest are in Bangladesh.'],
    ['বেমানানটি বেছে নাও: বর্গ, আয়ত, ত্রিভুজ, রম্বস', 'Pick the odd one: square, rectangle, triangle, rhombus', 'ত্রিভুজ', 'Triangle', [['বর্গ', 'Square'], ['আয়ত', 'Rectangle'], ['রম্বস', 'Rhombus']], 'ত্রিভুজের তিন বাহু, বাকিগুলো চতুর্ভুজ।', 'A triangle has three sides; the rest are quadrilaterals.'],
    ['ক, খ-এর চেয়ে লম্বা। খ, গ-এর চেয়ে লম্বা। কে সবচেয়ে খাটো?', 'A is taller than B. B is taller than C. Who is the shortest?', 'গ', 'C', [['ক', 'A'], ['খ', 'B'], ['বলা যায় না', 'Cannot tell']], 'ক > খ > গ, তাই গ সবচেয়ে খাটো।', 'A > B > C, so C is shortest.'],
    ['রহিম, করিমের বাবার একমাত্র ছেলে। রহিম করিমের কী হয়?', 'Rahim is the only son of Karim’s father. Who is Rahim to Karim?', 'রহিম ও করিম একই ব্যক্তি', 'Rahim is Karim himself', [['ভাই', 'Brother'], ['চাচা', 'Uncle'], ['বাবা', 'Father']], 'করিমও তার বাবার ছেলে; একমাত্র ছেলে হলে রহিম আর করিম একই মানুষ। (করিম ছেলে ধরে।)', 'Karim is his father’s son too; with only one son, Rahim and Karim are the same person (taking Karim as male).'],
    ['একটি ছবির দিকে দেখিয়ে সুমি বলল, “এর মা আমার মায়ের একমাত্র মেয়ে।” ছবিটি সুমির কে?', 'Pointing to a photo, Sumi says, “This person’s mother is my mother’s only daughter.” Who is in the photo?', 'সুমির সন্তান', 'Sumi’s child', [['সুমির বোন', 'Sumi’s sister'], ['সুমির মা', 'Sumi’s mother'], ['সুমির খালা', 'Sumi’s aunt']], 'মায়ের একমাত্র মেয়ে সুমি নিজে; সুমি যার মা, সে সুমির সন্তান।', 'Her mother’s only daughter is Sumi herself, so the person is Sumi’s child.'],
    ['কিছু ছাত্র খেলোয়াড়। সব খেলোয়াড় সুস্থ। তাহলে নিশ্চিতভাবে কোনটি সত্য?', 'Some students are players. All players are healthy. Which must be true?', 'কিছু ছাত্র সুস্থ', 'Some students are healthy', [['সব ছাত্র সুস্থ', 'All students are healthy'], ['সব সুস্থ লোক খেলোয়াড়', 'All healthy people are players'], ['কোনো ছাত্র সুস্থ নয়', 'No student is healthy']], 'যে ছাত্ররা খেলোয়াড়, তারা সুস্থ; তাই অন্তত কিছু ছাত্র সুস্থ।', 'The students who are players are healthy, so at least some students are.'],
    ['যদি বৃষ্টি হয়, মাঠ ভিজবে। মাঠ ভেজেনি। তাহলে?', 'If it rains, the field gets wet. The field is not wet. So?', 'বৃষ্টি হয়নি', 'It did not rain', [['বৃষ্টি হয়েছে', 'It rained'], ['মাঠ শুকনো থাকে না', 'The field is never dry'], ['কিছু বলা যায় না', 'Nothing follows']], 'বৃষ্টি হলে মাঠ ভিজতই; ভেজেনি, তাই বৃষ্টি হয়নি।', 'Rain would have wet it; it is dry, so there was no rain.'],
    ['যদি বৃষ্টি হয়, মাঠ ভিজবে। মাঠ ভেজা। তাহলে নিশ্চিতভাবে কোনটি সত্য?', 'If it rains, the field gets wet. The field is wet. Which must be true?', 'কিছুই নিশ্চিত নয়', 'Nothing is certain', [['বৃষ্টি হয়েছে', 'It rained'], ['বৃষ্টি হয়নি', 'It did not rain'], ['মাঠ সবসময় ভেজা', 'The field is always wet']], 'পানি দেওয়া বা অন্য কারণেও মাঠ ভিজতে পারে, তাই বৃষ্টি হয়েছে বলা যায় না।', 'Something else, like watering, could have wet it.'],
    ['সপ্তাহের যে দিনটি পরশুর আগের দিন, সেটি যদি শুক্রবার হয়, তবে আজ কী বার?', 'If the day before the day after tomorrow is Friday, what day is today?', 'বৃহস্পতিবার', 'Thursday', [['শুক্রবার', 'Friday'], ['বুধবার', 'Wednesday'], ['শনিবার', 'Saturday']], 'পরশুর আগের দিন মানে আগামীকাল; আগামীকাল শুক্রবার, তাই আজ বৃহস্পতিবার।', 'The day before the day after tomorrow is tomorrow; tomorrow is Friday, so today is Thursday.'],
    ['ঘড়ি : সময় :: থার্মোমিটার : ?', 'Clock : time :: thermometer : ?', 'তাপমাত্রা', 'Temperature', [['জ্বর', 'Fever'], ['পারদ', 'Mercury'], ['ডাক্তার', 'Doctor']], 'যন্ত্র ও যা মাপে।', 'An instrument and what it measures.'],
    ['বেমানানটি বেছে নাও: পদ্মা, মেঘনা, যমুনা, হিমালয়', 'Pick the odd one: Padma, Meghna, Jamuna, Himalaya', 'হিমালয়', 'Himalaya', [['পদ্মা', 'Padma'], ['মেঘনা', 'Meghna'], ['যমুনা', 'Jamuna']], 'হিমালয় পর্বত, বাকিগুলো নদী।', 'The Himalaya is a mountain range; the rest are rivers.'],
    ['৫ জন সারিতে দাঁড়িয়ে। রনি বাম দিক থেকে দ্বিতীয়। ডান দিক থেকে সে কততম?', 'Five people stand in a row. Roni is second from the left. What is his place from the right?', 'চতুর্থ', 'Fourth', [['তৃতীয়', 'Third'], ['দ্বিতীয়', 'Second'], ['পঞ্চম', 'Fifth']], 'ডান থেকে অবস্থান = মোট − বাম থেকে + ১ = ৫ − ২ + ১ = ৪।', 'From the right = total − from the left + 1 = 5 − 2 + 1 = 4.'],
    ['একটি সারিতে মিনা বাম থেকে ৭ম এবং ডান থেকে ১২তম। সারিতে মোট কতজন?', 'In a row, Mina is 7th from the left and 12th from the right. How many are in the row?', '১৮', '18', [['১৯', '19'], ['১৭', '17'], ['২০', '20']], 'মোট = বাম থেকে + ডান থেকে − ১ = ৭ + ১২ − ১ = ১৮।', 'Total = from the left + from the right − 1 = 7 + 12 − 1 = 18.']
  ];
  const BY = Object.fromEntries(T.map(t => [t.id, t]));
  const GROUPS = [['m', 'গাণিতিক যুক্তি', 'Mathematical reasoning'], ['a', 'মানসিক দক্ষতা', 'Mental ability']];

  // One question from a topic and seed, in the language now shown. Options are shuffled by the same seed.
  function build(topic, seed, en = isEn()) {
    // A seed whose wrong answers collide (fewer than three left) moves on to the next seed, the same way every time.
    let r, c, q;
    for (let k = 0; k < 30; k++) { r = rng(seed + k * 7919); c = context(r, en); q = BY[topic].gen(c); if (q.w.length >= 3 && new Set([q.a, ...q.w]).size === 4) break; }
    // Bangla text gets Bangla digits everywhere, including numbers written straight into a formula.
    if (!en) { const bn = s => String(s).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]).replace(/(^|[\s(])-(?=[০-৯])/g, '$1−'); q.q = bn(q.q); q.a = bn(q.a); q.w = q.w.map(bn); q.s = q.s.map(bn); }
    const opts = [q.a, ...q.w];
    for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    return { q: q.q, o: opts, a: opts.indexOf(q.a), s: q.s };
  }
  const newSeed = () => (Math.random() * 4294967295 >>> 0) || 7;

  // ---------- progress ----------
  let P = null;
  async function progress() { if (!P) { await refreshStores(['settings']); P = allSettings.find(x => x.id === REC) || { id: REC, topics: {}, wrong: [] }; P.topics ||= {}; P.wrong ||= []; } return P; }
  const score = id => { const x = P?.topics[id]; return x && x.n ? Math.round(x.ok / x.n * 100) : null; };

  // ---------- page ----------
  const S = { topic: '', mode: 'topic', cur: null, picked: null, done: 0, right: 0, notes: true };
  const here = () => currentPage === 'math';
  function nextQuestion() {
    let topic = S.topic, seed = newSeed();
    if (S.mode === 'mixed') topic = S.mixGroup ? T.filter(t => t.g === S.mixGroup)[Math.floor(Math.random() * T.filter(t => t.g === S.mixGroup).length)].id : T[Math.floor(Math.random() * T.length)].id;
    if (S.mode === 'wrong' && P.wrong.length) ({ topic, seed } = P.wrong[0]);
    S.cur = { topic, seed }; S.picked = null;
  }
  function list() {
    return GROUPS.map(([g, bn, en]) => `<h2>${L(bn, en)}</h2><div>${T.filter(t => t.g === g).map(t => { const s = score(t.id); return `<button type="button" data-mt="open" data-v="${t.id}" aria-current="${S.mode === 'topic' && S.topic === t.id}"><span>${L(...t.t)}</span>${s === null ? '' : `<i class="${s < 50 ? 'low' : s < 75 ? 'mid' : 'ok'}" aria-label="${L(`সঠিক ${num(s)}%`, `${s}% right`)}">${num(s)}%</i>`}</button>`; }).join('')}</div>`).join('');
  }
  function card() {
    if (!S.cur) nextQuestion();
    const q = build(S.cur.topic, S.cur.seed), t = BY[S.cur.topic], done = S.picked !== null, ok = S.picked === q.a, letters = isEn() ? 'ABCD' : 'কখগঘ';
    return `<section class="wd-sheet mt-q"><p class="mt-meta">${S.mode === 'topic' ? '' : `<b>${L(...t.t)}</b> · `}${L(`এই দফায় ${num(S.done)}টির ${num(S.right)}টি ঠিক`, `${S.right} of ${S.done} right this round`)}</p><h3>${h(q.q)}</h3>
      <div class="mt-opts" role="group">${q.o.map((o, i) => `<button type="button" data-mt="pick" data-v="${i}" ${done ? 'disabled' : ''} class="${done && i === q.a ? 'right' : done && i === S.picked ? 'wrong' : ''}"><b>${letters[i]}</b><span>${h(o)}</span></button>`).join('')}</div>
      ${done ? `<div class="mt-why ${ok ? 'ok' : 'no'}"><strong>${ok ? L('ঠিক হয়েছে।', 'Right.') : L(`হয়নি। উত্তর: ${q.o[q.a]}`, `Not quite. The answer is ${q.o[q.a]}.`)}</strong><h4>${L('ধাপে ধাপে', 'Step by step')}</h4><ol>${q.s.map(x => `<li>${h(x)}</li>`).join('')}</ol></div><div class="mt-go"><button class="btn btn-primary" type="button" data-mt="next">${S.mode === 'wrong' && !P.wrong.length ? L('ভুলগুলো শেষ', 'No mistakes left') : L('পরেরটা', 'Next')}</button>${S.mode === 'topic' ? '' : `<button class="btn btn-outline" type="button" data-mt="open" data-v="${S.cur.topic}">${L('এই টপিকের সূত্র দেখো', 'See this topic’s formulas')}</button>`}${window.ektuporiReport ? window.ektuporiReport.button(`math:${S.cur.topic}:${S.cur.seed}`, q.q, q.o, q.a, q.s.join(' → ')) : ''}</div>` : ''}</section>`;
  }
  function body() {
    if (S.mode !== 'topic') return `<header class="tp-head"><button class="tp-back" type="button" data-mt="back">${L('সব টপিক', 'All topics')}</button><h1>${S.mode === 'wrong' ? L('আগের ভুলগুলো আবার', 'Your mistakes again') : S.mixGroup ? L(...GROUPS.find(g => g[0] === S.mixGroup).slice(1)) + L(': সব মিলিয়ে', ': mixed') : L('সব টপিক মিলিয়ে', 'All topics mixed')}</h1></header>${S.mode === 'wrong' && !P.wrong.length && S.picked === null ? `<div class="wd-wait"><p>${L('জমে থাকা কোনো ভুল নেই। ভুল করলে সেই অঙ্ক এখানে জমা হবে, ঠিক না হওয়া পর্যন্ত থাকবে।', 'No mistakes saved. Questions you get wrong collect here until you get them right.')}</p></div>` : card()}`;
    if (!S.topic) {
      const tried = T.filter(x => P.topics[x.id]?.n), n = tried.reduce((s, x) => s + P.topics[x.id].n, 0), ok = tried.reduce((s, x) => s + P.topics[x.id].ok, 0), weak = tried.filter(x => score(x.id) < 60).sort((a, b) => score(a.id) - score(b.id)).slice(0, 4);
      return `<section class="wd-sheet mt-intro"><h2>${L('কোথা থেকে শুরু করবে', 'Where to start')}</h2><p>${L('বাম পাশ থেকে একটি টপিক বেছে নাও। আগে সূত্রগুলো পড়ো, তারপর অঙ্ক করো। প্রতিটি উত্তরের পর ধাপে ধাপে সমাধান দেখাবে।', 'Pick a topic. Read its formulas first, then practise. Every answer shows the working step by step.')}</p>
        <p>${L('৫০তম BCS থেকে প্রিলিমিনারিতে গাণিতিক যুক্তিতে ২০ নম্বর ও মানসিক দক্ষতায় ১৫ নম্বর (আগে দুটোতেই ১৫)।', 'From the 50th BCS the preliminary gives 20 marks to mathematical reasoning and 15 to mental ability (15 each before).')}</p>
        ${n ? `<p><b>${L(`এ পর্যন্ত ${num(n)}টি অঙ্কের ${num(ok)}টি ঠিক (${num(Math.round(ok / n * 100))}%)।`, `So far ${ok} of ${n} right (${Math.round(ok / n * 100)}%).`)}</b></p>` : ''}
        ${weak.length ? `<h3>${L('যেগুলোতে আরও অনুশীলন দরকার', 'Needs more practice')}</h3><div class="chips">${weak.map(x => `<button type="button" data-mt="open" data-v="${x.id}">${L(...x.t)} · ${num(score(x.id))}%</button>`).join('')}</div>` : ''}</section>`;
    }
    const t = BY[S.topic];
    return `<header class="tp-head"><button class="tp-back" type="button" data-mt="back">${L('সব টপিক', 'All topics')}</button><h1>${L(...t.t)}</h1></header>
      <section class="wd-sheet mt-notes"><h2>${L('সূত্র ও শর্টকাট', 'Formulas and shortcuts')}</h2><ul>${t.notes.map(n => `<li>${h(L(...n))}</li>`).join('')}</ul></section>${card()}`;
  }
  function render() {
    if (!here()) return; const c = document.getElementById('content');
    if (!P) { c.innerHTML = `<div class="wd"><div class="wd-wait">${L('খুলছে…', 'Opening…')}</div></div>`; return; }
    const w = P.wrong.length;
    c.innerHTML = `<div class="wd hs tp mt" data-preserve-language><div class="mt-top"><p>${L('অঙ্কগুলো প্রতিবার নতুন সংখ্যা দিয়ে তৈরি হয়, তাই যত খুশি অনুশীলন করা যায়। ভুল হলে সেই অঙ্ক “আগের ভুল” তালিকায় জমা থাকে।', 'Every question is made with new numbers, so you can practise as much as you like. Wrong answers are saved under “Your mistakes”.')}</p><div class="chips"><button type="button" data-mt="mix" data-v="">${L('সব মিলিয়ে', 'Everything mixed')}</button><button type="button" data-mt="mix" data-v="m">${L('শুধু গণিত', 'Maths only')}</button><button type="button" data-mt="mix" data-v="a">${L('শুধু মানসিক দক্ষতা', 'Mental ability only')}</button><button type="button" data-mt="wrong">${L(`আগের ভুল (${num(w)})`, `Your mistakes (${w})`)}</button></div></div>
      <div class="tp-split${S.topic || S.mode !== 'topic' ? ' open' : ''}"><nav aria-label="${L('টপিক', 'Topics')}">${list()}</nav><article>${body()}</article></div></div>`;
  }
  const stay = () => { const y = scrollY; render(); window.scrollTo(0, y); };
  const acts = {
    open(v) { Object.assign(S, { topic: v, mode: 'topic', cur: null, done: 0, right: 0 }); render(); window.scrollTo(0, 0); },
    back() { Object.assign(S, { topic: '', mode: 'topic', cur: null }); render(); window.scrollTo(0, 0); },
    mix(v) { Object.assign(S, { mode: 'mixed', mixGroup: v, cur: null, done: 0, right: 0 }); render(); window.scrollTo(0, 0); },
    wrong() { Object.assign(S, { mode: 'wrong', cur: null, done: 0, right: 0 }); if (!P.wrong.length) S.cur = { topic: T[0].id, seed: 1 }; render(); window.scrollTo(0, 0); },
    async pick(v) {
      if (S.picked !== null) return; const q = build(S.cur.topic, S.cur.seed), ok = +v === q.a; S.picked = +v; S.done++; if (ok) S.right++;
      const x = P.topics[S.cur.topic] ||= { n: 0, ok: 0 }; x.n++; if (ok) x.ok++; x.last = Date.now();
      const key = w => w.topic === S.cur.topic && w.seed === S.cur.seed;
      if (ok) P.wrong = P.wrong.filter(w => !key(w)); else if (!P.wrong.some(key)) P.wrong.push({ ...S.cur, at: Date.now() });
      if (S.mode === 'wrong' && !ok) P.wrong = [...P.wrong.filter(w => !key(w)), { ...S.cur, at: Date.now() }];
      P.wrong = P.wrong.slice(-150); await put('settings', P); stay();
    },
    next() { if (S.mode === 'wrong' && !P.wrong.length) { S.cur = null; S.picked = null; return stay(); } nextQuestion(); stay(); document.querySelector('.mt-q h3')?.scrollIntoView({ block: 'center' }); }
  };
  document.addEventListener('click', e => { const el = e.target.closest?.('[data-mt]'); if (el && acts[el.dataset.mt]) acts[el.dataset.mt](el.dataset.v); });
  document.addEventListener('keydown', e => { if (!here() || e.target.matches('input,textarea,select') || e.ctrlKey || e.metaKey || e.altKey) return; const i = '1234'.indexOf(e.key); if (i >= 0 && S.cur && S.picked === null && document.querySelector('.mt-opts')) { e.preventDefault(); acts.pick(i); } else if (e.key === 'Enter' && S.picked !== null && document.querySelector('[data-mt=next]')) { e.preventDefault(); acts.next(); } });
  window.addEventListener('ektupori:languagechange', () => { if (here()) render(); });

  // For the model test: a ready question in the test's format [text, options, answer, subject, explanation].
  window.ektuporiMath = {
    topics: T.map(t => ({ id: t.id, g: t.g, t: t.t })),
    build,
    mcq(group, sub) { const pool = T.filter(t => t.g === group), t = pool[Math.floor(Math.random() * pool.length)], q = build(t.id, newSeed()); return [q.q, q.o, q.a, sub, q.s.join(' → ')]; }
  };
  titles.math = ['গণিত ও মানসিক দক্ষতা', ''];
  const previousRender = renderPage;
  renderPage = async function () { if (!here()) return previousRender(); render(); await progress(); render(); };
  window.addEventListener('ektupori:synced', () => { if (S.picked === null && S.cur) return; P = null; if (here()) progress().then(render); });
})();
