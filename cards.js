// Flashcards: the "শব্দ কার্ড" page. Every memorise list, the memory tricks and the learner's own words
// become decks of cards that turn over. After turning a card, the learner says how well they knew it,
// and the card comes back after a gap that grows each time it is remembered (spaced repetition).
// Progress lives in the settings record "cardProgress", so it is backed up with everything else.
(function () {
  'use strict';
  const isEn = () => window.ektuporiPreferences?.language === 'en';
  const L = (bn, en) => isEn() ? en : bn;
  const num = v => isEn() ? String(v) : String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const REC = 'cardProgress', NEW_SESSION = 20, MAX_IVL = 365;
  const GROUPS = [
    ['en', 'English', 'English', ['word', 'idiom', 'gv', 'one', 'prep', 'spell']],
    ['bn', 'বাংলা ভাষা', 'Bangla', ['bsyn', 'bopp', 'bone', 'bidiom', 'bprov', 'bspell', 'bpron']],
    ['trick', 'মনে রাখার কৌশল', 'Memory tricks', ['trick']],
    ['gk', 'সাধারণ জ্ঞান', 'General knowledge', ['hist', 'wld', 'sci', 'ict', 'abbr', 'inv']],
    ['lit', 'সাহিত্য', 'Literature', ['quote', 'char', 'term']],
    ['mine', 'আমার শব্দ', 'My words', ['mine']]
  ];
  const groupOf = k => GROUPS.find(g => g[3].includes(k))[0];
  const today = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  let D = null, TR = null, P = null, failed = false;

  // ---------- data ----------
  async function load() {
    const M = window.ektuporiMemory;
    if (!D) { await M.load(); D = M.data(); }
    if (!TR) { const r = await fetch('./world/tricks.json'); if (!r.ok) throw new Error('tricks'); TR = await r.json(); }
    await refreshStores(['settings', 'vocabulary']);
    P = { id: REC, items: {}, day: 0, newToday: 0, perDay: 20, log: {}, ...(allSettings.find(x => x.id === REC) || {}) };
    if (P.day !== today()) { P.day = today(); P.newToday = 0; }
  }
  const save = () => put('settings', P);
  const deckName = k => k === 'trick' ? L('মনে রাখার কৌশল', 'Memory tricks') : k === 'mine' ? L('আমার শব্দ', 'My words') : (x => L(x[1], x[2]))(window.ektuporiMemory.decks.find(d => d[0] === k));
  function rows(k) {
    if (k === 'trick') return TR;
    if (k === 'mine') return allVocabulary.slice().sort((a, b) => (a.addedAt || 0) - (b.addedAt || 0));
    return D[k] || [];
  }
  const keyOf = (k, r) => k === 'mine' ? 'mine:' + r.id : k === 'trick' ? 'trick:' + r[3] : k + ':' + r[0];
  const state = key => P.items[key];
  const isDue = key => { const s = state(key); return s && s[0] <= today(); };
  function deckStats(k) {
    const list = rows(k); let seen = 0, due = 0, sure = 0;
    for (const r of list) { const s = state(keyOf(k, r)); if (!s) continue; seen++; if (s[0] <= today()) due++; if (s[1] >= 21) sure++; }
    return { total: list.length, seen, due, sure, fresh: list.length - seen };
  }

  // ---------- spaced repetition ----------
  // state = [due day, interval in days, times reviewed, times forgotten]
  function next(s, grade) {
    const ivl = s ? s[1] : 0;
    if (grade === 0) return 0;
    if (!s || ivl === 0) return [1, 1, 3, 5][grade];
    return Math.min(MAX_IVL, [0, Math.max(1, Math.round(ivl * 1.2)), Math.max(ivl + 1, Math.round(ivl * 2.5)), Math.max(ivl + 2, Math.round(ivl * 3.5))][grade]);
  }
  const gap = d => d === 0 ? L('আজই আবার', 'again today') : d === 1 ? L('কাল', 'tomorrow') : d < 30 ? L(`${num(d)} দিন পর`, `in ${d} days`) : d < 365 ? L(`${num(Math.round(d / 30))} মাস পর`, `in ${Math.round(d / 30)} months`) : L('১ বছর পর', 'in a year');

  // ---------- what a card shows ----------
  const list = s => !s || s === '-' ? [] : String(s).split(/,\s*/).filter(Boolean);
  const prepFront = s => h(s).replace(/ \/ ~.*?~/g, '').replace(/~(.*?)~/g, '<span class="fc-blank">&nbsp;</span>');
  const prepBack = s => h(s).replace(/~(.*?)~/g, '<mark>$1</mark>');
  function front(k, r) {
    const ask = (q, big, lang) => `<p class="fc-ask">${q}</p><p class="fc-big" ${lang ? `lang="${lang}"` : ''}>${big}</p>`;
    switch (k) {
      case 'word': return ask(L('এই শব্দের অর্থ কী?', 'What does it mean?'), h(r[0]) + (r[5] ? ` <small>${h(r[5])}</small>` : ''), 'en');
      case 'prep': return ask(`${L('কোন preposition বসবে?', 'Which preposition?')} <span>${h(r[1])}</span>`, prepFront(r[0]), 'en');
      case 'idiom': case 'gv': return ask(L('অর্থ কী?', 'What does it mean?'), h(r[0]), 'en');
      case 'one': return ask(L('এক কথায় কী বলে?', 'One word for:'), h(r[2]), 'en');
      case 'term': return ask(L('এই literary term-এর মানে কী?', 'What is this term?'), h(r[0]), 'en');
      case 'spell': return ask(L('এই বানানগুলো ভুল। শুদ্ধ বানান কী?', 'These are wrong. What is the right spelling?'), `<s>${list(r[1]).map(h).join('</s> <s>')}</s>`, 'en');
      case 'bspell': return ask(L('এই বানানটি ভুল। শুদ্ধ বানান কী?', 'This spelling is wrong. What is right?'), `<s>${h(r[1])}</s>`);
      case 'quote': return ask(L('কার লেখা, কোন রচনার?', 'Who wrote it, in which work?'), `“${h(r[0])}”`, 'en');
      case 'char': return ask(L('কোন রচনার চরিত্র?', 'Which work is this character from?'), h(r[0]));
      case 'inv': return ask(L('কে আবিষ্কার করেন?', 'Who invented or discovered it?'), h(r[0]));
      case 'abbr': return ask(L('পূর্ণরূপ কী?', 'What does it stand for?'), h(r[0]));
      case 'bopp': return ask(L('বিপরীত শব্দ কী?', 'Opposite?'), h(r[0]));
      case 'bsyn': return ask(L('সমার্থক শব্দ বলো', 'Give synonyms'), h(r[0]));
      case 'bone': return ask(L('এক কথায় প্রকাশ করো', 'In one word'), h(r[0]));
      case 'bidiom': return ask(L('বাগধারার অর্থ কী?', 'What does the idiom mean?'), h(r[0]));
      case 'bprov': return ask(L('প্রবাদের মানে কী?', 'What does the proverb mean?'), h(r[0]));
      case 'bpron': return ask(L('উচ্চারণ কী?', 'How is it pronounced?'), h(r[0]));
      case 'trick': return ask(L('কৌশলটা মনে আছে?', 'Remember the trick?'), h(L(r[1], r[2])));
      case 'mine': return ask(L('এই শব্দের অর্থ কী?', 'What does it mean?'), h(r.word), /[a-z]/i.test(r.word) ? 'en' : '');
      default: return ask('', h(r[0]));
    }
  }
  function back(k, r) {
    if (k === 'trick') return `<p class="fc-ans fc-cue">${h(r[3])}</p><dl class="fc-keys">${r[4].map(([a, b]) => `<div><dt>${h(a)}</dt><dd>${h(b)}</dd></div>`).join('')}</dl>${r[5] ? `<p class="fc-note">${h(r[5])}</p>` : ''}`;
    if (k === 'mine') return `<p class="fc-ans">${h(r.meaning)}</p><dl class="wd-facts">${r.synonym ? `<div><dt>Synonym</dt><dd>${h(r.synonym)}</dd></div>` : ''}${r.antonym ? `<div><dt>Antonym</dt><dd>${h(r.antonym)}</dd></div>` : ''}${r.example ? `<div><dt>${L('উদাহরণ', 'Example')}</dt><dd lang="en">${h(r.example)}</dd></div>` : ''}</dl>`;
    const big = { word: h(r[1]), prep: prepBack(r[0]), idiom: h(r[1]), gv: h(r[1]), one: h(r[0]), spell: h(r[0]), bspell: h(r[0]), bone: h(r[1]), bopp: h(r[1]), abbr: h(r[1]), inv: h(r[1]), quote: h(r[1]), char: h(r[1]), bidiom: h(r[1]), bprov: h(r[1]), bpron: h(r[1]), term: h(r[1]), sci: h(r[1]), ict: h(r[1]), hist: h(r[1]), wld: h(r[1]), bsyn: h(list(r[1]).slice(0, 4).join(', ')) }[k];
    // The big answer is not repeated as the first line of the details below it.
    let more = window.ektuporiMemory.details(k, r);
    if (big) more = more.replace(new RegExp(`<div><dt>[^<]*</dt><dd class="hi">${big.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</dd></div>`), '');
    return `${big ? `<p class="fc-ans">${big}</p>` : ''}${more}`;
  }
  const speakable = k => ['word', 'idiom', 'gv', 'one', 'spell', 'term'].includes(k) || k === 'mine';
  function speak(text) { try { const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = .9; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { toast(L('এই browser-এ উচ্চারণ শোনানো যায় না।', 'This browser cannot read aloud.')); } }

  // ---------- sessions ----------
  const S = { view: 'home', run: null, open: '', q: '', legacy: false };
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function build(decks, newLimit) {
    const due = [], fresh = [];
    for (const k of decks) for (const r of rows(k)) { const key = keyOf(k, r), s = state(key); if (!s) fresh.push([k, r]); else if (s[0] <= today()) due.push([k, r]); }
    // New cards: those asked in past papers first, then in list order, a few from each deck in turn.
    const by = decks.map(k => fresh.filter(x => x[0] === k).sort((a, b) => k === 'mine' || k === 'trick' ? 0 : ((b[1].at(-1) || []).length - (a[1].at(-1) || []).length))), add = [];
    for (let i = 0; add.length < newLimit && by.some(l => i < l.length); i++) for (const l of by) if (i < l.length && add.length < newLimit) add.push(l[i]);
    const q = shuffle(due).slice(0, 200), out = [];
    // Mix: after every four reviews, one new card.
    while (q.length || add.length) { out.push(...q.splice(0, 4)); if (add.length) out.push(add.shift()); }
    return out;
  }
  function start(decks, label) {
    const left = Math.max(0, P.perDay - P.newToday), items = build(decks, decks.length === 1 ? NEW_SESSION : left);
    if (!items.length) return toast(L('এখন দেখার মতো কোনো কার্ড নেই। কাল আবার এসো, বা অন্য ডেক বেছে নাও।', 'No cards due now. Come back tomorrow or pick another deck.'));
    S.run = { label, decks, queue: items, i: 0, flipped: false, seen: 0, again: 0, done: 0, total: items.length, fresh: items.filter(([k, r]) => !state(keyOf(k, r))).length };
    S.view = 'study'; render(); window.scrollTo(0, 0);
  }
  async function grade(g) {
    const run = S.run, [k, r] = run.queue[run.i], key = keyOf(k, r), old = state(key), ivl = next(old, g), wasNew = !old;
    P.items[key] = [today() + ivl, ivl, (old?.[2] || 0) + 1, (old?.[3] || 0) + (g === 0 && old ? 1 : 0)];
    if (wasNew) P.newToday++;
    P.log[today()] = (P.log[today()] || 0) + 1;
    for (const d of Object.keys(P.log)) if (+d < today() - 60) delete P.log[d];
    run.seen++;
    if (g === 0) { run.again++; run.queue.splice(Math.min(run.queue.length, run.i + 4), 0, [k, r]); } else run.done++;
    run.i++; run.flipped = false;
    await save();
    render();
  }

  // ---------- views ----------
  const streak = () => { let n = 0; for (let d = today() - (P.log[today()] ? 0 : 1); P.log[d]; d--) n++; return n; };
  function week() {
    const days = [...Array(7)].map((_, i) => today() - 6 + i), max = Math.max(5, ...days.map(d => P.log[d] || 0));
    const name = d => new Date(d * 864e5).toLocaleDateString(isEn() ? 'en-GB' : 'bn-BD', { weekday: 'narrow' });
    return `<div class="fc-week" aria-label="${L('গত ৭ দিনে দেখা কার্ড', 'Cards reviewed in the last 7 days')}">${days.map(d => `<div><i style="--h:${(P.log[d] || 0) / max * 100}%" title="${num(P.log[d] || 0)}"></i><span>${name(d)}</span></div>`).join('')}</div>`;
  }
  function home() {
    const all = GROUPS.flatMap(g => g[3]), st = Object.fromEntries(all.map(k => [k, deckStats(k)])), due = all.reduce((s, k) => s + st[k].due, 0), left = Math.max(0, P.perDay - P.newToday), sk = streak();
    const tile = k => { const s = st[k]; return `<article class="fc-deck" data-g="${groupOf(k)}"><button type="button" class="fc-deck-main" data-fc="deck" data-v="${k}"><b>${h(deckName(k))}</b><span>${L(`${num(s.total)}টি কার্ড`, `${s.total} cards`)}${s.due ? ` · <em>${L(`আজ ${num(s.due)}টি`, `${s.due} due`)}</em>` : ''}</span><i class="fc-bar"><i style="--w:${s.total ? s.seen / s.total * 100 : 0}%"></i><i style="--w:${s.total ? s.sure / s.total * 100 : 0}%"></i></i></button><button type="button" class="fc-deck-list" data-fc="browse" data-v="${k}" aria-label="${L(`${deckName(k)}: সব কার্ড দেখো`, `${deckName(k)}: see all cards`)}">${L('তালিকা', 'List')}</button></article>`; };
    return `<section class="fc-hero">
        <div class="fc-hero-text"><h2>${due || left ? L('আজকের কার্ড', 'Today’s cards') : L('আজকের কাজ শেষ', 'All done for today')}</h2>
          <p>${L(`রিভিউ বাকি <b>${num(due)}</b>টি, নতুন শিখতে পারো আরও <b>${num(left)}</b>টি।`, `<b>${due}</b> to review and <b>${left}</b> new to learn.`)}</p>
          <p class="fc-why">${L('কার্ড উল্টানোর আগে নিজে মনে করার চেষ্টা করো। যেটা মনে পড়ে, সেটা দেরিতে ফিরে আসে; যেটা ভুলে যাও, সেটা তাড়াতাড়ি।', 'Try to recall before you turn the card. What you remember comes back later; what you forget comes back sooner.')}</p>
          <div class="fc-hero-act"><button class="btn btn-primary" type="button" data-fc="today" ${due || left ? '' : 'disabled'}>${L('শুরু করো', 'Start')}</button>
          <label class="fc-per">${L('দিনে নতুন কার্ড', 'New cards a day')} <select data-fc-per>${[10, 20, 30, 50].map(n => `<option value="${n}" ${P.perDay === n ? 'selected' : ''}>${num(n)}</option>`).join('')}</select></label></div></div>
        <div class="fc-hero-side"><p class="fc-streak"><b>${num(sk)}</b><span>${L('দিন টানা', sk === 1 ? 'day in a row' : 'days in a row')}</span></p>${week()}</div>
      </section>
      ${GROUPS.map(([g, bn, en, ks]) => `<section class="fc-group" data-g="${g}"><h2>${L(bn, en)}</h2><div class="fc-decks">${ks.map(tile).join('')}</div>${g === 'mine' ? mineForm() : ''}</section>`).join('')}
      <p class="fc-foot">${L('পুরোনো শব্দ-তালিকা ও নিজের শব্দ দিয়ে পরীক্ষা', 'The old word list and test with your own words')}: <button type="button" class="fc-link" data-fc="legacy">${L('খোলো', 'open')}</button></p>`;
  }
  function mineForm() {
    return `<details class="fc-add"${allVocabulary.length ? '' : ' open'}><summary>${L('নতুন শব্দ যোগ করো', 'Add a word')}</summary><form class="fc-form" data-fc-form>
      <label><span>${L('শব্দ', 'Word')}</span><input name="word" required autocomplete="off" lang="en" placeholder="abundant"></label>
      <label><span>${L('অর্থ', 'Meaning')}</span><input name="meaning" required autocomplete="off" placeholder="${L('প্রচুর', 'plentiful')}"></label>
      <label><span>Synonym</span><input name="synonym" autocomplete="off" lang="en"></label><label><span>Antonym</span><input name="antonym" autocomplete="off" lang="en"></label>
      <label class="wide"><span>${L('উদাহরণ বাক্য', 'Example sentence')}</span><input name="example" autocomplete="off" lang="en"></label>
      <button class="btn btn-primary" type="submit">${L('কার্ড বানাও', 'Make the card')}</button></form>
      <p class="fc-foot">${L('অনেক শব্দ একসঙ্গে যোগ করতে পুরোনো তালিকার “Bulk Import” ব্যবহার করো: এক লাইনে word | অর্থ | synonym | antonym | উদাহরণ।', 'To add many at once, use “Bulk Import” in the old list: one per line, word | meaning | synonym | antonym | example.')}</p></details>`;
  }
  function study() {
    const run = S.run, total = run.queue.length;
    if (run.i >= total) {
      const tomorrow = Object.values(P.items).filter(s => s[0] === today() + 1).length;
      return `<div class="fc-done"><h2>${L('এই দফা শেষ!', 'Session done!')}</h2><p>${L(`${num(run.done)}টি কার্ড শেষ করলে; ${num(run.again)} বার “আবার” দেখতে হয়েছে।`, `You finished ${run.done} cards and repeated ${run.again}.`)}</p><p>${L(`কাল দেখার জন্য তৈরি থাকবে ${num(tomorrow)}টি কার্ড।`, `${tomorrow} cards will be waiting tomorrow.`)}</p><div class="fc-hero-act"><button class="btn btn-primary" type="button" data-fc="home">${L('সব ডেকে ফেরো', 'Back to decks')}</button>${run.decks.length === 1 ? `<button class="btn btn-outline" type="button" data-fc="deck" data-v="${run.decks[0]}">${L('আরও ২০টি', '20 more')}</button>` : ''}</div></div>`;
    }
    const [k, r] = run.queue[run.i], key = keyOf(k, r), s = state(key), word = k === 'mine' ? r.word : r[0];
    const grades = [[0, L('আবার', 'Again'), 'again'], [1, L('কঠিন', 'Hard'), 'hard'], [2, L('পেরেছি', 'Good'), 'good'], [3, L('খুব সহজ', 'Easy'), 'easy']];
    return `<div class="fc-top"><button type="button" class="tp-back" data-fc="home">${L('সব ডেক', 'All decks')}</button><span>${h(run.label)}</span><b>${num(Math.min(run.i + 1, total))}/${num(total)}</b></div>
      <div class="fc-progress" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${run.i}"><i style="--w:${run.i / total * 100}%"></i></div>
      <div class="fc-stage">
        <div class="fc-card${run.flipped ? ' is-flipped' : ''}" data-g="${groupOf(k)}">
          <button type="button" class="fc-face fc-front" data-fc="flip" ${run.flipped ? 'tabindex="-1" aria-hidden="true"' : ''} aria-label="${L('কার্ড উল্টাও', 'Turn the card')}"><span class="fc-chip">${h(deckName(k))}${s ? '' : ` · ${L('নতুন', 'new')}`}</span>${front(k, r)}<span class="fc-hint">${L('মনে করো, তারপর চাপো বা Space', 'Recall, then tap or press Space')}</span></button>
          <div class="fc-face fc-back" ${run.flipped ? '' : 'aria-hidden="true"'}><span class="fc-chip">${h(deckName(k))}</span><div class="fc-q">${front(k, r)}</div>${run.flipped ? back(k, r) : ''}${run.flipped && window.ektuporiReport && k !== 'mine' ? window.ektuporiReport.button('card:' + key, word, [], -1, '') : ''}</div>
        </div>
      </div>
      <div class="fc-actions">${run.flipped ? grades.map(([g, t, c]) => `<button type="button" class="fc-grade ${c}" data-fc="grade" data-v="${g}"><b>${t}</b><span>${gap(next(s, g))}</span><kbd>${num(g + 1)}</kbd></button>`).join('') : `<button type="button" class="btn btn-primary fc-show" data-fc="flip">${L('উত্তর দেখো', 'Show answer')}</button>`}${speakable(k) ? `<button type="button" class="fc-say" data-fc="say" data-v="${h(word.replace(/~/g, ''))}" aria-label="${L('উচ্চারণ শোনো', 'Hear it')}">🔊</button>` : ''}</div>`;
  }
  function browse() {
    const k = S.open, all = rows(k), q = S.q.trim().toLowerCase(), shown = all.filter(r => !q || JSON.stringify(k === 'mine' ? [r.word, r.meaning] : r).toLowerCase().includes(q)).slice(0, 300);
    const tag = r => { const s = state(keyOf(k, r)); return !s ? `<i class="fc-st new">${L('নতুন', 'New')}</i>` : s[1] >= 21 ? `<i class="fc-st sure">${L('পাকা', 'Known')}</i>` : `<i class="fc-st learn">${L('শিখছি', 'Learning')}</i>`; };
    return `<div class="fc-top"><button type="button" class="tp-back" data-fc="home">${L('সব ডেক', 'All decks')}</button><span>${h(deckName(k))}</span><b>${num(all.length)}</b></div>
      <div class="fc-tools"><input type="search" data-fc-q value="${h(S.q)}" placeholder="${L('খুঁজুন…', 'Search…')}" aria-label="${L('এই ডেকে খুঁজুন', 'Search this deck')}"><button class="btn btn-primary" type="button" data-fc="deck" data-v="${k}">${L('কার্ড পড়ো', 'Study')}</button></div>
      ${k === 'mine' && !all.length ? `<div class="wd-wait"><p>${L('এখনো নিজের কোনো শব্দ নেই। পত্রিকা পড়তে গিয়ে বা প্রশ্নে নতুন শব্দ পেলে এখানে যোগ করো।', 'No words of your own yet. Add new words you meet in the newspaper or in questions.')}</p></div>` : ''}
      <ol class="fc-list">${shown.map((r, i) => `<li><details><summary>${tag(r)}<span>${k === 'mine' ? h(r.word) : front(k, r).replace(/<p class="fc-ask">.*?<\/p>/, '').replace(/<\/?p[^>]*>/g, '')}</span></summary><div class="fc-list-back">${back(k, r)}${k === 'mine' ? `<button class="btn btn-outline" type="button" data-fc="del" data-v="${h(r.id)}">${L('মুছে ফেলো', 'Delete')}</button>` : ''}</div></details></li>`).join('')}</ol>
      ${all.length > shown.length && !q ? `<p class="fc-foot">${L(`প্রথম ${num(shown.length)}টি দেখানো হলো; খুঁজে বাকিগুলো পাবে।`, `Showing the first ${shown.length}; search to find the rest.`)}</p>` : ''}`;
  }
  function render() {
    if (currentPage !== 'vocabulary' || S.legacy) return;
    const c = document.getElementById('content');
    if (failed) { c.innerHTML = `<div class="wd"><div class="wd-wait"><p>${L('কার্ড খোলা গেল না। Internet দেখে আবার চেষ্টা করো।', 'Could not open the cards. Check your connection and try again.')}</p><button class="btn btn-primary" type="button" data-fc="retry">${L('আবার চেষ্টা করো', 'Try again')}</button></div></div>`; return; }
    if (!P) { c.innerHTML = `<div class="wd"><div class="wd-wait">${L('কার্ড সাজানো হচ্ছে…', 'Laying out the cards…')}</div></div>`; return; }
    c.innerHTML = `<div class="wd fc" data-preserve-language>${S.view === 'study' ? study() : S.view === 'browse' ? browse() : home()}</div>`;
    if (S.view === 'study') document.querySelector(S.run?.flipped ? '.fc-grade.good' : '.fc-front')?.focus({ preventScroll: true });
  }

  // ---------- actions ----------
  const acts = {
    today: () => start(GROUPS.flatMap(g => g[3]), L('আজকের কার্ড', 'Today’s cards')),
    deck: k => start([k], deckName(k)),
    browse: k => { S.view = 'browse'; S.open = k; S.q = ''; render(); window.scrollTo(0, 0); },
    home: () => { S.view = 'home'; S.run = null; render(); window.scrollTo(0, 0); },
    flip: () => { if (!S.run || S.run.i >= S.run.queue.length) return; S.run.flipped = !S.run.flipped; render(); },
    grade: g => S.run?.flipped && grade(+g),
    say: t => speak(t),
    legacy: () => { S.legacy = true; renderPage(); },
    retry: () => { failed = false; open(); },
    async del(id) { if (!confirm(L('এই শব্দটি মুছে ফেলবে?', 'Delete this word?'))) return; await del('vocabulary', id); delete P.items['mine:' + id]; await save(); await refreshStores(['vocabulary']); render(); }
  };
  document.addEventListener('click', e => { const el = e.target.closest?.('[data-fc]'); if (el && acts[el.dataset.fc] && currentPage === 'vocabulary') { e.preventDefault(); acts[el.dataset.fc](el.dataset.v); } });
  document.addEventListener('keydown', e => {
    if (currentPage !== 'vocabulary' || S.view !== 'study' || !S.run || e.target.matches('input,textarea,select') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === ' ' || e.key === 'Enter') { if (!S.run.flipped) { e.preventDefault(); acts.flip(); } else if (e.key === ' ') { e.preventDefault(); acts.grade(2); } }
    const g = '1234'.indexOf(e.key); if (g >= 0 && S.run.flipped) { e.preventDefault(); acts.grade(g); }
  });
  document.addEventListener('input', e => { if (e.target.matches('[data-fc-q]')) { S.q = e.target.value; const pos = e.target.selectionStart; render(); const el = document.querySelector('[data-fc-q]'); el?.focus(); el?.setSelectionRange(pos, pos); } });
  document.addEventListener('change', async e => { if (e.target.matches('[data-fc-per]')) { P.perDay = +e.target.value; await save(); render(); } });
  document.addEventListener('submit', async e => {
    if (!e.target.matches('[data-fc-form]')) return; e.preventDefault();
    const f = new FormData(e.target), v = k => String(f.get(k) || '').trim(), word = v('word'), meaning = v('meaning');
    if (!word || !meaning) return;
    if (allVocabulary.some(x => x.word.toLowerCase() === word.toLowerCase())) return toast(L('এই শব্দটি আগেই আছে।', 'That word is already there.'));
    await put('vocabulary', { id: id(), word, meaning, synonym: v('synonym'), antonym: v('antonym'), example: v('example'), addedAt: Date.now(), reviewCount: 0, known: false });
    await refreshStores(['vocabulary']); toast(L('কার্ড তৈরি হলো।', 'Card made.')); render(); document.querySelector('[data-fc-form] input')?.focus();
  });
  // Swipe on phones: left to turn, then left = again, right = good.
  let touch = null;
  document.addEventListener('touchstart', e => { if (e.target.closest?.('.fc-card')) touch = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  document.addEventListener('touchend', e => {
    if (!touch || !S.run) return; const dx = e.changedTouches[0].clientX - touch[0], dy = e.changedTouches[0].clientY - touch[1]; touch = null;
    if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx)) return;
    if (!S.run.flipped) acts.flip(); else acts.grade(dx > 0 ? 2 : 0);
  }, { passive: true });
  window.addEventListener('ektupori:languagechange', () => { if (currentPage === 'vocabulary') render(); });
  window.addEventListener('ektupori:synced', () => { if (currentPage === 'vocabulary' && S.view !== 'study') open(); });

  async function open() { render(); try { await load(); failed = false; } catch (e) { console.warn(e); failed = true; } render(); }
  window.ektuporiCards = { open(k) { S.legacy = false; if (k) { S.view = 'browse'; S.open = k; S.q = ''; } else S.view = 'home'; setPage('vocabulary'); }, study(k) { S.legacy = false; setPage('vocabulary'); setTimeout(() => P && acts.deck(k), 400); } };
  titles.vocabulary = ['শব্দ ও ফ্ল্যাশকার্ড', ''];
  const previousRender = renderPage;
  renderPage = async function () {
    if (currentPage !== 'vocabulary') { S.legacy = false; return previousRender(); }
    if (S.legacy) { await previousRender(); const c = document.getElementById('content'); c.insertAdjacentHTML('afterbegin', `<p class="fc-foot"><button type="button" class="fc-link" data-fc-back>${L('← ফ্ল্যাশকার্ডে ফেরো', '← Back to flashcards')}</button></p>`); return; }
    await open();
  };
  document.addEventListener('click', e => { if (e.target.closest?.('[data-fc-back]')) { S.legacy = false; S.view = 'home'; renderPage(); } });
})();
