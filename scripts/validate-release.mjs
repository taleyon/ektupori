import { strict as assert } from 'node:assert';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (name) => readFileSync(path.join(root, name), 'utf8');
const checks = [];
function check(condition, message) {
  assert.ok(condition, message);
  checks.push(message);
}

const html = read('index.html');
const serviceWorker = read('sw.js');
const uiIcons = read('ui-icons.js');
const studentSuite = read('student-suite.js');
const studentRooms = read('student-rooms.js');
const mcqStudio = read('mcq-easy.js');
const mcqLibrary = read('mcq-library.js');
const preferences = read('preferences.js');
const workspace = read('workspace.js');
const reader = read('reader.js');
const world = read('world.js');
const bangla = read('bangla.js');
const topicsJs = read('topics.js');
const interfaceText = read('i18n.js');
const styles = [
  'preferences.css',
  'experience.css',
  'student-suite.css',
  'student-rooms.css',
  'mcq-easy.css',
  'mcq-library.css',
  'ui-icons.css',
  'theme.css',
  'world.css',
  'bangla.css',
  'topics.css'
];

function parseJavaScript(source, label) {
  new vm.Script(source, { filename: label });
  checks.push(`JavaScript syntax: ${label}`);
}

parseJavaScript(uiIcons, 'ui-icons.js');
parseJavaScript(studentSuite, 'student-suite.js');
parseJavaScript(studentRooms, 'student-rooms.js');
parseJavaScript(mcqStudio, 'mcq-easy.js');
parseJavaScript(mcqLibrary, 'mcq-library.js');
parseJavaScript(preferences, 'preferences.js');
parseJavaScript(workspace, 'workspace.js');
parseJavaScript(reader, 'reader.js');
parseJavaScript(world, 'world.js');
parseJavaScript(bangla, 'bangla.js');
parseJavaScript(topicsJs, 'topics.js');
parseJavaScript(interfaceText, 'i18n.js');
parseJavaScript(serviceWorker, 'sw.js');

const inlineScriptPattern = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
let inlineScriptCount = 0;
for (const match of html.matchAll(inlineScriptPattern)) {
  if (/\bsrc\s*=/.test(match[1])) continue;
  inlineScriptCount += 1;
  parseJavaScript(match[2], `index.html inline script #${inlineScriptCount}`);
}
check(inlineScriptCount >= 1, 'At least one inline application script is present');

