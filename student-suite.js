
(function(){
'use strict';
const SX_PAGES=['studenthub','university','labstudio','assignments','routine','habits','career','finance','vault','research'];
const SX_DEFAULT_RULES=[
 {min:80,letter:'A+',gp:4.00},{min:75,letter:'A',gp:3.75},{min:70,letter:'A-',gp:3.50},
 {min:65,letter:'B+',gp:3.25},{min:60,letter:'B',gp:3.00},{min:55,letter:'B-',gp:2.75},
 {min:50,letter:'C+',gp:2.50},{min:45,letter:'C',gp:2.25},{min:40,letter:'D',gp:2.00},{min:0,letter:'F',gp:0.00}
];
const SX_TITLES={
 studenthub:['Student Life Dashboard','University, learning, projects, career ও personal growth এক জায়গায়'],
 university:['University & GPA Planner','Credit অনুযায়ী GPA/CGPA হিসাব, grade scale ও future target'],
 labstudio:['Lab Report Studio','নিজের তথ্য দিয়ে সুন্দর A4 Lab Report Cover তৈরি ও PDF'],
 assignments:['Assignments & Projects','Assignment, project, submission deadline ও অগ্রগতি'],
 routine:['Class Routine & Attendance','সাপ্তাহিক রুটিন, উপস্থিতি ও attendance percentage'],
 habits:['Habit & Skill Tracker','দৈনিক অভ্যাস, reading goal ও skill development'],
 career:['Career & Scholarship Center','চাকরি, internship, scholarship ও higher study লক্ষ্য'],
 finance:['Student Finance','শিক্ষার্থীর আয়, খরচ ও মাসিক বাজেট'],
 vault:['Document Vault','সার্টিফিকেট, মার্কশিট, CV ও গুরুত্বপূর্ণ ফাইল'],
 research:['Research & Reference Library','Research paper, source link, citation ও project reference']
};
Object.assign(titles,SX_TITLES);
const nav=document.querySelector('.sidebar .sidebar-bottom');
if(nav&&!document.querySelector('[data-page="studenthub"]')){
 const block=document.createElement('div');
 block.innerHTML='<div class="side-divider"></div><div class="nav-label">Student Center</div>'+
 '<button class="nav-btn" data-page="studenthub"><span class="nav-icon">✦</span><span>Student Life</span></button>'+
 '<button class="nav-btn" data-page="university"><span class="nav-icon">🎓</span><span>University & GPA</span></button>'+
 '<button class="nav-btn" data-page="labstudio"><span class="nav-icon">▤</span><span>Lab Report Studio</span></button>'+
 '<button class="nav-btn" data-page="assignments"><span class="nav-icon">▣</span><span>Assignments & Projects</span></button>'+
 '<button class="nav-btn" data-page="routine"><span class="nav-icon">◷</span><span>Routine & Attendance</span></button>'+
 '<button class="nav-btn" data-page="habits"><span class="nav-icon">⌁</span><span>Habits & Skills</span></button>'+
 '<button class="nav-btn" data-page="career"><span class="nav-icon">▱</span><span>Career & Scholarships</span></button>'+
 '<button class="nav-btn" data-page="finance"><span class="nav-icon">৳</span><span>Student Finance</span></button>'+
 '<button class="nav-btn" data-page="vault"><span class="nav-icon">▣</span><span>Document Vault</span></button>'+
 '<button class="nav-btn" data-page="research"><span class="nav-icon">⌕</span><span>Research Library</span></button>';
 nav.parentNode.insertBefore(block,nav);
}
function sxRecords(type){return allStudentData.filter(x=>x.type===type)}
function sxRecord(type,idv){return allStudentData.find(x=>x.type===type&&x.id===idv)}
function sxNow(){return new Date().toISOString().slice(0,10)}
function sxNum(v,d=0){const n=Number(v);return Number.isFinite(n)?n:d}
function sxFmt(v,d=2){return Number(v||0).toFixed(d)}
function sxMoney(v){return '৳'+Number(v||0).toLocaleString('en-BD',{maximumFractionDigits:2})}
function sxProfile(){return sxRecord('uniProfile','profile')||{id:'profile',type:'uniProfile',university:'',department:'',program:'',semester:'',baselineCgpa:0,completedCredits:0,targetCgpa:3.5,futureCredits:30,plannedGpa:3.5,gradeRules:SX_DEFAULT_RULES}}
function sxRules(){const r=sxProfile().gradeRules;return Array.isArray(r)&&r.length?r.slice().sort((a,b)=>b.min-a.min):SX_DEFAULT_RULES}
function sxGrade(mark){const n=sxNum(mark,-1),r=sxRules().find(x=>n>=sxNum(x.min));return r||{letter:'F',gp:0,min:0}}
function sxCourses(){return sxRecords('course').sort((a,b)=>(a.semester||'').localeCompare(b.semester||'')||(a.title||'').localeCompare(b.title||''))}
function sxGpaStats(){
 const p=sxProfile(),courses=sxCourses();const baseC=Math.max(0,sxNum(p.completedCredits)),baseG=Math.max(0,sxNum(p.baselineCgpa));
 const courseCredits=courses.reduce((a,c)=>a+Math.max(0,sxNum(c.credits)),0);
 const coursePoints=courses.reduce((a,c)=>a+Math.max(0,sxNum(c.credits))*sxNum(c.gp),0);
 const total=baseC+courseCredits,points=baseC*baseG+coursePoints;
 const current=total?points/total:0,future=Math.max(0,sxNum(p.futureCredits)),target=sxNum(p.targetCgpa),planned=Math.max(0,Math.min(4,sxNum(p.plannedGpa)));
 const required=future?(target*(total+future)-points)/future:null;
 const projected=(total+future)?(points+planned*future)/(total+future):current;
 return {baseC,baseG,courseCredits,coursePoints,total,points,current,future,target,planned,required,projected,courses};
}
function sxIconMarkup(icon){
 const map={'🎓':'graduation','▤':'notebook','▣':'clipboardCheck','⌁':'activity','▱':'briefcase','৳':'wallet','⌕':'search','◎':'target','◫':'library','↗':'chart','＋':'plus','−':'minus','university':'graduation','Career':'briefcase','≡':'listChecks','✦':'sparkles','📚':'bookOpen','📖':'bookOpen','◷':'clock'};
 const name=map[String(icon||'')]||'sparkles';
 return '<svg class="app-ui-icon sx-app-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#ep-icon-'+name+'"></use></svg>';
}
function sxCard(label,value,hint,icon){return '<div class="sx-card sx-span-3"><div class="sx-between"><span class="sx-muted">'+label+'</span><span class="sx-linkicon">'+sxIconMarkup(icon)+'</span></div><div class="sx-stat">'+value+'</div><div class="sx-muted">'+(hint||'')+'</div></div>'}
function sxButton(text,action,cls){return '<button type="button" class="sx-btn '+(cls||'')+'" data-sx-action="'+action+'">'+text+'</button>'}
function sxEmpty(text){return '<div class="sx-empty">'+text+'</div>'}
function sxNavCard(page,icon,title,desc){return '<button class="sx-linkcard" data-page="'+page+'"><span class="sx-linkicon">'+sxIconMarkup(icon)+'</span><span><strong>'+title+'</strong><small>'+desc+'</small></span></button>'}
function sxHero(kicker,title,desc,icon){return '<section class="sx-hero"><div><div class="sx-kicker" style="color:#b9e9d4">'+kicker+'</div><h2>'+title+'</h2><p>'+desc+'</p></div><div class="sx-hero-mark">'+sxIconMarkup(icon)+'</div></section>'}
function studentHubHTML(){
 const st=sxGpaStats(),as=sxRecords('assignment'),due=as.filter(x=>x.status!=='done').length,hab=sxRecords('habit'),done=hab.filter(h=>(h.doneDates||[]).includes(sxNow())).length,career=sxRecords('career').length;
 const shortcuts=[['university','🎓','University & GPA','Credit-based CGPA ও future target'],['labstudio','▤','Lab Report Studio','Cover তৈরি ও Print to PDF'],['assignments','▣','Assignments & Projects','Submission ও project tracking'],['routine','◷','Routine & Attendance','Class schedule ও present history'],['habits','⌁','Habits & Skills','দৈনিক লক্ষ্য ও skill progress'],['career','▱','Career & Scholarships','Job, internship ও scholarship'],['finance','৳','Student Finance','Income, expense ও budget'],['vault','▣','Document Vault','Certificates ও academic files'],['research','⌕','Research Library','Paper, DOI ও references']];
 return sxHero('EKtu PORI · STUDENT LIFE','তোমার Student Command Center','University, পড়াশোনা, assignment, career এবং ব্যক্তিগত উন্নতি—সবকিছু একটি জায়গায় পরিচালনা করো।','✦')+
 '<div class="sx-grid">'+
 sxCard('Current CGPA',st.total?sxFmt(st.current):'—',st.total?st.total+' completed credits':'University profile ও course যোগ করো','🎓')+
 sxCard('Pending Assignments',due,'যেসব কাজ এখনো শেষ হয়নি','▣')+
 sxCard('Today’s Habits',done+'/'+hab.length,'আজ সম্পন্ন অভ্যাস','⌁')+
 sxCard('Career Records',career,'Job, internship ও scholarship','▱')+
 '</div><div class="sx-grid"><div class="sx-card sx-span-12"><div class="sx-between"><div><h3>Student Modules</h3><div class="sx-muted">তোমার প্রয়োজনীয় বিভাগে প্রবেশ করো</div></div><span class="sx-chip">Personal workspace</span></div><div class="sx-grid" style="margin:14px 0 0">'+shortcuts.map(x=>'<div class="sx-span-4">'+sxNavCard(x[0],x[1],x[2],x[3])+'</div>').join('')+'</div></div></div>'+
 '<div class="sx-grid"><div class="sx-card sx-span-6"><h3>আসন্ন Assignment</h3>'+ (as.filter(x=>x.status!=='done').sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999')).slice(0,4).map(x=>'<div class="sx-due"><b>'+esc(x.title)+'</b><div class="sx-muted">'+esc(x.course||'')+' · '+(x.due||'তারিখ নেই')+'</div></div>').join('')||sxEmpty('এখনো কোনো Assignment যোগ করা হয়নি।'))+'</div><div class="sx-card sx-span-6"><h3>University Snapshot</h3><p class="sx-muted">'+esc(sxProfile().university||'University name সেট করো')+' · '+esc(sxProfile().program||'Program')+'</p><div class="sx-progress"><span style="width:'+Math.min(100,st.total?st.current/4*100:0)+'%"></span></div><div class="sx-muted" style="margin-top:8px">CGPA progress · '+(st.total?sxFmt(st.current):'—')+' / 4.00</div><div style="margin-top:14px">'+sxButton('GPA Planner খুলো','goto-university','soft')+'</div></div></div>';
}
function universityHTML(){
 const p=sxProfile(),s=sxGpaStats(),courses=s.courses;
 const gradeRows=sxRules().map((r,i)=>'<div class="sx-rule-row"><input type="number" step="0.01" min="0" max="100" value="'+r.min+'" data-sx-rule="min" aria-label="Minimum mark"><input value="'+esc(r.letter)+'" data-sx-rule="letter" aria-label="Grade"><input type="number" step="0.01" min="0" max="4" value="'+r.gp+'" data-sx-rule="gp" aria-label="Grade point"><button type="button" class="sx-btn danger" data-sx-action="remove-grade-row">×</button></div>').join('');
 const rows=courses.map(c=>'<tr><td><b>'+esc(c.title)+'</b><div class="sx-muted">'+esc(c.code||'')+' · '+esc(c.semester||'')+'</div></td><td>'+sxFmt(c.credits,1)+'</td><td>'+sxFmt(c.marks,1)+'</td><td>'+esc(c.letter||'F')+'</td><td><b>'+sxFmt(c.gp,2)+'</b></td><td><button class="sx-btn danger" data-sx-action="delete-record" data-type="course" data-id="'+c.id+'">Delete</button></td></tr>').join('');
 const req=s.required===null?'—':sxFmt(s.required,2);
 return sxHero('ACADEMIC CENTER','University & CGPA Planner','নিজের grading scale তৈরি করো। Course credit ও marks যোগ করলে weighted CGPA এবং ভবিষ্যতে target CGPA পেতে কত GPA দরকার তা হিসাব হবে।','🎓')+
 '<div class="sx-grid">'+sxCard('Calculated Current CGPA',s.total?sxFmt(s.current,2):'—','Previous CGPA + added courses · credit weighted','◎')+sxCard('Total Credits',sxFmt(s.total,1),'Previous '+sxFmt(s.baseC,1)+' + added '+sxFmt(s.courseCredits,1),'◫')+sxCard('Required Future GPA',req,'Target '+sxFmt(s.target,2)+' পেতে future credits-এ দরকার','↗')+sxCard('Projected CGPA',s.total||s.future?sxFmt(s.projected,2):'—','Planned GPA '+sxFmt(s.planned,2)+' ধরে','⌁')+'</div>'+
 '<div class="sx-grid"><div class="sx-card sx-span-7"><h3>১. University Profile & Target</h3><form id="sx-profile-form"><div class="sx-form-grid">'+
 '<div class="sx-field sx-full"><label>University</label><input name="university" value="'+esc(p.university)+'" placeholder="যেমন: East West University"></div>'+
 '<div class="sx-field"><label>Department</label><input name="department" value="'+esc(p.department)+'" placeholder="Department name"></div><div class="sx-field"><label>Program / Degree</label><input name="program" value="'+esc(p.program)+'" placeholder="যেমন: B.Sc. in ICE"></div>'+
 '<div class="sx-field"><label>Current Semester</label><input name="semester" value="'+esc(p.semester)+'" placeholder="যেমন: Spring 2027"></div><div class="sx-field"><label>Previous CGPA (added courses-এর আগের)</label><input name="baselineCgpa" type="number" min="0" max="4" step="0.01" value="'+p.baselineCgpa+'"></div>'+
 '<div class="sx-field"><label>Previous Completed Credits</label><input name="completedCredits" type="number" min="0" step="0.5" value="'+p.completedCredits+'"></div><div class="sx-field"><label>Target CGPA</label><input name="targetCgpa" type="number" min="0" max="4" step="0.01" value="'+p.targetCgpa+'"></div>'+
 '<div class="sx-field"><label>Future Remaining Credits</label><input name="futureCredits" type="number" min="0" step="0.5" value="'+p.futureCredits+'"></div><div class="sx-field"><label>Expected Future GPA</label><input name="plannedGpa" type="number" min="0" max="4" step="0.01" value="'+p.plannedGpa+'"></div></div><button class="sx-btn">Profile & Target Save</button></form></div>'+
 '<div class="sx-card sx-span-5"><h3>২. তোমার Target Analysis</h3><div class="sx-muted">বর্তমান credit ও CGPA ধরে '+sxFmt(s.future,1)+' ভবিষ্যৎ credit-এ target পূরণ করতে প্রয়োজনীয় GPA:</div><div class="sx-stat">'+req+'</div><div class="sx-muted">'+(s.required===null?'Future credit দিলে হিসাব দেখাবে।':s.required>4?'Target 4.00 GPA ceiling-এর বাইরে; target/remaining credit আবার দেখো।':s.required<0?'তোমার বর্তমান CGPA ইতোমধ্যে target-এর ওপরে।':'Future GPA '+sxFmt(s.required,2)+' বা তার বেশি প্রয়োজন।')+'</div><div class="sx-due" style="margin-top:14px">Projected CGPA: <b>'+sxFmt(s.projected,2)+'</b><br>Expected GPA '+sxFmt(s.planned,2)+' পেলে</div></div></div>'+
 '<div class="sx-grid"><div class="sx-card sx-span-5"><div class="sx-between"><h3>৩. Dynamic Grading Scale</h3>'+sxButton('＋ Add row','add-grade-row','soft')+'</div><div class="sx-muted" style="margin-bottom:10px">Minimum Mark · Letter Grade · Grade Point. নিজের University-এর নিয়ম অনুযায়ী বদলাও।</div><div id="sxGradeBody">'+gradeRows+'</div>'+sxButton('Save Grading Scale','save-grade-scale')+'</div>'+
 '<div class="sx-card sx-span-7"><h3>৪. Course / Subject Add</h3><form id="sx-course-form"><div class="sx-form-grid"><div class="sx-field sx-full"><label>Subject / Course Name</label><input name="title" required placeholder="যেমন: Data Communication"></div><div class="sx-field"><label>Course Code</label><input name="code" placeholder="ICE 312"></div><div class="sx-field"><label>Semester</label><input name="semester" value="'+esc(p.semester||'')+'" placeholder="Spring 2027"></div><div class="sx-field"><label>Credit</label><input name="credits" type="number" min="0.5" step="0.5" required placeholder="3"></div><div class="sx-field"><label>Marks (0–100)</label><input name="marks" type="number" min="0" max="100" step="0.01" required placeholder="82"></div></div><div class="sx-muted" style="margin-bottom:10px">Grade Point: <b id="sxGradePreview">Marks দিলে হিসাব হবে</b></div><button class="sx-btn">Course Result Save</button></form></div></div>'+
 '<div class="sx-card"><div class="sx-between"><h3>৫. Course Result & Weighted CGPA</h3><span class="sx-chip">'+courses.length+' courses</span></div>'+(courses.length?'<div class="sx-table-wrap"><table class="sx-table"><thead><tr><th>Course</th><th>Credit</th><th>Marks</th><th>Grade</th><th>GP</th><th>Action</th></tr></thead><tbody>'+rows+'</tbody></table></div>':sxEmpty('প্রথমে Course যোগ করো। Previous CGPA ও Credits দিয়ে historical record শুরু করতে পারবে।'))+'<div class="sx-muted" style="margin-top:10px">Formula: (Previous CGPA × Previous Credits + Σ Course GP × Course Credits) ÷ Total Credits.</div></div>';
}
function labStudioHTML(){
 const recent=sxRecords('labReport').sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)).slice(0,5);
 return sxHero('DOCUMENT DESIGN STUDIO','Lab Report Cover Designer','তোমার University, Department, Course, Experiment ও Student Information দিয়ে A4 cover তৈরি করো। Preview দেখে Print → Save as PDF করতে পারবে।','▤')+
 '<div class="sx-grid"><div class="sx-card sx-span-5"><h3>Cover Information</h3><form id="sx-lab-form"><div class="sx-form-grid">'+
 '<div class="sx-field sx-full"><label>University Name</label><input name="university" value="'+esc(sxProfile().university||'')+'" placeholder="University name"></div><div class="sx-field sx-full"><label>Department</label><input name="department" value="'+esc(sxProfile().department||'')+'" placeholder="Department"></div>'+
 '<div class="sx-field"><label>Report Heading</label><input name="heading" value="LABORATORY REPORT"></div><div class="sx-field"><label>Course Code</label><input name="courseCode" placeholder="CSE 350"></div>'+
 '<div class="sx-field sx-full"><label>Course Title</label><input name="courseTitle" placeholder="Course title"></div><div class="sx-field"><label>Experiment No.</label><input name="experimentNo" placeholder="Experiment 01"></div><div class="sx-field"><label>Submission Date</label><input type="date" name="submissionDate" value="'+sxNow()+'"></div>'+
 '<div class="sx-field sx-full"><label>Experiment Title</label><input name="experimentTitle" placeholder="Experiment title"></div><div class="sx-field"><label>Submitted To</label><input name="teacher" placeholder="Teacher name"></div><div class="sx-field"><label>Designation</label><input name="designation" placeholder="Lecturer / Professor"></div>'+
 '<div class="sx-field"><label>Submitted By</label><input name="student" placeholder="Your name"></div><div class="sx-field"><label>Student ID</label><input name="studentId" placeholder="Your ID"></div><div class="sx-field"><label>Program / Batch</label><input name="program" value="'+esc(sxProfile().program||'')+'" placeholder="Program"></div><div class="sx-field"><label>Section / Group</label><input name="section" placeholder="Section"></div>'+
 '<div class="sx-field"><label>Semester</label><input name="semester" value="'+esc(sxProfile().semester||'')+'" placeholder="Semester"></div><div class="sx-field"><label>Accent Color</label><select name="theme"><option value="#16785f">Forest Green</option><option value="#254b86">Academic Blue</option><option value="#9a6425">Classic Gold</option><option value="#5f477e">Royal Purple</option></select></div></div><div class="sx-row">'+sxButton('Save Cover Draft','lab-save','soft')+sxButton('Print / Save as PDF','lab-print')+'</div></form></div>'+
 '<div class="sx-card sx-span-7"><div class="sx-between"><h3>Live A4 Preview</h3><span class="sx-chip">A4 · Portrait</span></div><div id="sx-lab-preview" class="sx-cover-preview"></div><div class="sx-muted" style="margin-top:9px">Print Dialog-এ Destination: Save as PDF নির্বাচন করো।</div></div></div>'+
 '<div class="sx-card"><h3>Saved Cover Drafts</h3>'+(recent.length?recent.map(x=>'<div class="sx-between" style="padding:9px 0;border-bottom:1px solid #edf1ee"><div><b>'+esc(x.experimentTitle||x.courseTitle||'Lab Report')+'</b><div class="sx-muted">'+esc(x.courseCode||'')+' · '+esc(x.student||'')+' · '+(x.submissionDate||'')+'</div></div>'+sxButton('Print','lab-print-saved','outline') .replace('data-sx-action="lab-print-saved"','data-sx-action="lab-print-saved" data-id="'+x.id+'"')+'</div>').join(''):sxEmpty('এখনো কোনো Cover Draft Save করা হয়নি।'))+'</div>';
}
function sxLabValues(){
 const f=document.getElementById('sx-lab-form');if(!f)return {};
 return Object.fromEntries(new FormData(f).entries());
}
function sxLabPreview(){
 const d=sxLabValues(),p=document.getElementById('sx-lab-preview');if(!p)return;
 const c=d.theme||'#16785f';
 p.innerHTML='<div style="height:7px;background:'+c+';border-radius:6px 6px 0 0;margin:-18px -18px 0"></div><div class="sx-cover-univ">'+esc(d.university||'YOUR UNIVERSITY NAME')+'</div><div class="sx-cover-dept">'+esc(d.department||'Department Name')+'</div><div class="sx-cover-title" style="border-color:'+c+';color:'+c+'">'+esc(d.heading||'LABORATORY REPORT')+'</div><div class="sx-muted">'+esc(d.courseCode||'Course Code')+' · '+esc(d.courseTitle||'Course Title')+'</div><div class="sx-cover-exp">'+esc(d.experimentNo||'Experiment No.')+'<br>'+esc(d.experimentTitle||'Experiment Title')+'</div><div class="sx-cover-meta"><div><strong>Submitted To</strong>'+esc(d.teacher||'Teacher Name')+'<br>'+esc(d.designation||'Designation')+'<br>'+esc(d.department||'Department')+'</div><div><strong>Submitted By</strong>'+esc(d.student||'Student Name')+'<br>ID: '+esc(d.studentId||'Student ID')+'<br>'+esc(d.program||'Program')+'<br>Section: '+esc(d.section||'Section')+'</div></div><div style="margin-top:22px;font-size:11px;color:#64766c">Semester: '+esc(d.semester||'—')+'<br>Submission Date: '+esc(d.submissionDate||'—')+'</div><div style="height:6px;background:'+c+';border-radius:6px;margin-top:26px"></div>';
}
function sxPrintLab(d){
 if(!d||!Object.keys(d).length){toast('Cover information পাওয়া যায়নি।');return}
 const w=window.open('','_blank');if(!w){toast('Print window blocked. Browser popup allow করো।');return}
 const c=d.theme||'#16785f';
 w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Lab Report Cover</title><style>@page{size:A4;margin:18mm}*{box-sizing:border-box}body{font-family:Arial,"Noto Sans Bengali",sans-serif;color:#20372d;margin:0}.cover{min-height:257mm;border:1px solid #d8e3dc;padding:18mm 16mm;display:flex;flex-direction:column;text-align:center;position:relative}.top{height:7px;background:'+c+';margin:-18mm -16mm 18mm}.univ{font-size:23px;font-weight:800;margin:22mm 0 7px}.dept{color:#65766d;font-size:14px}.heading{border-top:3px solid '+c+';border-bottom:3px solid '+c+';color:'+c+';font-size:25px;font-weight:900;letter-spacing:2px;padding:17px 0;margin:42mm 0 18px}.course{font-size:14px;color:#53655b}.exp{font-size:17px;font-weight:bold;line-height:1.7;margin:20px 0 30px}.meta{display:grid;grid-template-columns:1fr 1fr;gap:28px;text-align:left;margin-top:auto;font-size:13px;line-height:1.9}.meta strong{display:block;border-bottom:1px solid #9eb5a6;margin-bottom:8px;color:'+c+';font-size:14px}.foot{margin-top:25px;font-size:12px;color:#65766d}.bottom{height:7px;background:'+c+';margin:22px 0 0}@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body><div class="cover"><div class="top"></div><div class="univ">'+esc(d.university||'YOUR UNIVERSITY NAME')+'</div><div class="dept">'+esc(d.department||'Department')+'</div><div class="heading">'+esc(d.heading||'LABORATORY REPORT')+'</div><div class="course"><b>'+esc(d.courseCode||'')+'</b> · '+esc(d.courseTitle||'')+'</div><div class="exp">'+esc(d.experimentNo||'')+'<br>'+esc(d.experimentTitle||'')+'</div><div class="meta"><div><strong>Submitted To</strong>'+esc(d.teacher||'')+'<br>'+esc(d.designation||'')+'<br>'+esc(d.department||'')+'</div><div><strong>Submitted By</strong>'+esc(d.student||'')+'<br>ID: '+esc(d.studentId||'')+'<br>'+esc(d.program||'')+'<br>Section: '+esc(d.section||'')+'</div></div><div class="foot">Semester: '+esc(d.semester||'—')+'<br>Submission Date: '+esc(d.submissionDate||'—')+'</div><div class="bottom"></div></div><script>window.onload=function(){setTimeout(function(){window.focus();window.print()},300)}<\/script></body></html>');
 w.document.close();
}
function assignmentsHTML(){
 const list=sxRecords('assignment').sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'));
 return sxHero('STUDY WORKSPACE','Assignments & Projects','Submission deadline, course work, team project ও progress track করো।','▣')+
 '<div class="sx-grid"><div class="sx-card sx-span-5"><h3>নতুন Assignment / Project</h3><form id="sx-assignment-form"><div class="sx-field"><label>Work Type</label><select name="kind"><option value="Assignment">Assignment</option><option value="Project">Project</option><option value="Lab Report">Lab Report</option><option value="Presentation">Presentation</option></select></div><div class="sx-field"><label>Title</label><input name="title" required placeholder="কাজের নাম"></div><div class="sx-form-grid"><div class="sx-field"><label>Course</label><input name="course" placeholder="Course name"></div><div class="sx-field"><label>Due Date</label><input type="date" name="due"></div><div class="sx-field"><label>Priority</label><select name="priority"><option>Normal</option><option>High</option><option>Urgent</option></select></div><div class="sx-field"><label>Status</label><select name="status"><option value="todo">To do</option><option value="progress">In progress</option><option value="done">Completed</option></select></div></div><div class="sx-field"><label>Notes / Team Members</label><textarea name="notes"></textarea></div><button class="sx-btn">Save Work</button></form></div><div class="sx-card sx-span-7"><div class="sx-between"><h3>Work Board</h3><span class="sx-chip">'+list.length+' items</span></div>'+(list.length?list.map(x=>'<div class="sx-between" style="padding:11px 0;border-bottom:1px solid #edf1ee"><div style="min-width:0"><b>'+esc(x.title)+'</b><div class="sx-muted">'+esc(x.kind)+' · '+esc(x.course||'No course')+' · Due '+(x.due||'—')+'</div><div class="sx-muted">'+esc(x.notes||'')+'</div></div><div class="sx-row"><select class="sx-input" style="width:125px" data-sx-status="'+x.id+'"><option value="todo" '+(x.status==='todo'?'selected':'')+'>To do</option><option value="progress" '+(x.status==='progress'?'selected':'')+'>In progress</option><option value="done" '+(x.status==='done'?'selected':'')+'>Completed</option></select><button class="sx-btn danger" data-sx-action="delete-record" data-type="assignment" data-id="'+x.id+'">×</button></div></div>').join(''):sxEmpty('এখনো কোনো Assignment বা Project নেই।'))+'</div></div>';
}
function routineHTML(){
 const list=sxRecords('schedule').sort((a,b)=>(['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'].indexOf(a.day)-['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'].indexOf(b.day))||(a.start||'').localeCompare(b.start||''));
 const days=['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'];
 return sxHero('ACADEMIC ROUTINE','Class Routine & Attendance','সাপ্তাহিক ক্লাস রুটিন বানাও এবং প্রতিটি ক্লাসে Present/Absent mark করো।','◷')+
 '<div class="sx-grid"><div class="sx-card sx-span-5"><h3>Class Add করো</h3><form id="sx-schedule-form"><div class="sx-field"><label>Course / Class Name</label><input name="course" required placeholder="যেমন: Database System"></div><div class="sx-form-grid"><div class="sx-field"><label>Course Code</label><input name="code"></div><div class="sx-field"><label>Day</label><select name="day">'+days.map(d=>'<option>'+d+'</option>').join('')+'</select></div><div class="sx-field"><label>Start Time</label><input type="time" name="start" required></div><div class="sx-field"><label>End Time</label><input type="time" name="end" required></div><div class="sx-field sx-full"><label>Room / Teacher</label><input name="room" placeholder="Room, teacher or online link"></div></div><button class="sx-btn">Save Class</button></form></div><div class="sx-card sx-span-7"><h3>Weekly Routine & Attendance</h3>'+(list.length?list.map(x=>{const at=sxRecords('attendance').filter(a=>a.classId===x.id),pr=at.filter(a=>a.status==='present').length,ab=at.filter(a=>a.status==='absent').length,total=pr+ab,pct=total?pr/total*100:0;return '<div style="padding:12px 0;border-bottom:1px solid #edf1ee"><div class="sx-between"><div><b>'+esc(x.course)+'</b><div class="sx-muted">'+esc(x.code||'')+' · '+x.day+' · '+(x.start||'')+'–'+(x.end||'')+' · '+esc(x.room||'')+'</div></div><span class="sx-chip">'+(total?Math.round(pct)+'% attendance':'No record')+'</span></div><div class="sx-progress" style="margin:8px 0"><span style="width:'+pct+'%"></span></div><div class="sx-row">'+sxButton('Present','mark-present','soft').replace('data-sx-action="mark-present"','data-sx-action="mark-attendance" data-id="'+x.id+'" data-status="present"')+sxButton('Absent','mark-absent','outline').replace('data-sx-action="mark-absent"','data-sx-action="mark-attendance" data-id="'+x.id+'" data-status="absent"')+sxButton('Delete','delete-record','danger').replace('data-sx-action="delete-record"','data-sx-action="delete-record" data-type="schedule" data-id="'+x.id+'"')+'</div><div class="sx-muted">Present '+pr+' · Absent '+ab+' · Total marked '+total+'</div></div>'}).join(''):sxEmpty('প্রথমে তোমার সাপ্তাহিক ক্লাস যোগ করো।'))+'</div></div>';
}
function habitsHTML(){
 const list=sxRecords('habit');
 return sxHero('PERSONAL GROWTH','Habit & Skill Tracker','প্রতিদিনের পড়ার অভ্যাস, স্বাস্থ্যকর রুটিন ও নতুন skill শেখার অগ্রগতি রাখো।','⌁')+
 '<div class="sx-grid"><div class="sx-card sx-span-5"><h3>Habit / Skill যোগ করো</h3><form id="sx-habit-form"><div class="sx-field"><label>Type</label><select name="kind"><option value="habit">Daily Habit</option><option value="skill">Skill Development</option></select></div><div class="sx-field"><label>Name</label><input name="title" required placeholder="যেমন: ২০টি Vocabulary / Python practice"></div><div class="sx-field"><label>Daily Target / Notes</label><input name="target" placeholder="যেমন: ৩০ মিনিট / ২০টি শব্দ"></div><div class="sx-field"><label>Skill Progress (%) — Skill হলে</label><input name="progress" type="number" min="0" max="100" value="0"></div><button class="sx-btn">Save Habit / Skill</button></form></div><div class="sx-card sx-span-7"><h3>My Habits & Skills</h3>'+(list.length?list.map(x=>{const ds=x.doneDates||[],done=ds.includes(sxNow());return '<div class="sx-between" style="padding:12px 0;border-bottom:1px solid #edf1ee"><div><b>'+esc(x.title)+'</b><div class="sx-muted">'+(x.kind==='skill'?'Skill':'Habit')+' · '+esc(x.target||'')+' · '+(x.kind==='skill'?sxNum(x.progress)+'% progress':ds.length+' completed days')+'</div>'+(x.kind==='skill'?'<div class="sx-progress" style="margin-top:7px"><span style="width:'+Math.min(100,sxNum(x.progress))+'%"></span></div>':'')+'</div><div class="sx-row">'+(x.kind==='skill'?'<button class="sx-btn soft" data-sx-action="skill-progress" data-id="'+x.id+'">Update %</button>':'<button type="button" class="sx-btn '+(done?'outline':'soft')+'" data-sx-action="habit-done" data-id="'+x.id+'" '+(done?'disabled':'')+'>'+(done?'Done today':'Mark today')+'</button>')+'<button class="sx-btn danger" data-sx-action="delete-record" data-type="habit" data-id="'+x.id+'">×</button></div></div>'}).join(''):sxEmpty('প্রথমে নিজের daily habit ও skill যোগ করো।'))+'</div></div>';
}
function careerHTML(){
 const list=sxRecords('career').sort((a,b)=>(a.deadline||'9999').localeCompare(b.deadline||'9999'));
 return sxHero('FUTURE & CAREER','Career & Scholarship Center','Job, internship, scholarship, higher study ও certification-এর আবেদন এবং deadline track করো।','▱')+
 '<div class="sx-grid"><div class="sx-card sx-span-5"><h3>Opportunity Add</h3><form id="sx-career-form"><div class="sx-field"><label>Category</label><select name="kind"><option>Job</option><option>Scholarship</option><option>Internship</option><option>Higher Study</option><option>Certification</option></select></div><div class="sx-field"><label>Title / Position</label><input name="title" required></div><div class="sx-field"><label>Organization / University</label><input name="organization"></div><div class="sx-form-grid"><div class="sx-field"><label>Deadline</label><input name="deadline" type="date"></div><div class="sx-field"><label>Status</label><select name="status"><option>Interested</option><option>Preparing</option><option>Applied</option><option>Interview</option><option>Selected</option><option>Rejected</option></select></div></div><div class="sx-field"><label>Official URL</label><input name="url" type="url" placeholder="https://..."></div><div class="sx-field"><label>Notes</label><textarea name="notes"></textarea></div><button class="sx-btn">Save Opportunity</button></form></div><div class="sx-card sx-span-7"><h3>My Opportunities</h3>'+(list.length?list.map(x=>'<div class="sx-between" style="padding:12px 0;border-bottom:1px solid #edf1ee"><div><b>'+esc(x.title)+'</b><div class="sx-muted">'+esc(x.kind)+' · '+esc(x.organization||'')+' · '+esc(x.status||'')+'</div><div class="sx-muted">Deadline: '+(x.deadline||'—')+'</div>'+(x.url?'<a href="'+esc(x.url)+'" target="_blank" rel="noopener" class="small">Official Link ↗</a>':'')+'</div><button class="sx-btn danger" data-sx-action="delete-record" data-type="career" data-id="'+x.id+'">×</button></div>').join(''):sxEmpty('এখনো কোনো Career Opportunity যোগ করা হয়নি।'))+'</div></div>';
}
function financeHTML(){
 const list=sxRecords('transaction').sort((a,b)=>(b.date||'').localeCompare(a.date||''));
 const income=list.filter(x=>x.kind==='income').reduce((a,x)=>a+sxNum(x.amount),0),expense=list.filter(x=>x.kind==='expense').reduce((a,x)=>a+sxNum(x.amount),0);
 return sxHero('PERSONAL FINANCE','Student Finance','হাতখরচ, tuition fee, books, internet, scholarship income ও মাসিক budget track করো।','৳')+
 '<div class="sx-grid">'+sxCard('Total Income',sxMoney(income),'Saved income entries','＋')+sxCard('Total Expense',sxMoney(expense),'Saved expense entries','−')+sxCard('Balance',sxMoney(income-expense),'Income − Expense','৳')+sxCard('Transactions',list.length,'মোট রেকর্ড','≡')+'</div>'+
 '<div class="sx-grid"><div class="sx-card sx-span-5"><h3>Income / Expense Add</h3><form id="sx-finance-form"><div class="sx-field"><label>Type</label><select name="kind"><option value="expense">Expense</option><option value="income">Income</option></select></div><div class="sx-field"><label>Description</label><input name="title" required placeholder="Books, tuition, internet..."></div><div class="sx-form-grid"><div class="sx-field"><label>Amount (৳)</label><input name="amount" type="number" min="0.01" step="0.01" required></div><div class="sx-field"><label>Date</label><input name="date" type="date" value="'+sxNow()+'"></div></div><div class="sx-field"><label>Category</label><input name="category" placeholder="Education / Food / Travel"></div><button class="sx-btn">Save Transaction</button></form></div><div class="sx-card sx-span-7"><h3>Transaction History</h3>'+(list.length?'<div class="sx-table-wrap"><table class="sx-table"><thead><tr><th>Date</th><th>Description</th><th>Type</th><th>Amount</th><th></th></tr></thead><tbody>'+list.map(x=>'<tr><td>'+esc(x.date||'')+'</td><td>'+esc(x.title)+'</td><td>'+esc(x.kind)+'</td><td class="'+(x.kind==='income'?'sx-grade-good':'sx-grade-bad')+'">'+(x.kind==='income'?'+':'−')+sxMoney(x.amount)+'</td><td><button class="sx-btn danger" data-sx-action="delete-record" data-type="transaction" data-id="'+x.id+'">×</button></td></tr>').join('')+'</tbody></table></div>':sxEmpty('কোনো Transaction নেই।'))+'</div></div>';
}
function vaultHTML(){
 const list=sxRecords('document').sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
 return sxHero('PERSONAL DOCUMENTS','Document Vault','Certificate, marksheet, CV, NID copy বা academic document-এর নাম ও ফাইল নিরাপদে এই Browser-এ রাখো।','▣')+
 '<div class="sx-grid"><div class="sx-card sx-span-5"><h3>Document Save</h3><form id="sx-vault-form"><div class="sx-field"><label>Document Name</label><input name="title" required placeholder="যেমন: Transcript / CV"></div><div class="sx-field"><label>Category</label><select name="category"><option>Certificate</option><option>Marksheet / Transcript</option><option>CV / Resume</option><option>Identity</option><option>Other</option></select></div><div class="sx-field"><label>File (সর্বোচ্চ 10 MB)</label><input name="file" type="file"></div><div class="sx-field"><label>External Secure Link (optional)</label><input name="url" type="url" placeholder="https://drive.google.com/..."></div><div class="sx-field"><label>Notes</label><textarea name="notes"></textarea></div><button class="sx-btn">Save Document</button></form><div class="sx-muted" style="margin-top:9px">ডেটা এই Browser-এর IndexedDB-তে থাকবে। Public GitHub Repository-তে Upload হবে না। Backup Export-এ যুক্ত হবে।</div></div><div class="sx-card sx-span-7"><h3>Saved Documents</h3>'+(list.length?list.map(x=>'<div class="sx-between" style="padding:12px 0;border-bottom:1px solid #edf1ee"><div><b>'+esc(x.title)+'</b><div class="sx-muted">'+esc(x.category||'')+' · '+esc(x.fileName||'Link only')+' · '+new Date(x.createdAt).toLocaleDateString('bn-BD')+'</div>'+(x.url?'<a href="'+esc(x.url)+'" target="_blank" rel="noopener" class="small">Open link ↗</a>':'')+'</div><div class="sx-row">'+(x.dataUrl?'<button class="sx-btn soft" data-sx-action="download-document" data-id="'+x.id+'">Download</button>':'')+'<button class="sx-btn danger" data-sx-action="delete-record" data-type="document" data-id="'+x.id+'">×</button></div></div>').join(''):sxEmpty('এখনো কোনো Document Save করা হয়নি।'))+'</div></div>';
}
function researchHTML(){
 const list=sxRecords('reference').sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
 return sxHero('ACADEMIC RESEARCH','Research & Reference Library','Research paper, book, DOI, website, citation ও project source এক জায়গায় সংরক্ষণ করো।','⌕')+
 '<div class="sx-grid"><div class="sx-card sx-span-5"><h3>Reference Add</h3><form id="sx-research-form"><div class="sx-field"><label>Title</label><input name="title" required></div><div class="sx-field"><label>Type</label><select name="kind"><option>Research Paper</option><option>Book</option><option>Website</option><option>Journal</option><option>Dataset</option></select></div><div class="sx-field"><label>Author / Organization</label><input name="author"></div><div class="sx-field"><label>DOI / URL</label><input name="url" placeholder="https://..."></div><div class="sx-field"><label>Project / Subject</label><input name="subject"></div><div class="sx-field"><label>Notes / Citation Details</label><textarea name="notes"></textarea></div><button class="sx-btn">Save Reference</button></form></div><div class="sx-card sx-span-7"><h3>My References</h3>'+(list.length?list.map(x=>'<div style="padding:12px 0;border-bottom:1px solid #edf1ee"><div class="sx-between"><b>'+esc(x.title)+'</b><button class="sx-btn danger" data-sx-action="delete-record" data-type="reference" data-id="'+x.id+'">×</button></div><div class="sx-muted">'+esc(x.kind)+' · '+esc(x.author||'')+' · '+esc(x.subject||'')+'</div><div class="sx-muted">'+esc(x.notes||'')+'</div>'+(x.url?'<a href="'+esc(x.url)+'" target="_blank" rel="noopener" class="small">Open Source ↗</a>':'')+'</div>').join(''):sxEmpty('এখনো Reference Save করা হয়নি।'))+'</div></div>';
}
function studentRenderHTML(page){
 if(page==='studenthub')return studentHubHTML();
 if(page==='university')return universityHTML();
 if(page==='labstudio')return labStudioHTML();
 if(page==='assignments')return assignmentsHTML();
 if(page==='routine')return routineHTML();
 if(page==='habits')return habitsHTML();
 if(page==='career')return careerHTML();
 if(page==='finance')return financeHTML();
 if(page==='vault')return vaultHTML();
 if(page==='research')return researchHTML();
 return sxEmpty('Section পাওয়া যায়নি।');
}
const sxBaseRenderPage=renderPage;
renderPage=async function(){
 if(SX_PAGES.includes(currentPage)){
  await refreshPageData(currentPage);
  document.getElementById('content').innerHTML=studentRenderHTML(currentPage);
  if(currentPage==='labstudio')sxLabPreview();
  updateActivityTimerUI();
  return;
 }
 return sxBaseRenderPage();
};
function sxFormData(form){return Object.fromEntries(new FormData(form).entries())}
async function sxSave(form,type){const d=sxFormData(form);d.type=type;d.id=id();d.createdAt=Date.now();await put('studentData',d);await refreshData();await renderPage();toast('তথ্য সংরক্ষণ হয়েছে।')}
function sxAddRuleRow(){const body=document.getElementById('sxGradeBody');if(!body)return;const row=document.createElement('div');row.className='sx-rule-row';row.innerHTML='<input type="number" min="0" max="100" step="0.01" value="0" data-sx-rule="min"><input value="New" data-sx-rule="letter"><input type="number" min="0" max="4" step="0.01" value="0" data-sx-rule="gp"><button type="button" class="sx-btn danger" data-sx-action="remove-grade-row">×</button>';body.appendChild(row)}
function sxPrintSavedLab(idv){const r=sxRecord('labReport',idv);if(r)sxPrintLab(r);else toast('Saved cover পাওয়া যায়নি।')}
document.addEventListener('click',async function(e){
 const b=e.target.closest('[data-sx-action]');if(!b)return;
 const a=b.dataset.sxAction,idv=b.dataset.id,type=b.dataset.type;
 if(a==='goto-university'){setPage('university');return}
 if(a==='add-grade-row'){sxAddRuleRow();return}
 if(a==='remove-grade-row'){b.closest('.sx-rule-row')?.remove();return}
 if(a==='save-grade-scale'){
  const rows=[...document.querySelectorAll('#sxGradeBody .sx-rule-row')].map(r=>({min:sxNum(r.querySelector('[data-sx-rule="min"]').value,-1),letter:r.querySelector('[data-sx-rule="letter"]').value.trim(),gp:sxNum(r.querySelector('[data-sx-rule="gp"]').value,-1)}));
  if(!rows.length||rows.some(r=>r.min<0||r.min>100||!r.letter||r.gp<0||r.gp>4)){toast('Grade scale-এর Mark, Letter ও GPA সঠিকভাবে পূরণ করো।');return}
  const p=sxProfile();await put('studentData',{...p,gradeRules:rows.sort((x,y)=>y.min-x.min),updatedAt:Date.now()});await refreshData();await renderPage();toast('Grading scale Save হয়েছে।');return;
 }
 if(a==='delete-record'){if(confirm('এই record মুছে ফেলবে?')){await del('studentData',idv);await renderPage();toast('Record মুছে ফেলা হয়েছে।')}return}
 if(a==='lab-print'){sxLabPreview();sxPrintLab(sxLabValues());return}
 if(a==='lab-save'){const f=document.getElementById('sx-lab-form');if(f){const d=sxFormData(f);d.id=id();d.type='labReport';d.createdAt=Date.now();await put('studentData',d);await renderPage();toast('Lab Report cover draft Save হয়েছে।')}return}
 if(a==='lab-print-saved'){sxPrintSavedLab(idv);return}
 if(a==='mark-attendance'){
  const date=sxNow(),old=sxRecords('attendance').find(x=>x.classId===idv&&x.date===date),rec={id:old?old.id:id(),type:'attendance',classId:idv,date,status:b.dataset.status,createdAt:old?.createdAt||Date.now()};
  await put('studentData',rec);await renderPage();toast('Attendance saved: '+b.dataset.status);return;
 }
 if(a==='habit-done'){
  const h=sxRecord('habit',idv);if(h){const ds=[...(h.doneDates||[])];if(!ds.includes(sxNow()))ds.push(sxNow());await put('studentData',{...h,doneDates:ds,updatedAt:Date.now()});await renderPage();toast('আজকের Habit সম্পন্ন হয়েছে।')}return;
 }
 if(a==='skill-progress'){
  const h=sxRecord('habit',idv);if(h){const v=prompt('Skill progress কত শতাংশ?',String(h.progress||0));if(v!==null){const n=sxNum(v,-1);if(n<0||n>100){toast('০–১০০ এর মধ্যে দাও।');return}await put('studentData',{...h,progress:n,updatedAt:Date.now()});await renderPage()}}return;
 }
 if(a==='download-document'){
  const d=sxRecord('document',idv);if(d?.dataUrl){const blob=dataURLToBlob(d.dataUrl),u=URL.createObjectURL(blob),link=document.createElement('a');link.href=u;link.download=d.fileName||d.title||'document';link.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}return;
 }
});
document.addEventListener('submit',async function(e){
 const f=e.target;if(!f.id||!f.id.startsWith('sx-'))return;e.preventDefault();
 if(f.id==='sx-profile-form'){
  const d=sxFormData(f),p=sxProfile();Object.assign(p,{university:d.university.trim(),department:d.department.trim(),program:d.program.trim(),semester:d.semester.trim(),baselineCgpa:sxNum(d.baselineCgpa),completedCredits:sxNum(d.completedCredits),targetCgpa:sxNum(d.targetCgpa),futureCredits:sxNum(d.futureCredits),plannedGpa:sxNum(d.plannedGpa),updatedAt:Date.now()});
  if(p.baselineCgpa<0||p.baselineCgpa>4||p.targetCgpa<0||p.targetCgpa>4||p.plannedGpa<0||p.plannedGpa>4||p.completedCredits<0||p.futureCredits<0){toast('CGPA ০–৪ এবং Credit শূন্য বা তার বেশি হতে হবে।');return}
  await put('studentData',p);await renderPage();toast('University Profile Save হয়েছে।');return;
 }
 if(f.id==='sx-course-form'){
  const d=sxFormData(f),marks=sxNum(d.marks,-1),credits=sxNum(d.credits,-1),gr=sxGrade(marks);
  if(marks<0||marks>100||credits<=0){toast('Marks ০–১০০ এবং Credit শূন্যের বেশি হতে হবে।');return}
  await put('studentData',{id:id(),type:'course',title:d.title.trim(),code:d.code.trim(),semester:d.semester.trim(),credits,marks,letter:gr.letter,gp:gr.gp,createdAt:Date.now()});await renderPage();toast('Course GPA হিসাব করে Save হয়েছে।');return;
 }
 if(f.id==='sx-lab-form'){await sxSave(f,'labReport');return}
 if(f.id==='sx-assignment-form'){const d=sxFormData(f);d.title=d.title.trim();d.type='assignment';d.id=id();d.createdAt=Date.now();await put('studentData',d);await renderPage();toast('Assignment / Project Save হয়েছে।');return}
 if(f.id==='sx-schedule-form'){const d=sxFormData(f);d.type='schedule';d.id=id();d.createdAt=Date.now();await put('studentData',d);await renderPage();toast('Class Routine Save হয়েছে।');return}
 if(f.id==='sx-habit-form'){const d=sxFormData(f);d.type='habit';d.id=id();d.progress=sxNum(d.progress);d.doneDates=[];d.createdAt=Date.now();await put('studentData',d);await renderPage();toast('Habit / Skill Save হয়েছে।');return}
 if(f.id==='sx-career-form'){const d=sxFormData(f);d.type='career';d.id=id();d.createdAt=Date.now();if(d.url&&!/^https?:\/\//i.test(d.url)){toast('URL অবশ্যই http:// অথবা https:// দিয়ে শুরু হবে।');return}await put('studentData',d);await renderPage();toast('Career Opportunity Save হয়েছে।');return}
 if(f.id==='sx-finance-form'){const d=sxFormData(f);d.amount=sxNum(d.amount,-1);if(d.amount<=0){toast('Amount শূন্যের বেশি হতে হবে।');return}d.type='transaction';d.id=id();d.createdAt=Date.now();await put('studentData',d);await renderPage();toast('Transaction Save হয়েছে।');return}
 if(f.id==='sx-vault-form'){
  const d=sxFormData(f),file=f.querySelector('[name="file"]').files[0];if(file){if(file.size>10*1024*1024){toast('ফাইল ১০ MB-এর কম হতে হবে।');return}d.dataUrl=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(r.error);r.readAsDataURL(file)});d.fileName=file.name;d.fileType=file.type;d.fileSize=file.size}
  if(d.url&&!/^https?:\/\//i.test(d.url)){toast('External link সঠিক নয়।');return}d.type='document';d.id=id();d.createdAt=Date.now();delete d.file;await put('studentData',d);await renderPage();toast('Document Vault-এ Save হয়েছে।');return;
 }
 if(f.id==='sx-research-form'){const d=sxFormData(f);if(d.url&&!/^https?:\/\//i.test(d.url)){toast('Source URL সঠিক নয়।');return}d.type='reference';d.id=id();d.createdAt=Date.now();await put('studentData',d);await renderPage();toast('Reference Save হয়েছে।');return}
});
document.addEventListener('change',async function(e){
 if(e.target.matches('[data-sx-status]')){const r=sxRecord('assignment',e.target.dataset.sxStatus);if(r){await put('studentData',{...r,status:e.target.value,updatedAt:Date.now()});await renderPage()}}
 if(e.target.name==='marks'&&e.target.closest('#sx-course-form')){const preview=document.getElementById('sxGradePreview'),g=sxGrade(sxNum(e.target.value,-1));if(preview)preview.textContent=e.target.value===''?'Marks দিলে হিসাব হবে':g.letter+' · GPA '+sxFmt(g.gp)}
});
document.addEventListener('input',function(e){if(e.target.closest('#sx-lab-form'))sxLabPreview()});
const oldBaseTitle=document.title; 
})();
