// Memorise page: word lists from memory/*.json, a short daily session, and spaced repetition.
// Progress lives in one settings record (id memoryProgress), so the app's backup covers it.
(function () {
  'use strict';
  const isEn = () => window.ektuporiPreferences?.language === 'en';
  const L = (bn, en) => isEn() ? en : bn;
  const num = v => isEn() ? String(v) : String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DECKS = [
    ['word', 'English শব্দ', 'English words', 'en'], ['prep', 'Preposition', 'Prepositions', 'en'], ['idiom', 'Idiom ও phrase', 'Idioms and phrases', 'en'], ['gv', 'Group verb', 'Group verbs', 'en'], ['one', 'One-word substitution', 'One-word substitution', 'en'], ['spell', 'Spelling', 'Spelling', 'en'],
    ['quote', 'উক্তি কোন রচনার', 'Quotations', 'lit'], ['char', 'চরিত্র কোন রচনার', 'Characters', 'lit'], ['term', 'Literary term', 'Literary terms', 'lit'],
    ['inv', 'কে আবিষ্কার করেন', 'Inventors', 'gk'], ['sci', 'বিজ্ঞান', 'Science', 'gk'], ['ict', 'কম্পিউটার ও ICT', 'Computing and ICT', 'gk'], ['abbr', 'ICT-র পূর্ণরূপ', 'ICT full forms', 'gk'], ['hist', 'বাংলার ইতিহাস', 'History of Bengal', 'gk'], ['wld', 'বিশ্ব', 'The world', 'gk'],
    ['bopp', 'বিপরীত শব্দ', 'Bangla opposites', 'bn'], ['bsyn', 'সমার্থক শব্দ', 'Bangla synonyms', 'bn'], ['bone', 'এক কথায় প্রকাশ', 'Bangla one-word expressions', 'bn'], ['bidiom', 'বাগধারা', 'Bangla idioms', 'bn'], ['bprov', 'প্রবাদ', 'Bangla proverbs', 'bn'], ['bspell', 'বাংলা বানান', 'Bangla spelling', 'bn'], ['bpron', 'উচ্চারণ', 'Bangla pronunciation', 'bn']
  ];
  const QUIZ = DECKS.map(d => d[0]).filter(k => k !== 'bpron'), MCQ = ['sci', 'ict', 'hist', 'wld'], GAPS = [1, 3, 7, 15, 30], STEP = 60, REC = 'memoryProgress';
  const deck = k => DECKS.find(d => d[0] === k), name = k => L(deck(k)[1], deck(k)[2]);
  const S = { deck: '', q: '', asked: false, hide: false, shown: STEP }; let D = null, X = [], P = null, failed = false, run = null;
  const today = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  const fresh = () => ({ id: REC, items: {}, plan: ['word', 'prep', 'bidiom'], perDay: 15, day: 0, newToday: 0 });
  async function load() {
    if (D) return;
    const get = async f => { const r = await fetch(`./memory/${f}.json`); if (!r.ok) throw new Error(f); return r.json(); };
    const [ex, ...sets] = await Promise.all([get('exams'), ...DECKS.map(d => get(d[0]))]); X = ex; D = Object.fromEntries(DECKS.map((d, i) => [d[0], sets[i]]));
  }
  async function progress() { await refreshStores(['settings']); P = { ...fresh(), ...(allSettings.find(x => x.id === REC) || {}) }; if (P.day !== today()) { P.day = today(); P.newToday = 0; } }
  const save = () => put('settings', P);
  const key = (k, r) => k + ':' + r[0], asked = r => r[r.length - 1];
  const due = () => Object.entries(P.items).filter(([, v]) => v[1] <= today()).map(([id]) => { const i = id.indexOf(':'), k = id.slice(0, i); const r = D[k]?.find(x => x[0] === id.slice(i + 1)); return r && QUIZ.includes(k) ? [k, r] : null; }).filter(Boolean);
  // New items: the ones already asked in past papers come first, one deck after another in turn.
  function nextNew(n) {
    const lists = P.plan.filter(k => QUIZ.includes(k)).map(k => D[k].filter(r => !P.items[key(k, r)]).sort((a, b) => asked(b).length - asked(a).length).map(r => [k, r])), out = [];
    for (let i = 0; out.length < n && lists.some(l => i < l.length); i++) for (const l of lists) if (i < l.length && out.length < n) out.push(l[i]);
    return out;
  }
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const list = s => s === '-' ? [] : s.split(/,\s*/).filter(Boolean);
  const prepText = p => h(p).replace(/~(.*?)~/g, '<mark>$1</mark>');

  // Words that mean nearly the same must never be offered as wrong answers.
  let near = null;
  function related(r) {
    if (!near) { near = new Map(); for (const w of D.word) for (const t of [w[0], ...list(w[2])]) { const set = near.get(t) || near.set(t, new Set()).get(t); set.add(w[0]); list(w[2]).forEach(s => set.add(s)); } }
    const all = new Set([r[0], ...list(r[2]), ...list(r[3])]);
    for (const t of [...all]) near.get(t)?.forEach(x => all.add(x)); for (const t of [...all]) near.get(t)?.forEach(x => all.add(x)); return all;
  }
  function wrongs(pool, ok, like) { const c = shuffle(pool.filter(x => x && !ok.has(x))); if (like) c.sort((a, b) => like(b) - like(a)); return [...new Set(c)].slice(0, 3); }
  // Wrong full forms keep the right first letters, so the answer cannot be guessed from the initials.
  const SWAP = { A: ['Access', 'Automatic', 'Advanced', 'Application'], B: ['Basic', 'Binary', 'Base'], C: ['Computer', 'Central', 'Control', 'Common'], D: ['Digital', 'Data', 'Direct', 'Domain'], E: ['Electronic', 'Extended', 'External'], F: ['File', 'Format', 'Function', 'Fast'], G: ['General', 'Global', 'Group'], H: ['High', 'Host', 'Hyper'], I: ['Internal', 'Information', 'Input', 'Integrated'], L: ['Local', 'Logic', 'Link', 'Linear'], M: ['Main', 'Machine', 'Mobile', 'Multi'], N: ['Number', 'Network', 'Node'], O: ['Output', 'Open', 'Online'], P: ['Program', 'Process', 'Power', 'Primary'], Q: ['Quick', 'Quality'], R: ['Read', 'Remote', 'Real', 'Register'], S: ['System', 'Storage', 'Standard', 'Secure'], T: ['Transfer', 'Text', 'Time', 'Technical'], U: ['Unit', 'User', 'United'], V: ['Virtual', 'Visual', 'Video'], W: ['Wide', 'Web', 'Wireless'] };
  function fakes(full) {
    const out = new Set(), words = full.split(' ');
    for (let t = 0; out.size < 3 && t < 400; t++) { const w = words.slice(), n = 1 + (words.length > 2 && Math.random() < .5); for (let j = 0; j < n; j++) { const i = Math.floor(Math.random() * w.length), c = (SWAP[w[i][0]] || []).filter(x => !words.includes(x)); if (c.length) w[i] = c[Math.floor(Math.random() * c.length)]; } const s = w.join(' '); if (s !== full) out.add(s); } return [...out];
  }
  function ask(k, r) {
    let q, a, w; const others = D[k].filter(x => x !== r);
    if (k === 'word') {
      const kinds = ['mean', ...(list(r[2]).length ? ['syn', 'syn'] : []), ...(list(r[3]).length ? ['ant'] : [])], t = kinds[Math.floor(Math.random() * kinds.length)], bad = related(r);
      const pool = others.filter(x => !bad.has(x[0]) && x[5] === r[5] && !list(x[2]).some(s => bad.has(s)));
      if (t === 'mean') { q = `“${r[0]}” ${L('শব্দের অর্থ কী?', '— what does it mean in Bangla?')}`; a = r[1]; w = wrongs(pool.map(x => x[1]), new Set([r[1]])); }
      else { const set = list(r[t === 'syn' ? 2 : 3]); a = set[0]; q = t === 'syn' ? `Choose the synonym of “${r[0]}”.` : `Choose the antonym of “${r[0]}”.`; w = wrongs(pool.map(x => x[0]), bad); }
    } else if (k === 'prep') {
      const ps = [...r[0].matchAll(/~(.*?)~/g)].map(m => m[1]), ok = new Set(ps); a = ps[0]; q = r[0].replace(/ \/ ~.*?~/g, '').replace(/~(.*?)~/, '____').replace(/~(.*?)~/g, '$1') + ' — ' + r[1];
      w = wrongs(['to', 'of', 'for', 'with', 'in', 'on', 'at', 'from', 'by', 'about', 'into', 'over'], ok);
    } else if (k === 'spell') { q = L('শুদ্ধ বানান কোনটি?', 'Which spelling is correct?'); a = r[0]; w = list(r[1]); }
    else if (k === 'bspell') { q = L('কোন বানানটি শুদ্ধ?', 'Which Bangla spelling is correct?'); a = r[0]; w = [r[1]]; }
    else if (k === 'one') { q = r[2][0].toUpperCase() + r[2].slice(1) + ':'; a = r[0]; w = wrongs(others.filter(x => x[1] !== r[1]).map(x => x[0]), new Set([a])); }
    else if (MCQ.includes(k)) { q = r[0]; a = r[1]; w = list(r[2]); }
    else if (k === 'inv') { q = `${r[0]} ${L('কার আবিষ্কার বা কাজ?', '— whose discovery or invention?')}`; a = r[1]; w = wrongs(others.map(x => x[1]), new Set([a])); }
    else if (k === 'abbr') { q = `${r[0]}${L('-এর পূর্ণরূপ কী?', ' — what does it stand for?')}`; a = r[1]; w = fakes(a); }
    else if (k === 'term') { q = r[2][0].toUpperCase() + r[2].slice(1) + ':'; a = r[0]; w = wrongs(others.map(x => x[0]), new Set([a])); }
    else if (k === 'quote' || k === 'char') {
      // Half the questions ask for the work, half for its author.
      const by = x => x[2].split(';')[0], col = Math.random() < .5 ? by : x => x[1]; a = col(r); w = wrongs(others.filter(x => col(x) !== a).map(col), new Set([a]));
      q = k === 'quote' ? `“${r[0]}” ${col === by ? L('কার লেখা?', '— who wrote this?') : L('কোন রচনা থেকে নেওয়া?', '— which work is this from?')}` : `“${r[0]}” ${col === by ? L('কার সৃষ্ট চরিত্র?', '— whose character is this?') : L('কোন রচনার চরিত্র?', '— a character in which work?')}`;
    }
    else if (k === 'bsyn') { const set = r[1].split(/,\s*/), bad = new Set([r[0], ...set]); q = `‘${r[0]}’ ${L('শব্দের সমার্থক কোনটি?', '— choose the synonym.')}`; a = set[Math.floor(Math.random() * Math.min(5, set.length))]; w = wrongs(others.flatMap(x => x[1].split(/,\s*/)), bad); }
    else {
      const en = k === 'idiom' || k === 'gv'; q = en ? `“${r[0]}” means:` : k === 'bopp' ? `‘${r[0]}’ ${L('শব্দের বিপরীত কোনটি?', '— choose the opposite.')}` : k === 'bone' ? `${L('এক কথায় প্রকাশ:', 'In one word:')} ${r[0]}` : `‘${r[0]}’ ${L('বলতে কী বোঝায়?', '— what does it mean?')}`;
      const col = en ? 2 : 1; a = r[col]; w = wrongs(others.filter(x => en ? x[1] !== r[1] : true).map(x => x[col]), new Set([a, r[0]]));
    }
    return { k, r, q, a, o: shuffle([a, ...w]), picked: -1 };
  }
  const tag = r => asked(r).length ? `<p class="mm-tag">${L('এসেছে:', 'Asked in:')} ${asked(r).slice(0, 3).map(i => h(X[i][1][isEn() ? 1 : 0])).join(', ')}${asked(r).length > 3 ? L(` ও আরও ${num(asked(r).length - 3)}টি`, ` and ${asked(r).length - 3} more`) : ''}</p>` : '';
  const row = (label, v) => v && v !== '-' ? `<div><dt>${label}</dt><dd class="hi">${v}</dd></div>` : '';
  const answered = r => row(L('উত্তর', 'Answer'), h(r[1])) + row(L('মনে রাখো', 'Remember'), h(r[3]));
  function details(k, r) {
    const bn = L('বাংলা', 'Bangla'), mean = L('অর্থ', 'Meaning');
    const body = { sci: () => answered(r), ict: () => answered(r), hist: () => answered(r), wld: () => answered(r), inv: () => row(L('আবিষ্কারক', 'By'), h(r[1])) + row(L('সাল', 'Year'), h(r[2])), abbr: () => row(L('পূর্ণরূপ', 'Full form'), h(r[1])) + row(L('কী', 'What'), h(r[2])), word: () => row(bn, h(r[1])) + row('Synonym', h(r[2])) + row('Antonym', h(r[3])) + row(L('উদাহরণ', 'Example'), h(r[4])), prep: () => row(bn, h(r[1])) + row(L('উদাহরণ', 'Example'), h(r[2])), idiom: () => row(bn, h(r[1])) + row('English', h(r[2])), gv: () => row(bn, h(r[1])) + row('English', h(r[2])), term: () => row(bn, h(r[1])) + row('English', h(r[2])), quote: () => row(L('রচনা', 'Work'), h(r[1])) + row(L('লেখক', 'Author'), h(r[2])), char: () => row(L('রচনা', 'Work'), h(r[1])) + row(L('লেখক', 'Author'), h(r[2])), one: () => row(bn, h(r[1])) + row('English', h(r[2])), spell: () => row(L('মনে রাখো', 'Remember'), h(r[2])) + row(L('ভুল বানান', 'Wrong'), h(r[1])), bspell: () => row(L('কারণ', 'Why'), h(r[2])) + row(L('ভুল বানান', 'Wrong'), h(r[1])), bopp: () => row(L('বিপরীত', 'Opposite'), h(r[1])), bsyn: () => row(L('সমার্থক', 'Synonyms'), h(r[1])), bone: () => row(L('এক কথায়', 'One word'), h(r[1])), bpron: () => row(L('উচ্চারণ', 'Sounds like'), h(r[1])) }[k] || (() => row(mean, h(r[1])));
    return `<dl class="wd-facts">${body()}</dl>${tag(r)}`;
  }
  const title = (k, r) => k === 'prep' ? prepText(r[0]) : h(r[0]);

  // Session: learn cards first, then a question on each; a wrong answer comes back once more at the end.
  function start(items, mode) { run = { queue: mode === 'day' ? [] : shuffle(items.slice()).map(([k, r]) => ['q', k, r]), right: 0, wrong: 0, total: 0, mode, missed: new Set(), q: null }; }
  function begin(mode, k) {
    if (mode === 'day') {
      const back = shuffle(due()).slice(0, 60), add = nextNew(Math.max(0, P.perDay - P.newToday));
      start([], 'day'); run.queue = back.map(([a, r]) => ['q', a, r]);
      for (let i = 0; i < add.length; i += 5) { const part = add.slice(i, i + 5); run.queue.push(...part.map(([a, r]) => ['learn', a, r]), ...shuffle(part.slice()).map(([a, r]) => ['q', a, r])); }
    } else start(shuffle(D[k].slice()).slice(0, 20).map(r => [k, r]), 'deck');
    run.deck = k || ''; run.size = run.queue.length; step();
  }
  function step() { run.q = null; const x = run.queue[0]; if (x && x[0] === 'q') run.q = ask(x[1], x[2]); render(); window.scrollTo(0, 0); }
  async function answer(i) {
    const q = run.q; if (q.picked >= 0) return; q.picked = i; const ok = q.o[i] === q.a, id = key(q.k, q.r), again = run.missed.has(id);
    if (!again) { run.total++; run[ok ? 'right' : 'wrong']++; }
    const was = P.items[id], box = was ? was[0] : 0;
    if (!ok) { run.missed.add(id); P.items[id] = [0, today() + GAPS[0]]; run.queue.push(['q', q.k, q.r]); run.size++; }
    else if (!again && (!was || was[1] <= today())) { const b = Math.min(GAPS.length, box + 1); P.items[id] = [b, today() + GAPS[b - 1]]; if (!was && run.mode === 'day') P.newToday++; }
    if (!ok && !was && run.mode === 'day') P.newToday++;
    render(); await save();
  }
  function session() {
    const x = run.queue[0], done = run.size - run.queue.length;
    if (!x) return `<section class="wd-quiz"><h2>${run.total ? L(`${num(run.total)}টির মধ্যে ${num(run.right)}টি প্রথমবারেই ঠিক`, `${run.right} of ${run.total} right first time`) : L('আজকের সব শেষ', 'All done for today')}</h2><p>${run.wrong ? L(`ভুল হওয়া ${num(run.wrong)}টি আগামীকাল আবার আসবে।`, `The ${run.wrong} you missed will come back tomorrow.`) : L('ঠিকগুলো কয়েক দিন পরে আবার আসবে।', 'The ones you knew will come back in a few days.')}</p><button class="btn btn-primary" type="button" data-mm="home">${L('ঠিক আছে', 'Done')}</button></section>`;
    const [type, k, r] = x, bar = `<div class="mm-run"><button type="button" data-mm="home">${L('থামাও', 'Stop')}</button><div class="sy-bar"><i style="--w:${done / run.size * 100}%"></i></div><span>${num(done + 1)}/${num(run.size)}</span></div>`;
    if (type === 'learn') return `${bar}<section class="mm-card"><p class="mm-kind">${L('নতুন', 'New')}: ${name(k)}</p><h2>${title(k, r)}</h2>${details(k, r)}<button class="btn btn-primary" type="button" data-mm="next">${L('পড়েছি, পরেরটা', 'Got it, next')}</button></section>`;
    const q = run.q, show = q.picked >= 0;
    return `${bar}<section class="mm-card"><p class="mm-kind">${name(k)}</p><h2>${h(q.q)}</h2><div class="ex-opts">${q.o.map((o, i) => `<button type="button" ${show ? 'disabled' : `data-mm="pick" data-v="${i}"`} class="${show && o === q.a ? 'right' : show && i === q.picked ? 'wrong' : ''}"><i>${'কখগঘ'[i]}</i><span>${h(o)}</span></button>`).join('')}</div>${show ? `<div class="mm-back"><h3>${title(k, r)}</h3>${details(k, r)}<div class="mm-go"><button class="btn btn-primary" type="button" data-mm="next">${L('পরেরটা', 'Next')}</button>${window.ektuporiReport ? window.ektuporiReport.button(`mem:${k}:${r[0]}`, q.q, q.o, q.o.indexOf(q.a)) : ''}</div></div>` : ''}</section>`;
  }
  const state = (k, r) => { const v = P.items[key(k, r)]; return !v ? '' : v[0] >= 3 ? 'known' : 'learning'; };
  function home() {
    const back = due().length, left = Math.max(0, P.perDay - P.newToday), add = nextNew(left).length, started = Object.keys(P.items).length, all = QUIZ.reduce((a, k) => a + D[k].length, 0), known = Object.values(P.items).filter(v => v[0] >= 3).length;
    const tile = ([k]) => { const n = D[k].length, seen = D[k].filter(r => P.items[key(k, r)]).length, got = D[k].filter(r => state(k, r) === 'known').length, inPaper = D[k].filter(r => asked(r).length).length; return `<div class="mm-deck"><button type="button" data-mm="deck" data-v="${k}"><b>${name(k)}</b><span>${L(`${num(n)}টি`, `${n} items`)}${inPaper ? L(`, বিগত প্রশ্নে ${num(inPaper)}`, `, ${inPaper} from past papers`) : ''}</span>${k === 'bpron' ? '' : `<i class="sy-bar"><i style="--w:${seen / n * 100}%"></i></i><small>${L(`শেখা শুরু ${num(seen)}, মনে আছে ${num(got)}`, `${seen} started, ${got} known`)}</small>`}</button>${k === 'bpron' ? '' : `<label><input type="checkbox" data-mm-plan="${k}" ${P.plan.includes(k) ? 'checked' : ''}> ${L('প্রতিদিনের পড়ায় রাখো', 'In my daily set')}</label>`}</div>`; };
    return `<section class="mm-today"><div><h2>${back + add ? L('আজকের পড়া', 'Today’s set') : L('আজকের পড়া শেষ', 'Today is done')}</h2><p>${back + add ? L(`নতুন ${num(add)}টি, আগের পড়া থেকে ${num(back)}টি`, `${add} new, ${back} to review`) : L('কাল আবার নতুন আসবে। চাইলে নিচের যেকোনো তালিকা থেকে quiz দাও।', 'New items come tomorrow. You can still take a quiz from any list below.')}</p><p class="mm-all">${L(`মোট ${num(all)}টির ${num(started)}টি শুরু করেছ, ${num(known)}টি মনে আছে`, `${started} of ${all} started, ${known} known`)}</p></div><div class="mm-go">${back + add ? `<button class="btn" type="button" data-mm="day">${L('শুরু করো', 'Start')}</button>` : ''}<label>${L('দিনে নতুন', 'New each day')} <select class="select" id="mmPerDay">${[5, 10, 15, 20, 30, 50].map(n => `<option value="${n}" ${n === P.perDay ? 'selected' : ''}>${num(n)}</option>`).join('')}</select></label></div></section>
      ${[['en', 'English'], ['lit', 'English literature'], ['bn', L('বাংলা', 'Bangla')], ['gk', L('সাধারণ জ্ঞান ও বিজ্ঞান', 'General knowledge and science')]].map(([g, t]) => `<section class="ex-group"><h2>${t}</h2><div class="mm-decks">${DECKS.filter(d => d[3] === g).map(tile).join('')}</div></section>`).join('')}
      <p class="wd-foot">${L('ঠিক উত্তর দিলে ১, ৩, ৭, ১৫ ও ৩০ দিন পরে আবার আসে; ভুল হলে পরদিনই আসে। “এসেছে” লেখা আছে এই app-এর প্রশ্নপত্রে পাওয়া প্রশ্ন ধরে।', 'A right answer comes back after 1, 3, 7, 15 and 30 days; a wrong one comes back the next day. “Asked in” is based on the papers in this app.')}</p>`;
  }
  const found = () => { const q = window.ektuMcq.canon(S.q).toLowerCase().trim(); return D[S.deck].filter(r => (!S.asked || asked(r).length) && (!q || r.slice(0, 5).filter(x => typeof x === 'string').join(' ').replace(/~/g, '').toLowerCase().includes(q))); };
  function rows() {
    const all = found(), k = S.deck;
    return `<p class="ex-count">${L(`${num(all.length)}টি`, `${all.length} items`)}</p><ul class="mm-list">${all.slice(0, S.shown).map(r => `<li class="${state(k, r)}"><h3>${title(k, r)}</h3>${details(k, r)}</li>`).join('')}</ul>${all.length > S.shown ? `<button class="btn btn-outline ex-more" type="button" data-mm="more">${L(`আরও দেখাও (${num(all.length - S.shown)}টি বাকি)`, `Show more (${all.length - S.shown} left)`)}</button>` : ''}`;
  }
  const deckPage = () => `<header class="ex-head"><button class="tp-back ex-back" type="button" data-mm="home">${L('সব তালিকা', 'All lists')}</button><h1>${name(S.deck)}</h1></header><div class="ex-tools"><input class="field" id="mmSearch" type="search" value="${h(S.q)}" placeholder="${L('খোঁজো', 'Search')}" aria-label="${L('খোঁজো', 'Search')}"><div class="chips"><button type="button" data-mm="asked" aria-pressed="${S.asked}">${L('বিগত প্রশ্নে এসেছে', 'From past papers')}</button><button type="button" data-mm="hide" aria-pressed="${S.hide}">${L('অর্থ লুকাও', 'Hide meanings')}</button></div>${S.deck === 'bpron' ? '' : `<button class="btn btn-primary" type="button" data-mm="quiz">${L('২০ প্রশ্নের quiz', '20-question quiz')}</button>`}</div><div id="mmRows">${rows()}</div>`;
  const here = () => currentPage === 'memory';
  function render() {
    if (!here()) return; const c = document.getElementById('content');
    if (!D || !P) { c.innerHTML = `<div class="wd" data-preserve-language><div class="wd-wait">${failed ? `<p>${L('তথ্য আনা গেল না। Internet সংযোগ দেখে আবার চেষ্টা করো।', 'Could not load this. Check your connection and try again.')}</p><button class="btn btn-primary" type="button" data-mm="retry">${L('আবার চেষ্টা করো', 'Try again')}</button>` : L('খুলছে…', 'Opening…')}</div></div>`; return; }
    c.innerHTML = `<div class="wd ex mm${S.hide && S.deck && !run ? ' hiding' : ''}" data-preserve-language>${run ? session() : S.deck ? deckPage() : home()}</div>`;
  }
  const acts = {
    home() { if (run && run.deck) S.deck = run.deck; else if (!run) S.deck = ''; else S.deck = ''; run = null; render(); window.scrollTo(0, 0); },
    deck(v) { Object.assign(S, { deck: v, q: '', asked: false, shown: STEP }); render(); window.scrollTo(0, 0); },
    day: () => begin('day'), quiz: () => begin('deck', S.deck), next() { run.queue.shift(); step(); }, pick: v => answer(Number(v)),
    asked() { S.asked = !S.asked; S.shown = STEP; render(); }, hide() { S.hide = !S.hide; render(); }, more() { const y = scrollY; S.shown += STEP; render(); window.scrollTo(0, y); }, retry: () => open()
  };
  document.addEventListener('click', e => {
    const el = e.target.closest?.('[data-mm]'); if (el && acts[el.dataset.mm]) return acts[el.dataset.mm](el.dataset.v);
    const hidden = here() && S.hide && !run && e.target.closest?.('.hi'); if (hidden) hidden.classList.toggle('seen');
  });
  document.addEventListener('change', async e => {
    if (e.target.id === 'mmPerDay') P.perDay = Number(e.target.value); else if (e.target.dataset?.mmPlan) { const k = e.target.dataset.mmPlan; P.plan = e.target.checked ? [...P.plan, k] : P.plan.filter(x => x !== k); } else return;
    const y = scrollY; render(); window.scrollTo(0, y); await save();
  });
  document.addEventListener('input', e => { if (e.target.id === 'mmSearch') { S.q = e.target.value; S.shown = STEP; document.getElementById('mmRows').innerHTML = rows(); } });
  document.addEventListener('keydown', e => { if (!here() || !run || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(e.target.tagName)) return; if (e.key === 'Enter' && document.querySelector('[data-mm=next]')) acts.next(); else if (run.q?.picked < 0 && '1234'.includes(e.key) && run.q.o[e.key - 1]) answer(e.key - 1); });
  async function open() { failed = false; render(); try { await load(); await progress(); } catch (e) { console.warn(e); failed = true; } render(); }
  window.addEventListener('ektupori:languagechange', () => { if (here()) { if (run?.q && run.q.picked < 0) run.q = ask(run.q.k, run.q.r); render(); } });
  window.ektuporiMemory = { open(k) { run = null; Object.assign(S, { deck: k, q: '', asked: false, shown: STEP }); setPage('memory'); window.scrollTo(0, 0); }, load, ask: (k, r) => ask(k, r), data: () => D, decks: DECKS, details: (k, r) => details(k, r) };
  titles.memory = ['মুখস্থ', ''];
  const previousRender = renderPage;
  renderPage = async function () { if (currentPage !== 'memory') return previousRender(); await open(); };
})();
