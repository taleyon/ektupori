// Dashboard, subjects, PDF shelf, video classes, timer, calendar and MCQ study mode.
// Text written with L(bangla, english) follows the language switch directly.
const isEn=()=>window.ektuporiPreferences?.language==='en';
const L=(bn,en)=>isEn()?en:bn;
const num=v=>isEn()?String(v):String(v).replace(/[0-9]/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
const locale=()=>isEn()?'en-GB':'bn-BD';
const fmtDay=(d,o={day:'numeric',month:'long'})=>new Date(d).toLocaleDateString(locale(),o);
const mins=s=>{const m=Math.round(s/60),h=Math.floor(m/60);return h?L(`${num(h)} ঘণ্টা ${m%60?num(m%60)+' মি.':''}`,`${h}h ${m%60?m%60+'m':''}`).trim():L(`${num(m)} মিনিট`,`${m} min`)};
const KEEP='data-preserve-language';

(function(){
"use strict";
const DAY=86400000,DEFAULT_SUBJECT='সাধারণ';
const INKS=['#B5453C','#2D5DA8','#137A6B','#6A4C9C','#B4650F','#4C7A2A','#A33A6B','#34708A','#7A5A3A','#4A4FA3'];
const BCS_SUBJECTS=['বাংলা ভাষা ও সাহিত্য','ইংরেজি ভাষা ও সাহিত্য','বাংলাদেশ বিষয়াবলি','আন্তর্জাতিক বিষয়াবলি','ভূগোল, পরিবেশ ও দুর্যোগ ব্যবস্থাপনা','সাধারণ বিজ্ঞান','কম্পিউটার ও তথ্যপ্রযুক্তি','গাণিতিক যুক্তি','মানসিক দক্ষতা','নৈতিকতা, মূল্যবোধ ও সুশাসন'];
const subOf=x=>String(x?.subject||DEFAULT_SUBJECT).trim()||DEFAULT_SUBJECT;
const btn=(cls,attrs,label)=>`<button type="button" class="btn ${cls}" ${attrs}>${label}</button>`;
const empty=(title,text,action='')=>`<div class="empty"><strong>${title}</strong>${text}${action?`<div style="margin-top:12px">${action}</div>`:''}</div>`;
const head=(title,sub='')=>`<div class="modal-head"><div><h3>${title}</h3>${sub?`<div class="small muted">${sub}</div>`:''}</div><button class="modal-close" data-action="close-modal" aria-label="${L('বন্ধ করো','Close')}">×</button></div>`;
const foot=label=>`<div class="mcqe-actions">${btn('btn-outline','data-action="close-modal"',L('বাতিল','Cancel'))}<button class="btn btn-primary" type="submit">${label}</button></div>`;

/* ---------- subjects ---------- */
const meta=()=>{const m=allSettings.find(x=>x.id==='subjectMeta');return Array.isArray(m?.subjects)?m.subjects:[]};
async function saveMeta(fn){await refreshStores(['settings']);await put('settings',{id:'subjectMeta',subjects:fn(meta().map(x=>({...x}))),updatedAt:Date.now()});await refreshStores(['settings'])}
function allSubjects(){
 const used=new Set();[allBooks,allQuestions,allYoutubeClasses,allTasks,allSyllabus,allRevisions,allMistakes].forEach(list=>list.forEach(x=>used.add(subOf(x))));
 const named=meta().map(x=>x.name),rest=[...used].filter(x=>!named.includes(x)).sort((a,b)=>a.localeCompare(b,'bn'));
 return [...named,...rest];
}
// Chosen colours win; the rest take the next unused ink so neighbours never look alike.
function inkOf(name){
 const list=meta(),m=list.find(x=>x.name===name);if(m?.ink)return m.ink;
 const taken=new Set(list.map(x=>x.ink)),free=INKS.filter(c=>!taken.has(c)),pool=free.length?free:INKS,rest=allSubjects().filter(x=>!list.some(y=>y.name===x));
 return pool[Math.max(0,rest.indexOf(name))%pool.length];
}
function statsOf(name){
 const is=x=>subOf(x)===name,q=allQuestions.filter(is),chapters=allSyllabus.filter(is),videos=allYoutubeClasses.filter(is),books=allBooks.filter(is);
 const bookIds=new Set(books.map(b=>b.id)),notes=allNotes.filter(n=>bookIds.has(n.bookId)||n.subject===name);
 const studied=q.filter(x=>x.studiedAt).length,parts=[];
 if(q.length)parts.push(studied/q.length);
 if(chapters.length)parts.push(chapters.reduce((a,c)=>a+(c.status==='সম্পন্ন'?1:c.status==='চলমান'?.5:0),0)/chapters.length);
 if(videos.length)parts.push(videos.filter(v=>v.completed).length/videos.length);
 if(books.length)parts.push(books.reduce((a,b)=>a+bookPct(b)/100,0)/books.length);
 return {q,studied,chapters,videos,books,notes,tasks:allTasks.filter(t=>is(t)&&!t.done),mistakes:allMistakes.filter(m=>is(m)&&!m.resolved),pct:parts.length?Math.round(parts.reduce((a,b)=>a+b,0)/parts.length*100):0};
}
const bookPct=b=>b.status==='সম্পন্ন'?100:b.pageCount?Math.min(100,Math.round((b.currentPage||0)/b.pageCount*100)):0;
// A subject looks like a school exercise book: coloured cover, dark spine, white name plate.
function khata(name){
 const s=statsOf(name),bits=[[s.books.length,'PDF','PDF'],[s.videos.length,'ক্লাস','classes'],[s.q.length,'প্রশ্ন','MCQs'],[s.chapters.length,'অধ্যায়','chapters']].filter(x=>x[0]).slice(0,3);
 return `<button type="button" class="khata" style="--ink-c:${esc(inkOf(name))}" data-ws="subject" data-name="${esc(name)}"><span class="khata-plate"><strong ${KEEP}>${esc(name)}</strong><span>${bits.map(x=>L(`${num(x[0])} ${x[1]}`,`${x[0]} ${x[0]===1?x[2].replace(/(ss)?e?s$/,'$1'):x[2]}`)).join(', ')||L('এখনো খালি','Empty so far')}</span></span><span class="khata-foot"><span class="khata-bar"><i style="width:${s.pct}%"></i></span>${num(s.pct)}%</span></button>`;
}
let openSubject='',subjectTab='books';
window.subjectsHTML=function(){
 const names=allSubjects();if(openSubject&&!names.includes(openSubject))openSubject='';
 if(openSubject)return subjectPage(openSubject);
 return `<div class="page-bar"><p>${L('প্রতিটি বিষয়ের বই, ক্লাস, প্রশ্ন ও নোট এক খাতায়।','Books, classes, questions and notes for each subject in one place.')}</p>${btn('btn-primary','data-ws="subject-new"',L('＋ নতুন বিষয়','＋ New subject'))}</div>
 ${names.length?`<div class="khata-grid">${names.map(khata).join('')}</div>`:empty(L('এখনো কোনো বিষয় নেই','No subjects yet'),L('নিজে যোগ করো, অথবা BCS প্রিলিমিনারির ১০টি বিষয় একসঙ্গে নাও।','Add your own, or start with the 10 BCS preliminary subjects.'))}
 ${BCS_SUBJECTS.some(x=>!names.includes(x))?`<div class="page-note">${btn('btn-outline','data-ws="subject-bcs"',L('BCS-এর ১০টি বিষয় যোগ করো','Add the 10 BCS subjects'))}</div>`:''}`;
};
function subjectPage(name){
 const s=statsOf(name),tabs=[['books',L('PDF বই','PDFs'),s.books.length],['videos',L('ভিডিও ক্লাস','Classes'),s.videos.length],['mcq',L('প্রশ্ন','Questions'),s.q.length],['chapters',L('সিলেবাস','Syllabus'),s.chapters.length],['notes',L('নোট','Notes'),s.notes.length],['mistakes',L('ভুল','Mistakes'),s.mistakes.length]];
 if(!tabs.some(t=>t[0]===subjectTab))subjectTab='books';
 const body={
  books:()=>`<div class="shelf">${s.books.map(bookCard).join('')}${addTile('data-ws="add-pdf-to"',L('PDF যোগ করো','Add a PDF'))}</div>`,
  videos:()=>`<div class="video-grid">${s.videos.map(videoCard).join('')}${addTile('data-ws="add-video-to"',L('ক্লাস যোগ করো','Add a class'))}</div>`,
  mcq:()=>s.q.length?`<div class="subject-mcq"><div><strong>${num(s.studied)}<small> / ${num(s.q.length)}</small></strong><span>${L('প্রশ্ন পড়া হয়েছে','questions studied')}</span></div><div class="khata-bar big"><i style="width:${Math.round(s.studied/s.q.length*100)}%"></i></div><div class="row-btns">${btn('btn-primary','data-ws="study"',L('পড়া শুরু করো','Start studying'))}${btn('btn-outline','data-ws="exam"',L('পরীক্ষা দাও','Take an exam'))}</div></div>`:empty(L('এই বিষয়ে প্রশ্ন নেই','No questions in this subject'),L('CSV বা লেখা থেকে একসঙ্গে অনেক প্রশ্ন যোগ করতে পারো।','Add many at once from a CSV file or pasted text.'),btn('btn-primary','data-mcq-easy="bulk"',L('প্রশ্ন যোগ করো','Add questions'))),
  chapters:()=>s.chapters.length?`<div class="panel">${s.chapters.map(c=>`<label class="check-row"><input type="checkbox" data-ws-chapter="${esc(c.id)}" ${c.status==='সম্পন্ন'?'checked':''}><span ${KEEP}>${esc(c.chapter)}</span></label>`).join('')}</div>`:empty(L('সিলেবাসে অধ্যায় নেই','No chapters yet'),L('সিলেবাস ট্র্যাকারে অধ্যায় যোগ করো।','Add chapters in the syllabus tracker.'),btn('btn-outline','data-page="syllabus"',L('সিলেবাস খোলো','Open syllabus'))),
  notes:()=>s.notes.length?`<div class="grid note-grid">${s.notes.map(noteCard).join('')}</div>`:empty(L('নোট নেই','No notes yet'),L('PDF পড়ার সময় রাখা নোট এখানে আসবে।','Notes you take while reading appear here.')),
  mistakes:()=>s.mistakes.length?`<div class="panel">${s.mistakes.map(m=>`<div class="plain-row"><div><strong ${KEEP}>${esc(m.question)}</strong><span ${KEEP}>${esc(m.correctAnswer)}) ${esc(m.options?.['ABCD'.indexOf(m.correctAnswer)]||'')}</span></div>${btn('btn-outline',`data-action="mistake-resolve" data-id="${esc(m.id)}"`,L('শেখা হয়েছে','Learned'))}</div>`).join('')}</div>`:empty(L('কোনো ভুল বাকি নেই','No open mistakes'),L('পরীক্ষায় ভুল হলে প্রশ্ন এখানে জমা হবে।','Questions you get wrong will collect here.'))
 }[subjectTab]();
 return `<button type="button" class="back-link" data-ws="subject-back">${svg('left')} ${L('সব বিষয়','All subjects')}</button>
 <div class="subject-head" style="--ink-c:${esc(inkOf(name))}"><div><h2 ${KEEP}>${esc(name)}</h2><div class="khata-foot"><span class="khata-bar"><i style="width:${s.pct}%"></i></span>${L(`${num(s.pct)}% শেষ`,`${s.pct}% done`)}</div></div><div class="row-btns">${btn('btn-plate','data-ws="timer-for"',L('টাইমার চালু করো','Start timer'))}${btn('btn-plate','data-ws="subject-edit"',L('বদলাও','Edit'))}</div></div>
 <div class="tabs" role="tablist">${tabs.map(t=>`<button type="button" role="tab" aria-selected="${t[0]===subjectTab}" data-ws="subject-tab" data-tab="${t[0]}">${t[1]} <b>${num(t[2])}</b></button>`).join('')}</div>${body}`;
}
const addTile=(attrs,label)=>`<button type="button" class="add-tile" ${attrs}>${svg('plus')}<span>${label}</span></button>`;
function subjectModal(name=''){
 const ink=name?inkOf(name):INKS[meta().length%INKS.length],others=allSubjects().filter(x=>x!==name);
 showModal(head(name?L('বিষয় বদলাও','Edit subject'):L('নতুন বিষয়','New subject'))+`<form id="wsSubjectForm" data-name="${esc(name)}"><div class="field-group"><label class="field-label">${L('বিষয়ের নাম','Subject name')}</label><input class="field" name="name" maxlength="80" required value="${esc(name)}"></div><fieldset class="ink-pick"><legend class="field-label">${L('খাতার রং','Cover colour')}</legend>${INKS.map(c=>`<label style="--ink-c:${c}"><input type="radio" name="ink" value="${c}" ${c===ink?'checked':''}><span></span></label>`).join('')}</fieldset>
 ${name&&others.length?`<div class="field-group"><label class="field-label">${L('অন্য বিষয়ের সঙ্গে মেলাও','Merge into another subject')}</label><select class="select" name="merge" style="width:100%" ${KEEP}><option value="">${L('মেলাব না','Do not merge')}</option>${others.map(o=>`<option>${esc(o)}</option>`).join('')}</select></div>`:''}${foot(L('রাখো','Save'))}</form>`);
 const f=document.querySelector('#wsSubjectForm [name=name]');if(f&&!name)f.focus();
}
// Renaming touches every store that carries the subject, in a single transaction.
const SUBJECT_STORES=['books','tasks','questions','syllabus','revisions','mistakes','youtubeClasses','sessions','attempts','goals','notes'];
async function renameSubject(from,to){
 const data={};for(const s of SUBJECT_STORES)data[s]=await getAll(s);
 await new Promise((ok,no)=>{
  const t=db.transaction(SUBJECT_STORES,'readwrite');t.oncomplete=ok;t.onerror=()=>no(t.error);t.onabort=()=>no(t.error||new Error('aborted'));
  const missing=s=>from===DEFAULT_SUBJECT&&['books','tasks','questions','syllabus','revisions','mistakes','youtubeClasses'].includes(s);
  for(const s of SUBJECT_STORES)for(const row of data[s]){
   let next=null;if(row.subject===from||(!row.subject&&missing(s)))next={...row,subject:to};
   if(s==='attempts'&&Array.isArray(row.questions)&&row.questions.some(q=>q.subject===from))next={...(next||row),questions:row.questions.map(q=>q.subject===from?{...q,subject:to}:q)};
   if(next){window.ektuporiSync?.stamp(next);t.objectStore(s).put(next);}
  }
 });
 await refreshStores(SUBJECT_STORES);window.ektuporiSync?.changed();
}

/* ---------- PDF shelf ---------- */
window.bookCard=function(b){
 const p=bookPct(b),ink=inkOf(subOf(b));
 return `<article class="book" style="--ink-c:${esc(ink)}"><button type="button" class="book-open" data-action="open-book" data-id="${esc(b.id)}" aria-label="${esc(b.name)}"><span class="book-face ${b.cover?'has-cover':''}">${b.cover?`<img src="${esc(b.cover)}" alt="" loading="lazy">`:`<em ${KEEP}>${esc(b.name.replace(/\.pdf$/i,''))}</em>`}${p?`<span class="book-ribbon">${p===100?L('শেষ','Done'):num(p)+'%'}</span>`:''}</span></button><div class="book-info"><strong class="book-name" title="${esc(b.name)}">${esc(b.name.replace(/\.pdf$/i,''))}</strong><button type="button" class="icon-btn" data-action="book-menu" data-id="${esc(b.id)}" aria-label="${L('বইয়ের মেনু','Book menu')}">${svg('more')}</button></div><span class="book-sub">${b.pageCount?L(`পাতা ${num(b.currentPage||0)} / ${num(b.pageCount)}`,`Page ${b.currentPage||0} of ${b.pageCount}`):fmtSize(b.size)}</span></article>`;
};
let shelfSubject='',shelfQuery='';
const shelfBooks=()=>allBooks.filter(b=>(!shelfSubject||subOf(b)===shelfSubject)&&b.name.toLowerCase().includes(shelfQuery.toLowerCase())).sort((a,b)=>(b.lastOpened||b.addedAt||0)-(a.lastOpened||a.addedAt||0));
const shelfHtml=()=>shelfBooks().map(bookCard).join('')+(shelfQuery?'':addTile('data-ws="add-pdf-to"',L('PDF যোগ করো','Add a PDF')));
const chips=(list,current,action)=>list.length>1?`<div class="chips" role="group">${[['',L('সব','All')],...list.map(x=>[x,x])].map(([v,l])=>`<button type="button" data-ws="${action}" data-name="${esc(v)}" aria-pressed="${v===current}" ${v?`${KEEP} style="--ink-c:${esc(inkOf(v))}"`:''}>${esc(l)}</button>`).join('')}</div>`:'';
window.libraryHTML=function(){
 const subjects=[...new Set(allBooks.map(subOf))];if(shelfSubject&&!subjects.includes(shelfSubject))shelfSubject='';
 setTimeout(makeCovers,60);
 return `<div class="page-bar">${chips(subjects,shelfSubject,'shelf-subject')||`<p>${L('তোমার বইগুলো এই ডিভাইসেই থাকে।','Your books stay on this device.')}</p>`}<input class="field search" type="search" id="wsShelfSearch" value="${esc(shelfQuery)}" placeholder="${L('বই খুঁজো','Search books')}" aria-label="${L('বই খুঁজো','Search books')}"></div><div class="shelf" id="wsShelf">${shelfHtml()}</div>`;
};
// First pages become covers. Runs one book at a time, after the page is visible.
let covering=false;const coverTried=new Set();
async function makeCovers(){
 if(covering||!window.ektuReader)return;covering=true;
 try{for(const b of allBooks.filter(b=>!b.cover&&b.blob&&!coverTried.has(b.id))){
  if(!['library','dashboard','subjects'].includes(currentPage))break;
  coverTried.add(b.id);
  try{
   const c=await window.ektuReader.cover(b.blob),fresh=(await getAll('books')).find(x=>x.id===b.id);if(!fresh)continue;
   const next={...fresh,cover:c.image,pageCount:fresh.pageCount||c.pages};await put('books',next);
   allBooks=allBooks.map(x=>x.id===b.id?next:x);
   document.querySelectorAll(`.book-open[data-id="${CSS.escape(b.id)}"]`).forEach(el=>{const card=el.closest('.book');if(card)card.outerHTML=bookCard(next)});
  }catch(e){console.warn('Cover skipped',b.name,e)}
 }}finally{covering=false}
}
function addPdfFor(subject){addPdfModal();const f=document.getElementById('pdfSubject');if(f){f.value=subject||'';f.setAttribute('list','wsSubjects');f.insertAdjacentHTML('afterend',subjectList())}}
const subjectList=()=>`<datalist id="wsSubjects">${[...new Set([...allSubjects(),...BCS_SUBJECTS])].map(s=>`<option value="${esc(s)}">`).join('')}</datalist>`;

/* ---------- video classes ---------- */
let videoSubject='',videoState='all',videoQuery='',watching=false;
const videoPct=c=>c.completed?100:c.durationSeconds?Math.min(99,Math.round((c.lastSeconds||0)/c.durationSeconds*100)):0;
const thumb=c=>/^[\w-]{11}$/.test(c.videoId||'')?`<img src="https://i.ytimg.com/vi/${c.videoId}/mqdefault.jpg" alt="" loading="lazy" onerror="this.remove()">`:'';
function videoCard(c){
 const p=videoPct(c);
 return `<article class="video" style="--ink-c:${esc(inkOf(subOf(c)))}"><button type="button" class="video-face" data-ws="watch" data-id="${esc(c.id)}" aria-label="${esc(c.title)}"><em ${KEEP}>${esc(c.title)}</em>${thumb(c)}<span class="video-play">${svg('play')}</span>${c.kind==='playlist'?`<span class="video-kind">${L('প্লেলিস্ট','Playlist')}</span>`:''}<span class="video-bar"><i style="width:${p}%"></i></span></button><div class="book-info"><strong class="book-name" title="${esc(c.title)}">${esc(c.title)}</strong><button type="button" class="icon-btn" data-ws="video-menu" data-id="${esc(c.id)}" aria-label="${L('ক্লাসের মেনু','Class menu')}">${svg('more')}</button></div><span class="book-sub"><i class="dot"></i><span ${KEEP}>${esc(subOf(c))}</span>${c.completed?`, ${L('দেখা শেষ','watched')}`:c.lastSeconds?`, ${L(num(ytTime(c.lastSeconds))+' থেকে','from '+ytTime(c.lastSeconds))}`:''}</span></article>`;
}
const videoList=()=>allYoutubeClasses.filter(c=>(!videoSubject||subOf(c)===videoSubject)&&(videoState==='all'||(videoState==='done')===!!c.completed)&&(c.title+' '+subOf(c)).toLowerCase().includes(videoQuery.toLowerCase()));
const videoGrid=()=>videoList().map(videoCard).join('')||`<div style="grid-column:1/-1">${empty(L('কোনো ক্লাস মেলেনি','No classes match'),L('অন্য বিষয় বা শব্দ দিয়ে দেখো।','Try another subject or word.'))}</div>`;
window.youtubeRoomHTML=function(){
 if(watching){currentYoutubeClass=allYoutubeClasses.find(x=>x.id===currentYoutubeClass?.id)||null;if(currentYoutubeClass)return watchHtml(currentYoutubeClass);watching=false}
 currentYoutubeClass=null;
 if(!allYoutubeClasses.length)return empty(L('তোমার প্রথম ক্লাসটি যোগ করো','Add your first class'),L('YouTube video বা playlist-এর link দাও। বিষয় অনুযায়ী সাজানো থাকবে, আর যেখানে থামবে সেখান থেকেই আবার চলবে।','Paste a YouTube video or playlist link. Classes are sorted by subject and resume where you stopped.'),btn('btn-primary','data-action="yt-add-class"',L('＋ ক্লাস যোগ করো','＋ Add class')));
 const subjects=[...new Set(allYoutubeClasses.map(subOf))],next=allYoutubeClasses.filter(c=>c.lastSeconds>5&&!c.completed).sort((a,b)=>(b.lastWatched||0)-(a.lastWatched||0))[0],done=allYoutubeClasses.filter(c=>c.completed).length;
 return `${next?`<button type="button" class="resume-video" style="--ink-c:${esc(inkOf(subOf(next)))}" data-ws="watch" data-id="${esc(next.id)}"><span class="video-face"><em></em>${thumb(next)}<span class="video-play">${svg('play')}</span></span><span><small>${L('যেখানে থেমেছিলে','Where you stopped')}</small><strong ${KEEP}>${esc(next.title)}</strong><span>${L(num(ytTime(next.lastSeconds))+' থেকে চলবে','Resumes at '+ytTime(next.lastSeconds))}</span></span></button>`:''}
 <div class="page-bar">${chips(subjects,videoSubject,'video-subject')||'<span></span>'}<div class="row-btns"><select class="select" id="wsVideoState" aria-label="${L('অবস্থা','Status')}"><option value="all">${L('সব ক্লাস','All classes')}</option><option value="todo" ${videoState==='todo'?'selected':''}>${L('বাকি','To watch')}</option><option value="done" ${videoState==='done'?'selected':''}>${L(`দেখা শেষ (${num(done)})`,`Watched (${done})`)}</option></select><input class="field search" type="search" id="wsVideoSearch" value="${esc(videoQuery)}" placeholder="${L('ক্লাস খুঁজো','Search classes')}" aria-label="${L('ক্লাস খুঁজো','Search classes')}">${btn('btn-outline','data-ws="video-bulk"',L('একসঙ্গে অনেক','Add many'))}</div></div><div class="video-grid" id="wsVideos">${videoGrid()}</div>`;
};
function watchHtml(c){
 const same=allYoutubeClasses.filter(x=>subOf(x)===subOf(c)).sort((a,b)=>(a.addedAt||0)-(b.addedAt||0)),p=videoPct(c);
 return `<button type="button" class="back-link" data-ws="watch-back">${svg('left')} ${L('সব ক্লাস','All classes')}</button><div class="watch"><section><div class="yt-player-shell"><div class="yt-player-mount" id="youtubePlayerMount"></div></div>
 <div class="watch-bar"><div><h2 id="ytNowTitle" ${KEEP}>${esc(c.title)}</h2><p id="ytNowMeta">${esc(subOf(c))}, ${L(num(p)+'% দেখা',p+'% watched')}</p></div><div class="row-btns">${btn('btn-outline','data-action="yt-bookmark-time"',svg('bookmark')+L('সময় চিহ্ন','Mark time'))}${btn('btn-primary','data-action="yt-mark-complete"',L('দেখা শেষ','Mark watched'))}</div></div><div class="khata-bar big" style="--ink-c:${esc(inkOf(subOf(c)))}"><i id="ytCurrentProgress" style="width:${p}%"></i></div>
 <div class="panel watch-notes"><div class="panel-head"><div class="panel-title">${L('ক্লাস নোট','Class notes')}</div><span class="small muted" id="ytTimestampLabel">00:00</span></div><textarea class="textarea" id="ytNoteInput" placeholder="${L('এই মুহূর্তের কথা লিখে রাখো। সময়সহ জমা হবে।','Write a note. It is saved with the current time.')}" aria-label="${L('ক্লাস নোট','Class notes')}"></textarea>${btn('btn-primary','data-action="yt-save-note"',L('নোট রাখো','Save note'))}<div class="yt-notes" id="ytNotesList"></div></div></section>
 <aside class="panel watch-list"><div class="panel-title" ${KEEP}>${esc(subOf(c))}</div><div class="small muted">${L(`${num(same.filter(x=>x.completed).length)} / ${num(same.length)} দেখা শেষ`,`${same.filter(x=>x.completed).length} of ${same.length} watched`)}</div>${same.map((x,i)=>`<button type="button" class="${x.id===c.id?'is-now':''}" data-ws="watch" data-id="${esc(x.id)}"><b>${x.completed?svg('checkCircle'):num(i+1)}</b><span ${KEEP}>${esc(x.title)}</span></button>`).join('')}</aside></div>`;
}
window.bindYoutubeRoom=function(){if(watching&&currentYoutubeClass){renderYoutubeNotes();mountYoutubePlayer()}};
async function watch(cid){if(currentYoutubeClass)await saveYouTubeProgress();currentYoutubeClass=allYoutubeClasses.find(x=>x.id===cid)||null;ytLastSavedSeconds=Number(currentYoutubeClass?.lastSeconds||0);watching=!!currentYoutubeClass;if(currentPage==='youtube')await renderPage();else setPage('youtube');window.scrollTo(0,0)}
function videoForm(c){
 showModal(head(L('ক্লাস বদলাও','Edit class'))+`<form id="wsVideoForm" data-id="${esc(c.id)}"><div class="field-group"><label class="field-label">${L('ক্লাসের নাম','Class name')}</label><input class="field" name="title" required value="${esc(c.title)}"></div><div class="field-group"><label class="field-label">${L('বিষয়','Subject')}</label><input class="field" name="subject" list="wsSubjects" required value="${esc(subOf(c))}">${subjectList()}</div><label class="check-row"><input type="checkbox" name="completed" ${c.completed?'checked':''}><span>${L('দেখা শেষ','Watched')}</span></label><div class="mcqe-actions">${btn('btn-danger',`data-action="yt-delete" data-id="${esc(c.id)}"`,L('মুছে ফেলো','Delete'))}<button class="btn btn-primary" type="submit">${L('রাখো','Save')}</button></div></form>`);
}
function videoBulk(){
 showModal(head(L('একসঙ্গে অনেক ক্লাস','Add many classes'),L('প্রতি লাইনে একটি ক্লাস।','One class per line.'))+`<form id="wsVideoBulk"><div class="field-group"><label class="field-label">${L('নাম | link','Name | link')}</label><textarea class="textarea" name="lines" required style="min-height:170px" placeholder="${L('সন্ধি ক্লাস ১','Tense class 1')} | https://youtu.be/…"></textarea></div><div class="field-group"><label class="field-label">${L('বিষয়','Subject')}</label><input class="field" name="subject" list="wsSubjects" required value="${esc(videoSubject||'')}">${subjectList()}</div>${foot(L('যোগ করো','Add'))}</form>`);
}

/* ---------- timer ---------- */
const daily=()=>{const m=new Map();allSessions.forEach(x=>{if(x.kind==='Waste')return;const k=localDayKey(new Date(x.endAt||x.date||0));m.set(k,(m.get(k)||0)+sessionSeconds(x))});return m};
function streak(map=daily()){const d=new Date();let n=0;if(!map.has(localDayKey(d)))d.setDate(d.getDate()-1);while(map.has(localDayKey(d))){n++;d.setDate(d.getDate()-1)}return n}
const todayGoal=()=>allGoals.find(x=>x.id===localDayKey())||{targetMinutes:120,targetPages:10,targetMcq:20};
const TICKS=Array.from({length:60},(_,i)=>`<line x1="150" y1="${i%5?13:9}" x2="150" y2="${i%5?23:27}" transform="rotate(${i*6} 150 150)"/>`).join('');
window.activityHTML=function(){
 const map=daily(),today=map.get(localDayKey())||0,waste=todayWastedSeconds(),goal=(todayGoal().targetMinutes||120)*60,subjects=allSubjectsForTimer(),isBreak=activityClock.kind==='Waste';
 const week=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return {d,s:map.get(localDayKey(d))||0}}),max=Math.max(goal,...week.map(x=>x.s),1);
 return `<section class="dial-stage" data-dial data-kind="${isBreak?'break':'study'}"><div class="dial-top"><div class="seg" role="group"><button type="button" data-ws="kind" data-kind="Study" aria-pressed="${!isBreak}">${L('পড়া','Study')}</button><button type="button" data-ws="kind" data-kind="Waste" aria-pressed="${isBreak}">${L('বিরতি','Break')}</button></div><button type="button" class="icon-btn" data-ws="focus" aria-label="${L('পুরো পর্দা','Full screen')}">${svg('expand')}</button></div>
 <div class="dial"><svg viewBox="0 0 300 300" aria-hidden="true"><g class="dial-ticks">${TICKS}</g><circle class="dial-track" cx="150" cy="150" r="112"/><circle class="dial-hour" cx="150" cy="150" r="112" pathLength="3600" stroke-dasharray="0 3600" transform="rotate(-90 150 150)"/></svg><div class="dial-core"><div class="activity-display">00:00:00</div><span class="activity-status"></span></div></div>
 <input class="dial-name activity-label" id="activityNameMain" value="${esc(activityClock.activityName||'')}" placeholder="${L('এখন কী পড়ছ?','What are you studying?')}" aria-label="${L('এখন কী পড়ছ?','What are you studying?')}">
 <div class="dial-subjects">${subjects.map(s=>`<button type="button" data-ws="timer-subject" data-name="${esc(s)}" aria-pressed="${activityClock.subject===s}" style="--ink-c:${esc(inkOf(s))}" ${KEEP}>${esc(s)}</button>`).join('')}</div>
 <div class="dial-actions"><button type="button" class="dial-go activity-toggle" data-action="activity-toggle"></button><button type="button" class="dial-sub activity-stop" data-action="activity-stop">${L('সময় রাখো','Save time')}</button><button type="button" class="dial-sub activity-reset" data-action="activity-reset">${L('মুছো','Reset')}</button></div></section>
 <div class="grid two-col timer-under"><section class="panel"><div class="panel-head"><div class="panel-title">${L('এই সপ্তাহ','This week')}</div><span class="small muted">${L(`লক্ষ্য দিনে ${mins(goal)}`,`Goal ${mins(goal)} a day`)}</span></div><div class="week-bars" style="--goal:${goal/max*100}%">${week.map(x=>`<div title="${esc(fmtDay(x.d))}: ${mins(x.s)}"><span class="${x.s>=goal?'hit':''}" style="height:${x.s/max*100}%"></span><b>${x.s?num(Math.round(x.s/60)):''}</b><small>${fmtDay(x.d,{weekday:'short'})}</small></div>`).join('')}</div></section>
 <section class="panel timer-today"><div class="panel-title">${L('আজ','Today')}</div><dl><div><dt>${L('পড়েছ','Studied')}</dt><dd>${mins(today)}</dd></div><div><dt>${L('বিরতি','Break')}</dt><dd>${mins(waste)}</dd></div><div><dt>${L('টানা পড়ছ','Streak')}</dt><dd>${L(num(streak(map))+' দিন',streak(map)+' days')}</dd></div></dl></section></div>
 <section class="panel"><div class="panel-head"><div class="panel-title">${L('আগের হিসাব','History')}</div></div>${allSessions.slice().sort((a,b)=>(b.endAt||b.date||0)-(a.endAt||a.date||0)).slice(0,15).map(x=>`<div class="plain-row"><i class="dot" style="--ink-c:${x.kind==='Waste'?'#9AA5A0':esc(inkOf(x.subject||DEFAULT_SUBJECT))}"></i><div><strong ${KEEP}>${esc(x.activityName||x.label||L('পড়াশোনা','Study'))}</strong><span>${new Date(x.endAt||x.date).toLocaleString(locale(),{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})}${x.kind==='Waste'?`, ${L('বিরতি','break')}`:''}</span></div><b>${mins(sessionSeconds(x))}</b></div>`).join('')||empty(L('এখনো কোনো হিসাব নেই','No records yet'),L('টাইমার চালিয়ে “সময় রাখো” চাপলে এখানে আসবে।','Run the timer and press Save time.'))}</section>`;
};
const allSubjectsForTimer=()=>{const names=new Set([...meta().map(x=>x.name),...allBooks.map(subOf),...allSessions.map(x=>x.subject).filter(Boolean)]);return [...names].slice(0,12)};
window.updateActivityTimerUI=function(){
 const s=activityElapsed(),run=activityClock.running,clock=num(clockText(s)),each=(q,f)=>document.querySelectorAll(q).forEach(f);
 each('.activity-display',x=>{x.textContent=clock});
 each('.activity-toggle',x=>{x.textContent=run?L('থামাও','Pause'):s?L('আবার চালাও','Resume'):L('শুরু করো','Start')});
 each('.activity-stop',x=>{x.disabled=!s});each('.activity-reset',x=>{x.disabled=!s&&!run});
 each('.activity-status',x=>{x.textContent=run?(activityClock.kind==='Waste'?L('বিরতি চলছে','On a break'):L('পড়া চলছে','Studying')):s?L('থেমে আছে','Paused'):L('তৈরি','Ready')});
 each('.dial-hour',x=>x.setAttribute('stroke-dasharray',(s%3600)+' 3600'));
 each('.dial-ticks',g=>{[...g.children].forEach((t,i)=>t.classList.toggle('on',s>0&&i<=s%60))});
 each('[data-dial]',x=>{x.dataset.state=run?'running':s?'paused':'ready'});
 const chip=document.getElementById('timerChip');if(chip){chip.hidden=!s||currentPage==='activity';chip.dataset.run=String(run)}
 if(run&&!activityClock.interval)activityClock.interval=setInterval(updateActivityTimerUI,1000);
};
const keepClock=()=>{const {interval,...c}=activityClock;localStorage.setItem('bcsActivityClock',JSON.stringify(c))};
async function startTimerFor(subject){if(!activityClock.running&&!activityElapsed()){activityClock.subject=subject;activityClock.kind='Study';activityClock.activityName=subject;keepClock()}setPage('activity')}