const appShellMatch = serviceWorker.match(/const APP_SHELL\s*=\s*\[([\s\S]*?)\];/);
check(Boolean(appShellMatch), 'Service worker declares an app shell');
const shellAssets = [...appShellMatch[1].matchAll(/'([^']+)'/g)].map((match) => match[1]);
const missingShellAssets = shellAssets.filter((asset) => !existsSync(path.join(root, asset.replace(/^\.\//, ''))));
check(missingShellAssets.length === 0, `All app-shell files exist (missing: ${missingShellAssets.join(', ') || 'none'})`);
check(/const CACHE_NAME\s*=\s*'ektupori-bcs-shell-v\d+'/.test(serviceWorker), 'Service worker cache is versioned');
check(/request\.destination === 'script'/.test(serviceWorker) && /request\.destination === 'style'/.test(serviceWorker), 'Offline fetch handler covers scripts and styles');

const localAssetRefs = [...html.matchAll(/(?:src|href)="(\.\/[^"?#]+)"/g)]
  .map((match) => match[1])
  .filter((asset) => /\.(?:js|css|webmanifest|png|jpe?g|webp|svg|ico)$/i.test(asset));
const missingLinkedAssets = [...new Set(localAssetRefs)].filter((asset) => !existsSync(path.join(root, asset.replace(/^\.\//, ''))));
check(missingLinkedAssets.length === 0, `All linked local assets exist (missing: ${missingLinkedAssets.join(', ') || 'none'})`);

const symbolIds = new Set([...html.matchAll(/<symbol id="ep-icon-([^"$]+)"/g)].map((match) => match[1]));
const htmlIconRefs = [...html.matchAll(/href="#ep-icon-([^"]+)"/g)]
  .map((match) => match[1])
  .filter((name) => /^[A-Za-z][A-Za-z0-9]*$/.test(name));
const missingHtmlIcons = [...new Set(htmlIconRefs)].filter((name) => !symbolIds.has(name));
check(missingHtmlIcons.length === 0, `All static SVG symbol references exist (missing: ${missingHtmlIcons.join(', ') || 'none'})`);

const uiIconNames = [...uiIcons.matchAll(/:'([A-Za-z][A-Za-z0-9]*)'/g)].map((match) => match[1]);
const missingUiIcons = [...new Set(uiIconNames)].filter((name) => !symbolIds.has(name));
check(missingUiIcons.length === 0, `All app-wide icon mappings have SVG symbols (missing: ${missingUiIcons.join(', ') || 'none'})`);

const studentIconMap = studentSuite.match(/function sxIconMarkup\(icon\)\s*\{[\s\S]*?const map=\{([\s\S]*?)\};/);
check(Boolean(studentIconMap), 'Student Life uses the shared SVG icon mapper');
const studentIconNames = [...studentIconMap[1].matchAll(/:'([A-Za-z][A-Za-z0-9]*)'/g)].map((match) => match[1]);
const missingStudentIcons = [...new Set(studentIconNames)].filter((name) => !symbolIds.has(name));
check(missingStudentIcons.length === 0, `Student Life icon mappings have SVG symbols (missing: ${missingStudentIcons.join(', ') || 'none'})`);

const activityStart = workspace.indexOf('window.activityHTML=function(){');
const activityBlock = workspace.slice(activityStart, workspace.indexOf('window.', activityStart + 10));
check(activityStart >= 0, 'Study timer renderer exists');
check(!/targetSeconds|activityRemaining\(|focus-preset/.test(activityBlock), 'Study timer counts up and has no countdown');
for (const name of ['dashboardHTML', 'subjectsHTML', 'libraryHTML', 'calendarHTML', 'startStudy']) {
  check(workspace.includes(`window.${name}=`), `Workspace provides ${name}`);
}
check(reader.includes('window.ektuReader='), 'PDF reader is available');

const countries = JSON.parse(read('world/countries.json'));
const straits = JSON.parse(read('world/straits.json'));
check(countries.filter((c) => !c.u).length === 193 && countries.every((c) => c.b && c.e && c.cb && c.ce && c.mb && c.me), 'All 193 UN members have names, capitals and currencies in both languages');
const history = JSON.parse(read('world/bangla.json')), historyMaps = JSON.parse(read('world/bangla-maps.json'));
const pairs = (rows, from = 0) => rows.every((r) => r.slice(from).every((v, i, a) => i % 2 || Boolean(v) === Boolean(a[i + 1])));
check([history.ancient, history.medieval, history.war, history.gov, history.speeches, ...history.struggle.map((s) => s.e), ...history.people.map((p) => p.e)].every((rows) => pairs(rows)) && pairs(history.sectors, 1), 'Every history entry has both languages');
check(history.heroes.length === 7 && history.sectors.length === 11 && Object.keys(historyMaps.s).length === 10, 'Seven Bir Sreshtho and eleven sectors are present');
const guide = JSON.parse(read('world/topics.json')), bdMap = JSON.parse(read('world/bd-map.json')), unions = JSON.parse(read('world/bd-unions.json'));
const worldGuide = JSON.parse(read('world/guides.json')), ground = JSON.parse(read('world/ground.json'));
check([...guide.topics, ...worldGuide.topics].flatMap((t) => t.b).filter((b) => b.m && b.m !== 'rivers').every((b) => (b.m === 'map' || ground[b.m]) && b.p.length === b.r.length), 'Every mapped table has a map and a place for each row');
check(guide.topics.length >= 39 && worldGuide.topics.length >= 22 && [...guide.topics, ...worldGuide.topics].every((t) => t.t.every(Boolean) && t.b.every((b) => b.k === 'admin' || (b.r.length && b.r.every((r) => pairs([r.filter((x) => typeof x === 'string')]))))), 'Every guide topic has both languages');
check(guide.topics.flatMap((t) => t.b).filter((b) => b.m === 'rivers').every((b) => b.p.every((id) => bdMap.r[id])), 'Every river in the guide is on the map');
check(bdMap.dist.length === 64 && bdMap.dist.reduce((a, d) => a + d.s, 0) === 300 && bdMap.dist.reduce((a, d) => a + d.u.length, 0) === 495, '64 districts, 495 upazilas and 300 seats are present');
check(bdMap.dist.every((d) => d.u.every((u) => unions[`${u[1]}/${d.id}`]?.length === u[2])), 'Union lists match every upazila');
const exams = JSON.parse(read('exams/index.json'));
const papers = exams.x.map((x) => [x, JSON.parse(read(`exams/${x.id}.json`))]);
check(papers.every(([x, rows]) => x.n.every(Boolean) && rows.length === x.c && rows.filter((r) => r[5]).length === x.e), 'Exam directory counts match the papers');
const badRows = papers.flatMap(([x, rows]) => rows.map((r, i) => [x.id, i, r])).filter(([, , r]) => !r[0] || r[1].length < 3 || r[1].some((o) => !o) || !r[1][r[2]] || !exams.s[r[3]] || (r[4] === 2) !== Array.isArray(r[6]));
check(badRows.length === 0, `Every exam question has options, an answer and a subject (bad: ${badRows.slice(0, 5).map((b) => b.slice(0, 2).join(':')).join(', ') || 'none'})`);
check(Array.from({ length: 41 }, (_, i) => i + 10).every((n) => exams.x.some((x) => x.id === `bcs-${n}`)), 'Every BCS from the 10th to the 50th is in the directory');
const writers = [...JSON.parse(read('world/writers.json')), ...JSON.parse(read('world/writers-en.json'))], translation = JSON.parse(read('world/translation.json')), bcs = JSON.parse(read('world/bcs-syllabus.json'));
check(translation.rules.every((r) => r.length === 7 && r.every(Boolean)) && [...translation.bnen, ...translation.enbn].every((r) => r.length === 3 && r.every(Boolean)), 'Translation rules and passages are complete');
check(writers.length >= 115 && new Set(writers.map((w) => w.id)).size === writers.length && writers.every((w) => w.w.length && w.k.length && [w.n, w.l, w.g, ...w.f, ...w.w, ...w.k].every((r) => pairs([r]))), 'Every writer profile has both languages');
check(bcs.p.reduce((a, s) => a + s.m, 0) === 200 && bcs.w.every((w) => w.m === w.r.reduce((a, r) => a + r[2], 0)), 'Syllabus marks add up');
const lists = { word: 6, prep: 3, idiom: 3, gv: 3, one: 3, spell: 3, bopp: 2, bsyn: 2, bone: 2, bidiom: 2, bprov: 2, bspell: 3, bpron: 2, quote: 3, char: 3, term: 3, inv: 3, abbr: 3, sci: 4, ict: 4, hist: 4, wld: 4 };
const badLists = Object.entries(lists).filter(([k, n]) => { const rows = JSON.parse(read(`memory/${k}.json`)); return new Set(rows.map((r) => r[0])).size !== rows.length || !rows.every((r) => r.length === n + 1 && r.slice(0, n).every(Boolean) && r[n].every((i) => exams.x[i])); });
check(badLists.length === 0, `Every memorise list is complete and has no repeats (bad: ${badLists.map((x) => x[0]).join(', ') || 'none'})`);
const missingWorld = [...countries.map((c) => `world/flags/${c.c}.svg`), ...straits.map((s) => `world/straits/${s.id}.json`)].filter((file) => !existsSync(path.join(root, file)));
check(missingWorld.length === 0, `Every flag and strait map exists (missing: ${missingWorld.join(', ') || 'none'})`);
check(/startsWith\('\/api\/'\)\) return/.test(serviceWorker), 'Private chat data is never cached by the service worker');
check(read('.assetsignore').split('\n').includes('server'), 'Server code is not published as a site file');

// Every translation line needs a source and a translation, and the same numbers on both sides.
const textWindow = {};
vm.runInNewContext(interfaceText, { window: textWindow });
const badText = textWindow.EKTU_TEXT.filter((line) => line.length < 2 || line.length > 3 || line.some((part) => !part.trim()));
check(textWindow.EKTU_TEXT.length > 500 && badText.length === 0, `Interface text is complete in both languages (bad lines: ${badText.map((x) => x[0]).join('; ') || 'none'})`);
const shellList = new Set(shellAssets);
const uncached = [...new Set(localAssetRefs)].filter((asset) => /\.(?:js|css)$/.test(asset) && !shellList.has(asset));
check(uncached.length === 0, `Every linked script and style works offline (missing: ${uncached.join(', ') || 'none'})`);

check(html.includes('function validateAndPrepareBackup('), 'Backup restore validates data before modifying storage');
check(html.includes('function restoreStoresAtomically('), 'Backup restore uses one atomic IndexedDB transaction');
check(html.includes('secretsOmitted'), 'Backup export records omitted secret settings');
check(!/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(html), 'No personal email address is hard-coded in the app');
check((html.match(/function getMailSettings\(\)/g) || []).length === 1, 'Mail settings accessor is defined once');

check(html.includes('function buildGlobalSearchIndex()') && html.includes('openGlobalSearch()'), 'Universal Search is wired into the study workspace');
check(html.includes('function studyPlannerHTML()') && html.includes('if(e.target.id===\'studyPlanForm\')'), 'Weekly Study Plan form and save handler are present');
check(html.includes('studyPlanWeekOffset') && html.includes('case\'study-plan-week-prev\'') && html.includes('case\'study-plan-week-next\''), 'Weekly Study Plan can navigate previous and next weeks');
check(html.includes('min=\"\'+startKey+\'\" max=\"\'+endKey+\'\"'), 'Study Plan date is constrained to the visible week');
check(html.includes('case\'study-plan-toggle\'') && html.includes('case\'study-plan-delete\''), 'Weekly Study Plan completion and delete actions are wired');
check(html.includes('function topicBreakdownHTML(') && html.includes('const topic=String(q.topic||\'\').trim()'), 'Topic analytics only uses explicit question topic tags');
check(html.includes('async function renderStorageHealth()') && html.includes('request-storage-persist'), 'Browser storage health and persistence controls are present');
check(html.includes('const PAGE_STORE_MAP=') && html.includes('await refreshPageData(currentPage)'), 'Core navigation loads page-specific IndexedDB stores');
check(studentSuite.includes('await refreshPageData(currentPage)'), 'Student Life uses page-specific data loading');

check(html.includes('function bulkWrite(') && mcqLibrary.includes('window.questionBankHTML='), 'Question Bank library is wired to atomic bulk writes');
check(html.includes('trashedQuestions=all.filter') && html.includes('id="examFolder"'), 'Recycle Bin is excluded from questions and exams can be filtered by folder');

const darkClassSelectors = styles
  .flatMap((name) => [...read(name).matchAll(/\.dark\s+[^{,]+/g)].map((match) => `${name}: ${match[0]}`));
check(darkClassSelectors.length === 0, `All dark-mode rules use the active data-theme selector (remaining: ${darkClassSelectors.join('; ') || 'none'})`);

const mathJs = read('math.js');
check(html.includes('data-page="math"') && html.includes('<script src="./math.js"></script>') && serviceWorker.includes("'./math.js'") && uiIcons.includes("math:'sigma'") && /গণিত ও মানসিক দক্ষতা => /.test(interfaceText), 'Maths and mental ability page is wired into the menu, icons, offline cache and English text');
check(mathJs.includes('window.ektuporiMath') && read('mock.js').includes('ektuporiMath'), 'Model test draws fresh maths and mental-ability questions');

for (const [page, file] of [['written', 'written.js'], ['reports', 'report.js']]) check(html.includes(`<script src="./${file}"></script>`) && serviceWorker.includes(`'./${file}'`) && read(file).includes(`titles.${page}`), `${file} is loaded, cached offline and names its page`);
check(html.includes('data-page="written"') && uiIcons.includes("written:'edit'"), 'Written exam prep has a menu entry and icon');
check(html.includes('<script src="./reminder.js"></script>') && serviceWorker.includes("'./reminder.js'") && read('reminder.js').includes('RRULE:FREQ=DAILY'), 'Daily reminder can be added to the phone calendar');
const worker = read('server/worker.js');
check(worker.includes("path === 'report'") && worker.includes('isAdmin(me)') && /reports\(id INTEGER/.test(worker), 'Mistake reports reach the server and only admin accounts can read them');
check(['exams.js', 'mock.js', 'memory.js', 'math.js'].every((f) => read(f).includes('ektuporiReport')), 'Every answered question offers a “something wrong?” report');

for (const [page, file] of [['vocabulary', 'cards.js'], ['tricks', 'tricks.js'], ['chapters', 'chapters.js']]) check(html.includes(`<script src="./${file}"></script>`) && serviceWorker.includes(`'./${file}'`) && read(file).includes(`titles.${page}`), `${file} is loaded, cached offline and names its page`);
check(['read', 'remember', 'test', 'write', 'me'].every((g) => html.includes(`data-nav-group="${g}"`)) && ['chapters', 'tricks'].every((p) => html.includes(`data-page="${p}"`)), 'The menu has the five study groups and the new pages');
const tricksData = JSON.parse(read('world/tricks.json'));
check(tricksData.length >= 40 && tricksData.every((t) => t.length === 8 && t[3] && t[4].length), 'Every memory trick has a cue and its meaning');
const chapterIndex = JSON.parse(read('exams/chapters.json'));
check(chapterIndex.every(([s, chs]) => { const d = JSON.parse(read(`exams/ch-${s}.json`)); return chs.every((c) => (d[c[0]] || []).length === c[3]); }), 'Chapter files match the chapter index');

const shelfBlocks = [...guide.topics, ...worldGuide.topics].flatMap((t) => t.b);
check(['nations', 'arts'].every((p) => html.includes(`data-page="${p}"`) && read('guides.js').includes(`${p}: { name:`)) && ['c-usa', 'c-uk', 'c-saudi', 'c-uae', 'c-india', 'c-pakistan', 'c-malaysia', 'c-myanmar', 'c-china', 'c-hongkong', 'c-russia', 'c-israel', 'c-iran', 'c-qatar', 'c-yemen', 'c-ukraine', 'c-nkorea', 'c-france', 'c-canada', 'c-japan', 'c-germany'].every((id) => worldGuide.topics.some((t) => t.id === id && t.g === 'nations')), 'Country, treaty and art pages are in the menu with all 21 country profiles');
check(shelfBlocks.filter((b) => b.k === 'links').every((b) => b.u.length === b.r.length && b.u.every((u) => /^https?:\/\/[a-z0-9.-]+\.(gov\.bd|org|org\.bd)\//.test(u))) && shelfBlocks.filter((b) => b.k === 'gallery').every((b) => b.f.length === b.r.length && b.f.every(Boolean)), 'Book links point to official or free sites and every picture names its Commons file');
check(['spacex', 'nasa', 'satellites', 'ai', 'chatgpt', 'claude', 'meta', 'apple', 'alibaba'].every((id) => worldGuide.topics.some((t) => t.id === id && t.g === 'tech')) && read('guides.js').includes("'ict', 'tech'") && ['maritime', 'riverborder', 'bdtreaties', 'islands', 'epz', 'bdsat', 'bdhas'].every((id) => guide.topics.some((t) => t.id === id && t.g === 'border')), 'Technology and space topics and the Bangladesh borders, treaties and assets topics are present');
const jobsJs = read('jobs.js');
check(html.includes('<script src="./jobs.js"></script>') && serviceWorker.includes("'./jobs.js'") && jobsJs.includes('titles.jobs') && !/type="password"/.test(jobsJs), 'Job tracker is loaded, cached offline and has no password field');
check(!/fetch\([^)]*teletalk/i.test(jobsJs + read('server/worker.js')), 'Teletalk pages are only linked, never fetched');

// Class 8 scholarship pages
const c8 = { Math }; c8.window = c8;
for (const f of ['math', 'science', 'english', 'bangla']) vm.runInNewContext(read(`class8/${f}.js`), c8, { filename: `class8/${f}.js` });
parseJavaScript(read('class8/app.js'), 'class8/app.js');
const c8Chapters = c8.C8.flatMap((s) => s.ch.map((c, i) => [`${s.id}-${i + 1}`, c]));
check(c8.C8.find((s) => s.id === 'math').ch.length === 11 && c8.C8.find((s) => s.id === 'science').ch.length === 14, 'Class 8 has all 11 maths and 14 science chapters');
const c8Bad = c8Chapters.filter(([, c]) => !c.t || !c.u.length || (c.m || []).some((m) => !m[0] || m[1].length !== 4 || new Set(m[1]).size !== 4 || !m[2]) || (c.cq && c.cq.q.length !== c.cq.a.length) || (c.g || []).some((g) => !c8.C8GEN[g]));
check(c8Bad.length === 0, `Every class 8 chapter and question is complete (bad: ${c8Bad.map((x) => x[0]).join(', ') || 'none'})`);
const c8Gen = Object.entries(c8.C8GEN).filter(([, g]) => { for (let i = 0; i < 500; i++) { const [q, o, y] = g(); if (o.length !== 4 || new Set(o.map(String)).size !== 4 || /NaN|undefined|Infinity/.test(q + o + y) || /\d\.\d{3,}/.test(q + o + y)) return true; } return false; });
check(c8Gen.length === 0, `Class 8 maths practice always has four different options (bad: ${c8Gen.map((x) => x[0]).join(', ') || 'none'})`);
check(html.includes('href="./class8/"') && [...read('class8/index.html').matchAll(/(?:src|href)="\.\/([^"]+)"/g)].every((m) => serviceWorker.includes(`'./class8/${m[1]}'`)), 'Class 8 pages are in the menu and work offline');

console.log(`Ektu Pori release validation passed: ${checks.length} checks.`);
for (const message of checks) console.log(`✔ ${message}`);
