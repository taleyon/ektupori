// "আজকের পড়া": three things to do today, at the top of the dashboard, so there is no need to decide
// what to study: the flashcards that are due, the next chapter test, and the memorise round.
(function () {
  'use strict';
  const isEn = () => window.ektuporiPreferences?.language === 'en';
  const L = (bn, en) => isEn() ? en : bn;
  const num = v => isEn() ? String(v) : String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const today = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };

  async function card() {
    await refreshStores(['settings', 'jobs']);
    const get = id => allSettings.find(x => x.id === id) || {};
    const cp = get('cardProgress'), mp = get('memoryProgress'), t = today();
    const cardDue = Object.values(cp.items || {}).filter(s => s[0] <= t).length, cardNew = Math.max(0, (cp.perDay || 20) - (cp.day === t ? cp.newToday || 0 : 0));
    const memDue = Object.values(mp.items || {}).filter(v => v[1] <= t).length;
    let streak = 0; for (let d = t - ((cp.log || {})[t] ? 0 : 1); (cp.log || {})[d]; d--) streak++;
    let next = null; try { await window.ektuporiChapters?.load(); next = window.ektuporiChapters?.next(); } catch { /* offline: the chapter tile shows a plain button */ }
    const tile = (cls, step, title, text, btn, act) => `<article class="td-tile ${cls}"><span class="td-step">${step}</span><h3>${title}</h3><p>${text}</p><button type="button" class="btn btn-primary" data-td="${act}">${btn}</button></article>`;
    const soon = window.ektuporiJobs?.soon() || [];
    const jobsLine = soon.length ? `<div class="td-jobs"><b>${L('চাকরির সময়সীমা', 'Job deadlines')}:</b> ${soon.slice(0, 3).map(x => `${h(x.label)}, ${h(x.j.title)} (${x.d <= 0 ? L('আজ', 'today') : x.d === 1 ? L('কাল', 'tomorrow') : L(`${num(x.d)} দিন`, `${x.d} days`)})`).join('; ')} <button type="button" class="fc-link" data-td="jobs">${L('দেখো', 'View')}</button></div>` : '';
    return `<section class="td" data-preserve-language><div class="td-head"><div><h2>${L('আজকের পড়া', 'Today’s study')}</h2></div>${streak ? `<p class="td-streak"><b>${num(streak)}</b> ${L('দিন টানা', streak === 1 ? 'day in a row' : 'days in a row')}</p>` : ''}</div>
      ${jobsLine}<div class="td-grid">
        ${tile('cards', num(1), L('কার্ড ঘোরাও', 'Turn the cards'), cardDue || cardNew ? L(`রিভিউ ${num(cardDue)}টি, নতুন ${num(cardNew)}টি। ১০–১৫ মিনিট লাগবে।`, `${cardDue} to review, ${cardNew} new. About 10–15 minutes.`) : L('আজকের কার্ড শেষ। দারুণ!', 'All cards done today. Great!'), L('শুরু করো', 'Start'), 'cards')}
        ${tile('chapter', num(2), L('একটি অধ্যায়', 'One chapter'), next ? L(`এখন: <b>${h(window.ektuporiChapters.name(next[1]))}</b> (${h(window.ektuporiChapters.subject(next[0]))})। পড়ে ২০ প্রশ্নের পরীক্ষা দাও।`, `Next: <b>${h(window.ektuporiChapters.name(next[1]))}</b> (${h(window.ektuporiChapters.subject(next[0]))}). Read it, then take the 20-question test.`) : L('পড়ো, তারপর ছোট পরীক্ষা দাও।', 'Read, then take a short test.'), L('অধ্যায়ে যাও', 'Open chapters'), 'chapter')}
        ${tile('memory', num(3), L('মুখস্থ ঝালাই', 'Memorise round'), memDue ? L(`আগের শেখা ${num(memDue)}টি আজ আবার দেখার পালা।`, `${memDue} earlier items are due again today.`) : L('নতুন শব্দ, বাগধারা ও তথ্য শেখো।', 'Learn new words, idioms and facts.'), L('মুখস্থে যাও', 'Open memorise'), 'memory')}
      </div></section>`;
  }
  document.addEventListener('click', e => {
    const el = e.target.closest?.('[data-td]'); if (!el) return;
    const a = el.dataset.td;
    if (a === 'cards') { setPage('vocabulary'); setTimeout(() => document.querySelector('[data-fc="today"]:not([disabled])')?.click(), 700); }
    if (a === 'chapter') { setPage('chapters'); }
    if (a === 'memory') setPage('memory');
    if (a === 'jobs') setPage('jobs');
  });
  const previousRender = renderPage;
  renderPage = async function () {
    await previousRender();
    if (currentPage !== 'dashboard') return;
    try { const html = await card(); if (currentPage !== 'dashboard') return; const c = document.getElementById('content'); c.querySelector('.td')?.remove(); c.insertAdjacentHTML('afterbegin', html); } catch (e) { console.warn(e); }
  };
})();
