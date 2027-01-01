import {initializeGeneralEnglishSpeaking} from './general-english-speaking-admin.js?v=oral40-1';
import {clientSessionProgress,sessionProgressLabel,sessionRoundLabel} from './client-session-progress.js?v=round-continuity-3';
import {initializeClientRenewalReminder} from './client-renewal-reminder.js';
import {beginActionProgress} from './action-progress.js';
import {SESSION_DURATION_LABEL} from './session-programs.js?v=60-minute-sessions-1';
import {initializeSpeakingPapers} from './instructor-speaking-papers.js?v=reviewed-books-1';
import {initializeInterpretAdmin} from './interpret-boldly-admin.js';
import './teaching-refinements.js?v=dashboard-refine-1';
import {connectInstructor} from './instructor-login.js?v=slow-login-126';
import {initializePersonalCalendar} from './personal-calendar.js?v=shared-sheet-connection-1';
import {initializeRewardsAdmin} from './rewards-admin.js?v=shared-sheet-connection-1';
import {decorateClientActions,setClientStatusAction} from './client-actions.js?v=session-analysis-2';
import {showSubmissionSuccess} from './submission-success.js';
import {initializeBoldlyNotesEditor} from './boldly-notes-editor.js?v=shared-sheet-connection-1';
import {initializeMotivationMessages} from './motivation-message-editor.js?v=shared-sheet-connection-1';
import {initializeMotivationFreeze} from './motivation-freeze-editor.js?v=shared-sheet-connection-1';
import {refreshMotivationSettings} from './motivation-settings.js';
import {clientDailyMotivation} from './home-gallery.js?v=motivation-library-89';
import {initializeInstructorFrench} from './instructor-french.js?v=finance-periods-1';
import {initializeNativeEnglishEditor} from './native-english-editor.js?v=shared-sheet-connection-1';
import {initializeInstructorOverview} from './instructor-overview.js?v=booking-feedback-1';
import {initializeInstructorDashboard} from './instructor-dashboard.js?v=round-continuity-3';
import {cleanupRequestedPortalClients} from './requested-client-cleanup.js';
import {openClientReportTab} from './report-tabs.js?v=session-window-1';
import {CLIENT_PACKAGE_SIZES,CLIENT_PROGRAMS,sessionProgramLabel,suggestedSessionProgram} from './session-programs.js?v=60-minute-sessions-1';
import {confirmClientEmail} from './client-email-confirmation.js?v=registration-approval';
import {initializeInstructorExamTools} from './instructor-exams.js?v=oral-writing-split-1';
import {initializePortalSwitches} from './portal-switches.js?v=retire-instructor-exam-controls-1';
import {initializeTeacherDocuments} from './teacher-documents.js?v=whole-marks-1';
import {initializeClientSheet,clientSheetConnected,syncClientToSheet,loadClientsFromSheet,mergeSheetClients,sendSheetClientEmail,loadSheetSessions,sheetLibraryRequest} from './client-sheet.js?v=shared-sheet-connection-1';
import {ownerConnected,savePrivateClient,uploadPrivateFile,request} from './exam-api.js';
import {initializeAdminCalendar} from './admin-calendar.js?v=session-window-1';
import {CLIENT_LEVELS,validateClient,clientTotals,removeBrowserClient,validateClientAmountPaid} from './admin-clients.js?v=client-round-progress-1';
import {PORTAL_SECTIONS,filePermission} from './portal-access.js?v=custom-domain-1';
import {loadPortalMaterials} from './portal-materials.js?v=custom-domain-1';
// Instructor access is verified by the existing private Google Sheets connection.
const LOGIN_LIMIT_KEY='speak-boldly-instructor-login-attempts-v3';
const STORAGE_KEY='speak-boldly-admin-clients-v1';
export function initializeAdminPortal(doc,loader=loadPortalMaterials){
 const root=doc.querySelector('#admin-portal');if(!root)return;
 const gate=root.querySelector('#admin-gate'),login=root.querySelector('#admin-login-form'),dashboard=root.querySelector('#admin-dashboard'),password=root.querySelector('#admin-code'),loginError=root.querySelector('#admin-login-error'),form=root.querySelector('#admin-client-form'),status=root.querySelector('#admin-client-status'),tbody=root.querySelector('#admin-client-rows');
 // Keep one card open per dashboard level, without closing a card when its child opens.
 dashboard.addEventListener('toggle',event=>{
  const opened=event.target;
  if(opened.tagName!=='DETAILS'||!opened.open)return;
  const parent=opened.parentElement.closest('details');
  dashboard.querySelectorAll('details[open]').forEach(other=>{
   if(other!==opened&&other.parentElement.closest('details')===parent)other.open=false;
  });
 },true);
 const clientsList=root.querySelector('#admin-students-list');const updateClientsToggle=()=>clientsList?.classList.add('clients-expanded');updateClientsToggle();
 let taughtSessions=[],calendarPackagesLoaded=false;
 doc.addEventListener('instructor-calendar-sync',event=>{if(event.detail&&unlocked){calendarPackagesLoaded=true;render();}});
 doc.addEventListener('calendar-sessions-updated',event=>{taughtSessions=event.detail||[];if(unlocked&&calendarPackagesLoaded)render();});
 let sheetGeneration=0,sheetLoading=false,lastSheetLoad=0;
 let unlocked=false,clients=[],editingId=null,isAdvancing=false,pendingClientId=null;let materialCatalog={};updateClientsToggle();const rewardsAdmin=initializeRewardsAdmin(doc,()=>unlocked,()=>clients);const examTools=initializeInstructorExamTools(doc,()=>unlocked);
 const programLabel=doc.createElement('label');programLabel.textContent='Program';const programChooser=doc.createElement('select');programChooser.name='program';programChooser.append(new doc.defaultView.Option('Choose a program',''));for(const program of CLIENT_PROGRAMS)programChooser.append(new doc.defaultView.Option(sessionProgramLabel(program.title),program.title));programLabel.append(programChooser);form.elements.level.closest('label').after(programLabel);
 const packageLabel=doc.createElement('label');
 packageLabel.textContent='Sessions in this round';
 const packageChooser=doc.createElement('select');
 packageChooser.name='packageSessions';
 packageChooser.append(new doc.defaultView.Option('Choose if known',''));
 for(const size of CLIENT_PACKAGE_SIZES){
  packageChooser.append(new doc.defaultView.Option(size+' sessions',String(size)));
 }
 packageLabel.append(packageChooser);
 programLabel.after(packageLabel);
 const packageProgress=doc.createElement('p');
 packageProgress.className='demo-note admin-package-progress';
 packageProgress.hidden=true;
 packageLabel.after(packageProgress);
 initializeInterpretAdmin(doc,dashboard,()=>unlocked,sheetLibraryRequest);
 const overviewPanel=root.querySelector('#admin-overview');
 let bookLibrary=overviewPanel.querySelector('#instructor-student-books');
 if(!bookLibrary){
  bookLibrary=doc.createElement('details');
  bookLibrary.id='instructor-student-books';
  bookLibrary.className='instructor-student-books';
  const label=doc.createElement('summary');
  label.textContent='Student Books';
  const list=doc.createElement('div');
  list.dataset.instructorBookList='';
  bookLibrary.append(label,list);
  overviewPanel.prepend(bookLibrary);
 }
 const speakingExams=doc.createElement('details');
 speakingExams.id='instructor-speaking-exams';
 speakingExams.className='instructor-student-books';
 const speakingLabel=doc.createElement('summary');
 speakingLabel.textContent='Speaking Exams';
 speakingExams.append(speakingLabel);
 const speakingPapers=initializeSpeakingPapers(doc,speakingExams,()=>unlocked);
 bookLibrary.after(speakingExams);
 bookLibrary.classList.add('admin-detail');speakingExams.classList.add('admin-detail');
 let instructorBooks,loadingBooks=false;
 bookLibrary.addEventListener('toggle',async()=>{
  if(!unlocked||!bookLibrary.open||instructorBooks||loadingBooks)return;
  const list=bookLibrary.querySelector('[data-instructor-book-list]');
  loadingBooks=true;
  list.textContent='Loading Student Books…';
  try{
   const {initializeInstructorStudentBooks}=await import('./instructor-student-books.js?v=curriculum-release-1');
   list.replaceChildren();
   instructorBooks=initializeInstructorStudentBooks(doc,()=>unlocked,book=>sheetLibraryRequest('studentBookAccess',{book,mode:'instructor'}));
  }catch{
   list.textContent='Student Books could not load. Reopen this section to retry.';
  }finally{loadingBooks=false;}
 });
 const advance=doc.createElement('button');advance.type='button';advance.className='button light small';advance.textContent='Move to next level';advance.hidden=true;root.querySelector('#save-admin-client').before(advance);
 const newRoundButton=doc.createElement('button');
 newRoundButton.type='button';newRoundButton.className='button light small';
 newRoundButton.textContent='Book first session of new round';newRoundButton.hidden=true;
 advance.after(newRoundButton);
 newRoundButton.onclick=()=>{
  if(!unlocked||!editingId||!clientSheetConnected())return;
  if(calendar.openNewRound(editingId))showDashboard();
 };
 const durationNote=doc.createElement('p');durationNote.className='demo-note';
 durationNote.textContent='Sessions are booked for 60 minutes. A lesson can run a little longer when needed.';
 packageLabel.after(durationNote);
 advance.onclick=()=>{if(!unlocked||!editingId)return;const client=clients.find(item=>item.id===editingId);if(Number(client.level)>=8){status.textContent='This client is already at Level 8.';return;}isAdvancing=true;const next=/^\d+$/.test(client.level)?String(Number(client.level)+1):'1';form.elements.level.value=next;programChooser.value=client.program||suggestedSessionProgram(client)||'';status.textContent='Choose the next level and program, then Save changes. The student list will show the new level.';form.elements.level.focus();};
 const clientSheet=initializeClientSheet(doc);

 const oralDialog=doc.createElement('dialog');
 oralDialog.className='action-popup instructor-exam-dialog';
 oralDialog.setAttribute('aria-label','Oral exam');
 const closeOral=doc.createElement('button');
 closeOral.className='popup-close';closeOral.type='button';closeOral.textContent='×';
 closeOral.setAttribute('aria-label','Close oral exam');
 closeOral.onclick=()=>oralDialog.close();
 oralDialog.append(closeOral);doc.body.append(oralDialog);
 const oralExam=initializeGeneralEnglishSpeaking(doc,()=>unlocked,()=>clients,oralDialog);
 const authorization=doc.createElement('dialog');authorization.id='client-authorization-dialog';authorization.className='action-popup';authorization.setAttribute('aria-labelledby','client-authorization-title');authorization.innerHTML='<button type="button" class="popup-close" aria-label="Close client actions">×</button><h2 id="client-authorization-title">Actions</h2><p id="client-authorization-name"></p><div class="client-authorization-actions"><button type="button" class="button light small" data-authorize-action="toggleActive">Deactivate</button><button type="button" class="button light small" data-authorize-action="oral">Oral exam</button><button type="button" class="button light small" data-authorize-action="session">Session</button><button type="button" class="button light small" data-authorize-action="final">Send final Report</button><button type="button" class="button light small" data-authorize-action="actionplan">Send Action plan</button><button type="button" class="button light small" data-authorize-action="survey">Send survey</button><button type="button" class="button light small" data-authorize-action="confirmation">Session confirmation</button><button type="button" class="button light small" data-authorize-action="renewal">Renewal reminder</button><button type="button" class="button light small" data-authorize-action="bookRound">Book new round</button><button type="button" class="button light small" data-authorize-action="motivation">Send daily motivation</button><button type="button" class="button light small" data-authorize-action="registration">Send Payment and registration confirmation</button></div><p id="client-authorization-status" role="status"></p>';doc.body.append(authorization);decorateClientActions(doc,authorization);authorization.querySelector('.popup-close').onclick=()=>authorization.close();

 const inviteButton=doc.createElement('button');
 inviteButton.type='button';inviteButton.dataset.authorizeAction='hubInvite';
 authorization.querySelector('.client-authorization-actions').append(inviteButton);
 const inviteBox=doc.createElement('div'),inviteCode=doc.createElement('input'),copyInvite=doc.createElement('button');
 inviteBox.hidden=true;inviteCode.readOnly=true;inviteCode.setAttribute('aria-label','Learning Hub invitation code');
 copyInvite.type='button';copyInvite.className='button light small';copyInvite.textContent='Copy invitation code';
 inviteBox.append(inviteCode,copyInvite);
 authorization.querySelector('#client-authorization-status').after(inviteBox);
 authorization.addEventListener('close',()=>{inviteBox.hidden=true;inviteCode.value='';});
 copyInvite.onclick=async()=>{
  try{await doc.defaultView.navigator.clipboard.writeText(inviteCode.value);copyInvite.textContent='Copied';}
  catch{inviteCode.focus();inviteCode.select();}
 };
 let authorizationClientId=null,confirmationId=null,surveySelection=null;

 const renewalReminder=initializeClientRenewalReminder(doc,{send:data=>sheetLibraryRequest('sendClientEmail',data),isCurrent:id=>unlocked&&authorizationClientId===id});const motivationRequests=new Map(),statusUpdates=new Set();
 const surveyButton=authorization.querySelector('[data-authorize-action=survey]');
 function paintSurveyStatus(selection,status){
  selection.status=status;
  const labels={checking:'Checking survey…',available:'Send survey',sent:'Survey sent for this level',pending:'Survey delivery pending',unassigned:'Assign a level to send survey',unavailable:'Survey sending unavailable'};
  const text=labels[status]||labels.unavailable;
  surveyButton.disabled=status!=='available';
  surveyButton.querySelector('[data-action-title]').textContent=text;
  surveyButton.setAttribute('aria-label',text);
 }
 async function loadSurveyStatus(client){
  const selection={clientId:client.id,level:''};
  surveySelection=selection;
  paintSurveyStatus(selection,'checking');
  try{
   const result=await sheetLibraryRequest('sendClientEmail',{clientId:client.id,kind:'survey',statusOnly:true});
   if(!unlocked||surveySelection!==selection||!authorization.open)return;
   selection.level=result.level;
   paintSurveyStatus(selection,result.status);
  }catch(error){
   if(!unlocked||surveySelection!==selection||!authorization.open)return;
   paintSurveyStatus(selection,'unavailable');
   surveyButton.title=/Invalid email request|does not support email sending yet/.test(error.message)
    ?'Deploy the updated Clients Apps Script to enable one survey per level.'
    :error.message;
  }
 }
 function openAuthorization(client){
  authorization.querySelectorAll('[data-authorize-action]').forEach(button=>button.disabled=false);
  authorizationClientId=client.id;
  authorization.querySelector('[data-authorize-action=bookRound]').hidden=!clientSheetConnected()||!client.packageSessions;
  inviteBox.hidden=true;inviteCode.value='';inviteButton.disabled=client.active===false;
  confirmationId=null;
  const statusButton=authorization.querySelector('[data-authorize-action=toggleActive]');
  setClientStatusAction(statusButton,client.active!==false);
  statusButton.disabled=statusUpdates.has(client.id);
  decorateClientActions(doc,authorization);
  authorization.querySelector('#client-authorization-name').textContent=client.name+' · '+client.email+' · Passcode '+client.code;
  authorization.querySelector('#client-authorization-status').textContent='';
  if(!authorization.open)authorization.showModal();
  surveyButton.removeAttribute('title');
  void loadSurveyStatus(client);
  const oralAction=authorization.querySelector('[data-authorize-action=oral]');
  oralAction.hidden=false;
  if(clientSheetConnected()){
   void sheetLibraryRequest('examFinalList',{clientId:client.id}).then(result=>{
    if(authorization.open&&authorizationClientId===client.id)oralAction.hidden=result.workflowVersion===1;
   }).catch(()=>{});
  }
  authorization.scrollTop=0;
 }
 doc.addEventListener('instructor-renewal-open',event=>{
  const client=clients.find(item=>item.id===event.detail);
  if(!unlocked||!client)return;
  authorizationClientId=client.id;
  renewalReminder.open(client);
 });

 function setStatusBusy(clientId,busy){for(const button of root.querySelectorAll('[data-client-status-id]'))if(button.dataset.clientStatusId===clientId){button.disabled=busy;const edit=button.closest('tr')?.querySelector('.admin-client-edit');if(edit)edit.disabled=busy;}if(authorizationClientId===clientId)authorization.querySelector('[data-authorize-action=toggleActive]').disabled=busy;}
 async function changeClientStatus(clientId,note=status){
  if(!unlocked||sheetLoading||form.dataset.saving||statusUpdates.has(clientId))return;const client=clients.find(item=>item.id===clientId);if(!client)return;
  const active=client.active===false,epoch=sheetGeneration;statusUpdates.add(clientId);setStatusBusy(clientId,true);note.textContent=active?'Reactivating client…':'Deactivating client…';
  try{
   const shared=clientSheetConnected(),privateStore=ownerConnected();
   if(shared){const result=await sheetLibraryRequest('setClientActive',{clientId,active});if(result.clientId!==clientId||result.active!==active)throw Error('The client status was not confirmed. Refresh your clients and try again.');}
   else if(privateStore)await savePrivateClient({...client,active});
   if(!unlocked||epoch!==sheetGeneration)return;
   const previous=client.active;client.active=active;const cached=privateStore||save();
   if(!shared&&!privateStore&&!cached){client.active=previous;throw Error('Browser storage could not save this change. The client status stays unchanged.');}
   render();calendar?.refreshClients();
   if(authorizationClientId===clientId)setClientStatusAction(authorization.querySelector('[data-authorize-action=toggleActive]'),active);
   const message=active?'Client reactivated.':'Client deactivated. Their hours, sessions and previous levels are kept.';
   status.textContent=message+(shared&&!cached?' The shared record is saved; this browser could not keep a local copy.':!shared&&!privateStore?' Saved in this browser only.':'');
   if(note!==status&&authorizationClientId===clientId)note.textContent=message;
  }catch(error){if(unlocked&&epoch===sheetGeneration){const message=/Invalid action|Unknown action/i.test(error.message)?'Your current Apps Script needs the existing setClientActive action. Deploy the complete saved script as a new version, then retry.':error.message;if(note===status||authorizationClientId===clientId)note.textContent=message;else status.textContent='Could not update '+client.name+'. '+message;}}
  finally{statusUpdates.delete(clientId);if(unlocked)setStatusBusy(clientId,false);}
 }
 authorization.querySelectorAll('[data-authorize-action]').forEach(button=>button.addEventListener('click',async()=>{
  if(!unlocked)return;const client=clients.find(c=>c.id===authorizationClientId);if(!client)return;const action=button.dataset.authorizeAction,note=authorization.querySelector('#client-authorization-status');
  if(action==='toggleActive'){await changeClientStatus(client.id,note);return;}
  if(action==='oral'){authorization.close();oralExam.openForClient(client);oralDialog.showModal();return;}
  if(action==='renewal'){renewalReminder.open(client);return;}
  if(action==='bookRound'){authorization.close();calendar.openNewRound(client.id);return;}
  if(action==='session'){
   try{
    const {openInstructorSession}=await import('./session-analysis.js?v=session-window-1');
    if(!unlocked||authorizationClientId!==client.id)return;
    authorization.close();
    const endpoint=root.querySelector('#client-sheet-connect').elements.endpoint.defaultValue;
    await openInstructorSession(doc,{client,appointments:calendar.getSessions(),
     openDocument:(type,record)=>openClientReportTab(doc.defaultView,type,client,endpoint,record,{newWindow:true})});
   }catch(error){note.textContent=error.message;}
   return;
  }
  if(action==='hubInvite'){
   button.disabled=true;inviteBox.hidden=true;inviteCode.value='';note.textContent='Creating invitation…';
   const isCurrent=()=>unlocked&&authorization.open&&authorizationClientId===client.id;
   try{
    const result=await sheetLibraryRequest('learningHubIssueEnrollmentInvite',{email:client.email});
    if(!isCurrent())return;
    if(typeof result.code!=='string'||!result.code)throw Error('The invitation could not be created.');
    inviteCode.value=result.code;inviteBox.hidden=false;copyInvite.textContent='Copy invitation code';
    note.textContent='Share this code privately with '+client.name+'. It expires in seven days.';
   }catch(error){if(isCurrent())note.textContent=error.message;}
   finally{if(isCurrent())button.disabled=false;}
   return;
  }

  if(action==='survey'){
   const selection=surveySelection;
   if(!selection||selection.clientId!==client.id||selection.status!=='available')return;
   const current=()=>unlocked&&authorization.open&&surveySelection===selection;
   paintSurveyStatus(selection,'checking');
   try{
    const approved=await confirmClientEmail(doc,'Email the feedback survey to '+client.name+' ('+client.email+')?',{title:'Send survey'});
    if(!current())return;
    if(!approved){paintSurveyStatus(selection,'available');return;}
    note.textContent='Sending survey…';
    const result=await sheetLibraryRequest('sendClientEmail',{clientId:client.id,kind:'survey',requestId:doc.defaultView.crypto.randomUUID(),expectedLevel:selection.level});
    if(!current())return;
    paintSurveyStatus(selection,result.status);
    if(result.status==='sent'&&!result.alreadySent)showSubmissionSuccess(doc,{status:note,isCurrent:current,onReturn:()=>authorization.close()});
    else note.textContent=result.status==='sent'?'This client already received the survey for this level.':'Delivery is unconfirmed. Check EmailLog before taking further action.';
   }catch(error){
    if(!current())return;
    note.textContent=error.message;
    await loadSurveyStatus(client);
   }
   return;
  }

  if(action==='motivation'){
   if(!clientSheetConnected()){note.textContent='Connect your Clients sheet first.';return;}
   button.disabled=true;const target=client.id;
   try{await refreshMotivationSettings(doc,{force:true});if(!unlocked||authorizationClientId!==target)return;const motivation=clientDailyMotivation(new doc.defaultView.Date()),signature=JSON.stringify([target,motivation]);const approved=await confirmClientEmail(doc,'Send today’s daily motivation to '+client.name+' ('+client.email+')?',{details:{Motivation:motivation.quote}});
    if(!approved||!unlocked||authorizationClientId!==target)return;
    if(!motivationRequests.has(signature))motivationRequests.set(signature,doc.defaultView.crypto.randomUUID());note.textContent='Sending daily motivation…';
    const result=await sheetLibraryRequest('sendClientEmail',{clientId:target,kind:'motivation',requestId:motivationRequests.get(signature),motivation});
    if(unlocked&&authorizationClientId===target&&result.status==='sent')showSubmissionSuccess(doc,{status:note,isCurrent:()=>unlocked&&authorizationClientId===target&&authorization.open,onReturn:()=>authorization.close()});
   }catch(error){if(unlocked&&authorizationClientId===target)note.textContent=/Invalid email request|Invalid action/.test(error.message)?'Update UnifiedCode.gs and deploy a New version to enable daily motivation emails.':error.message;}finally{button.disabled=false;}return;
  }
  if(action!=='confirmation'){try{openClientReportTab(doc.defaultView,action,client,root.querySelector('#client-sheet-connect').elements.endpoint.defaultValue);authorization.close();}catch(error){note.textContent=error.message;}return;}
  if(!clientSheetConnected()){note.textContent='Connect your Clients sheet first.';return;}
  button.disabled=true;note.textContent='Loading upcoming session…';const previewClientId=client.id;
  try{
   const response=await loadSheetSessions();if(!unlocked||authorizationClientId!==previewClientId)return;
   const next=response.classes.filter(item=>item.clientId===client.id&&item.reminderStatus!=='cancelled'&&(!(client.enrollmentHistory||[]).some(h=>h.reason==='advanced'||h.id.startsWith('advanced-'))||String(item.level)===String(client.level))&&Date.parse(item.startsAt)>Date.now()).sort((a,b)=>Date.parse(a.startsAt)-Date.parse(b.startsAt))[0];
   if(!next)throw new Error('No upcoming session is saved for this client.');
   const approved=await confirmClientEmail(doc,'Send class confirmation to '+client.name+' ('+client.email+')?',{details:{Program:next.course||next.program||client.program||'Session',Appointment:next.program||'Session',Level:next.level||client.level,Session:next.number,Date:next.date,Time:next.time+' · Cairo',Duration:SESSION_DURATION_LABEL}});
   if(!approved||!unlocked||authorizationClientId!==previewClientId){if(unlocked&&authorizationClientId===previewClientId)note.textContent='';return;}
   note.textContent='Sending confirmation…';confirmationId ||= doc.defaultView.crypto.randomUUID();
   const finishProgress=beginActionProgress(doc,'Sending the confirmation…');const result=await sheetLibraryRequest('sendClientEmail',{clientId:client.id,kind:'confirmation',requestId:confirmationId,sessionId:next.id}).finally(finishProgress);if(result.status==='sent')showSubmissionSuccess(doc,{message:'Confirmation sent',isCurrent:()=>unlocked&&authorizationClientId===previewClientId&&authorization.open,onReturn:()=>authorization.close()});
  }catch(error){note.textContent=error.message;}finally{button.disabled=false;}

 }));
 doc.addEventListener('instructor-booking-reviewed',()=>{if(unlocked)refreshSheetClients(true);});
 doc.addEventListener('instructor-data-changed',()=>{if(unlocked&&clientSheetConnected()&&!editingId&&!form.dataset.saving)refreshSheetClients();});
 const syncExisting=root.querySelector('#sync-existing-clients');
 const refreshClients=doc.createElement('button');refreshClients.type='button';refreshClients.className='button light small';refreshClients.textContent='Refresh';refreshClients.id='refresh-sheet-clients';
 const clientsHeading=root.querySelector('.admin-clients-heading');
 if(clientsHeading){
  const toolbar=doc.createElement('div');toolbar.className='admin-clients-toolbar';
  toolbar.append(refreshClients,root.querySelector('#admin-add-client'));clientsHeading.append(toolbar);
 }
 refreshClients.onclick=async()=>{if(!unlocked||sheetLoading)return;if(clientSheetConnected()){await refreshSheetClients();return;}load();render();await calendar?.load();documents?.refresh();status.textContent='Dashboard refreshed.';};
 doc.addEventListener('client-sheet-configured',()=>{if(unlocked)refreshSheetClients();});
 async function refreshSheetClients(background=false){
  if(!unlocked||sheetLoading||statusUpdates.size||(background&&Date.now()-lastSheetLoad<15000))return false;
  if(!clientSheetConnected()){status.textContent='Connect Google Sheets on this device using your private connection key to load your students.';return false;}
  if(editingId||form.dataset.saving){status.textContent='Finish editing this client before refreshing students.';return false;}
  const epoch=sheetGeneration;sheetLoading=true;refreshClients.disabled=true;root.querySelector('#admin-add-client').disabled=true;
  if(!background)status.textContent='Loading students from Google Sheets…';
  try{
   const remote=cleanupRequestedPortalClients(await loadClientsFromSheet(),doc.defaultView.localStorage);
   if(!unlocked||epoch!==sheetGeneration)return false;
   try{if(clients.some(client=>!remote.some(item=>item.id===client.id)))doc.defaultView.localStorage.setItem('speak-boldly-clients-before-sheet-refresh-v1',JSON.stringify(clients));}catch{}clients=mergeSheetClients(clients,remote);save();render(true);documents?.refresh();overview?.refresh();calendar?.refresh(background);
   lastSheetLoad=Date.now();status.textContent=remote.length+' students loaded from Google Sheets.';
   return true;
  }catch(error){if(unlocked&&epoch===sheetGeneration)status.textContent='Students could not load. '+error.message;return false;}
  finally{if(epoch===sheetGeneration){sheetLoading=false;refreshClients.disabled=false;root.querySelector('#admin-add-client').disabled=false;}}
 }
 let syncTimer,lastBackgroundSync=0;
 function refreshConnected(){if(Date.now()-lastBackgroundSync<15000)return;if(unlocked&&!doc.hidden&&clientSheetConnected()&&!editingId&&!form.dataset.saving&&!doc.querySelector('dialog[open]')){lastBackgroundSync=Date.now();refreshSheetClients(true);}}
 doc.addEventListener('speak-boldly-app-resume',()=>{
  if(!unlocked||doc.hidden||editingId||form.dataset.saving||doc.querySelector('dialog[open]'))return;
  refreshConnected();
 });
 function startSyncTimer(){doc.defaultView.clearInterval(syncTimer);syncTimer=doc.defaultView.setInterval(refreshConnected,60000);}
 startSyncTimer();doc.defaultView.addEventListener('focus',refreshConnected);doc.addEventListener('visibilitychange',()=>{if(!doc.hidden)refreshConnected();});doc.defaultView.addEventListener('pagehide',()=>doc.defaultView.clearInterval(syncTimer));doc.defaultView.addEventListener('pageshow',startSyncTimer);
 syncExisting?.addEventListener('click',async()=>{
  if(!unlocked||sheetLoading)return;
  const note=doc.querySelector('#client-sheet-status');
  if(!clientSheetConnected()){note.textContent='Enter your Apps Script URL and private connection key first.';return;}
  const records=clients.map(client=>({...client}));
  if(!records.length){note.textContent='No existing students are saved in this browser.';return;}
  syncExisting.disabled=true;
  let count=0;
  try{
   for(const client of records){
    if(!unlocked)return;
    note.textContent='Syncing student '+(count+1)+' of '+records.length+'…';
    await syncClientToSheet(client);count++;
   }
   note.textContent=count+' student'+(count===1?'':'s')+' synced to Google Sheets. Existing matching records were updated.';
  }catch(error){note.textContent=count+' of '+records.length+' students synced. '+error.message+' You can retry; students already synced will not be duplicated.';}
  finally{syncExisting.disabled=false;}
 });
 const french=initializeInstructorFrench(doc,()=>unlocked);
 
 const seasonalThemes={lock(){}};
 const motivationFreeze=initializeMotivationFreeze(doc,()=>unlocked);
 const boldlyNotes=initializeBoldlyNotesEditor(doc,()=>unlocked);
 const motivationMessages=initializeMotivationMessages(doc,()=>unlocked);
 
 const nativeEnglish=initializeNativeEnglishEditor(doc,()=>unlocked);
 const switches=initializePortalSwitches(doc,()=>unlocked,loader);
 const fileAccessSections=Object.entries(PORTAL_SECTIONS).filter(([section])=>section!=='exams');
 const calendar=initializeAdminCalendar(doc,()=>unlocked,()=>clients,openClientInfo,()=>clientSheetConnected()?refreshSheetClients(true):calendar.load(true),{dashboardMode:true});
 initializePersonalCalendar(doc);
 const documents=initializeTeacherDocuments(doc,()=>unlocked,()=>clients,loader);
 const overview=initializeInstructorOverview(doc,()=>unlocked,{getClients:()=>clients,openClient:openClientInfo,openReport:(id,type)=>{const client=clients.find(c=>c.id===id);if(client)openClientReportTab(doc.defaultView,type,client,root.querySelector('#client-sheet-connect').elements.endpoint.defaultValue);}});
 async function saveClientPaidAmount(clientId,input,expectedAmount){
  if(!unlocked||sheetLoading||form.dataset.saving)throw Error('Wait for your client records to finish syncing.');
  const amountPaid=validateClientAmountPaid(input);
  const client=clients.find(item=>item.id===clientId);
  if(!client)throw Error('This client could not be found. Refresh clients and try again.');
  const generation=sheetGeneration;
  const stored=Number(client.amountPaid)||0;
  const shared=clientSheetConnected(),privateStore=ownerConnected();
  if(shared){
   try{
    const result=await sheetLibraryRequest('setClientAmountPaid',{clientId,amountPaid,expectedAmount});
    if(result.clientId!==clientId||result.amountPaid!==amountPaid)throw Error('The paid amount could not be confirmed.');
   }catch(error){
    if(error.message==='Invalid action.')throw Error('Deploy the updated Clients Apps Script to save paid amounts here.');
    throw error;
   }
  }else{
   if(stored!==expectedAmount&&stored!==amountPaid)throw Error('The paid amount changed. Refresh clients and try again.');
   if(privateStore)await savePrivateClient({...client,amountPaid});
  }
  if(!unlocked||generation!==sheetGeneration)return;
  const current=clients.find(item=>item.id===clientId);
  if(!current)return;
  const previous=current.amountPaid;
  current.amountPaid=amountPaid;
  if(!privateStore&&!save()&&!shared){
   current.amountPaid=previous;
   throw Error('The paid amount could not be saved in this browser.');
  }
  render(true);
 }
 const dashboardTabs=initializeInstructorDashboard(doc,{isUnlocked:()=>unlocked,getClients:()=>clients,openClient:openClientInfo,saveClientPaidAmount,
  openDay:calendar.openDay,refreshCalendar:()=>calendar.load({background:true,forTotals:true,force:true})});

 for(const value of CLIENT_LEVELS){const option=doc.createElement('option');option.value=value;option.textContent='Level '+value;form.elements.level.append(option);}
 function renderAccess(selected=[]){
  const options=root.querySelector('#admin-access-options');options.replaceChildren();const allowed=new Set(selected);
  for(const [section,label]of fileAccessSections){
   const group=doc.createElement('div');group.className='admin-access-group';
   const folderLabel=doc.createElement('label'),folder=doc.createElement('input');folder.type='checkbox';folder.name='permissions';folder.value='section:'+section;folder.checked=allowed.has(folder.value);folderLabel.append(folder,doc.createTextNode(label));const heading=doc.createElement('div');heading.className='admin-folder-heading';heading.append(folderLabel);group.append(heading);
   const files=doc.createElement('div');files.className='admin-access-files';files.id='admin-folder-files-'+section;files.hidden=true;const toggle=doc.createElement('button');toggle.type='button';toggle.className='button light small admin-folder-toggle';toggle.setAttribute('aria-controls',files.id);toggle.setAttribute('aria-expanded','false');heading.append(toggle);function updateFileCount(){const count=files.querySelectorAll('input:checked').length;toggle.textContent=(files.hidden?'Choose files':'Hide files')+(count?' ('+count+' selected)':'');}toggle.onclick=()=>{files.hidden=!files.hidden;toggle.setAttribute('aria-expanded',String(!files.hidden));updateFileCount();};
   for(const item of materialCatalog[section]||[]){const label=doc.createElement('label'),input=doc.createElement('input');input.type='checkbox';input.name='permissions';input.value=filePermission(section,item.url);input.checked=allowed.has(input.value);label.append(input,doc.createTextNode(item.title));files.append(label);input.onchange=()=>{if(input.checked)folder.checked=true;updateFileCount();};}
   folder.onchange=()=>{files.querySelectorAll('input').forEach(input=>input.checked=folder.checked);updateFileCount();};updateFileCount();group.append(files);options.append(group);
  }
  // Preserve existing grants for folders or files the editor does not list.
  const displayed=new Set([...options.querySelectorAll('input')].map(input=>input.value));for(const value of allowed){if(displayed.has(value))continue;const input=doc.createElement('input');input.type='hidden';input.name='permissions';input.value=value;options.append(input);}
 }
 async function loadAccessOptions(){
  if(root.querySelector('.admin-access-detail')?.hidden){materialCatalog={};return;}
  const status=root.querySelector('#admin-access-status');status.textContent='Loading file permissions…';let failed=false;
  await Promise.all(fileAccessSections.map(async ([section])=>{try{materialCatalog[section]=await loader(section);}catch{failed=true;}}));
  const selected=editingId?clients.find(c=>c.id===editingId)?.permissions||[]:[...new doc.defaultView.FormData(form).getAll('permissions')];renderAccess(selected);status.textContent=failed?'Some files could not be listed. Existing permissions are kept; reopen the dashboard to retry.':'';
 }
 function load(){
  clients=[];try{const data=JSON.parse(doc.defaultView.localStorage.getItem(STORAGE_KEY)||'[]');if(!Array.isArray(data))throw new Error();for(const entry of cleanupRequestedPortalClients(data,doc.defaultView.localStorage)){try{if(typeof entry.id!=='string'||clients.some(c=>c.id===entry.id))continue;clients.push({id:entry.id,...validateClient(entry,clients,null,{allowLegacy:true})});}catch{}}}catch{status.textContent='Stored client data could not be read. New entries will stay in this visit until storage works.';}
 }
 function save(){try{doc.defaultView.localStorage.setItem(STORAGE_KEY,JSON.stringify(clients));return true;}catch{return false;}}
 function clearForm(){editingId=null;isAdvancing=false;packageProgress.hidden=true;advance.hidden=true;newRoundButton.hidden=true;pendingClientId=null;programChooser.querySelector('[data-legacy-program]')?.remove();form.reset();root.querySelector('#save-admin-client').textContent='Add client';root.querySelector('#cancel-admin-edit').hidden=true;renderAccess();}
 function render(ready=!clientSheetConnected()){updateClientsToggle();
  const target=root.querySelector('#upload-client');if(target){const selected=target.value;target.replaceChildren();const all=doc.createElement('option');all.value='';all.textContent='Full library';target.append(all);for(const c of clients){const option=doc.createElement('option');option.value=c.id;option.textContent=c.name;target.append(option);}target.value=selected;}
  root.querySelector('#admin-total-clients').textContent=clientTotals(clients).clients;
  const editedClient=clients.find(client=>client.id===editingId);
  const currentPackage=calendarPackagesLoaded&&editedClient?clientSessionProgress(editedClient,taughtSessions):null;
  packageProgress.textContent=sessionRoundLabel(currentPackage);
  packageProgress.hidden=!currentPackage;
  const rows=doc.createDocumentFragment();root.querySelector('#admin-no-clients').hidden=clients.length>0;
  for(const client of clients){
   const row=doc.createElement('tr');
   const progress=calendarPackagesLoaded?clientSessionProgress(client,taughtSessions):null;
   const stage=progress?.remaining===0;
   row.classList.toggle('admin-round-complete',stage);
   const remaining=sessionProgressLabel(progress);
   const enrollment=[/^\d+$/.test(client.level)?'Level '+client.level:client.level,sessionProgramLabel(client.program)].filter(Boolean).join(' · ');
   const sessions=progress?sessionRoundLabel(progress):(client.packageSessions?client.packageSessions+' sessions per round':'');
   const values=[['Name',client.name],['Student Code',client.code||'Not assigned'],['Level / Program',enrollment],['Sessions',sessions],['Email address',client.email]];
   for(const [label,value] of values){
    const td=doc.createElement('td');td.dataset.label=label;td.textContent=value;
    if(label==='Name'){
     const name=doc.createElement('span'),badge=doc.createElement('small');name.className='admin-client-name';name.textContent=value;
     if(remaining)name.title=remaining;
     badge.className='admin-client-state';badge.dataset.active=String(client.active!==false);badge.textContent=client.active===false?'Inactive':stage?'Round complete':'Active';
     td.replaceChildren(name,badge);
    }
    if(label==='Email address'){
     const address=doc.createElement('span');address.className='admin-email-address';address.textContent=value;
     td.replaceChildren(address);
    }
    row.append(td);
   }
   const cell=doc.createElement('td'),edit=doc.createElement('button');cell.dataset.label='Action';edit.type='button';edit.className='button light small admin-client-edit';edit.disabled=statusUpdates.has(client.id);edit.textContent='Edit';edit.setAttribute('aria-label','Edit '+client.name);edit.onclick=()=>{if(!sheetLoading&&!statusUpdates.has(client.id))openClientInfo(client.id);};cell.className='admin-client-actions';
   const actions=doc.createElement('button');
   actions.type='button';actions.className='button light small admin-client-row-actions';actions.textContent='Actions';
   actions.setAttribute('aria-label','Actions for '+client.name);
   actions.setAttribute('aria-haspopup','dialog');
   actions.disabled=statusUpdates.has(client.id);
   actions.onclick=()=>{const current=clients.find(item=>item.id===client.id);if(unlocked&&!sheetLoading&&current&&!statusUpdates.has(client.id))openAuthorization(current);};
   const controls=doc.createElement('div');controls.className='admin-client-row-controls';
   controls.append(edit,actions);cell.append(controls);row.append(cell);rows.append(row);
  }
  tbody.replaceChildren(rows);
  dashboardTabs.clientsUpdated(ready);
 }
 function openClientInfo(id){
  const client=clients.find(c=>c.id===id);if(!client||!unlocked)return;
  editingId=client.id;isAdvancing=false;
  for(const key of ['name','email','code','level','packageSessions'])form.elements[key].value=client[key]??'';
  const program=client.program||'';
  programChooser.querySelector('[data-legacy-program]')?.remove();
  if(program&&![...programChooser.options].some(option=>option.value===program)){
   const previousOption=new doc.defaultView.Option(program,program);previousOption.dataset.legacyProgram='';previousOption.hidden=true;programChooser.append(previousOption);
  }
  const progress=calendarPackagesLoaded?clientSessionProgress(client,taughtSessions):null;
  packageProgress.textContent=sessionRoundLabel(progress);packageProgress.hidden=!progress;
  programChooser.value=program;advance.hidden=false;newRoundButton.hidden=!clientSheetConnected()||!client.packageSessions;
  root.querySelector('#save-admin-client').textContent='Save changes';root.querySelector('#cancel-admin-edit').hidden=false;
  renderAccess(client.permissions);openClientPage();status.textContent='Editing '+client.name;
 }
 function openClientPage(){
  const page=root.querySelector('#admin-client-page'),title=page.querySelector('#admin-client-page-title');
  root.querySelector('#admin-overview').hidden=true;
  page.hidden=false;
  title.textContent=editingId?'Edit client folder':'Add client';
  doc.defaultView.location.hash='students-portal/client';
  doc.defaultView.requestAnimationFrame(()=>{
   if(page.hidden)return;
   title.tabIndex=-1;
   title.focus({preventScroll:true});
   page.scrollIntoView({block:'start',behavior:'instant'});
  });
 }
 function showDashboard(){root.querySelector('#admin-overview').hidden=false;root.querySelector('#admin-client-page').hidden=true;doc.defaultView.location.hash='students-portal/teacher';}
 function lock(){doc.dispatchEvent(new doc.defaultView.Event('instructor-portal-locking'));delete loginError.dataset.state;if(authorization.open)authorization.close();authorizationClientId=null;confirmationId=null;sheetGeneration++;sheetLoading=false;refreshClients.disabled=false;root.querySelector('#admin-add-client').disabled=false;const dialog=root.querySelector('#teacher-login-dialog');if(dialog?.open)dialog.close();if(!root.hidden)doc.querySelector('#students-portal').classList.remove('portal-session-active');unlocked=false;calendarPackagesLoaded=false;taughtSessions=[];examTools.lock();speakingPapers.lock();if(oralDialog.open)oralDialog.close();oralExam.lock();instructorBooks?.close();seasonalThemes?.lock();rewardsAdmin.lock();french?.lock();nativeEnglish?.lock();motivationFreeze?.lock();motivationMessages?.lock();boldlyNotes?.lock();overview?.lock();dashboardTabs.lock();documents?.lock();switches?.lock();clientSheet?.lock();calendar?.lock();gate.hidden=false;dashboard.hidden=true;login.reset();loginError.textContent='';password.removeAttribute('aria-invalid');clearForm();tbody.replaceChildren();clients=[];status.textContent='';}
 let loginMemory={};const loginLimit=()=>{try{return JSON.parse(doc.defaultView.localStorage.getItem(LOGIN_LIMIT_KEY)||JSON.stringify(loginMemory));}catch{return loginMemory;}};
 const saveLoginLimit=value=>{loginMemory=value;try{doc.defaultView.localStorage.setItem(LOGIN_LIMIT_KEY,JSON.stringify(value));}catch{}};

 login.addEventListener('submit',async event=>{
  event.preventDefault();
  if(login.dataset.busy)return;
  const limit=loginLimit();
  if(limit.lockedUntil>Date.now()){
   loginError.textContent='Three incorrect attempts. Please try again in '+Math.ceil((limit.lockedUntil-Date.now())/60000)+' minute(s).';
   return;
  }
  if(limit.lockedUntil)saveLoginLimit({});
  const epoch=sheetGeneration,isCurrent=()=>epoch===sheetGeneration;
  const submit=login.querySelector('[type=submit]');
  login.dataset.busy='true';
  if(submit)submit.disabled=true;
  loginError.dataset.state='pending';
  password.removeAttribute('aria-invalid');
  loginError.textContent='Signing in…';
  const finishProgress=beginActionProgress(doc,'Signing in to the Instructor Portal…');
  try{
   const connected=await connectInstructor(doc,clientSheet,password.value,{isCurrent,onProgress:message=>{loginError.textContent=message;}});
   if(!connected||!isCurrent())return;
  }catch(error){
   if(!isCurrent())return;
   loginError.dataset.state='error';
   loginError.textContent=error.message;
   if(/Incorrect instructor password/.test(error.message)){
    const attempts=(limit.lockedUntil?0:Number(limit.attempts)||0)+1;
    saveLoginLimit(attempts>=3?{attempts,lockedUntil:Date.now()+15*60000}:{attempts});
    password.setAttribute('aria-invalid','true');
   }
   return;
  }finally{
   finishProgress();
   delete login.dataset.busy;
   if(submit)submit.disabled=false;
  }
  saveLoginLimit({});
  unlocked=true;
  examTools.unlock();
  rewardsAdmin.unlock();
  delete loginError.dataset.state;
  loginError.textContent='';
  password.value='';
  gate.hidden=true;
  dashboard.hidden=false;
  dashboard.querySelectorAll('details').forEach(section=>section.open=false);
  root.querySelector('#teacher-login-dialog')?.close();
  doc.querySelector('#students-portal').classList.add('portal-session-active');
  doc.defaultView.scrollTo({top:0,left:0,behavior:'instant'});
  showDashboard();
  load();
  dashboardTabs.open();
  render();
  showSubmissionSuccess(doc,{message:'You’re signed in',isCurrent});
  void calendar.load({background:true,forTotals:true});
  void refreshSheetClients().then(async loaded=>{
   if(!isCurrent())return;
   if(!loaded)overview?.refresh();
   const url=new URL(doc.defaultView.location.href),attemptId=url.searchParams.get('examReport');
   if(!attemptId||!clientSheetConnected())return;
   try{
    const result=await sheetLibraryRequest('examFinalDraft',{attemptId});
    if(!isCurrent())return;
    const client=clients.find(item=>item.id===result.clientId);
    if(!result.draft||!client)throw Error('This attempt has no report draft for a current client.');
    url.searchParams.delete('examReport');
    doc.defaultView.history.replaceState(doc.defaultView.history.state,'',url);
    openClientReportTab(doc.defaultView,'final',client,'',null,{attemptId,sameTab:true});
   }catch(error){if(isCurrent())status.textContent=error.message;}
  });
  documents?.refresh();
  void loadAccessOptions();
 });
 form.addEventListener('submit',async event=>{event.preventDefault();if(!unlocked||sheetLoading||!form.reportValidity()||form.dataset.saving)return;form.dataset.saving='true';const saveButton=root.querySelector('#save-admin-client');saveButton.disabled=true;const wasEditing=Boolean(editingId);const finishProgress=beginActionProgress(doc,'Saving the client…');try{const data=new doc.defaultView.FormData(form);const input={...Object.fromEntries(data),permissions:data.getAll('permissions')};const previous=clients.find(item=>item.id===editingId);input.active=previous?.active!==false;input.sessionMinutes='60';input.amountPaid=previous?.amountPaid??0;input.payment=previous?.payment||'Paid';input.hours=isAdvancing?0:previous?.hours??0;let client=validateClient(input,clients,editingId);client.enrollmentHistory=[...(previous?.enrollmentHistory||[])].map(entry=>({...entry}));if(isAdvancing&&previous){if(previous.level===client.level)throw new Error('Choose a different level to move this client.');client.enrollmentHistory.push({id:'advanced-'+doc.defaultView.crypto.randomUUID(),level:previous.level,program:previous.program||'',closedAt:new Date().toISOString(),reason:'advanced',hours:Number(previous.hours)||0});}if(ownerConnected())client=await savePrivateClient({...client,...(editingId?{id:editingId}:{})});client={...client,id:editingId||client.id||(pendingClientId ||= doc.defaultView.crypto.randomUUID())};if(clientSheetConnected()){status.textContent='Saving client to Google Sheets…';const sheetClient={...client};if(previous?.packageSessions===4&&client.packageSessions===4){delete sheetClient.packageSessions;delete sheetClient.sessionMinutes;}const result=await syncClientToSheet({...sheetClient,hoursChanged:!previous||Number(input.hours)!==Number(previous.hours),...(isAdvancing?{advanceLevel:true,advanceFromLevel:previous.level}:{})});if(result.enrollmentHistory)client.enrollmentHistory=result.enrollmentHistory;if(result.program!==undefined)client.program=result.program;if(result.packageSessions!==undefined){client.packageSessions=result.packageSessions;client.sessionMinutes=result.sessionMinutes;}if(result.hours!==undefined)client.hours=result.hours;}if(editingId){const index=clients.findIndex(c=>c.id===editingId);clients[index]=client;}else clients.push(client);const saved=ownerConnected()?true:save();doc.dispatchEvent(new doc.defaultView.CustomEvent('portal-permissions-changed'));clearForm();render();calendar?.refresh();overview?.refresh();showDashboard();status.textContent=clientSheetConnected()?'Client saved to Google Sheets.':ownerConnected()?'Client saved in private storage.':saved?'Client saved in this browser only — not sent to Google Sheets. Connect the client sheet to sync it.':'Client updated for this visit only. Browser storage is unavailable.';finishProgress();if(saved||clientSheetConnected())showSubmissionSuccess(doc,{message:wasEditing?'Client changes saved':'Client added',isCurrent:()=>unlocked});}catch(error){status.textContent=error.message;}finally{finishProgress();delete form.dataset.saving;saveButton.disabled=false;}});
 root.querySelector('#cancel-admin-edit').onclick=()=>{clearForm();showDashboard();status.textContent='';};
 root.querySelector('#admin-add-client').onclick=()=>{if(!unlocked)return;clearForm();openClientPage();};
 root.querySelector('#admin-back-dashboard').onclick=()=>{clearForm();showDashboard();};
 doc.addEventListener('portal-sign-out',lock);
 doc.querySelector('[data-portal-area="client"]').addEventListener('click',lock);
 doc.defaultView.addEventListener('hashchange',()=>{if(doc.defaultView.location.hash.split('/')[0]!=='#students-portal')lock();else if(doc.defaultView.location.hash==='#students-portal'&&unlocked){root.querySelector('#admin-overview').hidden=false;root.querySelector('#admin-client-page').hidden=true;}});

 lock();
 // Return from a report using the existing server-validated session, never a saved password.
 if(!doc.defaultView.location.pathname.endsWith('/instructor.html'))try{
  const storage=doc.defaultView.sessionStorage,stamp=Number(storage.getItem('speak-boldly-report-return-v1'));
  storage.removeItem('speak-boldly-report-return-v1');
  const saved=JSON.parse(doc.defaultView.localStorage.getItem('speak-boldly-client-sheet-connection-v1')||'null');
  if(stamp>0&&Date.now()-stamp>=0&&Date.now()-stamp<8*60*60*1000&&/^SBI_[A-Za-z0-9-]{60,100}$/.test(saved?.key||'')){
   password.value=saved.key;login.requestSubmit();
  }
 }catch{}
 return{lock};
}
if(typeof document!=='undefined')initializeAdminPortal(document);







