// Parser checks for Bulk MCQ import. Run: node scripts/test-mcq-parser.mjs
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const pick = name => html.match(new RegExp(`function ${name}\\([\\s\\S]*?\\n(?=function |async function )`))[0];
let n = 0;
const context = { document: { addEventListener() {} }, renderPage() {}, importQuestionText() {}, id: () => String(++n) };
context.window = context;
vm.createContext(context);
vm.runInContext(pick('parseDelimited') + pick('norm') + readFileSync('mcq-easy.js', 'utf8'), context);
const parse = text => context.ektuMcq.parse(text);
const answers = text => parse(text).items.map(q => (q.errors.length ? '!' : q.answer)).join('');
let count = 0;
const test = (name, fn) => { fn(); count += 1; console.log('✔ ' + name); };
const opts = 'ক) শাপলা\nখ) গোলাপ\nগ) জবা\nঘ) বেলি\n';

test('standard Bangla block with tags', () => {
  const [q] = parse(`প্রশ্ন: জাতীয় ফুল?\n${opts}সঠিক উত্তর: ক\nব্যাখ্যা: কারণ আছে।\nবিষয়: বাংলাদেশ\nটপিক: প্রতীক`).items;
  assert.equal(q.answer, 'A'); assert.equal(q.subject, 'বাংলাদেশ'); assert.equal(q.topic, 'প্রতীক'); assert.equal(q.explanation, 'কারণ আছে।');
});
test('decomposed য় in tag names', () => assert.equal(parse(`১. ক?\n${opts}উত্তর: ক\nবিষ\u09af\u09bc: বাংলা`).items[0].subject, 'বাংলা'));
test('answer written as letter plus text', () => {
  assert.equal(answers(`১. ফুল?\n${opts}উত্তর: খ) গোলাপ`), 'B');
  assert.equal(answers(`1. Capital?\nA. Paris\nB. Rome\nC. Dhaka\nD. Delhi\nAnswer: Dhaka`), 'C');
  assert.equal(answers(`1. Capital?\nA. Paris\nB. Rome\nC. Dhaka\nD. Delhi\nAns: C. Dhaka`), 'C');
});
test('visarga used as colon', () => assert.equal(answers(`১। ফুল?\n${opts}উত্তরঃ গ`), 'C'));
test('letter and text that disagree are rejected', () => assert.equal(answers(`১. ফুল?\n${opts}উত্তর: ক) গোলাপ`), '!'));
test('several answers are rejected', () => { assert.equal(answers(`১. ফুল?\n${opts}উত্তর: ক ও গ`), '!'); assert.equal(answers(`১. ফুল?\n${opts}উত্তর: ক, গ`), '!'); });
test('digit answer that is also an option text is rejected', () => assert.equal(answers('১. ২+১?\nক) ১\nখ) ৩\nগ) ২\nঘ) ৪\nউত্তর: ৩'), '!'));
test('options on one line, question on same line', () => {
  const { items } = parse('১. জাতীয় ফুল কোনটি? ক) শাপলা খ) গোলাপ গ) জবা ঘ) বেলি উত্তর: ক\n2. Pick one\n(a) x (b) y (c) z (d) w\nAns: d');
  assert.deepEqual([...items.map(q => q.answer)], ['A', 'D']); assert.equal(items[0].question, 'জাতীয় ফুল কোনটি?'); assert.equal(items[0].d, 'বেলি'); assert.equal(items[1].b, 'y');
});
test('answer key at the end', () => assert.equal(answers(`১. এক?\n${opts}\n২. দুই?\n${opts}\n৩. তিন?\n${opts}\nউত্তরমালা:\n১. ক  ২. গ\n৩. ঘ`), 'ACD'));
test('answer key with missing number leaves an error', () => assert.equal(answers(`1. x?\n${opts}2. y?\n${opts}Answer key: 1-a`), 'A!'));
test('answer keys per section', () => assert.equal(answers(`১. এক?\n${opts}উত্তরমালা: ১.ক\n১. দুই?\n${opts}উত্তরমালা: ১.খ`), 'AB'));
test('tick marks', () => assert.equal(answers('১. ফুল?\nক) শাপলা ✓\nখ) গোলাপ\nগ) জবা\nঘ) বেলি\n২. ফুল?\nক) শাপলা\n✅ খ) গোলাপ\nগ) জবা\nঘ) বেলি'), 'AB'));
test('missing option and missing answer are reported, not dropped', () => {
  const { items } = parse(`১. এক?\nক) a\nখ) b\nউত্তর: ক\n\n২. দুই?\n${opts}`);
  assert.equal(items.length, 2); assert.ok(items.every(q => q.errors.length)); assert.equal(items[1].onlyAnswerMissing, true); assert.equal(items[1].line, 6);
});
test('unnumbered questions separated by blank lines', () => assert.equal(answers(`ফুল কোনটি?\n${opts}উত্তর: ক\n\nফল কোনটি?\n${opts}উত্তর: ঘ`), 'AD'));
test('উত্তর at the start of a question is not an answer line', () => {
  const [q] = parse(`১. মানচিত্রে দেখো\nউত্তর আমেরিকার দেশ কোনটি?\n${opts}উত্তর: ক`).items;
  assert.equal(q.question, 'মানচিত্রে দেখো উত্তর আমেরিকার দেশ কোনটি?');
});
test('section defaults and own tags', () => {
  const { items } = parse(`# ফোল্ডার: বাংলা/ব্যাকরণ\n# বিষয়: বাংলা\n১. এক?\n${opts}উত্তর: ক\n২. দুই?\n${opts}উত্তর: খ\nবিষয়: ইংরেজি`);
  assert.equal(items[0].folder, 'বাংলা/ব্যাকরণ'); assert.equal(items[0].subject, 'বাংলা'); assert.equal(items[1].subject, 'ইংরেজি');
});
test('markdown output', () => assert.equal(answers('**1. Which?**\n- A) x\n- B) y\n- C) z\n- D) w\n\n**Answer:** B'), 'B'));
test('abbreviations inside options', () => { const [q] = parse('1. Who?\nA. B. C. Roy\nB. S. K. De\nC. x\nD. y\nAnswer: B').items; assert.equal(q.answer, 'B'); assert.equal(q.a, 'B. C. Roy'); });
test('CSV, TSV and markdown tables', () => {
  assert.equal(answers('question,option_a,option_b,option_c,option_d,answer,folder\n"x, y?",1a,2a,3a,4a,2,F\nz?,p,q,r,s,r,'), 'BC');
  assert.equal(answers('z?\tp\tq\tr\ts\tC'), 'C');
  assert.equal(answers('| question | option_a | option_b | option_c | option_d | answer |\n|---|---|---|---|---|---|\n| z? | p | q | r | s | d |'), 'D');
});
test('CSV rows with problems are reported', () => assert.equal(answers('question,option_a,option_b,option_c,option_d,answer\nz?,p,q,r,s,\nz?,p,q,r,s,A'), '!A'));
test('duplicate identity includes options', () => {
  const [a, b, c] = parse('1. শুদ্ধ?\nA) p\nB) q\nC) r\nD) s\nAns: A\n2. শুদ্ধ?\nA) t\nB) q\nC) r\nD) s\nAns: A\n3. শুদ্ধ\nA) s\nB) r\nC) q\nD) p\nAns: D').items.map(context.ektuMcq.key);
  assert.notEqual(a, b); assert.equal(a, c);
});
test('2000 questions parse quickly', () => {
  const big = Array.from({ length: 2000 }, (_, i) => `${i + 1}. প্রশ্ন ${i}?\n${opts}উত্তর: ক`).join('\n'), t = Date.now();
  assert.equal(parse(big).items.filter(q => !q.errors.length).length, 2000); assert.ok(Date.now() - t < 3000);
});
console.log(`MCQ parser: ${count} tests passed.`);
