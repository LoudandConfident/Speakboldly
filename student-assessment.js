import {hubAccountSession} from './hub-account-session.js';
import {hubAccountToken} from './hub-account-session.js';
import {enrolledDashboardSections,learnerDashboardAccess} from './hub-personalization.js';
import {protectStudentReading} from './student-reading-guard.js';
import {BACK_ARROW} from './back-control.js?v=back-links-1';
import {isRetiredCourseMaterial} from './retired-course-materials.js?v=retired-kids-program-1';
import {studentBookCards,studentBookForLevel,studentBookVersion,loadNativeStudentBook} from './student-book-content.js?v=curriculum-release-1';
import {learningHubRoute,learningCardFromHash} from './learning-hub-routes.js?v=twister-daily-1';
import {deferredController} from './deferred-controller.js?v=ready-hub-1';
import {readDriveFolderFile} from './drive-folder-files.js?v=1';
import {renderPracticeZone,PRACTICE_ACCESS_KEY} from './practice-zone.js?v=listening-title-1';
import {renderMaterialLibrary,materialFolderLevels,MATERIAL_FOLDERS,materialFilesForLevel} from './material-library.js?v=listening-title-1';
import {createLoadingNotice} from './loading-notice.js?v=visible-loading';
import {enterHubArea,enterHubLevel,hubGrantPayload,hubEntry,refreshHubAccess,updateHubAccess,hasHubGrant,enrolledGreeting} from './hub-level-access.js?v=registered-folder-email-1';
import {withBerlitzBooks} from './berlitz-material.js?v=drive-folders-1';
// Download the document/PDF tools only when someone opens a file.
let documentViewer,documentViewerPending;
function loadDocumentViewer(){return documentViewerPending ||= import('./learning-document-viewer.js?v=curriculum-release-1').then(module=>documentViewer=module).catch(error=>{documentViewerPending=null;throw error;});}
const closeLearningDocument=doc=>documentViewer?.closeLearningDocument(doc);
const updateLearningDocumentAccess=(doc,items)=>documentViewer?.updateLearningDocumentAccess(doc,items);
const openLearningDocument=(doc,item)=>documentViewer.openLearningDocument(doc,item);
import {learningFolderPasswordGroup} from './learning-hub-sections.js?v=ask-coach-1';
import {chooseLearningLevel} from './learning-level-dialog.js?v=password-free-1';
import {learningDocumentTitle,learningDocumentLevel,learningDocumentCategory,learningDocumentPart,createLearningDocumentCard,isLearningBook,studentBookResourceKind} from './learning-document-cards.js?v=listening-title-1';
import {ensurePortalFolderTree,portalItemFolder} from './portal-folder-tree.js?v=learning-space';
import {initializePractice} from './student-practice.js';
import {assertPortalAllowed,noteWrongPassword,PORTAL_ATTEMPT_KEY,PORTAL_LOCK_MESSAGE,clearFolderPasswords,unlockStudentFolder} from './student-portal-attempts.js?v=ask-coach-1';
import {openPopup} from './popups.js?v=same-tab-112';

const SESSION_KEY='speak-boldly-assessment-session-v1';
const levelChoices=(group,title,count)=>Array.from({length:count},(_,i)=>({key:group+':'+(i+1),label:title+' · Level '+(i+1)}));
const studentZone={id:'student-zone',title:'SB Student Zone',choiceLabel:'Course folder',choices:[
 ...levelChoices('material','General English',12),...MATERIAL_FOLDERS.filter(folder=>folder.id!=='general').map(folder=>({key:'library:'+folder.id,label:folder.title})),
]};
const examZone={title:'Put it to the test',choiceLabel:'Exam',choices:[...levelChoices('exams','Speak Boldly',12),...levelChoices('other-exams','Other curriculums',6)]};
const STUDENT_EXAMS_WEB_APP="https://script.google.com/macros/s/AKfycbz6CwMAv4mosev17Pw3BfnbMPESUk64QT-AlKPL6_8e3tlknBg-9ReLA3ejvFfRKfJX/exec?view=student-exams";

