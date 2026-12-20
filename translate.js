// Translation practice: the rules, then your own attempt, then a model answer beside it.
// Attempts live in one settings record (id translationWork), so the app's backup covers them.
(function () {
  'use strict';
  const isEn = () => window.ektuporiPreferences?.language === 'en';
  const L = (bn, en) => isEn() ? en : bn;
  const num = v => isEn() ? String(v) : String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TABS = [['rules', 'নিয়ম', 'Rules'], ['bnen', 'বাংলা থেকে English', 'Bangla to English'], ['enbn', 'English থেকে বাংলা', 'English to Bangla']], REC = 'translationWork';
  const S = { tab: 'rules', i: 0, shown: false, seen: new Set() }; let D = null, P = null, failed = false;
  const here = () => currentPage === 'translate', key = () => S.tab + S.i, mine = () => P.items[key()] || {};
  function rules() {
    return `<p class="wd-foot top">${L('নিজে আগে মনে মনে অনুবাদ করো, তারপর উত্তর দেখো।', 'Translate each sentence in your head first, then show the answer.')}</p><ol class="tr-rules">${D.rules.map((r, i) => `<li><h2>${num(i + 1)}. ${h(r[isEn() ? 1 : 0])}</h2><p>${h(r[isEn() ? 3 : 2])}</p><div class="tr-try"><b>${h(r[4])}</b>${S.seen.has(i) ? `<p class="tr-good">${h(r[5])}</p><p class="tr-bad"><span>${L('ভুল:', 'Wrong:')}</span> ${h(r[6])}</p>` : `<button type="button" class="btn btn-outline" data-tr="see" data-v="${i}">${L('উত্তর দেখো', 'Show the answer')}</button>`}</div></li>`).join('')}</ol>`;
  }
  function practice() {
    const list = D[S.tab], r = list[S.i], m = mine();
    return `<nav class="tr-nums" aria-label="${L('অনুচ্ছেদ', 'Passages')}">${list.map((_, i) => { const x = P.items[S.tab + i]; return `<button type="button" data-tr="go" data-v="${i}" ${i === S.i ? 'aria-current="true"' : ''} class="${x?.ok === 1 ? 'ok' : x?.ok === 0 ? 'again' : ''}" aria-label="${L(`অনুচ্ছেদ ${num(i + 1)}`, `Passage ${i + 1}`)}${x?.ok === 1 ? L(', মিলেছে', ', matched') : x?.ok === 0 ? L(', আবার করব', ', to redo') : ''}">${num(i + 1)}</button>`; }).join('')}</nav>
      <section class="wd-sheet tr-work"><p class="tr-src" lang="${S.tab === 'bnen' ? 'bn' : 'en'}">${h(r[0])}</p><label for="trText">${L('তোমার অনুবাদ', 'Your translation')}</label><textarea class="field" id="trText" rows="5" spellcheck="${S.tab === 'bnen'}" lang="${S.tab === 'bnen' ? 'en' : 'bn'}">${h(m.text)}</textarea>
      ${S.shown ? `<div class="tr-model"><h3>${L('নমুনা অনুবাদ', 'Model translation')}</h3><p>${h(r[1])}</p><h3>${L('কাজের শব্দ', 'Useful words')}</h3><ul>${r[2].split(';').map(x => `<li>${h(x.trim())}</li>`).join('')}</ul></div>
      <p class="tr-ask">${S.tab === 'bnen' ? L('মিলিয়ে দেখো: tense, article (a/an/the), preposition আর কর্তার সঙ্গে verb ঠিক আছে? শব্দ হুবহু মেলা জরুরি নয়।', 'Check your tense, articles, prepositions and verb agreement. The words need not be identical.') : L('মিলিয়ে দেখো: কোনো কথা বাদ গেছে? বাক্যটি কি বাংলায় স্বাভাবিক শোনায়? শব্দ হুবহু মেলা জরুরি নয়।', 'Did you leave anything out? Does it sound like natural Bangla? The words need not be identical.')}</p>
      <div class="tr-go"><button class="btn btn-primary" type="button" data-tr="mark" data-v="1">${L('মোটামুটি মিলেছে', 'Close enough')}</button><button class="btn btn-outline" type="button" data-tr="mark" data-v="0">${L('আবার করব', 'I will redo it')}</button></div>` : `<div class="tr-go"><button class="btn btn-primary" type="button" data-tr="compare">${L('মিলিয়ে দেখো', 'Compare')}</button></div>`}</section>`;
  }
  function render() {
    if (!here()) return; const c = document.getElementById('content');
    if (!D || !P) { c.innerHTML = `<div class="wd" data-preserve-language><div class="wd-wait">${failed ? `<p>${L('তথ্য আনা গেল না। Internet সংযোগ দেখে আবার চেষ্টা করো।', 'Could not load this. Check your connection and try again.')}</p><button class="btn btn-primary" type="button" data-tr="retry">${L('আবার চেষ্টা করো', 'Try again')}</button>` : L('খুলছে…', 'Opening…')}</div></div>`; return; }
    c.innerHTML = `<div class="wd ex tr" data-preserve-language><div class="chips tr-tabs" role="tablist">${TABS.map(([id, bn, en]) => `<button type="button" role="tab" data-tr="tab" data-v="${id}" aria-selected="${S.tab === id}" aria-pressed="${S.tab === id}">${L(bn, en)}</button>`).join('')}</div>${S.tab === 'rules' ? rules() : practice()}</div>`;
  }
  const stay = () => { const y = scrollY; render(); window.scrollTo(0, y); };
  const write = async extra => { const t = document.getElementById('trText')?.value.trim() || ''; if (!t && !P.items[key()] && !extra) return; P.items[key()] = { ...mine(), text: t, ...extra }; await put('settings', P); };
  const acts = {
    async tab(v) { if (S.tab !== 'rules') await write(); Object.assign(S, { tab: v, i: 0, shown: false }); if (v !== 'rules') { const i = D[v].findIndex((_, n) => P.items[v + n]?.ok !== 1); S.i = Math.max(0, i); } render(); },
    see(v) { S.seen.add(Number(v)); stay(); },
    async go(v) { await write(); S.i = Number(v); S.shown = false; stay(); },
    async compare() { if (!document.getElementById('trText').value.trim()) { toast(L('আগে নিজে লেখো, তারপর মিলিয়ে দেখো।', 'Write your own first, then compare.')); document.getElementById('trText').focus(); return; } await write(); S.shown = true; stay(); },
    async mark(v) { await write({ ok: Number(v), at: Date.now() }); const n = D[S.tab].length; if (S.i < n - 1) { S.i++; S.shown = false; } else { S.shown = false; toast(L('এই ভাগের সব অনুচ্ছেদ শেষ।', 'You have reached the last passage.')); } render(); window.scrollTo(0, 0); },
    retry: () => open()
  };
  document.addEventListener('click', e => { const el = e.target.closest?.('[data-tr]'); if (el && acts[el.dataset.tr]) acts[el.dataset.tr](el.dataset.v); });
  document.addEventListener('change', e => { if (e.target.id === 'trText') write(); });
  async function open() {
    failed = false; render();
    try { if (!D) { const r = await fetch('./world/translation.json'); if (!r.ok) throw new Error('translation'); D = await r.json(); } await refreshStores(['settings']); P = allSettings.find(x => x.id === REC) || { id: REC, items: {} }; } catch (e) { console.warn(e); failed = true; }
    render();
  }
  window.addEventListener('ektupori:languagechange', async () => { if (!here()) return; if (D && P && S.tab !== 'rules') await write(); render(); });
  titles.translate = ['অনুবাদ', ''];
  const previousRender = renderPage;
  renderPage = async function () { if (currentPage !== 'translate') return previousRender(); await open(); };
})();
