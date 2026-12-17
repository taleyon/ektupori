/**
 * BCS Study Desk — automatic job deadline email reminders
 *
 * SETUP:
 * 1. Replace API_TOKEN with a long, private token of your choice.
 * 2. Set the Apps Script project timezone to Asia/Dhaka.
 * 3. Run installDailyTrigger() once and approve the permissions.
 * 4. Deploy as a Web app: Execute as Me; Who has access: Anyone.
 * 5. Paste the Web app URL and the same API_TOKEN into BCS Study Desk.
 */
const API_TOKEN = 'CHANGE_THIS_TO_YOUR_OWN_PRIVATE_TOKEN';
const TIME_ZONE = 'Asia/Dhaka';
const DEFAULT_RECIPIENT = 'leyontarekaziz@gmail.com';

function doPost(e) {
  try {
    const payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!API_TOKEN || API_TOKEN.indexOf('CHANGE_THIS') === 0 || payload.token !== API_TOKEN) {
      return jsonResponse({ ok: false, error: 'Unauthorized token' });
    }

    const props = PropertiesService.getScriptProperties();
    const recipient = String(payload.email || DEFAULT_RECIPIENT).trim();
    if (!recipient || recipient.indexOf('@') < 1) {
      return jsonResponse({ ok: false, error: 'Invalid email address' });
    }

    if (payload.action === 'test') {
      MailApp.sendEmail({
        to: recipient,
        subject: 'BCS Study Desk — Test email',
        body: 'তোমার BCS Study Desk email reminder connection কাজ করছে।\n\nএখন থেকে সংরক্ষিত চাকরির আবেদন ও পরীক্ষার deadline অনুযায়ী প্রতিদিন রিমাইন্ডার পাঠানো হবে।',
        name: 'BCS Study Desk'
      });
      return jsonResponse({ ok: true, message: 'Test email sent' });
    }

    const jobs = Array.isArray(payload.jobs) ? payload.jobs : [];
    props.setProperties({
      JOBS_JSON: JSON.stringify(jobs),
      RECIPIENT_EMAIL: recipient,
      LAST_SYNC_AT: new Date().toISOString()
    }, true);
    return jsonResponse({ ok: true, saved: jobs.length });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function installDailyTrigger() {
  // Remove older copies so only one daily email trigger is installed.
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (trigger.getHandlerFunction() === 'sendDailyJobReminder') {
      ScriptApp.deleteTrigger(trigger);
    }
  });

  ScriptApp.newTrigger('sendDailyJobReminder')
    .timeBased()
    .everyDays(1)
    .atHour(8)
    .create();
}

function sendDailyJobReminder() {
  const props = PropertiesService.getScriptProperties();
  const raw = props.getProperty('JOBS_JSON') || '[]';
  const recipient = props.getProperty('RECIPIENT_EMAIL') || DEFAULT_RECIPIENT;
  const jobs = JSON.parse(raw);
  const today = Utilities.formatDate(new Date(), TIME_ZONE, 'yyyy-MM-dd');
  const todayUtc = dateToUtcDayNumber(today);

  const lines = [];
  jobs.forEach(function (job) {
    if (!job || job.status === 'পরীক্ষা সম্পন্ন') return;
    const title = job.title || 'চাকরির আবেদন';
    const org = job.organization ? ' (' + job.organization + ')' : '';
    const jobLines = [];
    if (job.applyDeadline && job.status !== 'আবেদন সম্পন্ন') {
      const n = dateToUtcDayNumber(job.applyDeadline) - todayUtc;
      if (n >= 0) jobLines.push('  আবেদনের শেষ তারিখ: ' + job.applyDeadline + ' — ' + daysText(n));
    }
    if (job.examDate) {
      const n = dateToUtcDayNumber(job.examDate) - todayUtc;
      if (n >= 0) jobLines.push('  পরীক্ষার তারিখ: ' + job.examDate + ' — ' + daysText(n));
    }
    if (jobLines.length) {
      lines.push('\n' + title + org);
      jobLines.forEach(function (line) { lines.push(line); });
      if (job.applicationUrl) lines.push('  আবেদন লিংক: ' + job.applicationUrl);
    }
  });

  if (!lines.length) return; // No active upcoming deadlines; do not send an empty email.

  const body = 'আজ ' + today + '। তোমার BCS / চাকরির প্রস্তুতির রিমাইন্ডার:\n' +
    lines.join('\n') +
    '\n\nনিয়মিত প্রস্তুতি চালিয়ে যাও।\n— BCS Study Desk';

  MailApp.sendEmail({
    to: recipient,
    subject: 'Job & Exam Reminder — ' + today,
    body: body,
    name: 'BCS Study Desk'
  });
}

function dateToUtcDayNumber(yyyyMmDd) {
  const p = String(yyyyMmDd).split('-').map(Number);
  return Math.floor(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000);
}

function daysText(days) {
  if (days === 0) return 'আজই';
  if (days === 1) return 'আর ১ দিন বাকি';
  return 'আর ' + days + ' দিন বাকি';
}

function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

/** Run manually once from the Apps Script editor if you want a test email. */
function sendTestEmail() {
  const recipient = PropertiesService.getScriptProperties().getProperty('RECIPIENT_EMAIL') || DEFAULT_RECIPIENT;
  MailApp.sendEmail({
    to: recipient,
    subject: 'BCS Study Desk — Test email',
    body: 'তোমার BCS Study Desk email reminder setup ঠিকভাবে কাজ করছে।',
    name: 'BCS Study Desk'
  });
}
