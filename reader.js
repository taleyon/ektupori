// PDF reader built on the bundled pdf.js: continuous pages, thumbnails, highlights, notes and automatic progress.
(function(){
"use strict";
const $=s=>document.getElementById(s),BASE='./vendor/pdfjs/';
const INK={yellow:'#FFD84A',green:'#7FD69A',pink:'#FF9DB5'};
const KEEP_RENDERED=8,DWELL_MS=6000;
let lib=null,doc=null,task=null,pages=[],zoom=1,fitWidth=800,token=0,current=1,watcher=null,thumbWatcher=null,saveTimer=0,dwellTimer=0,selection=null,resizeTimer=0,ready=false;
const prefs=(()=>{try{return JSON.parse(localStorage.getItem('ektupori-reader')||'{}')}catch{return {}}})();
const keepPrefs=()=>{try{localStorage.setItem('ektupori-reader',JSON.stringify(prefs))}catch{}};

async function pdfjs(){
 if(!lib){lib=await import(BASE+'pdf.min.mjs');lib.GlobalWorkerOptions.workerSrc=BASE+'pdf.worker.min.mjs'}
 return lib;
}
const load=async blob=>{const p=await pdfjs();return p.getDocument({data:await blob.arrayBuffer(),standardFontDataUrl:BASE+'standard_fonts/',isEvalSupported:false})};
async function cover(blob){
 const t=await load(blob),d=await t.promise;
 try{const page=await d.getPage(1),v=page.getViewport({scale:1}),view=page.getViewport({scale:320/v.width}),c=document.createElement('canvas');c.width=320;c.height=Math.min(480,Math.round(view.height));
  await page.render({canvasContext:c.getContext('2d'),viewport:view}).promise;return {image:c.toDataURL('image/jpeg',.78),pages:d.numPages}}
 finally{t.destroy()}
}

window.openReader=async function(bookId){
 const mine=++token,b=(await getAll('books')).find(x=>x.id===bookId);if(!b||mine!==token)return;
 await refreshStores(['notes','bookmarks']);
 selectedBook={...b,status:b.status==='সম্পন্ন'?b.status:'পড়ছি',lastOpened:Date.now()};await put('books',selectedBook);
 $('readerTitle').textContent=b.name.replace(/\.pdf$/i,'');$('readerSubject').textContent=b.subject||'';
 const el=$('reader');el.classList.add('active');document.body.classList.add('no-scroll');
 setTone(prefs.tone||'paper');showPanel(prefs.panel??innerWidth>1000);$('rdThumbs').hidden=true;
 if(!activityClock.running&&!activityElapsed()){activityClock.activityName=b.name.replace(/\.pdf$/i,'');activityClock.bookId=b.id;activityClock.subject=b.subject||''}
 document.querySelectorAll('.activity-label').forEach(x=>{x.value=activityClock.activityName});updateActivityTimerUI();
 $('rdPages').innerHTML=`<div class="rd-wait">${L('বইটি খুলছে…','Opening the book…')}</div>`;current=Math.max(1,Number(b.currentPage)||1);ready=false;
 await renderReaderNotes();
 try{
  task=await load(b.blob);if(mine!==token){task.destroy();return}
  task.onPassword=(give,why)=>{const p=prompt(why===2?L('পাসওয়ার্ড মেলেনি। আবার দাও:','Wrong password. Try again:'):L('এই PDF-এ পাসওয়ার্ড আছে:','This PDF has a password:'));if(p===null)task.destroy();else give(p)};
  doc=await task.promise;if(mine!==token)return;
  current=Math.min(current,doc.numPages);$('rdTotal').textContent=num(doc.numPages);$('rdPage').max=doc.numPages;
  if(selectedBook.pageCount!==doc.numPages){selectedBook={...selectedBook,pageCount:doc.numPages};await put('books',selectedBook)}
  zoom=prefs.zoom||1;await layout();ready=true;jump(current);renderReaderNotes();$('rdScroll').focus({preventScroll:true});
 }catch(e){
  if(mine!==token)return;console.error(e);
  $('rdPages').innerHTML=`<div class="rd-wait"><strong>${L('PDF-টি খোলা যায়নি','This PDF could not be opened')}</strong><span>${L('ফাইলটি নষ্ট বা লক করা থাকতে পারে।','The file may be damaged or locked.')}</span><button type="button" class="btn btn-outline" data-action="download-book" data-id="${esc(b.id)}">${L('ফাইলটি নামাও','Download the file')}</button></div>`;
 }
};
window.closeReader=async function(){
 token++;clearTimeout(dwellTimer);dwellTimer=0;clearTimeout(saveTimer);if(ready)await savePage();ready=false;
 watcher?.disconnect();thumbWatcher?.disconnect();pages=[];task?.destroy();task=doc=null;hidePop();
 $('rdPages').innerHTML='';$('rdThumbs').innerHTML='';$('reader').classList.remove('active');document.body.classList.remove('no-scroll');if(document.fullscreenElement)document.exitFullscreen();
 selectedBook=null;await renderPage();updateActivityTimerUI();
};

async function layout(){
 const p=await doc.getPage(1),v=p.getViewport({scale:1}),box=$('rdScroll'),room=box.clientWidth-(innerWidth<700?16:56);
 fitWidth=Math.min(room,innerWidth<700?room:900);const w=fitWidth*zoom,h=w*v.height/v.width;
 $('rdZoom').textContent=num(Math.round(zoom*100))+'%';
 watcher?.disconnect();pages.forEach(x=>x.render?.cancel());
 pages=Array.from({length:doc.numPages},(_,i)=>{const el=document.createElement('div');el.className='rd-page';el.dataset.page=i+1;el.style.width=w+'px';el.style.height=h+'px';return {n:i+1,el,state:0}});
 $('rdPages').replaceChildren(...pages.map(x=>x.el));
 watcher=new IntersectionObserver(list=>list.forEach(x=>{const pg=pages[x.target.dataset.page-1];if(pg){pg.near=x.isIntersecting;if(x.isIntersecting)draw(pg)}}),{root:box,rootMargin:'60% 0px'});
 pages.forEach(x=>watcher.observe(x.el));
}
async function draw(pg){
 if(pg.state)return;pg.state=1;const mine=token,d=doc;
 try{
  const page=await d.getPage(pg.n);if(mine!==token||!pages.includes(pg)||!pg.near){pg.state=0;return}
  const one=page.getViewport({scale:1}),scale=fitWidth*zoom/one.width,view=page.getViewport({scale});
  let dpr=Math.min(devicePixelRatio||1,2);const area=view.width*view.height*dpr*dpr;if(area>16e6)dpr*=Math.sqrt(16e6/area);
  pg.el.style.height=view.height+'px';
  const c=document.createElement('canvas');c.width=Math.floor(view.width*dpr);c.height=Math.floor(view.height*dpr);
  const marks=document.createElement('div');marks.className='rd-marks';const text=document.createElement('div');text.className='textLayer';text.style.setProperty('--scale-factor',scale);
  pg.render=page.render({canvasContext:c.getContext('2d'),viewport:view,transform:dpr===1?null:[dpr,0,0,dpr,0,0]});await pg.render.promise;
  if(!pages.includes(pg))return;pg.el.replaceChildren(c,marks,text);pg.state=2;paintMarks(pg);trim();
  await new lib.TextLayer({textContentSource:page.streamTextContent(),container:text,viewport:view}).render();
 }catch(e){if(e?.name!=='RenderingCancelledException'&&mine===token)console.warn('Page',pg.n,e);if(pg.state!==2)pg.state=0}
}
// Keep memory flat in long books: only pages close to the reader stay painted.
function trim(){const live=pages.filter(x=>x.state===2&&!x.near).sort((a,b)=>Math.abs(b.n-current)-Math.abs(a.n-current));while(live.length>KEEP_RENDERED){const x=live.shift();x.el.replaceChildren();x.state=0}}
const highlights=()=>allNotes.filter(n=>n.bookId===selectedBook?.id&&n.highlight);
function paintMarks(pg){const box=pg.el.querySelector('.rd-marks');if(!box)return;box.innerHTML=highlights().filter(n=>n.pageNumber===pg.n).flatMap(n=>(n.highlight.rects||[]).map(r=>`<i style="left:${+r[0]*100}%;top:${+r[1]*100}%;width:${+r[2]*100}%;height:${+r[3]*100}%;background:${INK[n.highlight.ink]||INK.yellow}"></i>`)).join('')}

function jump(n,smooth=false){if(!pages.length)return;n=Math.max(1,Math.min(pages.length,n));$('rdScroll').scrollTo({top:pages[n-1].el.offsetTop-12,behavior:smooth&&!matchMedia('(prefers-reduced-motion:reduce)').matches?'smooth':'auto'});setPage_(n)}
function setPage_(n){
 const moved=n!==current,from=current;current=n;$('rdPage').value=n;$('rdProgress').style.width=n/pages.length*100+'%';
 const saved=allBookmarks.some(x=>x.bookId===selectedBook?.id&&x.page===n);$('rdBookmark').setAttribute('aria-pressed',String(saved));
 if(document.activeElement!==$('readerNotePage'))$('readerNotePage').value=n;
 document.querySelectorAll('.rd-thumbs button').forEach(b=>b.classList.toggle('is-now',+b.dataset.n===n));
 if(!moved&&dwellTimer)return;
 clearTimeout(saveTimer);saveTimer=setTimeout(savePage,900);
 // A page counts as read only after staying on it, so jumping around does not inflate the daily goal.
 clearTimeout(dwellTimer);const id_=selectedBook?.id;dwellTimer=setTimeout(()=>{if(selectedBook?.id===id_&&current===n)logRead(n)},DWELL_MS);
}
async function savePage(){if(!selectedBook||!ready||selectedBook.currentPage===current)return;selectedBook={...selectedBook,currentPage:current,lastProgressAt:Date.now()};await put('books',selectedBook)}
async function logRead(n){const key=localDayKey(),logs=await getAll('pageLogs');if(logs.some(x=>x.day===key&&x.bookId===selectedBook?.id&&x.page===n))return;if(selectedBook)await put('pageLogs',{id:id(),bookId:selectedBook.id,day:key,date:Date.now(),page:n,fromPage:n-1,toPage:n,pagesRead:1})}

async function setZoom(z){if(!doc)return;zoom=Math.max(.5,Math.min(3,Math.round(z*20)/20));prefs.zoom=zoom;keepPrefs();const n=current;await layout();jump(n)}
function setTone(t){prefs.tone=t;keepPrefs();$('reader').dataset.tone=t;document.querySelectorAll('.rd-tones button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tone===t)))}
function showPanel(on){$('rdSide').hidden=!on;document.querySelector('[data-rd=panel]').setAttribute('aria-pressed',String(on))}
function tab(name){document.querySelectorAll('#rdSide [data-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===name)));document.querySelectorAll('#rdSide [data-panel]').forEach(s=>{s.hidden=s.dataset.panel!==name})}
function thumbs(){
 const box=$('rdThumbs');box.hidden=!box.hidden;document.querySelector('[data-rd=thumbs]').setAttribute('aria-pressed',String(!box.hidden));if(box.hidden||!doc)return;
 if(box.children.length!==doc.numPages){
  box.innerHTML=Array.from({length:doc.numPages},(_,i)=>`<button type="button" data-rd="go" data-n="${i+1}"><span></span><b>${num(i+1)}</b></button>`).join('');thumbWatcher?.disconnect();
  thumbWatcher=new IntersectionObserver(list=>list.forEach(async x=>{if(!x.isIntersecting)return;thumbWatcher.unobserve(x.target);const d=doc;try{const p=await d.getPage(+x.target.dataset.n),v=p.getViewport({scale:1}),view=p.getViewport({scale:180/v.width}),c=document.createElement('canvas');c.width=180;c.height=view.height;await p.render({canvasContext:c.getContext('2d'),viewport:view}).promise;x.target.firstElementChild.replaceChildren(c)}catch{}}),{root:box,rootMargin:'300px'});
  [...box.children].forEach(b=>thumbWatcher.observe(b));
 }
 setPage_(current);box.querySelector('.is-now')?.scrollIntoView({block:'center'});
}

window.renderReaderNotes=async function(){
 const mine=allNotes.filter(n=>n.bookId===selectedBook?.id).sort((a,b)=>(a.pageNumber||0)-(b.pageNumber||0)),marks=allBookmarks.filter(x=>x.bookId===selectedBook?.id).sort((a,b)=>a.page-b.page);
 $('readerBookmarkList').innerHTML=marks.length?`<h4>${L('চিহ্ন দেওয়া পাতা','Bookmarked pages')}</h4><div class="rd-marks-list">${marks.map(m=>`<button type="button" data-rd="go" data-n="${m.page}">${num(m.page)}</button>`).join('')}</div>`:'';
 $('readerNoteList').innerHTML=mine.length?`<h4>${L(`নোট ও দাগ (${num(mine.length)})`,`Notes and highlights (${mine.length})`)}</h4>`+mine.map(n=>`<div class="rd-note" ${n.highlight?`style="--mark:${INK[n.highlight.ink]||INK.yellow}"`:''}><button type="button" data-rd="go" data-n="${Number(n.pageNumber)||1}">${n.pageNumber?L('পাতা '+num(n.pageNumber),'Page '+n.pageNumber):L('বই','Book')}</button><button type="button" class="rd-note-x" data-rd="del-note" data-id="${esc(n.id)}" aria-label="${L('মুছো','Delete')}">×</button>${n.highlight?'':`<strong data-preserve-language>${esc(n.title)}</strong>`}<p data-preserve-language>${esc(n.text)}</p></div>`).join(''):'';
 pages.forEach(p=>{if(p.state===2)paintMarks(p)});
 if(!$('readerNotePage').value)$('readerNotePage').value=current;
};
async function toggleBookmark(){
 if(!selectedBook||!doc)return;const old=allBookmarks.find(x=>x.bookId===selectedBook.id&&x.page===current);
 if(old)await del('bookmarks',old.id);else await put('bookmarks',{id:id(),bookId:selectedBook.id,page:current,title:'পৃষ্ঠা '+current,createdAt:Date.now()});
 await refreshStores(['bookmarks']);setPage_(current);renderReaderNotes();toast(old?L('চিহ্ন সরানো হয়েছে','Bookmark removed'):L(`পাতা ${num(current)} চিহ্ন দেওয়া হয়েছে`,`Page ${current} bookmarked`));
}

/* text selection */
const hidePop=()=>{$('rdPop').hidden=true;selection=null};
function readSelection(){
 const s=getSelection();if(!s||s.isCollapsed||!s.rangeCount)return hidePop();
 const r=s.getRangeAt(0),page=(r.startContainer.parentElement||r.startContainer).closest?.('.rd-page'),text=s.toString().replace(/\s+/g,' ').trim();if(!page||!text)return hidePop();
 const box=page.getBoundingClientRect(),rects=[];
 for(const q of r.getClientRects()){if(q.width<2||q.height<2||q.bottom<box.top||q.top>box.bottom||q.width>box.width*.99)continue;
  const n=[(q.left-box.left)/box.width,(q.top-box.top)/box.height,q.width/box.width,q.height/box.height].map(v=>Math.round(Math.max(0,Math.min(1,v))*1e4)/1e4),last=rects[rects.length-1];
  if(last&&Math.abs(last[1]-n[1])<.004&&n[0]<=last[0]+last[2]+.01){last[2]=Math.max(last[0]+last[2],n[0]+n[2])-last[0];last[3]=Math.max(last[3],n[3])}else rects.push(n)}
 selection={text,rects,page:+page.dataset.page};const pop=$('rdPop'),at=r.getBoundingClientRect();pop.hidden=false;
 pop.style.left=Math.max(8,Math.min(innerWidth-pop.offsetWidth-8,at.left+at.width/2-pop.offsetWidth/2))+'px';pop.style.top=(at.top>pop.offsetHeight+70?at.top-pop.offsetHeight-8:at.bottom+8)+'px';
}
async function saveMark(ink){if(!selection||!selectedBook)return;const s=selection;await put('notes',{id:id(),title:'হাইলাইট',text:s.text,bookId:selectedBook.id,pageNumber:s.page,highlight:{ink,rects:s.rects},createdAt:Date.now(),updatedAt:Date.now()});await refreshStores(['notes']);getSelection().removeAllRanges();hidePop();renderReaderNotes()}

const acts={
 prev:()=>jump(current-1,true),next:()=>jump(current+1,true),go:b=>{jump(+b.dataset.n);if(innerWidth<900){$('rdThumbs').hidden=true;if(b.closest('#rdSide'))showPanel(false)}},
 in:()=>setZoom(zoom+.15),out:()=>setZoom(zoom-.15),fit:()=>setZoom(1),
 tone:b=>setTone(b.dataset.tone),bookmark:toggleBookmark,thumbs:()=>{thumbs();if(innerWidth>=700)relayout()},
 panel:()=>{const on=$('rdSide').hidden;showPanel(on);prefs.panel=on;keepPrefs();relayout()},
 full:()=>document.fullscreenElement?document.exitFullscreen():$('reader').requestFullscreen?.().catch(()=>{}),
 tab:b=>tab(b.dataset.tab),mark:b=>saveMark(b.dataset.ink),
 'sel-note':()=>{const s=selection;showPanel(true);tab('note');$('readerNoteText').value=s.text;$('readerNotePage').value=s.page;hidePop();$('readerNoteTitle').focus()},
 'sel-translate':()=>{const s=selection;showPanel(true);tab('tools');$('readerTranslator').open=true;$('translatorText').value=s.text;hidePop()},
 'sel-copy':async()=>{try{await navigator.clipboard.writeText(selection.text);toast(L('কপি হয়েছে','Copied'))}catch{toast(L('কপি করা যায়নি','Could not copy'))}hidePop()},
 'del-note':async b=>{if(!confirm(L('নোটটি মুছবে?','Delete this note?')))return;await del('notes',b.dataset.id);await refreshStores(['notes']);renderReaderNotes()}
};
const relayout=()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(async()=>{if(!doc||!ready)return;const n=current;await layout();jump(n)},180)};
const root=$('reader');
root.addEventListener('mousedown',e=>{if(e.target.closest('#rdPop'))e.preventDefault()});
root.addEventListener('click',e=>{const b=e.target.closest('[data-rd]');if(b&&acts[b.dataset.rd])acts[b.dataset.rd](b)});
root.addEventListener('change',e=>{if(e.target.id==='rdPage')jump(Number(e.target.value)||1)});
let frame=0;$('rdScroll').addEventListener('scroll',()=>{if(!$('rdPop').hidden)hidePop();if(frame||!ready)return;frame=requestAnimationFrame(()=>{frame=0;const box=$('rdScroll'),y=box.scrollTop+box.clientHeight*.35;let lo=0,hi=pages.length-1;while(lo<hi){const m=(lo+hi+1)>>1;pages[m].el.offsetTop<=y?lo=m:hi=m-1}if(pages.length&&lo+1!==current)setPage_(lo+1)})},{passive:true});
document.addEventListener('mouseup',e=>{if(root.classList.contains('active')&&e.target.closest?.('#rdScroll'))setTimeout(readSelection,10)});
$('rdScroll').addEventListener('touchend',()=>setTimeout(readSelection,350),{passive:true});
$('rdScroll').addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();setZoom(zoom+(e.deltaY<0?.1:-.1))}},{passive:false});
window.addEventListener('resize',()=>{if(root.classList.contains('active'))relayout()});
window.addEventListener('pagehide',()=>{if(ready)savePage()});
document.addEventListener('keydown',e=>{
 if(!root.classList.contains('active')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.ctrlKey||e.metaKey||document.getElementById('modalBackdrop').classList.contains('show'))return;
 if(e.key==='Escape'){if(!$('rdPop').hidden)hidePop();else if(!document.fullscreenElement)closeReader()}
 else if(e.key==='ArrowRight'||e.key==='PageDown'){e.preventDefault();jump(current+1)}else if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();jump(current-1)}
 else if(e.key==='+'||e.key==='=')setZoom(zoom+.15);else if(e.key==='-')setZoom(zoom-.15);else if(e.key.toLowerCase()==='b')toggleBookmark();
});
window.gotoBookmark=async id_=>{const b=allBookmarks.find(x=>x.id===id_);if(b)jump(b.page)};
window.ektuReader={cover,state:()=>({current,total:pages.length,zoom,drawn:pages.filter(x=>x.state===2).length})};
})();