/* ---------- calendar ---------- */
// Bangladesh's revised Bangla calendar (2019): 6 months of 31, then 30s, Falgun 29 (30 in a leap year).
const BN_MONTHS=['বৈশাখ','জ্যৈষ্ঠ','আষাঢ়','শ্রাবণ','ভাদ্র','আশ্বিন','কার্তিক','অগ্রহায়ণ','পৌষ','মাঘ','ফাল্গুন','চৈত্র'],BN_EN=['Boishakh','Joishtho','Asharh','Srabon','Bhadro','Ashwin','Kartik','Ogrohayon','Poush','Magh','Falgun','Choitro'];
function banglaDate(date){
 const y=date.getFullYear(),at=Date.UTC(y,date.getMonth(),date.getDate()),first=Date.UTC(y,3,14),start=at>=first?y:y-1;
 let n=Math.round((at-Date.UTC(start,3,14))/DAY),m=0;const leap=new Date(start+1,1,29).getMonth()===1,len=[31,31,31,31,31,31,30,30,30,30,leap?30:29,30];
 while(n>=len[m]){n-=len[m];m++}
 return {day:n+1,month:m,year:start-593,text:L(`${num(n+1)} ${BN_MONTHS[m]} ${num(start-593)}`,`${n+1} ${BN_EN[m]} ${start-593}`)};
}
let calOffset=0,calDay='';
function eventsByDay(){
 const m=new Map(),add=(k,e)=>{if(!k)return;if(!m.has(k))m.set(k,[]);m.get(k).push(e)};
 allTasks.forEach(t=>add(t.due,{type:'task',text:t.text,done:t.done,id:t.id,subject:subOf(t)}));
 allRevisions.forEach(r=>add(r.dueDate,{type:'revision',text:r.title,subject:subOf(r)}));
 allJobs.forEach(j=>{add(j.applyDeadline,{type:'deadline',text:j.title});add(j.examDate,{type:'exam',text:j.title})});
 allGoals.filter(g=>g.type==='studyPlan').forEach(g=>add(g.date||g.day||g.dateKey,{type:'plan',text:g.topic||g.chapter||g.title||g.subject,done:g.completed,subject:g.subject}));
 return m;
}
const EVENT_NAME={task:['কাজ','Task'],revision:['রিভিশন','Revision'],deadline:['আবেদনের শেষ দিন','Apply by'],exam:['পরীক্ষা','Exam'],plan:['পরিকল্পনা','Plan']};
window.calendarHTML=function(){
 const now=new Date(),base=new Date(now.getFullYear(),now.getMonth()+calOffset,1),y=base.getFullYear(),m=base.getMonth(),today=localDayKey(),map=daily(),ev=eventsByDay(),days=new Date(y,m+1,0).getDate(),lead=base.getDay();
 if(!calDay||!calDay.startsWith(localDayKey(base).slice(0,7)))calDay=calOffset===0?today:localDayKey(base);
 let total=0,active=0;const cells=Array.from({length:lead},()=>'<span class="cal-gap"></span>');
 for(let d=1;d<=days;d++){
  const date=new Date(y,m,d),k=localDayKey(date),s=map.get(k)||0,e=ev.get(k)||[],lvl=!s?0:s<1800?1:s<3600?2:s<7200?3:4;total+=s;if(s)active++;
  cells.push(`<button type="button" class="cal-day l${lvl}${k===today?' is-today':''}${k===calDay?' is-open':''}" data-ws="cal-day" data-day="${k}" aria-label="${esc(fmtDay(date))}, ${mins(s)}${e.length?', '+L(num(e.length)+'টি কাজ',e.length+' items'):''}"><b>${num(d)}</b>${s?`<span>${mins(s)}</span>`:''}<i class="cal-marks">${[...new Set(e.map(x=>x.type))].map(t=>`<u class="${t}"></u>`).join('')}</i></button>`);
 }
 while(cells.length%7)cells.push('<span class="cal-gap"></span>');
 const b1=banglaDate(base),b2=banglaDate(new Date(y,m,days)),names=isEn()?BN_EN:BN_MONTHS,week=Array.from({length:7},(_,i)=>new Date(2023,0,1+i).toLocaleDateString(locale(),{weekday:'short'}));
 return `<div class="cal"><section class="cal-sheet"><header><div><h2>${base.toLocaleDateString(locale(),{month:'long',year:'numeric'})}</h2><p>${names[b1.month]}${b1.month!==b2.month?' – '+names[b2.month]:''} ${num(b2.year)}</p></div><div class="row-btns">${calOffset?btn('btn-outline','data-ws="cal-now"',L('আজ','Today')):''}<button type="button" class="icon-btn" data-ws="cal-prev" aria-label="${L('আগের মাস','Previous month')}">${svg('left')}</button><button type="button" class="icon-btn" data-ws="cal-next" aria-label="${L('পরের মাস','Next month')}">${svg('right')}</button></div></header>
 <div class="cal-week">${week.map(w=>`<span>${w}</span>`).join('')}</div><div class="cal-grid">${cells.join('')}</div>
 <footer><span>${L(`এই মাসে ${num(active)} দিনে ${mins(total)} পড়েছ`,`${mins(total)} over ${active} days this month`)}</span><span class="cal-key"><u class="task"></u>${L('কাজ','Task')} <u class="revision"></u>${L('রিভিশন','Revision')} <u class="exam"></u>${L('পরীক্ষা ও শেষ দিন','Exam or deadline')}</span></footer></section><aside class="cal-side" id="wsCalSide">${dayHtml(calDay,map,ev)}</aside></div>`;
};
function dayHtml(k,map=daily(),ev=eventsByDay()){
 const d=new Date(k+'T12:00'),list=ev.get(k)||[],sessions=allSessions.filter(x=>localDayKey(new Date(x.endAt||x.date||0))===k&&x.kind!=='Waste');
 return `<h3>${fmtDay(d,{weekday:'long',day:'numeric',month:'long'})}</h3><p>${banglaDate(d).text}</p>${btn('btn-primary',`data-ws="cal-task" data-day="${k}"`,L('＋ এই দিনে কাজ রাখো','＋ Add a task'))}
 ${list.map(e=>`<div class="cal-item ${e.type}${e.done?' done':''}">${e.type==='task'?`<input type="checkbox" data-action="toggle-task" data-id="${esc(e.id)}" ${e.done?'checked':''} aria-label="${esc(e.text)}">`:'<u></u>'}<div><strong ${KEEP}>${esc(e.text)}</strong><span>${L(...EVENT_NAME[e.type])}</span></div></div>`).join('')}
 ${sessions.length?`<h4>${L(`পড়েছ ${mins(map.get(k)||0)}`,`Studied ${mins(map.get(k)||0)}`)}</h4>${sessions.map(x=>`<div class="cal-item"><i class="dot" style="--ink-c:${esc(inkOf(x.subject||DEFAULT_SUBJECT))}"></i><div><strong ${KEEP}>${esc(x.activityName||x.label||L('পড়াশোনা','Study'))}</strong><span>${mins(sessionSeconds(x))}</span></div></div>`).join('')}`:''}
 ${!list.length&&!sessions.length?`<p class="cal-none">${L('এই দিনে কিছু রাখা নেই।','Nothing on this day.')}</p>`:''}`;
}

