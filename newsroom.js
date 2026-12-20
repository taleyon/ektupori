// Newspaper page: a ten-minute routine instead of a bare reader. One piece, five words, three facts,
// one paragraph translated, and yesterday's words asked again. Days live in the settings record newsRoutine;
// words go into the ordinary vocabulary store.
(function () {
  'use strict';
  const isEn = () => window.ektuporiPreferences?.language === 'en';
  const L = (bn, en) => isEn() ? en : bn;
  const num = v => isEn() ? String(v) : String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PAPERS = [['The Daily Star', 'https://www.thedailystar.net/opinion', 'সম্পাদকীয় ও মতামত; English শব্দের জন্য সবচেয়ে ভালো', 'Editorials and opinion; best for English words'], ['প্রথম আলো', 'https://www.prothomalo.com/opinion', 'মতামত; বাংলা অনুবাদ ও লিখিত পরীক্ষার জন্য', 'Opinion; good for Bangla translation and written exams', 'Prothom Alo'], ['The Business Standard', 'https://www.tbsnews.net/economy', 'অর্থনীতি ও প্রকল্পের সংখ্যা', 'Economy and project figures']];
  const REC = 'newsRoutine', MINUTES = 10; let P = null, clock = 0, ends = 0, left = MINUTES * 60, open = new Set();
  const here = () => currentPage === 'newspapers';
  const stamp = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const blank = () => ({ source: PAPERS[0][0], title: '', url: '', facts: ['', '', ''], para: '', trans: '', words: [] });
  const day = () => ({ ...blank(), ...P.days[stamp()] });
  const write = async d => { P.days[stamp()] = d; await put('settings', P); };
  const word = id => allVocabulary.find(v => v.id === id);
  // Words from the most recent earlier day are asked again today.
  const before = () => { const d = Object.keys(P.days).filter(k => k < stamp() && P.days[k].words?.some(word)).sort().pop(); return d ? P.days[d].words.map(word).filter(Boolean) : []; };
  const steps = d => [!!d.title, d.words.length >= 5, d.facts.every(x => x.trim()), !!(d.para.trim() && d.trans.trim())];
  function streak() { let n = 0; const d = new Date(), full = k => P.days[k] && steps({ ...blank(), ...P.days[k] }).every(Boolean); if (!full(stamp(d))) d.setDate(d.getDate() - 1); while (full(stamp(d))) { n++; d.setDate(d.getDate() - 1); } return n; }
  const time = () => num(`${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`);
  function tick() { clearInterval(clock); clock = setInterval(() => { left = Math.max(0, Math.round((ends - Date.now()) / 1000)); const el = document.getElementById('nwTime'); if (el) el.textContent = time(); if (!left) { clearInterval(clock); ends = 0; if (here()) toast(L('১০ মিনিট শেষ। যা বাকি আছে শেষ করে নাও।', 'Ten minutes are up. Finish what is left.')); const b = document.querySelector('[data-nw=clock]'); if (b) b.textContent = L('আবার ১০ মিনিট', 'Another 10 minutes'); } }, 1000); }
  const head = (n, done, t, note) => `<header><i class="${done ? 'done' : ''}">${done ? '✓' : num(n)}</i><div><h2>${t}</h2><p>${note}</p></div></header>`;
  function html() {
    const d = day(), s = steps(d), done = s.filter(Boolean).length, old = before(), past = Object.keys(P.days).filter(k => k < stamp()).sort().reverse().slice(0, 14), run = streak();
    return `<section class="mm-today"><div><h2>${done === 4 ? L('আজকের পত্রিকা শেষ', 'Today’s paper is done') : L('১০ মিনিটে আজকের পত্রিকা', 'Today’s paper in 10 minutes')}</h2><p>${L(`৪ ধাপের ${num(done)}টি শেষ`, `${done} of 4 steps done`)}${run ? L(`, টানা ${num(run)} দিন`, `, ${run} ${run === 1 ? 'day' : 'days'} in a row`) : ''}</p></div><div class="mm-go"><b id="nwTime" class="nw-time">${time()}</b><button class="btn" type="button" data-nw="clock">${ends ? L('থামাও', 'Stop') : L('সময় শুরু', 'Start the clock')}</button></div></section>
      ${old.length ? `<section class="wd-sheet nw-old"><h2>${L('আগে মনে করো: গতবারের শব্দ', 'First, last time’s words')}</h2><div>${old.map(v => { const on = open.has(v.id); return `<div class="nw-card"><b>${h(v.word)}</b>${on ? `<span>${h(v.meaning)}</span><div><button type="button" data-nw="know" data-v="${h(v.id)}">${L('মনে ছিল', 'Knew it')}</button><button type="button" data-nw="forgot" data-v="${h(v.id)}">${L('ভুলে গেছি', 'Forgot')}</button></div>` : d.asked?.includes(v.id) ? `<span>${L('দেখা হয়েছে', 'Checked')}</span>` : `<button type="button" data-nw="flip" data-v="${h(v.id)}">${L('অর্থ দেখো', 'Show meaning')}</button>`}</div>`; }).join('')}</div></section>` : ''}
      <section class="wd-sheet nw-step">${head(1, s[0], L('একটি লেখা পড়ো', 'Read one piece'), L('পুরো পত্রিকা নয়, একটি সম্পাদকীয় বা মতামত।', 'One editorial or opinion piece, not the whole paper.'))}
        <div class="nw-papers">${PAPERS.map(p => `<a href="${p[1]}" target="_blank" rel="noopener noreferrer"><b>${L(p[0], p[4] || p[0])}</b><span>${L(p[2], p[3])}</span></a>`).join('')}</div>
        <div class="nw-grid"><label>${L('পত্রিকা', 'Paper')}<input class="field" id="nwSource" list="nwPapers" value="${h(d.source)}"><datalist id="nwPapers">${PAPERS.map(p => `<option value="${L(p[0], p[4] || p[0])}">`).join('')}</datalist></label><label>${L('লেখার শিরোনাম', 'Headline')}<input class="field" id="nwTitle" value="${h(d.title)}"></label><label>${L('link (না দিলেও চলবে)', 'Link (optional)')}<input class="field" id="nwUrl" type="url" inputmode="url" value="${h(d.url)}"></label></div></section>
      <section class="wd-sheet nw-step">${head(2, s[1], L('৫টি নতুন শব্দ', 'Five new words'), L('কাল এই শব্দগুলোই আবার জিজ্ঞেস করা হবে।', 'You will be asked these again next time.'))}
        ${d.words.length ? `<ul class="nw-words">${d.words.map(word).filter(Boolean).map(v => `<li><b>${h(v.word)}</b><span>${h(v.meaning)}</span><button type="button" data-nw="drop" data-v="${h(v.id)}" aria-label="${L('বাদ দাও', 'Remove')}: ${h(v.word)}">×</button></li>`).join('')}</ul>` : ''}
        <form id="nwWordForm" class="nw-grid"><label>${L('শব্দ', 'Word')}<input class="field" id="nwWord" required maxlength="80" autocomplete="off" list="nwHints"><datalist id="nwHints"></datalist></label><label>${L('অর্থ', 'Meaning')}<input class="field" id="nwMeaning" required maxlength="200" autocomplete="off"></label><label>${L('যে বাক্যে পেয়েছ (না দিলেও চলবে)', 'The sentence you found it in (optional)')}<input class="field" id="nwExample" maxlength="300" autocomplete="off"></label><button class="btn btn-primary" type="submit">${L('শব্দ রাখো', 'Save word')}</button></form></section>
      <section class="wd-sheet nw-step">${head(3, s[2], L('৩টি তথ্য', 'Three facts'), L('পরীক্ষায় আসার মতো: নাম, সংখ্যা, তারিখ, স্থান, চুক্তি।', 'Things an exam could ask: names, figures, dates, places, agreements.'))}
        <div class="nw-facts">${d.facts.map((x, i) => `<label><span>${num(i + 1)}</span><input class="field" data-nw-fact="${i}" value="${h(x)}" aria-label="${L(`তথ্য ${num(i + 1)}`, `Fact ${i + 1}`)}" placeholder="${[L('কে বা কী', 'Who or what'), L('কত বা কবে', 'How much or when'), L('কেন গুরুত্বপূর্ণ', 'Why it matters')][i]}"></label>`).join('')}</div></section>
      <section class="wd-sheet nw-step">${head(4, s[3], L('একটি অনুচ্ছেদ অনুবাদ', 'Translate one paragraph'), L('২-৩ বাক্যই যথেষ্ট।', 'Two or three sentences are enough.'))}
        <div class="nw-two"><label>${L('মূল লেখা', 'Original')}<textarea class="field" id="nwPara" rows="5">${h(d.para)}</textarea></label><label>${L('তোমার অনুবাদ', 'Your translation')}<textarea class="field" id="nwTrans" rows="5">${h(d.trans)}</textarea></label></div><button class="nw-link" type="button" data-page="translate">${L('অনুবাদের নিয়ম দেখো', 'See the translation rules')}</button></section>
      ${past.length ? `<section class="wd-sheet"><h2>${L('আগের দিনগুলো', 'Earlier days')}</h2>${past.map(k => { const x = { ...blank(), ...P.days[k] }, w = x.words.map(word).filter(Boolean); return `<details class="nw-past"><summary><b>${num(k.split('-').reverse().join('/'))}</b> <span>${h(x.title || L('শিরোনাম নেই', 'No headline'))}</span></summary>${w.length ? `<p>${w.map(v => `<b>${h(v.word)}</b>: ${h(v.meaning)}`).join('; ')}</p>` : ''}${x.facts.filter(Boolean).length ? `<ul>${x.facts.filter(Boolean).map(f => `<li>${h(f)}</li>`).join('')}</ul>` : ''}${x.trans ? `<p>${h(x.trans)}</p>` : ''}</details>`; }).join('')}</section>` : ''}`;
  }
  function render() { if (here() && P) document.getElementById('content').innerHTML = `<div class="wd ex nw" data-preserve-language>${html()}</div>`; }
  const val = id => document.getElementById(id)?.value.trim() ?? '';
  const safe = v => { try { const u = new URL(v); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch { return ''; } };
  const read = () => ({ ...day(), source: val('nwSource') || PAPERS[0][0], title: val('nwTitle'), url: safe(val('nwUrl')), facts: [...document.querySelectorAll('[data-nw-fact]')].map(x => x.value.trim()), para: val('nwPara'), trans: val('nwTrans') });
  const stay = () => { const y = scrollY, a = document.activeElement?.id; render(); window.scrollTo(0, y); if (a) document.getElementById(a)?.focus({ preventScroll: true }); };
  async function review(id, known) { const d = read(), v = word(id); open.delete(id); d.asked = [...new Set([...(d.asked || []), id])]; if (v) await put('vocabulary', { ...v, known, reviewCount: (v.reviewCount || 0) + 1 }); await write(d); await refreshStores(['vocabulary']); stay(); }
  const acts = {
    clock() { if (ends) { ends = 0; clearInterval(clock); } else { if (!left) left = MINUTES * 60; ends = Date.now() + left * 1000; tick(); } const b = document.querySelector('[data-nw=clock]'); b.textContent = ends ? L('থামাও', 'Stop') : L('আবার চালাও', 'Resume'); document.getElementById('nwTime').textContent = time(); },
    async flip(v) { await write(read()); open.add(v); stay(); }, know: v => review(v, true), forgot: v => review(v, false),
    async drop(v) { const d = read(); d.words = d.words.filter(x => x !== v); await write(d); stay(); }
  };
  document.addEventListener('click', e => { const el = e.target.closest?.('[data-nw]'); if (el && acts[el.dataset.nw]) acts[el.dataset.nw](el.dataset.v); });
  document.addEventListener('change', async e => {
    if (!here() || !e.target.closest?.('.nw')) return; if (e.target.id === 'nwUrl' && e.target.value.trim() && !safe(e.target.value.trim())) toast(L('link-টি ঠিক নেই। https:// দিয়ে শুরু করো।', 'That link is not valid. Start with https://.'));
    if (e.target.closest('#nwWordForm')) return; await write(read());
    document.querySelectorAll('.nw-step > header i').forEach((i, n) => { const ok = steps(day())[n]; i.className = ok ? 'done' : ''; i.textContent = ok ? '✓' : num(n + 1); }); const p = document.querySelector('.nw .mm-today p'); if (p) { const t = document.createElement('div'); t.innerHTML = html(); p.textContent = t.querySelector('.mm-today p').textContent; document.querySelector('.nw .mm-today h2').textContent = t.querySelector('.mm-today h2').textContent; }
  });
  // The word list already knows many words: fill the meaning in when the word is one of them.
  document.addEventListener('input', e => { if (e.target.id !== 'nwWord') return; const w = e.target.value.trim().toLowerCase(), m = document.getElementById('nwMeaning'), r = window.ektuporiMemory?.data()?.word.find(x => x[0] === w); if (r && (!m.value || m.dataset.auto)) { m.value = r[1]; m.dataset.auto = '1'; } else if (!r && m.dataset.auto) { m.value = ''; delete m.dataset.auto; } });
  document.addEventListener('submit', async e => {
    if (e.target.id !== 'nwWordForm') return; e.preventDefault(); const w = val('nwWord'), meaning = val('nwMeaning'); if (!w || !meaning) return; const d = read(), same = allVocabulary.find(v => (v.word || '').toLowerCase() === w.toLowerCase());
    if (same && d.words.includes(same.id)) return toast(L('শব্দটি আজকের তালিকায় আছে।', 'That word is already on today’s list.'));
    const row = same || { id: id(), word: w, meaning, synonym: '', antonym: '', example: val('nwExample'), sourceType: 'newspaper', sourceName: d.source, sourceTitle: d.title, sourceUrl: d.url, addedAt: Date.now(), reviewCount: 0, known: false };
    if (!same) await put('vocabulary', row); d.words = [...d.words, row.id]; await write(d); await refreshStores(['vocabulary']); render(); document.getElementById('nwWord').focus(); if (same) toast(L('শব্দটি আগেই ছিল, আজকের তালিকায় যোগ হলো।', 'You already had that word; it is now on today’s list.'));
  });
  window.addEventListener('ektupori:languagechange', async () => { if (here() && P) { await write(read()); render(); } });
  const previousRender = renderPage;
  renderPage = async function () {
    if (currentPage !== 'newspapers') return previousRender();
    await refreshStores(['settings', 'vocabulary']); P = allSettings.find(x => x.id === REC) || { id: REC, days: {} }; render(); window.ektuporiMemory?.load().catch(() => {});
  };
})();
