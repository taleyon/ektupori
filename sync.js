// Cloud backup for signed-in students. The same account as the Study Room keeps one copy of the
// app's data (everything except PDF files) on the server. Changes go up a little after they are made;
// on another device the copy comes down and is merged record by record, newest wins, so two devices
// can both be used. Deletions travel as dated tombstones so a deleted record does not come back.
(function () {
  'use strict';
  const isEn = () => window.ektuporiPreferences?.language === 'en';
  const L = (bn, en) => isEn() ? en : bn;
  const num = v => isEn() ? String(v) : String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const META = 'ektuporiSync', WAIT = 20000, EVERY = 10 * 60000, KEEP_TOMBS = 120 * 86400000;
  const MESSAGES = {
    bad_id: ['ID-তে ৩ থেকে ২০টি ইংরেজি ছোট হাতের অক্ষর, সংখ্যা, ডট বা _ দাও।', 'Use 3 to 20 lowercase letters, numbers, dots or _ for the ID.'],
    id_taken: ['এই ID আরেকজন নিয়েছে। অন্য একটি দাও।', 'Someone already has this ID. Choose another.'],
    bad_name: ['তোমার নাম লেখো।', 'Enter your name.'],
    password_short: ['Password অন্তত ৮ অক্ষরের দাও।', 'Use at least 8 characters for the password.'],
    password_weak: ['এই password সহজে অনুমান করা যায়। আরেকটি দাও।', 'This password is easy to guess. Choose another.'],
    bad_login: ['ID বা password মেলেনি।', 'The ID or password is wrong.'],
    bad_recovery: ['ID বা উদ্ধার code মেলেনি।', 'The ID or recovery code is wrong.'],
    too_many: ['অল্প সময়ে অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পরে আবার করো।', 'Too many tries in a short time. Wait a little and try again.'],
    backup_big: ['ব্যাকআপ ২০ MB-র বেশি হয়ে গেছে। পুরোনো প্রশ্ন বা ফলাফল কিছু মুছে আবার চেষ্টা করো।', 'The backup is over 20 MB. Delete some old questions or results and try again.'],
    offline: ['Internet নেই। সংযোগ এলে নিজে থেকে তোলা হবে।', 'No internet. It will upload by itself when you are back online.'],
    server: ['Server-এ সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করো।', 'Something went wrong on the server. Try again in a moment.']
  };
  const say = code => L(...(MESSAGES[code] || MESSAGES.server));

  let meta = {}; try { meta = JSON.parse(localStorage.getItem(META) || '{}') || {}; } catch { meta = {}; }
  meta.tombs ||= {}; meta.held ||= [];
  const keep = () => { try { localStorage.setItem(META, JSON.stringify(meta)); } catch { /* private mode: sync still works this visit */ } };
  const S = { me: null, checked: false, busy: false, error: '', tab: 'login', recovery: '', info: null, timer: 0, other: false };

  // ---------- noticing changes ----------
  // put/del/bulkWrite are the app's own write paths. Wrapping them stamps each record with the time it
  // changed; that stamp decides which copy wins when two devices meet.
  const inScope = store => STORES.includes(store);
  function changed() { meta.dirty = Date.now(); keep(); pill(); if (S.me && !S.other) { clearTimeout(S.timer); S.timer = setTimeout(sync, WAIT); } }
  const stamp = obj => { if (obj && typeof obj === 'object') obj._syncAt = Date.now(); return obj; };
  const bury = (store, key) => { meta.tombs[store + '\u0001' + key] = Date.now(); };
  const basePut = put, baseDel = del, baseBulk = bulkWrite;
  put = function (store, obj) { if (inScope(store)) { stamp(obj); changed(); } return basePut(store, obj); };
  del = function (store, key) { if (inScope(store)) { bury(store, key); changed(); } return baseDel(store, key); };
  bulkWrite = function (store, ops = {}) { if (inScope(store)) { (ops.puts || []).forEach(stamp); (ops.deletes || []).forEach(k => bury(store, k)); changed(); } return baseBulk(store, ops); };

  // ---------- talking to the server ----------
  async function api(method, path, body) {
    let response;
    try { response = await fetch('/api/' + path, { method, credentials: 'same-origin', cache: 'no-store', headers: method === 'GET' ? {} : { 'x-ektupori': '1', 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); }
    catch { throw Object.assign(new Error('offline'), { code: 'offline' }); }
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) throw Object.assign(new Error(data?.error || 'server'), { code: data?.error || 'server', status: response.status });
    return data;
  }
  const canZip = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
  const zip = text => new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
  const unzip = buf => new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  const deviceName = () => { const ua = navigator.userAgent; return (/Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iPhone/iPad' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'Browser') + (/Edg\//.test(ua) ? ' Edge' : /Chrome\//.test(ua) ? ' Chrome' : /Firefox\//.test(ua) ? ' Firefox' : /Safari\//.test(ua) ? ' Safari' : ''); };

  async function download() {
    let response;
    try { response = await fetch('/api/backup?have=' + (meta.version || 0), { credentials: 'same-origin', cache: 'no-store' }); }
    catch { throw Object.assign(new Error('offline'), { code: 'offline' }); }
    if (!response.ok) { const d = await response.json().catch(() => ({})); throw Object.assign(new Error(d.error || 'server'), { code: d.error || 'server', status: response.status }); }
    if ((response.headers.get('content-type') || '').includes('application/json')) return { info: await response.json() };
    const buf = await response.arrayBuffer(), text = response.headers.get('x-backup-enc') === 'gzip' ? await unzip(buf) : new TextDecoder().decode(buf);
    return { info: { version: +response.headers.get('x-backup-version'), saved: +response.headers.get('x-backup-saved'), size: buf.byteLength }, data: JSON.parse(text) };
  }

  // ---------- merging ----------
  const when = r => +(r && r._syncAt) || 0;
  const forCloud = (store, r) => {
    if (store === 'books') { const { blob, blobData, ...rest } = r; return rest; }
    if (store === 'settings' && r.id === 'mailSettings') return { ...r, token: '' };
    return r;
  };
  async function merge(cloud) {
    const now = Date.now(), tombs = { ...(cloud?.tombs || {}) };
    for (const [k, t] of Object.entries(meta.tombs)) if (!(tombs[k] >= t)) tombs[k] = t;
    for (const [k, t] of Object.entries(tombs)) if (now - t > KEEP_TOMBS) delete tombs[k];
    const out = {}, writes = {}, drops = {}, held = []; let ahead = Object.keys(meta.tombs).some(k => !(cloud?.tombs || {})[k]);
    const heldNow = new Map((meta.held || []).map(r => [String(r.id), r]));
    for (const store of STORES) {
      const local = await getAll(store), mine = new Map(local.map(r => [String(r.id), r]));
      const theirs = new Map((cloud?.stores?.[store] || []).map(r => [String(r.id), r]));
      if (store === 'books') for (const [id, r] of heldNow) if (!theirs.has(id) || when(r) > when(theirs.get(id))) theirs.set(id, r);
      const list = []; writes[store] = []; drops[store] = [];
      for (const id of new Set([...mine.keys(), ...theirs.keys()])) {
        const l = mine.get(id), c = theirs.get(id), win = !c ? l : !l ? c : when(c) > when(l) ? c : l, gone = tombs[store + '\u0001' + id];
        if (gone && gone >= when(win)) { if (l) drops[store].push(l.id); if (c) ahead = true; continue; }
        list.push(forCloud(store, win));
        if (win === l) { if (!c || when(l) > when(c)) ahead = true; continue; }
        // A PDF's file never travels. Newer details for a book this device has keep this device's file;
        // a book this device has never had is held for the cloud copy but not shown here.
        if (store === 'books') { if (l) writes[store].push({ ...win, blob: l.blob }); else if (Number(win.size || 0) > 0) held.push(win); else writes[store].push(win); }
        else writes[store].push(win);
      }
      out[store] = list;
    }
    return { ahead, data: { app: 'Ektu Pori Student Desk', cloudFormat: 1, at: now, stores: out, tombs }, writes, drops, held, tombs };
  }
  function apply(writes, drops) {
    const touched = STORES.filter(s => writes[s].length || drops[s].length);
    if (!touched.length) return Promise.resolve([]);
    return new Promise((resolve, reject) => {
      const t = db.transaction(touched, 'readwrite');
      t.oncomplete = () => resolve(touched); t.onerror = () => reject(t.error); t.onabort = () => reject(t.error || new Error('aborted'));
      for (const s of touched) { const o = t.objectStore(s); writes[s].forEach(r => o.put(r)); drops[s].forEach(k => o.delete(k)); }
    });
  }

  // ---------- one round: fetch the newer copy, merge, upload ----------
  async function sync(force) {
    clearTimeout(S.timer);
    if (!S.me || S.other || S.busy) return;
    if (!navigator.onLine && !force) { S.error = 'offline'; pill(); return; }
    S.busy = true; S.error = ''; pill();
    try {
      for (let round = 0; round < 4; round++) {
        const started = Date.now(), got = await download(), info = got.info;
        // No body means the server copy is the one this device already merged (or there is none).
        const merged = await merge(got.data), touched = await apply(merged.writes, merged.drops);
        meta.tombs = merged.tombs; meta.held = merged.held;
        if (touched.length) { await refreshStores(touched); window.dispatchEvent(new CustomEvent('ektupori:synced', { detail: touched })); if (!document.activeElement?.matches?.('input,textarea,select')) await renderPage(); }
        if (got.data && merged.ahead) meta.dirty ||= started;
        if (!meta.dirty && info.version) { meta.version = info.version; S.info = info; break; }
        const text = JSON.stringify(merged.data), body = canZip ? await zip(text) : new TextEncoder().encode(text);
        let response;
        try { response = await fetch(`/api/backup?base=${info.version || 0}&enc=${canZip ? 'gzip' : 'json'}&device=${encodeURIComponent(deviceName())}`, { method: 'PUT', credentials: 'same-origin', headers: { 'x-ektupori': '1', 'content-type': 'application/octet-stream' }, body }); }
        catch { throw Object.assign(new Error('offline'), { code: 'offline' }); }
        const res = await response.json().catch(() => ({}));
        if (response.status === 409) { meta.version = -1; continue; }
        if (!response.ok) throw Object.assign(new Error(res.error || 'server'), { code: res.error || 'server', status: response.status });
        meta.version = res.version; S.info = { version: res.version, saved: res.saved, size: res.size, device: deviceName() };
        // Changes made while this round was uploading stay marked for the next one.
        if (!(meta.dirty > started)) meta.dirty = 0;
        break;
      }
      meta.last = Date.now(); meta.user = S.me.id; keep();
    } catch (error) {
      console.warn(error); S.error = error.code || 'server';
      if (error.status === 401) S.me = null;
      keep();
    } finally { S.busy = false; pill(); if (currentPage === 'account') draw(); if (S.me && meta.dirty && !S.error) { clearTimeout(S.timer); S.timer = setTimeout(sync, WAIT); } }
  }

  // ---------- sign-in state ----------
  async function check() {
    try { const d = await api('GET', 'me'); S.me = d.user; S.admin = Boolean(d.admin); } catch (error) { if (error.code !== 'offline') S.me = null; }
    S.checked = true;
    // This device last synced with another account: ask before mixing the two people's data.
    S.other = Boolean(S.me && meta.user && meta.user !== S.me.id);
    pill(); if (currentPage === 'account') draw();
    if (S.me && !S.other) sync();
  }
  window.addEventListener('ektupori:account', () => check());
  window.addEventListener('online', () => { if (S.me && meta.dirty) sync(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && meta.dirty) sync(); else if (document.visibilityState === 'visible' && S.me && Date.now() - (meta.last || 0) > 60000) sync(); });
  setInterval(() => { if (S.me && (meta.dirty || Date.now() - (meta.last || 0) > EVERY)) sync(); }, 60000);

  // ---------- the small status line under the menu ----------
  const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? L('এইমাত্র', 'just now') : m < 60 ? L(`${num(m)} মিনিট আগে`, `${m} min ago`) : m < 1440 ? L(`${num(Math.round(m / 60))} ঘণ্টা আগে`, `${Math.round(m / 60)} h ago`) : new Date(t).toLocaleDateString(isEn() ? 'en-GB' : 'bn-BD', { day: 'numeric', month: 'short' }); };
  function pill() {
    const el = document.querySelector('.local-pill'); if (!el) return;
    if (el.tagName !== 'BUTTON') { const b = document.createElement('button'); b.type = 'button'; b.className = 'local-pill'; b.dataset.page = 'account'; b.setAttribute('data-preserve-language', ''); el.replaceWith(b); return pill(); }
    const state = !S.me ? 'local' : S.other ? 'wait' : S.busy ? 'busy' : S.error ? 'wait' : meta.dirty ? 'busy' : 'cloud';
    el.dataset.state = state;
    el.textContent = !S.me ? L('এই ডিভাইসে সংরক্ষিত', 'Saved on this device') : S.other ? L('ব্যাকআপ বন্ধ আছে', 'Backup paused') : S.busy ? L('ক্লাউডে তুলছে…', 'Backing up…') : S.error ? L('ক্লাউডে তোলা বাকি', 'Not backed up yet') : meta.dirty ? L('একটু পরে তোলা হবে', 'Backing up soon') : L(`ক্লাউডে সংরক্ষিত, ${ago(meta.last || Date.now())}`, `Backed up ${ago(meta.last || Date.now())}`);
    el.title = L('অ্যাকাউন্ট ও ব্যাকআপ', 'Account and backup');
  }
  setInterval(pill, 60000);
  window.addEventListener('ektupori:languagechange', () => { pill(); if (currentPage === 'account') draw(); });

  // ---------- the account page ----------
  const field = (name, label, type, extra = '', hint = '') => `<label class="ac-field"><span>${label}</span><input class="field" name="${name}" type="${type}" required ${extra}>${hint ? `<small>${hint}</small>` : ''}</label>`;
  const idField = () => field('handle', 'ID', 'text', 'autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="20" placeholder="leyon_24"', S.tab === 'signup' ? L('ছোট হাতের ইংরেজি অক্ষর ও সংখ্যা। এটি দিয়েই ঢুকবে।', 'Lowercase letters and numbers. You sign in with it.') : '');
  function door() {
    const t = S.tab, forms = {
      login: idField() + field('password', 'Password', 'password', 'autocomplete="current-password" maxlength="200"') + `<p class="ac-error" role="alert" hidden></p><button class="btn btn-primary" type="submit">${L('ঢোকো', 'Sign in')}</button><button class="ac-link" type="button" data-ac="tab" data-v="recover">${L('Password ভুলে গেছি', 'I forgot my password')}</button>`,
      signup: field('name', L('তোমার নাম', 'Your name'), 'text', 'autocomplete="name" maxlength="40"') + idField() + field('password', 'Password', 'password', 'autocomplete="new-password" minlength="8" maxlength="200"', L('অন্তত ৮ অক্ষর। Facebook বা Gmail-এর password দিয়ো না।', 'At least 8 characters. Do not reuse your Facebook or Gmail password.')) + `<p class="ac-error" role="alert" hidden></p><button class="btn btn-primary" type="submit">${L('অ্যাকাউন্ট খোলো', 'Create account')}</button>`,
      recover: `<p>${L('অ্যাকাউন্ট খোলার সময় যে ১৬ অক্ষরের উদ্ধার code পেয়েছিলে, সেটি দাও।', 'Enter the 16-character recovery code you got when you created the account.')}</p>` + idField() + field('code', L('উদ্ধার code', 'Recovery code'), 'text', 'autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24"') + field('password', L('নতুন password', 'New password'), 'password', 'autocomplete="new-password" minlength="8" maxlength="200"') + `<p class="ac-error" role="alert" hidden></p><button class="btn btn-primary" type="submit">${L('Password বদলাও', 'Set password')}</button><button class="ac-link" type="button" data-ac="tab" data-v="login">${L('ফিরে যাও', 'Back')}</button>`
    };
    return `<div class="ac-door"><section class="ac-why"><h2>${L('অ্যাকাউন্ট খুললে পড়া হারাবে না', 'With an account, your work is never lost')}</h2><ul>
      <li>${L('প্রশ্ন, নোট, মুখস্থের অগ্রগতি, কাজ, শব্দ ও ফলাফল নিজে থেকে ক্লাউডে জমা হবে।', 'Questions, notes, memorise progress, tasks, words and results back up by themselves.')}</li>
      <li>${L('নতুন ফোন বা কম্পিউটারে একই ID দিয়ে ঢুকলেই সব ফিরে আসবে।', 'Sign in with the same ID on a new phone or computer and everything comes back.')}</li>
      <li>${L('ফোন আর কম্পিউটার দুটোতেই পড়লে দুই জায়গার কাজ মিলিয়ে নেবে।', 'Use both phone and computer, and the work from each is merged.')}</li>
      <li>${L('Study Room-এর অ্যাকাউন্ট থাকলে সেটি দিয়েই ঢোকো।', 'If you have a Study Room account, use the same one.')}</li></ul>
      <p class="wd-foot">${L('PDF ফাইল ক্লাউডে যায় না, শুধু কোন বইয়ের কত পাতা পড়েছ সেই তথ্য যায়। নতুন ডিভাইসে PDF আবার যোগ করতে হবে।', 'PDF files are not uploaded, only your reading progress. Add the PDFs again on a new device.')}</p></section>
      <form class="ac-card" data-form="${t}" novalidate>${t === 'recover' ? `<h2>${L('Password উদ্ধার', 'Recover your password')}</h2>` : `<div class="tabs" role="tablist"><button type="button" role="tab" aria-selected="${t === 'login'}" data-ac="tab" data-v="login">${L('ঢোকো', 'Sign in')}</button><button type="button" role="tab" aria-selected="${t === 'signup'}" data-ac="tab" data-v="signup">${L('নতুন অ্যাকাউন্ট', 'New account')}</button></div>`}${forms[t]}</form></div>`;
  }
  const pretty = code => code.match(/.{1,4}/g).join('-');
  const kb = n => n > 1048576 ? `${num((n / 1048576).toFixed(1))} MB` : `${num(Math.max(1, Math.round(n / 1024)))} KB`;
  function inside() {
    const i = S.info, state = S.other ? '' : S.busy ? L('এখন ক্লাউডে তুলছে…', 'Backing up now…') : S.error ? say(S.error) : meta.dirty ? L('নতুন কাজ একটু পরে নিজে থেকে তোলা হবে।', 'Your latest changes will upload in a moment.') : L('সব কাজ ক্লাউডে তোলা আছে।', 'Everything is backed up.');
    return `${S.recovery ? `<section class="ac-card ac-code"><h2>${L('এই code-টি লিখে রাখো', 'Write this code down')}</h2><p>${L('Password ভুলে গেলে শুধু এই code দিয়েই অ্যাকাউন্ট আর ব্যাকআপ ফেরত পাবে। এটি আর দেখানো হবে না।', 'It is the only way back into your account and backup if you forget the password. It will not be shown again.')}</p><code>${h(pretty(S.recovery))}</code><div class="ac-row"><button class="btn btn-outline" type="button" data-ac="copy">${L('কপি করো', 'Copy')}</button><button class="btn btn-primary" type="button" data-ac="saved">${L('লিখে রেখেছি', 'I have written it down')}</button></div></section>` : ''}
      ${S.other ? `<section class="ac-card ac-warn"><h2>${L('এই ডিভাইস আগে অন্য অ্যাকাউন্টে ব্যাকআপ হতো', 'This device used to back up to another account')}</h2><p>${L('এখন মিলিয়ে নিলে এই ডিভাইসের সব data এই অ্যাকাউন্টেও যাবে। নিজের ডিভাইস হলে মিলিয়ে নাও; অন্যের হলে লগআউট করো।', 'Merging now puts all of this device’s data into this account too. Merge if it is your own device; otherwise sign out.')}</p><div class="ac-row"><button class="btn btn-primary" type="button" data-ac="adopt">${L('মিলিয়ে নাও', 'Merge')}</button><button class="btn btn-outline" type="button" data-ac="logout">${L('লগআউট', 'Sign out')}</button></div></section>` : ''}
      <section class="ac-card ac-me"><div><h2>${h(S.me.name)}</h2><p>ID: <b>${h(S.me.handle)}</b></p></div><div class="ac-state" data-state="${S.other ? 'wait' : S.error ? 'wait' : S.busy || meta.dirty ? 'busy' : 'cloud'}"><b>${state}</b>${meta.last ? `<span>${L('শেষবার মিলিয়েছে', 'Last synced')}: ${ago(meta.last)}</span>` : ''}${i?.size ? `<span>${L('ক্লাউডে আছে', 'In the cloud')}: ${kb(i.size)}${i.device ? `, ${L('শেষবার তোলা', 'last from')} ${h(i.device)}` : ''}</span>` : ''}</div>
        <div class="ac-row"><button class="btn btn-primary" type="button" data-ac="now" ${S.busy || S.other ? 'disabled' : ''}>${L('এখনই মিলিয়ে নাও', 'Sync now')}</button><button class="btn btn-outline" type="button" data-ac="logout">${L('লগআউট', 'Sign out')}</button></div></section>
      ${S.admin ? `<section class="ac-card"><h2>${L('ভুলের রিপোর্ট', 'Mistake reports')}</h2><p>${L('পড়ুয়ারা যেসব প্রশ্নে ভুল আছে বলে জানিয়েছে, সেগুলো এখানে দেখা যায়। এটি শুধু তোমার মতো admin অ্যাকাউন্ট দেখতে পায়।', 'Questions that learners have flagged as wrong. Only admin accounts like yours can see this.')}</p><div class="ac-row"><button class="btn btn-outline" type="button" data-ac="reports">${L('রিপোর্টগুলো খোলো', 'Open the reports')}</button></div></section>` : ''}
      <section class="ac-card"><h2>${L('কী কী জমা থাকে', 'What is backed up')}</h2><p>${L('প্রশ্ন ও ফোল্ডার, নোট, কাজ, পড়ার হিসাব, মুখস্থের অগ্রগতি, শব্দ, অনুবাদ, পত্রিকার রুটিন, পরীক্ষার ফলাফল, বিষয় ও সিলেবাস, YouTube ক্লাসের link। PDF ফাইল যায় না।', 'Questions and folders, notes, tasks, study time, memorise progress, words, translations, the newspaper routine, test results, subjects and syllabus, and YouTube class links. PDF files are not included.')}</p><p class="wd-foot">${L('লগআউট করলে এই ডিভাইসের data মুছে যায় না। Password বদলাতে বা অ্যাকাউন্ট মুছতে Study Room-এর সেটিংস দেখো।', 'Signing out does not delete this device’s data. To change your password or delete the account, use the Study Room settings.')}</p></section>`;
  }
  function draw() {
    if (currentPage !== 'account') return;
    const c = document.getElementById('content');
    c.innerHTML = `<div class="wd ac" data-preserve-language>${!S.checked ? `<div class="wd-wait">${L('খুলছে…', 'Opening…')}</div>` : S.me ? inside() : door()}</div>`;
  }
  async function submit(form) {
    const f = Object.fromEntries(new FormData(form)), kind = form.dataset.form, err = form.querySelector('.ac-error'), btn = form.querySelector('[type=submit]');
    btn.disabled = true; err.hidden = true;
    try {
      const d = await api('POST', kind, kind === 'signup' ? { id: f.handle, name: f.name, password: f.password } : kind === 'recover' ? { id: f.handle, code: f.code, password: f.password } : { id: f.handle, password: f.password });
      S.me = d.user; S.recovery = d.recovery || ''; S.other = Boolean(meta.user && meta.user !== S.me.id);
      window.dispatchEvent(new Event('ektupori:signedin'));
      draw(); pill(); if (!S.other) sync(true);
    } catch (error) { err.textContent = say(error.code); err.hidden = false; btn.disabled = false; }
  }
  const acts = {
    reports() { setPage('reports'); },
    tab(v) { S.tab = v; draw(); document.querySelector('.ac-card input')?.focus(); },
    now: () => { meta.dirty ||= Date.now(); sync(true); draw(); },
    async copy() { try { await navigator.clipboard.writeText(pretty(S.recovery)); toast(L('কপি হয়েছে', 'Copied')); } catch { toast(L('কপি হয়নি; হাতে লিখে নাও।', 'Could not copy; write it down.')); } },
    saved() { S.recovery = ''; draw(); },
    adopt() { S.other = false; meta.user = S.me.id; meta.version = 0; meta.dirty = Date.now(); keep(); sync(true); draw(); },
    async logout() {
      try { await api('POST', 'logout'); } catch { /* the cookie may already be gone */ }
      S.me = null; S.other = false; S.info = null; S.recovery = ''; window.dispatchEvent(new Event('ektupori:signedout')); pill(); draw();
    }
  };
  document.addEventListener('click', e => { const el = e.target.closest?.('[data-ac]'); if (el && acts[el.dataset.ac]) acts[el.dataset.ac](el.dataset.v); });
  document.addEventListener('submit', e => { if (e.target.matches?.('.ac-card[data-form]')) { e.preventDefault(); submit(e.target); } });

  titles.account = ['অ্যাকাউন্ট ও ব্যাকআপ', ''];
  const previousRender = renderPage;
  renderPage = async function () { if (currentPage !== 'account') return previousRender(); draw(); if (!S.checked) await check(); else draw(); };
  // Restoring a backup file or renaming a subject writes outside put(); count it as a change.
  window.ektuporiSync = { changed, stamp, sync: () => sync(true), state: () => ({ ...S, meta }) };
  setTimeout(check, 800);
  pill();
})();
