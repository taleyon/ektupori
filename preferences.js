(() => {
  'use strict';

  const LANG_KEY = 'ektupori-language';
  const THEME_KEY = 'ektupori-theme';
  const DICT = {
    'Workspace':'Workspace',
    'ড্যাশবোর্ড':'Dashboard',
    'পড়াশোনা ও Reading':'Study & Reading',
    'PDF লাইব্রেরি':'PDF Library',
    'আমার নোট':'My Notes',
    'প্রশ্ন ব্যাংক':'Question Bank',
    'Previous Year প্রশ্ন':'Previous Year Questions',
    'প্রশ্ন বিশ্লেষণ':'Question Analysis',
    'পরীক্ষা প্রস্তুতি':'Exam Preparation',
    'MCQ পরীক্ষা':'MCQ Exam',
    'Mistake Notebook':'Mistake Notebook',
    'Revision Center':'Revision Center',
    'Vocabulary':'Vocabulary',
    'Vocabulary Cards':'Vocabulary Cards',
    'Newspaper & Vocabulary':'Newspaper & Vocabulary',
    'দৈনিক কার্যক্রম':'Daily Activities',
    'To-do List':'To-do List',
    'দৈনিক টার্গেট':'Daily Targets',
    'Activity Log':'Activity Log',
    'Study Calendar':'Study Calendar',
    'University':'University',
    'Student Life':'Student Life',
    'University & GPA':'University & GPA',
    'Lab Report Studio':'Lab Report Studio',
    'Assignments & Projects':'Assignments & Projects',
    'Routine & Attendance':'Routine & Attendance',
    'Habits & Skills':'Habits & Skills',
    'Career & Scholarships':'Career & Scholarships',
    'Student Finance':'Student Finance',
    'Document Vault':'Document Vault',
    'Research Library':'Research Library',
    'চাকরি ও Career':'Jobs & Career',
    'চাকরির আবেদন':'Job Applications',
    'Teletalk Profile':'Teletalk Profile',
    'Email Reminder Setup':'Email Reminder Setup',
    'Bdjobs Notice Board':'Bdjobs Notice Board',
    'অন্যান্য Tools':'Other Tools',
    'Science Calculator':'Scientific Calculator',
    'Google Translator ↗':'Google Translator ↗',
    'ChatGPT ↗':'ChatGPT ↗',
    'Claude ↗':'Claude ↗',
    'Backup Export':'Export Backup',
    'Backup Restore':'Restore Backup',
    'AI Quick Access':'AI Quick Access',
    'তোমার পড়াশোনা, তোমার নিয়মে।':'Your learning, your way.',
    'এই ডিভাইসে সংরক্ষিত':'Saved on this device',
    'ড্যাশবোর্ড':'Dashboard',
    'আজকের পড়াশোনার অগ্রগতি এক নজরে':"Today's study progress at a glance",
    'অ্যাপ ইনস্টল':'Install App',
    'PDF যোগ করো':'Add PDF',
    '✓ পড়া শেষ':'✓ Mark as read',
    'PDF Reader':'PDF Reader',
    'Study Companion':'Study Companion',
    'সিলেবাস ট্র্যাকার':'Syllabus Tracker',
    'বিষয় ও অধ্যায় ধরে প্রস্তুতির অগ্রগতি':'Track preparation by subject and chapter',
    'Revision Center':'Revision Center',
    'Spaced repetition অনুযায়ী আজকের রিভিশন':'Review due today using spaced repetition',
    'ভুল ও না-জানা MCQ এক জায়গায়':'Review incorrect and unfamiliar MCQs in one place',
    'Previous Year Question Bank':'Previous Year Question Bank',
    'বছর, বিষয় ও উৎস অনুযায়ী প্রশ্ন সংগ্রহ':'Organize questions by year, subject and source',
    'Study Calendar':'Study Calendar',
    'দৈনিক পড়ার সময় ও ধারাবাহিকতার Heatmap':'Daily study time and consistency heatmap',
    'Current Affairs Archive':'Current Affairs Archive',
    'গুরুত্বপূর্ণ সংবাদ ও সাম্প্রতিক তথ্য সংরক্ষণ':'Save important news and current information',
    'Newspaper & Vocabulary':'Newspaper & Vocabulary',
    'প্রথম আলো e-paper ও The Daily Star Opinion পড়ো, শব্দ সংগ্রহ করো':'Read newspapers and collect vocabulary',
    'Formula Library':'Formula Library',
    'গণিত, বিজ্ঞান ও ICT-এর প্রয়োজনীয় সূত্র':'Useful Math, Science and ICT formulas',
    'AI Study Assistant':'AI Study Assistant',
    'পড়া থেকে ভালো প্রশ্ন ও ব্যাখ্যার prompt তৈরি':'Create prompts for questions and explanations',
    'আজকের পড়াশোনার অগ্রগতি এক নজরে':"Today's study progress at a glance",
    'PDF লাইব্রেরি':'PDF Library',
    'বিষয় অনুযায়ী বই গুছিয়ে রাখো':'Organize books by subject',
    'পড়ার সময় তৈরি করা সব নোট এক জায়গায়':'All your study notes in one place',
    'আজ কী কী পড়বে ও শেষ করবে':'Plan what to study and complete today',
    'সময় নির্ধারণ করে পরীক্ষা দাও, তারিখভিত্তিক ফলাফল দেখো':'Take timed exams and review results by date',
    'নিজের শব্দভান্ডার তৈরি করো এবং পরীক্ষা দাও':'Build your vocabulary and take quizzes',
    'কোন বিষয়ে ভালো, কোন প্রশ্নে ভুল—ফলাফল বিশ্লেষণ':'Analyze strengths by subject and review mistakes',
    'আবেদনের শেষ তারিখ ও পরীক্ষার কাউন্টডাউন':'Track application deadlines and exam countdowns',
    'প্রতিদিনের পড়ার লক্ষ্য ও অগ্রগতি':'Daily study goals and progress',
    'সবুজ পড়ার সময় ও লাল নষ্ট সময়':'Track productive and wasted time',
    'পরীক্ষা ও আবেদনের deadline ইমেইলে পেতে সেটআপ করো':'Set up email reminders for exams and deadlines',
    'নতুন চাকরির খবর দেখো এবং প্রয়োজনীয় notice save করো':'View job updates and save useful notices',
    'ড্যাশবোর্ড':'Dashboard',
    'Dashboard':'Dashboard',
    'আজকের পড়াশোনার অগ্রগতি এক নজরে':"Today's study progress at a glance",
    'একটু একটু শিখি, স্বপ্ন ছুঁয়ে দেখি।':'Learn little by little, reach your dreams.',
    'তোমার BCS প্রস্তুতি, শেখা ও প্রতিদিনের অগ্রগতি—একটি জায়গায়।':'Your BCS preparation, learning and daily progress—in one place.',
    'Automatic Email Reminder':'Automatic Email Reminder',
    'চাকরির পরীক্ষার কত দিন বাকি এবং আবেদনের শেষ তারিখ—প্রতিদিন ইমেইলে পেতে সংযোগ করো।':'Connect email to receive daily reminders for exam dates and application deadlines.',
    'কনফিগার করা':'Configured',
    'সেটআপ প্রয়োজন':'Setup required',
    'ইমেইল ও Google Apps Script সংযোগ':'Email and Google Apps Script connection',
    'যে ইমেইলে রিমাইন্ডার যাবে':'Reminder recipient email',
    'Google Apps Script Web App URL':'Google Apps Script Web App URL',
    'Secret Token (Apps Script-এর সঙ্গে একই হতে হবে)':'Secret token (must match Apps Script)',
    'সেটিংস সংরক্ষণ':'Save settings',
    'এখনই Deadline Sync':'Sync deadlines now',
    'Test Email পাঠাও':'Send test email',
    'কীভাবে Auto Email চালু হবে?':'How to enable automatic email reminders',
    'এরপর চাকরির তথ্য পরিবর্তন করলে অ্যাপ থেকে deadline sync হবে। প্রতিদিন সকাল ৮টার দিকে Google Apps Script ইমেইল পাঠাবে—অ্যাপ বন্ধ থাকলেও। Google-এর দৈনিক ইমেইল quota প্রযোজ্য।':'After job details change, the app can sync deadlines. Google Apps Script sends the daily email even when the app is closed. Google daily email quotas apply.',
    'তারিখ নির্ধারিত নয়':'Date not set',
    'বইয়ের নাম':'Book title',
    'বিষয়':'Subject',
    'টপিক':'Topic',
    'উৎস':'Source',
    'ব্যাখ্যা':'Explanation',
    'সঠিক উত্তর':'Correct answer',
    'প্রশ্ন':'Question',
    'পরীক্ষা':'Exam',
    'ফলাফল':'Results',
    'বিশ্লেষণ':'Analysis',
    'মোট প্রশ্ন':'Total questions',
    'সঠিক উত্তর':'Correct answers',
    'ভুল উত্তর':'Incorrect answers',
    'উত্তর দেওয়া হয়নি':'Unanswered',
    'সময়':'Time',
    'মোট সময়':'Total time',
    'গড় সময়':'Average time',
    'নম্বর':'Score',
    'শতকরা':'Percentage',
    'নির্ভুলতা':'Accuracy',
    'বিষয়ভিত্তিক ফলাফল':'Subject-wise results',
    'টপিকভিত্তিক বিশ্লেষণ':'Topic-wise analysis',
    'দুর্বল বিষয়':'Weak subjects',
    'দুর্বল টপিক':'Weak topics',
    'পরীক্ষার ইতিহাস':'Exam history',
    'নতুন পরীক্ষা তৈরি':'Create a new exam',
    'পরীক্ষা শুরু করো':'Start exam',
    'পরীক্ষা জমা দাও':'Submit exam',
    'আবার পরীক্ষা দাও':'Retake exam',
    'ভুল প্রশ্নগুলো আবার অনুশীলন করো':'Practice incorrect questions again',
    'প্রশ্ন ব্যাংক':'Question Bank',
    'বিষয় নির্বাচন':'Select subject',
    'টপিক নির্বাচন':'Select topic',
    'প্রশ্নের সংখ্যা':'Number of questions',
    'সময় নির্ধারণ':'Set duration',
    'নেগেটিভ মার্কিং':'Negative marking',
    'কঠিনতার মাত্রা':'Difficulty level',
    'Practice Mode':'Practice Mode',
    'Exam Mode':'Exam Mode',
    'উত্তর দেখাও':'Show answer',
    'পরবর্তী':'Next',
    'আগের':'Previous',
    'রিভিউ':'Review',
    'উত্তর মুছে ফেলো':'Clear answer',
    'বাতিল':'Cancel',
    'সংরক্ষণ':'Save',
    'যোগ করো':'Add',
    'এডিট':'Edit',
    'ডিলিট':'Delete',
    'বন্ধ করো':'Close',
    'সার্চ':'Search',
    'ফিল্টার':'Filter',
    'সব':'All',
    'সব দেখো':'View all',
    'আরও দেখো':'See more',
    'লোড হচ্ছে':'Loading',
    'কোনো তথ্য পাওয়া যায়নি':'No data found',
    'এখনো কিছু যোগ করা হয়নি':'Nothing has been added yet',
    'শুরু করো':'Get started',
    'আজ':'Today',
    'গতকাল':'Yesterday',
    'আগামীকাল':'Tomorrow',
    'সম্পন্ন':'Completed',
    'অসম্পন্ন':'Pending',
    'চলমান':'In progress',
    'উচ্চ':'High',
    'মাঝারি':'Medium',
    'নিম্ন':'Low',
    'সাধারণ':'General',
    'তারিখ:':'Date:',
    'বিষয়:':'Subject:',
    'টপিক:':'Topic:',
    'উৎস:':'Source:',
    'ব্যাখ্যা:':'Explanation:',
    'সঠিক উত্তর:':'Correct answer:',
    'সময়:':'Time:',
    'নম্বর:':'Score:',
    'অগ্রগতি':'Progress',
    'আজকের লক্ষ্য':'Today’s goal',
    'আজকের কাজ':'Today’s tasks',
    'সাম্প্রতিক কার্যক্রম':'Recent activity',
    'সাম্প্রতিক PDF':'Recent PDFs',
    'দ্রুত কাজ':'Quick actions',
    'পড়ার সময়':'Study time',
    'পড়া হয়েছে':'Read',
    'বাকি আছে':'Remaining',
    'মোট':'Total',
    'কোনো নোট নেই':'No notes yet',
    'নতুন নোট':'New note',
    'নোট যোগ করো':'Add note',
    'নোটের শিরোনাম':'Note title',
    'নোটের বিষয়বস্তু':'Note content',
    'To-do যোগ করো':'Add to-do',
    'কাজের নাম':'Task name',
    'শেষ তারিখ':'Due date',
    'অগ্রাধিকার':'Priority',
    'সপ্তাহ':'Week',
    'মাস':'Month',
    'বছর':'Year',
    'জানুয়ারি':'January',
    'ফেব্রুয়ারি':'February',
    'মার্চ':'March',
    'এপ্রিল':'April',
    'মে':'May',
    'জুন':'June',
    'জুলাই':'July',
    'আগস্ট':'August',
    'সেপ্টেম্বর':'September',
    'অক্টোবর':'October',
    'নভেম্বর':'November',
    'ডিসেম্বর':'December',
    'বাংলা':'Bangla',
    'ইংরেজি':'English',
    'Light mode':'Light mode',
    'Dark mode':'Dark mode',
    'Language':'ভাষা',
    'Dark mode':'ডার্ক মোড',
    'Light mode':'লাইট মোড',
    'Switch to light mode':'লাইট মোডে যাও',
    'Switch to dark mode':'ডার্ক মোডে যাও',
    'বাংলা':'Bangla',
    'English':'English',

    'Activity Stopwatch':'Activity Stopwatch',
    'Activity Timer & Time Analytics':'Activity Timer & Time Analytics',
    'আজকের সময়ের হিসাব':"Today's Time Summary",
    'পড়াশোনা / Productive':'Study / Productive',
    'বিরতি / Unproductive':'Break / Unproductive',
    'কী কাজ করছ?':'What are you working on?',
    'Save Time':'Save Time',
    'Start Timer':'Start Timer',
    'Pause Timer':'Pause Timer',
    'Resume Timer':'Resume Timer',
    'Reset':'Reset',
    'সময় সংরক্ষণ হয়েছে':'Time saved',
    'আজকের লক্ষ্য নির্ধারণ':"Today's Goals",
    'দৈনিক মিশন':'Daily Missions',
    'আজকের Progress':"Today's Progress",
    '৭ দিনের Productivity Trend':'7-day Productivity Trend',
    'Activity History':'Activity History',
    'Monthly Overview':'Monthly Overview',
    'Your consistency map':'Your consistency map',
    'মোট Focus Time':'Total Focus Time',
    'সক্রিয় পড়ার দিন':'Active Study Days',
    'MCQ Practice Room':'MCQ Practice Room',
    'প্রশ্ন ইমপোর্ট করো':'Import Questions',
    'পরীক্ষার সেটিংস':'Exam Settings',
    'বিষয় নির্বাচন':'Select Subject',
    'সময় (মিনিট)':'Duration (minutes)',
    'নেগেটিভ মার্কিং':'Negative Marking',
    'পরীক্ষা শুরু করো':'Start Exam',
    'সঠিক উত্তর':'Correct Answer',
    'ভুল উত্তর':'Incorrect Answer',
    'উত্তর দেওয়া হয়নি':'Unanswered',
    'বিষয়ভিত্তিক Performance':'Subject Performance',
    'Exam Accuracy Trend':'Exam Accuracy Trend',
    'Student Center':'Student Center',
    'Student Modules':'Student Modules',
    'Personal workspace':'Personal workspace',
    'Study Rooms':'Study Rooms',
    'একটি প্রশ্ন তৈরি':'Create one question',
    'অনেকগুলো প্রশ্ন Paste':'Paste multiple questions',
    'Google Sheets / CSV':'Google Sheets / CSV',
    'সিলেবাস সম্পন্ন করার পর পুনরায় পড়ো।':'Review this after completing the syllabus.',
    'আজকের Habit সম্পন্ন হয়েছে।':'Today’s habit completed.',
    'ফাইল ১০ MB-এর কম হতে হবে।':'File must be smaller than 10 MB.',
    'তথ্য সংরক্ষণ হয়েছে।':'Information saved.',
    'Search':'Search',
    'Protect local data':'Protect local data',
    'Refresh usage':'Refresh usage',
    'তোমার ডেটা ও Browser Storage':'Your data and browser storage',
    'Storage usage হিসাব করা হচ্ছে…':'Checking storage usage…',
    'এই Browser storage estimate API দেয় না।':'This browser does not provide the storage estimate API.',
    'তোমার PDF, নোট ও পড়ার তথ্য এই Browser/Device-এ থাকে।':'Your PDFs, notes and study data stay in this browser/device.',
    'Browser-managed storage':'Browser-managed storage',
    'Weekly Study Plan':'Weekly Study Plan',
    'PLAN YOUR WEEK':'PLAN YOUR WEEK',
    'Add a study plan':'Add a study plan',
    'Save weekly plan':'Save weekly plan',
    'Study time (minutes)':'Study time (minutes)',
    'MCQ target':'MCQ target',
    'Chapter / Topic':'Chapter / Topic',
    'Personal note (optional)':'Personal note (optional)',
    'Mark done':'Mark done',
    'No plan added':'No plan added',
    'Topic-wise Performance':'Topic-wise Performance',
    'সর্বনিম্ন accuracy-র Topic আগে · শুধু tagged প্রশ্ন':'Lowest-accuracy topics first · tagged questions only',
    'Topic tag-সহ প্রশ্ন এখনো নেই':'No topic-tagged questions yet',
    'MCQ Import করার সময় Subject ও Topic যোগ করলে এখানে অধ্যায়ভিত্তিক ফলাফল দেখা যাবে।':'Add Subject and Topic tags when importing MCQs to see chapter-level results here.',
    'Study Plan-এর তথ্য ও target যাচাই করো।':'Check the Study Plan date and targets.',
    'Weekly Study Plan সংরক্ষণ হয়েছে':'Weekly Study Plan saved',
    'এই Study Plan মুছে ফেলবে?':'Delete this Study Plan?',
    'একসঙ্গে অনেক প্রশ্ন':'Add many questions',
    'PDF / ছবি থেকে প্রশ্ন':'Questions from PDF / image',
    'একসঙ্গে অনেক MCQ যোগ করো':'Add many MCQs at once',
    'প্রশ্নগুলো এখানে Paste করো':'Paste questions here',
    'যাচাই করো →':'Check →',
    'Save করার আগে দেখে নাও':'Review before saving',
    'যেগুলো ঠিক করতে হবে':'Needs fixing',
    'নতুন প্রশ্ন':'New questions',
    'মোট পাওয়া গেছে':'Found',
    'সমস্যা আছে':'Has problems',
    'অথবা নতুন Folder':'Or a new folder',
    '＋ নতুন Folder':'＋ New folder',
    'Folder ছাড়া প্রশ্ন':'Unfiled questions',
    'Folder ছাড়া':'Unfiled',
    'সব Folder':'All folders',
    'সব প্রশ্ন':'All questions',
    'সব বিষয়':'All subjects',
    'সব টপিক':'All topics',
    'সব সাল':'All years',
    'এই পাতার সব':'All on this page',
    'নির্বাচন বাতিল':'Clear selection',
    'Folder-এ সরাও':'Move to folder',
    'Tag বদলাও':'Edit tags',
    'মুছে ফেলো':'Delete',
    'ফিরিয়ে আনো':'Restore',
    'স্থায়ীভাবে মুছো':'Delete forever',
    'Bin খালি করো':'Empty bin',
    'Duplicate খুঁজো':'Find duplicates',
    'শেষ Import নির্বাচন':'Select last import',
    'Exam দাও':'Take exam',
    'নাম বদলাও':'Rename',
    'Folder মুছো':'Delete folder',
    'বিষয় অনুযায়ী Folder বানাও':'Create folders by subject',
    'প্রশ্ন, Option, টপিক খুঁজো':'Search question, option, topic',
    'ব্যাখ্যা দেখো':'Show explanation',
  };

  const SKIP_SELECTOR = [
    'script','style','textarea','input','[contenteditable="true"]',
    '.brand','.brand-hero','.book-name','.row-title','.row-sub','.note-title','.note-preview',
    '.todo-text','.vocab-word','.vocab-meaning','.quiz-question','.option','.reader-book-title',
    '.reader-note-item p','.job-title','.job-org','.question-text','.mcq-question',
    '.user-content','.user-data','.sr-room-message','.sr-message-text',
    '[data-preserve-language]'
  ].join(',');

  const originalText = new WeakMap();
  const originalAttrs = new WeakMap();
  let language = 'bn';
  let theme = 'light';
  let observer = null;
  let translating = false;

  function norm(value) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  }

  function isProtected(node) {
    const parent = node && node.parentElement;
    return !!(parent && parent.closest(SKIP_SELECTOR));
  }

  function translateValue(value) {
    const raw = String(value == null ? '' : value);
    const key = norm(raw);
    if (!key) return raw;
    if (Object.prototype.hasOwnProperty.call(DICT, key)) {
      return raw.replace(key, DICT[key]);
    }
    let output = raw;
    const keys = Object.keys(DICT).sort((a,b) => b.length - a.length);
    for (const source of keys) {
      if (source.length < 3 || !output.includes(source)) continue;
      output = output.split(source).join(DICT[source]);
    }
    return output;
  }

  function translateTextNode(node) {
    if (!node || node.nodeType !== Node.TEXT_NODE || isProtected(node)) return;
    if (!originalText.has(node)) originalText.set(node, node.nodeValue);
    const source = originalText.get(node);
    const target = language === 'en' ? translateValue(source) : source;
    if (node.nodeValue !== target) node.nodeValue = target;
  }

  function translateAttributes(element) {
    if (!element || element.nodeType !== Node.ELEMENT_NODE || element.matches(SKIP_SELECTOR)) return;
    const names = ['title','placeholder','aria-label'];
    let originals = originalAttrs.get(element);
    if (!originals) {
      originals = {};
      originalAttrs.set(element, originals);
    }
    for (const name of names) {
      if (!element.hasAttribute(name) && !(name in originals)) continue;
      if (!(name in originals)) originals[name] = element.getAttribute(name);
      const source = originals[name];
      if (source == null) continue;
      const target = language === 'en' ? translateValue(source) : source;
      if (element.getAttribute(name) !== target) element.setAttribute(name, target);
    }
  }

  function translateTree(root) {
    if (!root || translating) return;
    translating = true;
    try {
      if (root.nodeType === Node.TEXT_NODE) {
        translateTextNode(root);
      } else if (root.nodeType === Node.ELEMENT_NODE || root === document) {
        if (root.nodeType === Node.ELEMENT_NODE) translateAttributes(root);
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) translateTextNode(node);
        if (root.querySelectorAll) root.querySelectorAll('*').forEach(translateAttributes);
      }
    } finally {
      translating = false;
    }
  }

  function refreshDate() {
    const el = document.getElementById('todayLabel');
    if (!el) return;
    const now = new Date();
    const locale = language === 'en' ? 'en-GB' : 'bn-BD';
    el.textContent = new Intl.DateTimeFormat(locale, {
      weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
    }).format(now);
  }

  function setLanguage(next) {
    language = next === 'en' ? 'en' : 'bn';
    document.documentElement.lang = language;
    try { localStorage.setItem(LANG_KEY, language); } catch (e) {}
    const select = document.getElementById('languageSelect');
    if (select) select.value = language;
    translateTree(document.body);
    refreshDate();
    window.dispatchEvent(new CustomEvent('ektupori:languagechange', { detail: { language } }));
  }

  function setTheme(next) {
    theme = next === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem(THEME_KEY, theme); } catch (e) {}
    const button = document.getElementById('themeToggleBtn');
    const label = document.getElementById('themeToggleLabel');
    if (button) {
      button.setAttribute('aria-pressed', String(theme === 'dark'));
      button.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
      button.title = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
      const savedAttributes = originalAttrs.get(button);
      if (savedAttributes) {
        savedAttributes.title = button.title;
        savedAttributes['aria-label'] = button.getAttribute('aria-label');
      }
      translateAttributes(button);
      const icon = button.querySelector('svg');
      if (icon) {
        icon.innerHTML = theme === 'dark'
          ? '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"></path>'
          : '<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.6 8.6 0 1 0 20.5 14.2Z"></path>';
      }
    }
    if (label) label.textContent = theme === 'dark' ? 'Light mode' : 'Dark mode';
  }

  function init() {
    let savedLanguage = 'bn';
    let savedTheme = 'light';
    try {
      savedLanguage = localStorage.getItem(LANG_KEY) || 'bn';
      savedTheme = localStorage.getItem(THEME_KEY) || document.documentElement.dataset.theme || 'light';
    } catch (e) {}
    const languageSelect = document.getElementById('languageSelect');
    if (languageSelect) {
      languageSelect.value = savedLanguage === 'en' ? 'en' : 'bn';
      languageSelect.addEventListener('change', () => setLanguage(languageSelect.value));
    }
    const themeButton = document.getElementById('themeToggleBtn');
    if (themeButton) themeButton.addEventListener('click', () => setTheme(theme === 'dark' ? 'light' : 'dark'));

    setTheme(savedTheme);
    setLanguage(savedLanguage);

    observer = new MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'characterData') translateTextNode(record.target);
        if (record.type === 'childList') record.addedNodes.forEach(node => translateTree(node));
        if (record.type === 'attributes') translateAttributes(record.target);
      }
    });
    observer.observe(document.body, {
      subtree: true, childList: true, characterData: true, attributes: true,
      attributeFilter: ['title','placeholder','aria-label']
    });

    window.addEventListener('ektupori:page-rendered', () => {
      translateTree(document.getElementById('content') || document.body);
      refreshDate();
    });
    refreshDate();
    window.ektuporiSetLanguage = setLanguage;
    window.ektuporiSetTheme = setTheme;
    window.ektuporiPreferences = {
      get language() { return language; },
      get theme() { return theme; }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();