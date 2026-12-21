// Study Room: ID + password accounts and live group chat. Talks to server/worker.js on the same site,
// so there is no address or API key to enter. The session is an HttpOnly cookie this script cannot read.
(function () {
  'use strict';
  const KNOWN = 'ektupori_chat_member';
  const isEn = () => window.ektuporiPreferences?.language === 'en';
  const L = (bn, en) => isEn() ? en : bn;
  const num = v => isEn() ? String(v) : String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const locale = () => isEn() ? 'en-GB' : 'bn-BD';
  const icon = name => `<svg class="app-ui-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#ep-icon-${name}"></use></svg>`;
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const size = n => n > 999999 ? `${num((n / 1e6).toFixed(1))} MB` : `${num(Math.max(1, Math.round(n / 1000)))} KB`;
  const time = at => new Date(at).toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' });
  const dayKey = at => new Date(at).toDateString();
  function dayName(at) {
    if (dayKey(at) === dayKey(Date.now())) return L('আজ', 'Today');
    if (dayKey(at) === dayKey(Date.now() - 864e5)) return L('গতকাল', 'Yesterday');
    return new Date(at).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' });
  }
  const hue = id => ['#137A6B', '#2C5AA8', '#B4443B', '#6A4A9C', '#B2640F', '#4C7A28', '#A33D6E', '#37647A'][id % 8];
  const face = (id, name) => `<i class="sr-face" style="background:${hue(id)}" aria-hidden="true">${h([...String(name || '?')][0])}</i>`;
  const MESSAGES = {
    bad_id: ['ID-তে ৩ থেকে ২০টি ইংরেজি ছোট হাতের অক্ষর, সংখ্যা, ডট বা _ দাও।', 'Use 3 to 20 lowercase letters, numbers, dots or _ for the ID.'],
    id_taken: ['এই ID আরেকজন নিয়েছে। অন্য একটি দাও।', 'Someone already has this ID. Choose another.'],
    bad_name: ['তোমার নাম লেখো।', 'Enter your name.'],
    password_short: ['Password অন্তত ৮ অক্ষরের দাও।', 'Use at least 8 characters for the password.'],
    password_weak: ['এই password সহজে অনুমান করা যায়। আরেকটি দাও।', 'This password is easy to guess. Choose another.'],
    bad_login: ['ID বা password মেলেনি।', 'The ID or password is wrong.'],
    bad_password: ['এখনকার password মেলেনি।', 'The current password is wrong.'],
    bad_recovery: ['ID বা উদ্ধার code মেলেনি।', 'The ID or recovery code is wrong.'],
    too_many: ['অল্প সময়ে অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পরে আবার করো।', 'Too many tries in a short time. Wait a little and try again.'],
    bad_code: ['এই code-এর কোনো রুম পাওয়া যায়নি। code-টি মিলিয়ে দেখো।', 'No room has this code. Check the code.'],
    bad_room_name: ['রুমের নাম লেখো (৬০ অক্ষরের মধ্যে)।', 'Enter a room name of up to 60 characters.'],
    room_full: ['এই রুমে আর জায়গা নেই।', 'This room is full.'],
    too_many_rooms: ['একজন সর্বোচ্চ ৩০টি রুমে থাকতে পারে।', 'You can be in up to 30 rooms.'],
    too_long: ['লেখাটি ২০০০ অক্ষরের বেশি। দুই ভাগে পাঠাও।', 'That is over 2,000 characters. Send it in two parts.'],
    bad_file: ['শুধু JPG, PNG, WebP ছবি বা PDF পাঠানো যায়।', 'You can send only JPG, PNG or WebP pictures, or a PDF.'],
    file_big: ['ফাইলটি ১.৫ MB-র বেশি। ছোট করে পাঠাও।', 'The file is over 1.5 MB. Make it smaller and try again.'],
    room_files_full: ['এই রুমের ফাইলের জায়গা শেষ। পুরোনো ফাইল মুছে আবার পাঠাও।', 'This room has no file space left. Delete old files and try again.'],
    owner_only: ['কাজটি শুধু রুমের অ্যাডমিন করতে পারে।', 'Only the room admin can do this.'],
    not_found: ['এটি আর নেই, অথবা তুমি এই রুমে নেই।', 'It no longer exists, or you are not in this room.'],
    login: ['আবার ঢুকতে হবে।', 'Sign in again.'],
    offline: ['Internet সংযোগ পাওয়া যাচ্ছে না। সংযোগ দেখে আবার চেষ্টা করো।', 'There is no internet connection. Check it and try again.'],
    server: ['সার্ভার থেকে উত্তর আসেনি। একটু পরে আবার চেষ্টা করো।', 'The server did not answer. Try again shortly.']
  };
  const message = error => { const m = MESSAGES[error?.code] || MESSAGES.server; return L(m[0], m[1]); };

  const state = { ready: false, down: '', me: null, rooms: [], room: null, members: [], messages: [], more: false, reply: null, tab: 'login', side: false, recovery: '' };
  let socket = null, retry = 0, retryTimer = 0, beat = 0, opening = 0;
  const drafts = new Map();
  const here = () => currentPage === 'studyrooms';
  const $ = selector => document.querySelector('#content ' + selector);

  async function api(method, path, body, headers = {}) {
    let response;
    const raw = body instanceof Blob;
    try { response = await fetch('/api/' + path, { method, credentials: 'same-origin', cache: 'no-store', headers: { ...(method === 'GET' ? {} : { 'x-ektupori': '1' }), ...(body && !raw ? { 'content-type': 'application/json' } : {}), ...headers }, body: raw ? body : body ? JSON.stringify(body) : undefined }); }
    catch { throw Object.assign(new Error('offline'), { code: navigator.onLine ? 'server' : 'offline' }); }
    const data = (response.headers.get('content-type') || '').includes('json') ? await response.json().catch(() => null) : null;
    if (!data) throw Object.assign(new Error('server'), { code: 'server' });
    if (!response.ok) {
      if (data.error === 'login' && state.me) { signedOut(); render(); }
      throw Object.assign(new Error(data.error), { code: data.error });
    }
    return data;
  }
  function signedIn(data) {
    state.me = data.user; state.rooms = data.rooms || []; state.ready = true; state.down = '';
    if (data.recovery) state.recovery = data.recovery;
    try { localStorage.setItem(KNOWN, '1'); } catch { /* private mode */ }
    connect(); badge(); window.dispatchEvent(new Event('ektupori:account'));
  }
  function signedOut() {
    Object.assign(state, { me: null, rooms: [], room: null, members: [], messages: [], reply: null, side: false, recovery: '' });
    drafts.clear(); disconnect(); badge();
    try { localStorage.removeItem(KNOWN); } catch { /* private mode */ }
    window.dispatchEvent(new Event('ektupori:account'));
  }
  async function load() {
    try { const data = await api('GET', 'me'); state.ready = true; state.down = ''; if (data.user) signedIn(data); else if (state.me) signedOut(); }
    catch (error) { state.down = error.code || 'server'; }
  }
  async function refreshRooms() { try { state.rooms = (await api('GET', 'rooms')).rooms; badge(); drawRooms(); } catch { /* the next event tries again */ } }

  // ---------- live connection ----------
  function connect() {
    if (socket || !state.me) return;
    clearTimeout(retryTimer);
    const ws = socket = new WebSocket(location.origin.replace(/^http/, 'ws') + '/api/ws');
    ws.onopen = () => {
      clearInterval(beat); beat = setInterval(() => ws.readyState === 1 && ws.send('ping'), 45000);
      // Anything sent while we were away is fetched, not guessed.
      if (retry) { refreshRooms(); if (state.room) openRoom(state.room.id, true); }
      retry = 0; status();
    };
    ws.onmessage = event => { if (event.data === 'pong') return; let data; try { data = JSON.parse(event.data); } catch { return; } receive(data); };
    ws.onclose = event => {
      if (socket !== ws) return;
      socket = null; clearInterval(beat); status();
      if (event.code === 4001) { signedOut(); if (here()) render(); return; }
      if (state.me) retryTimer = setTimeout(connect, Math.min(30000, 1000 * 2 ** retry++) + Math.random() * 500);
    };
  }
  function disconnect() { clearTimeout(retryTimer); clearInterval(beat); const ws = socket; socket = null; retry = 0; if (ws) ws.close(); }
  function status() { const el = $('.sr-status'); if (el) el.hidden = Boolean(socket && socket.readyState === 1); }
  const watching = () => here() && state.room && !document.hidden;

  function receive(event) {
    if (event.type === 'message') {
      const m = event.message, open = state.room?.id === m.room;
      if (open) { addMessage(m); if (watching()) seen(m.id); }
      const room = state.rooms.find(r => r.id === m.room);
      if (!room) return refreshRooms();
      Object.assign(room, { at: m.at, text: m.text.slice(0, 80), file: !!m.file, who: m.name });
      if (m.user !== state.me?.id && !(open && watching())) {
        room.unread++;
        if (!here()) toast(`${m.name} · ${room.name}: ${m.text ? m.text.slice(0, 60) : L('একটি ফাইল পাঠিয়েছে', 'sent a file')}`);
      }
      state.rooms.sort((a, b) => (b.at || 0) - (a.at || 0)); badge(); drawRooms();
    } else if (event.type === 'deleted') {
      if (state.room?.id === event.room) { state.messages = state.messages.filter(m => m.id !== event.id); drawMessages(); }
      refreshRooms();
    } else if (event.type === 'presence') {
      const member = state.members.find(m => m.id === event.user);
      if (member) { member.online = event.on; drawSide(); drawHead(); }
    } else if (event.type === 'removed') {
      state.rooms = state.rooms.filter(r => r.id !== event.room); badge();
      if (state.room?.id === event.room) { closeRoom(); toast(L('তুমি আর এই রুমে নেই।', 'You are no longer in this room.')); } else drawRooms();
    } else {
      refreshRooms();
      if (state.room && (event.type === 'rooms' || event.room === state.room.id)) openRoom(state.room.id, true);
    }
  }
  function badge() {
    const count = state.rooms.reduce((n, r) => n + r.unread, 0);
    document.querySelectorAll('.nav-btn[data-page="studyrooms"]').forEach(button => {
      let el = button.querySelector('.sr-count');
      if (!count) return el?.remove();
      if (!el) { el = document.createElement('b'); el.className = 'sr-count'; el.dataset.preserveLanguage = ''; button.append(el); }
      el.textContent = num(Math.min(count, 99)) + (count > 99 ? '+' : '');
    });
  }
  let seenTimer = 0;
  function seen(id) {
    const room = state.room?.id; if (!room) return;
    const item = state.rooms.find(r => r.id === room); if (item) item.unread = 0;
    clearTimeout(seenTimer); seenTimer = setTimeout(() => api('POST', `rooms/${room}/seen`, { id }).catch(() => {}), 600);
  }
  document.addEventListener('visibilitychange', () => { if (watching() && state.messages.length) { seen(state.messages.at(-1).id); badge(); drawRooms(); } });

  // ---------- drawing ----------
  const field = (name, label, type, extra = '', hint = '') => `<label class="sr-field"><span class="field-label">${label}</span><input class="field" name="${name}" type="${type}" required ${extra}>${hint ? `<small>${hint}</small>` : ''}</label>`;
  const idField = () => field('handle', 'ID', 'text', 'autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="20" placeholder="leyon_24"', state.tab === 'signup' ? L('ছোট হাতের ইংরেজি অক্ষর ও সংখ্যা। এটি দিয়েই ঢুকবে।', 'Lowercase letters and numbers. You sign in with it.') : '');
  function loginHTML() {
    const tab = state.tab, forms = {
      login: idField() + field('password', 'Password', 'password', 'autocomplete="current-password" maxlength="200"') + `<p class="sr-error" role="alert" hidden></p><button class="btn btn-primary" type="submit">${L('ঢোকো', 'Sign in')}</button><button class="sr-link" type="button" data-sr="tab" data-tab="recover">${L('Password ভুলে গেছি', 'I forgot my password')}</button>`,
      signup: field('name', L('তোমার নাম', 'Your name'), 'text', `autocomplete="name" maxlength="40" placeholder="${L('রুমে এই নাম দেখাবে', 'Shown in the rooms')}"`) + idField() + field('password', 'Password', 'password', 'autocomplete="new-password" minlength="8" maxlength="200"', L('অন্তত ৮ অক্ষর। Facebook বা Gmail-এর password দিয়ো না।', 'At least 8 characters. Do not reuse your Facebook or Gmail password.')) + `<p class="sr-error" role="alert" hidden></p><button class="btn btn-primary" type="submit">${L('অ্যাকাউন্ট খোলো', 'Create account')}</button>`,
      recover: `<p>${L('অ্যাকাউন্ট খোলার সময় যে ১৬ অক্ষরের উদ্ধার code পেয়েছিলে, সেটি দাও।', 'Enter the 16-character recovery code you got when you created the account.')}</p>` + idField() + field('code', L('উদ্ধার code', 'Recovery code'), 'text', 'autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX"') + field('password', L('নতুন password', 'New password'), 'password', 'autocomplete="new-password" minlength="8" maxlength="200"') + `<p class="sr-error" role="alert" hidden></p><button class="btn btn-primary" type="submit">${L('Password বদলাও', 'Change password')}</button><button class="sr-link" type="button" data-sr="tab" data-tab="login">${L('ফিরে যাও', 'Go back')}</button>`
    };
    return `<section class="sr-door" data-preserve-language><div class="sr-intro"><h2>${L('বন্ধুদের সঙ্গে একসাথে পড়ো', 'Study together with friends')}</h2><p>${L('একজন রুম খুলবে, বাকিরা code দিয়ে ঢুকবে। প্রশ্ন করো, উত্তর দাও, নোটের ছবি বা PDF পাঠাও।', 'One person opens a room and the others join with its code. Ask, answer, and share pictures of notes or a PDF.')}</p>
      <div class="sr-demo" aria-hidden="true"><p>${L('বসফরাস প্রণালি কোন দুটি সাগরকে যুক্ত করেছে?', 'Which two seas does the Bosphorus join?')}</p><p class="mine">${L('কৃষ্ণ সাগর ও মারমারা সাগর', 'The Black Sea and the Sea of Marmara')}</p></div></div>
      <form class="sr-card" data-form="${tab}" novalidate>${tab === 'recover' ? `<h3>${L('Password উদ্ধার', 'Recover your password')}</h3>` : `<div class="tabs" role="tablist"><button type="button" role="tab" aria-selected="${tab === 'login'}" data-sr="tab" data-tab="login">${L('ঢোকো', 'Sign in')}</button><button type="button" role="tab" aria-selected="${tab === 'signup'}" data-sr="tab" data-tab="signup">${L('নতুন অ্যাকাউন্ট', 'New account')}</button></div>`}${forms[tab]}</form></section>`;
  }
  const pretty = code => code.match(/.{1,4}/g).join('-');
  const recoveryHTML = () => `<section class="sr-card sr-recovery" data-preserve-language><h2>${L('এই code-টি লিখে রাখো', 'Write this code down')}</h2><p>${L('Password ভুলে গেলে শুধু এই code দিয়েই অ্যাকাউন্ট ফেরত পাবে। এটি আর দেখানো হবে না।', 'It is the only way back into your account if you forget the password. It will not be shown again.')}</p><code>${h(pretty(state.recovery))}</code><div class="row-btns"><button class="btn btn-primary" type="button" data-sr="recovery-done">${L('লিখে রেখেছি', 'I have written it down')}</button><button class="btn btn-outline" type="button" data-sr="recovery-copy">${L('কপি করো', 'Copy')}</button></div></section>`;
  const roomItem = r => `<button type="button" class="sr-room" data-sr="open" data-id="${r.id}" aria-current="${state.room?.id === r.id}">${face(r.id, r.name)}<span><strong>${h(r.name)}</strong><small>${r.at ? `${h(r.who || L('মুছে যাওয়া অ্যাকাউন্ট', 'Deleted account'))}: ${r.file && !r.text ? L('ফাইল', 'File') : h(r.text)}` : L('এখনো কোনো কথা হয়নি', 'No messages yet')}</small></span>${r.unread ? `<b class="sr-count">${num(r.unread)}</b>` : ''}</button>`;
  const roomsHTML = () => state.rooms.length ? state.rooms.map(roomItem).join('') : `<div class="empty"><strong>${L('এখনো কোনো রুম নেই', 'No rooms yet')}</strong><br>${L('একটি রুম খোলো, অথবা বন্ধুর দেওয়া code দাও।', 'Open a room, or enter a code from a friend.')}</div>`;
  const on = () => state.members.filter(m => m.online || m.id === state.me?.id).length;
  const headText = () => `${L(`${num(state.members.length)} জন সদস্য, ${num(on())} জন এখন আছে`, `${state.members.length} ${state.members.length === 1 ? 'member' : 'members'}, ${on()} here now`)}`;
  function linkify(text) { return h(text).replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)।]/g, url => `<a href="${url}" target="_blank" rel="noopener noreferrer nofollow">${url}</a>`); }
  function messageHTML(m, previous) {
    const mine = m.user === state.me.id, admin = state.room.owner === state.me.id, name = m.name || L('মুছে যাওয়া অ্যাকাউন্ট', 'Deleted account');
    const newDay = !previous || dayKey(previous.at) !== dayKey(m.at), joined = !newDay && previous.user === m.user && m.at - previous.at < 300000;
    const file = m.file && (m.file.type.startsWith('image/') ? `<a class="sr-pic" href="/api/files/${m.file.id}" target="_blank" rel="noopener"><img src="/api/files/${m.file.id}" alt="${h(m.file.name)}" loading="lazy"></a>` : `<a class="sr-doc" href="/api/files/${m.file.id}" download="${h(m.file.name)}">${icon('book')}<span>${h(m.file.name)}<small>PDF, ${size(m.file.size)}</small></span></a>`);
    return `${newDay ? `<p class="sr-day">${dayName(m.at)}</p>` : ''}<article class="sr-msg${mine ? ' mine' : ''}${joined ? ' joined' : ''}" data-id="${m.id}">${mine || joined ? '' : face(m.user, name)}<div class="sr-bubble">${mine || joined ? '' : `<strong style="color:${hue(m.user)}">${h(name)}</strong>`}${m.reply ? `<blockquote>${h(m.reply.name || '')}: ${h(m.reply.text) || L('ফাইল', 'File')}</blockquote>` : ''}${file || ''}${m.text ? `<p>${linkify(m.text)}</p>` : ''}<time>${time(m.at)}</time></div><div class="sr-tools"><button type="button" data-sr="reply" data-id="${m.id}">${L('উত্তর', 'Reply')}</button>${mine || admin ? `<button type="button" data-sr="delete" data-id="${m.id}">${L('মোছো', 'Delete')}</button>` : ''}</div></article>`;
  }
  function chatHTML() {
    const r = state.room;
    if (!r) return `<div class="sr-none">${icon('users')}<p>${L('কথা দেখতে বাঁ দিক থেকে একটি রুম বাছো।', 'Choose a room on the left to see its messages.')}</p></div>`;
    return `<header class="sr-head"><button class="icon-btn sr-back" type="button" data-sr="close" aria-label="${L('রুমের তালিকা', 'Room list')}">${icon('left')}</button>${face(r.id, r.name)}<div><h2>${h(r.name)}</h2><p>${headText()}</p></div><button class="btn btn-outline" type="button" data-sr="side" aria-expanded="${state.side}">${L('সদস্য ও code', 'Members and code')}</button></header>
      <div class="sr-feed" tabindex="0" aria-live="polite"></div>
      <form class="sr-write" data-form="message"><div class="sr-replying" hidden></div><div><label class="icon-btn" title="${L('ছবি বা PDF', 'Picture or PDF')}"><input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" data-sr-file aria-label="${L('ছবি বা PDF পাঠাও', 'Send a picture or PDF')}">${icon('plus')}</label><textarea class="textarea" name="text" rows="1" maxlength="2000" placeholder="${L('কিছু লেখো', 'Write a message')}" aria-label="${L('কথা', 'Message')}"></textarea><button class="btn btn-primary" type="submit">${L('পাঠাও', 'Send')}</button></div></form>`;
  }
  function sideHTML() {
    const r = state.room; if (!r || !state.side) return '';
    const admin = r.owner === state.me.id;
    return `<header><h3>${L('রুমে ডাকো', 'Invite to this room')}</h3><button class="icon-btn" type="button" data-sr="side" aria-label="${L('বন্ধ করো', 'Close')}">×</button></header><p>${L('এই code যাকে দেবে, সে রুমে ঢুকতে পারবে।', 'Anyone you give this code to can join.')}</p><code>${h(pretty(r.code))}</code><div class="row-btns"><button class="btn btn-soft" type="button" data-sr="copy-code">${L('কপি করো', 'Copy')}</button>${admin ? `<button class="btn btn-outline" type="button" data-sr="new-code">${L('code বদলাও', 'Change code')}</button>` : ''}</div>
      <h3>${L('সদস্য', 'Members')}</h3><ul>${state.members.map(m => `<li>${face(m.id, m.name)}<span><strong>${h(m.name)}</strong><small>@${h(m.handle)}${m.id === r.owner ? `, ${L('অ্যাডমিন', 'admin')}` : ''}</small></span>${m.online || m.id === state.me.id ? `<i class="sr-on" title="${L('এখন আছে', 'Here now')}"></i>` : ''}${admin && m.id !== state.me.id ? `<button type="button" class="sr-link" data-sr="kick" data-id="${m.id}">${L('বাদ দাও', 'Remove')}</button>` : ''}</li>`).join('')}</ul>
      <div class="row-btns">${admin ? `<button class="btn btn-outline" type="button" data-sr="rename">${L('নাম বদলাও', 'Rename')}</button>` : ''}<button class="btn btn-outline" type="button" data-sr="leave">${L('রুম ছাড়ো', 'Leave room')}</button>${admin ? `<button class="btn btn-danger" type="button" data-sr="delete-room">${L('রুম মোছো', 'Delete room')}</button>` : ''}</div>`;
  }
  function render() {
    if (!here()) return;
    const c = document.getElementById('content');
    if (!state.ready) { c.innerHTML = `<div class="empty" data-preserve-language>${state.down ? `<strong>${message({ code: state.down })}</strong><br><br><button class="btn btn-primary" type="button" data-sr="retry">${L('আবার চেষ্টা করো', 'Try again')}</button>` : L('খুলছে…', 'Opening…')}</div>`; return; }
    if (state.recovery) { c.innerHTML = recoveryHTML(); return; }
    if (!state.me) { c.innerHTML = loginHTML(); return; }
    c.innerHTML = `<p class="sr-status" data-preserve-language hidden>${L('সংযোগ কেটে গেছে। আবার যুক্ত হচ্ছে…', 'Connection lost. Reconnecting…')}</p><div class="sr-desk${state.room ? ' in-room' : ''}" data-preserve-language><aside class="sr-list"><div class="sr-me">${face(state.me.id, state.me.name)}<span><strong>${h(state.me.name)}</strong><small>@${h(state.me.handle)}</small></span><details class="drop"><summary class="icon-btn" aria-label="${L('অ্যাকাউন্ট', 'Account')}">${icon('more')}</summary><div class="drop-menu"><button type="button" data-sr="password">${L('Password বদলাও', 'Change password')}</button><button type="button" data-sr="logout">${L('বেরিয়ে যাও', 'Sign out')}</button><button type="button" data-sr="delete-account">${L('অ্যাকাউন্ট মোছো', 'Delete account')}</button></div></details></div>
      <div class="sr-rooms"></div><form class="sr-join" data-form="join"><input class="field" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="12" placeholder="${L('রুমের code', 'Room code')}" aria-label="${L('রুমের code', 'Room code')}"><button class="btn btn-soft" type="submit">${L('ঢোকো', 'Join')}</button></form><button class="btn btn-primary" type="button" data-sr="create">＋ ${L('নতুন রুম', 'New room')}</button></aside>
      <section class="sr-chat">${chatHTML()}</section><aside class="sr-side" ${state.side ? '' : 'hidden'}>${sideHTML()}</aside></div>`;
    drawRooms(); status();
    if (state.room) { drawMessages(true); drawReply(); const box = $('.sr-write textarea'); box.value = drafts.get(state.room.id) || ''; grow(box); }
  }
  function drawRooms() { const el = here() && $('.sr-rooms'); if (el) el.innerHTML = roomsHTML(); }
  function drawSide() { const el = here() && $('.sr-side'); if (el) { el.hidden = !state.side; el.innerHTML = sideHTML(); $('[data-sr=side]')?.setAttribute('aria-expanded', state.side); } }
  function drawHead() { const el = here() && state.room && $('.sr-head p'); if (el) el.textContent = headText(); }
  function drawReply() {
    const el = $('.sr-replying'); if (!el) return;
    el.hidden = !state.reply;
    el.innerHTML = state.reply ? `<span>${h(state.reply.name)}: ${h(state.reply.text.slice(0, 120)) || L('ফাইল', 'File')}</span><button type="button" class="icon-btn" data-sr="reply-cancel" aria-label="${L('উত্তর বাতিল', 'Cancel reply')}">×</button>` : '';
  }
  function drawMessages(toEnd) {
    const feed = here() && $('.sr-feed'); if (!feed) return;
    const atEnd = toEnd || feed.scrollHeight - feed.scrollTop - feed.clientHeight < 80;
    feed.innerHTML = (state.more ? `<button class="btn btn-outline sr-older" type="button" data-sr="older">${L('আগের কথা দেখো', 'Show earlier messages')}</button>` : '') + (state.messages.length ? state.messages.map((m, i) => messageHTML(m, state.messages[i - 1])).join('') : `<div class="sr-none"><p>${L('প্রথম কথাটি তুমিই লেখো।', 'Write the first message.')}</p></div>`);
    if (atEnd) { feed.scrollTop = feed.scrollHeight; feed.querySelectorAll('img').forEach(img => img.addEventListener('load', () => { if (feed.scrollHeight - feed.scrollTop - feed.clientHeight < 500) feed.scrollTop = feed.scrollHeight; }, { once: true })); }
  }
  function addMessage(m) {
    if (state.room?.id !== m.room || state.messages.some(x => x.id === m.id)) return;
    state.messages.push(m); state.messages.sort((a, b) => a.id - b.id);
    drawMessages(m.user === state.me.id);
  }
  function grow(box) { box.style.height = 'auto'; box.style.height = Math.min(box.scrollHeight + 2, 150) + 'px'; }

  // ---------- actions ----------
  async function openRoom(id, quiet) {
    const turn = ++opening;
    const data = await api('GET', 'rooms/' + id);
    if (turn !== opening) return;
    const same = state.room?.id === id;
    Object.assign(state, { room: data.room, members: data.members, messages: data.messages, more: data.more, reply: same ? state.reply : null, side: same && state.side });
    const item = state.rooms.find(r => r.id === id); if (item) { item.unread = 0; item.name = data.room.name; } badge();
    if (quiet && same && $('.sr-feed')) { const title = $('.sr-head h2'); title.textContent = data.room.name; drawHead(); drawSide(); drawMessages(); drawRooms(); }
    else { render(); if (matchMedia('(hover:hover)').matches) $('.sr-write textarea')?.focus(); }
  }
  function closeRoom() { opening++; Object.assign(state, { room: null, members: [], messages: [], reply: null, side: false }); render(); }
  async function copy(text) { try { await navigator.clipboard.writeText(text); toast(L('কপি হয়েছে', 'Copied')); } catch { toast(L('কপি করা গেল না। হাতে লিখে নাও।', 'Could not copy. Write it down.')); } }
  // Our own dialog, because a browser prompt() cannot hide a password.
  function ask(title, fields, button, danger) {
    return new Promise(done => {
      const dialog = document.createElement('dialog');
      dialog.className = 'sr-dialog'; dialog.dataset.preserveLanguage = '';
      dialog.innerHTML = `<form method="dialog"><h3>${title}</h3>${fields}<p class="sr-error" role="alert" hidden></p><div class="row-btns"><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" value="ok">${button}</button><button class="btn btn-outline" type="button" data-cancel>${L('বাতিল', 'Cancel')}</button></div></form>`;
      document.body.append(dialog);
      const finish = value => { if (dialog.isConnected) { dialog.close(); dialog.remove(); done(value); } };
      dialog.querySelector('[data-cancel]').onclick = () => finish(null);
      dialog.addEventListener('cancel', event => { event.preventDefault(); finish(null); });
      dialog.querySelector('form').onsubmit = event => { event.preventDefault(); finish(Object.fromEntries(new FormData(event.target))); };
      dialog.showModal(); dialog.querySelector('input')?.focus();
    });
  }
  async function shrink(file) {
    if (file.type === 'application/pdf' || (file.size < 400000 && /^image\/(jpeg|png|webp)$/.test(file.type))) return file;
    if (!file.type.startsWith('image/')) return file;
    const picture = await createImageBitmap(file).catch(() => null); if (!picture) return file;
    for (const [edge, quality] of [[2000, .85], [1600, .78], [1200, .7]]) {
      const scale = Math.min(1, edge / Math.max(picture.width, picture.height)), canvas = document.createElement('canvas');
      canvas.width = Math.round(picture.width * scale); canvas.height = Math.round(picture.height * scale);
      const pen = canvas.getContext('2d'); pen.fillStyle = '#fff'; pen.fillRect(0, 0, canvas.width, canvas.height); pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', quality));
      if (blob && blob.size <= 1400000) return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
    }
    return file;
  }
  async function sendFile(input) {
    const file = input.files[0], room = state.room?.id; input.value = ''; if (!file || !room) return;
    toast(L('ফাইল যাচ্ছে…', 'Sending the file…'));
    const ready = await shrink(file);
    if (ready.size > 1500000) throw Object.assign(new Error(), { code: 'file_big' });
    addMessage((await api('POST', `rooms/${room}/files`, ready, { 'content-type': ready.type, 'x-file-name': encodeURIComponent(ready.name) })).message);
  }
  const actions = {
    async retry() { state.down = ''; render(); await load(); render(); },
    tab(el) { state.tab = el.dataset.tab; const id = $('[name=handle]')?.value; render(); if (id) $('[name=handle]').value = id; },
    'recovery-done'() { state.recovery = ''; render(); }, 'recovery-copy': () => copy(pretty(state.recovery)),
    open: el => openRoom(+el.dataset.id), close: closeRoom,
    side() { state.side = !state.side; drawSide(); },
    'copy-code': () => copy(pretty(state.room.code)),
    async 'new-code'() { if (!confirm(L('code বদলালে পুরোনো code আর কাজ করবে না। বদলাবে?', 'The old code will stop working. Change it?'))) return; state.room.code = (await api('POST', `rooms/${state.room.id}/code`, {})).code; drawSide(); },
    async create() { const a = await ask(L('নতুন রুম', 'New room'), field('name', L('রুমের নাম', 'Room name'), 'text', `maxlength="60" placeholder="${L('যেমন: ৫১তম BCS দল', 'e.g. 51st BCS group')}"`), L('রুম খোলো', 'Open room')); if (!a) return; const { id } = await api('POST', 'rooms', a); await refreshRooms(); await openRoom(id); state.side = true; drawSide(); },
    async rename() { const id = state.room.id, a = await ask(L('রুমের নাম বদলাও', 'Rename the room'), field('name', L('নতুন নাম', 'New name'), 'text', `maxlength="60" value="${h(state.room.name)}"`), L('নাম রাখো', 'Save name')); if (a) await api('POST', `rooms/${id}/name`, a); },
    async leave() { if (!confirm(L('রুম ছাড়বে? ফিরতে হলে আবার code লাগবে।', 'Leave this room? You will need the code to come back.'))) return; const id = state.room.id; await api('POST', `rooms/${id}/leave`, {}); state.rooms = state.rooms.filter(r => r.id !== id); closeRoom(); },
    async 'delete-room'() { if (!confirm(L('রুম, সব কথা ও ফাইল সবার জন্য মুছে যাবে। আর ফেরানো যাবে না। মুছবে?', 'The room, its messages and files will be deleted for everyone. This cannot be undone. Delete?'))) return; const id = state.room.id; closeRoom(); await api('DELETE', 'rooms/' + id); state.rooms = state.rooms.filter(r => r.id !== id); drawRooms(); },
    async kick(el) { const m = state.members.find(x => x.id === +el.dataset.id); if (!m || !confirm(L(`${m.name}-কে বাদ দেবে? রুমের code-ও বদলে যাবে।`, `Remove ${m.name}? The room code will change too.`))) return; await api('DELETE', `rooms/${state.room.id}/members/${m.id}`); await openRoom(state.room.id, true); },
    reply(el) { state.reply = state.messages.find(m => m.id === +el.dataset.id) || null; drawReply(); $('.sr-write textarea').focus(); },
    'reply-cancel'() { state.reply = null; drawReply(); },
    async delete(el) { if (!confirm(L('কথাটি সবার জন্য মুছে যাবে। মুছবে?', 'This message will be deleted for everyone. Delete?'))) return; const id = +el.dataset.id; await api('DELETE', `rooms/${state.room.id}/messages/${id}`); state.messages = state.messages.filter(m => m.id !== id); drawMessages(); },
    async older() { const room = state.room.id, data = await api('GET', `rooms/${room}?before=${state.messages[0].id}`); if (state.room?.id !== room) return; const feed = $('.sr-feed'), from = feed.scrollHeight - feed.scrollTop; state.messages = [...data.messages, ...state.messages]; state.more = data.more; drawMessages(); feed.scrollTop = feed.scrollHeight - from; },
    async logout() { await api('POST', 'logout', {}); signedOut(); render(); },
    async password() { const a = await ask(L('Password বদলাও', 'Change password'), field('old', L('এখনকার password', 'Current password'), 'password', 'autocomplete="current-password"') + field('password', L('নতুন password', 'New password'), 'password', 'autocomplete="new-password" minlength="8" maxlength="200"'), L('বদলাও', 'Change')); if (!a) return; state.recovery = (await api('POST', 'password', a)).recovery; render(); },
    async 'delete-account'() { const a = await ask(L('অ্যাকাউন্ট মোছো', 'Delete account'), `<p>${L('তোমার অ্যাকাউন্ট, সব কথা ও পাঠানো ফাইল মুছে যাবে। আর ফেরানো যাবে না।', 'Your account, messages and files will be deleted. This cannot be undone.')}</p>` + field('password', 'Password', 'password', 'autocomplete="current-password"'), L('মুছে ফেলো', 'Delete'), true); if (!a) return; await api('POST', 'account/delete', a); signedOut(); render(); toast(L('অ্যাকাউন্ট মুছে গেছে', 'Account deleted')); }
  };
  async function submit(form) {
    const data = Object.fromEntries(new FormData(form)), kind = form.dataset.form;
    if (kind === 'message') {
      const box = form.elements.text, text = box.value.trim(), room = state.room?.id, reply = state.reply; if (!text || !room) return;
      box.value = ''; grow(box); drafts.delete(room); state.reply = null; drawReply();
      try { addMessage((await api('POST', `rooms/${room}/messages`, { text, reply: reply?.id })).message); }
      catch (error) { drafts.set(room, text); if (state.room?.id === room && !$('.sr-write textarea')?.value) { const now = $('.sr-write textarea'); if (now) { now.value = text; grow(now); } state.reply = reply; drawReply(); } throw error; }
      return;
    }
    if (kind === 'join') { const { id } = await api('POST', 'rooms/join', { code: data.code }); await refreshRooms(); return openRoom(id); }
    signedIn(await api('POST', kind, { ...data, id: (data.handle || '').trim().toLowerCase() })); state.tab = 'login'; render();
  }
  async function guard(work, form) {
    const error = form?.querySelector('.sr-error'), button = form?.querySelector('[type=submit]');
    if (error) error.hidden = true; if (button) button.disabled = true;
    try { await work(); } catch (problem) { if (!problem.code) console.error(problem); if (error?.isConnected) { error.textContent = message(problem); error.hidden = false; } else toast(message(problem)); }
    finally { if (button) button.disabled = false; }
  }
  document.addEventListener('click', event => { const el = event.target.closest?.('[data-sr]'); if (el && actions[el.dataset.sr]) { el.closest('details')?.removeAttribute('open'); guard(() => actions[el.dataset.sr](el)); } });
  document.addEventListener('submit', event => { const form = event.target; if (!form.matches?.('#content [data-form]') || !here()) return; event.preventDefault(); guard(() => submit(form), form); });
  document.addEventListener('change', event => { if (event.target.matches?.('[data-sr-file]')) guard(() => sendFile(event.target)); });
  document.addEventListener('input', event => { if (event.target.matches?.('.sr-write textarea')) { grow(event.target); if (state.room) drafts.set(state.room.id, event.target.value); } });
  document.addEventListener('keydown', event => { if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.target.matches?.('.sr-write textarea') && matchMedia('(hover:hover)').matches) { event.preventDefault(); event.target.form.requestSubmit(); } });
  window.addEventListener('online', () => { retry = Math.max(retry, 1); connect(); });
  window.addEventListener('ektupori:languagechange', () => { badge(); if (here()) render(); });

  titles.studyrooms = ['স্টাডি রুম', ''];
  const previousRender = renderPage;
  renderPage = async function () {
    if (currentPage !== 'studyrooms') return previousRender();
    render();
    if (!state.me) { await load(); render(); } else if (state.room) { seen(state.messages.at(-1)?.id || 0); badge(); drawRooms(); }
  };
  // The account page signs in and out with the same cookie.
  window.addEventListener('ektupori:signedin', () => { if (!state.me) load().then(() => { if (here()) render(); }); });
  window.addEventListener('ektupori:signedout', () => { if (state.me) { signedOut(); if (here()) render(); } });
  // Members who are signed in get new-message counts on every page.
  let known = false; try { known = localStorage.getItem(KNOWN) === '1'; } catch { /* private mode */ }
  if (known) setTimeout(() => { if (!state.me && !here()) load(); }, 1500);
})();
