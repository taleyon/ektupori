// "মনে রাখার কৌশল": short cues for lists that are hard to remember (e.g. আমি ত্রিমেপ for the Indian
// states on Bangladesh's border). The same tricks are a flashcard deck, and a past question that touches
// one shows it under the explanation.
(function () {
  'use strict';
  const isEn = () => window.ektuporiPreferences?.language === 'en';
  const L = (bn, en) => isEn() ? en : bn;
  const num = v => isEn() ? String(v) : String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const GROUPS = [['bd', 'বাংলাদেশ', 'Bangladesh'], ['world', 'আন্তর্জাতিক', 'International'], ['sci', 'বিজ্ঞান', 'Science'], ['bn', 'বাংলা ভাষা', 'Bangla'], ['en', 'English', 'English'], ['math', 'গণিত', 'Maths']];
  let T = null, loading = null;
  const S = { g: '', q: '' };
  const load = () => loading ||= fetch('./world/tricks.json').then(r => { if (!r.ok) throw new Error('tricks'); return r.json(); }).then(d => (T = d)).catch(e => { loading = null; throw e; });

  // Tricks whose link words appear in a question (needs the list loaded; returns [] until then).
  function match(text) {
    if (!T || !text) return [];
    const t = String(text).toLowerCase();
    // A link word must not run on into a digit or Latin letter (so G-7 does not match G-77).
    const hit = w => { const s = w.toLowerCase(); for (let i = t.indexOf(s); i >= 0; i = t.indexOf(s, i + 1)) if (!/[0-9০-৯a-z]/.test(t[i + s.length] || '')) return true; return false; };
    return T.filter(x => x[7].some(hit)).slice(0, 2);
  }
  // A small box for under an explanation.
  function hint(text) {
    const m = match(text); if (!m.length) return '';
    return m.map(x => `<div class="tk-hint"><b>${L('মনে রাখার কৌশল', 'Memory trick')}: ${h(x[3])}</b><span>${x[4].map(([a, b]) => `${h(a)} = ${h(b)}`).join(', ')}</span></div>`).join('');
  }
  function card(x) {
    return `<article class="tk-card" data-g="${x[0]}"><p class="tk-q">${h(L(x[1], x[2]))}</p><p class="tk-cue">${h(x[3])}</p><dl class="fc-keys">${x[4].map(([a, b]) => `<div><dt>${h(a)}</dt><dd>${h(b)}</dd></div>`).join('')}</dl>${x[5] ? `<p class="fc-note">${h(x[5])}</p>` : ''}<p class="tk-src">${x[6] === 'p' ? L('প্রচলিত কৌশল', 'A widely used trick') : L('একটু পড়ির বানানো কৌশল', 'Made for Ektu Pori')}</p></article>`;
  }
  function render() {
    if (currentPage !== 'tricks') return; const c = document.getElementById('content');
    if (!T) { c.innerHTML = `<div class="wd"><div class="wd-wait">${L('খুলছে…', 'Opening…')}</div></div>`; return; }
    const q = S.q.trim().toLowerCase(), shown = T.filter(x => (!S.g || x[0] === S.g) && (!q || JSON.stringify(x).toLowerCase().includes(q)));
    c.innerHTML = `<div class="wd tk" data-preserve-language><div class="mt-top"><p>${L('লম্বা তালিকা মনে রাখতে প্রতিটি নামের প্রথম অক্ষর দিয়ে একটি ছোট শব্দ বা বাক্য বানানো হয়। পরীক্ষায় শব্দটি মনে পড়লেই পুরো তালিকা ফিরে আসে। নিজের কৌশলও বানাও: যত মজার, তত বেশি মনে থাকে।', 'A long list is easier to keep as a short word or sentence made from first letters. Recall the cue and the whole list comes back. Make your own too: the funnier, the better it sticks.')}</p>
      <button class="btn btn-primary" type="button" data-tk="cards">${L('ফ্ল্যাশকার্ডে অনুশীলন করো', 'Practise as flashcards')}</button></div>
      <div class="fc-tools"><div class="chips">${[['', 'সব', 'All'], ...GROUPS].map(([g, bn, en]) => `<button type="button" data-tk="g" data-v="${g}" aria-pressed="${S.g === g}">${L(bn, en)}</button>`).join('')}</div><input type="search" data-tk-q value="${h(S.q)}" placeholder="${L('খুঁজুন: সার্ক, ভিটামিন…', 'Search: SAARC, vitamin…')}" aria-label="${L('কৌশল খুঁজুন', 'Search the tricks')}"></div>
      <div class="tk-grid">${shown.map(card).join('') || `<div class="wd-wait"><p>${L('কিছু পাওয়া গেল না।', 'Nothing found.')}</p></div>`}</div></div>`;
  }
  document.addEventListener('click', e => {
    const el = e.target.closest?.('[data-tk]'); if (!el) return;
    if (el.dataset.tk === 'g') { S.g = el.dataset.v; render(); }
    if (el.dataset.tk === 'cards') window.ektuporiCards?.study('trick');
  });
  document.addEventListener('input', e => { if (e.target.matches('[data-tk-q]')) { S.q = e.target.value; const p = e.target.selectionStart; render(); const el = document.querySelector('[data-tk-q]'); el?.focus(); el?.setSelectionRange(p, p); } });
  window.addEventListener('ektupori:languagechange', () => { if (currentPage === 'tricks') render(); });
  // Load in the background so past questions can show their trick.
  setTimeout(() => load().catch(() => {}), 3000);

  window.ektuporiTricks = { match, hint, load };
  titles.tricks = ['মনে রাখার কৌশল', ''];
  const previousRender = renderPage;
  renderPage = async function () { if (currentPage !== 'tricks') return previousRender(); render(); try { await load(); } catch { } render(); };
})();
