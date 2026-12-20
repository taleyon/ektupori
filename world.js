// The world: continent maps, countries and currencies, straits, Nobel Prizes, the UN and other organisations.
// Data lives in world/*.json and is loaded only when this page opens. Nobel data comes live from nobelprize.org.
(function () {
  'use strict';
  const isEn = () => window.ektuporiPreferences?.language === 'en';
  const L = (bn, en) => isEn() ? en : bn;
  const num = v => isEn() ? String(v) : String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const pick = (row, i) => row[isEn() ? i + 1 : i];
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = name => `<svg class="app-ui-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#ep-icon-${name}"></use></svg>`;
  const flag = c => `<img class="wd-flag" src="./world/flags/${c}.svg" alt="" width="30" height="20" loading="lazy">`;
  const $ = s => document.querySelector('#content ' + s);
  const here = () => currentPage === 'world';
  const short = c => (isEn() ? c.e : c.b).replace(/ \(.*/, '');
  // The page language first, the other language small underneath.
  const both = (bn, en, extra = '') => isEn() ? `${h(en)}${extra ? ` (${h(extra)})` : ''}<small lang="bn">${h(bn)}</small>` : `${h(bn)}<small lang="en">${h(en)}${extra ? ` (${h(extra)})` : ''}</small>`;
  const longDate = v => new Date(v).toLocaleDateString(isEn() ? 'en-GB' : 'bn-BD', { day: 'numeric', month: 'long', year: 'numeric' });

  const TABS = [['map', 'মানচিত্র', 'Maps'], ['countries', 'দেশ, রাজধানী ও মুদ্রা', 'Countries, capitals, currencies'], ['straits', 'প্রণালি ও খাল', 'Straits and canals'], ['nobel', 'নোবেল পুরস্কার', 'Nobel Prizes'], ['un', 'জাতিসংঘ', 'United Nations'], ['orgs', 'আন্তর্জাতিক সংস্থা', 'Organisations'], ['more', 'সীমারেখা, দিবস ও আরও', 'Lines, days and more']];
  const CONTINENTS = { world: ['বিশ্ব', 'World'], as: ['এশিয়া', 'Asia'], eu: ['ইউরোপ', 'Europe'], af: ['আফ্রিকা', 'Africa'], na: ['উত্তর আমেরিকা', 'North America'], sa: ['দক্ষিণ আমেরিকা', 'South America'], oc: ['ওশেনিয়া', 'Oceania'], an: ['অ্যান্টার্কটিকা', 'Antarctica'] };
  const CATS = { phy: ['পদার্থবিজ্ঞান', 'Physics'], che: ['রসায়ন', 'Chemistry'], med: ['চিকিৎসাবিজ্ঞান', 'Physiology or Medicine'], lit: ['সাহিত্য', 'Literature'], pea: ['শান্তি', 'Peace'], eco: ['অর্থনীতি', 'Economic Sciences'] };
  const PAINT = ['#CBE2C0', '#F4DDA4', '#EBC3B2', '#C3D6EC', '#DCC8E6', '#F1EBCB', '#BFE0DA'];
  // Other labelled places, and label points where the middle of the largest polygon reads badly.
  const PLACES = { Greenland: ['গ্রিনল্যান্ড (ডেনমার্ক)', 'Greenland (Denmark)'], 'W. Sahara': ['পশ্চিম সাহারা', 'Western Sahara'], 'Puerto Rico': ['পুয়ের্তো রিকো (যুক্তরাষ্ট্র)', 'Puerto Rico (USA)'], 'New Caledonia': ['নিউ ক্যালেডোনিয়া (ফ্রান্স)', 'New Caledonia (France)'], 'Falkland Is.': ['ফকল্যান্ড দ্বীপপুঞ্জ', 'Falkland Islands'], 'Hong Kong': ['হংকং (চীন)', 'Hong Kong (China)'], 'Fr. Polynesia': ['ফরাসি পলিনেশিয়া', 'French Polynesia'], Antarctica: ['অ্যান্টার্কটিকা', 'Antarctica'] };
  const SPOT = { US: [-98.5, 39.5], CA: [-107, 58], NO: [8.8, 61], CL: [-70.8, -30], VN: [108.3, 13.6], HR: [16.2, 45.5], MY: [102.4, 4], ID: [113.6, -0.8], JP: [138.2, 36.4], NZ: [171, -43.4], PH: [121.2, 16.6], SO: [45.6, 4.6], FR: [2.4, 46.6], DK: [9.2, 56], PG: [143.6, -6.2], IN: [78.8, 22.6], SE: [15.5, 62.3], FI: [26.4, 63.3] };

  const S = { tab: 'map', map: 'as', mode: 'name', pick: '', q: '', cont: 'all', strait: 'all', year: 0, nq: '', quiz: null };
  let D = null, loading = null, failed = false, mapView = null;
  async function get(path) { const r = await fetch('./world/' + path); if (!r.ok) throw new Error(path); return r.json(); }
  const script = src => new Promise((ok, no) => { const el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = no; document.head.append(el); });
  function load() {
    return loading ||= (async () => {
      const [countries, facts, straits] = await Promise.all([get('countries.json'), get('facts.json'), get('straits.json')]);
      D = { countries, facts, straits, by: new Map(countries.map(c => [c.c, c])), paths: {} };
    })().catch(error => { loading = null; throw error; });
  }
  let shapes = null;
  function loadShapes() {
    return shapes ||= (async () => {
      const [topo] = await Promise.all([get('map-50m.json'), window.EktuGeo ? null : script('./vendor/geo/geo.min.js')]);
      const G = window.EktuGeo, geometries = topo.objects.countries.geometries, near = G.neighbors(geometries), colours = [];
      geometries.forEach((g, i) => { const used = new Set(near[i].map(n => colours[n])); const start = (g.properties.c || g.properties.o || '').charCodeAt(0) % PAINT.length; for (let k = 0; k < PAINT.length; k++) if (!used.has((start + k) % PAINT.length)) { colours[i] = (start + k) % PAINT.length; break; } });
      const features = G.feature(topo, topo.objects.countries).features;
      features.forEach((f, i) => {
        f.colour = colours[i] ?? 0; f.c = f.properties.c || '';
        const parts = f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates.map(p => ({ type: 'Polygon', coordinates: p })) : [f.geometry];
        const main = parts.reduce((a, b) => G.geoArea(b) > G.geoArea(a) ? b : a); f.main = main; f.spot = SPOT[f.c] || G.geoCentroid(main);
      });
      return features;
    })().catch(error => { shapes = null; throw error; });
  }

  // ---------- country card ----------
  const cont = c => CONTINENTS[c.k][isEn() ? 1 : 0];
  function cardHTML(code) {
    const c = D.by.get(code); if (!c) return '';
    return `<header>${flag(c.c)}<div><h3>${h(isEn() ? c.e : c.b)}</h3><p lang="${isEn() ? 'bn' : 'en'}">${h(isEn() ? c.b : c.e)}</p></div><button class="icon-btn" type="button" data-wd="card-close" aria-label="${L('বন্ধ করো', 'Close')}">×</button></header>
      <dl><div><dt>${L('রাজধানী', 'Capital')}</dt><dd>${both(c.cb, c.ce)}</dd></div><div><dt>${L('মুদ্রা', 'Currency')}</dt><dd>${both(c.mb, c.me, c.mc)}</dd></div><div><dt>${L('মহাদেশ', 'Continent')}</dt><dd>${cont(c)}</dd></div><div><dt>${L('আয়তন', 'Area')}</dt><dd>${c.a < 1 ? L('০.৪৪ বর্গকিমি', '0.44 km²') : c.a.toLocaleString(isEn() ? 'en-GB' : 'bn-BD') + L(' বর্গকিমি', ' km²')}</dd></div></dl>${c.t ? `<p class="wd-note">${h(pick(c.t, 0))}</p>` : ''}`;
  }
  function showCard(code) { S.pick = code; const el = $('.wd-card'); if (el) { el.hidden = !code; el.innerHTML = code ? cardHTML(code) : ''; } mapView?.select(code); }

  // ---------- maps ----------
  const FIT = {
    as: [[27, 36], [26, 41], [35, 13], [78, 5], [105, -10], [141, -9], [146, 44], [130, 53], [88, 52], [60, 55], [50, 12]], eu: [[-24, 64], [-10, 36], [35, 34.6], [45, 41], [50, 55], [44, 68], [26, 71.3], [-11, 52]],
    af: [[-18, 15], [-9, 37.5], [11, 37.5], [51.5, 12], [20, -35], [58, -20]], na: [[-166, 60], [-157, 71.5], [-124, 40], [-105, 19], [-83, 7], [-59, 12], [-53, 47], [-30, 83], [-95, 83], [-20, 72]], sa: [[-82, -5], [-72, 12.8], [-50, 5], [-34.5, -7], [-68, -56], [-76, -50]], oc: [[113, -25], [131, 8], [147, -44], [170, 12], [179, -38], [188, -14], [202, 3], [167, -47.5]]
  };
  function projection(id, w, ht) {
    const G = window.EktuGeo, pad = Math.min(w, ht) * .035, box = [[pad, pad], [w - pad, ht - pad]], points = FIT[id] && { type: 'MultiPoint', coordinates: FIT[id] };
    const turn = { as: [-88, -24], eu: [-14, -53], af: [-19, -1], na: [92, -46], sa: [60, 22], oc: [-158, 14], an: [0, 90] }[id];
    if (id === 'world') return G.geoEqualEarth().rotate([-11, 0]).fitExtent([[6, 6], [w - 6, ht - 6]], { type: 'MultiPoint', coordinates: [[-168.9, 0], [190.9, 0], [0, 83], [0, -57]] });
    if (id === 'an') return G.geoAzimuthalEqualArea().rotate(turn).clipAngle(60).fitExtent(box, { type: 'MultiPoint', coordinates: [[0, -57], [90, -57], [180, -57], [-90, -57]] });
    return G.geoAzimuthalEqualArea().rotate(turn).clipAngle(120).fitExtent(box, points);
  }
  const ruler = document.createElement('canvas').getContext('2d');
  // One interactive map: shapes scale with the zoom, text does not, and labels appear as room allows.
  function drawMap(box, features, id, options = {}) {
    const G = window.EktuGeo, w = Math.max(300, box.clientWidth), ht = Math.max(320, box.clientHeight), ns = 'http://www.w3.org/2000/svg';
    const proj = projection(id, w, ht), margin = id === 'world' ? 0 : w; if (margin && proj.clipExtent) proj.clipExtent([[-margin, -margin], [w + margin, ht + margin]]);
    const path = G.geoPath(proj).digits(1);
    box.innerHTML = `<svg viewBox="0 0 ${w} ${ht}" role="group" aria-label="${L('মানচিত্র', 'Map')}"><g class="wd-shapes"></g><g class="wd-text" aria-hidden="true"></g></svg>`;
    const svg = box.querySelector('svg'), shapesG = box.querySelector('.wd-shapes'), text = box.querySelector('.wd-text');
    const dim = c => id !== 'world' && id !== 'an' && (!c || c.k !== id), nodes = [];
    let html = `<path class="wd-grid" d="${path(G.geoGraticule10()) || ''}"/>`;
    const items = [];
    for (const f of features) {
      const d = path(f); if (!d) continue;
      const c = D.by.get(f.c), other = PLACES[f.properties.o], spot = id === 'world' && f.c === 'RU' ? [96, 62] : f.c === 'RU' ? [43, 57] : f.c === 'CL' && id === 'world' ? [-71, -30] : f.spot;
      html += `<path class="wd-land${dim(c) ? ' dim' : ''}" ${f.c ? `data-c="${f.c}"` : ''} d="${d}" style="--c:${PAINT[f.colour]}"><title>${c && S.mode !== 'hide' ? h(isEn() ? c.e : c.b) : other ? h(other[isEn() ? 1 : 0]) : ''}</title></path>`;
      const at = proj(spot); if (!at || options.plain) continue;
      const b = path.bounds(f.main), span = Math.min(b[1][0] - b[0][0], (b[1][1] - b[0][1]) * 1.8);
      if (c && !dim(c)) items.push({ c, at, cap: proj(c.p), span }); else if (other && (id === 'world' || id === 'an' || id === 'na' || id === 'af' || id === 'oc')) items.push({ other, at, span });
    }
    if (!options.plain) for (const c of D.countries) if (!dim(c) && !items.some(i => i.c === c) && id !== 'an') { const at = proj(c.p); if (at) items.push({ c, at, cap: at, span: .5 }); }
    items.sort((a, b) => (b.c?.c === 'BD') - (a.c?.c === 'BD') || b.span - a.span);
    html += items.filter(i => i.c && i.span < 5).map(i => `<circle class="wd-isle" data-c="${i.c.c}" cx="${i.at[0].toFixed(1)}" cy="${i.at[1].toFixed(1)}" r="4"/>`).join('');
    shapesG.innerHTML = html; nodes.push(...shapesG.querySelectorAll('.wd-isle'));
    let t = G.zoomIdentity;
    const name = i => i.other ? i.other[isEn() ? 1 : 0] : S.mode === 'capital' ? (isEn() ? i.c.ce : i.c.cb) : S.mode === 'money' ? (isEn() ? i.c.me : i.c.mb) : short(i.c);
    function labels() {
      text.textContent = ''; if (options.plain) return;
      let tight = false; const taken = [], free = r => r[0] > 0 && r[1] > 0 && r[2] < w && r[3] < ht && taken.every(o => r[0] > o[2] || r[2] < o[0] || r[1] > o[3] || r[3] < o[1]);
      const put = (x, y, lines, cls, anchor, force) => {
        const px = tight ? 11.5 : cls === 'other' ? 12 : 14, gap = tight ? 13 : 16; ruler.font = `650 ${px}px "Anek Bangla"`;
        const width = Math.max(...lines.map(l => ruler.measureText(l).width)), hgt = lines.length * gap, left = anchor === 'start' ? x : x - width / 2, r = [left - 2, y - hgt / 2 - 1, left + width + 2, y + hgt / 2 + 1];
        if (!force && !free(r)) return false;
        taken.push(r);
        const el = document.createElementNS(ns, 'text'); el.setAttribute('class', cls); el.setAttribute('text-anchor', anchor); el.setAttribute('font-size', px);
        lines.forEach((l, i) => { const s = document.createElementNS(ns, 'tspan'); s.setAttribute('x', x.toFixed(1)); s.setAttribute('y', (y - hgt / 2 + (tight ? 10 : 12.5) + i * gap).toFixed(1)); if (i) s.setAttribute('class', 'sub'); s.textContent = l; el.append(s); });
        text.append(el); return true;
      };
      const dot = p => { const el = document.createElementNS(ns, 'circle'); el.setAttribute('class', 'wd-cap'); el.setAttribute('cx', p[0].toFixed(1)); el.setAttribute('cy', p[1].toFixed(1)); el.setAttribute('r', 3); text.append(el); };
      const order = S.pick ? [...items].sort((a, b) => (b.c?.c === S.pick) - (a.c?.c === S.pick)) : items;
      const missed = [];
      const place = i => {
        const chosen = i.c && i.c.c === S.pick;
        if (S.mode === 'hide' && !chosen) return;
        if (S.mode !== 'name' && i.other) return;
        const size = i.span * t.k, capital = S.mode === 'capital' && i.cap, p = t.apply(capital ? i.cap : i.at);
        if (p[0] < 0 || p[1] < 0 || p[0] > w || p[1] > ht) return;
        if (!chosen && size < (id === 'world' ? 34 : 13) && !(i.span < 5 && t.k > (id === 'world' ? 6 : 1.3))) return;
        const label = name(i);
        if (chosen && S.mode === 'hide') { put(p[0], p[1], [isEn() ? i.c.e : i.c.b, isEn() ? i.c.ce : i.c.cb], 'chosen', 'middle', true); return; }
        if (capital) { if (put(p[0] + 7, p[1], [label], chosen ? 'chosen' : '', 'start')) dot(p); else if (put(p[0] - 7 - (ruler.measureText(label).width), p[1], [label], chosen ? 'chosen' : '', 'start')) dot(p); else missed.push(i); return; }
        const small = i.span < 5, x = small ? p[0] + 7 : p[0], anchor = small ? 'start' : 'middle', words = label.split(' ');
        const halves = words.length > 1 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : null;
        ruler.font = '650 14px "Anek Bangla"';
        const wide = halves && !small && ruler.measureText(label).width > size;
        if (wide ? !put(x, p[1], halves, i.other ? 'other' : chosen ? 'chosen' : 'two', anchor) : !put(x, p[1], [label], i.other ? 'other' : chosen ? 'chosen' : '', anchor)) if (!halves || wide || !put(x, p[1], halves, 'two', anchor)) missed.push(i);
      };
      order.forEach(place);
      // Names that did not fit get one more try in smaller type.
      tight = true; missed.splice(0).forEach(place);
    }
    let frame = 0;
    const zoom = G.zoom().scaleExtent([1, id === 'world' ? 24 : 14]).translateExtent([[0, 0], [w, ht]]).filter(e => (!e.ctrlKey || e.type === 'wheel') && !e.button && (e.type !== 'wheel' || e.ctrlKey || e.metaKey || options.wheel) && (e.type !== 'touchstart' || e.touches.length > 1 || t.k > 1)).on('zoom', e => {
      t = e.transform; shapesG.setAttribute('transform', t); for (const n of nodes) n.setAttribute('r', 4 / t.k); box.classList.toggle('zoomed', t.k > 1);
      cancelAnimationFrame(frame); frame = requestAnimationFrame(labels); options.moved?.(t);
    });
    const sel = G.select(svg).call(zoom); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) sel.on('dblclick.zoom', null);
    document.fonts?.ready.then(labels); labels(); options.moved?.(t);
    svg.addEventListener('click', e => { const c = e.target.dataset?.c; if (options.plain) return; showCard(c && D.by.has(c) && c !== S.pick ? c : ''); });
    const view = {
      labels, proj, by: f => sel.call(zoom.scaleBy, f), reset: () => sel.call(zoom.transform, G.zoomIdentity),
      select(code) { shapesG.querySelectorAll('.on').forEach(n => n.classList.remove('on')); if (code) shapesG.querySelectorAll(`[data-c="${code}"]`).forEach(n => { n.classList.add('on'); if (n.classList.contains('wd-land')) n.parentNode.insertBefore(n, shapesG.querySelector('.wd-isle')); }); labels(); }
    };
    if (S.pick && !options.plain) view.select(S.pick);
    return view;
  }
  const zoomButtons = () => `<div class="wd-zoom"><button type="button" data-wd="in" aria-label="${L('বড় করো', 'Zoom in')}">+</button><button type="button" data-wd="out" aria-label="${L('ছোট করো', 'Zoom out')}">−</button><button type="button" data-wd="reset" aria-label="${L('পুরোটা দেখাও', 'Show all')}">${icon('expand')}</button></div>`;
  const chips = (kind, list, value) => `<div class="chips" role="group">${list.map(([id, bn, en]) => `<button type="button" data-wd="${kind}" data-v="${id}" aria-pressed="${value === id}">${L(bn, en)}</button>`).join('')}</div>`;
  function mapHTML() {
    const count = S.map === 'world' ? D.countries.length : D.countries.filter(c => c.k === S.map).length;
    return `<div class="wd-bar">${chips('continent', Object.entries(CONTINENTS).map(([k, v]) => [k, ...v]), S.map)}${S.map === 'an' ? '' : chips('mode', [['name', 'দেশের নাম', 'Countries'], ['capital', 'রাজধানী', 'Capitals'], ['money', 'মুদ্রা', 'Currencies'], ['hide', 'নাম লুকাও', 'Hide names']], S.mode)}</div>
      <div class="wd-stage"><div class="wd-map" id="wdMap"><p class="wd-wait">${L('মানচিত্র আসছে…', 'Loading the map…')}</p></div>${zoomButtons()}<aside class="wd-card" hidden aria-live="polite"></aside></div>
      <p class="wd-foot">${S.map === 'an' ? L('অ্যান্টার্কটিকায় কোনো দেশ নেই। ১৯৫৯ সালের অ্যান্টার্কটিক চুক্তি অনুযায়ী মহাদেশটি শুধু শান্তি ও গবেষণার জন্য।', 'Antarctica has no countries. Under the 1959 Antarctic Treaty it is kept for peace and research.') : `${S.mode === 'hide' ? L('নাম মনে করার চেষ্টা করো, তারপর দেশে চাপ দিয়ে মিলিয়ে দেখো।', 'Try to recall each name, then press the country to check.') : L(`${num(count)}টি ${S.map === 'world' ? 'দেশ' : 'দেশ'}। যেকোনো দেশে চাপ দিলে বিস্তারিত দেখাবে; বড় করলে ছোট দেশের নামও আসবে।`, `${count} countries. Press any country for details; zoom in to see the names of small ones.`)}`} ${L('সীমানা Natural Earth-এর; বিরোধপূর্ণ এলাকার সীমানা কারও দাবির স্বীকৃতি নয়।', 'Boundaries are from Natural Earth and do not endorse any claim over disputed areas.')}</p>`;
  }
  async function startMap() {
    const id = S.map, box = document.getElementById('wdMap'); if (!box) return;
    try { const features = await loadShapes(); if (!box.isConnected) return; mapView = drawMap(box, features, id, {}); if (S.pick) showCard(S.pick); }
    catch { if (box.isConnected) box.innerHTML = again(); }
  }
  const again = () => `<div class="wd-wait"><p>${L('তথ্য আনা গেল না। Internet সংযোগ দেখে আবার চেষ্টা করো।', 'Could not load this. Check your connection and try again.')}</p><button class="btn btn-primary" type="button" data-wd="again">${L('আবার চেষ্টা করো', 'Try again')}</button></div>`;

  // ---------- countries ----------
  function countryRows() {
    const q = S.q.trim().toLowerCase(), list = D.countries.filter(c => (S.cont === 'all' || c.k === S.cont) && (!q || [c.b, c.e, c.cb, c.ce, c.mb, c.me, c.mc].some(v => v.toLowerCase().includes(q))));
    list.sort((a, b) => isEn() ? a.e.localeCompare(b.e) : a.b.localeCompare(b.b, 'bn'));
    $('.wd-count').textContent = L(`${num(list.length)}টি দেশ`, `${list.length} ${list.length === 1 ? 'country' : 'countries'}`);
    $('.wd-table tbody').innerHTML = list.map(c => `<tr><th scope="row">${flag(c.c)}<button type="button" data-wd="onmap" data-v="${c.c}" title="${L('মানচিত্রে দেখো', 'See on the map')}">${both(c.b, c.e)}</button></th><td data-l="${L('রাজধানী', 'Capital')}">${both(c.cb, c.ce)}</td><td data-l="${L('মুদ্রা', 'Currency')}">${both(c.mb, c.me, c.mc)}</td></tr>${c.t ? `<tr class="wd-tip"><td colspan="3">${h(pick(c.t, 0))}</td></tr>` : ''}`).join('') || `<tr><td colspan="3"><div class="empty">${L('কিছু পাওয়া যায়নি। বানান বদলে দেখো।', 'Nothing found. Try another spelling.')}</div></td></tr>`;
  }
  const countriesHTML = () => `<div class="wd-bar">${chips('cont', [['all', 'সব', 'All'], ...Object.entries(CONTINENTS).filter(([k]) => k !== 'world' && k !== 'an').map(([k, v]) => [k, ...v])], S.cont)}<input class="field" id="wdSearch" type="search" value="${h(S.q)}" placeholder="${L('দেশ, রাজধানী বা মুদ্রা খুঁজো', 'Find a country, capital or currency')}" aria-label="${L('খুঁজো', 'Search')}"></div>
    <div class="wd-line"><span class="wd-count" aria-live="polite"></span><button class="btn btn-primary" type="button" data-wd="quiz">${L('নিজেকে যাচাই করো', 'Test yourself')}</button></div>
    <div class="wd-table"><table><thead><tr><th scope="col">${L('দেশ', 'Country')}</th><th scope="col">${L('রাজধানী', 'Capital')}</th><th scope="col">${L('মুদ্রা', 'Currency')}</th></tr></thead><tbody></tbody></table></div><p class="wd-foot">${L(`জাতিসংঘের ১৯৩টি সদস্য, ২টি পর্যবেক্ষক রাষ্ট্র, এবং কসোভো ও তাইওয়ান। তথ্য মিলানো হয়েছে ${longDate(D.facts.checked)}।`, `The 193 UN members, 2 observer states, and Kosovo and Taiwan. Checked on ${longDate(D.facts.checked)}.`)}</p>`;
  const shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function startQuiz() {
    const pool = D.countries.filter(c => c.u !== 2 && c.c !== 'PS' && c.c !== 'IL' && (S.cont === 'all' || c.k === S.cont)), same = pool.length < 8 ? D.countries : pool;
    const make = c => {
      const kind = shuffle(['capital', 'capital', 'country', 'money'])[0], value = x => kind === 'capital' ? (isEn() ? x.ce : x.cb) : kind === 'money' ? (isEn() ? x.me : x.mb) : isEn() ? x.e : x.b, right = value(c), options = new Set([right]);
      for (const o of shuffle(same)) { if (options.size > 3) break; if (o !== c && value(o) !== value(c)) options.add(value(o)); }
      const name = isEn() ? c.e : c.b, capital = isEn() ? c.ce : c.cb;
      return { c: c.c, right, options: shuffle([...options]), q: kind === 'capital' ? L(`${name}: রাজধানী কোনটি?`, `What is the capital of ${name}?`) : kind === 'money' ? L(`${name}: মুদ্রার নাম কী?`, `What is the currency of ${name}?`) : L(`${capital} কোন দেশের রাজধানী?`, `${capital} is the capital of which country?`) };
    };
    S.quiz = { list: shuffle(pool).slice(0, 10).map(make), at: 0, score: 0, chose: null }; render();
  }
  function quizHTML() {
    const Q = S.quiz, q = Q.list[Q.at];
    if (!q) return `<section class="wd-quiz"><p>${L('শেষ!', 'Done!')}</p><h2>${L(`${num(Q.list.length)}টির মধ্যে ${num(Q.score)}টি ঠিক`, `${Q.score} of ${Q.list.length} correct`)}</h2><div class="row-btns"><button class="btn btn-primary" type="button" data-wd="quiz">${L('আরও ১০টি', '10 more')}</button><button class="btn btn-outline" type="button" data-wd="quiz-end">${L('তালিকায় ফেরো', 'Back to the list')}</button></div></section>`;
    return `<section class="wd-quiz"><p>${num(Q.at + 1)} / ${num(Q.list.length)}</p><h2>${h(q.q)}</h2><div class="wd-options">${q.options.map((o, i) => `<button type="button" data-wd="answer" data-v="${i}" ${Q.chose !== null ? 'disabled' : ''} class="${Q.chose === null ? '' : o === q.right ? 'right' : Q.chose === i ? 'wrong' : ''}">${h(o)}${Q.chose !== null && o === q.right ? ` <span>✓</span>` : Q.chose === i ? ' <span>✗</span>' : ''}</button>`).join('')}</div><div class="row-btns">${Q.chose !== null ? `<button class="btn btn-primary" type="button" data-wd="quiz-next">${L('পরের প্রশ্ন', 'Next question')}</button>` : ''}<button class="btn btn-outline" type="button" data-wd="quiz-end">${L('বন্ধ করো', 'Stop')}</button></div></section>`;
  }

  // ---------- straits ----------
  const straitPins = () => D.straits.map((s, i) => [s, i + 1]);
  function straitsHTML() {
    const s = D.straits.find(x => x.id === S.strait), i = D.straits.indexOf(s);
    const list = `<nav class="wd-list" aria-label="${L('প্রণালি ও খাল', 'Straits and canals')}"><button type="button" data-wd="strait" data-v="all" aria-current="${!s}"><b>${icon('grid')}</b><span>${L('সব একসাথে', 'All together')}</span></button>${straitPins().map(([x, n]) => `<button type="button" data-wd="strait" data-v="${x.id}" aria-current="${x === s}"><b>${num(n)}</b><span>${h(isEn() ? x.e : x.b)}</span></button>`).join('')}</nav>`;
    if (!s) return `<div class="wd-split">${list}<div><div class="wd-stage short"><div class="wd-map" id="wdStraits"><p class="wd-wait">${L('মানচিত্র আসছে…', 'Loading the map…')}</p></div>${zoomButtons()}</div><p class="wd-foot">${L(`${num(D.straits.filter(x => x.k === 'strait').length)}টি প্রণালি ও চ্যানেল এবং ${num(D.straits.filter(x => x.k === 'canal').length)}টি খাল। নম্বরে চাপ দিলে বড় মানচিত্র খুলবে।`, `${D.straits.filter(x => x.k === 'strait').length} straits and channels and ${D.straits.filter(x => x.k === 'canal').length} canals. Press a number for its large map.`)}</p></div></div>`;
    const en = isEn(), v = a => h(a[en ? 1 : 0]);
    return `<div class="wd-split">${list}<article class="wd-strait"><header><div><h2>${h(en ? s.e : s.b)}</h2><p ${en ? 'lang="bn"' : 'lang="en"'}>${h(en ? s.b : s.e)}</p></div><div class="row-btns"><button class="icon-btn" type="button" data-wd="strait" data-v="${D.straits.at(i - 1).id}" aria-label="${L('আগেরটি', 'Previous')}">${icon('left')}</button><button class="icon-btn" type="button" data-wd="strait" data-v="${D.straits[(i + 1) % D.straits.length].id}" aria-label="${L('পরেরটি', 'Next')}">${icon('right')}</button></div></header>
      <div class="wd-sea" id="wdStrait"><p class="wd-wait">${L('মানচিত্র আসছে…', 'Loading the map…')}</p></div>
      <dl><div><dt>${L('যুক্ত করেছে', 'Joins')}</dt><dd>${v(s.j)}</dd></div><div><dt>${s.id === 'kiel' ? L('কোথায়', 'Where') : L('পৃথক করেছে', 'Separates')}</dt><dd>${v(s.s)}</dd></div>${s.n ? `<div class="wide"><dt>${L('মনে রাখো', 'Remember')}</dt><dd>${v(s.n)}</dd></div>` : ''}</dl></article></div>`;
  }
  async function startStraits() {
    const s = D.straits.find(x => x.id === S.strait);
    document.querySelector('.wd-list [aria-current="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    if (!s) {
      const box = document.getElementById('wdStraits'); if (!box) return;
      try {
        const features = await loadShapes(); if (!box.isConnected) return;
        const pins = document.createElement('div'); pins.className = 'wd-pins'; let proj = null;
        const place = t => { if (!proj) return; [...pins.children].forEach((el, i) => { const p = t.apply(proj(D.straits[i].p)); el.style.transform = `translate(${p[0] * pins.ratio}px,${p[1] * pins.ratio}px)`; el.hidden = p[0] < 0 || p[1] < 0 || p[0] > box.clientWidth || p[1] > box.clientHeight; }); };
        mapView = drawMap(box, features, 'world', { plain: true, moved: place }); proj = mapView.proj; pins.ratio = 1;
        pins.innerHTML = straitPins().map(([x, n]) => `<button type="button" class="${x.k}" data-wd="strait" data-v="${x.id}" title="${h(isEn() ? x.e : x.b)}" aria-label="${h(isEn() ? x.e : x.b)}">${num(n)}</button>`).join('');
        box.append(pins); place(window.EktuGeo.zoomIdentity);
      } catch { if (box.isConnected) box.innerHTML = again(); }
      return;
    }
    const box = document.getElementById('wdStrait');
    try {
      const lands = D.paths[s.id] ||= await get(`straits/${s.id}.json`); if (!box.isConnected) return;
      const small = box.clientWidth < 560, f = small ? 1.55 : 1, [x, y] = s.r;
      const word = (l, i) => { const t = l[isEn() ? 4 : 3], words = t.split(' '), water = l[0] === 'w', px = (l[0] === 'c' ? 19 : water ? 23 : 25) * f, two = words.length > 1 && (small || t.length > 15), rows = two ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [t], half = Math.max(...rows.map(r => r.length)) * px * .27; const cx = Math.max(half + 8, Math.min(892 - half, l[1])); return `${l[0] === 'c' ? `<circle class="wd-cap" cx="${l[1]}" cy="${l[2] - px * .9}" r="5"/>` : ''}<text class="${water ? 'water' : l[0] === 'c' ? 'city' : 'land'}" font-size="${px}" text-anchor="middle">${rows.map((r, k) => `<tspan x="${cx}" y="${(Math.max(px * rows.length, Math.min(628, l[2] + (k - (rows.length - 1) / 2) * px * 1.12 + px * .3))).toFixed(1)}">${h(r)}</tspan>`).join('')}</text>`; };
      box.innerHTML = `<svg viewBox="0 0 900 640" role="img" aria-label="${h(isEn() ? s.e : s.b)}">${lands.map(([, d], n) => `<path class="wd-land" d="${d}" style="--c:${PAINT[n % PAINT.length]}"/>`).join('')}${s.c ? `<polyline class="wd-canal" points="${s.c.join(' ')}"/>` : `<circle class="wd-ring" cx="${x}" cy="${y}" r="34"/>`}${s.l.map(word).join('')}</svg>`;
    } catch { if (box?.isConnected) box.innerHTML = again(); }
  }

  // ---------- Nobel ----------
  const NOBEL = 'ektupori_nobel_v1', CAT = { Physics: 'phy', Chemistry: 'che', 'Physiology or Medicine': 'med', Literature: 'lit', Peace: 'pea', 'Economic Sciences': 'eco' };
  let nobel = null, nobelState = '';
  function savedNobel() { try { const v = JSON.parse(localStorage.getItem(NOBEL)); if (v?.list?.length) return v; } catch { /* start again */ } return null; }
  const bundled = () => ({ at: 0, list: D.facts.nobel.map(([y, c, en, , why]) => ({ y: +y, c, l: en.split(';').map(n => [n, why]) })) });
  async function refreshNobel() {
    nobel ||= savedNobel() || bundled();
    if (nobelState === 'busy' || Date.now() - nobel.at < 1800000) return;
    nobelState = 'busy';
    try {
      let response = await fetch('/api/nobel').catch(() => null);
      if (!response?.ok) response = await fetch('https://api.nobelprize.org/2.1/nobelPrizes?limit=1000');
      const data = await response.json(), list = data.nobelPrizes.map(p => ({ y: +p.awardYear, c: CAT[p.category.en], d: p.dateAwarded || '', l: (p.laureates || []).map(x => [(x.knownName || x.orgName || x.fullName || {}).en || '', (x.motivation?.en || '').replace(/^"|"$/g, '')]) })).filter(p => p.c && p.y);
      if (list.length < 600) throw new Error('short');
      const newest = Math.max(...nobel.list.map(p => p.y)); nobel = { at: Date.now(), list };
      if (S.year === newest) S.year = 0;
      try { localStorage.setItem(NOBEL, JSON.stringify(nobel)); } catch { /* no room: keep it for this visit */ }
      nobelState = '';
    } catch { nobelState = 'failed'; }
    if (here() && S.tab === 'nobel') drawNobel();
  }
  const ours = p => D.facts.nobel.find(r => +r[0] === p.y && r[1] === p.c && r[2].split(';').length === p.l.length);
  function prizeHTML(p, withYear) {
    const own = ours(p), names = own && !isEn() ? own[3].split(';') : p.l.map(x => x[0]), reasons = own && !isEn() ? [own[5]] : [...new Set(p.l.map(x => x[1]).filter(Boolean))];
    return `<article class="wd-prize" data-cat="${p.c}"><h3>${CATS[p.c][isEn() ? 1 : 0]}${withYear ? `, ${num(p.y)}` : ''}</h3>${p.l.length ? `<p class="names">${names.map((n, i) => `<span>${h(n)}${own && !isEn() ? `<small lang="en">${h(p.l[i][0])}</small>` : ''}</span>`).join('')}</p>${reasons.map(r => `<p ${own && !isEn() ? '' : 'lang="en"'}>${h(r)}</p>`).join('')}` : `<p>${p.d && new Date(p.d) > new Date() ? L('এখনো ঘোষণা হয়নি', 'Not announced yet') : L('এ বছর দেওয়া হয়নি', 'Not awarded this year')}</p>`}</article>`;
  }
  function drawNobel() {
    const el = $('#wdNobel'); if (!el) return;
    const years = [...new Set(nobel.list.map(p => p.y))].sort((a, b) => b - a); if (!years.includes(S.year)) S.year = years[0];
    const q = S.nq.trim().toLowerCase(), order = Object.keys(CATS), i = years.indexOf(S.year);
    const live = nobel.at ? L(`nobelprize.org থেকে আনা, ${longDate(nobel.at)}${nobelState === 'failed' ? '। এখন নতুন তথ্য আনা যায়নি' : ''}`, `From nobelprize.org, ${longDate(nobel.at)}${nobelState === 'failed' ? '. Could not refresh just now' : ''}`) : nobelState === 'busy' ? L('নোবেলের website থেকে সর্বশেষ তথ্য আসছে…', 'Getting the latest from the Nobel website…') : L('Internet না থাকায় শুধু সাম্প্রতিক কয়েক বছর দেখাচ্ছে', 'Offline: showing only recent years');
    $('#wdNobelStatus').textContent = live;
    const select = $('#wdYear'); select.innerHTML = years.map(y => `<option value="${y}" ${y === S.year ? 'selected' : ''}>${num(y)}</option>`).join(''); select.disabled = !!q;
    $('[data-wd=year-next]').disabled = !!q || i <= 0; $('[data-wd=year-prev]').disabled = !!q || i >= years.length - 1;
    const found = q && nobel.list.filter(p => { const own = ours(p); return String(p.y) === S.nq.trim().replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)) || p.l.some(x => x[0].toLowerCase().includes(q)) || own?.[3].includes(S.nq.trim()) || CATS[p.c].some(c => c.toLowerCase() === q); }).sort((a, b) => b.y - a.y);
    const list = q ? found.slice(0, 60) : nobel.list.filter(p => p.y === S.year).sort((a, b) => order.indexOf(a.c) - order.indexOf(b.c));
    el.innerHTML = list.map(p => prizeHTML(p, !!q)).join('') || `<div class="empty">${L('কাউকে পাওয়া যায়নি। ইংরেজি নামে খুঁজে দেখো, যেমন Tagore।', 'No one found. Try part of the name, e.g. Tagore.')}</div>`;
  }
  const nobelHTML = () => `<div class="wd-bar wd-years"><div class="row-btns"><button class="icon-btn" type="button" data-wd="year-prev" aria-label="${L('আগের বছর', 'Previous year')}">${icon('left')}</button><select class="select" id="wdYear" aria-label="${L('বছর', 'Year')}"></select><button class="icon-btn" type="button" data-wd="year-next" aria-label="${L('পরের বছর', 'Next year')}">${icon('right')}</button></div><input class="field" id="wdNobelSearch" type="search" value="${h(S.nq)}" placeholder="${L('বিজয়ী খুঁজো, যেমন Tagore', 'Find a laureate, e.g. Tagore')}" aria-label="${L('বিজয়ী খুঁজো', 'Find a laureate')}"></div><p class="wd-foot top" id="wdNobelStatus" aria-live="polite"></p><div class="wd-prizes" id="wdNobel"></div>
    <section class="wd-sheet"><h2>${L('নোবেল নিয়ে যা জানা দরকার', 'What to know about the prize')}</h2>${factList(D.facts.nobelFacts)}</section>`;

  // ---------- facts ----------
  const factList = rows => `<dl class="wd-facts">${rows.map(r => `<div><dt>${h(pick(r, 0))}</dt><dd>${h(pick(r, 2))}</dd></div>`).join('')}</dl>`;
  const people = codes => `<ul class="wd-flags">${codes.map(c => `<li>${flag(c)}${h(isEn() ? D.by.get(c).e.replace(/ \(.*/, '') : D.by.get(c).b.replace(/ \(.*/, ''))}</li>`).join('')}</ul>`;
  const table = (head, rows) => `<div class="wd-table"><table><thead><tr>${head.map(x => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((x, i) => i ? `<td data-l="${head[i]}">${x || '<span class="none">–</span>'}</td>` : `<th scope="row">${x}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const named = (short, r) => `<span><b>${h(short)}</b><small>${h(isEn() ? r[2] : r[1])}</small></span>`;
  const checked = () => `<p class="wd-foot">${L(`প্রধানদের নাম ${longDate(D.facts.checked)} তারিখে মিলানো। নাম জানা না থাকলে ঘরটি ফাঁকা রাখা হয়েছে।`, `Names of heads were checked on ${longDate(D.facts.checked)}. Where the name was not confirmed the cell is blank.`)}</p>`;
  function unHTML() {
    const F = D.facts, year = new Date().getFullYear(), over = year > 2026, terms = F.e10.filter(t => year >= t[1] && year <= t[2]);
    return `<div class="wd-two"><section class="wd-sheet"><h2>${L('জাতিসংঘ এক নজরে', 'The UN at a glance')}</h2>${factList(F.un)}</section><div>
      <section class="wd-sheet accent"><h2>${L('জাতিসংঘে বাংলাদেশ', 'Bangladesh in the UN')}</h2>${factList(F.bd)}</section>
      <section class="wd-sheet"><h2>${L('মহাসচিব', 'Secretary-General')}</h2><p>${over ? L('আন্তোনিও গুতেরেসের মেয়াদ ৩১ ডিসেম্বর ২০২৬-এ শেষ হয়েছে। এখনকার মহাসচিবের নাম un.org/sg-তে দেখে নাও।', 'António Guterres’s term ended on 31 December 2026. See un.org/sg for the current office-holder.') : L('আন্তোনিও গুতেরেস (পর্তুগাল), নবম মহাসচিব। মেয়াদ শেষ ৩১ ডিসেম্বর ২০২৬। ২০ ডিসেম্বর পর্যন্ত নিরাপত্তা পরিষদ উত্তরসূরি ঠিক করতে পারেনি; গায়ানার ক্যাথরিন পোলার্ডকে অস্থায়ী দায়িত্ব দেওয়ার প্রস্তাব আছে।', 'António Guterres (Portugal), the ninth. His term ends on 31 December 2026. As of 20 December the Security Council had not agreed on a successor; Catherine Pollard of Guyana has been proposed as caretaker.')}</p>
      <ol class="wd-sg">${F.sg.map(s => `<li>${flag(s[2])}<span>${h(pick(s, 0))}</span><b>${num(s[3])}</b></li>`).join('')}</ol></section></div></div>
      <section class="wd-sheet"><h2>${L('নিরাপত্তা পরিষদ', 'Security Council')}</h2><p>${L('মোট ১৫ সদস্য: ৫টি স্থায়ী (ভেটো ক্ষমতা আছে) ও ১০টি অস্থায়ী (মেয়াদ ২ বছর)।', '15 members: 5 permanent, with a veto, and 10 elected for two years.')}</p><h3>${L('স্থায়ী', 'Permanent')}</h3>${people(F.p5)}${terms.length ? terms.map(t => `<h3>${L(`অস্থায়ী, ${num(t[1])}–${num(t[2])}`, `Elected, ${t[1]}–${t[2]}`)}</h3>${people(t[0])}`).join('') : `<p>${L('এখনকার অস্থায়ী সদস্যদের নাম un.org/securitycouncil-এ দেখো।', 'See un.org/securitycouncil for the current elected members.')}</p>`}${year === 2026 ? `<h3>${L('২০২৭ সালের ১ জানুয়ারি যোগ দেবে', 'Joining on 1 January 2027')}</h3>${people(F.e10[2][0])}` : ''}</section>
      <section class="wd-sheet"><h2>${L('জাতিসংঘের সংস্থা', 'UN agencies')}</h2>${table([L('সংস্থা', 'Agency'), L('প্রতিষ্ঠা', 'Founded'), L('সদর দপ্তর', 'Headquarters'), L('প্রধান', 'Head')], F.agencies.map(a => [named(a[0], a), num(a[3]), h(pick(a, 4)), h(pick(a, 6))]))}${checked()}</section>`;
  }
  const orgsHTML = () => `<section class="wd-sheet">${table([L('সংস্থা', 'Organisation'), L('প্রতিষ্ঠা', 'Founded'), L('সদর দপ্তর', 'Headquarters'), L('সদস্য', 'Members'), L('প্রধান', 'Head')], D.facts.orgs.map(o => [named(o[0], o), h(pick(o, 3)), h(pick(o, 5)), num(o[7]), h(pick(o, 8))]))}<p class="wd-foot">${L('BRICS-এর ১১ সদস্যের মধ্যে সৌদি আরবের যোগদান এখনো নিশ্চিত নয়। আমিরাত ২০২৬ সালের মে মাসে OPEC ছেড়েছে; পূর্ব তিমুর ২০২৫ সালের অক্টোবরে ASEAN-এ যোগ দিয়েছে।', 'Of the 11 BRICS members, Saudi Arabia’s entry is still unconfirmed. The UAE left OPEC in May 2026; Timor-Leste joined ASEAN in October 2025.')}</p>${checked()}</section>`;
  function moreHTML() {
    const F = D.facts, today = new Date(), key = d => `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, next = F.days.find(d => d[0] >= key(today)) || F.days[0];
    const day = v => new Date(`2024-${v}T12:00`).toLocaleDateString(isEn() ? 'en-GB' : 'bn-BD', { day: 'numeric', month: 'long' });
    return `<div class="wd-two"><section class="wd-sheet"><h2>${L('সীমারেখা', 'Boundary lines')}</h2>${factList(F.lines)}</section><section class="wd-sheet"><h2>${L('সবচেয়ে বড়, ছোট, উঁচু', 'Largest, smallest, highest')}</h2>${factList(F.most)}</section><section class="wd-sheet"><h2>${L('ভৌগোলিক উপনাম', 'Geographical nicknames')}</h2>${factList(F.names)}</section><section class="wd-sheet"><h2>${L('আন্তর্জাতিক দিবস', 'International days')}</h2><dl class="wd-facts days">${F.days.map(d => `<div ${d === next ? 'class="next"' : ''}><dt>${day(d[0])}</dt><dd>${h(pick(d, 1))}${d === next ? ` <small>${d[0] === key(today) ? L('আজ', 'today') : L('সামনে', 'next')}</small>` : ''}</dd></div>`).join('')}</dl></section></div>`;
  }

  // ---------- page ----------
  function render() {
    if (!here()) return;
    mapView = null; const c = document.getElementById('content');
    if (!D) { c.innerHTML = `<div class="wd" data-preserve-language>${failed ? again() : `<p class="wd-wait">${L('খুলছে…', 'Opening…')}</p>`}</div>`; return; }
    const body = { map: mapHTML, countries: S.quiz ? quizHTML : countriesHTML, straits: straitsHTML, nobel: nobelHTML, un: unHTML, orgs: orgsHTML, more: moreHTML }[S.tab]();
    c.innerHTML = `<div class="wd" data-preserve-language><div class="tabs" role="tablist">${TABS.map(t => `<button type="button" role="tab" data-wd="tab" data-v="${t[0]}" aria-selected="${t[0] === S.tab}">${L(t[1], t[2])}</button>`).join('')}</div><div role="tabpanel">${body}</div></div>`;
    $('.tabs [aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    if (S.tab === 'map') startMap(); else if (S.tab === 'straits') startStraits(); else if (S.tab === 'countries' && !S.quiz) countryRows(); else if (S.tab === 'nobel') { nobel ||= savedNobel() || bundled(); refreshNobel(); drawNobel(); }
  }
  async function open() { failed = false; render(); if (D) return; try { await load(); } catch { failed = true; } render(); }
  const acts = {
    tab: v => { S.tab = v; S.quiz = null; render(); window.scrollTo(0, 0); }, again: open,
    continent: v => { S.map = v; S.pick = ''; render(); }, mode: v => { S.mode = v; S.pick = v === 'hide' ? '' : S.pick; document.querySelectorAll('[data-wd=mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); if (v === 'hide' || $('.wd-land title')?.textContent === '') render(); else mapView?.labels(); },
    in: () => mapView?.by(1.7), out: () => mapView?.by(1 / 1.7), reset: () => mapView?.reset(), 'card-close': () => showCard(''),
    cont: v => { S.cont = v; document.querySelectorAll('[data-wd=cont]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); countryRows(); }, onmap: v => { S.tab = 'map'; S.map = D.by.get(v).k; S.pick = v; if (S.mode === 'hide') S.mode = 'name'; render(); window.scrollTo(0, 0); },
    quiz: startQuiz, 'quiz-end': () => { S.quiz = null; render(); }, 'quiz-next': () => { S.quiz.at++; S.quiz.chose = null; render(); $('.wd-options button, .wd-quiz .btn')?.focus(); }, answer: v => { const Q = S.quiz, q = Q.list[Q.at]; if (Q.chose !== null) return; Q.chose = +v; if (q.options[Q.chose] === q.right) Q.score++; render(); $('[data-wd=quiz-next]')?.focus(); },
    strait: v => { S.strait = v; const top = $('.wd-list')?.scrollTop; render(); const list = $('.wd-list'); if (list && top) { list.scrollTop = top; list.querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); } },
    'year-prev': () => step(1), 'year-next': () => step(-1)
  };
  function step(by) { const years = [...new Set(nobel.list.map(p => p.y))].sort((a, b) => b - a); S.year = years[years.indexOf(S.year) + by] || S.year; drawNobel(); }
  document.addEventListener('click', e => { const el = e.target.closest?.('[data-wd]'); if (el && acts[el.dataset.wd]) acts[el.dataset.wd](el.dataset.v); });
  document.addEventListener('input', e => { if (e.target.id === 'wdSearch') { S.q = e.target.value; countryRows(); } if (e.target.id === 'wdNobelSearch') { S.nq = e.target.value; drawNobel(); } });
  document.addEventListener('change', e => { if (e.target.id === 'wdYear') { S.year = +e.target.value; drawNobel(); } });
  let width = innerWidth, timer = 0;
  window.addEventListener('resize', () => { if (innerWidth === width) return; width = innerWidth; clearTimeout(timer); timer = setTimeout(() => { if (here() && (S.tab === 'map' || S.tab === 'straits')) render(); }, 250); });
  window.addEventListener('ektupori:languagechange', () => { if (S.quiz) S.quiz = null; if (here()) render(); });
  titles.world = ['বিশ্ব পরিচয়', ''];
  const previousRender = renderPage;
  renderPage = async function () { if (currentPage !== 'world') return previousRender(); await open(); };
})();
