// History of Bangla: rulers and their works, the road to 1971, the war sectors, speeches and lives.
// Text lives in world/bangla.json (every line in both languages) and the maps in world/bangla-maps.json.
(function () {
  'use strict';
  const isEn = () => window.ektuporiPreferences?.language === 'en';
  const L = (bn, en) => isEn() ? en : bn;
  const num = v => isEn() ? String(v) : String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const at = (row, i) => h(row[isEn() ? i + 1 : i]);
  const icon = name => `<svg class="app-ui-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#ep-icon-${name}"></use></svg>`;
  const $ = s => document.querySelector('#content ' + s);
  const here = () => currentPage === 'history';
  const TABS = [['ancient', 'প্রাচীন যুগ', 'Ancient'], ['medieval', 'মধ্যযুগ', 'Medieval'], ['mughal', 'মুঘল সাম্রাজ্য', 'Mughal empire'], ['battles', 'মুঘল যুগের যুদ্ধ', 'Mughal battles'], ['bhuiyan', 'বারো ভূঁইয়া', 'Baro-Bhuiyans'], ['company', 'ইউরোপীয় ও ব্রিটিশ', 'Europeans and the British'], ['traders', 'বিদেশি বণিক ও বন্দর', 'Foreign traders'], ['englishmen', 'ইংরেজ কে কী করেছেন', 'The English in Bengal'], ['partition05', 'বঙ্গভঙ্গ ও অখণ্ড বঙ্গ', 'Partition of Bengal'], ['awakening', 'শিক্ষা, সংগঠন ও ছাপাখানা', 'Learning and the press'], ['politics', 'উপমহাদেশের রাজনীতি', 'Subcontinent politics'], ['struggle', 'পাকিস্তান আমল ও আন্দোলন', 'Pakistan years and movements'], ['war', 'মুক্তিযুদ্ধ ও সেক্টর', 'Liberation War and sectors'], ['uprising90', '১৯৯০-এর অভ্যুত্থান', '1990 uprising'], ['uprising24', '২০২৪-এর গণঅভ্যুত্থান', '2024 uprising'], ['speeches', 'ভাষণ', 'Speeches'], ['people', 'জীবনী', 'Lives'], ['heroes', 'বীরশ্রেষ্ঠ', 'Bir Sreshtho']];
  const PAINT = { 1: '#F4DDA4', 2: '#CBE2C0', 3: '#EBC3B2', 4: '#C3D6EC', 5: '#DCC8E6', 6: '#BFE0DA', 7: '#F1EBCB', 8: '#DCC8E6', 9: '#C3D6EC', 11: '#E6D3C0' };
  const S = { tab: 'ancient', part: 'lang', sector: 0, person: 'zia', hero: 'jahangir', hide: false, q: '' };
  let D = null, M = null, loading = null, failed = false;
  const get = async path => { const r = await fetch('./world/' + path); if (!r.ok) throw new Error(path); return r.json(); };
  const load = () => loading ||= Promise.all([get('bangla.json'), get('bangla-maps.json'), window.ektuporiTopics.load()]).then(([a, b]) => { D = a; M = b; }).catch(e => { loading = null; throw e; });

  const facts = rows => `<dl class="wd-facts">${rows.map(r => `<div><dt>${at(r, 0)}</dt><dd class="hi">${at(r, 2)}</dd></div>`).join('')}</dl>`;
  const timeline = rows => `<ol class="hs-line">${rows.map(r => `<li><time>${at(r, 0)}</time><p class="hi">${at(r, 2)}</p></li>`).join('')}</ol>`;
  const sheet = (title, body, cls = '') => `<section class="wd-sheet ${cls}"><h2>${title}</h2>${body}</section>`;
  const studyBar = extra => `<div class="wd-bar hs-bar">${extra || '<span></span>'}<button class="btn btn-outline" type="button" data-hs="hide" aria-pressed="${S.hide}">${S.hide ? L('সব দেখাও', 'Show everything') : L('উত্তর লুকিয়ে পড়ো', 'Hide the answers')}</button></div>${S.hide ? `<p class="wd-foot top">${L('ঢাকা অংশে চাপ দিলে লেখা দেখা যাবে।', 'Press a covered part to reveal it.')}</p>` : ''}`;
  function rulers(rows) {
    const head = [L('শাসক', 'Ruler'), L('সময় ও এলাকা', 'When and where'), L('অবদান', 'What they did'), L('শিল্পকর্ম ও স্থাপত্য', 'Art and buildings')];
    return `<div class="wd-table hs-rulers"><table><thead><tr>${head.map(x => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr><th scope="row">${at(r, 0)}</th><td data-l="${head[1]}"><span class="hi"><b>${at(r, 2)}</b><small>${at(r, 4)}</small></span></td><td data-l="${head[2]}"><span class="hi">${at(r, 6)}</span></td><td data-l="${head[3]}">${r[8] ? `<span class="hi hs-art">${at(r, 8)}</span>` : '<span class="none">–</span>'}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function janapadaMap() {
    const j = M.j;
    return `<div class="wd-sea hs-jana"><svg viewBox="0 0 ${j.w} ${j.h}" role="img" aria-label="${L('প্রাচীন জনপদের মানচিত্র', 'Map of the ancient janapadas')}">${j.land.map(([own, d]) => `<path class="hs-ground${own ? ' own' : ''}" d="${d}"/>`).join('')}${j.a.map((a, i) => `<ellipse class="hs-jp" cx="${a[0]}" cy="${a[1]}" rx="${a[2]}" ry="${a[3]}" style="--c:${['#E9B44C', '#8DBB75', '#D98871', '#7FA6D6', '#AF88C6', '#63B5A8', '#D9BF5A', '#B79AD0', '#8FB0DA'][i]}"/>`).join('')}${j.s.map((s, i) => `<g class="hs-site"><rect x="${s[0] - 5}" y="${s[1] - 5}" width="10" height="10" transform="rotate(45 ${s[0]} ${s[1]})"/><text x="${s[0] + (i === 2 ? -11 : 11)}" y="${s[1] + 5}" font-size="17" text-anchor="${i === 2 ? 'end' : 'start'}">${at(D.sites[i], 0)}</text></g>`).join('')}${j.a.map((a, i) => `<text class="land" x="${a[0]}" y="${a[1] + [-52, 38, 6, 42, 6, 8, 8, 8, 8][i]}" font-size="25" text-anchor="middle">${at(D.janapada[i], 0)}</text>`).join('')}</svg></div><p class="wd-foot">${L('জনপদের সীমা সময়ের সঙ্গে বদলেছে; মানচিত্রে আনুমানিক এলাকা দেখানো হয়েছে। ◆ চিহ্ন প্রত্নস্থল।', 'The limits of the janapadas shifted over time; the map shows approximate areas. ◆ marks an archaeological site.')}</p>`;
  }
  const ancientHTML = () => studyBar() + rulers(D.ancient) + `<div class="hs-gap"></div><div class="wd-two"><section class="wd-sheet"><h2>${L('প্রাচীন জনপদ', 'Ancient janapadas')}</h2>${janapadaMap()}</section><div>${sheet(L('কোন জনপদ কোথায়', 'Where each one was'), facts(D.janapada))}${sheet(L('প্রত্নস্থল ও নিদর্শন', 'Sites and remains'), facts(D.sites))}</div></div><p class="wd-foot">${L('প্রাচীন শাসকদের সাল আনুমানিক; বইভেদে কয়েক বছর এদিক-ওদিক হতে পারে।', 'Dates of ancient rulers are approximate and can differ by a few years between books.')}</p>`;
  const medievalHTML = () => studyBar() + rulers(D.medieval) + `<div class="hs-gap"></div>${sheet(L('মধ্যযুগের সাহিত্য', 'Medieval literature'), facts(D.medlit))}`;
  function struggleHTML() {
    const parts = [{ id: 'british', t: ['ব্রিটিশ আমল, সংক্ষেপে', 'British rule in brief'], w: ['১৭৫৭–১৯৪৭', '1757–1947'], p: ['মধ্যযুগ ও পাকিস্তান আমলের মাঝের প্রধান ঘটনাগুলো।', 'The main events between the medieval age and the Pakistan years.'], e: D.british }, ...D.struggle], s = parts.find(x => x.id === S.part) || parts[1], n = isEn() ? 1 : 0;
    return `<div class="wd-split">${`<nav class="wd-list" aria-label="${L('আন্দোলন', 'Movements')}">${parts.map(x => `<button type="button" data-hs="part" data-v="${x.id}" aria-current="${x === s}"><span>${h(x.t[n])}<small>${h(x.w[n])}</small></span></button>`).join('')}</nav>`}<article class="wd-sheet hs-part"><h2>${h(s.t[n])}</h2><p class="hs-intro">${h(s.p[n])}</p>${studyBar()}${s.x ? `<h3>${L('ছয়টি দফা', 'The six points')}</h3><ol class="hs-points" style="list-style:${isEn() ? 'decimal' : 'bengali'}">${s.x.map(x => `<li class="hi">${at(x, 0)}</li>`).join('')}</ol><h3>${L('ঘটনাক্রম', 'Timeline')}</h3>` : ''}${timeline(s.e)}</article></div>`;
  }
  function sectorCard() {
    const s = D.sectors.find(x => +x[0] === S.sector);
    if (!s) return `<h2>${L('১১টি সেক্টর', 'The 11 sectors')}</h2><p>${L('মানচিত্রে বা নিচের নম্বরে চাপ দাও।', 'Press the map or a number below.')}</p>`;
    const found = D.heroes.filter(x => x[7] === s[0]);
    return `<h2>${L(`${num(s[0])} নম্বর সেক্টর`, `Sector ${s[0]}`)}</h2><dl class="wd-facts"><div><dt>${L('এলাকা', 'Area')}</dt><dd>${at(s, 1)}</dd></div><div><dt>${L('কমান্ডার', 'Commander')}</dt><dd>${at(s, 3)}</dd></div>${s[5] === '–' ? '' : `<div><dt>${L('সদর দপ্তর', 'Headquarters')}</dt><dd>${at(s, 5)}</dd></div>`}${found.length ? `<div><dt>${L('বীরশ্রেষ্ঠ', 'Bir Sreshtho')}</dt><dd>${found.map(x => `<button type="button" class="sr-link" data-hs="hero" data-v="${x[0]}">${at(x, 1)}</button>`).join(' ')}</dd></div>` : ''}</dl>`;
  }
  function warHTML() {
    const rows = M.s;
    return `<div class="hs-war"><div class="wd-sea hs-map"><svg viewBox="0 0 ${M.w} ${M.h}" role="group" aria-label="${L('মুক্তিযুদ্ধের সেক্টরের মানচিত্র', 'Map of the war sectors')}">${Object.entries(rows).map(([k, s]) => `<path class="hs-sector" data-hs="sector" data-v="${k}" d="${s.d}" style="--c:${PAINT[k]}"><title>${L(`${num(k)} নম্বর সেক্টর`, `Sector ${k}`)}</title></path>`).join('')}<path class="hs-dist" d="${M.d}"/>${M.ports.map(p => `<g class="hs-port"><circle cx="${p[0]}" cy="${p[1]}" r="7"/><text x="${p[0]}" y="${p[1] + (p[3] === 'Chattogram' ? 24 : -12)}" font-size="17" text-anchor="middle">${h(p[isEn() ? 3 : 2])}</text></g>`).join('')}${Object.entries(rows).map(([k, s]) => `<g class="hs-no" data-hs="sector" data-v="${k}"><circle cx="${s.p[0]}" cy="${s.p[1]}" r="25"/><text x="${s.p[0]}" y="${s.p[1] + 10}" font-size="29" text-anchor="middle">${num(k)}</text></g>`).join('')}${M.heroes.map(x => { const z = D.heroes.find(y => y[0] === x[0]); return `<g class="hs-star" data-hs="hero" data-v="${x[0]}"><title>${at(z, 1)}</title><path transform="translate(${x[1]} ${x[2]}) scale(1.15)" d="M0-11 3.2-3.6 11-3 5 2.2 7 10 0 5.800-7 10-5 2.200-11-3-3.200-3.600Z"/></g>`; }).join('')}</svg></div>
      <div class="hs-side"><section class="wd-sheet" id="hsSector" aria-live="polite">${sectorCard()}</section><div class="hs-nos" role="group" aria-label="${L('সেক্টর', 'Sectors')}">${D.sectors.map(s => `<button type="button" data-hs="sector" data-v="${s[0]}" aria-pressed="${S.sector === +s[0]}">${num(s[0])}</button>`).join('')}</div><p class="hs-key"><span class="star">★</span> ${L('যেখানে বীরশ্রেষ্ঠ শহীদ হন', 'where a Bir Sreshtho fell')}<br><span class="port">●</span> ${L('১০ নম্বর সেক্টর: নৌ-কমান্ডোদের আক্রমণ করা বন্দর', 'Sector 10: ports struck by naval commandos')}</p><p class="wd-foot">${L('সেক্টরের সীমা এখনকার উপজেলা ধরে আনুমানিক আঁকা। উপজেলার সীমানা © OpenStreetMap অবদানকারীরা (ODbL)।', 'Sector limits are drawn approximately along today’s upazilas. Upazila boundaries © OpenStreetMap contributors (ODbL).')}</p></div></div>
      <div class="wd-two"><section class="wd-sheet"><h2>${L('১৯৭১: দিন ধরে', '1971, day by day')}</h2>${studyBar()}${timeline(D.war)}</section><div>${sheet(L('স্বাধীনতার ঘোষণা নিয়ে', 'On the declaration of independence'), `<p>${L('২৬ মার্চ স্বাধীনতা দিবস, এ নিয়ে মতভেদ নেই। কে প্রথম ঘোষণা দেন, তা নিয়ে আছে। ১৯৭১ সালের ১০ এপ্রিলের ঘোষণাপত্র ও ২০২৪ সাল পর্যন্ত পাঠ্যবই অনুযায়ী ২৬ মার্চের প্রথম প্রহরে শেখ মুজিবুর রহমান ঘোষণা দেন। ২০২৬ সালের পাঠ্যবই অনুযায়ী ২৬ মার্চ মেজর জিয়াউর রহমান ঘোষণা দেন এবং ২৭ মার্চ শেখ মুজিবের পক্ষে আবার ঘোষণা দেন। পরীক্ষার জন্য সর্বশেষ বোর্ড বই মিলিয়ে নাও।', 'All agree that 26 March is Independence Day. Who declared it first is disputed. The Proclamation of 10 April 1971, and textbooks up to 2024, say Sheikh Mujibur Rahman did so early on 26 March. The 2026 textbooks say Major Ziaur Rahman declared it on 26 March and again on 27 March on Sheikh Mujib’s behalf. For an exam, check the latest board book.')}</p>`, 'accent')}${sheet(L('মুজিবনগর সরকার', 'Mujibnagar government'), facts(D.gov))}${sheet(L('ব্রিগেড ও খেতাব', 'Brigades and awards'), facts(D.forces))}</div></div>`;
  }
  const speechesHTML = () => `<div class="hs-speeches">${D.speeches.map(s => `<article class="wd-sheet"><h2>${at(s, 0)}</h2><p class="hs-meta"><b>${at(s, 4)}</b><br>${at(s, 2)}, ${at(s, 6)}</p>${s[10] ? `<blockquote>${at(s, 10)}</blockquote>` : ''}<p>${at(s, 8)}</p></article>`).join('')}</div><p class="wd-foot">${L('এখানে ভাষণের সারকথা নিজের ভাষায় লেখা; পুরো ভাষণ নয়।', 'These are summaries in our own words, not full texts.')}</p>`;
  const picker = (kind, list, current) => `<div class="chips hs-pick" role="group">${list.map(([id, name]) => `<button type="button" data-hs="${kind}" data-v="${id}" aria-pressed="${id === current}">${name}</button>`).join('')}</div>`;
  function peopleHTML() {
    const n = isEn() ? 1 : 0, p = D.people.find(x => x.id === S.person);
    return picker('person', D.people.map(x => [x.id, h(x.n[n])]), p.id) + `<article class="hs-life"><header><h2>${h(p.n[n])}</h2><p>${h(p.g[n])}</p><b>${h(p.l[n])}</b></header><div class="wd-two"><section class="wd-sheet"><h2>${L('জীবনপথ', 'Life')}</h2>${studyBar()}${timeline(p.e)}</section><div>${sheet(L('এক নজরে', 'At a glance'), facts(p.f))}${sheet(L('মূল্যায়ন ও বিতর্ক', 'Assessment and debate'), p.d.map(x => `<p class="hs-debate">${at(x, 0)}</p>`).join(''))}</div></div></article>`;
  }
  function heroesHTML() {
    const x = D.heroes.find(r => r[0] === S.hero), pos = M.heroes.find(r => r[0] === S.hero);
    const row = (bn, en, i) => `<div><dt>${L(bn, en)}</dt><dd class="hi">${at(x, i)}</dd></div>`;
    return picker('hero', D.heroes.map(r => [r[0], at(r, 1)]), S.hero) + `<article class="hs-hero"><div class="wd-sheet"><h2>${L('বীরশ্রেষ্ঠ', 'Bir Sreshtho')} ${at(x, 1)}</h2><p class="hs-meta"><b>${at(x, 3)}</b>, ${at(x, 5)}${x[7] === '–' ? '' : `, ${L(`${num(x[7])} নম্বর সেক্টর`, `Sector ${x[7]}`)}`}</p><p class="hs-story">${at(x, 18)}</p>${studyBar()}<dl class="wd-facts">${row('জন্ম', 'Born', 8)}${row('বাড়ি', 'Home', 10)}${row('শহীদ', 'Killed', 12)}${row('কোথায়', 'Where', 14)}${row('সমাধি', 'Grave', 16)}</dl></div>
      <div class="wd-sea hs-mini">${pos ? `<svg viewBox="0 0 ${M.w} ${M.h}" role="img" aria-label="${at(x, 14)}">${Object.entries(M.s).map(([k, s]) => `<path class="hs-sector${k === x[7] ? ' on' : ''}" d="${s.d}" style="--c:#E6EBE3"/>`).join('')}<path class="hs-dist" d="${M.d}"/><circle class="wd-ring" cx="${pos[1]}" cy="${pos[2]}" r="30"/><g class="hs-star"><path transform="translate(${pos[1]} ${pos[2]}) scale(1.6)" d="M0-11 3.2-3.6 11-3 5 2.2 7 10 0 5.800-7 10-5 2.200-11-3-3.200-3.600Z"/></g></svg>` : `<p class="wd-wait">${L('তিনি শহীদ হন পাকিস্তানের থাট্টায়, তাই এই মানচিত্রে জায়গাটি নেই।', 'He died at Thatta in Pakistan, which is outside this map.')}</p>`}</div></article>
      ${sheet(L('সাতজন একসাথে', 'All seven'), `<div class="wd-table"><table><thead><tr>${[L('নাম', 'Name'), L('বাহিনী', 'Force'), L('সেক্টর', 'Sector'), L('জেলা', 'Home'), L('শহীদ', 'Killed')].map(t => `<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>${D.heroes.map(r => `<tr><th scope="row"><button type="button" data-hs="hero" data-v="${r[0]}">${at(r, 1)}</button></th><td data-l="${L('বাহিনী', 'Force')}">${at(r, 3)}, ${at(r, 5)}</td><td data-l="${L('সেক্টর', 'Sector')}">${num(r[7])}</td><td data-l="${L('বাড়ি', 'Home')}">${at(r, 10)}</td><td data-l="${L('শহীদ', 'Killed')}">${at(r, 12)}</td></tr>`).join('')}</tbody></table></div>`)}`;
  }
  function render() {
    if (!here()) return;
    const c = document.getElementById('content');
    if (!D) { c.innerHTML = `<div class="wd" data-preserve-language><div class="wd-wait">${failed ? `<p>${L('তথ্য আনা গেল না। Internet সংযোগ দেখে আবার চেষ্টা করো।', 'Could not load this. Check your connection and try again.')}</p><button class="btn btn-primary" type="button" data-hs="again">${L('আবার চেষ্টা করো', 'Try again')}</button>` : L('খুলছে…', 'Opening…')}</div></div>`; return; }
    const body = { ancient: ancientHTML, medieval: medievalHTML, struggle: struggleHTML, war: warHTML, speeches: speechesHTML, people: peopleHTML, heroes: heroesHTML }[S.tab]?.() ?? `${studyBar(`<h2 class="hs-title">${window.ektuporiTopics.title(S.tab)}</h2>`)}${window.ektuporiTopics.html(S.tab)}`;
    c.innerHTML = `<div class="wd hs${S.hide ? ' hiding' : ''}" data-preserve-language><div class="tabs" role="tablist">${TABS.map(t => `<button type="button" role="tab" data-hs="tab" data-v="${t[0]}" aria-selected="${t[0] === S.tab}">${L(t[1], t[2])}</button>`).join('')}</div><div role="tabpanel">${body}</div></div>`;
    $('.tabs [aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); $('.hs-pick [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); $('.wd-list [aria-current=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    if (S.tab === 'war') mark();
  }
  function mark() { document.querySelectorAll('.hs-map .hs-sector').forEach(p => p.classList.toggle('on', +p.dataset.v === S.sector)); document.querySelector('.hs-map')?.classList.toggle('naval', S.sector === 10); }
  const acts = {
    tab(v) { S.tab = v; render(); window.scrollTo(0, 0); }, again: () => open(), hide() { S.hide = !S.hide; const y = scrollY; render(); window.scrollTo(0, y); },
    part(v) { S.part = v; render(); }, person(v) { S.person = v; render(); }, hero(v) { const move = S.tab !== 'heroes'; S.hero = v; S.tab = 'heroes'; render(); if (move) window.scrollTo(0, 0); },
    sector(v) { S.sector = S.sector === +v ? 0 : +v; $('#hsSector').innerHTML = sectorCard(); document.querySelectorAll('.hs-nos button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === S.sector)); mark(); }
  };
  document.addEventListener('click', e => {
    const el = e.target.closest?.('[data-hs]'); if (el && acts[el.dataset.hs]) return acts[el.dataset.hs](el.dataset.v);
    const hidden = S.hide && here() && e.target.closest?.('.hi'); if (hidden) hidden.classList.toggle('seen');
  });
  async function open() { failed = false; render(); if (D) return; try { await load(); } catch { failed = true; } render(); }
  window.addEventListener('ektupori:languagechange', () => { if (here()) render(); });
  function find(q) {
    if (!D) return [];
    const words = q.toLowerCase().split(/\s+/).filter(Boolean), tab = id => TABS.find(t => t[0] === id).slice(1);
    const all = [['ancient', D.ancient], ['ancient', [...D.janapada, ...D.sites]], ['medieval', [...D.medieval, ...D.medlit]], ['struggle', [...D.british, ...D.struggle.flatMap(s => s.e)]], ['war', [...D.war, ...D.gov, ...D.forces]], ['speeches', D.speeches.map(s => [s[0], s[1], s[4], s[5], s[2], s[3], s[8], s[9]])], ...D.people.map(p => ['people', [[...p.n, ...p.g, ...p.l], ...p.f, ...p.e], p.n]), ['heroes', D.heroes.map(x => [x[1], x[2], x[3], x[4], x[18], x[19]])]];
    return all.map(([id, rows, name]) => [{ tab: id, t: name || tab(id) }, rows.filter(r => { const t = r.join(' ').toLowerCase(); return words.every(w => t.includes(w)); }), false]).filter(x => x[1].length);
  }
  window.ektuporiHistory = { render, load, find, go(tab) { S.tab = tab; if (here()) { render(); window.scrollTo(0, 0); } else setPage('history'); } };
  titles.history = ['বাংলার ইতিহাস', ''];
  const previousRender = renderPage;
  renderPage = async function () { if (currentPage !== 'history') return previousRender(); await open(); };
})();
