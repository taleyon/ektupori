// Job tracker: the "jobs" page. The learner records each government job from saving the circular to the
// result. The page shows what is due next, adds the dates to the phone calendar, and ties the exam date to
// the chapter plan and to past papers of the same organisation. Teletalk is linked, never copied: its terms
// (section 6.2) do not allow its content to be reused without written consent. Records live in the "jobs"
// store, so the cloud backup carries them; the Teletalk password is never asked for or kept.
(function () {
  'use strict';
  const isEn = () => window.ektuporiPreferences?.language === 'en';
  const L = (bn, en) => isEn() ? en : bn;
  const num = v => isEn() ? String(v) : String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TT = 'https://alljobs.teletalk.com.bd';
  const LINKS = [['/jobs/government', 'সরকারি চাকরি', 'Government jobs'], ['/admit-cards', 'প্রবেশপত্র', 'Admit cards'], ['/results', 'ফলাফল', 'Results'], ['/general-notices', 'নোটিশ', 'Notices'], ['/profile/my-profile', 'আমার প্রোফাইল', 'My profile']];
  // Stages, in order. Old records used three Bangla status words; they map onto these.
  const STAGES = [['saved', 'আবেদন বাকি', 'To apply'], ['applied', 'আবেদন করেছি', 'Applied'], ['paid', 'টাকা জমা', 'Fee paid'], ['admit', 'প্রবেশপত্র নেওয়া', 'Admit card'], ['exam', 'পরীক্ষা দেওয়া', 'Exam taken'], ['result', 'ফলাফল', 'Result']];
  const OLD = { 'আবেদন বাকি': 'saved', 'আবেদন সম্পন্ন': 'applied', 'পরীক্ষা সম্পন্ন': 'exam' };
  const stage = j => j.stage || OLD[j.status] || 'saved';
  const stageName = k => (x => L(x[1], x[2]))(STAGES.find(s => s[0] === k) || STAGES[0]);
  const dayStart = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const daysTo = v => { if (!v) return null; const d = new Date(String(v).length <= 10 ? v + 'T00:00' : v); if (isNaN(d)) return null; const a = new Date(d); a.setHours(0, 0, 0, 0); return Math.round((a - dayStart()) / 864e5); };
  const when = n => n === null ? '' : n < 0 ? L(`${num(-n)} দিন আগে`, `${-n} days ago`) : n === 0 ? L('আজ', 'today') : n === 1 ? L('কাল', 'tomorrow') : L(`${num(n)} দিন বাকি`, `in ${n} days`);
  const dateText = v => { if (!v) return ''; const d = new Date(String(v).length <= 10 ? v + 'T00:00' : v); return isNaN(d) ? '' : d.toLocaleDateString(isEn() ? 'en-GB' : 'bn-BD', { day: 'numeric', month: 'short', year: 'numeric' }) + (String(v).length > 10 ? ' ' + d.toLocaleTimeString(isEn() ? 'en-GB' : 'bn-BD', { hour: 'numeric', minute: '2-digit' }) : ''); };
  const pad = n => String(n).padStart(2, '0'), localIso = t => `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}T${pad(t.getHours())}:${pad(t.getMinutes())}`;
  const ord = g => { const n = +g; return L(num(n) + (n === 1 ? 'ম' : n === 2 || n === 3 ? 'য়' : n === 4 ? 'র্থ' : n === 6 ? 'ষ্ঠ' : n <= 10 ? 'ম' : 'তম') + ' গ্রেড', `grade ${n}`); };
  const safeUrl = u => /^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '';

  // Every dated step of a job, for the "coming up" list and the calendar file.
  function events(j) {
    const s = STAGES.findIndex(x => x[0] === stage(j)), out = [];
    if (j.applyDeadline && s < 1) out.push(['apply', j.applyDeadline, L('আবেদনের শেষ দিন', 'Last day to apply')]);
    if (j.payBy && s < 2) out.push(['pay', j.payBy, L('টাকা জমার শেষ সময়', 'Fee payment deadline')]);
    if (j.admitDate && s < 3) out.push(['admit', j.admitDate, L('প্রবেশপত্র নামানো শুরু', 'Admit card download opens')]);
    if (j.examDate && s < 4) out.push(['exam', j.examDate + (j.examTime ? 'T' + j.examTime : ''), L('পরীক্ষা', 'Exam')]);
    return out;
  }
  const upcoming = () => allJobs.flatMap(j => events(j).map(e => ({ j, kind: e[0], at: e[1], label: e[2], d: daysTo(e[1]) }))).filter(x => x.d !== null && x.d >= -1).sort((a, b) => String(a.at).localeCompare(String(b.at)));

  // ---------- views ----------
  const S = { open: null, filter: 'active', paperNames: null };
  function head() {
    const up = upcoming(), soon = up.filter(x => x.d <= 3);
    return `<section class="jb-top"><div class="jb-intro"><h2>${L('আমার সরকারি চাকরি', 'My government jobs')}</h2>
        <p>${L('সার্কুলার দেখে পছন্দের পদ এখানে যোগ করো। আবেদন, টাকা জমা, প্রবেশপত্র আর পরীক্ষার প্রতিটি তারিখ এখানে থাকবে, আর কোনটা কাছে এসেছে তা আগে দেখাবে।', 'Add the posts you want from the circulars. Every date (application, fee, admit card, exam) stays here, and the nearest ones come first.')}</p>
        <div class="jb-links" aria-label="${L('Teletalk-এর পাতা', 'Teletalk pages')}">${LINKS.map(([p, bn, en]) => `<a href="${TT}${p}" target="_blank" rel="noopener">${L(bn, en)} ↗</a>`).join('')}</div>
        <p class="jb-note">${L('সার্কুলারগুলো Teletalk-এর সাইটেই দেখো। তাদের শর্ত অনুযায়ী অনুমতি ছাড়া সেখানকার লেখা অন্য অ্যাপে নেওয়া যায় না, তাই একটু পড়ি নিজে থেকে তালিকা আনে না। পাসওয়ার্ড কখনো এখানে লিখবে না।', 'Read circulars on Teletalk’s own site. Its terms do not allow its content to be copied without permission, so Ektu Pori does not pull the list itself. Never type your password here.')}</p>
        <button class="btn btn-primary" type="button" data-jb="new">${L('＋ চাকরি যোগ করো', '＋ Add a job')}</button></div>
      <div class="jb-next"><h3>${L('সামনে যা আছে', 'Coming up')}</h3>${up.length ? `<ol>${up.slice(0, 6).map(x => `<li class="${x.d <= 1 ? 'hot' : x.d <= 3 ? 'warm' : ''}"><b>${when(x.d)}</b><span>${h(x.label)}: ${h(x.j.title)}${x.j.organization ? ` · ${h(x.j.organization)}` : ''}</span><em>${dateText(x.at)}</em></li>`).join('')}</ol>` : `<p class="jb-empty">${L('কোনো তারিখ সামনে নেই। চাকরি যোগ করলে এখানে দেখাবে।', 'Nothing coming up. Dates appear here when you add jobs.')}</p>`}
        ${soon.length ? `<p class="jb-alert">${L(`${num(soon.length)}টি কাজ ৩ দিনের মধ্যে।`, `${soon.length} due within 3 days.`)}</p>` : ''}</div></section>`;
  }
  function card(j) {
    const st = stage(j), i = STAGES.findIndex(x => x[0] === st), nx = events(j)[0], d = nx ? daysTo(nx[1]) : null;
    return `<li class="jb-card" data-st="${st}"><button type="button" class="jb-card-main" data-jb="open" data-v="${h(j.id)}"><span class="jb-stage">${stageName(st)}</span><b>${h(j.title)}</b><span>${h(j.organization || L('প্রতিষ্ঠান লেখা নেই', 'No organisation'))}${j.grade ? ` · ${ord(j.grade)}` : ''}</span>
      ${nx ? `<span class="jb-due ${d <= 1 ? 'hot' : d <= 3 ? 'warm' : ''}">${h(nx[2])}: ${when(d)}</span>` : ''}<ol class="jb-dots" aria-hidden="true">${STAGES.map((s, k) => `<li class="${k <= i ? 'on' : ''}"></li>`).join('')}</ol></button></li>`;
  }
  function board() {
    const list = allJobs.slice().sort((a, b) => String(events(a)[0]?.[1] || '9').localeCompare(String(events(b)[0]?.[1] || '9')));
    const shown = list.filter(j => S.filter === 'all' || (S.filter === 'active' ? !['exam', 'result'].includes(stage(j)) : ['exam', 'result'].includes(stage(j))));
    return `<div class="jb-tabs chips" role="group">${[['active', 'চলমান', 'Active'], ['done', 'পরীক্ষা হয়ে গেছে', 'Exam done'], ['all', 'সব', 'All']].map(([k, bn, en]) => `<button type="button" data-jb="filter" data-v="${k}" aria-pressed="${S.filter === k}">${L(bn, en)}</button>`).join('')}</div>
      ${shown.length ? `<ul class="jb-list">${shown.map(card).join('')}</ul>` : `<div class="wd-wait"><p>${allJobs.length ? L('এই ভাগে কোনো চাকরি নেই।', 'No jobs here.') : L('এখনো কোনো চাকরি যোগ করোনি। Teletalk-এ সার্কুলার দেখে “চাকরি যোগ করো” চাপো।', 'No jobs yet. Find a circular on Teletalk, then press “Add a job”.')}</p></div>`}`;
  }
  // Preparation tied to the exam date: chapters still to master and past papers of the same organisation.
  function prep(j) {
    const d = daysTo(j.examDate), out = [];
    if (d !== null && d >= 0) {
      const left = window.__ektuporiChapterLeft;
      out.push(`<p>${L(`পরীক্ষার <b>${num(d)}</b> দিন বাকি।`, `<b>${d}</b> days to the exam.`)}${left ? L(` এখনো <b>${num(left)}</b>টি অধ্যায় পাকা হয়নি; দিনে প্রায় <b>${num(Math.max(1, Math.ceil(left / Math.max(1, d - 2))))}</b>টি করে শেষ করলে পরীক্ষার ২ দিন আগে সব হয়ে যাবে।`, ` <b>${left}</b> chapters are not mastered yet; about <b>${Math.max(1, Math.ceil(left / Math.max(1, d - 2)))}</b> a day finishes them two days early.`) : ''}</p>`);
    }
    const words = String(j.organization || '').toLowerCase().split(/[\s,()/-]+/).filter(w => w.length > 2 && !['বাংলাদেশ', 'bangladesh', 'limited', 'লিমিটেড', 'company', 'কোম্পানি', 'board', 'বোর্ড'].includes(w));
    const papers = words.length && S.paperNames ? S.paperNames.filter(p => words.some(w => (p.n[0] + ' ' + p.n[1]).toLowerCase().includes(w))).slice(0, 4) : [];
    if (papers.length) out.push(`<p>${L('একই প্রতিষ্ঠানের বিগত প্রশ্ন:', 'Past papers from the same body:')}</p><div class="chips">${papers.map(p => `<button type="button" data-jb="paper" data-v="${h(p.id)}">${h(L(...p.n))}</button>`).join('')}</div>`);
    out.push(`<div class="mt-go"><button class="btn btn-outline" type="button" data-jb="chapters">${L('অধ্যায়ভিত্তিক প্রস্তুতি', 'Chapter preparation')}</button><button class="btn btn-outline" type="button" data-jb="mock">${L('মডেল টেস্ট', 'Model test')}</button></div>`);
    return `<section class="jb-prep"><h3>${L('প্রস্তুতি', 'Preparation')}</h3>${out.join('')}</section>`;
  }
  function form(j) {
    const v = k => h(j?.[k] || ''), st = j ? stage(j) : 'saved';
    const field = (k, bn, en, type = 'text', extra = '') => `<label><span>${L(bn, en)}</span><input name="${k}" type="${type}" value="${v(k)}" ${extra}></label>`;
    return `<form class="jb-form" data-jb-form="${h(j?.id || '')}">
      <fieldset><legend>${L('সার্কুলার', 'Circular')}</legend><div class="jb-grid">
        ${field('title', 'পদের নাম', 'Post', 'text', `required placeholder="${L('যেমন: সহকারী পরিচালক', 'e.g. Assistant Director')}"`)}
        ${field('organization', 'প্রতিষ্ঠান', 'Organisation', 'text', `placeholder="${L('যেমন: পেট্রোবাংলা', 'e.g. Petrobangla')}"`)}
        <label><span>${L('গ্রেড', 'Grade')}</span><select name="grade"><option value="">—</option>${Array.from({ length: 20 }, (_, i) => i + 1).map(g => `<option value="${g}" ${String(j?.grade) === String(g) ? 'selected' : ''}>${num(g)}</option>`).join('')}</select></label>
        ${field('posts', 'পদসংখ্যা', 'Vacancies', 'number', 'min="1"')}
        ${field('applyStart', 'আবেদন শুরু', 'Applications open', 'date')}
        ${field('applyDeadline', 'আবেদনের শেষ দিন', 'Last day to apply', 'date')}
        <label class="wide"><span>${L('সার্কুলার বা আবেদনের লিংক', 'Circular or application link')}</span><input name="applicationUrl" type="url" value="${v('applicationUrl')}" placeholder="https://….teletalk.com.bd"></label></div></fieldset>
      <fieldset><legend>${L('আবেদনের পর', 'After applying')}</legend><div class="jb-grid">
        <label><span>${L('অবস্থা', 'Stage')}</span><select name="stage">${STAGES.map(([k, bn, en]) => `<option value="${k}" ${st === k ? 'selected' : ''}>${L(bn, en)}</option>`).join('')}</select></label>
        ${field('userId', 'Teletalk User ID (পাসওয়ার্ড নয়)', 'Teletalk user ID (not the password)', 'text', 'autocomplete="off" spellcheck="false"')}
        ${field('payBy', 'টাকা জমার শেষ সময়', 'Pay the fee by', 'datetime-local')}
        ${field('admitDate', 'প্রবেশপত্র নামানো শুরু', 'Admit card opens', 'date')}
        ${field('examDate', 'পরীক্ষার তারিখ', 'Exam date', 'date')}
        ${field('examTime', 'পরীক্ষার সময়', 'Exam time', 'time')}
        ${field('roll', 'রোল নম্বর', 'Roll number')}
        ${field('center', 'পরীক্ষাকেন্দ্র', 'Exam centre')}
        <label class="wide"><span>${L('নোট', 'Notes')}</span><textarea name="notes" rows="2">${v('notes')}</textarea></label></div>
        <p class="jb-note">${L('আবেদন জমার পর সাধারণত ৭২ ঘণ্টার মধ্যে টাকা জমা দিতে হয়; অবস্থা “আবেদন করেছি” করলে টাকা জমার সময় নিজে থেকে বসে যাবে, দরকার হলে বদলে নিও।', 'The fee is usually due within 72 hours of applying; set the stage to “Applied” and the deadline fills in by itself (change it if needed).')}</p></fieldset>
      <div class="mt-go"><button class="btn btn-primary" type="submit">${L('জমা রাখো', 'Save')}</button><button class="btn btn-outline" type="button" data-jb="close">${L('বাদ দাও', 'Cancel')}</button>${j ? `<button class="btn btn-danger" type="button" data-jb="del" data-v="${h(j.id)}">${L('মুছে ফেলো', 'Delete')}</button>` : ''}</div></form>`;
  }
  function detail(j) {
    const i = STAGES.findIndex(x => x[0] === stage(j)), link = safeUrl(j.applicationUrl), ev = events(j);
    return `<header class="tp-head"><button class="tp-back" type="button" data-jb="close">${L('সব চাকরি', 'All jobs')}</button><h1>${h(j.title)}</h1><p>${h(j.organization || '')}${j.grade ? ` · ${ord(j.grade)}` : ''}${j.posts ? ` · ${L(`${num(j.posts)}টি পদ`, `${j.posts} posts`)}` : ''}</p></header>
      <ol class="jb-steps">${STAGES.map(([k, bn, en], n) => `<li class="${n < i ? 'done' : n === i ? 'now' : ''}"><button type="button" data-jb="stage" data-v="${k}" aria-pressed="${n === i}">${L(bn, en)}</button></li>`).join('')}</ol>
      <div class="jb-detail"><section class="jb-dates"><h3>${L('তারিখগুলো', 'Dates')}</h3><dl>${[['applyStart', 'আবেদন শুরু', 'Applications open'], ['applyDeadline', 'আবেদনের শেষ দিন', 'Last day to apply'], ['payBy', 'টাকা জমার শেষ সময়', 'Fee deadline'], ['admitDate', 'প্রবেশপত্র', 'Admit card'], ['examDate', 'পরীক্ষা', 'Exam']].filter(([k]) => j[k]).map(([k, bn, en]) => `<div><dt>${L(bn, en)}</dt><dd>${dateText(j[k])}${k === 'examDate' && j.examTime ? ' · ' + h(j.examTime) : ''} <em>${when(daysTo(j[k]))}</em></dd></div>`).join('') || `<p class="jb-empty">${L('কোনো তারিখ লেখা নেই।', 'No dates yet.')}</p>`}
        ${j.userId ? `<div><dt>User ID</dt><dd><code>${h(j.userId)}</code></dd></div>` : ''}${j.roll ? `<div><dt>${L('রোল', 'Roll')}</dt><dd>${h(j.roll)}</dd></div>` : ''}${j.center ? `<div><dt>${L('কেন্দ্র', 'Centre')}</dt><dd>${h(j.center)}</dd></div>` : ''}</dl>
        ${j.notes ? `<p class="fc-note">${h(j.notes)}</p>` : ''}
        <div class="mt-go">${ev.length ? `<button class="btn btn-primary" type="button" data-jb="ics" data-v="${h(j.id)}">${L('তারিখগুলো ফোনের ক্যালেন্ডারে নাও', 'Add the dates to my calendar')}</button>` : ''}${link ? `<a class="btn btn-outline" href="${h(link)}" target="_blank" rel="noopener">${L('সার্কুলার / আবেদন ↗', 'Circular / apply ↗')}</a>` : ''}<a class="btn btn-outline" href="${TT}/admit-cards" target="_blank" rel="noopener">${L('প্রবেশপত্র ↗', 'Admit cards ↗')}</a><a class="btn btn-outline" href="${TT}/results" target="_blank" rel="noopener">${L('ফলাফল ↗', 'Results ↗')}</a><button class="btn btn-outline" type="button" data-jb="edit" data-v="${h(j.id)}">${L('তথ্য বদলাও', 'Edit')}</button></div></section>
        ${prep(j)}</div>`;
  }
  function render() {
    if (currentPage !== 'jobs') return;
    const c = document.getElementById('content'), j = S.open && S.open !== 'new' && !S.edit ? allJobs.find(x => x.id === S.open) : null;
    let body;
    if (S.open === 'new') body = `<header class="tp-head"><button class="tp-back" type="button" data-jb="close">${L('সব চাকরি', 'All jobs')}</button><h1>${L('নতুন চাকরি', 'New job')}</h1></header>${form(null)}`;
    else if (S.edit) { const e = allJobs.find(x => x.id === S.edit); body = `<header class="tp-head"><button class="tp-back" type="button" data-jb="close">${L('সব চাকরি', 'All jobs')}</button><h1>${h(e?.title || '')}</h1></header>${form(e)}`; }
    else if (j) body = detail(j);
    else body = head() + board();
    c.innerHTML = `<div class="wd jb" data-preserve-language>${body}</div>`;
  }

  // ---------- calendar file ----------
  function ics(j) {
    const p = n => String(n).padStart(2, '0'), stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const esc = s => String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
    const local = v => { const d = new Date(String(v).length <= 10 ? v + 'T09:00' : v); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}00`; };
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ektu Pori//Jobs//BN', 'CALSCALE:GREGORIAN'];
    events(j).forEach(([k, at, label], i) => {
      lines.push('BEGIN:VEVENT', `UID:ektupori-job-${j.id}-${k}@ektupori`, `DTSTAMP:${stamp}`, `DTSTART:${local(at)}`, `DURATION:PT1H`, `SUMMARY:${esc(label + ': ' + j.title + (j.organization ? ' (' + j.organization + ')' : ''))}`, `DESCRIPTION:${esc([j.userId ? 'User ID: ' + j.userId : '', safeUrl(j.applicationUrl)].filter(Boolean).join(' '))}`,
        'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(label)}`, 'TRIGGER:-P1D', 'END:VALARM', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(label)}`, 'TRIGGER:-PT3H', 'END:VALARM', 'END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' })); a.download = 'ektupori-job.ics'; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    toast(L('ফাইলটি খুললে ক্যালেন্ডার তারিখগুলো যোগ করবে; প্রতিটির এক দিন ও তিন ঘণ্টা আগে মনে করাবে।', 'Open the file to add the dates; each reminds you a day and three hours before.'));
  }

  // ---------- actions ----------
  async function saveForm(f) {
    const id = f.dataset.jbForm, old = id ? allJobs.find(x => x.id === id) : null, d = Object.fromEntries(new FormData(f));
    for (const k in d) d[k] = String(d[k]).trim();
    if (!d.title) return toast(L('পদের নাম লেখো।', 'Enter the post.'));
    if (d.applicationUrl && !safeUrl(d.applicationUrl)) return toast(L('লিংক https:// দিয়ে শুরু হতে হবে।', 'The link must start with https://'));
    // Moving to "Applied" with no fee deadline: 72 hours from now.
    if (d.stage === 'applied' && !d.payBy && (!old || stage(old) !== 'applied')) d.payBy = localIso(new Date(Date.now() + 72 * 36e5));
    const rec = { ...(old || {}), ...d, id: old?.id || id || window.id(), status: STAGES.find(s => s[0] === d.stage)?.[1] || 'আবেদন বাকি', createdAt: old?.createdAt || Date.now(), updatedAt: Date.now() };
    await put('jobs', rec); await refreshStores(['jobs']);
    S.edit = null; S.open = rec.id; render(); window.scrollTo(0, 0); toast(L('জমা রাখা হলো।', 'Saved.'));
  }
  const acts = {
    new() { S.open = 'new'; S.edit = null; render(); window.scrollTo(0, 0); document.querySelector('.jb-form input')?.focus(); },
    open(v) { S.open = v; S.edit = null; render(); window.scrollTo(0, 0); },
    edit(v) { S.edit = v; render(); window.scrollTo(0, 0); },
    close() { S.open = null; S.edit = null; render(); window.scrollTo(0, 0); },
    filter(v) { S.filter = v; render(); },
    async stage(v) { const j = allJobs.find(x => x.id === S.open); if (!j) return; const was = stage(j); j.stage = v; j.status = STAGES.find(s => s[0] === v)[1]; if (v === 'applied' && was === 'saved' && !j.payBy) j.payBy = localIso(new Date(Date.now() + 72 * 36e5)); j.updatedAt = Date.now(); await put('jobs', j); await refreshStores(['jobs']); render(); },
    async del(v) { if (!confirm(L('এই চাকরির সব তথ্য মুছে যাবে। নিশ্চিত?', 'Delete everything about this job?'))) return; await del('jobs', v); await refreshStores(['jobs']); S.open = null; S.edit = null; render(); },
    ics(v) { const j = allJobs.find(x => x.id === v); if (j) ics(j); },
    paper(v) { setPage('exams'); let n = 0; const t = setInterval(() => { const b = document.querySelector(`[data-ex="open"][data-v="${CSS.escape(v)}"]`); if (b || ++n > 20) { clearInterval(t); b?.click(); } }, 200); },
    chapters() { setPage('chapters'); },
    mock() { setPage('exams'); }
  };
  document.addEventListener('click', e => { const el = e.target.closest?.('[data-jb]'); if (el && currentPage === 'jobs' && acts[el.dataset.jb]) { e.preventDefault(); acts[el.dataset.jb](el.dataset.v); } });
  document.addEventListener('submit', e => { if (e.target.matches?.('[data-jb-form]')) { e.preventDefault(); saveForm(e.target); } });
  window.addEventListener('ektupori:languagechange', () => { if (currentPage === 'jobs') render(); });
  window.addEventListener('ektupori:synced', () => { if (currentPage === 'jobs' && !S.edit && S.open !== 'new') refreshStores(['jobs']).then(render); });

  async function extras() {
    try { if (!S.paperNames) { const r = await fetch('./exams/index.json'); if (r.ok) S.paperNames = (await r.json()).x.map(x => ({ id: x.id, n: x.n })); } } catch { }
    try { const C = window.ektuporiChapters; if (C) { await C.load(); window.__ektuporiChapterLeft = C.left ? C.left() : null; } } catch { }
  }
  window.ektuporiJobs = { soon: () => upcoming().filter(x => x.d <= 3) };
  titles.jobs = ['চাকরি ট্র্যাকার', ''];
  const previousRender = renderPage;
  renderPage = async function () { if (currentPage !== 'jobs') return previousRender(); await refreshStores(['jobs']); render(); await extras(); render(); };
})();
