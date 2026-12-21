// Install the app and a daily study reminder, shown at the top of Settings.
// A web page cannot wake itself up at a set time, so the reliable reminder is a repeating event in the
// phone's own calendar (an .ics file). When the app is open or installed and running, it can also show
// a notification once the reminder time has passed and nothing has been studied that day.
(function () {
  'use strict';
  const isEn = () => window.ektuporiPreferences?.language === 'en';
  const L = (bn, en) => isEn() ? en : bn;
  const num = v => isEn() ? String(v) : String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const KEY = 'ektuporiReminder';
  const load = () => { try { return { time: '20:00', on: false, last: '', ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { time: '20:00', on: false, last: '' }; } };
  const keep = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode: lasts for this visit */ } };
  let R = load();
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const canNotify = () => 'Notification' in window;
  const day = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  const timeText = t => { const [hh, mm] = t.split(':').map(Number); return isEn() ? new Date(2000, 0, 1, hh, mm).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true }) : `${hh < 12 ? 'সকাল' : hh < 16 ? 'দুপুর' : hh < 18 ? 'বিকেল' : hh < 20 ? 'সন্ধ্যা' : 'রাত'} ${num(hh % 12 || 12)}:${num(String(mm).padStart(2, '0'))}`; };

  function card() {
    const perm = canNotify() ? Notification.permission : 'none';
    return `<section class="panel rm-card" data-preserve-language><div class="rm-grid">
      <div><h2>${L('অ্যাপ হিসেবে ইনস্টল', 'Install as an app')}</h2>
        <p>${standalone() ? L('একটু পড়ি এখন অ্যাপ হিসেবে চলছে। Home screen থেকে সরাসরি খোলা যাবে, internet ছাড়াও।', 'Ektu Pori is running as an app. Open it from your Home screen, even offline.') : L('Home screen-এ রাখলে এক চাপে খোলে, পুরো পর্দা জুড়ে চলে এবং internet ছাড়াও পড়া যায়।', 'On your Home screen it opens with one tap, fills the screen and works offline.')}</p>
        ${standalone() ? '' : `<button class="btn btn-primary" type="button" data-rm="install">${L('ইনস্টল করো', 'Install')}</button><p class="rm-foot">${/iPhone|iPad|iPod/i.test(navigator.userAgent) ? L('iPhone-এ: Safari-র Share বোতাম চাপো, তারপর “Add to Home Screen”।', 'On iPhone: tap Share in Safari, then “Add to Home Screen”.') : L('বোতাম কাজ না করলে browser-এর মেনু থেকে “Install app” বা “Add to Home screen” বেছে নাও।', 'If the button does nothing, choose “Install app” or “Add to Home screen” from the browser menu.')}</p>`}</div>
      <div><h2>${L('প্রতিদিনের পড়ার রিমাইন্ডার', 'Daily study reminder')}</h2>
        <label class="rm-time"><span>${L('কখন মনে করাবে', 'Remind me at')}</span><input type="time" id="rmTime" value="${R.time}"></label>
        <div class="rm-acts"><button class="btn btn-primary" type="button" data-rm="ics">${L('ফোনের ক্যালেন্ডারে যোগ করো', 'Add to my phone’s calendar')}</button></div>
        <p class="rm-foot">${L(`প্রতিদিন ${timeText(R.time)}-এ ক্যালেন্ডার নিজেই মনে করিয়ে দেবে, অ্যাপ বন্ধ থাকলেও। ফাইলটি খুললে ক্যালেন্ডার জিজ্ঞেস করবে যোগ করবে কি না।`, `Your calendar will remind you every day at ${timeText(R.time)}, even with the app closed. Opening the file asks your calendar to add it.`)}</p>
        ${canNotify() ? `<label class="rm-on"><input type="checkbox" id="rmOn" ${R.on && perm === 'granted' ? 'checked' : ''} ${perm === 'denied' ? 'disabled' : ''}><span>${L('অ্যাপ খোলা থাকলে নোটিফিকেশনও দেখাও (আজ পড়া না হলে)', 'Also notify me while the app is open, if I have not studied today')}</span></label>${perm === 'denied' ? `<p class="rm-foot">${L('এই browser-এ নোটিফিকেশন বন্ধ করা আছে। browser-এর site settings থেকে চালু করতে পারো।', 'Notifications are blocked for this site. You can allow them in the browser’s site settings.')}</p>` : ''}` : ''}</div></div></section>`;
  }

  // A repeating calendar event with an alarm at the start, in the device's own time zone.
  function ics() {
    const [hh, mm] = R.time.split(':'), now = new Date(), d = new Date(now.getFullYear(), now.getMonth(), now.getDate()), p = n => String(n).padStart(2, '0');
    const start = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${hh}${mm}00`, stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), +hh, +mm + 30), endText = `${end.getFullYear()}${p(end.getMonth() + 1)}${p(end.getDate())}T${p(end.getHours())}${p(end.getMinutes())}00`;
    const url = location.origin + location.pathname;
    const esc = s => String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
    const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ektu Pori//Reminder//BN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:ektupori-daily-${Date.now()}@ektupori`, `DTSTAMP:${stamp}`, `DTSTART:${start}`, `DTEND:${endText}`, 'RRULE:FREQ=DAILY', `SUMMARY:${esc(L('একটু পড়ি: আজকের পড়া', 'Ektu Pori: today’s study'))}`, `DESCRIPTION:${esc(L('আজকের মুখস্থ, একটি মডেল টেস্ট বা ১০ মিনিটের পত্রিকা।', 'Today’s memorise list, a model test or the 10-minute newspaper.') + ' ' + url)}`, `URL:${url}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(L('পড়ার সময় হয়েছে', 'Time to study'))}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' })); a.download = 'ektupori-reminder.ics'; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    toast(L('ফাইলটি খুলে ক্যালেন্ডারে যোগ করো।', 'Open the file to add it to your calendar.'));
  }

  // Studied today: any timer session that ended today.
  async function studiedToday() { try { const rows = await getAll('sessions'); const t = new Date(); t.setHours(0, 0, 0, 0); return rows.some(r => (r.endAt || r.date || 0) >= t.getTime() && (r.kind || '') !== 'Waste'); } catch { return false; } }
  async function nudge() {
    if (!R.on || !canNotify() || Notification.permission !== 'granted' || R.last === day()) return;
    const [hh, mm] = R.time.split(':').map(Number), now = new Date(); if (now.getHours() * 60 + now.getMinutes() < hh * 60 + mm) return;
    R.last = day(); keep(R);
    if (await studiedToday()) return;
    const title = L('পড়ার সময় হয়েছে', 'Time to study'), body = L('আজ এখনো পড়া হয়নি। ১০ মিনিট দিলেও চলবে।', 'Nothing studied yet today. Even 10 minutes counts.');
    try { const reg = await navigator.serviceWorker?.getRegistration(); if (reg) await reg.showNotification(title, { body, icon: './icons/icon-192.png', tag: 'ektupori-daily' }); else new Notification(title, { body }); } catch { toast(body); }
  }
  setInterval(nudge, 60000); setTimeout(nudge, 8000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') nudge(); });

  document.addEventListener('click', e => {
    const el = e.target.closest?.('[data-rm]'); if (!el) return;
    if (el.dataset.rm === 'install') document.getElementById('pwaInstallBtn')?.click();
    if (el.dataset.rm === 'ics') ics();
  });
  document.addEventListener('change', async e => {
    if (e.target.id === 'rmTime' && e.target.value) { R.time = e.target.value; R.last = ''; keep(R); paint(); }
    if (e.target.id === 'rmOn') {
      if (e.target.checked && Notification.permission !== 'granted') { const p = await Notification.requestPermission().catch(() => 'denied'); if (p !== 'granted') { R.on = false; keep(R); paint(); return toast(L('নোটিফিকেশনের অনুমতি পাওয়া যায়নি।', 'Notification permission was not given.')); } }
      R.on = e.target.checked; R.last = ''; keep(R); toast(R.on ? L('চালু হলো।', 'Turned on.') : L('বন্ধ হলো।', 'Turned off.'));
    }
  });
  function paint() { if (currentPage !== 'settings') return; const c = document.getElementById('content'); c.querySelector('.rm-card')?.remove(); c.insertAdjacentHTML('afterbegin', card()); }
  window.addEventListener('ektupori:languagechange', paint);
  window.addEventListener('appinstalled', paint);
  const previousRender = renderPage;
  renderPage = async function () { await previousRender(); paint(); };
})();