export function initializeStudentAssessment(doc) {
 const root=doc.querySelector('#students-portal'),content=root.querySelector('#portal-content'),status=root.querySelector('#portal-access-status'),panel=root.querySelector('#portal-exams');
 protectStudentReading(doc,root,{
  documentShortcuts:true,
  active:()=>!root.hidden&&doc.defaultView.location.hash.startsWith('#students-portal')
 });
 const blocked=doc.createElement('p');blocked.id='student-portal-lockout';blocked.hidden=true;blocked.setAttribute('role','alert');content.before(blocked);
 const booking=deferredController(()=>import('./student-booking.js?v=60-minute-sessions-1').then(m=>m.initializeStudentBooking(doc)),{doc,host:root.querySelector('#portal-calendar'),label:'Session Calendar',methods:['open','warm']});
 const mission=deferredController(()=>import('./daily-mission.js?v=inside-pages-2').then(m=>m.initializeDailyMission(doc)),{doc,host:root.querySelector('#daily-mission'),label:'Daily Challenge'});
 const monthly=deferredController(()=>import('./monthly-learning.js?v=learning-hub-accounts-2').then(m=>m.initializeMonthlyLearning(doc)),{doc,host:root.querySelector('#portal-monthly'),label:'Culture Corner'});
 const contact=deferredController(()=>import('./student-contact.js?v=coach-excuses-28').then(m=>m.initializeStudentContact(doc)),{doc,host:root.querySelector('#portal-contact'),label:'Ask your coach'});
 const studio=deferredController(()=>import('./studio-preview.js?v=back-links-1').then(m=>m.initializeStudioPreview(doc)),{doc,host:root.querySelector('#portal-studio'),label:'SB Studio'});
 const twisters=deferredController(()=>import('./tongue-twisters.js?v=natural-voice-2').then(m=>m.initializeTongueTwisters(doc)),{doc,host:root.querySelector('#portal-tongue-twisters'),label:'Tongue Twister Pop!'});
 const profile=doc.createElement('section');profile.id='student-assessment-profile';profile.className='assessment-entry';profile.hidden=true;profile.setAttribute('aria-label','Assessment details');
 const endpoint=root.querySelector('#client-sheet-connect').elements.endpoint.defaultValue;
 const loadingNotice=createLoadingNotice(doc,root.querySelector('#client-portal'),'hub-loading-status'),pendingCatalog=new Map();
 initializePractice(doc);
 let accounts;
 function loadAccounts(){
  return accounts ||= import('./learning-hub-account.js?v=hub-welcome-1')
   .then(module=>module.initializeLearningHubAccount(doc,root,endpoint))
   .catch(()=>{accounts=null;});
 }


 const tabs=[...root.querySelectorAll('[data-portal-tab]')].filter(el=>['exercises','material','exams','contact','calendar','practice','listening','monthly','mission','studio','accent','tongue-twisters'].includes(el.dataset.portalTab));
 const sectionControllers={calendar:booking,monthly,contact,studio,'tongue-twisters':twisters};
 let selectedSection=null,activeLearningSection=null,documentRequest=0,openingCard=null,returnFocus=null;
 let learningLevel=null,learningPasscode='',examPasscode='',latestItems=[];
 let exercisesUnlocked=false;
 let passwordMetadata=null,assessmentUnlocked=false,resumableSession=null;
 let token='',student=null,epoch=0,saveTimer,tick,accessTimer,queue=Promise.resolve(),busy=false;
 const generalExams=deferredController(()=>import('./exam-workspace.js?v=oral-writing-split-1').then(m=>m.initializeExamWorkspace(doc,{call,panel,setBusy:value=>{busy=value;}})),{doc,host:panel,methods:['show'],label:'General English exams'});
 const text=(tag,value)=>{const el=doc.createElement(tag);el.textContent=value;return el;};
 async function performCall(action,data={}) {
  
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000);
  try {
   const response=await doc.defaultView.fetch(endpoint,{method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action,token,hubGrants:hubGrantPayload(),...data}),signal:controller.signal});
   const result=await response.json();if(result.hubAccess)updateHubAccess(result.hubAccess,doc);if(action==='studentPortalAccess'&&Array.isArray(result.items))result.items=withBerlitzBooks(result.items.filter(item=>!isRetiredCourseMaterial(item)).map(item=>({...item,enabled:result.passwordFreeFiles===true&&item.enabled})));
   if(!response.ok||!result.ok)throw new Error(/Incorrect connection key|Not authorized|Invalid action/.test(result.error||'')?'This part of the portal is not ready yet. Please contact your instructor.':result.error||'The assessment could not be saved.');
   return result;
  }catch(error){if(error.name==='AbortError')throw new Error(action==='studentPortalAccess'?'The shared file list took too long to load. Reopen the folder to retry.':action==='studentExamDraft'?'Saving answers took too long. Retry Save answers; your current answers are still on this page.':action==='studentExamSubmit'?'Submission confirmation took too long. Retry Submit assessment; the same attempt will not be duplicated.':'Google Sheets took too long to respond. Please try again.');if(error instanceof TypeError)throw new Error('Could not reach the portal. Please check your connection and try again.');throw error;}
  finally{clearTimeout(timer);}
 }
 function call(action,data={}){if(action!=='studentPortalAccess')return performCall(action,data);const signature=JSON.stringify([token,hubGrantPayload(),data]);if(pendingCatalog.has(signature))return pendingCatalog.get(signature);const promise=performCall(action,data).finally(()=>{if(pendingCatalog.get(signature)===promise)pendingCatalog.delete(signature);});pendingCatalog.set(signature,promise);return promise;}
 const collect=form=>{const answers=form.dataset.examVersion==='2'?{examVersion:2,A:{},B:{},C:{},D:{},E:'',F:{}}:{A:{},B:{},C:{},D:'',E:''};for(const [name,value]of new doc.defaultView.FormData(form)){const [section,number]=name.split('.');if(number)answers[section][number]=(section==='A'||(answers.examVersion===2&&section==='C'))?Number(value):value;else answers[section]=value;}return answers;};
 function remember(level){try{doc.defaultView.sessionStorage.setItem(SESSION_KEY,JSON.stringify({token,student,level}));}catch{}}
 function lock(){setAccountGate(false);generalExams.lock();selectedSection=null;activeLearningSection=null;documentRequest++;openingCard=null;delete root.dataset.learningPending;loadingNotice.clear();pendingCatalog.clear();crumbs.hidden=true;crumbs.replaceChildren();epoch++;doc.dispatchEvent(new doc.defaultView.Event('student-portal-locking'));clearFolderPasswords(doc);learningLevel=null;learningPasscode='';examPasscode='';exercisesUnlocked=false;delete root.querySelector('#portal-contact').dataset.passwordLocked;clearTimeout(saveTimer);clearInterval(tick);clearInterval(accessTimer);profile.hidden=true;twisters.lock();studio.lock();booking.lock();contact.lock();monthly.lock();token='';student=null;assessmentUnlocked=false;resumableSession=null;busy=false;content.hidden=true;panel.replaceChildren();root.classList.remove('portal-session-active','learning-section-open');}
 const hubBack=root.querySelector('[data-learning-back]');if(hubBack){hubBack.innerHTML=BACK_ARROW+'<span>Back</span>';root.querySelector('.learning-space-heading')?.prepend(hubBack);}const crumbs=doc.createElement('nav');crumbs.className='learning-breadcrumbs';crumbs.setAttribute('aria-label','Learning Hub breadcrumb');crumbs.hidden=true;root.querySelector('.learning-space-heading')?.after(crumbs);
 function prepareLearningEntry(){
  const win=doc.defaultView,section=learningCardFromHash(win.location.hash);
  if(!section||win.history.state?.learningFromDashboard||win.history.state?.learningStep)return;
  const current=win.location.href;
  const dashboard='/learn/'+win.location.search+'#students-portal/student';
  win.history.replaceState(null,'',dashboard);
  win.history.pushState({learningFromDashboard:section},'',current);
 }
 function writeLearningAddress(id){
  const win=doc.defaultView,route=learningHubRoute(id),path=route?.path||'/learn/';
  const previousHash=win.location.hash,hash='#students-portal/student'+(id?'/'+id:'');
  const next=path+win.location.search+hash;
  if(win.location.pathname+win.location.search+previousHash===next)return;
  const previous=win.location.href;
  const fromHub=id&&(previousHash==='#students-portal/student'||learningCardFromHash(previousHash));
  win.history.pushState(fromHub?{learningFromDashboard:id}:null,'',next);
  win.dispatchEvent(new win.HashChangeEvent('hashchange',{oldURL:previous,newURL:win.location.href}));
 }
 function publicSectionSelected(){return tabs.some(tab=>['contact','calendar','monthly','mission','studio','accent','tongue-twisters'].includes(tab.dataset.portalTab)&&tab.getAttribute('aria-selected')==='true');}
 function select(id,{address=true}={}){
  if(!id&&openingCard){
   openingCard=null;
   delete root.dataset.learningPending;
   catalogRequest++;
   loadingNotice.clear();
  }
  if(selectedSection!==id){
   if(selectedSection==='exercises')root.querySelector('.practice-listening audio')?.pause();
   sectionControllers[selectedSection]?.lock();
   selectedSection=id;
   documentRequest++;
   if(!id&&!busy)activeLearningSection=null;
  }
  const sectionTitle={'tongue-twisters':'Tongue Twister Pop!',mission:'A little English. A bolder you.',monthly:'Optional enrichment',studio:'Your voice. Room to play.',contact:'Let’s work through it together.',calendar:'Make time for your next step.',material:studentZone.title,exams:'Show how far you’ve come.',exercises:'Small practice. Real progress.',practice:'Small practice. Real progress.',listening:'Tune in to something new.',accent:'Make yourself heard.'};root.querySelector('#student-folder-title').textContent=sectionTitle[id]||'Student Dashboard';if(id==='contact'){const previous=tabs.find(tab=>tab.getAttribute('aria-selected')==='true')?.dataset.portalTab;if(previous!=='contact')root.dataset.contactReturnPanel=previous||'';}retryFiles.hidden=true;if(['contact','calendar','monthly','mission','studio','accent','tongue-twisters'].includes(id))status.textContent='';root.classList.toggle('learning-section-open',Boolean(id));if(id!=='mission')doc.dispatchEvent(new doc.defaultView.Event('daily-mission-pause'));closeLearningDocument(doc);crumbs.replaceChildren();crumbs.hidden=!id;if(id){const home=text('button','Learning Hub');home.type='button';home.onclick=()=>select(null);crumbs.append(home,text('span',' → '+({'tongue-twisters':'Tongue Twister Pop!',exercises:'Practice Zone',material:'SB Student Zone',exams:'Put it to the test',practice:'Practice Zone',listening:'Listening Lab',calendar:'Session Calendar',contact:'Ask your coach',monthly:'Culture Corner',mission:'Daily Challenge',studio:'SB Studio',accent:'Accent'}[id]||id)+(learningLevel&&!['calendar','contact','monthly','mission','studio','accent','tongue-twisters','exercises','practice','exams'].includes(id)?' → Level '+learningLevel:'')));}const firstTab=root.querySelector('.learning-space-destinations .learning-space-card:not(:disabled)')||tabs[0];tabs.forEach(tab=>{const active=tab.dataset.portalTab===id;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active||(!id&&tab===firstTab)?0:-1;});root.querySelectorAll('[data-portal-panel]').forEach(p=>p.hidden=p.dataset.portalPanel!==id);const back=root.querySelector('[data-learning-back]');if(back){back.hidden=!id;back.setAttribute('aria-label','Back to previous step');back.title='Back';}if(id)doc.defaultView.scrollTo({top:0,behavior:'instant'});if(address)writeLearningAddress(id);if(!id&&returnFocus){const card=root.querySelector('#portal-tab-'+returnFocus);returnFocus=null;card?.focus({preventScroll:true});}}
 doc.addEventListener('student-contact-sent-return',()=>{
  const previous=root.dataset.contactReturnPanel;
  if(previous)openRequestedStudentCard(previous);
  else select(null);
 });
 doc.addEventListener('daily-mission-contact',event=>{status.textContent='';delete root.querySelector('#portal-contact').dataset.passwordLocked;openRequestedStudentCard('contact');});
 function backInLearning(){
  const win=doc.defaultView;
  const back=new win.CustomEvent('learning-step-back',{cancelable:true,detail:selectedSection});
  if(!doc.dispatchEvent(back))return;
  const innerBack=root.querySelector('[data-portal-panel]:not([hidden]) [data-hub-step-back]:not([hidden])');
  if(innerBack){innerBack.click();return;}
  returnFocus=selectedSection;
  if(selectedSection&&win.history.state?.learningFromDashboard===selectedSection){
   win.history.back();
   return;
  }
  select(null);
  root.querySelector('.learning-space-heading')?.scrollIntoView({block:'start',behavior:'auto'});
 }
 doc.addEventListener('daily-mission-home',backInLearning);
 hubBack?.addEventListener('click',backInLearning);
 root.querySelectorAll('[data-learning-open]').forEach(button=>button.onclick=()=>root.querySelector('[data-portal-tab="'+button.dataset.learningOpen+'"]')?.click());
 const retryFiles=text('button','Retry loading files');retryFiles.type='button';retryFiles.className='button light small';retryFiles.hidden=true;status.after(retryFiles);
 let catalogRequest=0,catalogInFlight=0;
 async function authorizeStudentBook(book){
  const access=await call('studentBookAccess',{book,idToken:await hubAccountToken(doc)});
  if(access.available!==true)throw Error('The Student Book is unavailable.');
  return access;
 }
 function fileLoadError(error){if(publicSectionSelected()||content.hidden)return;status.textContent=error.message;retryFiles.hidden=false;}
 async function findStudentBook(){
  const series=studentBookForLevel(learningLevel);
  if(activeLearningSection!=='material'||libraryFolder!=='general'||!series||!hasHubGrant('material:'+series.level))return null;
  const result=await call('studentBookAccess',{book:studentBookVersion(series),checkOnly:true,idToken:await hubAccountToken(doc)});
  return {series,available:result.available===true};
 }
 async function reloadFiles(silent=false){const endLoading=silent?()=>{}:loadingNotice.start('Loading your files…');const current=epoch,request=++catalogRequest;catalogInFlight++;retryFiles.hidden=true;if(!publicSectionSelected())status.textContent='Loading files…';try{
 const nativeBook=await findStudentBook();
 if(current!==epoch||request!==catalogRequest)return;
 if(nativeBook?.available){
  const books=studentBookCards(nativeBook.series);
  updateLearningDocumentAccess(doc,books);
  renderFiles(books);
  status.textContent='';
  return;
 }
 if(content.dataset.accountRole==='enrolled'&&activeLearningSection==='material'){
  renderFiles([]);
  throw Error('Your assigned Student Book could not load. Ask your coach to check your level and book access.');
 }
 const response=await call('studentPortalAccess');if(current!==epoch||request!==catalogRequest)return;updatePasswordMetadata(response);updateLearningDocumentAccess(doc,response.items);renderFiles(response.items);if(!busy)showAssessment(response.items);if(!publicSectionSelected())status.textContent=nativeBook?'The interactive books for Level '+nativeBook.series.level+' are currently unavailable. Any shared files are shown below.':'';return response;}catch(error){if(current===epoch&&request===catalogRequest)fileLoadError(error);throw error;}finally{catalogInFlight--;endLoading();}}
 retryFiles.onclick=async()=>{retryFiles.disabled=true;try{await reloadFiles();}catch{}finally{retryFiles.disabled=false;}};
 function updatePasswordMetadata(response){passwordMetadata=null;}
 tabs.forEach(tab=>tab.onclick=async()=>{
  if(content.inert||!hubAccountSession(doc))return;
  const id=tab.dataset.portalTab;
  if(content.dataset.accountRole==='free'&&enrolledDashboardSections.includes(id)){
   status.textContent='This area is for enrolled learners.';
   return;
  }
  if(openingCard)return;
  const ticket={id,epoch};
  openingCard=ticket;
  root.dataset.learningPending=id;
  const current=()=>openingCard===ticket&&epoch===ticket.epoch;
  const finish=loadingNotice.start('Loading '+tab.querySelector('.learning-space-card-title').textContent+'…');
  try{
   if(busy&&id==='exams'){select(id);return;}
   if(busy&&!['contact','calendar','monthly','mission','studio','accent','tongue-twisters'].includes(id)){
    status.textContent='Finish your current examination before opening another section.';return;
   }
   if(['mission','monthly'].includes(id)&&(!await enterHubLevel(doc,id)||!current()))return;
   if(id==='exams'&&STUDENT_EXAMS_WEB_APP){
    generalExams.lock();
    learningLevel=null;activeLearningSection=id;assessmentUnlocked=false;exercisesUnlocked=false;
    blocked.hidden=true;status.textContent='';profile.hidden=true;
    select(id);
    delete panel.dataset.passwordLocked;
    const launch=text('a','Open Student Exams');
    launch.className='button';
    launch.href=STUDENT_EXAMS_WEB_APP;
    launch.target='_blank';
    launch.rel='noopener';
    panel.replaceChildren(text('h3','Student Exams'),
     text('p','Choose Speak Boldly or Other Curriculums. Have your name, email and this month’s exam password ready.'),launch);
    return;
   }
   if(id==='exams'){
    if(!await enterHubArea(doc,examZone)||!current())return;
    learningLevel=null;activeLearningSection=id;assessmentUnlocked=true;exercisesUnlocked=false;
   }
   if(id==='material'||id==='listening'){
    const role=content.dataset.accountRole;
    const assigned=learnerDashboardAccess({role,level:content.dataset.accountLevel}).assignedLevel;
    if(role==='free'||role==='enrolled'&&!assigned)throw Error('This area opens when your coach assigns you a Student Book.');
    const zone=role==='enrolled'?{...studentZone,choices:studentZone.choices.filter(choice=>choice.key==='material:'+assigned)}:studentZone;
    const key=await enterHubArea(doc,zone);
    if(!key||!current())return;
    const [section,value]=key.split(':');
    libraryFolder=section==='material'?'general':value;
    learningLevel=section==='material'?Number(value):null;
    activeLearningSection='material';
   }
   if(id==='exercises'){
    if(!await enterHubLevel(doc,PRACTICE_ACCESS_KEY,{prompt:true})||!current())return;
    learningLevel=null;activeLearningSection=id;exercisesUnlocked=true;
   }

   blocked.hidden=true;
   status.textContent='';
   select(activeLearningSection==='material'&&id==='listening'?'material':id);
   if(['material','listening','exercises'].includes(id)){
    const folder=id==='listening'?'material':id;
    const target=root.querySelector('#portal-'+folder);
    showFolderTitle(target,folder);
    target.append(text('p','Loading your files…'));
   }
   if(id==='mission'){
    await mission.open();
    if(current())doc.dispatchEvent(new doc.defaultView.Event('daily-mission-open'));
   }else if(sectionControllers[id]){
    await sectionControllers[id].open();
   }else if(['exams','material','listening','exercises'].includes(id)){
    const examView=id==='exams'?generalExams.show(true):null;
    await Promise.all([reloadFiles(),examView]);
    if(!current())return;
    if(activeLearningSection==='material'&&libraryFolder!=='general'){
     const levels=materialFolderLevels(latestItems,libraryFolder);
     if(levels.length<=1){learningLevel=levels[0]||1;renderFiles(latestItems);}
    }
    profile.hidden=true;
   }
  }catch(error){if(current())status.textContent=error.message;}
  finally{
   if(openingCard===ticket){
    openingCard=null;
    delete root.dataset.learningPending;
   }
   finish();
  }
 });
 tabs.forEach(tab=>tab.addEventListener('keydown',event=>{const orderedTabs=[...root.querySelectorAll('[data-portal-tab]')].filter(el=>tabs.includes(el)&&!el.disabled),index=orderedTabs.indexOf(tab);let next;if(event.key==='ArrowRight')next=(index+1)%orderedTabs.length;else if(event.key==='ArrowLeft')next=(index+orderedTabs.length-1)%orderedTabs.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=orderedTabs.length-1;else return;event.preventDefault();orderedTabs[next]?.focus();}));
 async function readLearningFile(item,valid,progress){
  if(item.driveFolder){
   const inline=await readDriveFolderFile(call,item,{valid,progress});
   return inline?{...item,inline}:null;
  }
  if(!item.url)throw Error('This file isn’t available for your current access.');
  if(/^https:\/\/drive\.google\.com\/file\/d\//.test(item.url)&&['levels','exercises'].includes(item.section)){
   const inline=await call('studentLibraryRead',{itemId:item.id});
   return valid()?{...item,inline}:null;
  }
  return item;
 }

 async function openDocument(item,event){
  event.preventDefault();
  const isBook=item.studentBook||isLearningBook(item);
  const win=doc.defaultView;
  const useInlineReader=item.studentBook&&win.matchMedia('(max-width: 899px), (pointer: coarse)').matches;
  const bookWindow=isBook&&!useInlineReader?win.open('about:blank','_blank'):null;
  if(isBook&&!item.studentBook&&!bookWindow){status.textContent='Allow a reading tab to open, then select the book again.';return;}
  if(bookWindow){
   const bookDoc=bookWindow.document;
   bookDoc.title='Opening your book…';
   const style=bookDoc.createElement('link');
   style.rel='stylesheet';
   style.href=new URL('./loading-ui.css?v=ready-hub-1',import.meta.url).href;
   const indicator=bookDoc.createElement('p');
   indicator.className='sb-loading book-opening-indicator';
   indicator.setAttribute('role','status');
   indicator.textContent='Opening your book…';
   bookDoc.head.append(style);
   bookDoc.body.replaceChildren(indicator);
  }
  const current=epoch,reading=++documentRequest;
  const valid=()=>current===epoch&&reading===documentRequest&&(!bookWindow||!bookWindow.closed);
  const scope=isBook&&activeLearningSection==='material'&&libraryFolder?
   {folder:libraryFolder,level:learningLevel}:null;
  let opened=false;
  status.textContent='Opening document…';
  try{
   await loadDocumentViewer();
   if(!valid())return;
   if(item.studentBook){
    const available=()=>current===epoch&&(!bookWindow||!bookWindow.closed)&&(opened?hasHubGrant('material:'+item.series.level):reading===documentRequest);
    const [native,style]=await Promise.all([
     loadNativeStudentBook(win,authorizeStudentBook,available,{
      series:item.series,openActivity:item.openActivity,readingOnly:true
     }),
     documentViewer.studentBookStyle(win)
    ]);
    if(!native||!valid())return;
    native.book.style=style;
    native.book.greeting=enrolledGreeting('material:'+item.series.level);
    openLearningDocument(doc,{...native,bookWindow});
    opened=true;
    status.textContent='';
    return;
   }
   if(learningDocumentCategory(item)==='exercises'&&(item.requiresAccess||!item.url)){
    if(!await enterHubLevel(doc,PRACTICE_ACCESS_KEY)||!valid())return;
   }
   const response=await call('studentPortalAccess'),fresh=response.items.find(entry=>entry.id===item.id);
   if(!valid())return;
   if(!fresh?.enabled)throw Error('This document is currently closed by your instructor.');
   const file=await readLearningFile(fresh,valid,percent=>{status.textContent='Loading material… '+percent+'%';});
   if(!file||!valid())return;
   let book;
   if(scope){
    const companionFiles=items=>materialFilesForLevel(items,scope.folder,scope.level)
     .filter(entry=>entry.enabled&&entry.id!==fresh.id&&studentBookResourceKind(entry));
    const companions=companionFiles(response.items);
    const load=async(id,selected)=>{
     if(!valid()||!selected()||!companions.some(entry=>entry.id===id))return null;
     const {items}=await call('studentPortalAccess');
     if(!valid()||!selected())return null;
     const entry=companionFiles(items).find(candidate=>candidate.id===id);
     if(!entry)throw Error('This resource is no longer available.');
     return readLearningFile(entry,()=>valid()&&selected(),()=>{});
    };
    const style=await documentViewer.studentBookStyle(win);
    if(!valid())return;
    book={level:scope.level,companions,load,style};
   }
   openLearningDocument(doc,{...file,title:learningDocumentTitle(fresh.title),bookWindow,book,studentReading:isBook||['material','exercises'].includes(activeLearningSection),enrolledReading:['material','listening','exercises'].includes(activeLearningSection)});
   opened=true;
   status.textContent='';
  }catch(error){if(valid())status.textContent=error.message;}
  finally{if(bookWindow&&!opened&&!bookWindow.closed)bookWindow.close();}
 }
 const sectionNames={material:'SB Student Zone',listening:'Listening Lab',exercises:'Practice Zone'};
 function matchingFiles(id,level,items){return items.filter(item=>(learningDocumentLevel(item)===level||(id==='exercises'&&!learningDocumentLevel(item)))&&(learningDocumentCategory(item)===id||(id==='material'&&learningDocumentCategory(item)==='listening')));}
 let libraryFolder=null;
 function showFolderTitle(target,id){
  target.querySelector('.practice-listening audio')?.pause();
  target.replaceChildren(text('h3',sectionNames[id]));
  const folderKey=id==='exercises'?PRACTICE_ACCESS_KEY:libraryFolder&&libraryFolder!=='general'?'library:'+libraryFolder:learningLevel?'material:'+learningLevel:'';
  const greeting=folderKey&&enrolledGreeting(folderKey);
  target.classList.toggle('enrolled-notes-paper',Boolean(greeting));
  if(greeting){const welcome=text('p',greeting);welcome.className='portal-enrolled-greeting';target.append(welcome);}
 }
 function renderFiles(items){latestItems=items;
  for(const id of ['material','listening','exercises']){if(id!==activeLearningSection)continue;const target=root.querySelector('#portal-'+id);delete target.dataset.passwordLocked;showFolderTitle(target,id);
   if(id==='exercises'){renderPracticeZone(doc,target,items,openDocument);continue;}
   if(id==='material'){renderMaterialLibrary(doc,target,{folder:libraryFolder,level:learningLevel,items:items.filter(item=>['material','listening'].includes(learningDocumentCategory(item))),enabled:n=>hubEntry('material:'+n)?.enabled,chooseFolder:async key=>{if(key==='general'){libraryFolder=key;learningLevel=null;renderFiles(latestItems);return;}try{if(!await enterHubLevel(doc,hubEntry('library:'+key)?'library:'+key:'material:1'))return;await reloadFiles();libraryFolder=key;const levels=materialFolderLevels(latestItems,key);learningLevel=levels.length>1?null:(levels[0]||1);activeLearningSection='material';renderFiles(latestItems);select('material');}catch(e){status.textContent=e.message;}},chooseLevel:async n=>{try{if(!await enterHubLevel(doc,libraryFolder==='general'?'material:'+n:'library:'+libraryFolder))return;learningLevel=n;activeLearningSection='material';select('material');await reloadFiles();}catch(e){status.textContent=e.message;}},back:()=>{if((libraryFolder==='general'||materialFolderLevels(latestItems,libraryFolder).length>1)&&learningLevel)learningLevel=null;else{libraryFolder=null;learningLevel=null;}renderFiles(latestItems);},open:openDocument});continue;}

   if(activeLearningSection===id&&learningLevel){target.dataset.learningLevel=learningLevel;target.dataset.learningCategory=id;const back=text('button','Choose another level');back.type='button';back.className='button light small';back.onclick=()=>{learningLevel=null;renderFiles(latestItems);};target.append(text('p','Level '+learningLevel),back);const grid=doc.createElement('div');grid.className='learning-document-grid';const matched=matchingFiles(id,learningLevel,items);if(id==='material'){for(const [part,label]of [['book','Main book'],['activity','Activities'],['audio','Audio']]){const section=doc.createElement('section');section.className='library-level-part';section.dataset.libraryPart=part;section.append(text('h4',label));const files=doc.createElement('div');files.className='learning-document-grid';for(const item of matched.filter(i=>learningDocumentPart(i)===part))files.append(createLearningDocumentCard(doc,item,event=>openDocument(item,event)));if(!files.children.length)files.append(text('p','No files uploaded yet.'));section.append(files);grid.append(section);}grid.className='library-level-parts';}else for(const item of matched)grid.append(createLearningDocumentCard(doc,item,event=>openDocument(item,event)));target.append(grid);continue;}
   delete target.dataset.learningLevel;target.append(text('p','Choose your level. Closed levels will be opened by your instructor.'));const grid=doc.createElement('div');grid.className='portal-level-menu';grid.setAttribute('aria-label',sectionNames[id]+' levels');
   for(let n=1;n<=12;n++){const button=text('button','Level '+n);button.type='button';button.className='portal-level-button';button.disabled=!hubEntry(id+':'+n)?.enabled;button.setAttribute('aria-label',sectionNames[id]+' Level '+n+(button.disabled?' — currently closed':''));button.onclick=async()=>{try{if(!await enterHubLevel(doc,id+':'+n))return;await reloadFiles();learningLevel=n;activeLearningSection=id;renderFiles(latestItems);select(id);}catch(e){status.textContent=e.message;}};grid.append(button);}target.append(grid);
  }
 }
 function openAssessmentGate(){const form=profile.querySelector('#student-assessment-start');if(!form)return;profile.hidden=false;form.elements.name.focus();}
 function showAssessment(){profile.hidden=true;if(!STUDENT_EXAMS_WEB_APP)generalExams.show(activeLearningSection==='exams');}
 let calendarWarmed=false;
 function warmCalendar(){
  if(calendarWarmed||root.hidden||content.hidden||selectedSection||openingCard)return;
  calendarWarmed=true;
  void booking.warm().catch(()=>{calendarWarmed=false;});
 }
 const calendarCard=root.querySelector('#portal-tab-calendar');
 calendarCard?.addEventListener('pointerenter',warmCalendar);
 calendarCard?.addEventListener('focus',warmCalendar);
 function openRequestedStudentCard(id){if(content.inert)return;const card=root.querySelector('#portal-tab-'+id);if(card?.disabled){const target=card.closest('.learning-card-entry')||card;target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'center'});}else if(card?.getAttribute('aria-selected')!=='true')card?.click();}
 let pendingAccountEntry=null;
 const hubPreview=text('section','');
 hubPreview.className='sb-hub-preview';
 hubPreview.hidden=true;
 const previewStyle=doc.createElement('link');previewStyle.rel='stylesheet';
 previewStyle.href=new URL('./learning-hub-preview.css?v=hub-welcome-1',import.meta.url).href;
 doc.head.append(previewStyle);
 hubPreview.setAttribute('aria-label','What’s inside the Learning Hub');
 const previewTitle=text('h2','A look inside your Learning Hub');
 const previewGrid=text('div','');previewGrid.className='sb-hub-preview-grid';
 const previewGroups=[
  ['For everyone',[['Daily Challenge','A fresh English activity each day'],['SB Studio','Pronunciation, roleplay and storytelling'],['Culture Corner','Scenes, stories and real-world English']]],
  ['For enrolled learners',[['SB Student Zone','Your book, listening and practice sheets'],['My Learning Dashboard','Calendar, challenge progress and a checklist'],['Class tools','Ask your coach and open your exams']]]
 ];
 for(const [title,cards] of previewGroups){
  const group=text('section','');group.append(text('h3',title));
  for(const [name,description] of cards){
   const card=text('div','');card.append(text('strong',name),text('p',description));group.append(card);
  }
  previewGrid.append(group);
 }
 hubPreview.append(previewTitle,previewGrid,text('p','Sign-in opens in a moment.'));
 content.before(hubPreview);
 let previewTimer;
 function setAccountGate(required){
  content.inert=required;
  content.toggleAttribute('data-hub-preview',required);
  hubPreview.hidden=!required;
  doc.documentElement.classList.toggle('sb-hub-auth-gated',required);
  if(!required){doc.defaultView.clearTimeout(previewTimer);previewTimer=undefined;content.parentElement.querySelector('.sb-hub-preview-retry')?.remove();}
 }
 function enterSignedInHub(requestedPanel){
  setAccountGate(false);
  if(requestedPanel)openRequestedStudentCard(requestedPanel);
  else warmCalendar();
 }
 async function openStudent(){
  blocked.hidden=true;
  const win=doc.defaultView,hash=win.location.hash,current=epoch;
  const requestedPanel=hash==='#students-portal/calendar'?'calendar':learningCardFromHash(hash)||hash.split('/')[2]?.replace(/[^a-z]/g,'');
  const locked=!hubAccountSession(doc);
  setAccountGate(locked);
  pendingAccountEntry=locked?{current,requestedPanel}:null;
  content.hidden=false;root.classList.add('portal-session-active');root.querySelector('#student-folder-title').textContent='Student Dashboard';select(null,{address:false});loadingNotice.clear();status.textContent='';renderFiles([]);showAssessment();
  let saved;try{saved=JSON.parse(win.sessionStorage.getItem(SESSION_KEY)||'null');}catch{}
  if(saved?.token&&saved?.student){resumableSession=saved;student=saved.student;}
  void refreshHubAccess(doc).catch(()=>{});
  const account=loadAccounts();
  if(locked){
   const waitingForSignIn=()=>current===epoch&&!content.hidden&&!root.hidden&&content.inert&&!hubAccountSession(doc);
   win.clearTimeout(previewTimer);
   previewTimer=win.setTimeout(()=>{
    if(!waitingForSignIn())return;
    void account.then(controller=>{
     if(!waitingForSignIn())return;
     if(controller){controller.openSignIn(waitingForSignIn);return;}
     // Keep the preview gated and allow a retry after a transient chunk load failure.
     const retry=text('button','Retry sign-in');retry.type='button';retry.className='button';
     const message=text('p','Sign-in couldn’t load.');
     const notice=text('div','');notice.className='sb-hub-preview-retry';notice.setAttribute('role','status');
     retry.onclick=()=>{notice.remove();void openStudent();};notice.append(message,retry);
     content.before(notice);
    });
   },2000);
  }else enterSignedInHub(requestedPanel);
  if(current!==epoch)return;clearInterval(accessTimer);accessTimer=setInterval(async()=>{if(current!==epoch||doc.hidden||busy||catalogInFlight)return;const freeTab=tabs.find(t=>['mission','monthly'].includes(t.dataset.portalTab)&&t.getAttribute('aria-selected')==='true');if(freeTab){try{await refreshHubAccess(doc,true);if(!hasHubGrant(freeTab.dataset.portalTab)){select(null);status.textContent='This section now needs the password shared by your instructor.';}}catch{}return;}if(publicSectionSelected())return;if(tabs.some(t=>t.dataset.portalTab==='exercises'&&t.getAttribute('aria-selected')==='true')&&!hasHubGrant(PRACTICE_ACCESS_KEY)){select(null);status.textContent='Enter the current monthly Practice Zone password to continue.';return;}const filesOpen=tabs.some(tab=>['material','exercises','exams','listening'].includes(tab.dataset.portalTab)&&tab.getAttribute('aria-selected')==='true');if(!filesOpen)return;try{await reloadFiles(true);}catch{}},20000);
 }
 doc.addEventListener('sb-learning-account-changed',event=>{
  if(event.detail&&pendingAccountEntry?.current===epoch&&!content.hidden){
   const {requestedPanel}=pendingAccountEntry;
   pendingAccountEntry=null;
   enterSignedInHub(requestedPanel);
   return;
  }
  if(event.detail&&enrolledDashboardSections.includes(selectedSection)){
   if(!busy){
    select(null);
   }
  }
 });
 doc.addEventListener('portal-files-uploaded',async()=>{try{await reloadFiles();}catch{}});
 function showBlocked(message=PORTAL_LOCK_MESSAGE){lock();content.hidden=false;blocked.textContent=message;blocked.hidden=false;root.classList.add('portal-session-active');}
 function checkAttempts(){}
 doc.defaultView.addEventListener('student-password-attempts-changed',checkAttempts);doc.defaultView.addEventListener('storage',event=>{if(event.key===PORTAL_ATTEMPT_KEY)checkAttempts();});
 root.querySelector('#portal-sign-out')?.addEventListener('click',()=>{
  if(busy&&!doc.defaultView.confirm('Leave this assessment? The 45-minute timer will keep running. Saved answers will still be submitted.'))return;
  lock();doc.dispatchEvent(new doc.defaultView.Event('portal-sign-out'));root.querySelector('#client-portal').hidden=true;root.querySelector('#admin-portal').hidden=true;doc.defaultView.location.hash='students-portal';
 });
 root.querySelectorAll('[data-portal-area]').forEach(button=>button.addEventListener('click',()=>{
  const client=button.dataset.portalArea==='client';if(busy&&!client&&!doc.defaultView.confirm('Leave the assessment? The timer will keep running.'))return;
  lock();root.querySelectorAll('[data-portal-area]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));root.querySelector('#client-portal').hidden=!client;root.querySelector('#admin-portal').hidden=client;
  if(client){if(!doc.defaultView.location.hash.startsWith('#students-portal/student/'))doc.defaultView.location.hash=doc.defaultView.location.hash.endsWith('/calendar')?'students-portal/calendar':'students-portal/student';Promise.resolve().then(openStudent);}
  else if(root.querySelector('#admin-dashboard').hidden)openPopup(root.querySelector('#teacher-login-dialog'));
 }));
 function openCalendarRoute(){
  if(doc.defaultView.location.hash!=='#students-portal/calendar')return;
  if(root.querySelector('#client-portal').hidden||content.hidden){root.querySelector('[data-portal-area=client]').click();return;}
  openRequestedStudentCard('calendar');
 }
 function routeStudentAddress(){if(!doc.defaultView.location.hash.startsWith('#students-portal')){lock();return;}const requested=learningCardFromHash(doc.defaultView.location.hash);if(requested){if(root.querySelector('#client-portal').hidden||content.hidden)root.querySelector('[data-portal-area=client]').click();else openRequestedStudentCard(requested);}else if(doc.defaultView.location.hash==='#students-portal/student'&&!content.hidden)select(null,{address:false});else openCalendarRoute();}
 doc.defaultView.addEventListener('hashchange',routeStudentAddress);doc.defaultView.addEventListener('popstate',routeStudentAddress);
 doc.defaultView.addEventListener('pagehide',lock);
 lock();
 prepareLearningEntry();
 if(doc.defaultView.location.hash.endsWith('/calendar'))Promise.resolve().then(openCalendarRoute);
 else if(doc.defaultView.performance?.getEntriesByType?.('navigation')?.[0]?.type!=='reload'&&new URL(doc.defaultView.location.href).searchParams.get('app')==='learner'&&(!doc.defaultView.location.hash||doc.defaultView.location.hash.startsWith('#students-portal')))Promise.resolve().then(()=>root.querySelector('[data-portal-area=client]').click());
}







