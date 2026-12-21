// Model test: a timed random set from past papers (and, if wanted, the memorise lists), marked like the real exam.
(function () {
  'use strict';
  const isEn = () => window.ektuporiPreferences?.language === 'en';
  const L = (bn, en) => isEn() ? en : bn;
  const num = v => isEn() ? String(v) : String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Marks of the 50th BCS onwards, by subject number in exams/index.json.
  const MARKS = [30, 30, 25, 25, 10, 15, 15, 20, 15, 15], SIZES = [[200, 120], [100, 60], [50, 30], [20, 12]], DATED = new Set([2, 3, 6]), STORE = 'ektupori.mock', MARK = ['ক', 'খ', 'গ', 'ঘ'];
  const S = { size: 200, subs: new Set(MARKS.map((_, i) => i)), mem: true, only: '' }; let I = null, pool = null, T = null, clock = 0, busy = false, failed = false, past = [];
  const keep = v => { try { if (v === undefined) return JSON.parse(localStorage.getItem(STORE)); if (v === null) localStorage.removeItem(STORE); else localStorage.setItem(STORE, JSON.stringify(v)); } catch { /* storage closed: the test still works until the page is left */ } return null; };
  const log = v => { try { if (v) localStorage.setItem(STORE + '.past', JSON.stringify(v)); else return JSON.parse(localStorage.getItem(STORE + '.past')) || []; } catch { return past; } };
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  async function load() {
    I = await window.ektuporiExams.index(); if (pool) return;
    const sets = await Promise.all(I.x.map(async x => [x, await window.ektuporiExams.paper(x.id)])), seen = new Set(); pool = MARKS.map(() => []);
    // Disputed answers are left out; affairs and ICT questions come only from recent papers, since older facts go stale.
    for (const [x, rows] of sets) { const n = Number((x.id.match(/^bcs-(\d+)/) || [])[1] || 0); for (const q of rows) { if (q[3] > 9 || q[4] === 2 || q[1].length !== 4 || (DATED.has(q[3]) && n < 40)) continue; const k = q[0].replace(/[^\p{L}\p{M}\p{N}]/gu, ''), id = k.length < 45 ? k + [...q[1]].sort().join('') : k; if (seen.has(id)) continue; seen.add(id); pool[q[3]].push([q[0], q[1], q[2], q[3], q[5], x.n]); } }
  }
  function share(total, subs) {
    const sum = subs.reduce((a, s) => a + MARKS[s], 0), raw = subs.map(s => [s, total * MARKS[s] / sum]), out = new Map(raw.map(([s, v]) => [s, Math.floor(v)])); let left = total - [...out.values()].reduce((a, b) => a + b, 0);
    for (const [s] of raw.sort((a, b) => b[1] % 1 - a[1] % 1)) if (left-- > 0) out.set(s, out.get(s) + 1); return out;
  }
  function fromLists(sub, n) {
    // Maths and mental ability take fresh questions with new numbers from the practice page.
    if (sub === 7 || sub === 8) { const X = window.ektuporiMath, out = []; if (!X) return out; while (out.length < n) { const q = X.mcq(sub === 7 ? 'm' : 'a', sub); if (!out.some(x => x[0] === q[0])) out.push([...q, null, 'math']); } return out; }
    const M = window.ektuporiMemory, D = M?.data(); if (!D) return []; const kinds = { 2: ['hist'], 3: ['wld'], 5: ['sci', 'sci', 'inv'], 6: ['ict', 'ict', 'abbr'] }[sub] || (sub === 0 ? ['bopp', 'bsyn', 'bone', 'bidiom'] : ['word', 'word', 'prep', 'idiom', 'one', 'quote', 'char', 'spell', 'term']), out = [];
    while (out.length < n) { const k = kinds[out.length % kinds.length], r = D[k][Math.floor(Math.random() * D[k].length)], q = M.ask(k, r); if (out.some(x => x[0] === q.q && x[6] === r[0]) || q.o.length !== 4) continue; out.push([q.q, q.o, q.o.indexOf(q.a), sub, q.a === r[1] && r.length === 5 ? r[3] : r.filter(x => typeof x === 'string' && x.length > 1).join(' — ').replace(/~/g, ''), null, r[0]]); } return out;
  }
  async function begin() {
    busy = true; render(); try { await load(); if (S.mem) await window.ektuporiMemory.load(); } catch (e) { console.warn(e); busy = false; failed = true; render(); return; }
    busy = false; failed = false; const subs = [...S.subs].sort((a, b) => a - b), list = [];
    for (const [s, n] of share(S.size, subs)) { const extra = (S.mem && [0, 1, 2, 3, 5, 6].includes(s)) || (window.ektuporiMath && (s === 7 || s === 8)) ? Math.round(n * (s < 2 ? .3 : .2)) : 0; list.push(...shuffle(pool[s].slice()).slice(0, n - extra), ...fromLists(s, extra)); }
    const mins = SIZES.find(x => x[0] === S.size)[1]; T = { list, ans: {}, end: Date.now() + mins * 6e4, mins, done: 0 }; keep(T); render(); window.scrollTo(0, 0);
  }
  const marks = () => { const t = { right: 0, wrong: 0, by: new Map() }; T.list.forEach((q, i) => { const b = t.by.get(q[3]) || t.by.set(q[3], [0, 0, 0]).get(q[3]); b[2]++; if (!(i in T.ans)) return; const ok = T.ans[i] === q[2]; t[ok ? 'right' : 'wrong']++; b[ok ? 0 : 1]++; }); t.skip = T.list.length - t.right - t.wrong; t.net = t.right - t.wrong * .5; return t; };
  function finish() { if (!T || T.done) return; T.done = Date.now(); keep(T); const t = marks(); past = [{ at: T.done, n: T.list.length, net: t.net, right: t.right, wrong: t.wrong }, ...log()].slice(0, 20); log(past); S.only = ''; render(); window.scrollTo(0, 0); }
  const left = () => Math.max(0, Math.round((T.end - Date.now()) / 1000)), time = s => num([Math.floor(s / 3600), Math.floor(s % 3600 / 60), s % 60].map(x => String(x).padStart(2, '0')).join(':'));
  function tick() { clearInterval(clock); if (!T || T.done) return; clock = setInterval(() => { if (!T || T.done) return clearInterval(clock); const el = document.getElementById('mkTime'); if (el) { el.textContent = time(left()); el.classList.toggle('low', left() < 300); } if (!left()) { finish(); toast(L('সময় শেষ, খাতা জমা হয়ে গেছে।', 'Time is up. Your test has been submitted.')); } }, 1000); }
  const subject = s => h(I.s[s][isEn() ? 1 : 0]);
  function question(q, i) {
    const a = T.ans[i], end = T.done;
    return `<li class="ex-q" id="mk${i}">${end ? `<p class="ex-from">${q[5] ? h(q[5][isEn() ? 1 : 0]) : q[6] === 'math' ? L('গণিত অনুশীলন থেকে, নতুন সংখ্যায়', 'From maths practice, with new numbers') : L('মুখস্থ তালিকা থেকে', 'From the memorise lists')}</p>` : ''}<h3><b>${num(i + 1)}</b><span>${h(q[0])}</span></h3><div class="ex-opts">${q[1].map((o, j) => `<button type="button" ${end ? 'disabled' : `data-mk="pick" data-v="${i}:${j}" aria-pressed="${a === j}"`} class="${end ? (j === q[2] ? 'right' : j === a ? 'wrong' : '') : a === j ? 'chosen' : ''}"><i>${MARK[j]}</i><span>${h(o)}</span></button>`).join('')}</div>${end ? `<div class="ex-why">${q[4] ? `<p>${h(q[4])}</p>` : `<p class="none">${L('ব্যাখ্যা এখনো লেখা হয়নি।', 'No explanation written yet.')}</p>`}${window.ektuporiTricks ? window.ektuporiTricks.hint(q[0] + ' ' + q[1][q[2]]) : ''}${q[6] !== 'math' && window.ektuporiReport ? window.ektuporiReport.button(q[6] ? `mem:${q[6]}` : `mock:${q[5]?.[1] || ''}:${q[0].slice(0, 90)}`, q[0], q[1], q[2], q[4] || '') : ''}</div>` : ''}</li>`;
  }
  function paper() {
    let last = -1; const n = Object.keys(T.ans).length;
    return `<div class="mk-bar"><b id="mkTime">${time(left())}</b><span id="mkDone">${L(`উত্তর ${num(n)}/${num(T.list.length)}`, `${n}/${T.list.length} answered`)}</span><button class="btn btn-primary" type="button" data-mk="submit">${L('জমা দাও', 'Submit')}</button></div><ol class="ex-list">${T.list.map((q, i) => { const head = q[3] !== last ? `<li class="mk-sub"><h2>${subject(last = q[3])}</h2></li>` : ''; return head + question(q, i); }).join('')}</ol><button class="btn btn-primary ex-more" type="button" data-mk="submit">${L('জমা দাও', 'Submit')}</button>`;
  }
  function result() {
    const t = marks(), rows = [...t.by].sort((a, b) => (a[1][0] / a[1][2]) - (b[1][0] / b[1][2])), wrongOnly = S.only === 'wrong', list = T.list.map((q, i) => [q, i]).filter(([q, i]) => S.only === '' ? false : !wrongOnly || (i in T.ans && T.ans[i] !== q[2]));
    return `<section class="mm-today"><div><h2>${L(`${num(t.net)} নম্বর, ${num(T.list.length)}-এর মধ্যে`, `${t.net} marks out of ${T.list.length}`)}</h2><p>${L(`ঠিক ${num(t.right)}, ভুল ${num(t.wrong)}, বাদ ${num(t.skip)}`, `${t.right} right, ${t.wrong} wrong, ${t.skip} skipped`)}${t.wrong ? L(`; ভুলে কাটা গেছে ${num(t.wrong * .5)}`, `; ${t.wrong * .5} lost to wrong answers`) : ''}</p></div><div class="mm-go"><button class="btn" type="button" data-mk="new">${L('আরেকটি টেস্ট', 'Another test')}</button></div></section>
      <section class="wd-sheet"><h2>${L('কোন বিষয়ে কেমন হলো', 'How each subject went')}</h2><p class="wd-foot top">${L('সবচেয়ে দুর্বল বিষয় আগে।', 'Weakest subject first.')}</p><div class="tp-bars">${rows.map(([s, b]) => `<div><span>${subject(s)}</span><i style="--w:${b[0] / b[2] * 100}%"></i><b>${num(b[0])}/${num(b[2])}</b></div>`).join('')}</div></section>
      <div class="ex-tools"><div class="chips"><button type="button" data-mk="show" data-v="wrong" aria-pressed="${wrongOnly}">${L('ভুলগুলো দেখো', 'See my mistakes')}</button><button type="button" data-mk="show" data-v="all" aria-pressed="${S.only === 'all'}">${L('পুরো খাতা দেখো', 'See the whole paper')}</button></div></div>${list.length ? `<ol class="ex-list">${list.map(([q, i]) => question(q, i)).join('')}</ol>` : wrongOnly ? `<p class="ex-count">${L('কোনো ভুল নেই।', 'No mistakes.')}</p>` : ''}`;
  }
  function setup() {
    past = log(); const all = MARKS.map((_, i) => i);
    return `<div class="mk-set"><section class="wd-sheet"><h2>${L('কত প্রশ্নের টেস্ট', 'How long a test')}</h2><div class="mk-sizes">${SIZES.map(([n, m]) => `<button type="button" data-mk="size" data-v="${n}" aria-pressed="${S.size === n}"><b>${num(n)}</b><span>${L(`${num(m)} মিনিট`, `${m} minutes`)}</span></button>`).join('')}</div>
      <h2>${L('কোন কোন বিষয়', 'Which subjects')}</h2><div class="mk-subs">${all.map(s => `<label><input type="checkbox" data-mk-sub="${s}" ${S.subs.has(s) ? 'checked' : ''}><span>${subject(s)}</span><em>${num(MARKS[s])}</em></label>`).join('')}</div>
      <label class="mk-mem"><input type="checkbox" id="mkMem" ${S.mem ? 'checked' : ''}> ${L('কিছু প্রশ্ন মুখস্থ তালিকা থেকে আসুক', 'Take some questions from the memorise lists')}</label>
      ${failed ? `<p class="ex-count">${L('প্রশ্ন আনা গেল না। Internet সংযোগ দেখে আবার চেষ্টা করো।', 'Could not load the questions. Check your connection and try again.')}</p>` : ''}<button class="btn btn-primary mk-start" type="button" data-mk="begin" ${busy || !S.subs.size ? 'disabled' : ''}>${busy ? L('প্রশ্ন সাজানো হচ্ছে…', 'Preparing your paper…') : L('টেস্ট শুরু করো', 'Start the test')}</button><p class="wd-foot">${L('প্রতিটি ঠিক উত্তরে ১, ভুলে ০.৫০ কাটা। মাঝপথে বন্ধ করলেও উত্তর থাকে, তবে সময় চলতে থাকে। বাংলাদেশ, আন্তর্জাতিক ও ICT প্রশ্ন শুধু ৪০তম ও পরের বিসিএস থেকে আসে।', 'One mark for each right answer, 0.50 off for each wrong one. If you leave midway your answers stay, but the clock keeps running. Bangladesh, international and ICT questions come only from the 40th BCS onwards.')}</p></section>
      ${past.length ? `<section class="wd-sheet"><h2>${L('আগের টেস্ট', 'Past tests')}</h2><dl class="wd-facts">${past.slice(0, 8).map(p => `<div><dt>${new Date(p.at).toLocaleDateString(isEn() ? 'en-GB' : 'bn-BD', { day: 'numeric', month: 'short' })}</dt><dd>${num(p.net)}/${num(p.n)} <small>${L(`ঠিক ${num(p.right)}, ভুল ${num(p.wrong)}`, `${p.right} right, ${p.wrong} wrong`)}</small></dd></div>`).join('')}</dl></section>` : ''}</div>`;
  }
  const here = () => currentPage === 'mock';
  function render() { if (!here()) return; document.getElementById('content').innerHTML = `<div class="wd ex mk" data-preserve-language>${!I ? `<div class="wd-wait">${failed ? `<p>${L('তথ্য আনা গেল না। Internet সংযোগ দেখে আবার চেষ্টা করো।', 'Could not load this. Check your connection and try again.')}</p><button class="btn btn-primary" type="button" data-mk="retry">${L('আবার চেষ্টা করো', 'Try again')}</button>` : L('খুলছে…', 'Opening…')}</div>` : !T ? setup() : T.done ? result() : paper()}</div>`; tick(); }
  const acts = {
    size(v) { S.size = Number(v); render(); }, begin, retry: () => open(), new() { T = null; keep(null); render(); window.scrollTo(0, 0); },
    pick(v, el) { const [i, j] = v.split(':').map(Number); if (T.ans[i] === j) delete T.ans[i]; else T.ans[i] = j; keep(T); el.closest('.ex-q').outerHTML = question(T.list[i], i); const n = Object.keys(T.ans).length; document.getElementById('mkDone').textContent = L(`উত্তর ${num(n)}/${num(T.list.length)}`, `${n}/${T.list.length} answered`); document.querySelector(`#mk${i} [data-v="${v}"]`)?.focus({ preventScroll: true }); },
    submit() { const n = T.list.length - Object.keys(T.ans).length; if (!n || confirm(L(`${num(n)}টি প্রশ্নের উত্তর বাকি। জমা দেবে?`, `${n} questions are unanswered. Submit?`))) finish(); },
    show(v) { S.only = S.only === v ? '' : v; const y = scrollY; render(); window.scrollTo(0, y); }
  };
  document.addEventListener('click', e => { const el = e.target.closest?.('[data-mk]'); if (el && acts[el.dataset.mk]) acts[el.dataset.mk](el.dataset.v, el); });
  document.addEventListener('change', e => { const s = e.target.dataset?.mkSub; if (s !== undefined) { S.subs[e.target.checked ? 'add' : 'delete'](Number(s)); document.querySelector('.mk-start').disabled = !S.subs.size; } else if (e.target.id === 'mkMem') S.mem = e.target.checked; });
  async function open() { failed = false; if (!T) { T = keep() || null; if (T && !T.done && Date.now() >= T.end) { I ||= await window.ektuporiExams.index().catch(() => null); finish(); } } render(); if (I) return; try { I = await window.ektuporiExams.index(); } catch { failed = true; } render(); }
  window.addEventListener('ektupori:languagechange', () => { if (here()) { const y = scrollY; render(); window.scrollTo(0, y); } });
  titles.mock = ['মডেল টেস্ট', ''];
  const previousRender = renderPage;
  renderPage = async function () { if (currentPage !== 'mock') return previousRender(); await open(); };
})();
