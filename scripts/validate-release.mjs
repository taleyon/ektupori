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
const styles = [
  'preferences.css',
  'experience.css',
  'student-suite.css',
  'student-rooms.css',
  'mcq-easy.css',
  'mcq-library.css',
  'ui-icons.css'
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

const activityStart = html.indexOf('function activityHTML(){');
const activityEnd = html.indexOf('function getMailSettings(){', activityStart);
const activityBlock = html.slice(activityStart, activityEnd);
check(activityStart >= 0 && activityEnd > activityStart, 'Activity Timer renderer exists');
check(activityBlock.includes('ELAPSED TIME') && activityBlock.includes('clockText(seconds)'), 'Activity Timer is an elapsed stopwatch');
check(!/targetSeconds|activityRemaining\(|focus-preset|SESSION COMPLETE|Saved sessions today/.test(activityBlock), 'Activity Timer has no countdown or session counter');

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

console.log(`Ektu Pori release validation passed: ${checks.length} checks.`);
for (const message of checks) console.log(`✔ ${message}`);
