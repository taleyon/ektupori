(function(){
"use strict";
// Question Bank: folders, filters, multi-select actions and Recycle Bin.
const PAGE_SIZE=50,TRASH_DAYS=30,DAY=86400000;
const view={folder:"",q:"",subject:"",topic:"",year:"",page:0};
const selected=new Set();
let lastClicked="",purged=false;

const svg=name=>'<svg class="app-ui-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#ep-icon-'+name+'"></use></svg>';
const inTrash=()=>view.folder==="trash";
const pool=()=>inTrash()?trashedQuestions:allQuestions;
const folderName=fid=>{const all=getMcqFolders(),f=all.find(x=>x.id===fid);if(!f)return "";const p=all.find(x=>x.id===f.parentId);return (p?p.name+"/":"")+f.name};
const subjectOf=q=>q.subject||"সাধারণ";
const distinct=(rows,get)=>[...new Set(rows.map(get).filter(Boolean).map(String))].sort((a,b)=>a.localeCompare(b,"bn",{numeric:true}));
const head=(title,sub="")=>'<div class="modal-head"><div><h3>'+title+'</h3>'+(sub?'<div class="small muted">'+sub+'</div>':'')+'</div><button class="modal-close" data-action="close-modal" aria-label="Close">×</button></div>';
const formActions=label=>'<div class="mcqe-actions"><button type="button" class="btn btn-outline" data-action="close-modal">বাতিল</button><button type="submit" class="btn btn-primary">'+label+'</button></div>';

function inFolder(){return inTrash()?trashedQuestions:allQuestions.filter(mcqFolderFilter(view.folder))}
function filtered(){
 const norm=window.ektuMcq.same,q=norm(view.q);
 const rows=inFolder().filter(x=>(!view.subject||subjectOf(x)===view.subject)&&(!view.topic||String(x.topic||"")===view.topic)&&(!view.year||String(x.year||"")===view.year)&&(!q||norm([x.question,x.a,x.b,x.c,x.d,x.topic,x.source].join(" ")).includes(q)));
 return rows.sort((a,b)=>inTrash()?b.deletedAt-a.deletedAt:(b.createdAt||0)-(a.createdAt||0)||(a.order||0)-(b.order||0));
}
function duplicates(rows){
 // Keep the oldest copy of each question; return the rest.
 const seen=new Set();return rows.slice().sort((a,b)=>(a.createdAt||0)-(b.createdAt||0)).filter(q=>{const k=window.ektuMcq.key(q);if(seen.has(k))return true;seen.add(k);return false});
}

function treeHtml(){
 const item=(key,label,count,iconName,depth=0)=>'<button type="button" class="ml-folder'+(view.folder===key?' is-active':'')+'" style="--depth:'+depth+'" data-ml="open" data-key="'+esc(key)+'" aria-current="'+(view.folder===key)+'">'+svg(iconName)+'<span'+(getMcqFolders().some(f=>f.id===key)?' data-preserve-language':'')+'>'+esc(label)+'</span><b>'+count+'</b></button>';
 return '<div class="ml-tree-head"><strong>Folder</strong><button type="button" class="btn btn-soft" data-ml="new-folder">＋ নতুন Folder</button></div><div class="ml-tree-list">'+
  item("","সব প্রশ্ন",allQuestions.length,"library")+
  mcqFolderTree().map(f=>item(f.id,f.name,allQuestions.filter(mcqFolderFilter(f.id)).length,"folder",f.depth)).join("")+
  item("none","Folder ছাড়া",allQuestions.filter(mcqFolderFilter("none")).length,"clipboardList")+
  item("trash","Recycle Bin",trashedQuestions.length,"repeat")+'</div>';
}
function headHtml(){
 const f=getMcqFolders().find(x=>x.id===view.folder),b=(action,label,cls="btn-outline")=>'<button type="button" class="btn '+cls+'" data-ml="'+action+'">'+label+'</button>';
 const title=f?folderName(f.id):inTrash()?"Recycle Bin":view.folder==="none"?"Folder ছাড়া প্রশ্ন":"সব প্রশ্ন";
 let actions="";
 if(f)actions=b("exam","Exam দাও","btn-primary")+(f.parentId?"":b("new-sub","＋ Sub-folder"))+b("rename","নাম বদলাও")+b("delete-folder","Folder মুছো","btn-danger");
 else if(inTrash())actions=trashedQuestions.length?b("empty-trash","Bin খালি করো","btn-danger"):"";
 else if(view.folder==="none"&&inFolder().length)actions=b("auto-folder","বিষয় অনুযায়ী Folder বানাও","btn-primary");
 return '<div class="panel-title"'+(f?' data-preserve-language':'')+'>'+esc(title)+'</div><div class="ml-actions">'+actions+'</div>'+(inTrash()?'<div class="small muted ml-note">'+TRASH_DAYS+' দিন পর প্রশ্নগুলো স্থায়ীভাবে মুছে যাবে।</div>':'');
}
function filterHtml(){
 const rows=inFolder(),select=(name,label,values)=>'<select class="select" data-ml-filter="'+name+'" aria-label="'+label+'"><option value="">'+label+'</option>'+values.map(v=>'<option value="'+esc(v)+'" '+(view[name]===v?'selected':'')+' data-preserve-language>'+esc(v)+'</option>').join('')+'</select>';
 return '<input class="field search" type="search" data-ml-filter="q" value="'+esc(view.q)+'" placeholder="প্রশ্ন, Option, টপিক খুঁজো" aria-label="প্রশ্ন খুঁজো">'+select("subject","সব বিষয়",distinct(rows,subjectOf))+select("topic","সব টপিক",distinct(rows,q=>q.topic))+select("year","সব সাল",distinct(rows,q=>q.year).reverse());
}
function listHtml(){
 const rows=filtered(),pages=Math.max(1,Math.ceil(rows.length/PAGE_SIZE));view.page=Math.min(view.page,pages-1);
 const shown=rows.slice(view.page*PAGE_SIZE,(view.page+1)*PAGE_SIZE),n=selected.size,pageAll=shown.length>0&&shown.every(q=>selected.has(q.id)),all=rows.length>0&&rows.every(q=>selected.has(q.id));
 const b=(action,label,cls="btn-outline")=>'<button type="button" class="btn '+cls+'" data-ml="'+action+'">'+label+'</button>';
 const bar='<div class="ml-bar'+(n?' has-selection':'')+'"><label class="ml-check"><input type="checkbox" data-ml-page '+(pageAll?'checked':'')+(shown.length?'':' disabled')+'><span>'+(n?n+'টি নির্বাচিত':'এই পাতার সব')+'</span></label><div class="ml-actions">'+
  (rows.length&&!all&&(n||rows.length>PAGE_SIZE)?b("select-all","সব "+rows.length+"টি নির্বাচন"):"")+
  (n?b("clear","নির্বাচন বাতিল")+(inTrash()?b("restore","ফিরিয়ে আনো","btn-primary")+b("purge","স্থায়ীভাবে মুছো","btn-danger"):b("move","Folder-এ সরাও","btn-primary")+b("tags","Tag বদলাও")+b("export","CSV Export")+b("trash","মুছে ফেলো","btn-danger")):
   (!inTrash()&&rows.length?b("select-dup","Duplicate খুঁজো")+b("select-batch","শেষ Import নির্বাচন"):""))+'</div></div>';
 const row=(q,i)=>'<div class="ml-row'+(selected.has(q.id)?' is-selected':'')+'"><input type="checkbox" data-ml-pick="'+esc(q.id)+'" '+(selected.has(q.id)?'checked':'')+' aria-label="প্রশ্ন নির্বাচন"><div class="ml-body"><div class="question-text ml-question">'+(view.page*PAGE_SIZE+i+1)+'. '+esc(q.question)+'</div><div class="ml-options question-text">'+["A","B","C","D"].map(k=>'<span class="'+(q.answer===k?'mcqe-right':'')+'">'+k+') '+esc(q[k.toLowerCase()]||"—")+'</span>').join('')+'</div><div class="v4-muted question-text">'+esc([folderName(q.folderId),subjectOf(q),q.topic,q.year,q.source].filter(Boolean).join(" · "))+'</div>'+(q.explanation?'<details class="v4-muted"><summary>ব্যাখ্যা দেখো</summary><div class="question-text">'+esc(q.explanation)+'</div></details>':'')+'</div>'+(inTrash()?'':'<button type="button" class="btn btn-outline ml-x" data-ml="trash-one" data-id="'+esc(q.id)+'" aria-label="প্রশ্ন মুছো">×</button>')+'</div>';
 const anyFilter=view.q||view.subject||view.topic||view.year;
 const empty='<div class="empty"><strong>'+(inTrash()?'Recycle Bin খালি':'কোনো প্রশ্ন নেই')+'</strong>'+(inTrash()?'':anyFilter?'Filter বদলে দেখো।':'উপরের “একসঙ্গে অনেক প্রশ্ন” থেকে এই Folder-এ প্রশ্ন যোগ করো।')+'</div>';
 const pager=pages>1?'<div class="ml-pager"><button type="button" class="btn btn-outline" data-ml="prev" '+(view.page?'':'disabled')+'>← আগের</button><span class="small muted">পাতা '+(view.page+1)+' / '+pages+' · মোট '+rows.length+'টি</span><button type="button" class="btn btn-outline" data-ml="next" '+(view.page<pages-1?'':'disabled')+'>পরের →</button></div>':'';
 return bar+(shown.map(row).join('')||empty)+pager;
}
window.questionBankHTML=function(){
 const known=new Set(getMcqFolders().map(f=>f.id));
 if(view.folder&&!["none","trash"].includes(view.folder)&&!known.has(view.folder))view.folder="";
 const alive=new Set(pool().map(q=>q.id));selected.forEach(x=>{if(!alive.has(x))selected.delete(x)});
 purgeOld();
 return '<div class="ml-layout" id="mcqLibrary"><aside class="panel ml-tree" id="mlTree">'+treeHtml()+'</aside><section class="panel ml-main"><div class="ml-head" id="mlHead">'+headHtml()+'</div><div class="toolbar" id="mlFilters">'+filterHtml()+'</div><div id="mlList">'+listHtml()+'</div></section></div>';
};
const drawList=()=>{const el=document.getElementById("mlList");if(el)el.innerHTML=listHtml()};
function drawAll(){for(const [k,fn] of [["mlTree",treeHtml],["mlHead",headHtml],["mlFilters",filterHtml],["mlList",listHtml]]){const el=document.getElementById(k);if(el)el.innerHTML=fn()}}
function openFolder(key){Object.assign(view,{folder:key,q:"",subject:"",topic:"",year:"",page:0});selected.clear();lastClicked=""}

async function purgeOld(){
 if(purged)return;purged=true;
 const old=trashedQuestions.filter(q=>Date.now()-q.deletedAt>TRASH_DAYS*DAY).map(q=>q.id);
 if(old.length)try{await bulkWrite("questions",{deletes:old});if(currentPage==="questionbank")await renderPage()}catch(e){console.error(e)}
}
// Every bulk change goes through here: one transaction, then a redraw; a failure changes nothing.
async function change(work,message){
 try{await work();selected.clear();closeModal();await renderPage();toast(message)}
 catch(e){console.error(e);toast("কাজটি হয়নি, প্রশ্ন আগের মতোই আছে: "+(e?.message||"অজানা সমস্যা"))}
}
const picked=()=>pool().filter(q=>selected.has(q.id));
const trash=rows=>{const now=Date.now();return bulkWrite("questions",{puts:rows.map(q=>({...q,deletedAt:now}))})};
async function editFolders(fn){await refreshStores(["settings"]);await put("settings",{id:"mcqFolders",folders:fn(getMcqFolders().slice()),updatedAt:Date.now()})}

function folderModal(mode){
 const f=getMcqFolders().find(x=>x.id===view.folder),title=mode==="rename"?"Folder-এর নাম বদলাও":mode==="new-sub"?"নতুন Sub-folder":"নতুন Folder";
 showModal(head(title,mode==="new-sub"?esc(f.name)+" Folder-এর ভেতরে তৈরি হবে":"")+'<form id="mlFolderForm" data-mode="'+mode+'"><div class="field-group"><label class="field-label">Folder-এর নাম</label><input class="field" name="name" maxlength="60" required value="'+(mode==="rename"?esc(f.name):"")+'" placeholder="যেমন: ৪৭তম BCS"></div>'+formActions("Save করো")+'</form>');
 document.querySelector('#mlFolderForm [name="name"]')?.focus();
}
function moveModal(){
 showModal(head(selected.size+"টি প্রশ্ন Folder-এ সরাও")+'<form id="mlMoveForm"><div class="field-group"><label class="field-label">Folder</label><select class="select" name="folderId" style="width:100%" data-preserve-language><option value="">Folder ছাড়া</option>'+mcqFolderOptions()+'</select></div><div class="field-group"><label class="field-label">অথবা নতুন Folder</label><input class="field" name="newFolder" maxlength="120" placeholder="যেমন: বাংলা/ব্যাকরণ"></div>'+formActions("সরাও")+'</form>');
}
function tagsModal(){
 showModal(head(selected.size+"টি প্রশ্নের Tag বদলাও","ফাঁকা ঘর বদলাবে না; আগের Tag থেকে যাবে।")+'<form id="mlTagForm"><div class="mcqe-form-grid">'+[["subject","বিষয়"],["topic","টপিক / অধ্যায়"],["year","সাল / Exam"],["source","উৎস"]].map(([n,l])=>'<div class="field-group"><label class="field-label">'+l+'</label><input class="field" name="'+n+'" placeholder="আগেরটাই থাকবে"></div>').join('')+'</div>'+formActions("Tag বসাও")+'</form>');
}
function deleteFolderModal(){
 const n=inFolder().length,subs=getMcqFolders().filter(f=>f.parentId===view.folder).length;
 showModal(head("Folder মুছবে?",esc(folderName(view.folder))+" · "+n+"টি প্রশ্ন"+(subs?" · "+subs+"টি Sub-folder":""))+'<div class="ml-choices"><button type="button" class="btn btn-outline" data-ml="folder-only">শুধু Folder মুছো, প্রশ্ন রেখে দাও</button>'+(n?'<button type="button" class="btn btn-danger" data-ml="folder-all">Folder মুছো, '+n+'টি প্রশ্ন Recycle Bin-এ পাঠাও</button>':'')+'</div>');
}
async function removeFolder(withQuestions){
 const key=view.folder,rows=inFolder(),now=Date.now();
 await change(async()=>{
  await bulkWrite("questions",{puts:rows.map(q=>({...q,folderId:"",...(withQuestions?{deletedAt:now}:{})}))});
  await editFolders(list=>list.filter(f=>f.id!==key&&f.parentId!==key));
  openFolder("");
 },withQuestions?"Folder মুছে গেছে, প্রশ্নগুলো Recycle Bin-এ আছে":"Folder মুছে গেছে, প্রশ্নগুলো Folder ছাড়া তালিকায় আছে");
}
function exportCsv(rows){
 const cell=v=>'"'+String(v??"").replace(/"/g,'""')+'"';
 const csv=["question,option_a,option_b,option_c,option_d,answer,explanation,subject,topic,year,source,folder",...rows.map(q=>[q.question,q.a,q.b,q.c,q.d,q.answer,q.explanation,subjectOf(q),q.topic,q.year,q.source,folderName(q.folderId)].map(cell).join(","))].join("\n");
 const url=URL.createObjectURL(new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"})),a=document.createElement("a");
 a.href=url;a.download="Ektu-Pori-MCQ-"+localDayKey()+".csv";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
 toast(rows.length+"টি প্রশ্ন Export হয়েছে");
}

const actions={
 open:b=>{openFolder(b.dataset.key);drawAll()},
 "new-folder":()=>folderModal("new-folder"),"new-sub":()=>folderModal("new-sub"),rename:()=>folderModal("rename"),
 "delete-folder":deleteFolderModal,"folder-only":()=>removeFolder(false),"folder-all":()=>removeFolder(true),
 exam:()=>{window.pendingExamFolder=view.folder;setPage("exam")},
 prev:()=>{view.page--;drawList()},next:()=>{view.page++;drawList()},
 clear:()=>{selected.clear();drawList()},
 "select-all":()=>{filtered().forEach(q=>selected.add(q.id));drawList()},
 "select-dup":()=>{const d=duplicates(filtered());if(!d.length){toast("এখানে কোনো Duplicate নেই");return}selected.clear();d.forEach(q=>selected.add(q.id));drawList();toast(d.length+"টি Duplicate নির্বাচিত; প্রতিটির সবচেয়ে পুরোনো কপি বাদ রাখা হয়েছে")},
 "select-batch":()=>{const rows=filtered(),last=rows.find(q=>q.batchId);if(!last){toast("এখানে Bulk Import করা প্রশ্ন নেই");return}selected.clear();rows.filter(q=>q.batchId===last.batchId).forEach(q=>selected.add(q.id));drawList()},
 move:moveModal,tags:tagsModal,export:()=>exportCsv(picked()),
 trash:async()=>{const rows=picked();if(rows.length&&confirm(rows.length+"টি প্রশ্ন Recycle Bin-এ পাঠাবে? "+TRASH_DAYS+" দিনের মধ্যে ফিরিয়ে আনা যাবে।"))await change(()=>trash(rows),rows.length+"টি প্রশ্ন Recycle Bin-এ গেছে")},
 "trash-one":async b=>{const q=allQuestions.find(x=>x.id===b.dataset.id);if(!q)return;try{await trash([q]);selected.delete(q.id);await refreshStores(["questions"]);drawAll();toast("প্রশ্নটি Recycle Bin-এ গেছে")}catch(e){console.error(e);toast("প্রশ্নটি মোছা যায়নি")}},
 restore:async()=>{const rows=picked();await change(()=>bulkWrite("questions",{puts:rows.map(({deletedAt,...q})=>q)}),rows.length+"টি প্রশ্ন ফিরে এসেছে")},
 purge:async()=>{const rows=picked();if(rows.length&&confirm(rows.length+"টি প্রশ্ন স্থায়ীভাবে মুছে যাবে। আর ফেরানো যাবে না। এগিয়ে যাবে?"))await change(()=>bulkWrite("questions",{deletes:rows.map(q=>q.id)}),rows.length+"টি প্রশ্ন স্থায়ীভাবে মুছে গেছে")},
 "empty-trash":async()=>{const n=trashedQuestions.length;if(confirm("Recycle Bin-এর "+n+"টি প্রশ্ন স্থায়ীভাবে মুছে যাবে। আর ফেরানো যাবে না। এগিয়ে যাবে?"))await change(()=>bulkWrite("questions",{deletes:trashedQuestions.map(q=>q.id)}),"Recycle Bin খালি হয়েছে")},
 "auto-folder":async()=>{
  const rows=inFolder(),names=distinct(rows,q=>subjectOf(q).replace(/\//g,"-"));
  if(!confirm(rows.length+"টি প্রশ্ন বিষয় অনুযায়ী "+names.length+"টি Folder-এ সাজানো হবে। এগিয়ে যাবে?"))return;
  await change(async()=>{const map=await window.ektuMcq.ensureFolders(names);await bulkWrite("questions",{puts:rows.map(q=>({...q,folderId:map.get(subjectOf(q).replace(/\//g,"-"))||""}))});openFolder("")},rows.length+"টি প্রশ্ন Folder-এ সাজানো হয়েছে");
 }
};
document.addEventListener("click",async e=>{
 const b=e.target.closest("[data-ml]");if(b&&actions[b.dataset.ml]){await actions[b.dataset.ml](b);return}
 const box=e.target.closest("[data-ml-pick]");if(!box)return;
 const key=box.dataset.mlPick,ids=filtered().map(q=>q.id),from=ids.indexOf(lastClicked),to=ids.indexOf(key);
 const range=e.shiftKey&&from>=0?ids.slice(Math.min(from,to),Math.max(from,to)+1):[key];
 range.forEach(x=>box.checked?selected.add(x):selected.delete(x));lastClicked=key;drawList();
 [...document.querySelectorAll("[data-ml-pick]")].find(x=>x.dataset.mlPick===key)?.focus();
});
document.addEventListener("change",e=>{
 if(e.target.matches("[data-ml-page]")){const on=e.target.checked;filtered().slice(view.page*PAGE_SIZE,(view.page+1)*PAGE_SIZE).forEach(q=>on?selected.add(q.id):selected.delete(q.id));drawList()}
});
// A filter change clears the selection, so bulk actions never touch questions that are out of sight.
document.addEventListener("input",e=>{const k=e.target.dataset?.mlFilter;if(!k)return;view[k]=e.target.value;view.page=0;selected.clear();drawList()});
document.addEventListener("submit",async e=>{
 const form=e.target;if(!["mlFolderForm","mlMoveForm","mlTagForm"].includes(form.id))return;e.preventDefault();
 const clean=k=>window.ektuMcq.canon(form.elements[k].value).trim();
 if(form.id==="mlFolderForm"){
  const name=clean("name").replace(/\//g,"-"),mode=form.dataset.mode,current=getMcqFolders().find(f=>f.id===view.folder),parentId=mode==="new-sub"?current.id:mode==="rename"?(current.parentId||""):"";
  if(!name)return;
  if(getMcqFolders().some(f=>(f.parentId||"")===parentId&&window.ektuMcq.same(f.name)===window.ektuMcq.same(name)&&!(mode==="rename"&&f.id===current.id))){toast("এই নামে Folder আগে থেকেই আছে");return}
  const fid=mode==="rename"?current.id:id();
  await change(async()=>{await editFolders(list=>mode==="rename"?list.map(f=>f.id===fid?{...f,name}:f):[...list,{id:fid,name,parentId,createdAt:Date.now()}]);await refreshStores(["settings"]);if(mode!=="rename")openFolder(fid)},mode==="rename"?"Folder-এর নাম বদলেছে":"Folder তৈরি হয়েছে");
 }else if(form.id==="mlMoveForm"){
  const rows=picked(),name=clean("newFolder");let target=form.elements.folderId.value;
  await change(async()=>{if(name)target=(await window.ektuMcq.ensureFolders([name])).get(name)||"";await bulkWrite("questions",{puts:rows.map(q=>({...q,folderId:target}))})},rows.length+"টি প্রশ্ন সরানো হয়েছে");
 }else{
  const rows=picked(),tags={};["subject","topic","year","source"].forEach(k=>{if(clean(k))tags[k]=clean(k)});
  if(!Object.keys(tags).length){toast("অন্তত একটি ঘর পূরণ করো");return}
  await change(()=>bulkWrite("questions",{puts:rows.map(q=>({...q,...tags}))}),rows.length+"টি প্রশ্নের Tag বদলেছে");
 }
});
window.ektuMcqLibrary={currentFolder:()=>view.folder,show:openFolder};
})();