/* ---------- dashboard ---------- */
window.dashboardHTML=function(){
 setTimeout(makeCovers,60);
 const h=new Date().getHours(),greet=h<5?L('শুভ রাত্রি','Good night'):h<12?L('শুভ সকাল','Good morning'):h<16?L('শুভ দুপুর','Good afternoon'):h<18?L('শুভ বিকেল','Good afternoon'):h<20?L('শুভ সন্ধ্যা','Good evening'):L('শুভ রাত্রি','Good evening');
 const map=daily(),key=localDayKey(),g=todayGoal(),time=Math.round((map.get(key)||0)/60),pages=allPageLogs.filter(x=>x.day===key).reduce((a,x)=>a+(x.pagesRead||0),0),mcq=allAttempts.filter(x=>localDayKey(new Date(x.date))===key).reduce((a,x)=>a+(x.total||0),0)+allQuestions.filter(q=>q.studiedAt&&localDayKey(new Date(q.studiedAt))===key).length;
 const book=allBooks.filter(b=>b.lastOpened&&b.status!=='সম্পন্ন').sort((a,b)=>b.lastOpened-a.lastOpened)[0]||allBooks[0],video=allYoutubeClasses.filter(c=>!c.completed).sort((a,b)=>(b.lastWatched||0)-(a.lastWatched||0))[0],left=allQuestions.filter(q=>!q.studiedAt).length;
 const due=[...allTasks.filter(t=>!t.done&&(!t.due||t.due<=key)).map(t=>({html:`<label class="check-row"><input type="checkbox" data-action="toggle-task" data-id="${esc(t.id)}"><span><strong ${KEEP}>${esc(t.text)}</strong><small>${t.due&&t.due<key?L('সময় পেরিয়েছে','Overdue'):`<span ${KEEP}>${esc(subOf(t))}</span>`}</small></span></label>`})),...allRevisions.filter(r=>r.dueDate<=key).map(r=>({html:`<button type="button" class="check-row" data-page="revisions">${svg('repeat')}<span><strong ${KEEP}>${esc(r.title)}</strong><small>${L('রিভিশন','Revision')}</small></span></button>`})),...allJobs.flatMap(j=>[['applyDeadline',L('আবেদনের শেষ দিন','Apply by')],['examDate',L('পরীক্ষা','Exam')]].map(([f,l])=>({n:dayDiff(j[f]),f:j[f],l,j}))).filter(x=>x.f&&x.n>=0&&x.n<=14).map(x=>({html:`<button type="button" class="check-row" data-page="jobs">${svg('briefcase')}<span><strong ${KEEP}>${esc(x.j.title)}</strong><small>${x.l}, ${x.n?L(num(x.n)+' দিন বাকি',x.n+' days left'):L('আজ','today')}</small></span></button>`}))];
 const goal=(v,t,label,unit)=>`<div class="goal"><div class="khata-bar big"><i style="width:${t?Math.min(100,v/t*100):0}%"></i></div><span>${label}</span><b>${num(v)}<small> / ${num(t||0)} ${unit}</small></b></div>`;
 const days=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return d}),names=allSubjects();
 const resume=(attrs,face,label,title,sub,ink)=>`<button type="button" class="resume" ${attrs} style="--ink-c:${esc(ink)}">${face}<span><small>${label}</small><strong ${KEEP}>${esc(title)}</strong><span>${sub}</span></span></button>`;
 return `<div class="hello"><div><h2>${greet}</h2><p>${fmtDay(new Date(),{weekday:'long',day:'numeric',month:'long'})}, ${banglaDate(new Date()).text}</p></div><button type="button" class="btn btn-primary" data-page="activity">${svg('clock')} ${L('টাইমার চালাও','Start the timer')}</button></div>
 <div class="dash"><section class="dash-main"><h3>${L('যেখানে থেমেছিলে','Where you stopped')}</h3><div class="resume-list">
 ${book?resume(`data-action="open-book" data-id="${esc(book.id)}"`,`<span class="book-face ${book.cover?'has-cover':''}">${book.cover?`<img src="${esc(book.cover)}" alt="">`:''}</span>`,L('বই','Book'),book.name.replace(/\.pdf$/i,''),book.currentPage?L(`পাতা ${num(book.currentPage)} থেকে`,`From page ${book.currentPage}`):L('শুরু থেকে','From the start'),inkOf(subOf(book))):resume('data-action="add-pdf"',`<span class="book-face"></span>`,L('বই','Book'),L('প্রথম PDF যোগ করো','Add your first PDF'),L('এই ডিভাইসেই থাকবে','It stays on this device'),INKS[2])}
 ${video?resume(`data-ws="watch" data-id="${esc(video.id)}"`,`<span class="video-face">${thumb(video)}<span class="video-play">${svg('play')}</span></span>`,L('ক্লাস','Class'),video.title,video.lastSeconds?L(num(ytTime(video.lastSeconds))+' থেকে','From '+ytTime(video.lastSeconds)):L('শুরু থেকে','From the start'),inkOf(subOf(video))):resume('data-action="yt-add-class"',`<span class="video-face"><span class="video-play">${svg('play')}</span></span>`,L('ক্লাস','Class'),L('YouTube ক্লাস যোগ করো','Add a YouTube class'),L('link দিলেই হবে','Just paste a link'),INKS[0])}
 ${allQuestions.length?resume('data-ws="study-all"',`<span class="mcq-face">${num(left)}</span>`,L('প্রশ্ন','Questions'),left?L('না পড়া প্রশ্ন পড়ো','Study unread questions'):L('সব প্রশ্ন পড়া শেষ','All questions studied'),L(`মোট ${num(allQuestions.length)}টি`,`${allQuestions.length} in total`),INKS[1]):resume('data-mcq-easy="bulk"',`<span class="mcq-face">${svg('plus')}</span>`,L('প্রশ্ন','Questions'),L('MCQ যোগ করো','Add MCQs'),L('CSV বা লেখা থেকে','From CSV or text'),INKS[1])}</div>
 <div class="dash-head"><h3>${L('আমার বিষয়','My subjects')}</h3>${names.length?`<button type="button" class="text-link" data-page="subjects">${L(`সব ${num(names.length)}টি দেখো`,`See all ${names.length}`)}</button>`:''}</div>${names.length?`<div class="khata-grid small">${names.slice(0,6).map(khata).join('')}</div>`:empty(L('বিষয় দিয়ে শুরু করো','Start with subjects'),L('বিষয় যোগ করলে বই, ক্লাস আর প্রশ্ন গুছিয়ে থাকবে।','Subjects keep your books, classes and questions in order.'),btn('btn-primary','data-ws="subject-bcs"',L('BCS-এর ১০টি বিষয় নাও','Use the 10 BCS subjects')))}</section>
 <aside class="dash-side"><section class="panel"><div class="dash-head"><h3>${L('আজকের লক্ষ্য','Today’s goal')}</h3><button type="button" class="text-link" data-page="goals">${L('বদলাও','Change')}</button></div>${goal(time,g.targetMinutes,L('পড়া','Study'),L('মি.','min'))}${goal(mcq,g.targetMcq,L('প্রশ্ন','Questions'),L('টি',''))}${goal(pages,g.targetPages,L('পাতা','Pages'),L('টি',''))}
 <div class="streak"><strong>${svg('flame')}${L(`টানা ${num(streak(map))} দিন`,`${streak(map)}-day streak`)}</strong><div>${days.map(d=>`<span class="${map.has(localDayKey(d))?'on':''}" title="${esc(fmtDay(d))}">${fmtDay(d,{weekday:'narrow'})}</span>`).join('')}</div></div></section>
 <section class="panel"><div class="dash-head"><h3>${L('আজ করতে হবে','To do today')}</h3><button type="button" class="text-link" data-action="new-task">${L('＋ কাজ','＋ Task')}</button></div>${due.slice(0,7).map(x=>x.html).join('')||`<p class="muted">${L('আজ কোনো কাজ বাকি নেই।','Nothing left for today.')}</p>`}</section></aside></div>`;
};

