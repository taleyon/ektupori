# Ektu Pori — Release QA Checklist

Run this checklist on a Cloudflare Preview deployment before promoting changes to production.

## Data safety

- [ ] Export a backup containing PDFs, notes, questions and Student Life records.
- [ ] Restore a valid backup and verify record counts and PDF readability.
- [ ] Try an invalid JSON file; confirm the restore is rejected before existing data changes.
- [ ] Cancel the restore confirmation; confirm existing data is unchanged.
- [ ] Confirm the Email Reminder Secret Token is omitted from exported JSON and can be re-entered after restore.
- [ ] Test in a second browser profile to confirm data remains device/browser-local.

## Search and storage

- [ ] Press Ctrl+K / Cmd+K and search for a PDF title, note, MCQ, vocabulary word and Student Life record.
- [ ] Open a search result and confirm it navigates to the correct module.
- [ ] Check storage usage estimate and persistent-storage status in Settings.
- [ ] Try the persistent-storage request; confirm the UI reports browser approval or refusal honestly.

## Reading and exams

- [ ] Add and open a PDF; verify page navigation, notes, highlights/bookmarks and page progress.
- [ ] Start the Activity Stopwatch; verify it counts upward from 00:00:00.
- [ ] Pause, resume, save and reset the Stopwatch; confirm only saved time reaches the Activity Log.
- [ ] Import MCQs by paste and CSV; confirm subject/topic/year metadata is retained.
- [ ] Bulk-add MCQs into a new folder; confirm questions with problems are listed and not saved.
- [ ] Select questions, move them, delete them in bulk, then restore them from the Recycle Bin.
- [ ] Delete a folder both ways (keep questions / send questions to Recycle Bin).
- [ ] Complete a timed exam; verify score, answer review, subject analysis and history.
- [ ] Verify that empty datasets show useful empty states instead of broken charts.

## Appearance and language

- [ ] Visit every page in Light Mode and Dark Mode.
- [ ] Switch between বাংলা and English on Dashboard, Reader, MCQ, Calendar, Student Life and Study Rooms.
- [ ] Check responsive layouts at narrow mobile width, tablet width and desktop.
- [ ] Check that long Bengali/English titles do not overflow buttons, cards or charts.
- [ ] Check keyboard navigation, focus visibility and readable contrast.

## Offline and PWA

- [ ] Install the PWA from a supported browser.
- [ ] Open the app online once, then enable Airplane Mode.
- [ ] Navigate among core pages and load cached JavaScript/CSS.
- [ ] Confirm local PDF and MCQ data remains available offline.
- [ ] Confirm third-party newspaper, YouTube, Google Translator and AI websites are clearly unavailable offline rather than appearing to be app errors.
- [ ] After a release, verify the new service-worker cache version activates and old app-shell caches are removed.

## Integrations

- [ ] Test Email Reminder only with a user-owned HTTPS endpoint and recipient address.
- [ ] Confirm request submission is not displayed as proof that an email was delivered.
- [ ] Test Study Rooms only in a private environment until the documented security requirements are complete.
