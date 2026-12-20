(function(){
"use strict";
const sampleBlock="১. বাংলাদেশের জাতীয় ফুল কোনটি?\nক) শাপলা\nখ) গোলাপ\nগ) জবা\nঘ) বেলি\nউত্তর: ক\nব্যাখ্যা: শাপলা বাংলাদেশের জাতীয় ফুল।\nবিষয়: বাংলাদেশ বিষয়াবলি\nটপিক: জাতীয় প্রতীক\nউৎস: BCS Preliminary";
const aiPrompt="আমি যে PDF / ছবি / লেখা দিচ্ছি, সেখান থেকে সব MCQ বের করে ঠিক নিচের Format-এ লিখে দাও। কোনো ভূমিকা, Table বা Markdown দেবে না।\n\n"+sampleBlock+"\n\nনিয়ম:\n- প্রতিটি প্রশ্নে ক্রমিক নম্বর ও ঠিক ৪টি Option (ক, খ, গ, ঘ) থাকবে।\n- উত্তর লাইনে শুধু ক/খ/গ/ঘ লিখবে।\n- মূল লেখায় উত্তর না থাকলে অনুমান করবে না; \"উত্তর:\" লাইনটি ফাঁকা রাখবে।\n- প্রশ্ন ও Option-এর লেখা বদলাবে না।\n- ব্যাখ্যা, বিষয়, টপিক, সাল, উৎস না জানা থাকলে সেই লাইন বাদ দেবে।";
const KEYS=["A","B","C","D"];
const KEY_MAP={A:"A",B:"B",C:"C",D:"D","ক":"A","খ":"B","গ":"C","ঘ":"D","1":"A","2":"B","3":"C","4":"D","১":"A","২":"B","৩":"C","৪":"D"};
const K="[a-dকখগঘ]",NUM="[0-9০-৯]";
const mcqEscape=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const keyOf=v=>KEY_MAP[String(v||"").toUpperCase()]||"";
const toInt=v=>Number(String(v).replace(/[০-৯]/g,d=>"০১২৩৪৫৬৭৮৯".indexOf(d)));
// Bengali য়/ড়/ঢ় arrive either as one character or as letter + nukta depending on the keyboard; store one form.
function canon(text){return String(text??"").replace(/\r\n?/g,"\n").replace(/[\u200B\uFEFF]/g,"").replace(/\u00A0/g," ").replace(/\u09AF\u09BC/g,"\u09DF").replace(/\u09A1\u09BC/g,"\u09DC").replace(/\u09A2\u09BC/g,"\u09DD")}
const same=v=>canon(v).replace(/\s+/g," ").trim().toLowerCase().replace(/[।.?？]+$/,"").trim();

// Returns {key} or {error}. A wrong guess here would teach a wrong answer, so anything ambiguous is an error.
function resolveAnswer(raw,options){
 const value=canon(raw).replace(/\*\*/g,"").trim();
 if(!value)return {error:"সঠিক উত্তর দেওয়া নেই"};
 const exact=options.findIndex(o=>o&&same(o)===same(value));
 const single=value.match(new RegExp("^[(\\[]?\\s*(?:option|অপশন)?\\s*("+K+"|[1-4১-৪])\\s*[)\\].।]?$","i"));
 if(single){
  const key=keyOf(single[1]);
  if(exact>=0&&KEYS[exact]!==key)return {error:"উত্তর “"+value+"” Option নম্বর নাকি Option-এর লেখা—স্পষ্ট নয়"};
  return {key};
 }
 if(exact>=0)return {key:KEYS[exact]};
 const lead=value.match(new RegExp("^[(\\[]?\\s*(?:option|অপশন)?\\s*("+K+")\\s*([)\\].।:ঃ–-]|\\s)\\s*(.+)$","i"));
 if(lead){
  const key=keyOf(lead[1]),rest=options.findIndex(o=>o&&same(o)===same(lead[3]));
  if(rest>=0)return KEYS[rest]===key?{key}:{error:"উত্তরের অক্ষর ও লেখা মিলছে না: “"+value+"”"};
  if(lead[2].trim()&&!new RegExp("^"+K+"([)\\].।,\\s]|$)","i").test(lead[3]))return {key};
 }
 return {error:"উত্তর বোঝা যায়নি: “"+value.slice(0,40)+"”"};
}

function finishItem(raw){
 const options=KEYS.map(k=>String(raw.options[k]||"").trim()),errors=[];
 let answer="";
 if(!raw.question.trim())errors.push("প্রশ্নের লেখা নেই");
 const missing=KEYS.filter((k,i)=>!options[i]);
 if(missing.length)errors.push("Option নেই: "+missing.join(", "));
 if(raw.extraOption)errors.push("৪টির বেশি Option আছে");
 if(raw.answerRaw){const r=resolveAnswer(raw.answerRaw,options);if(r.key)answer=r.key;else errors.push(r.error)}
 else if(raw.marks.length===1)answer=raw.marks[0];
 else errors.push("সঠিক উত্তর দেওয়া নেই");
 const onlyAnswerMissing=!answer&&errors.length===1;
 return {id:id(),question:raw.question.trim(),options,a:options[0],b:options[1],c:options[2],d:options[3],answer,
  explanation:raw.explanation.trim(),subject:raw.subject.trim(),topic:raw.topic.trim(),year:raw.year.trim(),source:raw.source.trim(),folder:raw.folder.trim(),
  line:raw.line,errors,onlyAnswerMissing};
}
const blankRaw=(line,num,defaults={})=>({line,num,question:"",options:{},marks:[],answerRaw:"",explanation:"",subject:"",topic:"",year:"",source:"",folder:"",...defaults});

const TAGS=[["explanation","ব্যাখ্যা|explanation|কারণ"],["subject","বিষয়|subject"],["topic","টপিক|অধ্যায়|chapter|topic"],["year","সাল|বছর|year"],["source","উৎস|পরীক্ষা|source|exam"],["folder","ফোল্ডার|folder"]].map(([k,names])=>[k,new RegExp("^(?:"+canon(names)+")\\s*[:：ঃ-]\\s*(.*)$","i")]);
const START_RE=new RegExp("^(?:প্রশ্ন|question|q)\\s*(?:নং|no\\.?)?[\\s#–-]*("+NUM+"*)\\s*[:：ঃ.)।-]\\s*(.*)$","i");
const NUMBERED_RE=new RegExp("^[(]?("+NUM+"{1,4})\\s*[.)।](?!"+NUM+")\\s*(.*)$");
const OPTION_RE=new RegExp("^[(\\[]?\\s*("+K+")\\s*(?:[)\\]।:ঃ]|\\.(?!\\S\\.)|[–-]\\s)\\s*(.*)$","i");
const ANSWER_WORD="(?:সঠিক\\s*উত্তর|উত্তর|উঃ|correct\\s*(?:answer|option)|answer|ans)";
const ANSWER_RE=new RegExp("^"+ANSWER_WORD+"\\.?\\s*(?:[:：ঃ=–-]\\s*(.*)|\\s[(\\[]?("+K+")[)\\].]?)$","i");
const INLINE_ANSWER_RE=new RegExp("\\s+[(\\[]?"+ANSWER_WORD+"\\.?\\s*[:：ঃ=–-]\\s*([^\\])]+(?:\\)\\s*\\S.*)?)[)\\]]?$","i");
const KEY_HEAD_RE=/^(?:উত্তর\s*মালা|উত্তর\s*পত্র|সঠিক\s*উত্তর\s*সমূহ|answer\s*keys?|answers)\s*[:：ঃ-]?\s*(.*)$/i;
const MARK_RE=/^[✓✔✅☑*]+\s*|\s*(?:[✓✔✅☑*]+|\((?:সঠিক|correct)\))$/i;

function answerPairs(line){
 const re=new RegExp("("+NUM+"{1,4})\\s*[.)।:=–-]*\\s*[(\\[]?("+K+")[)\\]]?(?=[\\s,;|।.]|$)","gi"),pairs=[];
 const rest=line.replace(re,(m,n,k)=>{pairs.push([toInt(n),k]);return ""});
 return /^[\s,;|।.]*$/.test(rest)?pairs:[];
}
// Finds "ক) .. খ) .. গ) .." on one line, strictly in order and in one script.
function splitOptions(text,fromKey){
 const start=KEYS.indexOf(fromKey),parts=[];let pos=0,bangla=null;
 for(let i=start;i<4;i++){
  const letters=bangla===null?[KEYS[i]+KEYS[i].toLowerCase(),"কখগঘ"[i]].join(""):bangla?"কখগঘ"[i]:KEYS[i]+KEYS[i].toLowerCase();
  const re=new RegExp("(^|\\s)([✓✔✅☑*]?)[(\\[]?(["+letters+"])\\s*(?:[)\\]]|[.।:ঃ](?=\\s))\\s*","g");
  re.lastIndex=pos;const m=re.exec(text);if(!m)break;
  if(bangla===null)bangla="কখগঘ".includes(m[3]);
  if(parts.length)parts[parts.length-1].text=text.slice(pos,m.index);
  parts.push({key:KEYS[i],marked:!!m[2],at:m.index});pos=re.lastIndex;
 }
 if(parts.length)parts[parts.length-1].text=text.slice(pos);
 return parts;
}
function setOption(cur,key,text,marked){
 let t=text.trim();
 if(/^\*\*.+\*\*$/.test(t)){marked=true}
 t=t.replace(/\*\*/g,"").trim();
 if(MARK_RE.test(t)&&t.replace(MARK_RE,"").trim()){marked=true;t=t.replace(MARK_RE,"").replace(MARK_RE,"").trim()}
 cur.options[key]=t;cur.lastOption=key;if(marked&&!cur.marks.includes(key))cur.marks.push(key);
}
function addOptions(cur,parts){
 const last=parts[parts.length-1],m=last.text.match(INLINE_ANSWER_RE);
 if(m){last.text=last.text.slice(0,m.index);cur.answerRaw=m[1].trim()}
 parts.forEach(p=>setOption(cur,p.key,p.text,p.marked));
}
function parseBlockMcq(text){
 const lines=canon(text).split("\n"),raws=[],ignored=[];
 let cur=null,defaults={},sectionStart=0,keyMode=false,blankBefore=true,field="";
 const complete=c=>c&&KEYS.every(k=>c.options[k]);
 const commit=()=>{
  if(cur){
   if(!cur.num&&!Object.keys(cur.options).length&&!cur.answerRaw){if(cur.question)ignored.push({line:cur.line,text:cur.question})}
   else raws.push(cur);
  }
  cur=null;field="";
 };
 const begin=(line,num,q)=>{
  commit();cur=blankRaw(line,num,defaults);
  const parts=splitOptions(q,"A");
  if(parts.length===4&&parts[0].at>0){cur.question=q.slice(0,parts[0].at).trim();addOptions(cur,parts)}else cur.question=q.replace(/\*\*/g,"").trim();
  field="question";
 };
 const applyKey=pairs=>{
  const section=raws.slice(sectionStart),count={};section.forEach(r=>{if(r.num)count[r.num]=(count[r.num]||0)+1});
  pairs.forEach(([n,k])=>{if(count[n]===1){const r=section.find(x=>x.num===n);if(!r.answerRaw)r.answerRaw=k}});
 };
 // Unnumbered question: options must follow before any other recognised line.
 const optionsAhead=i=>{for(let j=i+1,seen=0;j<lines.length&&seen<5;j++){const l=lines[j].trim();if(!l)continue;seen++;const o=l.match(OPTION_RE);if(o)return keyOf(o[1])==="A";if(ANSWER_RE.test(l)||NUMBERED_RE.test(l)||START_RE.test(l))return false}return false};
 for(let i=0;i<lines.length;i++){
  let line=lines[i].trim();
  if(!line||/^[-=_*]{3,}$/.test(line)){blankBefore=true;continue}
  const wasBlank=blankBefore;blankBefore=false;
  let section=false;
  if(/^#+\s*/.test(line)){line=line.replace(/^#+\s*/,"");section=true}
  line=line.replace(/^(?:[-•➤>]|👉)\s+/,"");
  if(/^\*\*[^*]+\*\*/.test(line)&&!OPTION_RE.test(line))line=line.replace(/\*\*/g,"").trim();
  let m=line.match(KEY_HEAD_RE);
  if(m&&(!m[1]||answerPairs(m[1]).length)){commit();keyMode=true;applyKey(answerPairs(m[1]));continue}
  const pairs=answerPairs(line);
  if(pairs.length&&(keyMode||pairs.length>1)){commit();keyMode=true;applyKey(pairs);continue}
  if(keyMode){keyMode=false;sectionStart=raws.length}
  const bare=line.replace(/^[✅☑✔✓]\s*/,"");
  m=bare.match(ANSWER_RE);
  if(m&&cur){cur.answerRaw=(m[1]??m[2]??"").trim();field="answer";continue}
  const tag=TAGS.map(([k,re])=>[k,bare.match(re)]).find(x=>x[1]);
  if(tag&&(section||!cur||cur.num||Object.keys(cur.options).length)){
   const [k,found]=tag,value=found[1].replace(/\*\*/g,"").trim();
   if((section||!cur)&&k!=="explanation"){commit();defaults={...defaults,[k]:value}}else if(cur){cur[k]=value;field=k}
   continue;
  }
  m=line.match(START_RE)||line.match(NUMBERED_RE);
  if(m){begin(i+1,m[1]?toInt(m[1]):0,m[2]);if(!cur.num)cur.num=-1;continue}
  const marked=/^[✓✔✅☑*](?!\*)\s*/.test(line),optLine=marked?line.replace(/^[✓✔✅☑*]\s*/,""):line;
  m=optLine.match(OPTION_RE);
  if(m&&cur&&!(complete(cur)&&field==="explanation")){
   const key=keyOf(m[1]);
   if(!cur.options[key]){
    const parts=splitOptions(optLine,key);
    if(parts.length&&parts[0].at===0){parts[0].marked=parts[0].marked||marked;addOptions(cur,parts)}else addOptions(cur,[{key,text:m[2],marked}]);
    field="option";continue;
   }
  }
  if(cur&&complete(cur)&&field==="option"&&/^[(\[]?[eঙ]\s*[)\].]/i.test(line)){cur.extraOption=true;continue}
  if(!cur||((cur.answerRaw||complete(cur))&&wasBlank&&optionsAhead(i))){begin(i+1,0,line);continue}
  if(!Object.keys(cur.options).length&&!cur.answerRaw){
   // A heading followed by a blank line is not part of the next unnumbered question.
   if(!cur.num&&wasBlank&&optionsAhead(i))begin(i+1,0,line);else cur.question=(cur.question+" "+line).trim();
  }else if(field==="explanation")cur.explanation=(cur.explanation+" "+line).trim();
  else if(field==="option"&&!wasBlank)cur.options[cur.lastOption]+=" "+line;
  else ignored.push({line:i+1,text:line});
 }
 commit();
 return {items:raws.map(finishItem),ignored};
}

const HEAD={question:["question","প্রশ্ন","q"],a:["option_a","a","option1","option_1","ক","উত্তর_ক"],b:["option_b","b","option2","option_2","খ","উত্তর_খ"],c:["option_c","c","option3","option_3","গ","উত্তর_গ"],d:["option_d","d","option4","option_4","ঘ","উত্তর_ঘ"],answer:["answer","correct_answer","সঠিক_উত্তর","উত্তর"],explanation:["explanation","ব্যাখ্যা"],subject:["subject","বিষয়"],topic:["topic","chapter","অধ্যায়","টপিক"],year:["year","সাল","বছর"],source:["source","উৎস","exam","পরীক্ষা"],folder:["folder","ফোল্ডার"]};
for(const k in HEAD)HEAD[k]=HEAD[k].map(canon);
function parseTableMcq(text){
 const clean=canon(text).trim();if(!clean)return null;
 const first=clean.split("\n")[0];
 let rows;
 if(!first.includes("\t")&&(first.match(/\|/g)||[]).length>=5)rows=clean.split("\n").filter(l=>l.trim()&&!/^[\s|:-]+$/.test(l)).map(l=>l.trim().replace(/^\||\|$/g,"").split("|").map(c=>c.trim()));
 else rows=parseDelimited(clean);
 if(!rows.length)return null;
 const heads=rows[0].map(h=>canon(norm(h))),hasHead=heads.some(h=>HEAD.question.includes(h))&&heads.some(h=>HEAD.answer.includes(h)||HEAD.a.includes(h));
 const idx={};let order=0;
 for(const k in HEAD)idx[k]=hasHead?heads.findIndex(h=>HEAD[k].includes(h)):order++;
 if(!hasHead&&!(rows[0].length>=6&&!resolveAnswer(rows[0][5],rows[0].slice(1,5)).error))return null;
 const items=[];
 rows.slice(hasHead?1:0).forEach((row,r)=>{
  const get=k=>idx[k]>=0?String(row[idx[k]]||"").trim():"";
  const raw=blankRaw(r+(hasHead?2:1),r+1);
  ["question","explanation","subject","topic","year","source","folder"].forEach(k=>raw[k]=get(k));
  raw.options={A:get("a"),B:get("b"),C:get("c"),D:get("d")};raw.answerRaw=get("answer");
  items.push(finishItem(raw));
 });
 return {items,ignored:[]};
}
function parseEasyMcq(text){return parseTableMcq(text)||parseBlockMcq(text)}

// Options are part of the identity: "কোনটি শুদ্ধ বানান?" is asked many times with different options.
function mcqKey(q){return same(q.question)+"|"+[q.a,q.b,q.c,q.d].map(same).sort().join("|")}
const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ep-icon-'+name+'"></use></svg>';
const checkIcon='<svg class="mcqe-check-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#ep-icon-checkCircle"></use></svg> ';
const choice=(action,iconName,title,text,cta)=>'<button type="button" class="mcqe-choice" data-mcq-easy="'+action+'"><span class="mcqe-icon">'+icon(iconName)+'</span><strong>'+title+'</strong><small>'+text+'</small><em>'+cta+'</em></button>';
const modalHead=(title,sub)=>'<div class="modal-head"><div><h3>'+title+'</h3><div class="small muted">'+sub+'</div></div><button class="modal-close" data-action="close-modal" aria-label="Close">×</button></div>';
function mcqStudioHtml(){
 return '<section class="mcqe-panel"><div class="mcqe-head"><div><div class="mcqe-kicker">QUESTION BUILDER</div><h3>MCQ Studio</h3><p>একটি প্রশ্ন লিখো, অনেকগুলো একসঙ্গে Paste করো, অথবা Sheet / File থেকে আনো।</p></div><div class="mcqe-count"><b>'+allQuestions.length+'</b><span>Saved MCQ</span></div></div><div class="mcqe-grid">'+
 choice("quick","clipboardList","একটি প্রশ্ন তৈরি","Question, চারটি Option, Answer ও Explanation লিখে Save করো।","Quick Add →")+
 choice("bulk","listChecks","একসঙ্গে অনেক প্রশ্ন","লেখা, Google Sheets বা CSV/TXT File—সব এক জায়গায়। Folder বেছে Save করো।","Bulk Add →")+
 choice("ai","bot","PDF / ছবি থেকে প্রশ্ন","Prompt কপি করে ChatGPT বা Claude-এ PDF/ছবির সঙ্গে দাও, উত্তরটি এখানে Paste করো।","Prompt কপি →")+
 '</div><div class="mcqe-foot"><span>'+checkIcon+'Duplicate Check</span><span>'+checkIcon+'ভুল প্রশ্ন আলাদা করে দেখায়</span><span>'+checkIcon+'উত্তরমালা Support</span></div></section>';
}
const folderField=selected=>'<div class="field-group"><label class="field-label">Folder</label><select class="select" name="folderId" style="width:100%" data-preserve-language><option value="">Folder ছাড়া</option>'+mcqFolderOptions(selected)+'</select></div><div class="field-group"><label class="field-label">অথবা নতুন Folder</label><input class="field" name="newFolder" maxlength="120" placeholder="যেমন: বাংলা/ব্যাকরণ"></div>';
const currentFolder=()=>{const f=currentPage==="questionbank"?window.ektuMcqLibrary?.currentFolder():"";return getMcqFolders().some(x=>x.id===f)?f:""};

// "বাংলা/ব্যাকরণ" -> folder id; creates what is missing. Two levels only.
async function ensureFolders(paths){
 await refreshStores(["settings"]);
 const folders=getMcqFolders().slice(),result=new Map();let changed=false;
 const find=(name,parentId)=>{
  let f=folders.find(x=>same(x.name)===same(name)&&(x.parentId||"")===parentId);
  if(!f){f={id:id(),name,parentId,createdAt:Date.now()};folders.push(f);changed=true}
  return f.id;
 };
 for(const path of paths){
  const parts=canon(path).split("/").map(x=>x.trim()).filter(Boolean);if(!parts.length)continue;
  const parent=find(parts[0],"");result.set(path,parts.length>1?find(parts.slice(1).join(" / "),parent):parent);
 }
 if(changed){await put("settings",{id:"mcqFolders",folders,updatedAt:Date.now()});await refreshStores(["settings"])}
 return result;
}

function addQuickModal(){
 showModal(modalHead("একটি MCQ তৈরি করো","প্রশ্নটি Save হলে Question Bank ও Exam—দুই জায়গাতেই পাওয়া যাবে।")+
 '<form id="mcqQuickForm"><div class="mcqe-form-grid"><div class="field-group mcqe-full"><label class="field-label">প্রশ্ন</label><textarea class="textarea" name="question" rows="3" placeholder="প্রশ্নটি লিখো..." required></textarea></div>'+
 KEYS.map(k=>'<div class="field-group"><label class="field-label">Option '+k+'</label><input class="field" name="opt'+k+'" placeholder="Option '+k+'" required></div>').join('')+
 '<div class="field-group"><label class="field-label">সঠিক উত্তর</label><select class="select" name="answer" required>'+KEYS.map(k=>'<option value="'+k+'">'+k+'</option>').join('')+'</select></div>'+
 '<div class="field-group"><label class="field-label">বিষয়</label><input class="field" name="subject" placeholder="যেমন: বাংলা সাহিত্য" value="সাধারণ"></div>'+
 folderField(currentFolder())+
 '<div class="field-group"><label class="field-label">টপিক / অধ্যায়</label><input class="field" name="topic" placeholder="যেমন: মধ্যযুগ"></div>'+
 '<div class="field-group"><label class="field-label">সাল / Exam</label><input class="field" name="year" placeholder="যেমন: ৪৫তম BCS"></div>'+
 '<div class="field-group mcqe-full"><label class="field-label">উৎস</label><input class="field" name="source" placeholder="যেমন: BCS Preliminary"></div>'+
 '<div class="field-group mcqe-full"><label class="field-label">ব্যাখ্যা (ঐচ্ছিক)</label><textarea class="textarea" name="explanation" rows="2" placeholder="সঠিক উত্তর কেন সঠিক?"></textarea></div></div>'+
 '<div class="mcqe-actions"><button type="button" class="btn btn-outline" data-action="close-modal">বাতিল</button><button type="submit" class="btn btn-primary">প্রশ্ন Save করো</button></div></form>');
}

// The draft survives Preview -> Edit, and an accidental close, until it is saved.
let draft=null,pending=[],ignoredLines=[],includeDuplicates=false,saving=false;
const newDraft=()=>({text:"",folderId:currentFolder(),newFolder:"",subject:"",topic:"",year:"",source:""});
function bulkModal(){
 if(!draft||!draft.text)draft=newDraft();
 showModal(modalHead("একসঙ্গে অনেক MCQ যোগ করো","Paste বা File দাও। Save করার আগে প্রতিটি প্রশ্ন যাচাই করে দেখানো হবে।")+
 '<form id="mcqBulkForm"><div class="field-group"><label class="field-label">প্রশ্নগুলো এখানে Paste করো</label><textarea name="text" class="textarea" style="min-height:190px" placeholder="'+mcqEscape(sampleBlock)+'">'+mcqEscape(draft.text)+'</textarea></div>'+
 '<div class="field-group"><label class="field-label">অথবা File (CSV / TSV / TXT, একাধিক দেওয়া যাবে)</label><input type="file" class="field" name="files" multiple accept=".csv,.tsv,.txt,.md,text/csv,text/plain,text/tab-separated-values"></div>'+
 '<div class="mcqe-form-grid">'+folderField(draft.folderId)+
 [["subject","বিষয়","যেমন: বাংলা সাহিত্য"],["topic","টপিক / অধ্যায়","যেমন: মধ্যযুগ"],["year","সাল / Exam","যেমন: ৪৫তম BCS"],["source","উৎস","যেমন: BCS Preliminary"]].map(([n,l,p])=>'<div class="field-group"><label class="field-label">'+l+'</label><input class="field" name="'+n+'" value="'+mcqEscape(draft[n])+'" placeholder="'+p+'"></div>').join('')+'</div>'+
 '<div class="small muted">উপরের Folder ও Tag শুধু সেই প্রশ্নে বসবে, যেগুলোতে নিজস্ব Tag লেখা নেই।</div>'+
 '<details class="mcqe-tip"><summary><b>কোন কোন Format চলবে?</b></summary><pre>'+mcqEscape(sampleBlock)+'</pre><small>• Option এক লাইনেও থাকতে পারে: ক) … খ) … গ) … ঘ) …<br>• উত্তর শেষে একসঙ্গে দিলেও চলবে: উত্তরমালা: ১.ক ২.খ ৩.গ<br>• সঠিক Option-এর পাশে ✓ দিলেও চলবে<br>• মাঝখানে “# ফোল্ডার: বাংলা/ব্যাকরণ” বা “# বিষয়: বাংলা” লিখলে পরের সব প্রশ্নে সেটি বসবে<br>• Sheet-এর Column: question, option_a, option_b, option_c, option_d, answer, explanation, subject, topic, year, source, folder</small><div><button class="btn btn-outline" type="button" data-mcq-easy="copy-sample">নমুনা কপি</button> <button class="btn btn-outline" type="button" data-action="download-template">CSV Template</button></div></details>'+
 '<div class="mcqe-actions"><button type="button" class="btn btn-outline" data-action="close-modal">বাতিল</button><button type="submit" class="btn btn-primary">যাচাই করো →</button></div></form>');
 const f=document.getElementById("mcqBulkForm");if(f)f.elements.newFolder.value=draft.newFolder;
}
function preparePending(parsed){
 ignoredLines=parsed.ignored;includeDuplicates=false;
 const seen=new Set(allQuestions.map(mcqKey));
 pending=parsed.items.map(q=>{
  const item={...q,picked:true};
  ["subject","topic","year","source"].forEach(k=>{if(!item[k])item[k]=canon(draft[k]).trim()});
  item.subject=item.subject||"সাধারণ";
  const key=mcqKey(item);item.duplicate=seen.has(key);if(!item.errors.length)seen.add(key);
  return item;
 });
}
const willSave=()=>pending.filter(q=>!q.errors.length&&q.picked&&(includeDuplicates||!q.duplicate));
const PREVIEW_LIMIT=100;
function previewModal(){
 const bad=pending.filter(q=>q.errors.length),dup=pending.filter(q=>!q.errors.length&&q.duplicate),good=pending.filter(q=>!q.errors.length&&!q.duplicate),count=willSave().length;
 const tile=(n,l)=>'<div><b>'+n+'</b><small>'+l+'</small></div>';
 const options=q=>'<small class="question-text">'+KEYS.map((k,i)=>'<span class="'+(q.answer===k?'mcqe-right':'')+'">'+k+') '+mcqEscape(q.options[i]||'—')+'</span>').join(' ')+'</small>';
 const row=q=>'<label class="mcqe-preview-row mcqe-pick"><input type="checkbox" data-mcq-pick="'+mcqEscape(q.id)+'" '+(q.picked?'checked':'')+'><span><b class="question-text">'+mcqEscape(q.question)+'</b>'+options(q)+'<small class="question-text">'+mcqEscape([q.folder,q.subject,q.topic,q.year].filter(Boolean).join(' · '))+'</small></span></label>';
 const list=(items,render)=>items.slice(0,PREVIEW_LIMIT).map(render).join('')+(items.length>PREVIEW_LIMIT?'<div class="small muted" style="padding:8px 0">আরও '+(items.length-PREVIEW_LIMIT)+'টি আছে।</div>':'');
 const scroll=document.getElementById("mcqePreview")?document.getElementById("modal").scrollTop:0;
 showModal('<div id="mcqePreview">'+modalHead("Save করার আগে দেখে নাও","সমস্যা থাকা প্রশ্ন Save হবে না; ঠিক করলে যোগ হবে।")+
 '<div class="mcqe-summary mcqe-summary-4">'+tile(pending.length,'মোট পাওয়া গেছে')+tile(good.length,'নতুন প্রশ্ন')+tile(dup.length,'Duplicate')+tile(bad.length,'সমস্যা আছে')+'</div>'+
 (bad.length?'<div class="mcqe-section mcqe-bad"><h4>যেগুলো ঠিক করতে হবে</h4>'+list(bad,q=>'<div class="mcqe-preview-row"><b class="question-text">'+mcqEscape(q.question||'(প্রশ্ন নেই)')+'</b>'+options(q)+'<small class="mcqe-err">লাইন '+q.line+' · '+mcqEscape(q.errors.join(' · '))+'</small>'+(q.onlyAnswerMissing?'<div class="mcqe-fix"><span>সঠিক উত্তর:</span>'+KEYS.map(k=>'<button type="button" class="btn btn-outline" data-mcq-easy="set-answer" data-id="'+mcqEscape(q.id)+'" data-key="'+k+'">'+k+'</button>').join('')+'</div>':'')+'</div>')+'</div>':'')+
 (dup.length?'<div class="mcqe-section"><label class="mcqe-pick"><input type="checkbox" id="mcqeIncludeDup" '+(includeDuplicates?'checked':'')+'><span><b>'+dup.length+'টি Duplicate-ও Save করো</b><small>একই প্রশ্ন ও একই Option আগে থেকেই আছে, অথবা এই তালিকায় দুবার এসেছে।</small></span></label></div>':'')+
 (good.length?'<div class="mcqe-section"><h4>নতুন প্রশ্ন</h4>'+list(good,row)+'</div>':'')+
 (ignoredLines.length?'<details class="mcqe-section"><summary>'+ignoredLines.length+'টি লাইন প্রশ্ন হিসেবে ধরা হয়নি</summary>'+ignoredLines.slice(0,30).map(x=>'<small class="question-text">লাইন '+x.line+': '+mcqEscape(x.text.slice(0,120))+'</small>').join('')+'</details>':'')+
 '<div class="mcqe-actions mcqe-sticky"><button class="btn btn-outline" data-mcq-easy="back-bulk">← ফিরে গিয়ে Edit</button><button class="btn btn-primary" id="mcqeSave" data-mcq-easy="save-preview" '+(count?'':'disabled')+'>'+count+'টি প্রশ্ন Save করো</button></div></div>');
 document.getElementById("modal").scrollTop=scroll;
}
async function savePreview(){
 const chosen=willSave();if(!chosen.length||saving)return;
 saving=true;
 try{
  const fallback=draft.newFolder.trim(),paths=new Set(chosen.map(q=>q.folder||fallback).filter(Boolean)),folders=await ensureFolders(paths);
  const batchId=id(),now=Date.now();
  const rows=chosen.map((q,i)=>{
   const {errors,onlyAnswerMissing,line,picked,duplicate,folder,...item}=q;
   return {...item,folderId:folders.get(folder||fallback)||draft.folderId||"",batchId,createdAt:now,order:i};
  });
  await bulkWrite("questions",{puts:rows});
  pending=[];draft=null;closeModal();
  const ids=[...new Set(rows.map(r=>r.folderId))];
  window.ektuMcqLibrary?.show(ids.length===1?(ids[0]||"none"):"");
  await renderPage();toast(rows.length+"টি MCQ Save হয়েছে।");
 }catch(e){console.error(e);toast("Save হয়নি, কোনো প্রশ্ন যোগ করা হয়নি: "+(e?.message||"অজানা সমস্যা"))}
 finally{saving=false}
}
function check(text){
 draft.text=text;const parsed=parseEasyMcq(text);
 if(!parsed.items.length){toast("প্রশ্ন পাওয়া যায়নি। নমুনা Format দেখে নাও।");return}
 preparePending(parsed);previewModal();
}
function injectStudio(){
 if(!["exam","questionbank"].includes(currentPage))return;
 const content=document.getElementById("content");if(!content||content.querySelector(".mcqe-panel"))return;
 const panel=document.createElement("div");panel.innerHTML=mcqStudioHtml();content.insertBefore(panel.firstElementChild,content.firstChild);
 const oldPanel=content.querySelector("#mcqPaste")?.closest(".panel");if(oldPanel)oldPanel.style.display="none";
}
const previousRender=renderPage;
renderPage=async function(){await previousRender();injectStudio()};
async function copyText(text,done){try{await navigator.clipboard.writeText(text);toast(done)}catch{toast("কপি করা যায়নি; Browser-এর Clipboard অনুমতি দেখো")}}

document.addEventListener("click",async function(e){
 const btn=e.target.closest("[data-mcq-easy]");if(!btn)return;const action=btn.dataset.mcqEasy;
 if(action==="quick")addQuickModal();
 else if(action==="bulk"||action==="back-bulk")bulkModal();
 else if(action==="ai"){await copyText(aiPrompt,"Prompt কপি হয়েছে। ChatGPT বা Claude-এ PDF/ছবির সঙ্গে দাও");bulkModal()}
 else if(action==="copy-sample")await copyText(sampleBlock,"নমুনা Format কপি হয়েছে");
 else if(action==="set-answer"){
  const q=pending.find(x=>x.id===btn.dataset.id);
  if(q){q.answer=btn.dataset.key;q.errors=[];q.onlyAnswerMissing=false;const key=mcqKey(q);q.duplicate=allQuestions.some(x=>mcqKey(x)===key)||pending.some(x=>x!==q&&!x.errors.length&&mcqKey(x)===key);previewModal()}
 }
 else if(action==="save-preview")await savePreview();
});
document.addEventListener("change",function(e){
 if(e.target.id==="mcqeIncludeDup")includeDuplicates=e.target.checked;
 else if(e.target.dataset?.mcqPick){const q=pending.find(x=>x.id===e.target.dataset.mcqPick);if(q)q.picked=e.target.checked}
 else return;
 const save=document.getElementById("mcqeSave"),n=willSave().length;if(save){save.disabled=!n;save.textContent=n+"টি প্রশ্ন Save করো"}
});
document.addEventListener("input",function(e){if(draft&&e.target.name&&e.target.type!=="file"&&e.target.closest("#mcqBulkForm"))draft[e.target.name]=e.target.value});
document.addEventListener("submit",async function(e){
 if(e.target.id==="mcqBulkForm"){
  e.preventDefault();const f=e.target.elements;
  ["folderId","newFolder","subject","topic","year","source"].forEach(k=>draft[k]=f[k].value);
  const texts=[f.text.value],files=[...f.files.files];
  for(const file of files)texts.push(await file.text());
  const filled=texts.filter(t=>t.trim());
  if(!filled.length){toast("আগে প্রশ্ন Paste করো বা File দাও।");return}
  if(filled.length===1){check(filled[0]);return}
  // Each source is parsed alone: a CSV header or numbering must not leak into the next file.
  const merged={items:[],ignored:[]};filled.forEach(t=>{const p=parseEasyMcq(t);merged.items.push(...p.items);merged.ignored.push(...p.ignored)});
  draft.text=f.text.value;
  if(!merged.items.length){toast("প্রশ্ন পাওয়া যায়নি। নমুনা Format দেখে নাও।");return}
  preparePending(merged);previewModal();return;
 }
 if(e.target.id!=="mcqQuickForm")return;e.preventDefault();
 const d=Object.fromEntries(new FormData(e.target).entries()),v=k=>canon(d[k]).trim(),opts=KEYS.map(k=>v("opt"+k));
 if(!v("question")||opts.some(x=>!x)){toast("প্রশ্ন ও চারটি Option পূরণ করো।");return}
 const item={id:id(),question:v("question"),a:opts[0],b:opts[1],c:opts[2],d:opts[3],options:opts,answer:d.answer,explanation:v("explanation"),subject:v("subject")||"সাধারণ",topic:v("topic"),year:v("year"),source:v("source"),folderId:d.folderId||"",createdAt:Date.now()};
 if(allQuestions.some(x=>mcqKey(x)===mcqKey(item))){toast("একই প্রশ্ন ও Option আগে থেকেই আছে।");return}
 const name=v("newFolder");if(name)item.folderId=(await ensureFolders([name])).get(name)||"";
 await put("questions",item);closeModal();await renderPage();toast("MCQ Question Bank-এ Save হয়েছে।");
});
importQuestionText=async function(text){draft=newDraft();check(text)};
window.ektuMcq={parse:parseEasyMcq,key:mcqKey,ensureFolders,canon,same};
})();
