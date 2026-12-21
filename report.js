// "ভুল আছে?" — a small button under any answered question. The report goes to the server without
// signing in; when offline it waits on this device and goes later. Admin accounts read the reports
// on a page of their own.
(function () {
  'use strict';
  const isEn = () => window.ektuporiPreferences?.language === 'en';
  const L = (bn, en) => isEn() ? en : bn;
  const num = v => isEn() ? String(v) : String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = 'ektuporiReports';
  const KINDS = [['answer', 'উত্তর ভুল', 'The answer is wrong'], ['question', 'প্রশ্ন বা অপশনে ভুল', 'The question or an option is wrong'], ['explain', 'ব্যাখ্যা ভুল', 'The explanation is wrong'], ['spelling', 'বানান ভুল', 'A spelling mistake'], ['other', 'অন্য কিছু', 'Something else']];
  const kindName = k => { const x = KINDS.find(y => y[0] === k); return x ? L(x[1], x[2]) : k; };
  const store = v => { try { if (v === undefined) return JSON.parse(localStorage.getItem(KEY)) || { queue: [], sent: [] }; localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode: the report is sent now or lost */ } return { queue: [], sent: [] }; };

  // The button other pages put under a question. ref says where it is; item is the question as the learner saw it.
  function button(ref, question, options = [], answer = -1, why = '') {
    const item = [question, ...options.map((o, j) => (j === answer ? '✓ ' : '• ') + o), why ? '— ' + why : ''].filter(Boolean).join('\n');
    const done = store().sent.includes(ref) || store().queue.some(x => x.ref === ref);
    return `<button class="rp-btn" type="button" data-rp="${h(ref)}" data-rp-item="${h(item)}" ${done ? 'data-done="1"' : ''}>${done ? L('রিপোর্ট পাঠানো হয়েছে', 'Reported') : L('ভুল আছে?', 'Something wrong?')}</button>`;
  }

  async function post(path, body) {
    const r = await fetch('/api/' + path, { method: 'POST', credentials: 'same-origin', headers: { 'x-ektupori': '1', 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => null); if (!r.ok) throw Object.assign(new Error(d?.error || 'server'), { status: r.status }); return d;
  }
  async function flush() {
    const s = store(); if (!s.queue.length || !navigator.onLine) return;
    const left = [];
    for (const x of s.queue) { try { await post('report', x); s.sent.push(x.ref); } catch (e) { if (e.status !== 400) left.push(x); } }
    s.queue = left; s.sent = s.sent.slice(-500); store(s);
  }

  // ---------- the form ----------
  let box = null, current = null;
  function open(el) {
    current = { ref: el.dataset.rp, item: el.dataset.rpItem, el };
    box?.remove(); box = document.createElement('div'); box.className = 'rp-back';
    box.innerHTML = `<form class="rp-box" role="dialog" aria-modal="true" aria-labelledby="rpTitle" data-preserve-language><h2 id="rpTitle">${L('কী ভুল আছে?', 'What is wrong?')}</h2>
      <p class="rp-item">${h(current.item.split('\n')[0])}</p>
      <fieldset><legend>${L('ভুলের ধরন', 'Kind of mistake')}</legend>${KINDS.map(([k, bn, en], i) => `<label><input type="radio" name="kind" value="${k}" ${i === 0 ? 'checked' : ''}><span>${L(bn, en)}</span></label>`).join('')}</fieldset>
      <label class="rp-note"><span>${L('ঠিকটা কী হবে? (না লিখলেও চলবে)', 'What should it be? (optional)')}</span><textarea name="note" rows="3" maxlength="1000" placeholder="${L('যেমন: সঠিক উত্তর গ, কারণ…', 'For example: the right answer is C, because…')}"></textarea></label>
      <p class="rp-foot">${L('নাম বা অ্যাকাউন্ট ছাড়াই পাঠানো যায়। Internet না থাকলে পরে নিজে থেকে যাবে।', 'No name or account needed. Without internet it is sent later by itself.')}</p>
      <div class="rp-act"><button class="btn btn-outline" type="button" data-rp-close>${L('বাদ দাও', 'Cancel')}</button><button class="btn btn-primary" type="submit">${L('রিপোর্ট পাঠাও', 'Send report')}</button></div></form>`;
    document.body.append(box); box.querySelector('input').focus();
  }
  function close() { box?.remove(); box = null; current?.el?.focus?.(); current = null; }
  async function send(form) {
    const f = new FormData(form), x = { ref: current.ref, kind: f.get('kind'), item: current.item, note: String(f.get('note') || '').trim(), page: currentPage };
    const s = store(); s.queue.push(x); store(s);
    const el = current.el; close();
    for (const b of document.querySelectorAll('.rp-btn')) if (b.dataset.rp === x.ref) { b.dataset.done = '1'; b.textContent = L('রিপোর্ট পাঠানো হয়েছে', 'Reported'); }
    await flush();
    toast(store().queue.some(y => y.ref === x.ref) ? L('Internet এলে রিপোর্টটি পাঠানো হবে।', 'The report will be sent when you are online.') : L('ধন্যবাদ। রিপোর্টটি পাঠানো হয়েছে।', 'Thank you. Your report was sent.'));
    el?.focus?.();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest?.('.rp-btn'); if (b) { if (b.dataset.done) return toast(L('এই প্রশ্নটির রিপোর্ট আগেই পাঠানো হয়েছে।', 'You have already reported this question.')); e.preventDefault(); return open(b); }
    if (e.target.closest?.('[data-rp-close]') || e.target === box) close();
  });
  document.addEventListener('submit', e => { if (e.target.closest?.('.rp-box')) { e.preventDefault(); send(e.target); } });
  document.addEventListener('keydown', e => { if (box && e.key === 'Escape') close(); });
  window.addEventListener('online', flush); setTimeout(flush, 4000);

  // ---------- reading the reports (admin accounts only) ----------
  const S = { list: null, done: false, error: '' };
  async function load() {
    S.list = null; S.error = ''; draw();
    try { const r = await fetch('/api/reports' + (S.done ? '?done=1' : ''), { credentials: 'same-origin', cache: 'no-store' }); const d = await r.json().catch(() => null); if (!r.ok) throw new Error(d?.error || 'server'); S.list = d.reports; }
    catch (e) { S.error = e.message; }
    draw();
  }
  const when = t => new Date(t).toLocaleString(isEn() ? 'en-GB' : 'bn-BD', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  const where = ref => { const [k, a, b] = ref.split(':'); return k === 'exam' ? L(`প্রশ্নপত্র ${a}, প্রশ্ন ${num(+b + 1)}`, `Paper ${a}, question ${+b + 1}`) : k === 'mem' ? L(`মুখস্থ তালিকা ${a}`, `Memorise list ${a}`) : k === 'math' ? L(`গণিত: ${a}`, `Maths: ${a}`) : ref; };
  function draw() {
    if (currentPage !== 'reports') return; const c = document.getElementById('content');
    const list = S.error === 'not_admin' || S.error === 'login' ? `<div class="wd-wait"><p>${L('এই পাতা শুধু admin অ্যাকাউন্ট দেখতে পায়।', 'Only admin accounts can see this page.')}</p></div>` : S.error ? `<div class="wd-wait"><p>${L('রিপোর্ট আনা গেল না। Internet দেখে আবার চেষ্টা করো।', 'Could not load the reports. Check your connection and try again.')}</p><button class="btn btn-primary" type="button" data-rpa="load">${L('আবার চেষ্টা করো', 'Try again')}</button></div>` : !S.list ? `<div class="wd-wait">${L('খুলছে…', 'Opening…')}</div>` : !S.list.length ? `<div class="wd-wait"><p>${S.done ? L('ঠিক করা কোনো রিপোর্ট নেই।', 'No fixed reports.') : L('নতুন কোনো রিপোর্ট নেই।', 'No new reports.')}</p></div>` : `<ol class="rp-list">${S.list.map(r => `<li><p class="rp-meta"><b>${h(kindName(r.kind))}</b> · ${h(where(r.ref))} · ${when(r.at)}${r.handle ? ` · ${h(r.handle)}` : ''}</p><pre>${h(r.item)}</pre>${r.note ? `<p class="rp-says">${h(r.note)}</p>` : ''}<button class="btn btn-outline" type="button" data-rpa="done" data-v="${r.id}">${S.done ? L('আবার খোলো', 'Reopen') : L('ঠিক করেছি', 'Mark fixed')}</button></li>`).join('')}</ol>`;
    c.innerHTML = `<div class="wd" data-preserve-language><div class="tabs rp-tabs" role="tablist"><button type="button" role="tab" aria-selected="${!S.done}" data-rpa="tab" data-v="0">${L('নতুন', 'Open')}</button><button type="button" role="tab" aria-selected="${S.done}" data-rpa="tab" data-v="1">${L('ঠিক করা হয়েছে', 'Fixed')}</button></div>${list}</div>`;
  }
  document.addEventListener('click', async e => {
    const el = e.target.closest?.('[data-rpa]'); if (!el) return; const a = el.dataset.rpa;
    if (a === 'load') load();
    if (a === 'tab') { S.done = el.dataset.v === '1'; load(); }
    if (a === 'done') { el.disabled = true; try { await post('reports/done', { id: +el.dataset.v, undo: S.done }); S.list = S.list.filter(r => r.id !== +el.dataset.v); draw(); } catch { el.disabled = false; toast(L('হলো না, আবার চেষ্টা করো।', 'That did not work. Try again.')); } }
  });
  window.addEventListener('ektupori:languagechange', () => { if (currentPage === 'reports') draw(); for (const b of document.querySelectorAll('.rp-btn')) b.textContent = b.dataset.done ? L('রিপোর্ট পাঠানো হয়েছে', 'Reported') : L('ভুল আছে?', 'Something wrong?'); });

  window.ektuporiReport = { button, flush };
  titles.reports = ['ভুলের রিপোর্ট', ''];
  const previousRender = renderPage;
  renderPage = async function () { if (currentPage !== 'reports') return previousRender(); load(); };
})();
