// BCS syllabus on the syllabus page: the official preliminary topics become trackable chapters, the written syllabus is for reading.
(function () {
  'use strict';
  const isEn = () => window.ektuporiPreferences?.language === 'en';
  const L = (bn, en) => isEn() ? en : bn;
  const num = v => isEn() ? String(v) : String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const at = (row, i = 0) => h(row[isEn() ? i + 1 : i]);
  const SEED = 'bcsSyllabusSeed', SOURCE = 'bcs-official', STATES = [['শুরু হয়নি', 'Not started'], ['চলমান', 'In progress'], ['সম্পন্ন', 'Done']];
  const PDF = 'https://bpsc.gov.bd/pages/static-pages/691997b3933eb65569dde2bf';
  const S = { tab: 'pre', open: new Set() }; let D = null, names = new Map();
  async function load() {
    if (D) return; const r = await fetch('./world/bcs-syllabus.json'); if (!r.ok) throw new Error('syllabus'); D = await r.json();
    D.p.forEach((s, a) => s.g.forEach((g, b) => g.t.forEach((t, c) => names.set(`bcs50-${a}-${b}-${c + 1}`, [s, g, t]))));
  }
  // Runs once per browser: a chapter the student deletes later must not come back.
  async function seed() {
    if (allSettings.some(x => x.id === SEED)) return;
    const have = new Set((await getAll('syllabus')).map(x => x.id)), now = Date.now();
    const puts = [...names].filter(([id]) => !have.has(id)).map(([id, [s, g, t]], i) => ({ id, subject: s.k, chapter: `${g.n[0]} — ${t[0]}`, status: STATES[0][0], confidence: 3, note: '', createdAt: now + i, updatedAt: now, source: SOURCE }));
    if (puts.length) await bulkWrite('syllabus', { puts });
    await put('settings', { id: SEED, version: 1, at: now }); await refreshStores(['syllabus', 'settings']);
  }
  const order = k => { const i = D ? D.p.findIndex(s => s.k === k) : -1; return i < 0 ? 99 : i; };
  const split = x => { const i = x.chapter.indexOf(' — '); return i < 0 ? ['', x.chapter] : [x.chapter.slice(0, i), x.chapter.slice(i + 3)]; };
  const row = x => { const own = names.get(x.id); return `<li class="${x.status === 'সম্পন্ন' ? 'done' : ''}"><span>${own ? at(own[2]) : h(split(x)[1])}${x.note && x.source !== 'user-uploaded-bangla-syllabus' ? `<small>${h(x.note)}</small>` : ''}</span><select class="select" data-syllabus-status="${h(x.id)}" aria-label="${L('অগ্রগতি', 'Progress')}">${STATES.map(([v, en]) => `<option value="${v}" ${x.status === v ? 'selected' : ''}>${L(v, en)}</option>`).join('')}</select><button type="button" data-action="syllabus-revise" data-id="${h(x.id)}" title="${L('রিভিশনে রাখো', 'Add to revision')}" aria-label="${L('রিভিশনে রাখো', 'Add to revision')}">${svg('repeat')}</button><button type="button" class="del" data-action="delete-syllabus" data-id="${h(x.id)}" title="${L('মুছে ফেলো', 'Delete')}" aria-label="${L('মুছে ফেলো', 'Delete')}">×</button></li>`; };
  function subject(k) {
    const list = allSyllabus.filter(x => (x.subject || 'সাধারণ') === k), done = list.filter(x => x.status === 'সম্পন্ন').length, s = D?.p.find(z => z.k === k), groups = new Map();
    for (const x of list.sort((a, b) => String(a.id).localeCompare(String(b.id), 'en', { numeric: true }))) { const own = names.get(x.id), key = own ? own[1].n[0] : split(x)[0]; if (!groups.has(key)) groups.set(key, [own?.[1], []]); groups.get(key)[1].push(x); }
    return `<details class="sy-sub" data-sy-sub="${h(k)}" ${S.open.has(k) ? 'open' : ''}><summary><b>${s ? at(s.n) : h(k)}</b>${s ? `<em>${L(`${num(s.m)} নম্বর`, `${s.m} marks`)}</em>` : ''}<span>${num(done)}/${num(list.length)}</span><i style="--w:${list.length ? done / list.length * 100 : 0}%"></i></summary>
      ${s && k === 'বাংলা' ? `<p class="wd-foot top">${s.g.map(g => `${at(g.n)}: ${num(g.m)}`).join('; ')}</p>` : ''}${[...groups].map(([name, [g, rows]]) => `${name ? `<h3>${g ? at(g.n) : h(name)}${g?.m && s.g.length > 1 ? `<em>${L(`${num(g.m)} নম্বর`, `${g.m} marks`)}</em>` : ''}</h3>` : ''}<ul>${rows.map(row).join('')}</ul>`).join('')}</details>`;
  }
  function preliminary() {
    const keys = [...new Set([...(D ? D.p.map(s => s.k) : []), ...allSyllabus.map(x => x.subject || 'সাধারণ')])].filter(k => allSyllabus.some(x => (x.subject || 'সাধারণ') === k)).sort((a, b) => order(a) - order(b));
    const total = allSyllabus.length, done = allSyllabus.filter(x => x.status === 'সম্পন্ন').length, running = allSyllabus.filter(x => x.status === 'চলমান').length;
    return `<div class="sy-top"><section class="wd-sheet"><h2>${L('মোট অগ্রগতি', 'Overall progress')}</h2><p class="sy-big"><b>${num(done)}</b>/${num(total)} ${L('অধ্যায় শেষ', 'chapters done')}</p><div class="sy-bar"><i style="--w:${total ? done / total * 100 : 0}%"></i></div><p class="wd-foot">${L(`চলমান ${num(running)}টি, বাকি ${num(total - done - running)}টি`, `${running} in progress, ${total - done - running} to go`)}</p></section>
      ${D ? `<section class="wd-sheet"><h2>${L('নম্বর বণ্টন (৫০তম বিসিএস থেকে)', 'Marks (from the 50th BCS)')}</h2><div class="sy-marks">${D.p.map(s => `<div><span>${at(s.n)}</span><i style="--w:${s.m / 30 * 100}%"></i><b>${num(s.m)}</b><small>${s.m === s.o ? '' : L(`আগে ${num(s.o)}`, `was ${s.o}`)}</small></div>`).join('')}</div><p class="wd-foot">${L('মোট ২০০ নম্বর, সময় ২ ঘণ্টা। প্রতিটি ভুল উত্তরে ০.৫০ নম্বর কাটা যায়।', '200 marks in 2 hours. Each wrong answer costs 0.50.')} <a href="${PDF}" target="_blank" rel="noopener">${L('পিএসসির সিলেবাস পাতা', 'BPSC syllabus page')}</a></p></section>` : ''}</div>
      ${keys.map(subject).join('')}
      <details class="sy-sub sy-add"><summary><b>${L('নিজের অধ্যায় যোগ করো', 'Add your own chapter')}</b></summary><form id="syllabusForm" class="v4-form"><div class="field-group"><label class="field-label" for="syllabusSubject">${L('বিষয়', 'Subject')}</label><input class="field" id="syllabusSubject" list="sySubjects" required><datalist id="sySubjects">${keys.map(k => `<option value="${h(k)}">`).join('')}</datalist></div><div class="field-group"><label class="field-label" for="syllabusChapter">${L('অধ্যায়', 'Chapter')}</label><input class="field" id="syllabusChapter" required></div><div class="field-group"><label class="field-label" for="syllabusStatus">${L('অগ্রগতি', 'Progress')}</label><select class="select" id="syllabusStatus" style="width:100%">${STATES.map(([v, en]) => `<option value="${v}">${L(v, en)}</option>`).join('')}</select></div><div class="field-group"><label class="field-label" for="syllabusNote">${L('নোট (না দিলেও চলে)', 'Note (optional)')}</label><input class="field" id="syllabusNote"></div><input type="hidden" id="syllabusConfidence" value="3"><div class="v4-wide"><button class="btn btn-primary">${L('সিলেবাসে যোগ করো', 'Add to syllabus')}</button></div></form></details>`;
  }
  const written = () => !D ? '' : `<p class="tp-lead">${L('প্রিলিমিনারিতে টিকলে লিখিত পরীক্ষা: মোট ৯০০ নম্বর, পাস নম্বর গড়ে ৫০%। দুই ধরনের ক্যাডারেই আবেদন করলে ১,১০০ নম্বর।', 'After the preliminary comes the written exam: 900 marks, with a 50% average to pass. Applicants for both kinds of cadre sit 1,100 marks.')}</p>${D.w.map(w => `<section class="tp-wide"><h2>${at(w.n)}, ${L(`${num(w.m)} নম্বর`, `${w.m} marks`)}</h2><div class="wd-table tp-table c3"><table><thead><tr><th scope="col">${L('বিষয়', 'Subject')}</th><th scope="col">${L('নম্বর', 'Marks')}</th><th scope="col">${L('কী থাকে', 'What it covers')}</th></tr></thead><tbody>${w.r.map(r => `<tr><th scope="row">${at(r)}</th><td data-l="${L('নম্বর', 'Marks')}">${num(r[2])}</td><td data-l="${L('কী থাকে', 'What it covers')}">${at(r, 3)}</td></tr>`).join('')}</tbody></table></div></section>`).join('')}
      <section class="wd-sheet"><h2>${L('মৌখিক পরীক্ষা', 'Viva')}</h2><p>${L('পিএসসির সিলেবাস পাতায় মৌখিক পরীক্ষা ২০০ নম্বরের, পাস ৫০%। নতুন কয়েকটি বিসিএসের জন্য ১০০ নম্বরের কথাও প্রকাশিত হয়েছে, তাই নিজের বিসিএসের বিজ্ঞপ্তি দেখে নাও।', 'BPSC’s syllabus page gives 200 marks for the viva, with 50% to pass. For some recent BCS exams 100 marks has been reported, so check the circular of your own BCS.')}</p><p class="wd-foot"><a href="${PDF}" target="_blank" rel="noopener">${L('পিএসসির সিলেবাস পাতা', 'BPSC syllabus page')}</a></p></section>`;
  window.syllabusHTML = syllabusHTML = function () {
    return `<div class="wd sy" data-preserve-language><div class="tabs" role="tablist">${[['pre', L('প্রিলিমিনারি', 'Preliminary')], ['written', L('লিখিত ও মৌখিক', 'Written and viva')]].map(([k, t]) => `<button type="button" data-sy="tab" data-v="${k}" role="tab" aria-selected="${S.tab === k}">${t}</button>`).join('')}</div>${S.tab === 'pre' ? preliminary() : written()}</div>`;
  };
  document.addEventListener('click', e => { const el = e.target.closest?.('[data-sy=tab]'); if (el) { S.tab = el.dataset.v; renderPage(); } });
  document.addEventListener('toggle', e => { const k = e.target.dataset?.sySub; if (k) S.open[e.target.open ? 'add' : 'delete'](k); }, true);
  titles.syllabus = ['বিসিএস সিলেবাস', ''];
  const previousRender = renderPage;
  renderPage = async function () {
    if ((currentPage === 'syllabus' || currentPage === 'subjects') && db && !D) { try { await load(); await refreshStores(['settings']); await seed(); } catch (e) { console.warn('Syllabus not loaded', e); } }
    return previousRender();
  };
})();
