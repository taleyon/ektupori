// Chapter tests: every past question is sorted into a chapter of the BCS syllabus (exams/ch-*.json,
// built by scripts/build-chapters.py). The learner reads a chapter, marks it read, then takes a short
// test on it. Scores, read marks and wrong answers live in the settings record "chapterProgress".
(function () {
  'use strict';
  const isEn = () => window.ektuporiPreferences?.language === 'en';
  const L = (bn, en) => isEn() ? en : bn;
  const num = v => isEn() ? String(v) : String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const REC = 'chapterProgress', SIZE = 20, PASS = 70, MARK = ['ক', 'খ', 'গ', 'ঘ'];
  // Where to read for each subject, and flashcard decks that match a chapter.
  const READ = { 0: 'writers', 1: 'memory', 2: 'history', 3: 'affairs', 4: 'bangladesh', 5: 'science', 6: 'science', 7: 'math', 8: 'math', 9: 'syllabus', 10: 'science' };
  const DECK = { 'bn-vocab': 'bsyn', 'bn-spell': 'bspell', 'en-voc': 'word', 'en-idiom': 'idiom', 'en-spell': 'spell', 'en-prep': 'prep', 'en-lit-old': 'quote', 'en-lit-new': 'quote', 'in-org': 'trick', 'bd-old': 'hist', 'it-num': 'ict', 'sc-health': 'sci' };
  // Maths chapters also get fresh questions from the maths practice generators.
  const GEN = { 'ma-arith': ['pct', 'profit', 'interest', 'ratio', 'lcm', 'avg', 'work', 'speed'], 'ma-alg': ['algebra', 'equation', 'index', 'series'], 'ma-geo': ['geometry', 'mensuration'], 'ma-set': ['sets', 'perm', 'prob', 'stats'], 'mn-all': ['numseries', 'coding', 'clock', 'direction', 'verbal', 'mechanical', 'space'] };
  let IDX = null, SUBJ = null, P = null; const files = new Map();
  const S = { sub: 0, test: null, view: 'list' };
  const today = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };

  async function load() {
    if (!IDX) { const [a, b] = await Promise.all([fetch('./exams/chapters.json'), fetch('./exams/index.json')]); if (!a.ok || !b.ok) throw new Error('chapters'); IDX = await a.json(); const I = await b.json(); SUBJ = I.s; window.__ektuporiExamNames = I.x.map(x => x.n); }
    await refreshStores(['settings']);
    P = { id: REC, ch: {}, plan: null, ...(allSettings.find(x => x.id === REC) || {}) };
  }
  async function file(s) { if (!files.has(s)) { const r = await fetch(`./exams/ch-${s}.json`); if (!r.ok) throw new Error('ch'); files.set(s, await r.json()); } return files.get(s); }
  const save = () => put('settings', P);
  const rec = id => P.ch[id] ||= { read: 0, tests: [], wrong: [] };
  const best = id => Math.max(0, ...(P.ch[id]?.tests || []).map(t => Math.round(t[1] / t[2] * 100)));
  const status = id => { const c = P.ch[id]; if (!c) return 'todo'; if (best(id) >= PASS) return 'done'; if (c.tests?.length) return 'weak'; return c.read ? 'read' : 'todo'; };
  const chName = c => L(c[1], c[2]);
  const subjects = () => IDX.filter(([s, chs]) => chs.some(c => c[3] || GEN[c[0]]));
  const allCh = () => IDX.flatMap(([s, chs]) => chs.filter(c => c[3] || GEN[c[0]]).map(c => [s, c]));
  // The plan: chapters in syllabus order, weighted subjects first; "today" is the first chapter not yet done.
  const order = () => allCh().sort((a, b) => [1, 0, 2, 3, 7, 5, 6, 8, 4, 9, 10].indexOf(a[0]) - [1, 0, 2, 3, 7, 5, 6, 8, 4, 9, 10].indexOf(b[0]));
  const nextUp = () => order().find(([, c]) => status(c[0]) !== 'done');

  // ---------- list view ----------
  function steps(id) {
    const c = P.ch[id], b = best(id), st = status(id);
    return `<ol class="ch-steps" aria-label="${L('ধাপ', 'Steps')}"><li class="${c?.read ? 'on' : ''}">${L('পড়া', 'Read')}</li><li class="${c?.tests?.length ? 'on' : ''}">${L('পরীক্ষা', 'Test')}</li><li class="${st === 'done' ? 'on' : st === 'weak' ? 'warn' : ''}">${c?.tests?.length ? `${num(b)}%` : L('পাকা', 'Mastered')}</li></ol>`;
  }
  function row(s, c) {
    const id = c[0], st = status(id), w = P.ch[id]?.wrong?.length || 0, n = c[3] + (GEN[id] ? 0 : 0);
    return `<li class="ch-row" data-st="${st}"><div class="ch-name"><b>${h(chName(c))}</b><span>${GEN[id] && !c[3] ? L('নতুন সংখ্যায় তৈরি প্রশ্ন', 'Freshly made questions') : L(`বিগত প্রশ্ন ${num(n)}টি${GEN[id] ? ' + নতুন অঙ্ক' : ''}`, `${n} past questions${GEN[id] ? ' + fresh sums' : ''}`)}</span></div>${steps(id)}
      <div class="ch-act"><button type="button" class="btn btn-outline" data-ch="read" data-v="${s}:${id}" aria-pressed="${Boolean(P.ch[id]?.read)}">${P.ch[id]?.read ? L('পড়া হয়েছে ✓', 'Read ✓') : L('পড়া শেষ', 'Mark read')}</button><button type="button" class="btn btn-primary" data-ch="test" data-v="${s}:${id}">${L('পরীক্ষা দাও', 'Take the test')}</button>${w ? `<button type="button" class="btn btn-outline" data-ch="wrong" data-v="${s}:${id}">${L(`ভুলগুলো (${num(w)})`, `Mistakes (${w})`)}</button>` : ''}${DECK[id] ? `<button type="button" class="ch-link" data-ch="cards" data-v="${DECK[id]}">${L('কার্ড', 'Cards')}</button>` : ''}</div></li>`;
  }
  function list() {
    const all = allCh(), done = all.filter(([, c]) => status(c[0]) === 'done').length, up = nextUp(), subs = subjects();
    const subDone = s => { const chs = all.filter(x => x[0] === s); return [chs.filter(([, c]) => status(c[0]) === 'done').length, chs.length]; };
    return `<section class="ch-hero"><div><h2>${L('অধ্যায় ধরে প্রস্তুতি', 'Study chapter by chapter')}</h2>
        <p>${L('প্রতিটি অধ্যায়ে তিন ধাপ: আগে পড়ো, তারপর ২০ প্রশ্নের পরীক্ষা দাও, ৭০% বা তার বেশি পেলে অধ্যায়টি “পাকা”। কম পেলে ভুলগুলো জমা থাকে; আবার পড়ে শুধু ভুলগুলো দাও।', 'Each chapter has three steps: read it, take a 20-question test, and score 70% or more to mark it mastered. Below that, your mistakes are saved; read again and retake just those.')}</p>
        ${up ? `<div class="ch-next"><span>${L('এখন পড়ো', 'Next up')}</span><b>${h(chName(up[1]))}</b><em>${h(L(...SUBJ[up[0]]))}</em><button type="button" class="btn btn-primary" data-ch="go" data-v="${up[0]}:${up[1][0]}">${L('এই অধ্যায়ে যাও', 'Go to this chapter')}</button></div>` : `<p><b>${L('সব অধ্যায় পাকা! এখন পূর্ণ মডেল টেস্ট দাও।', 'Every chapter mastered! Now take full model tests.')}</b></p>`}</div>
        <div class="ch-ring" style="--p:${all.length ? done / all.length * 100 : 0}"><b>${num(done)}/${num(all.length)}</b><span>${L('অধ্যায় পাকা', 'chapters mastered')}</span></div></section>
      <div class="tp-split${S.open ? ' open' : ''}"><nav aria-label="${L('বিষয়', 'Subjects')}"><div>${subs.map(([s]) => { const [a, b] = subDone(s); return `<button type="button" data-ch="sub" data-v="${s}" aria-current="${S.sub === s}"><span>${h(L(...SUBJ[s]))}</span><i>${num(a)}/${num(b)}</i></button>`; }).join('')}</div></nav>
      <article><header class="tp-head"><button class="tp-back" type="button" data-ch="back">${L('সব বিষয়', 'All subjects')}</button><h1>${h(L(...SUBJ[S.sub]))}</h1><button type="button" class="ch-link" data-ch="readpage">${L('এই বিষয় পড়ার পাতা খোলো', 'Open the reading page for this subject')}</button></header>
      <ol class="ch-list">${(IDX.find(x => x[0] === S.sub)?.[1] || []).filter(c => c[3] || GEN[c[0]]).map(c => row(S.sub, c)).join('')}</ol>
      <p class="fc-foot">${L('প্রশ্নগুলো বিষয়বস্তু দেখে নিজে থেকে অধ্যায়ে ভাগ করা; কোনোটি ভুল অধ্যায়ে মনে হলে “ভুল আছে?” দিয়ে জানাও।', 'Questions are sorted into chapters automatically by their wording; if one looks misplaced, report it with “Something wrong?”.')}</p></article></div>`;
  }

  // ---------- test ----------
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  async function start(s, id, onlyWrong) {
    S.view = 'loading'; render();
    let pool = [];
    try { const d = await file(s); pool = (d[id] || []).map((q, i) => ({ q: q[0], o: q[1], a: q[2], why: q[3], from: q[4], i })); } catch { toast(L('প্রশ্ন আনা গেল না। Internet দেখে আবার চেষ্টা করো।', 'Could not load the questions. Check your connection.')); S.view = 'list'; return render(); }
    let items;
    if (onlyWrong) { const w = new Set(P.ch[id]?.wrong || []); items = pool.filter(x => w.has(x.i)); }
    else {
      const gen = GEN[id] && window.ektuporiMath ? Math.min(SIZE, pool.length ? 8 : SIZE) : 0;
      items = shuffle(pool).slice(0, SIZE - gen);
      for (let k = 0; k < gen; k++) { const t = GEN[id][k % GEN[id].length], q = window.ektuporiMath.build(t, (Math.random() * 4e9) >>> 0); items.push({ q: q.q, o: q.o, a: q.a, why: q.s.join(' → '), gen: t }); }
      items = shuffle(items);
    }
    if (!items.length) { toast(L('এই অধ্যায়ে কোনো প্রশ্ন নেই।', 'No questions in this chapter.')); S.view = 'list'; return render(); }
    S.test = { s, id, items, ans: {}, end: Date.now() + items.length * 60000, done: false, onlyWrong };
    S.view = 'test'; render(); window.scrollTo(0, 0); tick();
  }
  let timer = 0;
  function tick() { clearInterval(timer); timer = setInterval(() => { const t = S.test, el = document.getElementById('chTime'); if (!t || t.done || currentPage !== 'chapters') return clearInterval(timer); const left = Math.max(0, Math.round((t.end - Date.now()) / 1000)); if (el) el.textContent = num(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`); if (!left) finish(); }, 1000); }
  async function finish() {
    const t = S.test; if (!t || t.done) return; t.done = true; clearInterval(timer);
    const right = t.items.filter((x, i) => t.ans[i] === x.a).length, wrong = t.items.filter((x, i) => i in t.ans && t.ans[i] !== x.a).length, total = t.items.length;
    const r = rec(t.id), wrongIds = t.items.map((x, i) => (t.ans[i] !== x.a && x.i !== undefined) ? x.i : null).filter(x => x !== null), rightIds = new Set(t.items.map((x, i) => t.ans[i] === x.a ? x.i : null));
    r.wrong = [...new Set([...(r.wrong || []).filter(i => !rightIds.has(i)), ...wrongIds])].slice(-200);
    if (!t.onlyWrong) { r.tests.push([Date.now(), right, total, wrong]); r.tests = r.tests.slice(-20); }
    t.score = { right, wrong, skip: total - right - wrong, net: right - wrong * .5, pct: Math.round(right / total * 100) };
    await save(); render(); window.scrollTo(0, 0);
  }
  function testView() {
    const t = S.test, c = IDX.find(x => x[0] === t.s)[1].find(x => x[0] === t.id), n = Object.keys(t.ans).length;
    const head = `<header class="tp-head"><button class="tp-back" type="button" data-ch="list">${L('অধ্যায়ের তালিকা', 'Chapter list')}</button><h1>${h(chName(c))}${t.onlyWrong ? L(': আগের ভুল', ': past mistakes') : ''}</h1></header>`;
    const qs = t.items.map((x, i) => {
      const a = t.ans[i], end = t.done;
      return `<li class="ex-q"><h3><b>${num(i + 1)}</b><span>${h(x.q)}</span></h3><div class="ex-opts">${x.o.map((o, j) => `<button type="button" ${end ? 'disabled' : `data-ch="pick" data-v="${i}:${j}" aria-pressed="${a === j}"`} class="${end ? (j === x.a ? 'right' : j === a ? 'wrong' : '') : a === j ? 'chosen' : ''}"><i>${isEn() ? 'ABCD'[j] : MARK[j]}</i><span>${h(o)}</span></button>`).join('')}</div>
        ${end ? `<div class="ex-why">${x.why ? `<p>${h(x.why)}</p>` : `<p class="none">${L('ব্যাখ্যা এখনো লেখা হয়নি।', 'No explanation written yet.')}</p>`}${x.from !== undefined && window.__ektuporiExamNames ? `<p class="ex-from">${h(L(...window.__ektuporiExamNames[x.from]))}</p>` : x.gen ? `<p class="ex-from">${L('নতুন সংখ্যায় তৈরি অঙ্ক', 'A freshly made sum')}</p>` : ''}${window.ektuporiTricks ? window.ektuporiTricks.hint(x.q + ' ' + x.o[x.a]) : ''}${window.ektuporiReport && !x.gen ? window.ektuporiReport.button(`chapter:${t.id}:${x.i}`, x.q, x.o, x.a, x.why || '') : ''}</div>` : ''}</li>`;
    }).join('');
    if (!t.done) return `${head}<div class="mk-bar"><b id="chTime">${num(`${Math.round((t.end - Date.now()) / 60000)}:00`)}</b><span>${L(`উত্তর ${num(n)}/${num(t.items.length)}`, `${n}/${t.items.length} answered`)}</span><button class="btn btn-primary" type="button" data-ch="submit">${L('জমা দাও', 'Submit')}</button></div><ol class="ex-list">${qs}</ol><button class="btn btn-primary ex-more" type="button" data-ch="submit">${L('জমা দাও', 'Submit')}</button>`;
    const sc = t.score, pass = sc.pct >= PASS;
    return `${head}<section class="ch-result ${pass ? 'pass' : 'fail'}"><div class="ch-ring" style="--p:${sc.pct}"><b>${num(sc.pct)}%</b><span>${L('সঠিক', 'right')}</span></div><div><h2>${t.onlyWrong ? L('আগের ভুলগুলো আবার দেওয়া হলো', 'Past mistakes retaken') : pass ? L('অধ্যায়টি পাকা হলো!', 'Chapter mastered!') : L('আরেকটু পড়তে হবে', 'A little more reading needed')}</h2>
      <p>${L(`ঠিক ${num(sc.right)}, ভুল ${num(sc.wrong)}, বাদ ${num(sc.skip)}; ভুলে ০.৫ কেটে নম্বর ${num(sc.net)}।`, `Right ${sc.right}, wrong ${sc.wrong}, skipped ${sc.skip}; with 0.5 off per wrong answer: ${sc.net}.`)}</p>
      <p>${pass ? L('পরের অধ্যায়ে যাও। এক সপ্তাহ পরে এটিতে আবার একবার পরীক্ষা দিলে মনে থাকবে বেশি দিন।', 'Move on. Retaking this in a week makes it last longer.') : L('নিচে ভুলগুলোর ব্যাখ্যা পড়ো, তারপর আবার পড়ে শুধু ভুলগুলো দাও।', 'Read the explanations below, revise, then retake just the mistakes.')}</p>
      <div class="mt-go"><button class="btn btn-primary" type="button" data-ch="list">${L('অধ্যায়ের তালিকায় ফেরো', 'Back to chapters')}</button><button class="btn btn-outline" type="button" data-ch="test" data-v="${t.s}:${t.id}">${L('নতুন ২০টি প্রশ্ন', '20 new questions')}</button></div></div></section><ol class="ex-list">${qs}</ol>`;
  }
  function render() {
    if (currentPage !== 'chapters') return; const c = document.getElementById('content');
    if (!IDX || !P || S.view === 'loading') { c.innerHTML = `<div class="wd"><div class="wd-wait">${L('খুলছে…', 'Opening…')}</div></div>`; return; }
    c.innerHTML = `<div class="wd hs tp mt ch" data-preserve-language>${S.view === 'test' ? testView() : list()}</div>`;
  }
  const acts = {
    sub(v) { S.sub = +v; S.open = true; render(); window.scrollTo(0, 0); },
    back() { S.open = false; render(); },
    go(v) { const [s] = v.split(':'); S.sub = +s; S.open = true; render(); document.querySelector(`[data-ch="test"][data-v="${v}"]`)?.closest('.ch-row')?.scrollIntoView({ block: 'center' }); },
    async read(v) { const id = v.split(':')[1], r = rec(id); r.read = r.read ? 0 : Date.now(); await save(); render(); },
    test(v) { const [s, id] = v.split(':'); start(+s, id, false); },
    wrong(v) { const [s, id] = v.split(':'); start(+s, id, true); },
    pick(v) { const [i, j] = v.split(':').map(Number); if (S.test.done) return; S.test.ans[i] = j; const li = document.querySelectorAll('.ex-q')[i]; li?.querySelectorAll('.ex-opts button').forEach((b, k) => { b.classList.toggle('chosen', k === j); b.setAttribute('aria-pressed', k === j); }); const sp = document.querySelector('.mk-bar span'); if (sp) sp.textContent = L(`উত্তর ${num(Object.keys(S.test.ans).length)}/${num(S.test.items.length)}`, `${Object.keys(S.test.ans).length}/${S.test.items.length} answered`); },
    submit() { const t = S.test, left = t.items.length - Object.keys(t.ans).length; if (left && !confirm(L(`${num(left)}টি প্রশ্নের উত্তর বাকি। তবু জমা দেবে?`, `${left} unanswered. Submit anyway?`))) return; finish(); },
    list() { if (S.test && !S.test.done && Object.keys(S.test.ans).length && !confirm(L('পরীক্ষা বাদ দিয়ে ফিরবে?', 'Leave this test?'))) return; clearInterval(timer); S.test = null; S.view = 'list'; render(); window.scrollTo(0, 0); },
    cards(v) { window.ektuporiCards?.open(v); },
    readpage() { setPage(READ[S.sub] || 'syllabus'); }
  };
  document.addEventListener('click', e => { const el = e.target.closest?.('[data-ch]'); if (el && acts[el.dataset.ch] && currentPage === 'chapters') acts[el.dataset.ch](el.dataset.v); });
  window.addEventListener('ektupori:languagechange', () => { if (currentPage === 'chapters') render(); });
  window.addEventListener('ektupori:synced', () => { if (currentPage === 'chapters' && S.view === 'list') load().then(render).catch(() => {}); });

  window.ektuporiChapters = { next: () => (IDX && P ? nextUp() : null), left: () => (IDX && P ? allCh().filter(([, c]) => status(c[0]) !== 'done').length : null), load, name: c => chName(c), subject: s => SUBJ && L(...SUBJ[s]), status };
  titles.chapters = ['অধ্যায়ভিত্তিক পরীক্ষা', ''];
  const previousRender = renderPage;
  renderPage = async function () { if (currentPage !== 'chapters') { clearInterval(timer); return previousRender(); } if (S.test && !S.test.done) S.view = 'test'; else { S.test = null; S.view = 'list'; } render(); try { await load(); } catch { } render(); if (S.view === 'test' && !S.test?.done) tick(); };
})();