/* ---------- MCQ study mode ---------- */
let study=null;
window.startStudy=function(list,title){
 if(!list.length){toast(L('এখানে পড়ার মতো প্রশ্ন নেই','No questions here to study'));return}
 const first=list.findIndex(q=>!q.studiedAt);
 study={list,title,i:Math.max(0,first),picked:{},right:0,wrong:0};drawStudy();
};
function drawStudy(){
 let el=document.getElementById('studyMode');
 if(!el){el=document.createElement('div');el.id='studyMode';el.className='study';el.tabIndex=-1;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');document.body.appendChild(el);document.body.classList.add('no-scroll')}
 const q=study.list[study.i],p=study.picked[q.id],n=study.list.length;
 el.style.setProperty('--ink-c',inkOf(subOf(q)));
 el.innerHTML=`<header><button type="button" class="icon-btn" data-ws="study-close" aria-label="${L('বন্ধ করো','Close')}">${svg('left')}</button><div class="khata-bar big"><i style="width:${(study.i+1)/n*100}%"></i></div><span>${num(study.i+1)} / ${num(n)}</span></header>
 <main><p class="study-tag" ${KEEP}>${esc([subOf(q),q.topic,q.source].filter(Boolean).join(', '))}</p><h2 ${KEEP}>${esc(q.question)}</h2><div class="study-options">${['A','B','C','D'].map((k,i)=>`<button type="button" data-ws="study-pick" data-key="${k}" ${p?'disabled':''} class="${p?(k===q.answer?'right':k===p?'wrong':'off'):''}"><b>${isEn()?k:'কখগঘ'[i]}</b><span ${KEEP}>${esc(q[k.toLowerCase()]||'')}</span></button>`).join('')}</div>
 ${p?`<div class="study-why" aria-live="polite"><strong>${p===q.answer?L('ঠিক হয়েছে','Correct'):L(`সঠিক উত্তর: ${'কখগঘ'['ABCD'.indexOf(q.answer)]}`,`Correct answer: ${q.answer}`)}</strong>${q.explanation?`<p ${KEEP}>${esc(q.explanation)}</p>`:''}</div>`:''}</main>
 <footer><button type="button" class="btn btn-outline" data-ws="study-prev" ${study.i?'':'disabled'}>${L('আগের','Previous')}</button><span><b class="ok">${num(study.right)}</b> ${L('ঠিক','right')}, <b class="no">${num(study.wrong)}</b> ${L('ভুল','wrong')}</span><button type="button" class="btn btn-primary" data-ws="study-next">${study.i===n-1?L('শেষ','Finish'):L('পরের','Next')}</button></footer>`;
 el.focus({preventScroll:true});el.querySelector('main').scrollTop=0;
}
async function studyPick(k){
 const q=study.list[study.i];if(study.picked[q.id])return;study.picked[q.id]=k;const ok=k===q.answer;ok?study.right++:study.wrong++;
 q.studiedAt=Date.now();drawStudy();
 try{const row=allQuestions.find(x=>x.id===q.id);if(row){const next={...row,studiedAt:q.studiedAt,lastCorrect:ok};await put('questions',next);allQuestions=allQuestions.map(x=>x.id===q.id?next:x)}
  if(!ok){await refreshStores(['mistakes']);await addMistakesFromAttempt({questions:[{questionId:q.id,isCorrect:false,answer:k}]},[q])}}
 catch(e){console.error(e);toast(L('অগ্রগতি রাখা যায়নি','Progress was not saved'))}
}
async function studyClose(){const s=study;study=null;document.getElementById('studyMode')?.remove();document.body.classList.remove('no-scroll');await renderPage();if(s&&s.right+s.wrong)toast(L(`${num(s.right+s.wrong)}টি প্রশ্ন পড়েছ, ${num(s.right)}টি ঠিক`,`${s.right+s.wrong} studied, ${s.right} correct`))}

/* ---------- events ---------- */
const redraw=(sel,html)=>{const el=document.querySelector(sel);if(el)el.innerHTML=html};
const ws={
 menu:()=>document.body.classList.toggle('menu-open'),'menu-close':()=>document.body.classList.remove('menu-open'),
 subject:b=>{openSubject=b.dataset.name;subjectTab='books';currentPage==='subjects'?renderPage():setPage('subjects');window.scrollTo(0,0)},
 'subject-back':()=>{openSubject='';renderPage()},'subject-tab':b=>{subjectTab=b.dataset.tab;renderPage()},
 'subject-new':()=>subjectModal(),'subject-edit':()=>subjectModal(openSubject),
 'subject-bcs':async()=>{await saveMeta(list=>{const have=new Set([...list.map(x=>x.name),...allSubjects()]);return [...list,...BCS_SUBJECTS.filter(x=>!have.has(x)).map(name=>({name,ink:INKS[BCS_SUBJECTS.indexOf(name)]}))]});await renderPage();toast(L('BCS-এর বিষয়গুলো যোগ হয়েছে','BCS subjects added'))},
 'add-pdf-to':()=>addPdfFor(currentPage==='subjects'?openSubject:shelfSubject),
 'add-video-to':()=>{ytAddClassModal();const f=document.getElementById('ytSubject');if(f)f.value=openSubject},
 'shelf-subject':b=>{shelfSubject=b.dataset.name;renderPage()},
 study:()=>startStudy(allQuestions.filter(q=>subOf(q)===openSubject),openSubject),
 'study-all':()=>{const left=allQuestions.filter(q=>!q.studiedAt);startStudy(left.length?left:allQuestions.slice())},
 exam:()=>{const s=openSubject;currentPage='exam';document.querySelectorAll('.nav-btn[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page==='exam'));document.getElementById('pageTitle').textContent=titles.exam[0];renderPage().then(()=>{const f=document.getElementById('examSubject');if(f){f.value=s;f.dispatchEvent(new Event('change'))}})},
 'timer-for':()=>startTimerFor(openSubject),
 watch:b=>watch(b.dataset.id),'watch-back':async()=>{await saveYouTubeProgress();leaveYoutubeRoom();watching=false;currentYoutubeClass=null;await renderPage()},
 'video-subject':b=>{videoSubject=b.dataset.name;renderPage()},'video-menu':b=>{const c=allYoutubeClasses.find(x=>x.id===b.dataset.id);if(c)videoForm(c)},'video-bulk':videoBulk,
 kind:b=>{activityClock.kind=b.dataset.kind;keepClock();document.querySelectorAll('[data-ws=kind]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));document.querySelectorAll('[data-dial]').forEach(x=>{x.dataset.kind=b.dataset.kind==='Waste'?'break':'study'});updateActivityTimerUI()},
 'timer-subject':b=>{const on=activityClock.subject!==b.dataset.name;activityClock.subject=on?b.dataset.name:'';keepClock();document.querySelectorAll('[data-ws=timer-subject]').forEach(x=>x.setAttribute('aria-pressed',String(on&&x===b)))},
 focus:()=>{const el=document.querySelector('[data-dial]');if(!el)return;const on=!el.classList.contains('is-full');el.classList.toggle('is-full',on);document.body.classList.toggle('no-scroll',on);if(on)el.requestFullscreen?.().catch(()=>{});else if(document.fullscreenElement)document.exitFullscreen()},
 'cal-prev':()=>{calOffset--;renderPage()},'cal-next':()=>{calOffset++;renderPage()},'cal-now':()=>{calOffset=0;calDay='';renderPage()},
 'cal-day':b=>{calDay=b.dataset.day;document.querySelectorAll('.cal-day').forEach(x=>x.classList.toggle('is-open',x===b));redraw('#wsCalSide',dayHtml(calDay))},
 'cal-task':b=>{taskModal();document.getElementById('taskDue').value=b.dataset.day},
 'study-close':studyClose,'study-pick':b=>studyPick(b.dataset.key),
 'study-prev':()=>{if(study.i){study.i--;drawStudy()}},'study-next':()=>{if(study.i<study.list.length-1){study.i++;drawStudy()}else studyClose()}
};
document.addEventListener('click',async e=>{
 document.querySelectorAll('details.drop[open]').forEach(d=>{if(!d.contains(e.target)||e.target.closest('.drop-menu button'))d.open=false});
 const b=e.target.closest('[data-ws]');if(b&&ws[b.dataset.ws])try{await ws[b.dataset.ws](b)}catch(err){console.error(err);toast(L('কাজটি হয়নি: ','That did not work: ')+(err?.message||''))}
});
document.addEventListener('input',e=>{
 if(e.target.id==='wsShelfSearch'){shelfQuery=e.target.value.trim();redraw('#wsShelf',shelfHtml())}
 if(e.target.id==='wsVideoSearch'){videoQuery=e.target.value.trim();redraw('#wsVideos',videoGrid())}
 if(e.target.id==='activityNameMain'){activityClock.activityName=e.target.value.trim();keepClock()}
});
document.addEventListener('change',async e=>{
 if(e.target.id==='wsVideoState'){videoState=e.target.value;redraw('#wsVideos',videoGrid())}
 const c=e.target.dataset?.wsChapter;if(c){const x=allSyllabus.find(z=>z.id===c);if(x){await put('syllabus',{...x,status:e.target.checked?'সম্পন্ন':'চলমান',updatedAt:Date.now()});await renderPage()}}
});
document.addEventListener('submit',async e=>{
 const f=e.target;
 try{
 if(f.id==='wsSubjectForm'){
  e.preventDefault();const from=f.dataset.name,ink=f.elements.ink.value,to=(f.elements.merge?.value||f.elements.name.value).trim();if(!to)return;
  if(to!==from&&!f.elements.merge?.value&&allSubjects().includes(to)){toast(L('এই নামে বিষয় আছে। মেলাতে চাইলে নিচ থেকে বেছে নাও।','That subject exists. Use merge to combine them.'));return}
  if(from&&to!==from)await renameSubject(from,to);
  await saveMeta(list=>{const merged=!!f.elements.merge?.value,at=list.findIndex(x=>x.name===from);if(merged)return list.filter(x=>x.name!==from);if(at>=0){list[at]={...list[at],name:to,ink};return list}return [...list,{name:to,ink}]});
  openSubject=from?to:openSubject;closeModal();await renderPage();toast(L('বিষয় রাখা হয়েছে','Subject saved'));
 }
 if(f.id==='wsVideoForm'){e.preventDefault();const c=allYoutubeClasses.find(x=>x.id===f.dataset.id);if(!c)return;const next={...c,title:f.elements.title.value.trim(),subject:f.elements.subject.value.trim()||DEFAULT_SUBJECT,completed:f.elements.completed.checked};await put('youtubeClasses',next);closeModal();await renderPage();toast(L('ক্লাস রাখা হয়েছে','Class saved'))}
 if(f.id==='wsVideoBulk'){
  e.preventDefault();const subject=f.elements.subject.value.trim()||DEFAULT_SUBJECT,have=new Set(allYoutubeClasses.map(c=>c.videoId||c.playlistId)),rows=[],bad=[];
  f.elements.lines.value.split('\n').map(x=>x.trim()).filter(Boolean).forEach((line,i)=>{const link=(line.match(/https?:\/\/\S+/)||[])[0],p=link&&parseYouTubeLink(link);if(!p){bad.push(i+1);return}const key=p.videoId||p.playlistId;if(have.has(key))return;have.add(key);rows.push({id:id(),title:line.replace(link,'').replace(/[|\t\s–-]+$/,'').trim()||L(`${subject} ক্লাস ${num(rows.length+1)}`,`${subject} class ${rows.length+1}`),subject,...p,lastSeconds:0,durationSeconds:0,completed:false,notes:[],addedAt:Date.now()+i})});
  if(bad.length){toast(L(`${num(bad.join(', '))} নম্বর লাইনের link ঠিক নেই`,`Line ${bad.join(', ')} has no valid link`));return}
  await bulkWrite('youtubeClasses',{puts:rows});closeModal();await renderPage();toast(L(`${num(rows.length)}টি ক্লাস যোগ হয়েছে`,`${rows.length} classes added`));
 }}catch(err){console.error(err);toast(L('রাখা যায়নি: ','Not saved: ')+(err?.message||''))}
});
document.addEventListener('keydown',e=>{
 if(!study||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key.toLowerCase(),i='abcd'.indexOf(k)>=0?'abcd'.indexOf(k):'1234'.indexOf(k);
 if(e.key==='Escape')studyClose();else if(i>=0&&k.length===1)studyPick('ABCD'[i]);else if(e.key==='ArrowRight'||(e.key==='Enter'&&study.picked[study.list[study.i].id]&&!e.target.closest('button')))ws['study-next']();else if(e.key==='ArrowLeft')ws['study-prev']();
});
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement){document.querySelector('[data-dial].is-full')?.classList.remove('is-full');if(!study)document.body.classList.remove('no-scroll')}});
window.addEventListener('ektupori:languagechange',()=>{if(!db)return;if(study)drawStudy();else if(currentPage==='youtube'&&watching)updateActivityTimerUI();else renderPage()});
const baseSetPage=setPage;
setPage=function(page){if(page!=='subjects'||currentPage==='subjects')openSubject='';if(page!=='youtube')watching=false;baseSetPage(page);updateActivityTimerUI()};
})();
