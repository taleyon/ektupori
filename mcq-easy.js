(function(){
"use strict";
const sampleBlock="প্রশ্ন: বাংলাদেশের জাতীয় ফুল কোনটি?\nক) শাপলা\nখ) গোলাপ\nগ) জবা\nঘ) বেলি\nসঠিক উত্তর: ক\nব্যাখ্যা: শাপলা বাংলাদেশের জাতীয় ফুল।\nবিষয়: বাংলাদেশ বিষয়াবলি\nটপিক: জাতীয় প্রতীক\nউৎস: BCS Preliminary";
function mcqEscape(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function mcqNormalizeAnswer(v){const x=String(v||"").trim().toUpperCase();return ({ক:"A",খ:"B",গ:"C",ঘ:"D","১":"A","২":"B","৩":"C","৪":"D","1":"A","2":"B","3":"C","4":"D"})[x]||x.replace(/[^ABCD]/g,"").slice(0,1)}
function parseBlockMcq(text){
 const lines=String(text||"").replace(/\r/g,"").split("\n"),out=[];let cur=null;
 const commit=()=>{if(!cur)return;const opts=cur.options||{};const ans=mcqNormalizeAnswer(cur.answer);if(cur.question&&["A","B","C","D"].every(k=>String(opts[k]||"").trim())&&["A","B","C","D"].includes(ans)){out.push({id:id(),question:cur.question,a:opts.A,b:opts.B,c:opts.C,d:opts.D,options:[opts.A,opts.B,opts.C,opts.D],answer:ans,explanation:cur.explanation||"",subject:cur.subject||"সাধারণ",topic:cur.topic||"",year:cur.year||"",source:cur.source||"",createdAt:Date.now()})}cur=null};
 const startRe=/^(?:প্রশ্ন|question|q)\s*(?:নং|no\.?)?\s*[\d০-৯]*\s*[:：.)\-]\s*(.*)$/i;
 const numberedRe=/^[\d০-৯]+\s*[.)।]\s*(.+)$/;
 const optionRe=/^(?:option\s*)?([a-dকখগঘ])\s*[\).ঃ:।\-]\s*(.+)$/i;
 const answerRe=/^(?:সঠিক\s*উত্তর|উত্তর|answer|ans|correct\s*answer)\s*[:：\-]\s*(.+)$/i;
 for(let raw of lines){
  const line=raw.trim();if(!line){continue}
  let m=line.match(startRe)||line.match(numberedRe);
  if(m){commit();cur={question:m[1].trim(),options:{}};continue}
  m=line.match(optionRe);
  if(m){if(!cur)cur={question:"",options:{}};const key=mcqNormalizeAnswer(m[1]);if(["A","B","C","D"].includes(key))cur.options[key]=m[2].trim();continue}
  m=line.match(answerRe);if(m){if(!cur)cur={question:"",options:{}};cur.answer=m[1].trim();continue}
  m=line.match(/^(?:ব্যাখ্যা|explanation|কারণ)\s*[:：\-]\s*(.*)$/i);if(m){if(!cur)cur={question:"",options:{}};cur.explanation=m[1].trim();continue}
  m=line.match(/^(?:বিষয়|subject)\s*[:：\-]\s*(.*)$/i);if(m){if(!cur)cur={question:"",options:{}};cur.subject=m[1].trim();continue}
  m=line.match(/^(?:টপিক|অধ্যায়|chapter|topic)\s*[:：\-]\s*(.*)$/i);if(m){if(!cur)cur={question:"",options:{}};cur.topic=m[1].trim();continue}
  m=line.match(/^(?:সাল|বছর|year)\s*[:：\-]\s*(.*)$/i);if(m){if(!cur)cur={question:"",options:{}};cur.year=m[1].trim();continue}
  m=line.match(/^(?:উৎস|পরীক্ষা|source|exam)\s*[:：\-]\s*(.*)$/i);if(m){if(!cur)cur={question:"",options:{}};cur.source=m[1].trim();continue}
  if(!cur){cur={question:line,options:{}}}else if(!Object.keys(cur.options||{}).length&&!cur.answer){cur.question=(cur.question+" "+line).trim()}else if(cur.explanation){cur.explanation+=" "+line}
 }
 commit();return out;
}
function parseEasyMcq(text){
 const csv=typeof parseQuestions==="function"?parseQuestions(text):[];
 if(csv&&csv.length)return {items:csv,format:"table"};
 const blocks=parseBlockMcq(text);return {items:blocks,format:"plain"};
}
function duplicateCount(items){
 const existing=new Set((allQuestions||[]).map(q=>(String(q.question||"").trim().toLowerCase()+"|"+String(q.subject||"সাধারণ").trim().toLowerCase())));
 return items.filter(q=>existing.has(String(q.question||"").trim().toLowerCase()+"|"+String(q.subject||"সাধারণ").trim().toLowerCase())).length;
}
function mcqStudioHtml(){
 return '<section class="mcqe-panel"><div class="mcqe-head"><div><div class="mcqe-kicker">QUESTION BUILDER</div><h3>MCQ Studio</h3><p>একটি প্রশ্ন হাতে লিখো, অনেকগুলো প্রশ্ন Paste করো, অথবা Google Sheets থেকে Import করো।</p></div><div class="mcqe-count"><b>'+((allQuestions||[]).length)+'</b><span>Saved MCQ</span></div></div><div class="mcqe-grid">'+
 '<button type="button" class="mcqe-choice" data-mcq-easy="quick"><span class="mcqe-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ep-icon-clipboardList"></use></svg></span><strong>একটি প্রশ্ন তৈরি</strong><small>Question, চারটি Option, Answer ও Explanation লিখে Save করো।</small><em>Quick Add →</em></button>'+
 '<button type="button" class="mcqe-choice" data-mcq-easy="bulk"><span class="mcqe-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ep-icon-listChecks"></use></svg></span><strong>অনেকগুলো প্রশ্ন Paste</strong><small>বাংলা বা English Format-এ একসঙ্গে অনেক MCQ Paste করে Preview দেখো।</small><em>Bulk Paste →</em></button>'+
 '<button type="button" class="mcqe-choice" data-mcq-easy="sheet"><span class="mcqe-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ep-icon-upload"></use></svg></span><strong>Google Sheets / CSV</strong><small>Sheets থেকে Copy-Paste অথবা CSV ফাইল Upload করো।</small><em>Import Sheet →</em></button>'+
 '</div><div class="mcqe-foot"><span><svg class="mcqe-check-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#ep-icon-checkCircle"></use></svg> Duplicate Check</span><span><svg class="mcqe-check-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#ep-icon-checkCircle"></use></svg> Import Preview</span><span><svg class="mcqe-check-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#ep-icon-checkCircle"></use></svg> Subject / Topic / Year Tag</span><span class="mcqe-ai">AI PDF/Image Import: AI OCR connection প্রয়োজন</span></div></section>';
}
function addQuickModal(){
 showModal('<div class="modal-head"><div><h3>একটি MCQ তৈরি করো</h3><div class="small muted">প্রশ্নটি Save হলে Question Bank ও Exam—দুই জায়গাতেই পাওয়া যাবে।</div></div><button class="modal-close" data-action="close-modal">×</button></div>'+
 '<form id="mcqQuickForm"><div class="mcqe-form-grid"><div class="field-group mcqe-full"><label class="field-label">প্রশ্ন</label><textarea class="textarea" name="question" rows="3" placeholder="প্রশ্নটি লিখো..." required></textarea></div>'+
 ['A','B','C','D'].map((k,i)=>'<div class="field-group"><label class="field-label">Option '+k+'</label><input class="field" name="opt'+k+'" placeholder="Option '+k+'" required></div>').join('')+
 '<div class="field-group"><label class="field-label">সঠিক উত্তর</label><select class="select" name="answer" required><option value="A">A</option><option value="B">B</option><option value="C">C</option><option value="D">D</option></select></div>'+
 '<div class="field-group"><label class="field-label">বিষয়</label><input class="field" name="subject" placeholder="যেমন: বাংলা সাহিত্য" value="সাধারণ"></div>'+
 '<div class="field-group"><label class="field-label">টপিক / অধ্যায়</label><input class="field" name="topic" placeholder="যেমন: মধ্যযুগ"></div>'+
 '<div class="field-group"><label class="field-label">সাল / Exam</label><input class="field" name="year" placeholder="যেমন: ৪৫তম BCS"></div>'+
 '<div class="field-group"><label class="field-label">উৎস</label><input class="field" name="source" placeholder="যেমন: BCS Preliminary"></div>'+
 '<div class="field-group mcqe-full"><label class="field-label">ব্যাখ্যা (ঐচ্ছিক)</label><textarea class="textarea" name="explanation" rows="2" placeholder="সঠিক উত্তর কেন সঠিক?"></textarea></div></div>'+
 '<div class="mcqe-actions"><button type="button" class="btn btn-outline" data-action="close-modal">বাতিল</button><button type="submit" class="btn btn-primary">প্রশ্ন Save করো</button></div></form>');
}
function bulkModal(){
 showModal('<div class="modal-head"><div><h3>একসঙ্গে অনেক MCQ যোগ করো</h3><div class="small muted">প্রতিটি প্রশ্ন আলাদা Block-এ রাখো; Preview-তে ভুল থাকলে আগে ঠিক করো।</div></div><button class="modal-close" data-action="close-modal">×</button></div>'+
 '<div class="mcqe-tip"><b>সহজ Format</b><pre>'+mcqEscape(sampleBlock)+'</pre><button class="btn btn-outline" type="button" data-mcq-easy="copy-sample">নমুনা কপি করো</button></div>'+
 '<div class="field-group" style="margin-top:13px"><label class="field-label">তোমার প্রশ্নগুলো Paste করো</label><textarea id="mcqEasyBulkText" class="textarea" style="min-height:210px" placeholder="'+mcqEscape(sampleBlock)+'"></textarea></div>'+
 '<div class="mcqe-actions"><button class="btn btn-outline" data-action="close-modal">বাতিল</button><button class="btn btn-primary" data-mcq-easy="preview-bulk">Preview & Check →</button></div>');
}
function sheetModal(){
 showModal('<div class="modal-head"><div><h3>Google Sheets / CSV Import</h3><div class="small muted">Google Sheets-এ টেবিল Copy করে Paste অথবা CSV Upload করো।</div></div><button class="modal-close" data-action="close-modal">×</button></div>'+
 '<div class="mcqe-tip"><b>প্রয়োজনীয় Column</b><pre>question | option_a | option_b | option_c | option_d | answer | explanation | subject | topic | year | source</pre><small>Answer হিসেবে A/B/C/D, 1/2/3/4 বা Option-এর পুরো Text ব্যবহার করা যাবে।</small></div>'+
 '<div class="field-group" style="margin-top:13px"><label class="field-label">Google Sheets থেকে Paste</label><textarea id="mcqEasySheetText" class="textarea" style="min-height:130px" placeholder="Google Sheets থেকে Copy করা টেবিল এখানে Paste করো..."></textarea></div>'+
 '<div class="field-group"><label class="field-label">অথবা CSV / TSV File</label><input type="file" class="field" id="mcqEasySheetFile" accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values"></div>'+
 '<div class="mcqe-actions"><button class="btn btn-outline" data-action="close-modal">বাতিল</button><button class="btn btn-primary" data-mcq-easy="preview-sheet">Preview & Check →</button></div>');
}
let pendingItems=[];
function previewModal(items,format){
 pendingItems=items||[];const dup=duplicateCount(pendingItems),valid=pendingItems.length;
 const rows=pendingItems.slice(0,6).map((q,i)=>'<div class="mcqe-preview-row"><b>'+(i+1)+'. '+mcqEscape(q.question)+'</b><small>'+mcqEscape(q.subject||'সাধারণ')+' · Answer: '+mcqEscape(q.answer)+' · '+mcqEscape(q.topic||'No topic')+'</small></div>').join('');
 showModal('<div class="modal-head"><div><h3>Import Preview</h3><div class="small muted">Save করার আগে প্রশ্নগুলো দেখে নাও।</div></div><button class="modal-close" data-action="close-modal">×</button></div>'+
 '<div class="mcqe-summary"><div><b>'+valid+'</b><small>Valid Questions</small></div><div><b>'+dup+'</b><small>Already Saved</small></div><div><b>'+Math.max(0,valid-dup)+'</b><small>New Questions</small></div></div>'+
 (rows||'<div class="empty">কোনো Valid প্রশ্ন পাওয়া যায়নি। Answer ও চারটি Option আছে কি না দেখো।</div>')+
 (valid>6?'<div class="small muted" style="margin:8px 0">প্রথম ৬টি দেখানো হয়েছে; মোট '+valid+'টি প্রশ্ন Preview-তে আছে।</div>':'')+
 '<div class="mcqe-actions"><button class="btn btn-outline" data-mcq-easy="back-bulk">ফিরে গিয়ে Edit</button><button class="btn btn-primary" data-mcq-easy="save-preview" '+(valid-dup<=0?'disabled':'')+'> '+(valid-dup)+'টি প্রশ্ন Save করো</button></div>');
 window.__mcqEasyLastFormat=format||"";
}
async function savePreview(){
 const dupSet=new Set((allQuestions||[]).map(q=>String(q.question||"").trim().toLowerCase()+"|"+String(q.subject||"সাধারণ").trim().toLowerCase()));
 const unique=pendingItems.filter(q=>{const k=String(q.question||"").trim().toLowerCase()+"|"+String(q.subject||"সাধারণ").trim().toLowerCase();if(dupSet.has(k))return false;dupSet.add(k);return true});
 for(const q of unique)await put('questions',q);
 pendingItems=[];closeModal();await refreshData();await renderPage();toast(unique.length+'টি নতুন MCQ Question Bank-এ সংরক্ষণ হয়েছে।');
}
async function readSheetFile(file){if(!file)return "";return await file.text()}
function injectStudio(){
 if(!["exam","questionbank"].includes(currentPage))return;
 const content=document.getElementById("content");if(!content||content.querySelector(".mcqe-panel"))return;
 const panel=document.createElement("div");panel.innerHTML=mcqStudioHtml();content.insertBefore(panel.firstElementChild,content.firstChild);
 const legacy=content.querySelector(currentPage==="exam"?"#mcqPaste":"#bankPaste");
 const oldPanel=legacy?.closest(".panel");if(oldPanel){oldPanel.classList.add("mcqe-legacy");const head=oldPanel.querySelector(".panel-head .panel-title");if(head)head.textContent="Advanced Import (Legacy)";oldPanel.style.display="none"}
}
const previousRender=renderPage;
renderPage=async function(){await previousRender();injectStudio()};
document.addEventListener("click",async function(e){
 const btn=e.target.closest("[data-mcq-easy]");if(!btn)return;const action=btn.dataset.mcqEasy;
 if(action==="quick"){addQuickModal();return}
 if(action==="bulk"){bulkModal();return}
 if(action==="sheet"){sheetModal();return}
 if(action==="copy-sample"){try{await navigator.clipboard.writeText(sampleBlock);toast("নমুনা Format কপি হয়েছে")}catch{toast("কপি করা যায়নি; নমুনাটি Select করে Copy করো")}return}
 if(action==="preview-bulk"){const text=document.getElementById("mcqEasyBulkText")?.value||"";const parsed=parseEasyMcq(text);if(!parsed.items.length){toast("প্রশ্ন পাওয়া যায়নি। নমুনা Format অনুসরণ করো।");return}previewModal(parsed.items,parsed.format);return}
 if(action==="preview-sheet"){let text=document.getElementById("mcqEasySheetText")?.value||"",file=document.getElementById("mcqEasySheetFile")?.files?.[0];if(file)text=await readSheetFile(file);const parsed=parseEasyMcq(text);if(!parsed.items.length){toast("Sheet থেকে Valid প্রশ্ন পাওয়া যায়নি। Column Header ও Answer চেক করো।");return}previewModal(parsed.items,parsed.format);return}
 if(action==="back-bulk"){bulkModal();return}
 if(action==="save-preview"){await savePreview();return}
});
document.addEventListener("submit",async function(e){
 if(e.target.id!=="mcqQuickForm")return;e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f).entries());
 const q=String(d.question||"").trim(),opts=["A","B","C","D"].map(k=>String(d["opt"+k]||"").trim());
 if(!q||opts.some(x=>!x)){toast("প্রশ্ন ও চারটি Option পূরণ করো।");return}
 const item={id:id(),question:q,a:opts[0],b:opts[1],c:opts[2],d:opts[3],options:opts,answer:d.answer,explanation:String(d.explanation||"").trim(),subject:String(d.subject||"সাধারণ").trim()||"সাধারণ",topic:String(d.topic||"").trim(),year:String(d.year||"").trim(),source:String(d.source||"").trim(),createdAt:Date.now()};
 if((allQuestions||[]).some(x=>String(x.question||"").trim().toLowerCase()===q.toLowerCase()&&(x.subject||"সাধারণ")===item.subject)){toast("এই Subject-এ একই প্রশ্ন আগে থেকেই আছে।");return}
 await put("questions",item);closeModal();await refreshData();await renderPage();toast("MCQ Question Bank-এ Save হয়েছে।");
});
const oldImport=importQuestionText;
importQuestionText=async function(text){const parsed=parseEasyMcq(text);if(!parsed.items.length){toast("প্রশ্ন পাওয়া যায়নি। CSV/TSV Header বা বাংলা Question Block Format ব্যবহার করো।");return}previewModal(parsed.items,parsed.format)};
})();
