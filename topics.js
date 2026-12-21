// Topic pages: the Bangladesh guide, and the Mughal, British, 1990 and 2024 parts of the history page.
// Text lives in world/topics.json (every line in both languages); district shapes and rivers in world/bd-map.json.
(function () {
  'use strict';
  const isEn = () => window.ektuporiPreferences?.language === 'en';
  const L = (bn, en) => isEn() ? en : bn;
  const num = v => isEn() ? String(v) : String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const at = (row, i = 0) => h(row[isEn() ? i + 1 : i]);
  const PAINT = ['#F4DDA4', '#CBE2C0', '#EBC3B2', '#C3D6EC', '#DCC8E6', '#BFE0DA', '#F1EBCB', '#E6D3C0'];
  const BIG = [['padma', 205, 432], ['jamuna', 330, 330], ['meghna', 478, 590], ['teesta', 215, 112], ['surma', 560, 285], ['karnaphuli', 640, 735], ['brahmaputra', 375, 288]];
  const S = { topic: '', hide: false, q: '', dist: '', upa: '' };
  let D = null, M = null, G = null, U = null, loading = null, failed = false;
  const get = async path => { const r = await fetch('./world/' + path); if (!r.ok) throw new Error(path); return r.json(); };
  const load = () => loading ||= Promise.all([get('topics.json'), get('bd-map.json'), get('ground.json')]).then(([a, b, c]) => { D = a; M = b; G = c; }).catch(e => { loading = null; throw e; });
  const topic = id => D.topics.find(t => t.id === id);
  const point = ([x, y], g = M) => [g.tx + g.sc * x * Math.PI / 180, g.ty - g.sc * Math.log(Math.tan(Math.PI / 4 + y * Math.PI / 360))];
  const note = n => n ? `<p class="wd-foot top">${at(n)}</p>` : '';

  const facts = b => `<dl class="wd-facts">${b.r.map(r => `<div><dt>${at(r)}</dt><dd class="hi">${at(r, 2)}</dd></div>`).join('')}</dl>`;
  const line = b => `<ol class="hs-line">${b.r.map(r => `<li><time>${at(r)}</time><p class="hi">${at(r, 2)}</p></li>`).join('')}</ol>`;
  function tree(b) {
    let html = '', depth = -1;
    for (const r of b.r) {
      if (r[0] > depth) html += '<ul>'.repeat(r[0] - depth); else html += '</li>' + '</ul></li>'.repeat(depth - r[0]);
      html += `<li><span class="${r[1] ? 'on' : ''}"><b>${at(r, 2)}</b>${r[4] ? `<small class="hi">${at(r, 4)}</small>` : ''}</span>`; depth = r[0];
    }
    return `<div class="tp-tree">${html}${'</li></ul>'.repeat(depth + 1)}</div>`;
  }
  const bars = b => { const max = Math.max(...b.r.map(r => r[2])); return `<div class="tp-bars">${b.r.map(r => `<div><span>${at(r)}</span><i style="--w:${r[2] / max * 100}%"></i><b>${num(r[2])}</b></div>`).join('')}</div>`; };
  // Wider maps (the subcontinent, Bengal, the Levant, the world) come from world/ground.json.
  const wide = (g, extra) => `<svg viewBox="0 0 ${g.w} ${g.h}" role="group" aria-label="${L('মানচিত্র', 'Map')}">${g.d.map(([own, d]) => `<path class="tp-ground${own ? ' own' : ''}" d="${d}"/>`).join('')}${g.l.map(x => `<text class="tp-place" x="${x[2]}" y="${x[3]}" text-anchor="middle">${at(x)}</text>`).join('')}${extra}</svg>`;
  const ground = extra => `<svg viewBox="0 0 ${M.w} ${M.h}" role="group" aria-label="${L('বাংলাদেশের মানচিত্র', 'Map of Bangladesh')}">${M.dist.map(d => `<path class="tp-ground" d="${d.d}"/>`).join('')}${extra}</svg>`;
  function mapOf(b) {
    if (b.m === 'rivers') return `<div class="wd-sea tp-map">${ground(b.p.map((id, i) => `<g class="tp-river" data-tp="pin" data-v="${i}"><title>${at(b.r[i])}</title><path class="hit" d="${M.r[id]}"/><path d="${M.r[id]}"/></g>`).join('') + BIG.map(([id, x, y]) => `<text class="tp-label" x="${x}" y="${y}" text-anchor="middle">${at(b.r[b.p.indexOf(id)])}</text>`).join(''))}</div>`;
    const g = G[b.m], pins = b.p.map((p, i) => { const [x, y] = point(p, g); return `<g class="tp-pin" data-tp="pin" data-v="${i}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><title>${at(b.r[i])}</title><g><circle r="13"/><text y="5.500" text-anchor="middle">${num(i + 1)}</text></g></g>`; }).join('');
    return `<div class="wd-sea tp-map${g ? ` at-${b.m}` : ''}">${g ? wide(g, pins) : ground(pins)}</div>`;
  }
  function table(b) {
    const n = b.h.length / 2, heads = Array.from({ length: n }, (_, i) => at(b.h, i * 2)), pins = Boolean(b.m);
    const grid = `<div class="wd-table tp-table c${n}${pins && n > 3 && b.m !== 'world' ? ' stack' : ''}"><table><thead><tr>${heads.map(x => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${b.r.map((r, j) => `<tr${pins ? ` data-row="${j}"` : ''}><th scope="row">${pins ? `<button type="button" data-tp="pin" data-v="${j}">${b.m !== 'rivers' ? `<i>${num(j + 1)}</i>` : ''}${at(r)}</button>` : at(r)}</th>${heads.slice(1).map((x, i) => `<td data-l="${x}"><span class="hi">${at(r, i * 2 + 2)}</span></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    return pins ? `<div class="tp-mapped${b.m === 'world' ? ' wide' : ''}">${mapOf(b)}${grid}</div>` : grid;
  }
  // Official links (the book shelf) and pictures from Wikimedia Commons, fetched only when a gallery is on screen.
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
  const links = b => `<ul class="tp-links">${b.r.map((r, i) => `<li><a href="${h(b.u[i])}" target="_blank" rel="noopener noreferrer">${at(r)}</a><span class="hi">${at(r, 2)}</span><small>${h(host(b.u[i]))}</small></li>`).join('')}</ul>`;
  const gallery = b => `<div class="tp-gallery">${b.r.map((r, i) => `<figure><div class="tp-pic" data-file="${h(b.f[i] || '')}"><span>${at(r)}</span></div><figcaption><b>${at(r)}</b><span class="hi">${at(r, 2)}</span></figcaption></figure>`).join('')}</div><p class="wd-foot">${L('ছবি: Wikimedia Commons, মুক্ত লাইসেন্স বা পাবলিক ডোমেইন। ছবিতে চাপ দিলে ছবির উৎস ও লাইসেন্সের পাতা খুলবে। Internet না থাকলে শুধু নাম দেখা যাবে।', 'Pictures: Wikimedia Commons, free licence or public domain. Press a picture to open its source and licence page. Without internet only the names show.')}</p>`;
  const PICS = new Map();
  async function pictures(root = document) {
    const boxes = [...root.querySelectorAll('.tp-pic[data-file]:not(.done)')].filter(x => x.dataset.file); if (!boxes.length) return;
    const want = [...new Set(boxes.map(x => x.dataset.file))].filter(f => !PICS.has(f));
    for (let i = 0; i < want.length; i += 40) {
      const part = want.slice(i, i + 40), url = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&prop=imageinfo&iiprop=url&iiurlwidth=480&titles=' + encodeURIComponent(part.map(f => 'File:' + f).join('|'));
      try {
        const r = await fetch(url); if (!r.ok) throw new Error('commons'); const j = await r.json(), key = t => t.replace(/^File:/, '').replace(/_/g, ' ');
        const got = new Map((j.query?.pages || []).filter(p => p.imageinfo?.[0]?.thumburl).map(p => [key(p.title), p.imageinfo[0]]));
        for (const f of part) PICS.set(f, got.get(key(f)) || null);
      } catch (e) { console.warn(e); return; }
    }
    for (const box of boxes) {
      const info = PICS.get(box.dataset.file); box.classList.add('done'); if (!info) continue;
      const name = box.querySelector('span')?.textContent || '';
      box.innerHTML = `<a href="${h(info.descriptionurl)}" target="_blank" rel="noopener noreferrer"><img src="${h(info.thumburl)}" alt="${h(name)}" loading="lazy" decoding="async"></a>`;
    }
  }

  const block = b => {
    if (b.k === 'admin') return adminHTML();
    if (b.k === 'links' || b.k === 'gallery') return `<section class="tp-wide">${b.t ? `<h2>${at(b.t)}</h2>` : ''}${note(b.note)}${(b.k === 'links' ? links : gallery)(b)}</section>`;
    if (b.k === 'text') return `<p class="tp-lead">${b.r.map(r => at(r)).join('</p><p class="tp-lead">')}</p>`;
    const body = note(b.note) + { facts, line, tree, bars, table }[b.k](b), title = b.t ? `<h2>${at(b.t)}</h2>` : '';
    return b.k === 'table' ? `<section class="tp-wide">${title}${body}</section>` : `<section class="wd-sheet">${title}${body}</section>`;
  };
  const blocks = t => note(t.note) + t.b.map(block).join('');
  const hideButton = () => `<button class="btn btn-outline tp-hide" type="button" data-tp="hide" aria-pressed="${S.hide}">${S.hide ? L('সব দেখাও', 'Show everything') : L('উত্তর লুকিয়ে পড়ো', 'Hide the answers')}</button>`;

  // Districts, upazilas, thanas, unions and seats
  function seats(d) {
    const name = at(d.n); if (d.s === 1) return name;
    return L(`${name}-১ থেকে ${name}-${num(d.s)}`, `${name}-1 to ${name}-${d.s}`);
  }
  const chips = list => `<ul class="tp-names">${list.map(x => `<li>${at(x)}</li>`).join('')}</ul>`;
  function districtCard() {
    const d = M.dist.find(x => x.id === S.dist);
    if (!d) return `<h2>${L('একটি জেলা বেছে নাও', 'Choose a district')}</h2><p>${L('মানচিত্রে চাপ দাও বা উপরের তালিকা থেকে বেছে নাও। সেই জেলার উপজেলা, থানা, ইউনিয়ন ও সংসদীয় আসন দেখা যাবে।', 'Press the map or use the list above to see its upazilas, thanas, unions and parliamentary seats.')}</p>`;
    const unions = d.u.reduce((a, u) => a + u[2], 0), list = U?.[S.upa];
    return `<h2>${L(`${at(d.n)} জেলা`, `${at(d.n)} District`)}</h2><dl class="wd-facts"><div><dt>${L('বিভাগ', 'Division')}</dt><dd>${at(M.div[d.v])}</dd></div><div><dt>${L('সংসদীয় আসন', 'Seats in parliament')}</dt><dd>${L(`${num(d.s)}টি: ${seats(d)}`, `${d.s}: ${seats(d)}`)}</dd></div><div><dt>${L('উপজেলা', 'Upazilas')}</dt><dd>${num(d.u.length)}</dd></div><div><dt>${L('ইউনিয়ন', 'Unions')}</dt><dd>${num(unions)}</dd></div>${d.c.length ? `<div><dt>${L('সিটি কর্পোরেশন', 'City corporation')}</dt><dd>${d.c.map(x => at(x)).join(', ')}</dd></div>` : ''}</dl>
      <h3>${L('উপজেলা: নামে চাপ দিলে ইউনিয়ন দেখা যাবে', 'Upazilas: press one to see its unions')}</h3><div class="tp-upa">${d.u.map(u => { const key = u[1] + '/' + d.id; return `<button type="button" data-tp="upa" data-v="${h(key)}" aria-pressed="${S.upa === key}">${at(u)} <small>${num(u[2])}</small></button>`; }).join('')}</div>
      ${S.upa ? `<div class="tp-unions">${!U ? L('খুলছে…', 'Opening…') : list?.length ? chips(list) : L('এই উপজেলার ইউনিয়নের তালিকা এখনো নেই।', 'No union list for this upazila yet.')}</div>` : ''}
      ${d.t.length ? `<h3>${L('আরও থানা', 'Other thanas')}</h3>${chips(d.t)}` : ''}`;
  }
  function adminHTML() {
    const per = M.div.map((v, i) => { const q = M.dist.filter(d => d.v === i); return [v, q.length, q.reduce((a, d) => a + d.u.length, 0), q.reduce((a, d) => a + d.s, 0)]; });
    const heads = [L('বিভাগ', 'Division'), L('জেলা', 'Districts'), L('উপজেলা', 'Upazilas'), L('আসন', 'Seats')];
    return `<label class="tp-choose"><span>${L('জেলা', 'District')}</span><select class="select" id="tpDistrict"><option value="">${L('বেছে নাও', 'Choose')}</option>${M.div.map((v, i) => `<optgroup label="${at(v)}">${M.dist.filter(d => d.v === i).map(d => `<option value="${h(d.id)}"${d.id === S.dist ? ' selected' : ''}>${at(d.n)}</option>`).join('')}</optgroup>`).join('')}</select></label>
      <div class="tp-mapped admin"><div class="wd-sea tp-map"><svg viewBox="0 0 ${M.w} ${M.h}" role="group" aria-label="${L('৬৪ জেলার মানচিত্র', 'Map of the 64 districts')}">${M.dist.map(d => `<path class="tp-dist${d.id === S.dist ? ' on' : ''}" data-tp="dist" data-v="${h(d.id)}" d="${d.d}" style="--c:${PAINT[d.v]}"><title>${at(d.n)}</title></path>`).join('')}${M.div.map((v, i) => { const q = M.dist.filter(d => d.v === i); return `<text class="div" x="${q.reduce((a, d) => a + d.p[0], 0) / q.length}" y="${q.reduce((a, d) => a + d.p[1], 0) / q.length}" text-anchor="middle">${at(v)}</text>`; }).join('')}<text class="chosen" id="tpChosen" text-anchor="middle"></text></svg></div><section class="wd-sheet" id="tpDistrictCard" aria-live="polite">${districtCard()}</section></div>
      <section class="tp-wide"><h2>${L('বিভাগ অনুযায়ী', 'By division')}</h2><div class="wd-table tp-table c4 nums"><table><thead><tr>${heads.map(x => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${per.map(p => `<tr><th scope="row">${at(p[0])}</th>${[1, 2, 3].map(i => `<td data-l="${heads[i]}">${num(p[i])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>
      <p class="wd-foot">${L('তালিকায় ৪৯৫ উপজেলা ও প্রায় ৪,৬০০ ইউনিয়ন আছে। ২০২৬ সালে অনুমোদিত নতুন উপজেলা এখনো মানচিত্রে আলাদা নয়। দেশের প্রায় ৮৭ হাজার গ্রাম ও শহরের মহল্লার নামের নির্ভরযোগ্য খোলা তালিকা নেই, তাই এখানে দেওয়া হয়নি। সীমানা © OpenStreetMap অবদানকারীরা (ODbL)।', 'The list holds 495 upazilas and about 4,600 unions. Upazilas approved in 2026 are not yet separate on the map. There is no reliable open list of the roughly 87,000 villages or of city mahallas, so they are not included. Boundaries © OpenStreetMap contributors (ODbL).')}</p>`;
  }
  function drawDistrict() {
    const card = document.getElementById('tpDistrictCard'); if (!card) return;
    card.innerHTML = districtCard(); document.querySelectorAll('.tp-dist').forEach(p => p.classList.toggle('on', p.dataset.v === S.dist));
    const d = M.dist.find(x => x.id === S.dist), mark = document.getElementById('tpChosen'); mark.textContent = d ? (isEn() ? d.n[1] : d.n[0]) : ''; if (d) { mark.setAttribute('x', Math.max(70, Math.min(M.w - 70, d.p[0]))); mark.setAttribute('y', d.p[1] + 8); } mark.parentNode.classList.toggle('picked', Boolean(d));
    const pick = document.getElementById('tpDistrict'); if (pick) pick.value = S.dist;
  }

  // The Bangladesh guide
  const here = () => currentPage === 'bangladesh';
  const mine = () => D.topics.filter(t => t.g !== 'history');
  function found(q) {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean), out = [];
    for (const t of D.topics) {
      const rows = t.b.flatMap(b => (b.r || []).map(r => r.filter(x => typeof x === 'string'))).filter(r => { const all = r.join(' ').toLowerCase(); return words.every(w => all.includes(w)); });
      const title = words.every(w => t.t.join(' ').toLowerCase().includes(w)); if (title || rows.length) out.push([t, rows, title]);
    }
    if (words.length) { const d = M.dist.filter(x => words.every(w => x.n.join(' ').toLowerCase().includes(w))); if (d.length) out.unshift([topic('admin'), [], true, d]); }
    return out.sort((a, b) => b[2] - a[2]);
  }
  function results() {
    const list = [...found(S.q), ...(window.ektuporiHistory?.find(S.q) || [])];
    if (!list.length) return `<div class="wd-wait"><p>${L('কিছু পাওয়া যায়নি। অন্য শব্দে খুঁজে দেখো।', 'Nothing found. Try another word.')}</p></div>`;
    return list.map(([t, rows, , dist]) => `<section class="wd-sheet tp-hit"><h2><button type="button" data-tp="${t.tab ? 'past' : 'open'}" data-v="${t.tab || t.id}">${at(t.t)}</button></h2>${dist ? `<div class="tp-upa">${dist.map(d => `<button type="button" data-tp="godist" data-v="${h(d.id)}">${at(d.n)}</button>`).join('')}</div>` : ''}${rows.slice(0, 6).map(r => `<p><b>${at(r)}</b> ${r.slice(2).length ? Array.from({ length: (r.length - 2) / 2 }, (_, i) => at(r, i * 2 + 2)).filter(Boolean).join('; ') : ''}</p>`).join('')}${rows.length > 6 ? `<p class="wd-foot">${L(`আরও ${num(rows.length - 6)}টি`, `${rows.length - 6} more`)}</p>` : ''}</section>`).join('');
  }
  function body() {
    if (S.q.trim().length > 1) return results();
    const t = topic(S.topic) || topic('profile');
    return `<div class="tp-split${S.topic ? ' open' : ''}"><nav aria-label="${L('বিষয়', 'Topics')}">${D.groups.map(g => `<h2>${at(g, 1)}</h2><div>${mine().filter(x => x.g === g[0]).map(x => `<button type="button" data-tp="open" data-v="${x.id}" aria-current="${x === t}">${at(x.t)}</button>`).join('')}</div>`).join('')}</nav>
      <article><header class="tp-head"><button class="tp-back" type="button" data-tp="back">${L('সব বিষয়', 'All topics')}</button><h1>${at(t.t)}</h1>${t.id === 'admin' ? '' : hideButton()}</header>${S.hide ? `<p class="wd-foot top">${L('ঢাকা অংশে চাপ দিলে লেখা দেখা যাবে।', 'Press a covered part to reveal it.')}</p>` : ''}${blocks(t)}<p class="wd-foot">${L('লেখা হয়েছে ২০ ডিসেম্বর ২০২৬-এ; সব লাইন আলাদা করে যাচাই করা হয়নি। পরীক্ষার আগে সরকারি উৎস বা বোর্ড বই মিলিয়ে নাও।', 'Written on 20 December 2026; not every line has been checked separately. Before an exam, check an official source or the board book.')}</p></article></div>`;
  }
  function render() {
    if (!here()) return;
    const c = document.getElementById('content');
    if (!D) { c.innerHTML = `<div class="wd" data-preserve-language><div class="wd-wait">${failed ? `<p>${L('তথ্য আনা গেল না। Internet সংযোগ দেখে আবার চেষ্টা করো।', 'Could not load this. Check your connection and try again.')}</p><button class="btn btn-primary" type="button" data-tp="again">${L('আবার চেষ্টা করো', 'Try again')}</button>` : L('খুলছে…', 'Opening…')}</div></div>`; return; }
    c.innerHTML = `<div class="wd hs tp${S.hide ? ' hiding' : ''}" data-preserve-language><input class="field tp-search" id="tpSearch" type="search" value="${h(S.q)}" placeholder="${L('বাংলাদেশ ও ইতিহাসের সব তথ্যে খোঁজো', 'Search all facts on Bangladesh and its history')}" aria-label="${L('খোঁজো', 'Search')}"><div id="tpBody">${body()}</div></div>`;
    if (S.topic === 'admin') drawDistrict();
    pictures(c);
    const nav = c.querySelector('.tp-split nav'), on = nav?.querySelector('[aria-current=true]'); if (on && nav.scrollHeight > nav.clientHeight) nav.scrollTop = on.offsetTop - nav.offsetTop - nav.clientHeight / 2;
  }
  const redraw = top => { if (here()) render(); else if (currentPage === 'history') window.ektuporiHistory?.render(); if (top) window.scrollTo(0, 0); };
  const acts = {
    open(v) { const t = topic(v); S.q = ''; if (t.g === 'lit') { window.ektuporiWriters.open(v); return; } if (t.g === 'history') { window.ektuporiHistory.go(v); return; } S.topic = v; if (here()) redraw(true); else setPage('bangladesh'); },
    past: v => window.ektuporiHistory.go(v),
    back() { S.topic = ''; redraw(true); }, again: () => open(),
    hide() { S.hide = !S.hide; const y = scrollY; redraw(); window.scrollTo(0, y); },
    dist(v) { S.dist = S.dist === v ? '' : v; S.upa = ''; drawDistrict(); if (S.dist && innerWidth <= 1000) document.getElementById('tpDistrictCard').scrollIntoView({ block: 'start', behavior: 'smooth' }); },
    godist(v) { S.dist = v; S.upa = ''; acts.open('admin'); },
    async upa(v) { S.upa = S.upa === v ? '' : v; drawDistrict(); if (S.upa && !U) { try { U = await get('bd-unions.json'); } catch { U = null; toast(L('ইউনিয়নের তালিকা আনা গেল না।', 'Could not load the unions.')); S.upa = ''; } drawDistrict(); } },
    pin(v, el) {
      const box = el.closest('.tp-mapped'), was = box.querySelector(`tr[data-row="${v}"]`).classList.contains('on');
      box.querySelectorAll('.on').forEach(x => x.classList.remove('on')); box.classList.toggle('picked', !was); if (was) return;
      const row = box.querySelector(`tr[data-row="${v}"]`), pin = box.querySelector(`.tp-map [data-v="${v}"]`); row.classList.add('on'); pin.classList.add('on'); pin.parentNode.append(pin);
      if (el.closest('.tp-map')) row.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); else if (innerWidth <= 1000) box.querySelector('.tp-map').scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
  };
  document.addEventListener('click', e => {
    const el = e.target.closest?.('[data-tp]'); if (el && acts[el.dataset.tp]) return acts[el.dataset.tp](el.dataset.v, el);
    const hidden = here() && S.hide && e.target.closest?.('.hi'); if (hidden) hidden.classList.toggle('seen');
  });
  document.addEventListener('change', e => { if (e.target.id === 'tpDistrict') { S.dist = e.target.value; S.upa = ''; drawDistrict(); } });
  let wait; document.addEventListener('input', e => { if (e.target.id !== 'tpSearch') return; S.q = e.target.value; clearTimeout(wait); wait = setTimeout(() => { const b = document.getElementById('tpBody'); if (b) b.innerHTML = body(); if (S.q.trim().length > 1) window.ektuporiHistory.load().then(() => { if (b?.isConnected) b.innerHTML = body(); }, () => {}); }, 160); });
  async function open() { failed = false; render(); if (D) return; try { await load(); } catch { failed = true; } render(); }
  window.addEventListener('ektupori:languagechange', () => { if (here()) render(); });
  window.ektuporiTopics = { load, blocks, pictures, html: id => blocks(topic(id)), title: id => at(topic(id).t) };
  titles.bangladesh = ['বাংলাদেশ পরিচিতি', ''];
  const previousRender = renderPage;
  renderPage = async function () { if (currentPage !== 'bangladesh') return previousRender(); await open(); };
})();
