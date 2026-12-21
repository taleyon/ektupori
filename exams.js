// Exam directory: past papers from exams/*.json. Each file is loaded only when that exam is opened.
// Question row: [question, options, answer index, subject index, status (0 one source, 1 agreed, 2 disputed), explanation, other answers given]
(function () {
  'use strict';
  const isEn = () => window.ektuporiPreferences?.language === 'en';
  const L = (bn, en) => isEn() ? en : bn;
  const num = v => isEn() ? String(v) : String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const at = row => h(row[isEn() ? 1 : 0]);
  const GROUPS = [['bcs', 'বিসিএস প্রিলিমিনারি', 'BCS preliminary'], ['petro', 'পেট্রোবাংলা ও গ্যাস কোম্পানি', 'Petrobangla and gas companies'], ['nsi', 'এনএসআই', 'NSI'], ['power', 'বিদ্যুৎ প্রতিষ্ঠান', 'Power sector']];
  const MARK = ['ক', 'খ', 'গ', 'ঘ', 'ঙ'], STEP = 25, STORE = 'ektupori.exam.';
  const S = { id: '', mode: 'try', sub: '', only: '', shown: STEP, q: '' };
  const files = new Map(); let I = null, failed = false, done = {}, scores = {}, searching = 0;
  const get = async name => { const r = await fetch(`./exams/${name}.json`); if (!r.ok) throw new Error(name); return r.json(); };
  const exam = id => I.x.find(x => x.id === id);
  const keep = (key, value) => { try { if (value === undefined) return JSON.parse(localStorage.getItem(STORE + key)) || {}; localStorage.setItem(STORE + key, JSON.stringify(value)); } catch { /* storage may be closed; answers then last until the page is left */ } return {}; };
  const rows = () => files.get(S.id).map((q, i) => [q, i]).filter(([q, i]) => (S.sub === '' || q[3] === Number(S.sub)) && (S.only !== 'why' || q[5]) && (S.only !== 'wrong' || (i in done && done[i] !== q[2])));
  const tally = () => { const all = files.get(S.id), keys = Object.keys(done); const right = keys.filter(i => done[i] === all[i][2]).length; return { right, wrong: keys.length - right, left: all.length - keys.length }; };

  function card(q, i, open, label) {
    const picked = done[i], show = open || i in done;
    const why = !show ? '' : `<div class="ex-why">${q[5] ? `<p>${h(q[5])}</p>` : `<p class="none">${L('ব্যাখ্যা এখনো লেখা হয়নি।', 'No explanation written yet.')}</p>`}${q[4] === 2 ? `<p class="flag">${L('উত্তর নিয়ে মতভেদ আছে।', 'Sources disagree on this answer.')} ${L('কোনো কোনো সমাধানে:', 'Some give:')} ${q[6].map(j => h(q[1][j])).join(', ')}</p>` : q[4] === 0 ? `<p class="flag">${L('উত্তরটি একটি উৎস থেকে নেওয়া; বই মিলিয়ে নাও।', 'This answer comes from one source; check it with a book.')}</p>` : ''}${window.ektuporiTricks ? window.ektuporiTricks.hint(q[0] + ' ' + q[1][q[2]]) : ''}${window.ektuporiReport ? window.ektuporiReport.button(`exam:${S.id}:${i}`, q[0], q[1], q[2], q[5]) : ''}</div>`;
    return `<li class="ex-q" data-i="${i}">${label ? `<p class="ex-from">${label}</p>` : ''}<h3><b>${num(i + 1)}</b><span>${h(q[0])}</span></h3><div class="ex-opts">${q[1].map((o, j) => `<button type="button" ${show ? 'disabled' : `data-ex="pick" data-v="${i}:${j}"`} class="${show && j === q[2] ? 'right' : show && j === picked ? 'wrong' : ''}"><i>${MARK[j]}</i><span>${h(o)}</span></button>`).join('')}</div>${why}</li>`;
  }
  const score = () => { const t = tally(); return `<b class="r">${L('ঠিক', 'Right')} ${num(t.right)}</b><b class="w">${L('ভুল', 'Wrong')} ${num(t.wrong)}</b><span>${L('বাকি', 'Left')} ${num(t.left)}</span>`; };
  function paper() {
    const x = exam(S.id), data = files.get(S.id);
    if (!data) return `<div class="wd-wait">${failed ? `<p>${L('প্রশ্ন আনা গেল না। Internet সংযোগ দেখে আবার চেষ্টা করো।', 'Could not load the questions. Check your connection and try again.')}</p><button class="btn btn-primary" type="button" data-ex="open" data-v="${S.id}">${L('আবার চেষ্টা করো', 'Try again')}</button>` : L('খুলছে…', 'Opening…')}</div>`;
    const list = rows(), read = S.mode === 'read';
    return `<header class="ex-head"><button class="tp-back ex-back" type="button" data-ex="back">${L('সব পরীক্ষা', 'All exams')}</button><h1>${at(x.n)}</h1><p>${L(`${num(x.c)}টি প্রশ্ন, ব্যাখ্যা আছে ${num(x.e)}টিতে`, `${x.c} questions, ${x.e} with explanations`)}</p></header>
      <div class="ex-tools"><div class="chips" role="group" aria-label="${L('পড়ার ধরন', 'Mode')}"><button type="button" data-ex="mode" data-v="try" aria-pressed="${!read}">${L('অনুশীলন', 'Practice')}</button><button type="button" data-ex="mode" data-v="read" aria-pressed="${read}">${L('উত্তরসহ পড়া', 'Read with answers')}</button></div>
        <select class="select" id="exSub" aria-label="${L('বিষয়', 'Subject')}"><option value="">${L('সব বিষয়', 'All subjects')}</option>${x.s.map(([k, c]) => `<option value="${k}" ${String(k) === S.sub ? 'selected' : ''}>${at(I.s[k])} (${num(c)})</option>`).join('')}</select>
        <select class="select" id="exOnly" aria-label="${L('কোন প্রশ্ন', 'Which questions')}"><option value="">${L('সব প্রশ্ন', 'All questions')}</option><option value="why" ${S.only === 'why' ? 'selected' : ''}>${L('ব্যাখ্যা আছে এমন', 'With explanations')}</option><option value="wrong" ${S.only === 'wrong' ? 'selected' : ''}>${L('আমার ভুলগুলো', 'My mistakes')}</option></select>
        <button class="btn btn-outline" type="button" data-ex="bank">${L('প্রশ্ন ব্যাংকে যোগ করো', 'Add to question bank')}</button></div>
      ${read ? '' : `<div class="ex-score"><div id="exScore" aria-live="polite">${score()}</div><button type="button" data-ex="again" ${Object.keys(done).length ? '' : 'hidden'}>${L('আবার শুরু করো', 'Start again')}</button></div>`}
      ${list.length ? `<ol class="ex-list">${list.slice(0, S.shown).map(([q, i]) => card(q, i, read)).join('')}</ol>` : `<div class="wd-wait"><p>${S.only === 'wrong' ? L('এখনো কোনো ভুল নেই।', 'No mistakes yet.') : L('এই বাছাইয়ে কোনো প্রশ্ন নেই।', 'No questions match this choice.')}</p></div>`}
      ${list.length > S.shown ? `<button class="btn btn-outline ex-more" type="button" data-ex="more">${L(`আরও দেখাও (${num(list.length - S.shown)}টি বাকি)`, `Show more (${list.length - S.shown} left)`)}</button>` : ''}`;
  }
  function found() {
    if (searching) return `<div class="wd-wait">${L('সব পরীক্ষায় খোঁজা হচ্ছে…', 'Searching every exam…')}</div>`;
    const words = window.ektuMcq.canon(S.q).toLowerCase().split(/\s+/).filter(Boolean), out = [];
    for (const x of I.x) (files.get(x.id) || []).forEach((q, i) => { const t = (q[0] + ' ' + q[1].join(' ')).toLowerCase(); if (words.every(w => t.includes(w))) out.push([x, q, i]); });
    const keepDone = done; done = {};
    const html = out.length ? `<p class="ex-count">${L(`${num(out.length)}টি প্রশ্ন পাওয়া গেছে`, `${out.length} questions found`)}${out.length > 40 ? L(`, প্রথম ৪০টি দেখানো হচ্ছে`, ', showing the first 40') : ''}</p><ol class="ex-list">${out.slice(0, 40).map(([x, q, i]) => card(q, i, true, at(x.n))).join('')}</ol>` : `<div class="wd-wait"><p>${L('কিছু পাওয়া যায়নি। অন্য শব্দে খুঁজে দেখো।', 'Nothing found. Try another word.')}</p></div>`;
    done = keepDone; return html;
  }
  function directory() {
    const total = I.x.reduce((a, x) => a + x.c, 0);
    return `<section class="mm-today"><div><h2>${L('মডেল টেস্ট', 'Model test')}</h2><p>${L('বিগত প্রশ্ন থেকে প্রতিবার নতুন সেট, আসল পরীক্ষার নম্বর বণ্টনে।', 'A new set every time from past papers, with the real mark distribution.')}</p></div><div class="mm-go"><button class="btn" type="button" data-page="mock">${L('টেস্ট দাও', 'Take a test')}</button></div></section><p class="tp-lead">${L(`${num(I.x.length)}টি পরীক্ষার ${num(total)}টি প্রশ্ন। কিছু প্রশ্ন সেই সময়ের তথ্য নিয়ে করা (দাম, পদে কে আছেন, সদস্যসংখ্যা); এখন উত্তর আলাদা হতে পারে।`, `${total} questions from ${I.x.length} exams. Some ask about facts of their time (prices, office-holders, member counts), so today’s answer may differ.`)}</p>
      ${GROUPS.map(([g, bn, en]) => { const list = I.x.filter(x => x.g === g); return `<section class="ex-group"><h2>${L(bn, en)}<span>${num(list.length)}</span></h2><div class="ex-grid">${list.map(x => { const s = scores[x.id]; return `<button type="button" data-ex="open" data-v="${x.id}"><b>${at(x.n)}</b><span>${L(`${num(x.c)}টি প্রশ্ন, ব্যাখ্যা ${num(x.e)}`, `${x.c} questions, ${x.e} explained`)}${s ? `<em>${L(`ঠিক ${num(s[0])}/${num(s[1])}`, `${s[0]}/${s[1]} right`)}</em>` : ''}</span></button>`; }).join('')}</div></section>`; }).join('')}`;
  }
  const here = () => currentPage === 'exams';
  const body = () => S.id ? paper() : S.q.trim().length > 2 ? found() : directory();
  function render() {
    if (!here()) return;
    const c = document.getElementById('content');
    if (!I) { c.innerHTML = `<div class="wd" data-preserve-language><div class="wd-wait">${failed ? `<p>${L('তথ্য আনা গেল না। Internet সংযোগ দেখে আবার চেষ্টা করো।', 'Could not load this. Check your connection and try again.')}</p><button class="btn btn-primary" type="button" data-ex="retry">${L('আবার চেষ্টা করো', 'Try again')}</button>` : L('খুলছে…', 'Opening…')}</div></div>`; return; }
    c.innerHTML = `<div class="wd ex" data-preserve-language>${S.id ? '' : `<input class="field tp-search" id="exSearch" type="search" value="${h(S.q)}" placeholder="${L('সব পরীক্ষার প্রশ্নে খোঁজো', 'Search the questions of every exam')}" aria-label="${L('খোঁজো', 'Search')}">`}<div id="exBody">${body()}</div></div>`;
  }
  async function search() {
    const draw = () => { const b = document.getElementById('exBody'); if (b && !S.id) b.innerHTML = body(); };
    if (S.q.trim().length < 3) return draw();
    const missing = I.x.filter(x => !files.has(x.id));
    if (missing.length) { searching++; draw(); await Promise.all(missing.map(async x => { try { files.set(x.id, await get(x.id)); } catch { /* that exam is left out of the results */ } })); searching--; }
    draw();
  }
  async function addToBank() {
    const x = exam(S.id), list = rows().filter(([q]) => q[1].length === 4), skipped = rows().length - list.length;
    await refreshStores(['questions']);
    const have = new Set(allQuestions.map(q => q.id)), fresh = list.filter(([, i]) => !have.has(`exam-${x.id}-${i}`));
    if (!fresh.length) { toast(L('এই প্রশ্নগুলো আগেই প্রশ্ন ব্যাংকে আছে।', 'These questions are already in your bank.')); return; }
    const folder = x.n[0], map = await window.ektuMcq.ensureFolders([folder]), now = Date.now();
    await bulkWrite('questions', { puts: fresh.map(([q, i]) => ({ id: `exam-${x.id}-${i}`, question: q[0], options: q[1], a: q[1][0], b: q[1][1], c: q[1][2], d: q[1][3], answer: 'ABCD'[q[2]], explanation: q[5], subject: I.s[q[3]][0], topic: '', year: '', source: x.n[0], folderId: map.get(folder) || '', createdAt: now, order: i })) });
    await refreshStores(['questions', 'settings']);
    toast(L(`${num(fresh.length)}টি প্রশ্ন “${x.n[0]}” ফোল্ডারে যোগ হয়েছে।`, `${fresh.length} questions added to the folder “${x.n[0]}”.`) + (skipped ? L(` পাঁচ বিকল্পের ${num(skipped)}টি বাদ গেছে।`, ` ${skipped} with five options were left out.`) : ''));
  }
  const acts = {
    async open(v) { S.id = v; S.sub = ''; S.only = ''; S.shown = STEP; failed = false; done = keep(v); render(); window.scrollTo(0, 0); if (!files.has(v)) { try { files.set(v, await get(v)); } catch { failed = true; } if (S.id === v) render(); } },
    back() { S.id = ''; render(); window.scrollTo(0, 0); if (S.q) search(); },
    retry: () => open(),
    mode(v) { S.mode = v; render(); }, more() { const y = scrollY; S.shown += STEP; render(); window.scrollTo(0, y); },
    again() { done = {}; keep(S.id, {}); delete scores[S.id]; keep('scores', scores); S.only = ''; render(); },
    pick(v, el) {
      const [i, j] = v.split(':').map(Number), q = files.get(S.id)[i]; if (i in done) return; done[i] = j; keep(S.id, done);
      const t = tally(); scores[S.id] = [t.right, t.right + t.wrong]; keep('scores', scores);
      el.closest('.ex-q').outerHTML = card(q, i, false); document.getElementById('exScore').innerHTML = score(); document.querySelector('[data-ex=again]').hidden = false;
    },
    bank: () => addToBank().catch(e => { console.error(e); toast(L('যোগ করা যায়নি।', 'Could not add them.')); })
  };
  document.addEventListener('click', e => { const el = e.target.closest?.('[data-ex]'); if (el && acts[el.dataset.ex]) acts[el.dataset.ex](el.dataset.v, el); });
  document.addEventListener('change', e => { if (e.target.id === 'exSub') S.sub = e.target.value; else if (e.target.id === 'exOnly') S.only = e.target.value; else return; S.shown = STEP; render(); });
  let wait; document.addEventListener('input', e => { if (e.target.id !== 'exSearch') return; S.q = e.target.value; clearTimeout(wait); wait = setTimeout(search, 250); });
  async function open() { failed = false; render(); if (I) return; try { I = await get('index'); scores = keep('scores'); } catch { failed = true; } render(); }
  window.addEventListener('ektupori:languagechange', () => { if (here()) render(); });
  window.ektuporiExams = { paper: async id => { if (!files.has(id)) files.set(id, await get(id)); return files.get(id); }, index: async () => I ||= await get('index'), open: async id => { setPage('exams'); await open(); if (I && exam(id)) acts.open(id); } };
  titles.exams = ['পরীক্ষার ডিরেক্টরি', ''];
  const previousRender = renderPage;
  renderPage = async function () { if (currentPage !== 'exams') return previousRender(); await open(); };
})();
