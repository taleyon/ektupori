# Ektu Pori — Personal Learning Workspace

Ektu Pori is a browser-based study workspace for BCS preparation, reading, exams, vocabulary and student-life management.

## Run locally

This is a static web application. Serve the repository root over HTTP (not by opening `index.html` as a `file://` URL) so IndexedDB, the service worker and PWA installation work correctly.

For example, with Python installed:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Deploy to Cloudflare Pages

- Connect this GitHub repository.
- Production branch: `main`.
- Build command: leave blank.
- Build output directory: `/` (repository root).
- Keep `index.html`, `sw.js`, `manifest.webmanifest`, `_headers`, `_redirects`, the JavaScript/CSS modules and `icons/` at the root.

A GitHub commit is not proof of a successful Cloudflare deployment. Check the Cloudflare Pages deployment status and test the deployed URL.

## Main areas

- Universal Search across PDFs, notes, MCQs, vocabulary, jobs and Student Life records
- Browser storage health and persistent-storage request controls
- My Subjects: one coloured exercise book per subject with its PDFs, classes, MCQs, syllabus, notes and mistakes
- PDF Library with automatic covers, and a pdf.js reader (continuous pages, thumbnails, paper/sepia/night, highlights, notes, bookmarks, automatic progress)
- Video classes by subject with resume, timed notes and bulk add
- MCQ study mode (question by question, with explanations) besides timed exams
- Question Bank with folders and sub-folders, bulk add/move/tag/delete, 30-day Recycle Bin, MCQ Studio, timed exams (by folder, subject or year) and exam analysis
- BCS syllabus, revision and mistake tracking
- Vocabulary and newspaper reading
- Current Affairs archive and formula library
- To-do, daily goals, elapsed Activity Stopwatch and study calendar
- Student Life: GPA, lab reports, assignments, routine, habits, career, finance, document vault and research
- Job deadline tracking and reminder configuration
- Optional Study Rooms collaboration backend

## Study Room server

`server/worker.js` runs on the same Cloudflare Worker that serves the site. It holds student accounts (ID + password, no email), rooms with join codes, live chat and small file sharing. Storage is one SQLite-backed Durable Object, created on the first deploy by the migration in `wrangler.jsonc`, so no API key, database id or secret is needed. Passwords are stored as salted PBKDF2 hashes and sessions as hashes of random tokens in an HttpOnly cookie. Messages are not end-to-end encrypted: whoever controls the Cloudflare account can read them.

Run it locally with `npx wrangler dev`.

## The world

`world.js` draws the page from `world/*.json` (Natural Earth maps, 197 countries, 38 straits and canals, UN and other facts). Nobel laureates come live from nobelprize.org through `/api/nobel`. Everything else is fixed text: edit the JSON, and update `checked` in `world/facts.json`, when an office-holder or member count changes.

## History of Bangla

`bangla.js` draws the page from `world/bangla.json` (text in both languages) and `world/bangla-maps.json` (war sectors and ancient janapadas). Sector shapes are grouped from upazila boundaries in `bangladesh-geojson`, © OpenStreetMap contributors, under the ODbL; they are approximate.

## Class 8 scholarship

`class8/` is a separate page for class 8 students, linked from the menu and installable on its own. `math.js`, `science.js`, `english.js` and `bangla.js` hold the lessons and questions (the first option of every question is the right one; `app.js` shuffles them), and `math.js` ends with generators for endless practice. Names and results stay in the student's browser under `ektupori-class8`; the Report page makes a text the student can send to a teacher. Never put a student's name in these files: the repository and the site are public.

## Interface code

- `theme.css` holds the visual system and loads last. `workspace.js` draws the dashboard, subjects, PDF shelf, classes, timer, calendar and study mode. `reader.js` is the PDF reader.
- `i18n.js` holds the interface text in Bangla and English. Add one line there for every new label. New components can use `L(bangla, english)` in `workspace.js` instead.
- User data must sit inside an element with `data-preserve-language` so it is never translated.
- `vendor/` contains pdf.js (Apache-2.0) and the Anek Bangla font (OFL). Both work offline.

## Data, privacy and backups

- Most study data is stored in IndexedDB in the current browser profile and on the current device.
- The standard app does not automatically sync personal study data to a cloud account.
- Student Life records are local to the current device. Use Backup Export/Restore to move them.
- PDF files are stored in browser storage. Large libraries may be limited by available browser storage.
- Backup JSON contains personal study records and PDF file data. Keep it private.
- Email Reminder Secret Tokens are excluded from Backup Export and must be re-entered after restoring.
- Clearing browser site data may remove local study data. Export a backup before clearing browser storage or moving devices.

## Integrations and known boundaries

- The AI Study Assistant builds prompts for ChatGPT or Claude; it is not an in-app AI API connection.
- Current Affairs and Bdjobs pages are manual save/archive workflows, not verified automatic feeds.
- Newspaper publishers may block iframe embedding; use their official open link when needed.
- Study Rooms uses a separate Cloudflare Worker, D1, R2 and Durable Objects backend. The backend README lists the setup steps and remaining security work. Keep it private beta until email verification, password recovery, abuse controls, file scanning, quotas, moderation and security review are completed.
- Google Classroom is not integrated.

## Validate before release

Run the no-dependency release checks:

```bash
node scripts/validate-release.mjs
node scripts/test-mcq-parser.mjs
```

A GitHub Actions workflow runs the same validation on pushes to `main` and on pull requests. Passing static checks does not replace real browser testing. See [QUALITY_CHECKLIST.md](./QUALITY_CHECKLIST.md).
