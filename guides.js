// Two guides built from world/guides.json with the same blocks as the Bangladesh guide:
// the world (wars, civilisations, politics, recent events) and science with computing.
(function () {
  'use strict';
  const isEn = () => window.ektuporiPreferences?.language === 'en';
  const L = (bn, en) => isEn() ? en : bn;
  const num = v => isEn() ? String(v) : String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const at = (row, i = 0) => h(row[isEn() ? i + 1 : i]);
  const PAGES = { nations: { name: 'দেশ, চুক্তি ও অর্থনীতি', groups: ['nations', 'pacts'], first: 'c-usa', ask: ['দেশ, চুক্তি ও অর্থনীতিতে খোঁজো', 'Search countries, treaties and the economy'] }, arts: { name: 'শিল্প, জাদুঘর ও বই', groups: ['art', 'museum', 'shelf'], first: 'painters', ask: ['চিত্রকর্ম, জাদুঘর, বই ও কৌশলে খোঁজো', 'Search paintings, museums, books and methods'] }, affairs: { name: 'বিশ্ব ইতিহাস ও রাজনীতি', groups: ['war', 'civ', 'power'], first: 'ww1', ask: ['বিশ্বের যুদ্ধ, সভ্যতা ও রাজনীতিতে খোঁজো', 'Search wars, civilisations and politics'] }, science: { name: 'বিজ্ঞান ও ICT', groups: ['sci', 'ict', 'tech'], first: 'inventors', ask: ['বিজ্ঞান ও ICT-তে খোঁজো', 'Search science and ICT'] } };
  const DECK = { tech: '', war: 'wld', civ: 'wld', power: 'wld', sci: 'sci', ict: 'ict' };
  const S = { nations: { topic: '', q: '' }, arts: { topic: '', q: '' }, affairs: { topic: '', q: '' }, science: { topic: '', q: '' }, hide: false }; let D = null, loading = null, failed = false;
  const page = () => PAGES[currentPage], st = () => S[currentPage];
  const load = () => loading ||= Promise.all([fetch('./world/guides.json').then(r => { if (!r.ok) throw new Error('guides'); return r.json(); }), window.ektuporiTopics.load()]).then(([a]) => { D = a; }).catch(e => { loading = null; throw e; });
  const mine = () => D.topics.filter(t => page().groups.includes(t.g)), topic = id => mine().find(t => t.id === id);
  function results() {
    const words = window.ektuMcq.canon(st().q).toLowerCase().split(/\s+/).filter(Boolean), out = [];
    for (const t of mine()) { const rows = t.b.flatMap(b => b.r.map(r => r.filter(x => typeof x === 'string'))).filter(r => { const all = r.join(' ').toLowerCase(); return words.every(w => all.includes(w)); }), title = words.every(w => t.t.join(' ').toLowerCase().includes(w)); if (title || rows.length) out.push([t, rows, title]); }
    if (!out.length) return `<div class="wd-wait"><p>${L('কিছু পাওয়া যায়নি। অন্য শব্দে খুঁজে দেখো।', 'Nothing found. Try another word.')}</p></div>`;
    return out.sort((a, b) => b[2] - a[2]).map(([t, rows]) => `<section class="wd-sheet tp-hit"><h2><button type="button" data-gd="open" data-v="${t.id}">${at(t.t)}</button></h2>${rows.slice(0, 6).map(r => `<p><b>${at(r)}</b> ${Array.from({ length: Math.floor((r.length - 2) / 2) }, (_, i) => at(r, i * 2 + 2)).filter(Boolean).join('; ')}</p>`).join('')}${rows.length > 6 ? `<p class="wd-foot">${L(`আরও ${num(rows.length - 6)}টি`, `${rows.length - 6} more`)}</p>` : ''}</section>`).join('');
  }
  function body() {
    if (st().q.trim().length > 1) return results();
    const t = topic(st().topic) || topic(page().first), deck = t.id === 'inventors' ? 'inv' : DECK[t.g];
    return `<div class="tp-split${st().topic ? ' open' : ''}"><nav aria-label="${L('বিষয়', 'Topics')}">${D.groups.filter(g => page().groups.includes(g[0])).map(g => `<h2>${at(g, 1)}</h2><div>${mine().filter(x => x.g === g[0]).map(x => `<button type="button" data-gd="open" data-v="${x.id}" aria-current="${x === t}">${at(x.t)}</button>`).join('')}</div>`).join('')}</nav>
      <article><header class="tp-head"><button class="tp-back" type="button" data-gd="back">${L('সব বিষয়', 'All topics')}</button><h1>${at(t.t)}</h1><button class="btn btn-outline tp-hide" type="button" data-gd="hide" aria-pressed="${S.hide}">${S.hide ? L('সব দেখাও', 'Show everything') : L('উত্তর লুকিয়ে পড়ো', 'Hide the answers')}</button>${deck ? `<button class="btn btn-primary tp-hide" type="button" data-gd="quiz" data-v="${deck}">${L('এই বিষয়ের প্রশ্ন', 'Questions on this')}</button>` : ''}</header>${S.hide ? `<p class="wd-foot top">${L('ঢাকা অংশে চাপ দিলে লেখা দেখা যাবে।', 'Press a covered part to reveal it.')}</p>` : ''}${window.ektuporiTopics.blocks(t)}<p class="wd-foot">${L('লেখা হয়েছে ২১ ডিসেম্বর ২০২৬-এ; সব লাইন আলাদা করে যাচাই করা হয়নি। পরীক্ষার আগে বোর্ড বই বা সরকারি উৎস মিলিয়ে নাও।', 'Written on 21 December 2026; not every line has been checked separately. Before an exam, check the board book or an official source.')}</p></article></div>`;
  }
  function render() {
    if (!page()) return; const c = document.getElementById('content');
    if (!D) { c.innerHTML = `<div class="wd" data-preserve-language><div class="wd-wait">${failed ? `<p>${L('তথ্য আনা গেল না। Internet সংযোগ দেখে আবার চেষ্টা করো।', 'Could not load this. Check your connection and try again.')}</p><button class="btn btn-primary" type="button" data-gd="again">${L('আবার চেষ্টা করো', 'Try again')}</button>` : L('খুলছে…', 'Opening…')}</div></div>`; return; }
    c.innerHTML = `<div class="wd hs tp${S.hide ? ' hiding' : ''}" data-preserve-language><input class="field tp-search" id="gdSearch" type="search" value="${h(st().q)}" placeholder="${L(...page().ask)}" aria-label="${L('খোঁজো', 'Search')}"><div id="gdBody">${body()}</div></div>`;
    const nav = c.querySelector('.tp-split nav'), on = nav?.querySelector('[aria-current=true]'); if (on && nav.scrollHeight > nav.clientHeight) nav.scrollTop = on.offsetTop - nav.offsetTop - nav.clientHeight / 2;
    window.ektuporiTopics.pictures?.(c);
  }
  const acts = { open(v) { Object.assign(st(), { topic: v, q: '' }); render(); window.scrollTo(0, 0); }, back() { st().topic = ''; render(); window.scrollTo(0, 0); }, hide() { S.hide = !S.hide; const y = scrollY; render(); window.scrollTo(0, y); }, quiz: v => window.ektuporiMemory.open(v), again: () => open() };
  document.addEventListener('click', e => {
    const el = e.target.closest?.('[data-gd]'); if (el && acts[el.dataset.gd]) return acts[el.dataset.gd](el.dataset.v);
    const hidden = page() && S.hide && e.target.closest?.('.hi'); if (hidden) hidden.classList.toggle('seen');
  });
  let wait; document.addEventListener('input', e => { if (e.target.id !== 'gdSearch') return; st().q = e.target.value; clearTimeout(wait); wait = setTimeout(() => { const b = document.getElementById('gdBody'); if (b && page()) b.innerHTML = body(); }, 160); });
  async function open() { failed = false; render(); if (D) return; try { await load(); } catch (e) { console.warn(e); failed = true; } render(); }
  window.addEventListener('ektupori:languagechange', () => { if (page()) render(); });
  for (const [id, p] of Object.entries(PAGES)) titles[id] = [p.name, ''];
  const previousRender = renderPage;
  renderPage = async function () { if (!page()) return previousRender(); await open(); };
})();
