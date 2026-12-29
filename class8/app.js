// Class 8 scholarship study pages. Everything a student does stays in this browser (localStorage);
// the Report page turns it into a short text to send to the teacher. No names or results leave the device by themselves.
(function () {
  'use strict';
  const KEY = 'ektupori-class8', SUB = window.C8, GEN = window.C8GEN, app = document.getElementById('app');
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const bn = v => String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Content marks: **bold** and {{top|bottom}} for a fraction.
  const md = v => esc(v).replace(/\{\{([^{}|]+)\|([^{}|]+)\}\}/g, '<span class="fr"><i>$1</i><i>$2</i></span>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  const plain = v => String(v).replace(/\{\{([^{}|]+)\|([^{}|]+)\}\}/g, '$1/$2').replace(/\*\*/g, '');
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pad = n => String(n).padStart(2, '0'), dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const shortDay = k => { const [, m, d] = k.split('-'); return bn(`${+d}/${+m}`); };
  const DAYS = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];

  // ---------- saved data ----------
  let D = { cur: null, p: {} };
  try { const saved = JSON.parse(localStorage.getItem(KEY)); if (saved && saved.p) D = saved; } catch { /* private mode: works for this visit only */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { /* storage blocked or full */ } };
  const me = () => D.p[D.cur];
  const today = () => { const l = me().log; return l[dayKey()] ||= { q: 0, r: 0, w: 0, done: [] }; };
  const newStudent = (name, focus) => { const id = 's' + Date.now(); D.p[id] = { name, focus, read: {}, best: {}, wrong: {}, speed: [], words: 0, log: {} }; D.cur = id; save(); };

  // ---------- weekly plan: [task, minutes, link] by weekday, Sunday first ----------
  const FOCUS = {
    write: ['সৃজনশীল গোছানো ও গণিত', 'উত্তর গুছিয়ে লিখতে সমস্যা হয়, গণিত আরও শক্ত করতে চাই'],
    speed: ['ইংরেজি ও লেখার গতি', 'ইংরেজিতে দুর্বল, লেখা ধীর বা হাতের লেখা ভালো করতে চাই']
  };
  const T = { m: ['গণিত', '#math'], s: ['বিজ্ঞান', '#science'], e: ['ইংরেজি', '#english'], b: ['বাংলা', '#bangla'], g: ['বাংলাদেশ ও বিশ্বপরিচয়', '#bgs'] };
  const t = (k, min, note) => [T[k][0], min, note, T[k][1]];
  const CQ = ['একটি সৃজনশীল উত্তর', 25, 'ঘড়ি ধরে খাতায় লেখো', '#timer'], REST = ['ভুল সংশোধন', 30, 'ভুলের খাতার প্রশ্নগুলো আবার করো', '#mistakes'], TEST = ['সাপ্তাহিক টেস্ট', 60, 'স্যারের দেওয়া প্রশ্ন, খাতায়', '#timer'];
  const EN = ['ইংরেজি: ৫টি শব্দ + একটি নিয়ম', 25, 'আগে শব্দ, তারপর grammar', '#words'], HW = ['হাতের লেখা', 10, 'রুল টানা খাতায়, ধীরে ও স্পষ্ট', '#timer'];
  const PLAN = {
    write: [[t('m', 45), t('b', 45), CQ], [t('m', 40), t('e', 30, 'Writing: চিঠি, গল্প বা রচনা')], [t('g', 45), t('s', 40), CQ], [t('m', 40), t('b', 30, 'ব্যাকরণ')], [CQ, t('e', 30, 'Grammar')], [TEST, REST], [t('m', 40), t('s', 40)]],
    speed: [[EN, HW, t('s', 30), t('b', 30), t('m', 20)], [EN, HW, t('g', 30), t('m', 25)], [EN, HW, t('m', 30), t('s', 25), t('b', 25)], [EN, HW, t('b', 30), t('g', 25)], [EN, HW, ['আজকের ক্লাসের টপিক', 30, 'MCQ ও সংক্ষিপ্ত প্রশ্ন', '#subjects'], t('m', 25)], [TEST, REST], [EN, HW, t('m', 30), t('b', 25)]]
  };

  // ---------- drawings ----------
  const FIG = {
    pyth: ['<svg viewBox="0 0 520 250" role="img" aria-label="সমকোণী ত্রিভুজ"><path class="ln" d="M130 210H350V60Z"/><path class="hi" d="M130 210L350 60"/><path class="ln" d="M330 210v-20h20"/><text x="225" y="235">ভূমি a</text><text x="362" y="140">লম্ব b</text><text x="150" y="120">অতিভুজ c</text></svg>', '৯০° কোণের সামনের হলুদ বাহুটি অতিভুজ: c² = a² + b²'],
    circle: ['<svg viewBox="0 0 520 260" role="img" aria-label="বৃত্ত ও জ্যা"><circle class="ln" cx="230" cy="130" r="112"/><path class="hi" d="M140.4 197.2H319.6"/><path class="ln" d="M230 130V197.2M230 130L319.6 197.2M230 183h14v14"/><circle cx="230" cy="130" r="4" fill="currentColor"/><text x="212" y="120">O</text><text x="122" y="212">A</text><text x="326" y="212">B</text><text x="224" y="218">D</text><text x="282" y="155">r</text><text x="212" y="168">d</text></svg>', 'O কেন্দ্র, হলুদ রেখা AB জ্যা। লম্ব OD জ্যাকে সমান দুই ভাগ করে।'],
    quad: ['<svg viewBox="0 0 520 226" role="img" aria-label="চতুর্ভুজের প্রকার"><path class="ln" d="M20 90h90v-60H20z M165 90h90l25-60h-90z M385 20l45 40-45 40-45-40z M60 190h110l-25-60H85z M385 125l32 28-32 52-32-52z"/><path class="ln" d="M215 130h64v64h-64z"/><text x="45" y="112">আয়ত</text><text x="185" y="112">সামান্তরিক</text><text x="438" y="66">রম্বস</text><text x="65" y="217">ট্রাপিজিয়াম</text><text x="232" y="217">বর্গ</text><text x="426" y="165">ঘুড়ি</text></svg>', 'কোনটির বাহু সমান, কোনটির সমান্তরাল, মিলিয়ে দেখো।'],
    atom: ['<svg viewBox="0 0 520 250" role="img" aria-label="সোডিয়াম পরমাণু"><g transform="translate(190 125)"><circle class="ln" r="48"/><circle class="ln" r="80"/><circle class="ln" r="112"/><circle r="24" fill="var(--sun)"/><text x="-11" y="5" style="fill:#14241F">১১p</text><g fill="currentColor"><circle cx="48" r="6"/><circle cx="-48" r="6"/><circle cx="80" r="6"/><circle cx="-80" r="6"/><circle cy="80" r="6"/><circle cy="-80" r="6"/><circle cx="57" cy="57" r="6"/><circle cx="-57" cy="57" r="6"/><circle cx="57" cy="-57" r="6"/><circle cx="-57" cy="-57" r="6"/><circle cx="112" r="6"/></g></g><text x="325" y="95">সোডিয়াম (Na)</text><text x="325" y="122">২, ৮, ১</text><text x="325" y="149">শেষের ১টি ছাড়লে Na⁺</text></svg>', 'মাঝে নিউক্লিয়াস, চারদিকে কক্ষপথে ইলেকট্রন।'],
    circuit: ['<svg viewBox="0 0 520 220" role="img" aria-label="শ্রেণি ও সমান্তরাল বর্তনী"><path class="ln" d="M110 50H30v120h75M121 170h109V50h-28M138 50h36"/><circle class="ln" cx="124" cy="50" r="14"/><circle class="ln" cx="188" cy="50" r="14"/><path class="hi" d="M105 152v36M121 160v20"/><path class="ln" d="M376 50H300v120h75M391 170h109V50h-96M300 100h76M404 100h96"/><circle class="ln" cx="390" cy="50" r="14"/><circle class="ln" cx="390" cy="100" r="14"/><path class="hi" d="M375 152v36M391 160v20"/><text x="95" y="212">শ্রেণি</text><text x="350" y="212">সমান্তরাল</text></svg>', 'গোলগুলো বাল্ব, হলুদ দাগ ব্যাটারি। শ্রেণিতে পথ একটি, সমান্তরালে আলাদা আলাদা।'],
    light: ['<svg viewBox="0 0 520 250" role="img" aria-label="আলোর প্রতিসরণ"><path d="M20 125h480v115H20z" fill="var(--okbg)"/><path class="ln" d="M20 125h480"/><path class="ln" stroke-dasharray="6 6" d="M250 15v220"/><path class="hi" d="M130 25L250 125L305 235"/><text x="30" y="50">বায়ু (হালকা)</text><text x="30" y="225">কাচ (ঘন)</text><text x="258" y="35">অভিলম্ব</text><path class="ln" d="M212 93A50 50 0 0 1 250 75"/><text x="260" y="82">আপতন কোণ</text><text x="320" y="205">অভিলম্বের দিকে বাঁকল</text></svg>', 'হালকা থেকে ঘন মাধ্যমে গেলে আলো অভিলম্বের কাছে সরে আসে।']
  };

  // ---------- questions ----------
  const chKey = (s, i) => s.id + '-' + (i + 1);
  const fromStore = (s, i) => (s.ch[i].m || []).map((m, n) => ({ q: m[0], o: m[1], y: m[2], k: `${chKey(s, i)}-${n}` }));
  const fresh = names => { const x = GEN[names[Math.floor(Math.random() * names.length)]](); return { q: bn(x[0]), o: x[1].map(bn), y: bn(x[2]), k: 'g' + x[0] }; };
  function answered(item, right) {
    const p = me(), d = today(); d.q++; if (right) d.r++;
    if (!right) p.wrong[item.k] = { q: item.q, o: item.o, y: item.y, n: 0 };
    else if (p.wrong[item.k] && ++p.wrong[item.k].n >= 2) delete p.wrong[item.k];
    save();
  }
  // next(i) gives the i-th question or null; total is null for endless practice.
  function quiz(box, next, total, done) {
    let i = 0, right = 0, tried = 0;
    const show = () => {
      const item = next(i);
      if (!item) {
        box.innerHTML = `<h3>শেষ! ${bn(tried)}টির মধ্যে ${bn(right)}টি ঠিক।</h3><p class="lead">${right === tried ? 'খুব ভালো, সব ঠিক হয়েছে।' : 'যেগুলো ভুল হয়েছে, সেগুলো ভুলের খাতায় জমা আছে। কাল আবার করে দেখো।'}</p><div class="row"><button class="btn" data-again>আবার করো</button></div>`;
        $('[data-again]', box).onclick = () => { i = right = tried = 0; show(); }; done?.(right, tried); return;
      }
      const opts = shuffle(item.o.map((o, n) => ({ o, ok: n === 0 })));
      box.innerHTML = `<p class="small">${total ? `প্রশ্ন ${bn(i + 1)} / ${bn(total)}` : `এ পর্যন্ত ${bn(tried)}টি, ঠিক ${bn(right)}টি`}</p>${total ? `<div class="prog"><i style="width:${i / total * 100}%"></i></div>` : ''}<p class="q">${md(item.q)}</p><div class="opts">${opts.map((x, n) => `<button type="button" data-n="${n}">${md(x.o)}</button>`).join('')}</div><div aria-live="polite" data-out></div>`;
      $$('.opts button', box).forEach(b => b.onclick = () => {
        const ok = opts[+b.dataset.n].ok; tried++; if (ok) right++; answered(item, ok);
        $$('.opts button', box).forEach((x, n) => { x.disabled = true; if (opts[n].ok) x.classList.add('right'); }); if (!ok) b.classList.add('wrong');
        $('[data-out]', box).innerHTML = `<p class="why${ok ? '' : ' no'}"><b>${ok ? 'ঠিক হয়েছে।' : 'হয়নি। ঠিক উত্তর: ' + md(item.o[0]) + '।'}</b> ${md(item.y)}</p><div class="row"><button class="btn" data-next>পরের প্রশ্ন</button></div>`;
        const n = $('[data-next]', box); n.onclick = () => { i++; show(); }; n.focus({ preventScroll: true });
      });
    };
    show();
  }

  // ---------- pages ----------
  const progress = s => { const p = me(); return s.ch.filter((_, i) => p.read[chKey(s, i)]).length; };
  const book = s => `<a class="book" data-s="${s.id}" href="#${s.id}"><span class="plate"><b>${s.name}</b><span>${s.marks}</span></span><p>${s.about}</p><ul>${s.can.map(c => `<li>${c}</li>`).join('')}</ul><span class="go"><span>খুলে দেখো</span><span>${bn(progress(s))} / ${bn(s.ch.length)} অধ্যায় পড়া</span></span></a>`;

  function setup() {
    const others = Object.entries(D.p);
    app.innerHTML = `<h1>${others.length ? 'কে পড়ছ?' : 'শুরু করার আগে'}</h1><p class="lead">এখানে অষ্টম শ্রেণির বৃত্তির জন্য পড়া, অনুশীলন আর নিজের অগ্রগতি দেখা যায়। নাম ও ফলাফল শুধু এই ফোন বা কম্পিউটারে থাকে।</p>
      ${others.length ? `<div class="row">${others.map(([id, p]) => `<button class="btn alt" data-who="${id}">${esc(p.name)}</button>`).join('')}</div><section><h2>নতুন শিক্ষার্থী</h2>` : '<section>'}
      <form class="form" id="f"><label>তোমার নাম<input type="text" id="name" maxlength="30" required autocomplete="off"></label>
      <div><p>তোমার কোনটা বেশি দরকার?</p><div class="pick">${Object.entries(FOCUS).map(([k, v], i) => `<label><input type="radio" name="focus" value="${k}"${i ? '' : ' checked'}><span><b>${v[0]}</b><small>${v[1]}</small></span></label>`).join('')}</div></div>
      <div><button class="btn">শুরু করো</button></div></form></section>`;
    $$('[data-who]').forEach(b => b.onclick = () => { D.cur = b.dataset.who; save(); go('home'); });
    $('#f').onsubmit = e => { e.preventDefault(); const n = $('#name').value.trim(); if (n) { newStudent(n, $('[name=focus]:checked').value); go('home'); } };
  }

  function home() {
    const p = me(), now = new Date(), plan = PLAN[p.focus][now.getDay()], d = p.log[dayKey()] || { q: 0, r: 0, done: [] };
    let streak = 0; for (const x = new Date(); ; x.setDate(x.getDate() - 1)) { const l = p.log[dayKey(x)], active = l && (l.q || l.w || l.done.length); if (active) streak++; else if (dayKey(x) !== dayKey()) break; }
    app.innerHTML = `<h1>${esc(p.name)}, আজ ${DAYS[now.getDay()]}</h1><p class="lead">লক্ষ্য: ${FOCUS[p.focus][0]}। মোট ${bn(plan.reduce((a, x) => a + x[1], 0))} মিনিটের পড়া। একটা একটা করে শেষ করো।</p>
    <div class="today" style="margin-top:26px"><section><h2>আজকের পড়া</h2><ul class="tasks">${plan.map((x, i) => `<li><label><input type="checkbox" data-t="${i}"${d.done.includes(i) ? ' checked' : ''}><span>${x[0]}<small>${bn(x[1])} মিনিট${x[2] ? ' · ' + x[2] : ''}</small></span><a href="${x[3]}">খোলো</a></label></li>`).join('')}</ul></section>
    <section><h2>আমার হিসাব</h2><div class="nums"><div><b>${bn(streak)}</b><span>দিন টানা পড়া</span></div><div><b>${bn(d.r)} / ${bn(d.q)}</b><span>আজ ঠিক উত্তর</span></div><div><b>${bn(Object.keys(p.wrong).length)}</b><span>প্রশ্ন ভুলের খাতায়</span></div><div><b>${bn(Object.keys(p.read).length)}</b><span>অধ্যায় পড়া শেষ</span></div></div><div class="row"><a class="btn alt" href="#words">আজকের ৫টি শব্দ</a><button class="btn alt" id="switch">শিক্ষার্থী বদলাও</button></div></section></div>
    <section><h2>কোন বিষয়ে কী করা যায়</h2><div class="books">${SUB.map(book).join('')}</div></section>`;
    $$('[data-t]').forEach(c => c.onchange = () => { const l = today(), i = +c.dataset.t; l.done = c.checked ? [...new Set([...l.done, i])] : l.done.filter(x => x !== i); save(); });
    $('#switch').onclick = setup;
  }

  const subjects = () => { app.innerHTML = `<h1>সব বিষয়</h1><p class="lead">যে খাতাটা খুলবে, তার ভিতরে অধ্যায়গুলো পাবে। প্রতিটি খাতার গায়ে লেখা আছে সেখানে কী করা যায়।</p><section><div class="books">${SUB.map(book).join('')}</div></section>`; };

  function subject(s) {
    const p = me();
    app.innerHTML = `<div class="head" data-s="${s.id}"><h1>${s.name}</h1><p>${s.about}</p><p class="small">${s.marks}</p></div>
    <section><h2>এখানে যা করতে পারবে</h2><ul class="cans">${s.can.map(c => `<li>${c}</li>`).join('')}</ul>${s.words ? '<div class="row"><a class="btn" href="#words">আজকের ৫টি শব্দ</a></div>' : ''}</section>
    <section><h2>অধ্যায়</h2><div class="chs">${s.ch.map((c, i) => { const k = chKey(s, i), b = p.best[k]; return `<a href="#${k}"><i>${bn(i + 1)}</i><b>${c.t}</b><small>${p.read[k] ? '<span class="done">পড়া শেষ</span>' : 'পড়া বাকি'}${b ? `<br>MCQ ${bn(b[0])}/${bn(b[1])}` : ''}</small></a>`; }).join('')}</div></section>`;
  }

  function chapter(s, i) {
    const c = s.ch[i], k = chKey(s, i), p = me(), parts = [];
    const add = (id, name, html) => parts.push([id, name, html]);
    add('u', 'বুঝে নাও', `<ol class="points">${c.u.map(x => `<li><span>${md(x)}</span></li>`).join('')}</ol>${c.d ? `<figure>${FIG[c.d][0]}<figcaption>${FIG[c.d][1]}</figcaption></figure>` : ''}`);
    if (c.f) add('f', s.id === 'math' ? 'সূত্র' : 'মনে রাখো', `<dl class="facts">${c.f.map(x => `<dt>${md(x[0])}</dt><dd>${md(x[1])}</dd>`).join('')}</dl>`);
    if (c.ex) add('x', 'করা উদাহরণ', c.ex.map(x => `<details><summary>${md(x[0])}</summary><ol class="steps">${x[1].map(y => `<li>${md(y)}</li>`).join('')}</ol></details>`).join(''));
    if (c.w) add('w', 'লেখার কাঠামো', c.w.map((x, n) => `<details${n ? '' : ' open'}><summary>${md(x[0])}</summary><ol class="steps">${x[1].map(y => `<li>${md(y)}</li>`).join('')}</ol></details>`).join(''));
    if (c.s) add('s', 'সংক্ষিপ্ত প্রশ্ন', `<p class="lead" style="margin:0 0 6px">আগে নিজে মুখে বলো, তারপর খুলে মেলাও।</p>` + c.s.map(x => `<details><summary>${md(x[0])}</summary><p class="in">${md(x[1])}</p></details>`).join(''));
    if (c.cq) add('q', 'সৃজনশীল', `<p class="stem">${md(c.cq.s)}</p>${c.cq.q.map((q, n) => `<details><summary>${s.parts[n]}: ${md(q)}</summary><p class="in">${md(c.cq.a[n])}</p></details>`).join('')}<div class="row"><a class="btn alt" href="#timer">ঘড়ি ধরে খাতায় লেখো</a></div>`);
    if (c.tasks) add('t', 'খাতায় লেখো', `<ul class="points">${c.tasks.map(x => `<li>${md(x)}</li>`).join('')}</ul><div class="row"><a class="btn alt" href="#timer">ঘড়ি চালু করো</a></div>`);
    if (c.m) add('m', 'অনুশীলন', `${c.p ? `<p class="stem passage" lang="en">${md(c.p)}</p><br>` : ''}<div class="quiz" id="quiz"></div>${c.g ? '<h3 style="margin:30px 0 10px">নতুন অঙ্ক, যত ইচ্ছা</h3><div class="quiz" id="gen"></div>' : ''}`);
    app.innerHTML = `<div class="head" data-s="${s.id}"><p class="small" style="margin:0"><a href="#${s.id}">${s.name}</a> · অধ্যায় ${bn(i + 1)}</p><h1>${c.t}</h1></div>
      <div class="jump">${parts.map(x => `<button type="button" data-j="${x[0]}">${x[1]}</button>`).join('')}</div>
      ${parts.map(x => `<section id="p-${x[0]}"><h2>${x[1]}</h2>${x[2]}</section>`).join('')}
      <div class="row" style="margin-top:44px"><button class="btn" id="read">${p.read[k] ? 'পড়া শেষ (আবার বাকি করো)' : 'এই অধ্যায় পড়া শেষ'}</button>${s.ch[i + 1] ? `<a class="btn alt" href="#${s.id}-${i + 2}">পরের অধ্যায়: ${s.ch[i + 1].t}</a>` : ''}</div>`;
    $$('[data-j]').forEach(b => b.onclick = () => { const y = $('#p-' + b.dataset.j).getBoundingClientRect().top + scrollY - 84; scrollTo({ top: y, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); });
    $('#read').onclick = () => { if (p.read[k]) delete p.read[k]; else { p.read[k] = dayKey(); today(); } save(); $('#read').textContent = p.read[k] ? 'পড়া শেষ (আবার বাকি করো)' : 'এই অধ্যায় পড়া শেষ'; };
    if (c.m) { const list = fromStore(s, i); let order = shuffle(list); quiz($('#quiz'), n => { if (n === 0) order = shuffle(list); return order[n]; }, list.length, (r, all) => { if (!p.best[k] || r > p.best[k][0]) { p.best[k] = [r, all]; save(); } }); }
    if (c.g) quiz($('#gen'), () => fresh(c.g), null);
  }

  function mistakes() {
    const list = Object.entries(me().wrong).map(([k, w]) => ({ ...w, k }));
    app.innerHTML = `<h1>ভুলের খাতা</h1><p class="lead">যে প্রশ্ন ভুল হয়, তা এখানে নিজে থেকে জমা হয়। একই প্রশ্ন <b>দুবার ঠিক</b> করলে খাতা থেকে মুছে যাবে।</p><section>${list.length ? `<p style="margin-bottom:12px">এখন ${bn(list.length)}টি প্রশ্ন আছে।</p><div class="quiz" id="quiz"></div>` : '<p class="stem">এখন কোনো ভুল জমা নেই। কোনো অধ্যায়ের অনুশীলন করলে ভুলগুলো এখানে আসবে।</p><div class="row"><a class="btn" href="#subjects">অনুশীলন করতে যাও</a></div>'}</section>`;
    if (list.length) { const order = shuffle(list).slice(0, 20); quiz($('#quiz'), i => order[i], order.length); }
  }

  function words() {
    const s = SUB.find(x => x.words), sets = s.words.split('|').map(x => x.split(';').map(y => y.split('='))), p = me(), n = p.words % sets.length, set = sets[n], all = sets.flat();
    app.innerHTML = `<h1>আজকের ৫টি শব্দ</h1><p class="lead">জোরে পড়ো, অর্থ মনে করার চেষ্টা করো, তারপর চেপে মেলাও। প্রতিটি শব্দ দিয়ে খাতায় একটি ছোট বাক্য লেখো। (দল ${bn(n + 1)} / ${bn(sets.length)})</p>
      <section><ul class="words">${set.map(w => `<li><b lang="en">${w[0]}</b><button type="button" data-w="${esc(w[1])}">অর্থ দেখো</button></li>`).join('')}</ul></section>
      <section><h2>নিজেকে যাচাই করো</h2><div class="quiz" id="quiz"></div></section><div class="row"><button class="btn" id="nextset">শিখেছি, পরের ৫টি দাও</button></div>`;
    $$('[data-w]').forEach(b => b.onclick = () => { b.textContent = b.dataset.w; });
    const make = w => ({ q: `“${w[0]}” শব্দের অর্থ কী?`, o: [w[1], ...shuffle(all.filter(x => x[1] !== w[1])).slice(0, 3).map(x => x[1])], y: `${w[0]} = ${w[1]}`, k: 'w-' + w[0] });
    let order = shuffle(set); quiz($('#quiz'), i => { if (i === 0) order = shuffle(set); return order[i] && make(order[i]); }, set.length);
    $('#nextset').onclick = () => { p.words++; today(); save(); words(); scrollTo(0, 0); };
  }

  // ---------- writing clock (measured from the wall clock, so it stays right in a background tab) ----------
  let tick = 0; const stop = () => { clearInterval(tick); tick = 0; };
  function beep() { try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); o.frequency.value = 660; g.gain.value = .15; o.start(); o.stop(a.currentTime + .35); o.onended = () => a.close(); } catch { /* no sound */ } try { navigator.vibrate?.(250); } catch { /* not supported */ } }
  const mmss = s => bn(`${pad(Math.floor(s / 60))}:${pad(Math.floor(s % 60))}`);
  const PH = [['পয়েন্ট', 2], ['ক', 1], ['খ', 3], ['গ', 6], ['ঘ', 8]];
  function timer() {
    const p = me(), last = p.speed.slice(-8);
    app.innerHTML = `<h1>লেখার ঘড়ি</h1><p class="lead">উত্তর লিখবে খাতায়, এখানে শুধু সময় দেখবে। শুরুতে ৩০ মিনিট নাও, অভ্যাস হলে ২৫, শেষে ২০।</p>
    <div class="two"><section><h2>একটি সৃজনশীল উত্তর</h2><div class="row" style="margin:0 0 16px" id="lens">${[30, 25, 20].map((m, i) => `<button class="btn alt" data-m="${m}" aria-pressed="${!i}">${bn(m)} মিনিট</button>`).join('')}</div><div class="clock" id="c1">${mmss(1800)}</div><div class="phase">${PH.map(x => `<div>${x[0]}<br><span></span></div>`).join('')}</div><div class="row"><button class="btn" id="go1">শুরু</button></div></section>
    <section><h2>৫ মিনিটে কত শব্দ</h2><p class="small">চেনা একটি অনুচ্ছেদ দেখে লেখো। সময় শেষ হলে শব্দ গুনে বসাও। লেখা যেন পড়া যায়, গতির চেয়ে সেটা আগে।</p><div class="clock" id="c2" style="margin-top:14px">${mmss(300)}</div><div class="row"><button class="btn" id="go2">শুরু</button></div>
    <form class="form" id="sf"><label>কত শব্দ লিখলে?<input type="number" id="wc" min="1" max="400" inputmode="numeric" required></label><div><button class="btn alt">জমা রাখো</button></div></form>
    ${last.length ? `<h3 style="margin-top:26px">আগের ফল</h3><ul class="bars">${last.map(x => `<li><span>${shortDay(x[0])}</span><i style="width:${x[1] / Math.max(...last.map(y => y[1])) * 100}%"></i><b>${bn(x[1])} শব্দ</b></li>`).join('')}</ul>` : ''}</section></div>`;
    let len = 30; const cells = $$('.phase div');
    const label = () => cells.forEach((c, i) => { $('span', c).textContent = bn(String(+(PH[i][1] * len / 20).toFixed(1))) + ' মি.'; }); label();
    const run = (btn, clock, secs, each, end) => { if (tick) { stop(); timer(); return; } const from = Date.now(); btn.textContent = 'থামাও'; $$('#lens button, #go1, #go2').forEach(b => { if (b !== btn) b.disabled = true; });
      const step = () => { const gone = (Date.now() - from) / 1000; clock.textContent = mmss(Math.max(0, Math.ceil(secs - gone))); each?.(gone); if (gone >= secs) { stop(); beep(); btn.textContent = 'সময় শেষ'; btn.disabled = true; $$('#lens button, #go1, #go2').forEach(b => { if (b !== btn) b.disabled = false; }); end?.(); } }; tick = setInterval(step, 250); step(); };
    $$('[data-m]').forEach(b => b.onclick = () => { len = +b.dataset.m; $('#c1').textContent = mmss(len * 60); $$('[data-m]').forEach(x => x.setAttribute('aria-pressed', x === b)); label(); });
    let cur = -1;
    $('#go1').onclick = e => run(e.currentTarget, $('#c1'), len * 60, gone => { let a = 0, n = PH.findIndex(x => (a += x[1] * len * 3) > gone); if (n < 0) n = PH.length; if (n !== cur) { if (cur >= 0 && n < PH.length) beep(); cur = n; cells.forEach((c, i) => { c.className = i === n ? 'on' : i < n ? 'past' : ''; }); } }, () => { today().w++; save(); });
    $('#go2').onclick = e => run(e.currentTarget, $('#c2'), 300, null, () => $('#wc').focus());
    $('#sf').onsubmit = e => { e.preventDefault(); const n = +$('#wc').value; if (n > 0) { stop(); p.speed.push([dayKey(), n]); today(); save(); timer(); } };
  }

  function report() {
    const p = me(), days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return dayKey(d); }), sum = k => days.reduce((a, d) => a + (p.log[d]?.[k] || 0), 0);
    const q = sum('q'), r = sum('r'), active = days.filter(d => { const l = p.log[d]; return l && (l.q || l.w || l.done.length); }).length, tasks = days.reduce((a, d) => a + (p.log[d]?.done.length || 0), 0);
    const weak = {}; for (const k of Object.keys(p.wrong)) { const m = k.match(/^([a-z]+)-(\d+)-\d+$/), s = m && SUB.find(x => x.id === m[1]); const n = s ? `${s.name}: ${s.ch[m[2] - 1]?.t}` : k.startsWith('w-') ? 'ইংরেজি: শব্দার্থ' : 'গণিত: নতুন অঙ্ক'; weak[n] = (weak[n] || 0) + 1; }
    const top = Object.entries(weak).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const text = [`${p.name}: সাপ্তাহিক রিপোর্ট (${shortDay(days[0])} থেকে ${shortDay(days[6])})`, `পড়েছে: ৭ দিনের মধ্যে ${bn(active)} দিন`, `কাজ শেষ: ${bn(tasks)}টি`, `প্রশ্ন: ${bn(q)}টি, ঠিক ${bn(r)}টি${q ? ` (${bn(Math.round(r / q * 100))}%)` : ''}`, `ঘড়ি ধরে সৃজনশীল: ${bn(sum('w'))}টি`, ...(p.speed.length ? [`লেখার গতি: ৫ মিনিটে ${bn(p.speed.at(-1)[1])} শব্দ (শুরুতে ছিল ${bn(p.speed[0][1])})`] : []), `অধ্যায় পড়া: ${SUB.map(s => `${s.name} ${bn(progress(s))}/${bn(s.ch.length)}`).join(', ')}`, ...(top.length ? ['যেখানে বেশি ভুল:', ...top.map(x => `- ${x[0]} (${bn(x[1])}টি)`)] : [])].join('\n');
    const max = Math.max(1, ...days.map(d => p.log[d]?.q || 0));
    app.innerHTML = `<h1>রিপোর্ট</h1><p class="lead">সপ্তাহে একবার এটা স্যারকে পাঠাও। তুমি না পাঠালে কেউ এটা দেখতে পায় না।</p><div class="two"><section><h2>স্যারকে পাঠানোর লেখা</h2><pre id="txt"></pre><div class="row"><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(text)}">WhatsApp-এ পাঠাও</a><button class="btn alt" id="copy">লেখা কপি করো</button></div><p class="small" id="msg" aria-live="polite"></p></section><section><h2>গত ৭ দিনে কত প্রশ্ন</h2><ul class="bars">${days.map(d => `<li><span>${shortDay(d)}</span><i style="width:${(p.log[d]?.q || 0) / max * 100}%"></i><b>${bn(p.log[d]?.q || 0)}টি</b></li>`).join('')}</ul></section></div>`;
    $('#txt').textContent = text;
    $('#copy').onclick = async () => { try { await navigator.clipboard.writeText(text); $('#msg').textContent = 'কপি হয়েছে।'; } catch { const x = getSelection(), g = document.createRange(); g.selectNodeContents($('#txt')); x.removeAllRanges(); x.addRange(g); $('#msg').textContent = 'লেখাটি বাছাই করা আছে, চেপে ধরে কপি করো।'; } };
  }

  // ---------- routes ----------
  const PAGES = { home, subjects, mistakes, words, timer, report };
  const go = h => { if (location.hash === '#' + h) route(); else location.hash = h; };
  function route() {
    stop(); const h = location.hash.slice(1) || 'home', m = h.match(/^([a-z]+)(?:-(\d+))?$/), s = m && SUB.find(x => x.id === m[1]);
    if (!me()) { setup(); return; }
    if (s && m[2] && s.ch[m[2] - 1]) chapter(s, m[2] - 1); else if (s) subject(s); else (PAGES[h] || home)();
    const tab = s || h === 'words' ? 'subjects' : PAGES[h] ? h : 'home';
    $$('#nav a').forEach(a => a.toggleAttribute('aria-current', a.hash === '#' + tab)); $$('#nav a[aria-current]').forEach(a => a.setAttribute('aria-current', 'page'));
    scrollTo(0, 0); app.focus({ preventScroll: true });
  }
  addEventListener('hashchange', route); route();
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !window.C8_PREVIEW) navigator.serviceWorker.register('../sw.js').catch(() => {});
})();
