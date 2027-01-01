import {submissionReturnUrl} from './submission-success.js';
import {initializeClientNotes} from './client-notes.js?v=live-editor-1';
import {readReportTab} from './report-tabs.js?v=session-window-1';
import {initializeTeacherDocuments,DOCUMENT_TEMPLATES} from './teacher-documents.js?v=whole-marks-1';
import {initializeClientSheet,clientSheetConnected,loadClientsFromSheet,loadSheetSessions,sheetLibraryRequest} from './client-sheet.js?v=shared-sheet-connection-1';
const status=document.querySelector('#report-tab-status'),back=document.querySelector('#report-tab-return');
const payload=readReportTab(window);
function reportClientLabel(client){return [client.name,client.level==null?'':(/^\d+$/.test(String(client.level))?'Level '+client.level:client.level),client.email].filter(Boolean).join(' · ');}
if(!payload){status.textContent='Open a client’s report from Authorize in the teacher dashboard.';back.hidden=false;}
else{
 window.opener=null;
 try{sessionStorage.setItem('speak-boldly-report-return-v1',String(Date.now()));}catch{}
 const freeform=payload.type==='notes'||payload.type==='actionplan';const title=freeform?(payload.type==='actionplan'?'Action plan':'Session notes'):payload.type==='diagnosis'?'Diagnosis':DOCUMENT_TEMPLATES[payload.type].title;document.title=title+' — '+payload.client.name+' — Speak Boldly';document.querySelector('#report-tab-client').textContent=reportClientLabel(payload.client);
 let active=true,client=payload.client;
 const liveSession=payload.type==='notes'&&Boolean(payload.appointment?.id);
 const returnUrl=submissionReturnUrl(window,(payload.appMode?'./instructor.html#students-portal/teacher':'./#students-portal/teacher'));if(returnUrl){back.href=returnUrl;back.textContent='←';back.setAttribute('aria-label','Back to instructor dashboard');back.hidden=false;document.documentElement.classList.add('instructor-report');}
 const endpoint=document.querySelector('#client-sheet-connect').elements.endpoint;endpoint.defaultValue=payload.endpointDefault;
 initializeClientSheet(document)?.restore();
 let documents;
 const openStandardEditor=()=>freeform?initializeClientNotes(document,()=>active,{documentKind:payload.type,pageMode:true,liveSession,...(returnUrl?{returnUrl}:{})}):initializeTeacherDocuments(document,()=>active,()=>[client],undefined,{pageMode:true,...(returnUrl?{returnUrl}:{})});
 try{
  let appointment=payload.type==='notes'?payload.appointment:null,sessionNumbers=[];
  if(clientSheetConnected()){
   const [clients,calendar]=await Promise.all([loadClientsFromSheet(),payload.type==='notes'?loadSheetSessions().catch(()=>null):null]);
   const current=clients.find(item=>item.id===client.id);if(!current)throw new Error('This client is no longer in the connected sheet. Return to the dashboard and refresh students.');client=current;
   document.querySelector('#report-tab-client').textContent=reportClientLabel(client);
   if(Array.isArray(calendar?.classes)){
    const sessions=calendar.classes.filter(item=>item.clientId===client.id&&item.reminderStatus!=='cancelled');
    sessionNumbers=sessions.filter(item=>item.program!=='Free session').map(item=>Number(item.number));
    if(appointment?.id){
     const currentAppointment=sessions.find(item=>item.id===appointment.id);
     if(!currentAppointment)throw new Error('This appointment is no longer on the calendar. Open Session notes from the current appointment.');
     appointment=currentAppointment;
    }
   }
  }
  let examDraft;
  let finalWorkflow;
  if(payload.type==='final'&&clientSheetConnected()){
   try{
    const list=await sheetLibraryRequest('examFinalList',{clientId:client.id});
    if(list.workflowVersion===1)finalWorkflow=list;
   }catch(error){
    if(!/invalid action|unknown action|not supported/i.test(error.message))throw error;
   }
  }
  if(!finalWorkflow&&payload.type==='final'&&clientSheetConnected()){
   try{examDraft=(await sheetLibraryRequest('examFinalDraft',{clientId:client.id,attemptId:payload.attemptId})).draft;}
   catch(error){if(payload.attemptId||!/invalid action|unknown action|not supported/i.test(error.message))throw error;}
   if(payload.attemptId&&!examDraft)throw Error('This attempt has no saved report draft.');
  }
  if(payload.type==='diagnosis'){
   const {mountInstructorDiagnosis}=await import('./session-analysis.js?v=session-window-1');
   const mount=document.createElement('main');mount.className='notes-editor-page';document.body.append(mount);
   await mountInstructorDiagnosis(document,client,payload.appointment?.id||'baseline',mount);
  }else if(finalWorkflow){
   const {openExamination}=await import('./examination-workspace.js?v=report-privacy-1');
   await openExamination(document,client,payload.attemptId,finalWorkflow,{returnUrl});
  }else if(examDraft){
   const {openExamFinalReport}=await import('./exam-final-report.js?v=report-privacy-1');
   openExamFinalReport(document,client,examDraft,{returnUrl});
  }else{
   documents=openStandardEditor();
   if(liveSession){
    const {openLiveSessionEditor}=await import('./live-session-editor.js');
    await openLiveSessionEditor(document,client,appointment,documents);
   }else if(freeform)documents.open(client,{appointment,sessionNumbers});
   else await documents.openForClient(payload.type,client);
  }
  status.hidden=true;
 }catch(error){status.textContent=error.message;back.hidden=false;}
 window.addEventListener('pagehide',()=>{active=false;if(!liveSession)documents?.lock();});
}
