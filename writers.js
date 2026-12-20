// Writers of Bangla and English literature: one profile each, from world/writers.json and world/writers-en.json.
(function () {
  'use strict';
  const isEn = () => window.ektuporiPreferences?.language === 'en';
  const L = (bn, en) => isEn() ? en : bn;
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const at = (row, i = 0) => h(row[isEn() ? i + 1 : i]);
  const ERAS = { bn: [['old', 'প্রাচীন ও মধ্যযুগ', 'Ancient and medieval'], ['new', 'উনিশ শতক', 'Nineteenth century'], ['mid', 'রবীন্দ্র-নজরুল ও তিরিশের যুগ', 'Tagore, Nazrul and the thirties'], ['bd', 'বাংলাদেশের সাহিত্য', 'Literature of Bangladesh']],
    en: [['e1', 'মধ্যযুগ ও রেনেসাঁ', 'Middle English and the Renaissance'], ['e2', 'সতেরো শতক', 'Seventeenth century'], ['e3', 'আঠারো শতক', 'Eighteenth century'], ['e4', 'রোমান্টিক যুগ', 'Romantic age'], ['e5', 'ভিক্টোরীয় যুগ', 'Victorian age'], ['e6', 'আধুনিক যুগ', 'Modern age'], ['e7', 'আমেরিকান সাহিত্য', 'American literature'], ['e8', 'বিশ্বসাহিত্য', 'World literature']] }, FIRST = { bn: 'tagore', en: 'shakespeare' };
  const S = { set: 'bn', id: '', q: '', hide: false }; let all = null, D = null, failed = false;
  const here = () => currentPage === 'writers';
  const match = w => { const t = [w.n, w.g, ...w.f, ...w.w, ...w.k].flat().join(' ').toLowerCase(); return window.ektuMcq.canon(S.q).toLowerCase().split(/\s+/).filter(Boolean).every(x => t.includes(x)); };
  // Reference pages shared with the guide, shown above the writers.
  const PAGES = { bn: ['charyapada', 'streams'], en: ['englit'] }, page = () => PAGES[S.set].includes(S.id) ? S.id : '';
  const pages = () => S.q ? '' : `<h2>${L('আগে এগুলো', 'Start here')}</h2><div>${PAGES[S.set].map(id => `<button type="button" data-wr="open" data-v="${id}" aria-current="${id === S.id}">${window.ektuporiTopics.title(id)}</button>`).join('')}${S.set === 'en' ? `<button type="button" data-page="memory">${L('উক্তি, চরিত্র ও literary term মুখস্থ', 'Memorise quotations, characters and terms')}</button>` : ''}</div>`;
  const list = () => { const some = ERAS[S.set].map(([id, bn, en]) => [L(bn, en), D.filter(w => w.p === id && match(w))]).filter(x => x[1].length), on = page() ? null : current(); return pages() + (some.length ? some.map(([t, ws]) => `<h2>${t}</h2><div>${ws.map(w => `<button type="button" data-wr="open" data-v="${w.id}" aria-current="${w === on}">${at(w.n)}</button>`).join('')}</div>`).join('') : `<p class="wd-foot">${L('কাউকে পাওয়া যায়নি।', 'No one found.')}</p>`); };
  const current = () => D.find(w => w.id === S.id) || D.find(w => w.id === FIRST[S.set]);
  const facts = rows => `<dl class="wd-facts">${rows.map(r => `<div><dt>${at(r)}</dt><dd class="hi">${at(r, 2)}</dd></div>`).join('')}</dl>`;
  const hideBar = () => `<div class="hs-bar"><button class="btn btn-outline" type="button" data-wr="hide" aria-pressed="${S.hide}">${S.hide ? L('সব দেখাও', 'Show everything') : L('লুকিয়ে মনে করো', 'Hide and recall')}</button></div>`;
  const back = () => `<button class="tp-back" type="button" data-wr="back">${L('সব সাহিত্যিক', 'All writers')}</button>`;
  function profile() {
    if (page()) return `${back()}<header class="tp-head"><h1>${window.ektuporiTopics.title(page())}</h1>${hideBar()}</header>${window.ektuporiTopics.html(page())}`;
    const w = current();
    return `${back()}<div class="hs-life"><header><h2>${at(w.n)}</h2><p>${at(w.g)}</p><b>${at(w.l)}</b></header></div>
      ${hideBar()}
      <section class="wd-sheet"><h2>${L('রচনা', 'Works')}</h2>${facts(w.w)}</section>
      <section class="wd-sheet"><h2>${L('মনে রাখার তথ্য', 'Worth remembering')}</h2><ul class="wr-notes">${w.k.map(r => `<li class="hi">${at(r)}</li>`).join('')}</ul></section>
      ${w.f.length ? `<section class="wd-sheet"><h2>${L('পরিচয়', 'Background')}</h2>${facts(w.f)}</section>` : ''}
      <p class="wd-foot">${S.set === 'en' ? L('জন্ম, মৃত্যু ও প্রকাশের সাল পরীক্ষার আগে পাঠ্যবইয়ের সঙ্গে মিলিয়ে নাও।', 'Check dates against your textbook before an exam.') : L('প্রকাশের সাল বইভেদে এক-দুই বছর আলাদা পাওয়া যায়। পরীক্ষার আগে বাংলা একাডেমি বা বোর্ড বই মিলিয়ে নাও।', 'Publication years differ by a year or two between books. Before an exam, check a Bangla Academy or board book.')}</p>`;
  }
  function render() {
    if (!here()) return;
    const c = document.getElementById('content');
    if (!D) { c.innerHTML = `<div class="wd" data-preserve-language><div class="wd-wait">${failed ? `<p>${L('তথ্য আনা গেল না। Internet সংযোগ দেখে আবার চেষ্টা করো।', 'Could not load this. Check your connection and try again.')}</p><button class="btn btn-primary" type="button" data-wr="retry">${L('আবার চেষ্টা করো', 'Try again')}</button>` : L('খুলছে…', 'Opening…')}</div></div>`; return; }
    c.innerHTML = `<div class="wd hs wr${S.hide ? ' hiding' : ''}" data-preserve-language><div class="wr-top"><div class="chips">${[['bn', 'বাংলা সাহিত্য', 'Bangla literature'], ['en', 'English literature', 'English literature']].map(([id, bn, en]) => `<button type="button" data-wr="set" data-v="${id}" aria-pressed="${S.set === id}">${L(bn, en)}</button>`).join('')}</div></div><div class="tp-split${S.id ? ' open' : ''}"><nav aria-label="${L('সাহিত্যিক', 'Writers')}"><input class="field" id="wrSearch" type="search" value="${h(S.q)}" placeholder="${L('নাম বা বই দিয়ে খোঁজো', 'Search by name or book')}" aria-label="${L('খোঁজো', 'Search')}"><div id="wrList">${list()}</div></nav><article>${profile()}</article></div></div>`;
    const nav = c.querySelector('nav'), on = nav.querySelector('[aria-current=true]'); if (on && nav.scrollHeight > nav.clientHeight) nav.scrollTop = on.offsetTop - nav.offsetTop - nav.clientHeight / 2;
  }
  const acts = { set(v) { if (v === S.set) return; Object.assign(S, { set: v, id: '', q: '' }); D = all[v]; render(); }, open(v) { S.id = v; render(); window.scrollTo(0, 0); }, back() { S.id = ''; render(); window.scrollTo(0, 0); }, hide() { S.hide = !S.hide; const y = scrollY; render(); window.scrollTo(0, y); }, retry: () => open() };
  document.addEventListener('click', e => {
    const el = e.target.closest?.('[data-wr]'); if (el && acts[el.dataset.wr]) return acts[el.dataset.wr](el.dataset.v);
    const hidden = here() && S.hide && e.target.closest?.('.hi'); if (hidden) hidden.classList.toggle('seen');
  });
  document.addEventListener('input', e => { if (e.target.id === 'wrSearch') { S.q = e.target.value; document.getElementById('wrList').innerHTML = list(); } });
  async function open() { failed = false; render(); if (D) return; try { const [bn, en] = await Promise.all(['writers', 'writers-en'].map(async f => { const r = await fetch(`./world/${f}.json`); if (!r.ok) throw new Error(f); return r.json(); }).concat(window.ektuporiTopics.load())); all = { bn, en }; D = all[S.set]; } catch { failed = true; } render(); }
  window.addEventListener('ektupori:languagechange', () => { if (here()) render(); });
  window.ektuporiWriters = { open(id) { Object.assign(S, { set: 'en', id, q: '' }); if (all) D = all.en; setPage('writers'); } };
  titles.writers = ['সাহিত্যিক', ''];
  const previousRender = renderPage;
  renderPage = async function () { if (currentPage !== 'writers') return previousRender(); await open(); };
})();
