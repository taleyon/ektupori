// Written exam preparation: what each BCS written paper asks for, how to write each kind of answer,
// practice prompts, a timer set from the marks, and a self-check after writing. Answers are kept in
// the settings record "writtenPractice", so they go to the cloud backup with everything else.
(function () {
  'use strict';
  const isEn = () => window.ektuporiPreferences?.language === 'en';
  const L = (bn, en) => isEn() ? en : bn;
  const num = v => isEn() ? String(v) : String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const REC = 'writtenPractice', KEEP = 120;

  // Self-check lists, shared by parts that are written the same way.
  const CHECK = {
    essay: [['ভূমিকায় বিষয়টি কেন গুরুত্বপূর্ণ তা বলেছি', 'The opening says why the topic matters'], ['৫–৮টি উপশিরোনাম দিয়ে ভাগ করেছি', 'Split into 5–8 subheadings'], ['অন্তত ৩টি তথ্য, সাল বা পরিসংখ্যান দিয়েছি', 'Gave at least 3 facts, dates or figures'], ['একটি উদ্ধৃতি বা উদাহরণ আছে', 'Included a quotation or example'], ['সমস্যার পাশাপাশি সমাধান বা সুপারিশ লিখেছি', 'Gave solutions or recommendations, not just problems'], ['উপসংহার ভূমিকার সঙ্গে মিলেছে', 'The conclusion ties back to the opening'], ['বানান ও বাক্য একবার দেখে নিয়েছি', 'Read it once for spelling and grammar']],
    short: [['প্রশ্নের প্রতিটি অংশের উত্তর দিয়েছি', 'Answered every part of the question'], ['সংজ্ঞা বা মূল কথা প্রথম লাইনেই আছে', 'The definition or main point is in the first line'], ['নম্বর অনুযায়ী দৈর্ঘ্য ঠিক রেখেছি', 'Kept the length in line with the marks'], ['উদাহরণ, সাল বা তথ্য দিয়েছি', 'Gave an example, date or fact'], ['দরকার হলে চিত্র বা ছক দিয়েছি', 'Added a diagram or table where useful']],
    letter: [['ঠিকানা, তারিখ ও বিষয় লিখেছি', 'Wrote the address, date and subject line'], ['সম্বোধন ও সমাপ্তি নিয়ম মেনে হয়েছে', 'Salutation and closing follow the format'], ['সমস্যাটি স্পষ্ট করে বলেছি', 'Stated the problem clearly'], ['কী করা দরকার তা নির্দিষ্ট করে চেয়েছি', 'Asked for a specific action'], ['ভাষা ভদ্র ও সংক্ষিপ্ত', 'The tone is polite and brief']],
    dialogue: [['চরিত্রের নাম ও প্রেক্ষাপট শুরুতে দিয়েছি', 'Named the speakers and set the scene'], ['দুই পক্ষের যুক্তি আছে', 'Both sides make their case'], ['প্রতিটি সংলাপ ছোট ও স্বাভাবিক', 'Each line is short and natural'], ['শেষে একটি সিদ্ধান্ত বা শিক্ষা আছে', 'It ends with a decision or lesson']],
    review: [['লেখক, প্রকাশকাল ও ধরন বলেছি', 'Gave the author, year and genre'], ['কাহিনি সংক্ষেপে বলেছি, পুরোটা নয়', 'Summarised the story briefly, not in full'], ['মূল চরিত্র ও বিষয়বস্তু বিশ্লেষণ করেছি', 'Analysed the main characters and themes'], ['ভাষা ও শৈলী নিয়ে বলেছি', 'Commented on language and style'], ['নিজের মূল্যায়ন দিয়েছি', 'Gave my own judgement']],
    amplify: [['মূল ভাবটি প্রথম অনুচ্ছেদে বলেছি', 'Stated the core idea first'], ['উদাহরণ বা দৃষ্টান্ত দিয়েছি', 'Gave an example'], ['উল্টো দিক বা ব্যতিক্রম দেখিয়েছি', 'Showed the other side or an exception'], ['শেষে শিক্ষাটি বলেছি', 'Ended with the lesson'], ['১৫০–২০০ শব্দের মধ্যে রেখেছি', 'Kept it within 150–200 words']],
    summary: [['মূল ভাব এক-তৃতীয়াংশের মধ্যে এনেছি', 'Cut it to about a third'], ['নিজের ভাষায় লিখেছি, বাক্য তুলে দিইনি', 'Used my own words, no copied sentences'], ['উদাহরণ ও বাড়তি কথা বাদ দিয়েছি', 'Left out examples and extras'], ['একটি অনুচ্ছেদে লিখেছি', 'Wrote it as one paragraph']],
    note: [['সংজ্ঞা বা পরিচয় দিয়ে শুরু করেছি', 'Began with what it is'], ['প্রতিষ্ঠার সাল, সদর দপ্তর, সদস্য বা মূল তথ্য দিয়েছি', 'Gave the founding year, headquarters, members or key facts'], ['সাম্প্রতিক ঘটনা বা গুরুত্ব বলেছি', 'Said why it matters now'], ['বাংলাদেশের সঙ্গে সম্পর্ক থাকলে লিখেছি', 'Linked it to Bangladesh where possible']],
    solve: [['সমস্যাটি নিজের ভাষায় আবার বলেছি', 'Restated the problem in my own words'], ['জড়িত পক্ষগুলো চিহ্নিত করেছি', 'Named the parties involved'], ['অন্তত দুটি বিকল্প তুলনা করেছি', 'Compared at least two options'], ['একটি বাস্তবসম্মত সুপারিশ দিয়েছি', 'Gave one practical recommendation'], ['আন্তর্জাতিক আইন বা চুক্তির উল্লেখ আছে', 'Referred to international law or a treaty']]
  };

  // Papers, from world/bcs-syllabus.json, with time per paper. Prompts are practice questions in the style of
  // the written exam, not copies of past papers.
  const PAPERS = [
    { id: 'bn', n: ['বাংলা', 'Bangla'], m: 200, hrs: 4, parts: [
      { id: 'essay', n: ['রচনা', 'Essay'], m: 40, c: 'essay', tip: ['৪০ নম্বরের রচনায় ৫০–৫৫ মিনিট রাখো। আগে ২ মিনিটে উপশিরোনামগুলো খসড়া করো। প্রতিটি উপশিরোনামের নিচে একটি করে তথ্য বা পরিসংখ্যান রাখার চেষ্টা করো।', 'Give a 40-mark essay 50–55 minutes. Spend 2 minutes outlining subheadings first, and try to put one fact or figure under each.'], p: [
        ['বাংলাদেশের নীল অর্থনীতি: সম্ভাবনা ও চ্যালেঞ্জ'], ['চতুর্থ শিল্পবিপ্লব ও বাংলাদেশের তরুণ সমাজ'], ['জলবায়ু পরিবর্তন ও বাংলাদেশের খাদ্য নিরাপত্তা'], ['স্বল্পোন্নত দেশ থেকে উত্তরণ: বাংলাদেশের সুযোগ ও ঝুঁকি'], ['নারীর ক্ষমতায়ন ও টেকসই উন্নয়ন'], ['মাদকাসক্তি প্রতিরোধে পরিবার ও সমাজের ভূমিকা'], ['বাংলাদেশের শিক্ষাব্যবস্থা: মান উন্নয়নের পথ'], ['কৃত্রিম বুদ্ধিমত্তা ও কর্মসংস্থানের ভবিষ্যৎ'], ['নগরায়ণ ও ঢাকার বাসযোগ্যতা'], ['বাংলাদেশের পর্যটনশিল্প: সম্ভাবনা ও করণীয়']] },
      { id: 'amplify', n: ['ভাবসম্প্রসারণ', 'Amplification'], m: 20, c: 'amplify', tip: ['মূল ভাব, ব্যাখ্যা, উদাহরণ, শিক্ষা: এই চার ধাপে লেখো। কবিতার লাইন হলে রূপকটি আগে ভেঙে নাও।', 'Write in four steps: core idea, explanation, example, lesson. If it is a line of verse, unpack the image first.'], p: [
        ['কীর্তিমানের মৃত্যু নেই।'], ['পরিশ্রম সৌভাগ্যের প্রসূতি।'], ['দুর্জন বিদ্বান হইলেও পরিত্যাজ্য।'], ['চকচক করলেই সোনা হয় না।'], ['শিক্ষাই জাতির মেরুদণ্ড।'], ['ভোগে নয়, ত্যাগেই প্রকৃত সুখ।'], ['অতি লোভে তাঁতি নষ্ট।'], ['সময় ও স্রোত কারও জন্য অপেক্ষা করে না।']] },
      { id: 'summary', n: ['সারমর্ম ও সারাংশ', 'Summary'], m: 20, c: 'summary', tip: ['মূল লেখার এক-তৃতীয়াংশে আনো। প্রতিটি বাক্যের মূল কথা খাতায় দাগ দিয়ে তারপর নিজের ভাষায় জোড়া দাও।', 'Cut the passage to a third. Mark the key point of each sentence, then join them in your own words.'], p: [
        ['আজকের পত্রিকার সম্পাদকীয় থেকে একটি অনুচ্ছেদ বেছে নিয়ে তার সারাংশ লেখো।'], ['পাঠ্যবইয়ের যেকোনো একটি প্রবন্ধের প্রথম অনুচ্ছেদের সারাংশ লেখো।']] },
      { id: 'lit', n: ['ভাষা ও সাহিত্যের প্রশ্ন', 'Language and literature questions'], m: 30, each: 5, c: 'short', tip: ['প্রতিটি ৫ নম্বরের প্রশ্নে ৬–৭ মিনিট। লেখক, গ্রন্থ ও সাল নির্ভুল লেখাই এখানে নম্বর আনে।', 'About 6–7 minutes for each 5-mark question. Correct names, books and dates are what earn the marks here.'], p: [
        ['চর্যাপদের সাহিত্যমূল্য আলোচনা করো।'], ['মধ্যযুগের মঙ্গলকাব্যের বৈশিষ্ট্য লেখো।'], ['বাংলা গদ্যের বিকাশে ফোর্ট উইলিয়াম কলেজের ভূমিকা কী?'], ['রবীন্দ্রনাথের ছোটগল্পের বৈশিষ্ট্য আলোচনা করো।'], ['কাজী নজরুল ইসলামকে কেন বিদ্রোহী কবি বলা হয়?'], ['বাংলা ভাষার উদ্ভব ও বিকাশ সংক্ষেপে লেখো।'], ['সমাস কাকে বলে? উদাহরণসহ বহুব্রীহি ও তৎপুরুষ সমাসের পার্থক্য দেখাও।'], ['মুক্তিযুদ্ধভিত্তিক বাংলা উপন্যাসের ধারা আলোচনা করো।']] },
      { id: 'letter', n: ['পত্রলিখন', 'Letter'], m: 15, c: 'letter', tip: ['আবেদনপত্রে বিষয়-লাইন অবশ্যই দাও। খামের ঠিকানা লিখতে ভুলো না।', 'Always give an application a subject line, and do not forget the envelope address.'], p: [
        ['তোমার এলাকার জলাবদ্ধতা দূর করার আবেদন জানিয়ে পৌরসভার মেয়রের কাছে একটি পত্র লেখো।'], ['সড়ক দুর্ঘটনা রোধে করণীয় বিষয়ে একটি জাতীয় দৈনিকে প্রকাশের জন্য চিঠি লেখো।'], ['গ্রামে একটি পাঠাগার স্থাপনের অনুমতি চেয়ে উপজেলা নির্বাহী কর্মকর্তার কাছে আবেদনপত্র লেখো।']] },
      { id: 'dialogue', n: ['কাল্পনিক সংলাপ', 'Dialogue'], m: 15, c: 'dialogue', tip: ['১২–১৬টি সংলাপ যথেষ্ট। প্রতিটি সংলাপে একটি নতুন যুক্তি বা তথ্য আনো।', '12–16 lines are enough. Each line should add a new point or fact.'], p: [
        ['মোবাইল ফোনের ভালো-মন্দ নিয়ে দুই বন্ধুর সংলাপ'], ['দ্রব্যমূল্য বৃদ্ধি নিয়ে ক্রেতা ও বিক্রেতার সংলাপ'], ['বিসিএস প্রস্তুতি নিয়ে শিক্ষক ও ছাত্রের সংলাপ'], ['প্লাস্টিক দূষণ নিয়ে মা ও মেয়ের সংলাপ']] },
      { id: 'review', n: ['গ্রন্থ-সমালোচনা', 'Book review'], m: 15, c: 'review', tip: ['পরিচিতি, কাহিনি-সংক্ষেপ, চরিত্র, ভাষা, মূল্যায়ন: এই পাঁচ অংশ রাখো।', 'Keep five parts: introduction, brief plot, characters, language, judgement.'], p: [
        ['পদ্মানদীর মাঝি (মানিক বন্দ্যোপাধ্যায়)'], ['লালসালু (সৈয়দ ওয়ালীউল্লাহ)'], ['হাজার বছর ধরে (জহির রায়হান)'], ['সংশপ্তক (শহীদুল্লা কায়সার)'], ['কবর (মুনীর চৌধুরী)'], ['আগুনের পরশমণি (হুমায়ূন আহমেদ)']] },
      { id: 'translate', n: ['অনুবাদ', 'Translation'], m: 15, c: 'summary', link: 'translate', tip: ['অনুবাদের অনুশীলনের জন্য আলাদা পাতা আছে। সেখানে মূল লেখা, তোমার অনুবাদ ও নমুনা পাশাপাশি দেখা যায়।', 'Translation has its own practice page, with the source, your version and a model side by side.'], p: [] }
    ] },
    { id: 'en', n: ['ইংরেজি', 'English'], m: 200, hrs: 4, parts: [
      { id: 'essay', n: ['Essay', 'Essay'], m: 50, c: 'essay', tip: ['৫০ নম্বরের essay-তে প্রায় ৬০ মিনিট। Introduction-এ thesis এক বাক্যে বলো; প্রতিটি paragraph একটি idea নিয়ে।', 'About 60 minutes for a 50-mark essay. State your thesis in one sentence in the introduction; give each paragraph one idea.'], en: true, p: [
        ['The role of youth in building a knowledge-based society'], ['Climate change and the future of Bangladesh'], ['Artificial intelligence: blessing or threat?'], ['Women’s empowerment and economic growth in Bangladesh'], ['The blue economy and Bangladesh'], ['Road safety in Bangladesh: problems and solutions'], ['The importance of reading in the digital age'], ['Good governance and development']] },
      { id: 'letter', n: ['Letter to the editor', 'Letter to the editor'], m: 20, c: 'letter', en: true, tip: ['Format: To, The Editor… Subject… Sir, … তারপর মূল চিঠি (শিরোনামসহ), শেষে Yours faithfully ও নাম-ঠিকানা।', 'Format: To the Editor, subject line, “Sir,” a short request to publish, then the letter with its own heading, ending “Yours faithfully” with name and address.'], p: [
        ['Write a letter to the editor of a national daily about the rise in road accidents.'], ['Write a letter to the editor about the price hike of essential goods.'], ['Write a letter to the editor about air pollution in Dhaka.'], ['Write a letter to the editor on the need for more public libraries.']] },
      { id: 'summary', n: ['Summary and comprehension', 'Summary and comprehension'], m: 80, each: 20, c: 'summary', en: true, tip: ['Reading comprehension ৬০ ও summary ২০। প্রশ্ন আগে পড়ো, তারপর passage; উত্তর নিজের ভাষায়।', 'Comprehension 60 and summary 20. Read the questions first, then the passage, and answer in your own words.'], p: [
        ['Take an editorial from today’s English newspaper and write a summary of about a third of its length.'], ['Take an editorial from today’s English newspaper and write five questions on it, then answer them.']] },
      { id: 'translate', n: ['Translation', 'Translation'], m: 50, c: 'summary', link: 'translate', en: true, tip: ['বাংলা থেকে ইংরেজি ২৫ ও ইংরেজি থেকে বাংলা ২৫। অনুবাদ পাতায় অনুশীলন করো।', 'Bangla to English 25 and English to Bangla 25. Practise on the translation page.'], p: [] }
    ] },
    { id: 'bd', n: ['বাংলাদেশ বিষয়াবলি', 'Bangladesh affairs'], m: 200, hrs: 4, parts: [
      { id: 'analytic', n: ['বিশ্লেষণমূলক প্রশ্ন', 'Analytical questions'], m: 200, each: 20, c: 'short', tip: ['প্রতি ১০ নম্বরে প্রায় ১২ মিনিট। সংবিধানের অনুচ্ছেদ নম্বর, সাল ও সরকারি পরিসংখ্যান দিলে নম্বর বাড়ে। মানচিত্র বা ছক আঁকতে পারলে আরও ভালো।', 'About 12 minutes per 10 marks. Article numbers, years and official figures lift the marks; a map or table helps further.'], p: [
        ['বাংলাদেশের সংবিধানের মূলনীতিগুলো আলোচনা করো।', 'Discuss the fundamental principles of the Constitution of Bangladesh.'], ['বাংলাদেশের অর্থনীতিতে রেমিট্যান্সের ভূমিকা বিশ্লেষণ করো।', 'Analyse the role of remittances in the economy of Bangladesh.'], ['মুক্তিযুদ্ধে মুজিবনগর সরকারের ভূমিকা আলোচনা করো।', 'Discuss the role of the Mujibnagar government in the Liberation War.'], ['রোহিঙ্গা সংকট ও বাংলাদেশের পররাষ্ট্রনীতি', 'The Rohingya crisis and Bangladesh’s foreign policy'], ['বাংলাদেশের দুর্যোগ ব্যবস্থাপনার কাঠামো ও সাফল্য', 'The structure and record of disaster management in Bangladesh'], ['বাংলাদেশের স্থানীয় সরকার ব্যবস্থার কাঠামো লেখো।', 'Describe the structure of local government in Bangladesh.'], ['পদ্মা সেতুর অর্থনৈতিক ও সামাজিক প্রভাব', 'The economic and social effects of the Padma Bridge'], ['বাংলাদেশের তৈরি পোশাকশিল্প: চ্যালেঞ্জ ও সম্ভাবনা', 'The garment industry of Bangladesh: challenges and prospects'], ['ভাষা আন্দোলন থেকে মুক্তিযুদ্ধ: জাতীয়তাবাদের বিকাশ', 'From the Language Movement to the Liberation War: the growth of nationalism'], ['বাংলাদেশের জ্বালানি নিরাপত্তা ও নবায়নযোগ্য শক্তি', 'Energy security and renewable energy in Bangladesh']] }
    ] },
    { id: 'intl', n: ['আন্তর্জাতিক বিষয়াবলি', 'International affairs'], m: 100, hrs: 3, parts: [
      { id: 'notes', n: ['সংক্ষিপ্ত টীকা', 'Short notes'], m: 40, each: 5, c: 'note', tip: ['প্রতিটি টীকা ৫ নম্বর, ৭–৮ মিনিট। পূর্ণরূপ, প্রতিষ্ঠা, সদর দপ্তর, সদস্য, সাম্প্রতিক ঘটনা: এই ক্রমে লেখো।', 'Each note is 5 marks, 7–8 minutes. Write the full name, founding, headquarters, members, then recent news.'], p: [
        ['BRICS'], ['G20'], ['BIMSTEC'], ['IORA'], ['বিশ্ব বাণিজ্য সংস্থা (WTO)', 'World Trade Organization (WTO)'], ['জাতিসংঘ নিরাপত্তা পরিষদ', 'UN Security Council'], ['Quad', 'Quad'], ['প্যারিস জলবায়ু চুক্তি', 'Paris Climate Agreement']] },
      { id: 'analytic', n: ['বিশ্লেষণমূলক প্রশ্ন', 'Analytical questions'], m: 45, each: 15, c: 'short', tip: ['তত্ত্ব বা ধারণা (যেমন ভূরাজনীতি, বিশ্বায়ন) দিয়ে শুরু করে বাস্তব উদাহরণে যাও।', 'Start from a concept such as geopolitics or globalisation, then move to real examples.'], p: [
        ['ভারত মহাসাগরে বৃহৎ শক্তিগুলোর ভূরাজনৈতিক প্রতিযোগিতা ও বাংলাদেশ', 'Great-power rivalry in the Indian Ocean and Bangladesh'], ['জলবায়ু অর্থায়ন ও উন্নয়নশীল দেশের দাবি', 'Climate finance and the demands of developing countries'], ['বিশ্বায়নের সুফল ও কুফল', 'The gains and costs of globalisation'], ['জাতিসংঘ শান্তিরক্ষা মিশনে বাংলাদেশের অবদান', 'Bangladesh’s contribution to UN peacekeeping'], ['আঞ্চলিক সহযোগিতায় সার্কের সীমাবদ্ধতা', 'The limits of SAARC in regional cooperation']] },
      { id: 'solve', n: ['সমস্যা সমাধান', 'Problem-solving'], m: 15, c: 'solve', tip: ['এটি একটি পরিস্থিতি দেয়, তুমি নীতিনির্ধারকের জায়গা থেকে সমাধান লেখো।', 'You are given a situation; write the answer as a policymaker would.'], p: [
        ['ধরো, তুমি পররাষ্ট্র মন্ত্রণালয়ের কর্মকর্তা। অভিন্ন নদীর পানি বণ্টন নিয়ে প্রতিবেশী দেশের সঙ্গে আলোচনায় তোমার কৌশল কী হবে?', 'You are a foreign ministry officer. What would your strategy be in talks with a neighbour on sharing a common river?'], ['সমুদ্রসীমা নিয়ে দুটি দেশের বিরোধ মেটাতে কোন কোন আন্তর্জাতিক উপায় আছে? বাংলাদেশের অভিজ্ঞতা থেকে বলো।', 'What international routes exist to settle a maritime boundary dispute? Draw on Bangladesh’s experience.']] }
    ] },
    { id: 'math', n: ['গাণিতিক যুক্তি ও মানসিক দক্ষতা', 'Maths and mental ability'], m: 100, hrs: 3, parts: [
      { id: 'math', n: ['গাণিতিক যুক্তি ও মানসিক দক্ষতা', 'Maths and mental ability'], m: 100, c: 'short', link: 'math', tip: ['লিখিত পরীক্ষায় প্রতিটি ধাপ দেখাতে হয়; শুধু উত্তরে পুরো নম্বর আসে না। গণিত পাতার “ধাপে ধাপে” অংশ দেখে লেখার ধরন অনুশীলন করো।', 'In the written exam every step must be shown; the answer alone does not earn full marks. Use the step-by-step working on the maths page as a model.'], p: [] }
    ] },
    { id: 'sci', n: ['সাধারণ বিজ্ঞান ও প্রযুক্তি', 'General science and technology'], m: 100, hrs: 3, parts: [
      { id: 'sci', n: ['বিজ্ঞান, কম্পিউটার ও ইলেকট্রনিক্স', 'Science, computers and electronics'], m: 100, each: 10, c: 'short', tip: ['চিত্র আঁকলে নম্বর বাড়ে: চোখ, হৃৎপিণ্ড, ডায়োড, লজিক গেট। সংজ্ঞা দিয়ে শুরু করো।', 'Diagrams earn marks: the eye, the heart, a diode, logic gates. Begin with a definition.'], p: [
        ['গ্রিনহাউস প্রভাব কী? বাংলাদেশের ওপর এর প্রভাব লেখো।', 'What is the greenhouse effect? How does it affect Bangladesh?'], ['ভূমিকম্পের কারণ কী? বাংলাদেশ কেন ঝুঁকিতে আছে?', 'What causes earthquakes, and why is Bangladesh at risk?'], ['টিকা কীভাবে রোগ প্রতিরোধ করে?', 'How does a vaccine prevent disease?'], ['অর্ধপরিবাহী কী? p-n জংশন ডায়োড কীভাবে কাজ করে?', 'What is a semiconductor? How does a p-n junction diode work?'], ['ক্লাউড কম্পিউটিং কী? এর সুবিধা ও ঝুঁকি লেখো।', 'What is cloud computing? Give its benefits and risks.'], ['কম্পিউটার ভাইরাস ও ম্যালওয়্যার থেকে বাঁচার উপায়', 'How to stay safe from computer viruses and malware'], ['AND, OR ও NOT গেটের সত্যক সারণি আঁকো।', 'Draw the truth tables of the AND, OR and NOT gates.'], ['খাদ্যে ভেজাল শনাক্তের সহজ উপায় ও এর স্বাস্থ্যঝুঁকি', 'Simple ways to spot food adulteration, and its health risks']] }
    ] }
  ];
  const paper = id => PAPERS.find(p => p.id === id);
  // Minutes for one answer: the paper's minutes per mark × the marks one question carries.
  const minsFor = (pp, part) => Math.max(5, Math.round(pp.hrs * 60 / pp.m * (part.each || part.m)));

  let P = null;
  async function progress() { if (!P) { await refreshStores(['settings']); P = allSettings.find(x => x.id === REC) || { id: REC, answers: [], draft: null }; P.answers ||= []; } return P; }
  const save = () => put('settings', P);

  // ---------- page ----------
  const S = { paper: 'bn', write: null, view: null };
  let tick = 0;
  const here = () => currentPage === 'written';
  const prompt = (part, i) => { const x = part.p[i]; return part.en ? x[0] : L(x[0], x[1] || x[0]); };
  const clock = s => { const m = Math.floor(Math.abs(s) / 60), r = Math.abs(s) % 60; return num(`${s < 0 ? '−' : ''}${m}:${String(r).padStart(2, '0')}`); };
  const words = t => (t.trim().match(/\S+/g) || []).length;

  function list() {
    return `<h2>${L('পত্র', 'Papers')}</h2><div>${PAPERS.map(p => `<button type="button" data-wr="paper" data-v="${p.id}" aria-current="${!S.write && !S.view && S.paper === p.id}"><span>${L(...p.n)}</span><i>${num(p.m)}</i></button>`).join('')}</div>
      <h2>${L('আমার লেখা', 'My answers')}</h2><div><button type="button" data-wr="mine" aria-current="${S.view === 'mine'}"><span>${L('জমা রাখা উত্তর', 'Saved answers')}</span><i>${num(P.answers.length)}</i></button></div>`;
  }
  function paperView() {
    const pp = paper(S.paper);
    return `<header class="tp-head"><h1>${L(...pp.n)}</h1><p>${L(`${num(pp.m)} নম্বর, ${num(pp.hrs)} ঘণ্টা। গড়ে প্রতি নম্বরে ${num(Math.round(pp.hrs * 60 / pp.m * 10) / 10)} মিনিট।`, `${pp.m} marks in ${pp.hrs} hours: about ${Math.round(pp.hrs * 60 / pp.m * 10) / 10} minutes a mark.`)}</p></header>
      ${pp.parts.map(part => `<section class="wd-sheet wr-part"><div class="wr-ph"><h2>${L(...part.n)}</h2><span>${part.each ? L(`মোট ${num(part.m)} নম্বর · প্রতিটি প্রশ্ন ${num(part.each)} নম্বর, প্রায় ${num(minsFor(pp, part))} মিনিট`, `${part.m} marks in all · ${part.each} marks a question, about ${minsFor(pp, part)} min`) : L(`${num(part.m)} নম্বর · প্রায় ${num(minsFor(pp, part))} মিনিট`, `${part.m} marks · about ${minsFor(pp, part)} min`)}</span></div><p>${L(...part.tip)}</p>
        ${part.link ? `<button class="btn btn-outline" type="button" data-wr="go" data-v="${part.link}">${part.link === 'math' ? L('গণিত অনুশীলনে যাও', 'Go to maths practice') : L('অনুবাদ অনুশীলনে যাও', 'Go to translation practice')}</button>` : ''}
        ${part.p.length ? `<details><summary>${L(`অনুশীলনের প্রশ্ন (${num(part.p.length)}টি)`, `Practice questions (${part.p.length})`)}</summary><ol class="wr-prompts">${part.p.map((_, i) => { const n = P.answers.filter(a => a.paper === pp.id && a.part === part.id && a.i === i).length; return `<li><span ${part.en ? 'lang="en"' : ''}>${h(prompt(part, i))}</span><button class="btn btn-outline" type="button" data-wr="start" data-v="${part.id}:${i}">${n ? L(`আবার লেখো (${num(n)})`, `Write again (${n})`) : L('লিখতে শুরু করো', 'Start writing')}</button></li>`; }).join('')}</ol></details>` : ''}
        <h3>${L('লেখার পর মিলিয়ে নাও', 'Check after writing')}</h3><ul class="wr-check">${CHECK[part.c].map(c => `<li>${L(...c)}</li>`).join('')}</ul></section>`).join('')}`;
  }
  function writeView() {
    const w = S.write, pp = paper(w.paper), part = pp.parts.find(x => x.id === w.part), target = minsFor(pp, part) * 60, used = Math.round((w.secs * 1000 + (w.run ? Date.now() - w.run : 0)) / 1000), left = target - used;
    if (w.stage === 'check') return `<header class="tp-head"><button class="tp-back" type="button" data-wr="paper" data-v="${pp.id}">${L(...pp.n)}</button><h1>${L('মিলিয়ে নাও', 'Check your answer')}</h1></header>
      <section class="wd-sheet"><p class="wr-q">${h(prompt(part, w.i))}</p><p>${L(`সময় লেগেছে ${clock(used)} (লক্ষ্য ${num(minsFor(pp, part))} মিনিট)${w.paperMode ? '' : `, ${num(words(w.text))} শব্দ`}।`, `Time taken ${clock(used)} (target ${minsFor(pp, part)} min)${w.paperMode ? '' : `, ${words(w.text)} words`}.`)}</p>
      <fieldset class="wr-ticks"><legend>${L('যেগুলো করেছ সেগুলোতে টিক দাও', 'Tick what you did')}</legend>${CHECK[part.c].map((c, i) => `<label><input type="checkbox" data-wr-tick="${i}" ${w.ticks?.[i] ? 'checked' : ''}><span>${L(...c)}</span></label>`).join('')}</fieldset>
      <div class="mt-go"><button class="btn btn-primary" type="button" data-wr="keep">${L('জমা রাখো', 'Save')}</button><button class="btn btn-outline" type="button" data-wr="back">${L('আবার লেখায় ফেরো', 'Back to writing')}</button></div></section>`;
    return `<header class="tp-head"><button class="tp-back" type="button" data-wr="paper" data-v="${pp.id}">${L(...pp.n)}</button><h1>${L(...part.n)}</h1></header>
      <section class="wd-sheet wr-write"><p class="wr-q" ${part.en ? 'lang="en"' : ''}>${h(prompt(part, w.i))}</p>
        <div class="wr-bar"><b id="wrClock" class="${left < 0 ? 'over' : ''}" aria-live="off">${clock(left)}</b><span>${left < 0 ? L('সময় শেষ, তবু লিখে শেষ করো', 'Time is up; finish anyway') : L('বাকি সময়', 'Time left')}</span><button class="btn btn-outline" type="button" data-wr="pause">${w.run ? L('থামাও', 'Pause') : used ? L('আবার চালাও', 'Resume') : L('সময় শুরু করো', 'Start the clock')}</button>
        <label class="wr-mode"><input type="checkbox" data-wr-paper ${w.paperMode ? 'checked' : ''}> ${L('খাতায় লিখছি', 'I am writing on paper')}</label></div>
        ${w.paperMode ? `<p class="wr-paper">${L('খাতায় লেখো, এখানে শুধু সময় চলবে। শেষ হলে নিচের বোতাম চাপো।', 'Write on paper; only the clock runs here. Press the button below when done.')}</p>` : `<textarea id="wrText" ${part.en ? 'lang="en" spellcheck="true"' : 'spellcheck="false"'} placeholder="${L('এখানে লেখো…', 'Write here…')}">${h(w.text)}</textarea><p class="wr-count" id="wrCount">${L(`${num(words(w.text))} শব্দ`, `${words(w.text)} words`)}</p>`}
        <div class="mt-go"><button class="btn btn-primary" type="button" data-wr="finish">${L('লেখা শেষ', 'Done writing')}</button><button class="btn btn-outline" type="button" data-wr="drop">${L('বাদ দাও', 'Discard')}</button></div></section>`;
  }
  function mineView() {
    if (!P.answers.length) return `<header class="tp-head"><h1>${L('জমা রাখা উত্তর', 'Saved answers')}</h1></header><div class="wd-wait"><p>${L('এখনো কোনো উত্তর জমা নেই। একটি পত্র বেছে নিয়ে অনুশীলনের প্রশ্ন থেকে লেখা শুরু করো।', 'No saved answers yet. Pick a paper and start on a practice question.')}</p></div>`;
    return `<header class="tp-head"><h1>${L('জমা রাখা উত্তর', 'Saved answers')}</h1><p>${L(`সর্বশেষ ${num(KEEP)}টি উত্তর জমা থাকে।`, `The latest ${KEEP} answers are kept.`)}</p></header><ol class="wr-mine">${P.answers.slice().reverse().map(a => { const pp = paper(a.paper), part = pp?.parts.find(x => x.id === a.part); if (!part) return ''; const got = (a.ticks || []).filter(Boolean).length, all = CHECK[part.c].length; return `<li><details><summary><b>${h(prompt(part, a.i))}</b><span>${L(...pp.n)} · ${L(...part.n)} · ${new Date(a.at).toLocaleDateString(isEn() ? 'en-GB' : 'bn-BD', { day: 'numeric', month: 'short' })} · ${clock(a.secs)} · ${L(`${num(got)}/${num(all)} মিলেছে`, `${got}/${all} ticked`)}</span></summary>${a.text ? `<div class="wr-ans" ${part.en ? 'lang="en"' : ''}>${h(a.text)}</div>` : `<p class="wr-paper">${L('খাতায় লেখা হয়েছিল।', 'Written on paper.')}</p>`}<button class="btn btn-outline" type="button" data-wr="del" data-v="${a.at}">${L('মুছে ফেলো', 'Delete')}</button></details></li>`; }).join('')}</ol>`;
  }
  function render() {
    if (!here()) return; const c = document.getElementById('content');
    if (!P) { c.innerHTML = `<div class="wd"><div class="wd-wait">${L('খুলছে…', 'Opening…')}</div></div>`; return; }
    c.innerHTML = `<div class="wd hs tp mt wr" data-preserve-language><div class="mt-top"><p>${L('লিখিত পরীক্ষায় নম্বর আসে সময়ের মধ্যে গুছিয়ে লেখা থেকে। প্রতিটি অংশের নম্বর অনুযায়ী সময় ধরে লেখো, তারপর তালিকা মিলিয়ে নিজেই যাচাই করো।', 'Written marks come from organised answers finished on time. Write each part against a clock set by its marks, then check yourself against the list.')}</p></div>
      <div class="tp-split${S.write || S.view || S.open ? ' open' : ''}"><nav aria-label="${L('পত্র', 'Papers')}">${list()}</nav><article>${S.write ? writeView() : S.view === 'mine' ? mineView() : paperView()}</article></div></div>`;
    const ta = document.getElementById('wrText'); if (ta && S.write) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
  }
  function startTick() { clearInterval(tick); tick = setInterval(() => { const el = document.getElementById('wrClock'); if (!el || !S.write || !here()) return clearInterval(tick); const w = S.write, pp = paper(w.paper), part = pp.parts.find(x => x.id === w.part), left = minsFor(pp, part) * 60 - Math.round((w.secs * 1000 + (w.run ? Date.now() - w.run : 0)) / 1000); el.textContent = clock(left); el.classList.toggle('over', left < 0); }, 1000); }
  function stop() { const w = S.write; if (w?.run) { w.secs += (Date.now() - w.run) / 1000; w.run = 0; } }
  let draftTimer = 0;
  const keepDraft = () => { clearTimeout(draftTimer); draftTimer = setTimeout(() => { if (!S.write) return; const w = S.write; P.draft = { ...w, run: 0, secs: w.secs + (w.run ? (Date.now() - w.run) / 1000 : 0) }; save(); }, 1500); };

  const acts = {
    paper(v) { stop(); S.write = null; S.view = null; S.paper = v; S.open = true; render(); window.scrollTo(0, 0); },
    mine() { stop(); S.write = null; S.view = 'mine'; render(); window.scrollTo(0, 0); },
    go(v) { setPage(v); },
    start(v) {
      const [part, i] = v.split(':'), d = P.draft;
      S.write = d && d.paper === S.paper && d.part === part && d.i === +i && confirm(L('এই প্রশ্নের একটি অসমাপ্ত লেখা আছে। সেটি খুলবে?', 'You have an unfinished answer to this question. Open it?')) ? { ...d, run: 0 } : { paper: S.paper, part, i: +i, text: '', secs: 0, run: 0, paperMode: false, stage: 'write' };
      S.view = null; render(); startTick(); window.scrollTo(0, 0);
    },
    pause() { const w = S.write; if (w.run) stop(); else w.run = Date.now(); render(); startTick(); },
    finish() { const w = S.write; if (!w.paperMode && !w.text.trim()) return toast(L('আগে কিছু লেখো, অথবা “খাতায় লিখছি” বেছে নাও।', 'Write something first, or choose “I am writing on paper”.')); stop(); w.stage = 'check'; render(); window.scrollTo(0, 0); },
    back() { S.write.stage = 'write'; render(); startTick(); },
    async keep() { const w = S.write; P.answers.push({ paper: w.paper, part: w.part, i: w.i, text: w.paperMode ? '' : w.text.slice(0, 30000), secs: Math.round(w.secs), ticks: w.ticks || [], at: Date.now() }); P.answers = P.answers.slice(-KEEP); P.draft = null; await save(); S.write = null; S.view = 'mine'; render(); toast(L('উত্তর জমা রাখা হলো।', 'Answer saved.')); window.scrollTo(0, 0); },
    async drop() { if (S.write.text.trim() && !confirm(L('এই লেখাটি মুছে যাবে। নিশ্চিত?', 'This answer will be deleted. Are you sure?'))) return; stop(); P.draft = null; await save(); S.write = null; render(); },
    async del(v) { if (!confirm(L('এই উত্তরটি মুছে ফেলবে?', 'Delete this answer?'))) return; P.answers = P.answers.filter(a => String(a.at) !== v); await save(); render(); }
  };
  document.addEventListener('click', e => { const el = e.target.closest?.('[data-wr]'); if (el && acts[el.dataset.wr]) acts[el.dataset.wr](el.dataset.v); });
  document.addEventListener('input', e => {
    if (!S.write) return;
    if (e.target.id === 'wrText') { S.write.text = e.target.value; if (!S.write.run && !S.write.secs) { S.write.run = Date.now(); const b = document.querySelector('[data-wr=pause]'); if (b) b.textContent = L('থামাও', 'Pause'); startTick(); } const n = document.getElementById('wrCount'); if (n) n.textContent = L(`${num(words(S.write.text))} শব্দ`, `${words(S.write.text)} words`); keepDraft(); }
  });
  document.addEventListener('change', e => {
    if (!S.write) return;
    if (e.target.matches('[data-wr-paper]')) { S.write.paperMode = e.target.checked; render(); startTick(); }
    if (e.target.matches('[data-wr-tick]')) { (S.write.ticks ||= [])[+e.target.dataset.wrTick] = e.target.checked; }
  });
  window.addEventListener('ektupori:languagechange', () => { if (here()) render(); });
  window.addEventListener('ektupori:synced', () => { if (S.write) return; P = null; if (here()) progress().then(render); });

  titles.written = ['লিখিত প্রস্তুতি', ''];
  const previousRender = renderPage;
  renderPage = async function () { if (!here()) { stop(); return previousRender(); } render(); await progress(); render(); if (S.write) startTick(); };
})();
