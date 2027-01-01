import {sheetLibraryRequest} from './client-sheet.js?v=shared-sheet-connection-1';

export async function openLiveSessionEditor(doc,client,appointment,editor){
 const win=doc.defaultView;
 const fields={clientId:client.id,sessionId:appointment.id};
 const request=(action,contents={},options)=>sheetLibraryRequest('sessionNotebookCoach'+action,{...fields,...contents},undefined,options);
 const readiness=await sheetLibraryRequest('sessionNotebookStatus');
 const enhanced=readiness.version>=3;
 editor.setLiveCapabilities(enhanced);
 const {session}=await request('Open');
 let revision=session.coach.revision,timer,pending,dirty=false,closing=false,closed=false;
 const status=editor.liveStatus;
 editor.open(client,{appointment,liveNote:session.coach});
 status.textContent=enhanced?'Live · Available to the learner':'Live · Title and chapter fields are available after the SessionNotebook update.';

 function save(action,options){
  const {notes,rich,chapter,title}=editor.liveSnapshot();
  const snapshot=enhanced?{notes,rich,chapter,title}:{notes};
  dirty=false;
  return request(action,{revision,reminder:session.coach.reminder||'',color:session.coach.color||'honey',...snapshot},options).then(result=>{
   revision=result.session.coach.revision;
   status.textContent=action==='Close'?'Saved':'Live · Saved';
  }).catch(error=>{dirty=true;status.textContent=error.message;throw error;});
 }
 function autosave(){
  if(!dirty||pending||closing||closed)return;
  pending=save('Save').catch(()=>{}).finally(()=>{
   pending=null;
   if(dirty&&!closing&&!closed&&status.textContent==='Live · Saved')autosave();
  });
 }
 function changed(){
  dirty=true;status.textContent='Saving…';
  win.clearTimeout(timer);timer=win.setTimeout(autosave,700);
 }
 editor.liveForm.addEventListener('input',changed);
 const warn=event=>{if(dirty||pending){event.preventDefault();event.returnValue='';}};
 win.addEventListener('beforeunload',warn);
 win.addEventListener('pagehide',()=>{
  if(!closed&&!closing&&!pending)void save('Close',{keepalive:true}).catch(()=>{});
 },{once:true});
 const returnLink=doc.querySelector('#report-tab-return');
 async function close(){
  if(closing||closed)return;
  closing=true;editor.liveForm.inert=true;
  win.clearTimeout(timer);status.textContent='Saving session notes…';
  try{
   await pending;
   await save('Close');
   closed=true;
   win.removeEventListener('beforeunload',warn);
   win.setTimeout(()=>win.location.replace(returnLink.href),250);
   win.close();
  }catch{
   editor.liveForm.inert=false;
  }finally{closing=false;}
 }
 returnLink.addEventListener('click',event=>{event.preventDefault();void close();});
 editor.closeLiveButton.onclick=()=>void close();
}
