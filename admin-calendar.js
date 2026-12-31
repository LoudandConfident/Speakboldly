import {clientSessionProgress,nextPackageAppointment,sessionProgressLabel,sessionRoundLabel} from './client-session-progress.js?v=round-continuity-3';
import {beginActionProgress} from './action-progress.js';
import {isSessionNotesStorageEvent,sessionNotesSent,SESSION_NOTES_EVENT} from './session-notes-delivery.js';
import {openClientReportTab} from './report-tabs.js?v=calendar-notes-1';
import {sessionConfirmationFingerprint} from './teaching-metrics.js?v=41';
import {createCalendarLoader} from './calendar-loader.js?v=calendar-sync-114';
import {showSubmissionSuccess} from './submission-success.js';
import {bookingClock} from './student-booking.js?v=60-minute-sessions-1';
import {initializeCalendarSlotEditor} from './calendar-slot-editor.js?v=shared-sheet-connection-1';
import {removedPortalClientIds} from './requested-client-cleanup.js';
import {confirmClientEmail} from './client-email-confirmation.js?v=calendar-popup';
import {SESSION_MINUTES,SESSION_DURATION_LABEL,sessionProgramLabel,CLIENT_PROGRAMS,SESSION_PROGRAMS,INSTRUCTOR_APPOINTMENT_TYPES,isWorkshopProgram,calendarProgramForType,nextSessionNumber,suggestedSessionProgram} from './session-programs.js?v=60-minute-sessions-1';
import {clientSheetConnected,loadSheetSessions,saveSheetSession,cancelSheetSession,sheetLibraryRequest} from './client-sheet.js?v=shared-sheet-connection-1';
import {ownerConnected,request} from './exam-api.js';
import {openPopup} from './popups.js?v=same-tab-112';
const FREE_SESSION='Free session';
export const SESSION_DURATIONS=[30,60,75,90,120,150,180];
export const defaultSessionDuration=()=>SESSION_MINUTES;
const STORAGE_KEY='speak-boldly-admin-sessions-v1';
export function calendarSlots(date){
 const weekday=new Date(date+'T12:00:00Z').getUTCDay();
 if([2,3,4].includes(weekday))return[{time:'18:00',endTime:'19:00',label:'6–7pm'},{time:'19:30',endTime:'20:30',label:'7:30–8:30pm'}];
 if(weekday===6)return[{time:'10:00',endTime:'11:00',label:'10–11am'},{time:'11:30',endTime:'12:30',label:'11:30am–12:30pm'}];
 return[];
}
export function orderedCalendarSlots(date,appointments=[],availableSlots){
 const slots=new Map((availableSlots||calendarSlots(date)).map(slot=>[slot.time,slot.endTime?{...slot,label:bookingClock(slot.time)+'–'+bookingClock(slot.endTime)}:slot]));
 for(const item of appointments){if(item.date!==date||item.reminderStatus==='cancelled'||!item.time||slots.has(item.time))continue;const [hour,minute]=item.time.split(':').map(Number);slots.set(item.time,{time:item.time,label:(hour%12||12)+':'+String(minute).padStart(2,'0')+(hour<12?'am':'pm')});}
 return [...slots.values()].sort((a,b)=>a.time.localeCompare(b.time));
}
export function sessionInitials(name){const words=name.trim().split(/\s+/u).filter(Boolean);return words.map(w=>Array.from(w)[0]).join('').toLocaleUpperCase();}
export function validateSession(input){
 const name=String(input.name||'').trim(),date=String(input.date||''),number=Number(input.number);
 if(!name||name.length>100)throw new Error('Enter a name (up to 100 characters).');
 if(!Number.isInteger(number)||number<1||number>9999)throw new Error('Enter a session number from 1 to 9999.');
 const parsed=new Date(date+'T12:00:00Z');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==date||date<'1900-01-01'||date>'9999-12-31')throw new Error('Choose a valid session date.');
 const clientId=String(input.clientId||'');if(!clientId||clientId.length>100)throw new Error('Choose an existing client.');
 const time=String(input.time||'');if(time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw new Error('Choose a valid class time.');
 const program=String(input.program||'').trim(),level=String(input.level||'').trim();if(program&&program!=='Assessment'&&program!==FREE_SESSION&&!SESSION_PROGRAMS.some(item=>item.title===program))throw new Error('Choose a valid program.');if(level&&(!/^[1-9]\d{0,3}$/.test(level)&&!['Not assessed','A1','A2','B1','B2','C1','C2'].includes(level)))throw new Error('Choose a valid session level.');
 const duration=input.duration===undefined?undefined:Number(input.duration);if(duration!==undefined&&!SESSION_DURATIONS.includes(duration))throw new Error('Choose a session duration from 30 to 180 minutes.');
 return{name,date,number,clientId,...(duration===undefined?{}:{duration}),...(time?{time}:{}),...(program?{program}:{}),...(input.course?{course:String(input.course)}:{}),...(level?{level}:{})};
}
export function cairoToday(now=new Date()){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const get=t=>parts.find(p=>p.type===t).value;return get('year')+'-'+get('month')+'-'+get('day');
}
export function usualSession(sessions,clientId,date,program=''){
 const compare=(a,b)=>(b.date+b.time).localeCompare(a.date+a.time);
 const prior=sessions.filter(session=>session.clientId===clientId&&session.date<date&&session.time&&session.reminderStatus!=='cancelled');
 const regular=prior.filter(session=>!['Assessment','Trial session',FREE_SESSION].includes(session.program));
 const previous=program==='Assessment'||program==='Trial session'?prior.filter(session=>session.program===program):regular;
 return previous.sort(compare)[0]||null;
}
export function initializeAdminCalendar(doc,isUnlocked,getClients,openClient,onRefresh,{dashboardMode=false}={}){
 const root=doc.querySelector('#admin-calendar');if(!root)return;
 const calendarPanel=root.closest('details');
 if(dashboardMode&&calendarPanel){root.classList.add('calendar-dashboard-controller');calendarPanel.replaceWith(root);}
 if(!dashboardMode)calendarPanel?.addEventListener('toggle',()=>{if(!calendarPanel.open||!isUnlocked())return;calendarView='month';viewSelect.value='month';selected=cairoToday();month=selected.slice(0,7);dayDialog.close();render();void load();});
 const form=root.querySelector('form'),grid=root.querySelector('.calendar-grid'),status=root.querySelector('[role=status]'),heading=root.querySelector('#calendar-month');
 if(dashboardMode)status.classList.add('calendar-dashboard-action-status');
 const chooser=form.elements.clientId,numberInput=form.elements.number,numberLabel=numberInput.closest('label');
 const typeLabel=doc.createElement('label');typeLabel.textContent='Appointment type';const type=doc.createElement('select');type.name='appointmentType';type.required=true;for(const item of INSTRUCTOR_APPOINTMENT_TYPES)type.append(new doc.defaultView.Option(item.title,item.id));typeLabel.append(type);chooser.closest('label').after(typeLabel);
 const programLabel=doc.createElement('label');programLabel.textContent='Program';const program=doc.createElement('select');program.name='program';program.required=true;programLabel.append(program);typeLabel.after(programLabel);
 const levelLabel=doc.createElement('label');levelLabel.textContent='Level for this session';const level=doc.createElement('select');level.name='level';level.required=true;for(const item of ['Not assessed',...Array.from({length:12},(_,i)=>String(i+1)),'A1','A2','B1','B2','C1','C2'])level.append(new doc.defaultView.Option(/^\d+$/.test(item)?'Level '+item:item,item));levelLabel.append(level);programLabel.after(levelLabel);
 const freeLabel=doc.createElement('label');
 const freeSession=doc.createElement('input');
 freeSession.type='checkbox';
 freeSession.name='freeSession';
 freeLabel.append(freeSession,doc.createTextNode('Grant a free session and email the client'));
 const roundLabel=doc.createElement('label');
 const newRound=doc.createElement('input');
 newRound.type='checkbox';
 newRound.name='newRound';
 roundLabel.append(newRound,doc.createTextNode('First session of a new round and email the client'));
 numberLabel.after(roundLabel,freeLabel);
 freeSession.addEventListener('change',()=>{if(freeSession.checked)newRound.checked=false;updateType();});
 newRound.addEventListener('change',()=>{if(newRound.checked)freeSession.checked=false;updateType();});
 function isFreeAppointment(){return freeSession.checked||editingSession?.program===FREE_SESSION;}
 function selectedProgram(){return editingSession?.program===FREE_SESSION?editingSession.course:editingSession?.program==='Trial session'?'Trial session':type.value==='assessment'?'Assessment':program.value;}
 const numberHint=doc.createElement('p');numberHint.className='demo-note calendar-round-progress';
 numberHint.hidden=true;numberHint.setAttribute('aria-live','polite');numberLabel.after(numberHint);
 function updateNumberHint(){
  numberHint.hidden=true;
  const client=getClients().find(item=>item.id===chooser.value),value=selectedProgram();
  if(!client||!value||isFreeAppointment())return;
  const plan=nextPackageAppointment(client,sessions,{program:value,date:form.elements.date.value,time:form.elements.time.value});
  if(!plan)return;
  const number=Number(numberInput.value);
  if(!Number.isInteger(number)||number<1)return;
  numberHint.hidden=false;
  numberHint.textContent=number>plan.target?'Round complete · book Session 1 of the new round.':
   sessionRoundLabel({...plan,reenrollments:plan.reenrollments+(newRound.checked&&plan.number>1?1:0)},number);
 }
 function suggestNumber(){
  if(isFreeAppointment()||!chooser.value||!selectedProgram()){updateNumberHint();return;}
  if(editingSession){updateNumberHint();return;}
  const client=getClients().find(item=>item.id===chooser.value),value=selectedProgram(),history=client?.enrollmentHistory||[];
  const next=nextPackageAppointment(client,sessions,{program:value,date:form.elements.date.value,time:form.elements.time.value});
  numberInput.value=newRound.checked?1:(next?.number??nextSessionNumber(sessions,chooser.value,value,level.value,
   history.some(h=>h.reason==='advanced'||String(h.id).startsWith('advanced-')),{date:form.elements.date.value,history}));
  updateNumberHint();
 }
 numberInput.addEventListener('input',updateNumberHint);


 function updateType(preferredProgram=program.value){
  const hasProgram=type.value!=='assessment',workshop=type.value==='workshop';
  program.replaceChildren(new doc.defaultView.Option('Choose a program',''));
  for(const item of CLIENT_PROGRAMS.filter(item=>isWorkshopProgram(item.title)===workshop))program.append(new doc.defaultView.Option(sessionProgramLabel(item.title),item.title));
  const savedProgram=editingSession?.program;
  if(savedProgram&&!CLIENT_PROGRAMS.some(item=>item.title===savedProgram)&&SESSION_PROGRAMS.some(item=>item.title===savedProgram))program.append(new doc.defaultView.Option(sessionProgramLabel(savedProgram),savedProgram));
  program.value=preferredProgram;programLabel.hidden=!hasProgram;program.disabled=!hasProgram;program.required=hasProgram;
  const allowFree=!editingSession&&type.value!=='assessment'&&clientSheetConnected();
  for(const [label,checkbox] of [[roundLabel,newRound],[freeLabel,freeSession]]){
   label.hidden=!allowFree;label.classList.toggle('calendar-new-round',allowFree);checkbox.disabled=!allowFree;
   if(!allowFree)checkbox.checked=false;
  }
  numberLabel.hidden=isFreeAppointment();numberInput.disabled=numberLabel.hidden;
  numberInput.readOnly=newRound.checked||editingSession?.newRound===true;
  if(!editingSession)form.querySelector('[type=submit]').textContent=freeSession.checked?'Add free session and send email':newRound.checked?'Add first session and send email':'Add session';
  suggestNumber();
 }
 type.addEventListener('change',()=>updateType());
 chooser.addEventListener('change',()=>{freeSession.checked=false;newRound.checked=false;const client=getClients().find(item=>item.id===chooser.value);const suggested=suggestedSessionProgram(client)||'';type.value=isWorkshopProgram(suggested)?'workshop':'session';updateType(suggested==='Trial session'?'':suggested);level.value=/^[1-9]\d{0,3}$/.test(client?.level||'')||['A1','A2','B1','B2','C1','C2'].includes(client?.level)?client.level:'Not assessed';if(client?.level&&!level.value){level.append(new doc.defaultView.Option('Level '+client.level,client.level));level.value=client.level;}suggestNumber();prefillUsualTime();});program.addEventListener('change',()=>{updateType();prefillUsualTime();});level.addEventListener('change',()=>{suggestNumber();prefillUsualTime();});
 const weekdays=root.querySelector('.calendar-weekdays'),viewport=doc.createElement('div'),hint=doc.createElement('p');
 viewport.className='calendar-viewport';viewport.tabIndex=0;viewport.setAttribute('role','region');viewport.setAttribute('aria-label','Monthly calendar. Open a day to see all appointments and available slots.');
 hint.className='calendar-scroll-hint';hint.textContent='Choose a day to manage appointments or send a confirmation.';
 const availabilityNote=doc.createElement('p');availabilityNote.className='calendar-availability-note';availabilityNote.textContent='Dimmed days are closed to new bookings. Existing appointments stay saved.';grid.parentNode.insertBefore(availabilityNote,weekdays||grid);grid.parentNode.insertBefore(hint,weekdays||grid);grid.parentNode.insertBefore(viewport,weekdays||grid);if(weekdays)viewport.append(weekdays);viewport.append(grid);
 function populateClients(includeInactive=''){const previous=includeInactive||chooser.value;chooser.replaceChildren();const placeholder=doc.createElement('option');placeholder.value='';placeholder.textContent='Choose a client';chooser.append(placeholder);for(const client of getClients().filter(c=>c.active!==false||c.id===includeInactive)){const option=doc.createElement('option');option.value=client.id;option.textContent=client.name+' — '+client.level+(client.active===false?' · Inactive':'');chooser.append(option);}chooser.value=previous;root.querySelector('.calendar-no-clients').hidden=getClients().length>0;}
 let blockedDates=new Set(),availabilityReady=false,availabilitySaving=false,sharedSlots={},slotRevisions={};const slotEditor=initializeCalendarSlotEditor(doc,isUnlocked,()=>load(true));
 let editingSession=null;
 const editHelp=doc.createElement('p');editHelp.className='demo-note';editHelp.hidden=true;editHelp.setAttribute('role','status');form.querySelector('[type=submit]').before(editHelp);
 function resetSessionEdit(){timeHint.hidden=true;cancelEdit.hidden=true;editingSession=null;freeSession.checked=false;newRound.checked=false;editHelp.hidden=true;editHelp.textContent='';chooser.disabled=false;typeLabel.hidden=false;form.querySelector('[type=submit]').textContent='Add session';form.querySelector('[type=submit]').disabled=false;root.querySelector('#calendar-session-title').textContent='Schedule a class';updateType();}
 root.querySelector('#calendar-session-dialog').addEventListener('close',resetSessionEdit);
 const cancelEdit=doc.createElement('button');cancelEdit.type='button';cancelEdit.className='button light small calendar-edit-cancel';cancelEdit.textContent='Cancel this appointment';cancelEdit.hidden=true;editHelp.after(cancelEdit);
 cancelEdit.onclick=async()=>{if(!isUnlocked()||!editingSession||form.dataset.saving)return;const item={...editingSession},name=getClients().find(c=>c.id===item.clientId)?.name||item.name||'this learner';if(!await confirmClientEmail(doc,'Cancel '+appointmentLabel(item).toLowerCase()+' for '+name+' on '+item.date+' at '+item.time+'?',{title:'Cancel appointment',ariaLabel:'Confirm appointment cancellation'})||!isUnlocked())return;cancelEdit.disabled=true;loadEpoch++;sessionLoader.invalidate();try{if(clientSheetConnected())await cancelSheetSession(item.id);else if(ownerConnected())await request('admin/classes/'+item.id+'/cancel',{role:'admin',method:'POST',data:{}});else{sessions=sessions.map(s=>s.id===item.id?{...s,reminderStatus:'cancelled'}:s);doc.defaultView.localStorage.setItem(STORAGE_KEY,JSON.stringify(sessions));}root.querySelector('#calendar-session-dialog').close();await load(true);doc.dispatchEvent(new doc.defaultView.Event('instructor-data-changed'));}catch(error){editHelp.hidden=false;editHelp.textContent=error.message;}finally{cancelEdit.disabled=false;}};
 let sessionEditingReady=false;let sessions=[],selected=cairoToday(),month=selected.slice(0,7),storageReadable=true,calendarView='month';
 let timeManuallyEdited=false;
 const timeHint=doc.createElement('p');
 timeHint.className='demo-note calendar-time-suggestion';
 timeHint.hidden=true;
 form.elements.time.closest('label').after(timeHint);
 form.elements.time.addEventListener('input',()=>{timeManuallyEdited=true;timeHint.hidden=true;});
 function prefillUsualTime(){
  if(editingSession||timeManuallyEdited)return;
  const previous=chooser.value&&usualSession(sessions,chooser.value,form.elements.date.value,selectedProgram());
  form.elements.time.value=previous?.time||'';
  timeHint.hidden=!previous;
  timeHint.textContent=previous?'Suggested from the session on '+previous.date+' at '+bookingClock(previous.time)+' Cairo time.':'';
 }
 form.elements.date.addEventListener('change',()=>{suggestNumber();prefillUsualTime();});
 const isClosed=date=>date>=cairoToday()&&blockedDates.has(date);
 const viewLabel=doc.createElement('label');viewLabel.textContent='Choose view';const viewSelect=doc.createElement('select');viewSelect.id='instructor-calendar-view';for(const value of ['month','week','day'])viewSelect.append(new doc.defaultView.Option(value[0].toUpperCase()+value.slice(1),value));viewLabel.append(viewSelect);root.querySelector('.calendar-toolbar').append(viewLabel);
 function visibleDates(){if(calendarView==='month'){const [y,m]=month.split('-').map(Number);return Array.from({length:new Date(Date.UTC(y,m,0)).getUTCDate()},(_,i)=>month+'-'+String(i+1).padStart(2,'0'));}const start=new Date(selected+'T12:00:00Z');if(calendarView==='week')start.setUTCDate(start.getUTCDate()-start.getUTCDay());return Array.from({length:calendarView==='week'?7:1},(_,i)=>{const day=new Date(start);day.setUTCDate(day.getUTCDate()+i);return day.toISOString().slice(0,10);});}
 const slotLoaders=new Map(),slotErrors=new Set();
 async function fetchVisibleSlots({force=false}={}){if(!clientSheetConnected())return;return Promise.all([...new Set(visibleDates().map(d=>d.slice(0,7)))].map(slotMonth=>{
  if(!slotLoaders.has(slotMonth))slotLoaders.set(slotMonth,createCalendarLoader({read:()=>sheetLibraryRequest('calendarSlots',{month:slotMonth}),isActive:()=>isUnlocked()&&clientSheetConnected(),freshFor:60000,apply:result=>{
   for(const date of Object.keys(sharedSlots))if(date.startsWith(slotMonth))delete sharedSlots[date];for(const date of Object.keys(slotRevisions))if(date.startsWith(slotMonth))delete slotRevisions[date];
   Object.assign(sharedSlots,result.days);Object.assign(slotRevisions,result.revisions);slotErrors.delete(slotMonth);resetRetry();render();
  },onError:error=>{if(!visibleDates().some(date=>date.startsWith(slotMonth)))return;slotErrors.add(slotMonth);status.textContent='Available times could not update. '+error.message;scheduleRetry();}}));
  return slotLoaders.get(slotMonth).refresh({force});
 }));}
 viewSelect.onchange=async()=>{calendarView=viewSelect.value;render();try{await fetchVisibleSlots();render();}catch(error){status.textContent=error.message;}};doc.addEventListener('instructor-calendar-view',event=>{if(!isUnlocked()||!['month','week','day'].includes(event.detail))return;viewSelect.value=event.detail;viewSelect.onchange();});
 const invalidationKey='sb-calendar-confirmation-changes-v1';let invalidations={};try{invalidations=JSON.parse(doc.defaultView.localStorage.getItem(invalidationKey)||'{}');}catch{}
 function persistInvalidations(){try{doc.defaultView.localStorage.setItem(invalidationKey,JSON.stringify(invalidations));}catch{}}
 function markConfirmationChanged(item){invalidations[item.id]={signature:sessionConfirmationFingerprint(item),changedAt:Date.now()};persistInvalidations();confirmationState.set(item.id,{status:'not_sent',message:'Not sent · appointment changed',checkedAt:Date.now()});}
 const toolbar=root.querySelector('.calendar-toolbar');const quickAdd=doc.createElement('button');quickAdd.type='button';quickAdd.className='button small calendar-quick-add';quickAdd.textContent='Add session';quickAdd.onclick=()=>{if(!isUnlocked())return;grid.querySelector('[data-date="'+selected+'"] .calendar-add')?.click();};toolbar.append(quickAdd);const pickerLabel=doc.createElement('label');pickerLabel.className='calendar-jump-label';pickerLabel.textContent='Go to date';const picker=doc.createElement('input');picker.type='date';picker.value=selected;picker.setAttribute('aria-label','Go to calendar date');pickerLabel.append(picker);toolbar.append(pickerLabel);picker.onchange=async()=>{if(!isUnlocked()||!/^\d{4}-\d{2}-\d{2}$/.test(picker.value))return;if(selected===picker.value&&dayDialog.open&&dayDialog.dataset.date===selected)return;selected=picker.value;month=selected.slice(0,7);form.elements.date.value=selected;render();grid.querySelector('[data-date="'+selected+'"] .calendar-view-day')?.click();try{await fetchVisibleSlots();render();}catch(error){status.textContent=error.message;}};picker.oninput=picker.onchange;
 const viewButtons=doc.createElement('div');viewButtons.className='calendar-view-switch';viewButtons.setAttribute('role','group');viewButtons.setAttribute('aria-label','Calendar view');for(const value of ['month','week','day']){const button=doc.createElement('button');button.type='button';button.textContent=value[0].toUpperCase()+value.slice(1);button.dataset.calendarView=value;button.className='button light small';button.onclick=()=>{viewSelect.value=value;viewSelect.onchange();};viewButtons.append(button);}viewLabel.hidden=true;toolbar.append(viewButtons);
 const refresh=doc.createElement('button');refresh.type='button';refresh.className='button light small calendar-refresh';refresh.textContent='Refresh';refresh.title='Refresh calendar';refresh.onclick=async()=>{if(!isUnlocked())return;refresh.disabled=true;try{await load({background:true,forTotals:true,force:true});}catch(error){status.textContent=error.message;}finally{refresh.disabled=false;}};toolbar.append(refresh);
 const legend=doc.createElement('div');legend.className='instructor-calendar-legend';for(const [key,text]of [['available','Available'],['booked','Booked'],['closed','Closed']]){const entry=doc.createElement('span');entry.dataset.legend=key;entry.textContent=text;legend.append(entry);}const options=doc.createElement('details');options.className='calendar-options';const optionsSummary=doc.createElement('summary');optionsSummary.textContent='Calendar options';const tools=doc.createElement('div');tools.className='calendar-tools-body';options.append(optionsSummary,tools);tools.append(viewButtons,refresh,legend);toolbar.after(options);
 const dateString=(year,m,day)=>String(year).padStart(4,'0')+'-'+String(m+1).padStart(2,'0')+'-'+String(day).padStart(2,'0');
 const dayDialog=doc.createElement('dialog');dayDialog.id='instructor-day-dialog';dayDialog.className='action-popup instructor-day-dialog';dayDialog.setAttribute('aria-labelledby','instructor-day-title');root.append(dayDialog);
 function showDay(date,agenda,items){dayDialog.dataset.date=date;const close=doc.createElement('button');close.type='button';close.className='popup-close';close.textContent='×';close.setAttribute('aria-label','Close day appointments');close.onclick=()=>dayDialog.close();const title=doc.createElement('h2');title.id='instructor-day-title';title.textContent=new Intl.DateTimeFormat('en',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));const note=doc.createElement('p');note.textContent=items.length+' appointment'+(items.length===1?'':'s')+' · Cairo time';const add=doc.createElement('button');add.type='button';add.className='button small';add.textContent='Add appointment';add.disabled=isClosed(date);add.onclick=()=>grid.querySelector('[data-date="'+date+'"] .calendar-add')?.click();dayDialog.replaceChildren(close,title,note,add,agenda);if(!dayDialog.open)openPopup(dayDialog);}
 const appointmentKind=item=>item.program==='Assessment'?'PT':item.program==='Trial session'?'Trial':item.program===FREE_SESSION?'Free session':/workshop/i.test(item.program||'')?'Workshop':'Session';
 const appointmentLabel=item=>appointmentKind(item)+(item.program===FREE_SESSION?'':' #'+item.number);
 const confirmationState=new Map();
 async function confirmationRequestId(item){
  if(item.program!==FREE_SESSION&&!item.newRound)return win.crypto.randomUUID();
  const details=new TextEncoder().encode(item.id+'|'+sessionConfirmationFingerprint(item)+'|'+(item.course||''));
  const bytes=new Uint8Array(await win.crypto.subtle.digest('SHA-256',details));
  return (item.newRound?'round-':'free-')+Array.from(bytes,byte=>byte.toString(16).padStart(2,'0')).join('');
 }
 let notebookReadiness;
 function appendAppointment(cell,button,item,name){
  const row=doc.createElement('div');row.className='calendar-appointment';row.append(button);
  const client=getClients().find(c=>c.id===item.clientId);const details=doc.createElement('span');details.className='calendar-appointment-course';details.textContent=[item.program===FREE_SESSION?FREE_SESSION:item.course||item.program||client?.program,item.level?'Level '+item.level:'',(item.duration||defaultSessionDuration(item.program))+' min',sessionRoundLabel(clientSessionProgress(client,sessions,{appointment:item}))].filter(Boolean).join(' · ');row.append(details);
  if(client&&Number.isInteger(Number(item.number))&&Number(item.number)>0){
   const notes=doc.createElement('button');
   notes.type='button';notes.className='button light small calendar-notes';
   notes.disabled=sessionNotesSent(doc.defaultView,item);
   notes.textContent=notes.disabled?'Session notes sent':'Session notes';
   notes.setAttribute('aria-label',notes.textContent+' for '+name+', '+appointmentLabel(item));
   if(notes.disabled)notes.style.opacity='.55';
   notes.onclick=()=>{
    if(!isUnlocked()||sessionNotesSent(doc.defaultView,item))return;
    try{
     const endpoint=doc.querySelector('#client-sheet-connect').elements.endpoint.defaultValue;
     openClientReportTab(doc.defaultView,'notes',client,endpoint,item);
    }catch(error){
     notesStatus.hidden=false;notesStatus.textContent=error.message;
    }
   };
   const notesStatus=doc.createElement('span');notesStatus.hidden=true;notesStatus.setAttribute('role','status');
   row.append(notes,notesStatus);
   if(item.id){
    const shared=doc.createElement('button');
    shared.type='button';shared.className='button light small';shared.textContent='Live lesson notes';
    shared.setAttribute('aria-label','Live lesson notes for '+name+', '+appointmentLabel(item));
    shared.onclick=async()=>{
     if(!isUnlocked())return;
     try{const {openPortalSessionNotebook}=await import('./session-notebook-portal.js?v=live-notes-2');
      if(isUnlocked())openPortalSessionNotebook(doc,{role:'coach',clientId:client.id,sessionId:item.id});
     }catch(error){notesStatus.hidden=false;notesStatus.textContent=error.message;}
    };
    shared.hidden=true;
    if(clientSheetConnected()){
     if(!notebookReadiness)notebookReadiness=sheetLibraryRequest('sessionNotebookStatus',{}).then(result=>result.version===2).catch(()=>false);
     void notebookReadiness.then(ready=>{shared.hidden=!ready;if(!ready)notebookReadiness=null;});
    }
    row.append(shared);
   }
  }
  if(item.id&&client){const send=doc.createElement('button');send.type='button';send.className='button light small calendar-send-confirmation';send.textContent='Send confirmation';send.setAttribute('aria-label','Send confirmation to '+name+' for '+appointmentLabel(item).toLowerCase()+' on '+item.date);const local=confirmationState.get(item.id),persisted=item.confirmation||(item.reminderStatus==='sent'?{status:'sent'}:null),changed=invalidations[item.id],stale=changed&&changed.signature===sessionConfirmationFingerprint(item)&&!(Date.parse(persisted?.sentAt||'')>changed.changedAt);let sent=stale?{status:'not_sent',message:'Not sent · appointment changed',checkedAt:Date.now()}:persisted&&(!local||Number(persisted.checkedAt)>Number(local.checkedAt||0))?persisted:local;if(sent?.status==='needs_update')sent={...sent,status:'not_sent',message:'Not sent · appointment changed'};if(sent)confirmationState.set(item.id,sent);send.disabled=!clientSheetConnected()||!item.time||item.date<cairoToday()||['sent','sending','delivery_unknown'].includes(sent?.status);if(sent?.status==='sent')send.textContent='Confirmation sent';const note=doc.createElement('span');note.className='calendar-confirmation-status';note.setAttribute('role','status');if(!sent)send.textContent='Send confirmation';note.textContent=sent?.status==='sent'?'Sent to '+(sent.recipient||client.email)+(sent.sentAt?' · '+new Date(sent.sentAt).toLocaleString('en-GB',{timeZone:'Africa/Cairo'}):''):sent?.message||'Not sent';send.onclick=async()=>{if(!isUnlocked()||confirmationState.get(item.id)?.status==='sending')return;send.disabled=true;let finishProgress=()=>{};try{const approved=await confirmClientEmail(doc,'Send '+(item.program===FREE_SESSION?'free-session':'class')+' confirmation to '+client.name+' ('+client.email+')?',{details:{Program:item.course||item.program||client.program||'Session',Appointment:item.program||'Session',Level:item.level||client.level,...(item.program===FREE_SESSION?{}:{Session:item.number}),Date:item.date,Time:bookingClock(item.time)+' · Cairo',Duration:SESSION_DURATION_LABEL}});if(!approved||!isUnlocked())return;const requestId=confirmationState.get(item.id)?.requestId||await confirmationRequestId(item);confirmationState.set(item.id,{requestId,status:'sending',checkedAt:Date.now()});note.textContent='Sending confirmation…';finishProgress=beginActionProgress(doc,'Sending the confirmation…');const result=await sheetLibraryRequest('sendClientEmail',{clientId:client.id,kind:'confirmation',requestId,sessionId:item.id,calendarSession:true});if(!isUnlocked())return;if(result.status!=='sent')throw new Error('Delivery is not confirmed. Check Sent Mail before retrying.');delete invalidations[item.id];persistInvalidations();item.confirmation={status:'sent',recipient:result.recipient,sentAt:result.sentAt||new Date().toISOString(),checkedAt:Date.now()};const message='Sent to '+result.recipient;confirmationState.set(item.id,{requestId,status:'sent',message,recipient:result.recipient,sentAt:result.sentAt||new Date().toISOString(),checkedAt:Date.now()});note.textContent=message;send.textContent='Confirmation sent';finishProgress();if(result.status==='sent')showSubmissionSuccess(doc,{message:'Confirmation sent',isCurrent:isUnlocked,onReturn:()=>{if(dayDialog.open)dayDialog.close();}});}catch(error){const previous=confirmationState.get(item.id)||{};confirmationState.set(item.id,{...previous,status:/uncertain|already being sent|check Sent Mail/i.test(error.message)?'delivery_unknown':'error',message:error.message,checkedAt:Date.now()});note.textContent=error.message;}finally{finishProgress();send.disabled=['sent','sending','delivery_unknown'].includes(confirmationState.get(item.id)?.status);}};const actions=doc.createElement('details');actions.className='calendar-session-more';const label=doc.createElement('summary');label.textContent='Confirmation';label.setAttribute('aria-label','Confirmation options for '+name+' · '+appointmentLabel(item));actions.append(label,send);row.append(note,actions);}
 
  if(item.id){const edit=doc.createElement('button');edit.type='button';edit.className='button light small calendar-edit';edit.textContent='Edit';edit.setAttribute('aria-label','Edit '+name+' · '+appointmentLabel(item));edit.onclick=()=>{if(!isUnlocked())return;dayDialog.close();populateClients();editingSession={...item};cancelEdit.hidden=false;freeSession.checked=false;chooser.value=item.clientId;chooser.disabled=true;type.value=item.program==='Assessment'?'assessment':isWorkshopProgram(item.program===FREE_SESSION?item.course:item.program)?'workshop':'session';updateType(item.program===FREE_SESSION?item.course:item.program);program.value=item.program===FREE_SESSION?(item.course||''):item.program;if(item.program===FREE_SESSION){program.disabled=true;program.required=false;programLabel.hidden=!item.course;}level.value=item.level||'Not assessed';form.elements.date.value=item.date;form.elements.time.value=item.time;form.elements.number.value=item.number;typeLabel.hidden=true;root.querySelector('#calendar-session-title').textContent='Edit '+appointmentLabel(item).toLowerCase();form.querySelector('[type=submit]').textContent='Save session changes';form.querySelector('[type=submit]').disabled=clientSheetConnected()&&!sessionEditingReady;editHelp.hidden=false;editHelp.textContent=clientSheetConnected()&&!sessionEditingReady?'Saving edits needs the Clients Apps Script Calendar Editing update. Your existing appointment is kept until saving is enabled.':'Save changes to this appointment.';if(clientSheetConnected()&&!sessionEditingReady){const help=doc.createElement('a');help.href='https://github.com/LoudandConfident/Speakboldly/blob/main/google-sheets/clients/CALENDAR-EDITING-UPDATE.md';help.target='_blank';help.rel='noopener noreferrer';help.textContent=' Open calendar update instructions.';editHelp.append(help);}status.textContent='';openPopup(root.querySelector('#calendar-session-dialog'));};row.append(edit);}
  cell.append(row);
 }
 let publishedSessions;
 function render(requestedDay){
  if(!dashboardMode||publishedSessions!==sessions){
   publishedSessions=sessions;
   doc.dispatchEvent(new doc.defaultView.CustomEvent('calendar-sessions-updated',{detail:sessions}));
  }
  const activeDay=requestedDay||(dayDialog.open?dayDialog.dataset.date:'');
  if(dashboardMode&&!activeDay)return;
  root.dataset.calendarView=calendarView;
  picker.value=selected;for(const button of viewButtons.children)button.setAttribute('aria-pressed',String(button.dataset.calendarView===calendarView));root.dataset.calendarView=calendarView;
  const [year,m]=month.split('-').map(Number);heading.textContent=new Intl.DateTimeFormat('en',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(month+'-01T12:00:00Z'));grid.replaceChildren();
  const dates=dashboardMode?[activeDay]:visibleDates(),offset=!dashboardMode&&calendarView==='month'?new Date(Date.UTC(year,m-1,1)).getUTCDay():0;grid.style.gridTemplateColumns=calendarView==='day'?'minmax(0,1fr)':'repeat(7,minmax(0,1fr))';if(weekdays)weekdays.hidden=calendarView==='day';viewport.setAttribute('aria-label',calendarView+' calendar');root.querySelector('#calendar-previous').setAttribute('aria-label','Previous '+calendarView);root.querySelector('#calendar-next').setAttribute('aria-label','Next '+calendarView);if(calendarView!=='month')heading.textContent=dates[0]+(calendarView==='week'?' – '+dates.at(-1):'');
  for(let i=0;i<offset;i++){const blank=doc.createElement('div');blank.className='calendar-blank';blank.setAttribute('aria-hidden','true');grid.append(blank);}
  const today=cairoToday();
  const roundLabelFor=(client,item)=>{
   const progress=clientSessionProgress(client,sessions,{today,appointment:item});
   return progress?' · '+sessionRoundLabel(progress)+' · '+sessionProgressLabel(progress):'';
  };
  for(const date of dates){const day=Number(date.slice(-2));
   const agenda=doc.createElement('div');agenda.className='instructor-day-agenda';const cell=doc.createElement('div');cell.className='calendar-day';cell.dataset.date=date;if(selected===date)cell.classList.add('calendar-selected');const blocked=isClosed(date);if(blocked)cell.classList.add('calendar-day-blocked');
   const header=doc.createElement('div');header.className='calendar-day-header';
   const number=doc.createElement('span');number.className='calendar-day-number';number.setAttribute('aria-label','Open appointments on '+date);number.textContent=day;if(date===today)number.setAttribute('aria-current','date');
   const add=doc.createElement('button');add.type='button';add.className='calendar-add';add.textContent='+';add.setAttribute('aria-label','Add session on '+date);add.disabled=blocked;header.append(number,add);cell.append(header);const availability=doc.createElement('button');availability.type='button';availability.className='calendar-day-toggle';availability.textContent=blocked?'Undim':'Dim';availability.setAttribute('aria-label',(blocked?'Undim ':'Dim ')+date);availability.setAttribute('aria-pressed',String(blocked));availability.disabled=date<today||!clientSheetConnected()||!availabilityReady||availabilitySaving;availability.title=!clientSheetConnected()?'Connect your Clients sheet to change shared availability.':!availabilityReady?'Deploy the updated Apps Script to activate day availability.':blocked?'Make this date available':'Close new bookings on this date';availability.onclick=async()=>{if(!isUnlocked()||availabilitySaving||form.dataset.saving)return;sessionLoader.invalidate();const current=++loadEpoch;availabilitySaving=true;render();status.textContent='Saving day availability…';try{const result=await sheetLibraryRequest('saveCalendarDay',{date,available:blocked});if(!isUnlocked()||current!==loadEpoch)return;blockedDates=new Set(result.blockedDates);status.textContent=date+' is now '+(blocked?'available':'dimmed')+'. Existing appointments stay saved.';doc.dispatchEvent(new doc.defaultView.Event('calendar-availability-changed'));}catch(error){if(current===loadEpoch)status.textContent=error.message;}finally{if(current===loadEpoch){availabilitySaving=false;render();}}};const daySettings=doc.createElement('details');daySettings.className='calendar-day-settings';const daySettingsLabel=doc.createElement('summary');daySettingsLabel.textContent='Day settings';daySettings.append(daySettingsLabel,availability);agenda.append(daySettings);const editSlots=doc.createElement('button');editSlots.type='button';editSlots.className='calendar-day-toggle';editSlots.textContent='Slots';editSlots.setAttribute('aria-label','Edit available slots on '+date);editSlots.disabled=date<today||!clientSheetConnected()||!slotRevisions[date];editSlots.onclick=()=>slotEditor.open(date,sharedSlots[date]||calendarSlots(date),slotRevisions[date]);daySettings.append(editSlots);
   const items=sessions.filter(s=>s.date===date&&s.reminderStatus!=='cancelled');
   for(const slot of orderedCalendarSlots(date,items,sharedSlots[date])){
    const bookings=items.filter(item=>item.time===slot.time);
    if(bookings.length){for(const item of bookings){const client=getClients().find(c=>c.id===item.clientId),name=client?.name||item.name,button=doc.createElement('button');button.type='button';button.className='calendar-slot calendar-slot-booked';button.textContent=bookingClock(item.time)+' · '+name+' · '+appointmentLabel(item);button.title=appointmentLabel(item)+roundLabelFor(client,item)+' — '+(item.duration||defaultSessionDuration(item.program))+' minutes — '+(item.program||'Program not recorded')+' — '+(item.level?'Level '+item.level:'Level not recorded');button.setAttribute('aria-label','Open '+name+' client information, '+appointmentLabel(item).toLowerCase()+' on '+date+' at '+slot.label+' Cairo time');button.onclick=()=>{if(isUnlocked()&&client){dayDialog.close();openClient(client.id);}};appendAppointment(agenda,button,item,name);}continue;}
    const button=doc.createElement('button');button.type='button';button.className='calendar-slot';button.disabled=blocked||slot.enabled===false;button.textContent=slot.label;button.classList.toggle('calendar-slot-dimmed',slot.enabled===false);button.setAttribute('aria-label','Add session on '+date+' at '+slot.label+' Cairo time');
    button.onclick=()=>{if(!isUnlocked())return;selected=date;form.elements.date.value=date;form.elements.time.value=slot.time;timeManuallyEdited=true;timeHint.hidden=true;populateClients();render();dayDialog.close();openPopup(root.querySelector('#calendar-session-dialog'));chooser.focus();};agenda.append(button);
   }
   for(const item of items){const client=getClients().find(c=>c.id===item.clientId),name=client?.name||item.name;const badge=doc.createElement('button');badge.type='button';badge.className='calendar-session';badge.textContent=name+' · '+appointmentLabel(item);badge.title=name+' — '+(item.program||'Program not recorded')+' — '+(item.level?'Level '+item.level:'Level not recorded')+ ' — '+appointmentLabel(item)+(item.time?' — '+item.time+' Cairo time':'')+(item.reminderStatus?' — Email status: '+item.reminderStatus:'');badge.setAttribute('aria-label','Open '+name+' client information, '+appointmentLabel(item).toLowerCase());badge.onclick=()=>{if(isUnlocked()&&client){dayDialog.close();openClient(client.id);}};if(!item.time)appendAppointment(agenda,badge,item,name);}
   const ordered=[...items].sort((a,b)=>(a.time||'99:99').localeCompare(b.time||'99:99'));
   for(const item of ordered.slice(0,4)){const client=getClients().find(c=>c.id===item.clientId),preview=doc.createElement('span');preview.className='calendar-compact-entry';preview.textContent=(item.time?bookingClock(item.time)+' · ':'')+(client?.name||item.name||'Client')+' · '+appointmentLabel(item);preview.title=preview.textContent+roundLabelFor(client,item);const clock=doc.createElement('span'),who=doc.createElement('span');clock.textContent=item.time?bookingClock(item.time):'No time';who.textContent=(client?.name||item.name||'Client')+(item.program===FREE_SESSION?' · '+FREE_SESSION:' #'+item.number);preview.replaceChildren(clock,who);cell.append(preview);}
   const view=doc.createElement('button');view.type='button';view.className='calendar-view-day';view.textContent=items.length>4?'+'+(items.length-4)+' more':items.length?'View day':'Open';view.dataset.mobileLabel=items.length?String(items.length)+(items.length===1?' class':' classes'):'Open';view.setAttribute('aria-label','View appointments and slots on '+date);view.onclick=()=>{if(isUnlocked())showDay(date,agenda,items);};cell.append(view);cell.tabIndex=0;cell.setAttribute('role','button');cell.setAttribute('aria-label',date+' · '+items.length+' session'+(items.length===1?'':'s'));cell.onclick=event=>{if(!event.target.closest('button'))view.click();};cell.onkeydown=event=>{if(event.target===cell&&['Enter',' '].includes(event.key)){event.preventDefault();view.click();}};if(items.length>4){const count=doc.createElement('span');count.className='calendar-count';count.textContent='+'+(items.length-4)+' more';cell.append(count);}if(requestedDay===date||(dayDialog.open&&dayDialog.dataset.date===date))showDay(date,agenda,items);
   add.onclick=()=>{if(!isUnlocked()||blocked)return;selected=date;form.elements.date.value=date;form.elements.time.value='';timeManuallyEdited=false;populateClients();prefillUsualTime();render();dayDialog.close();openPopup(root.querySelector('#calendar-session-dialog'));chooser.focus();};grid.append(cell);
  }
 }
 let loadEpoch=0,needsSync=false,hasSharedData=false,legacyMigrated=false,legacyPending=false,sessionError=false,retryTimer=null,retryAttempt=0;
 const win=doc.defaultView;
 function resetRetry(){if(sessionError||slotErrors.size)return;win.clearTimeout(retryTimer);retryTimer=null;retryAttempt=0;}
 function scheduleRetry(){if(retryTimer||!isUnlocked()||doc.hidden)return;retryTimer=win.setTimeout(()=>{retryTimer=null;void load({background:true,forTotals:true,force:true});},Math.min(5000*2**retryAttempt++,30000));}
 function localSessions(){const records=[];let invalid=false;try{const data=JSON.parse(win.localStorage.getItem(STORAGE_KEY)||'[]');if(!Array.isArray(data))throw Error();for(const item of data){try{records.push(validateSession(item));}catch{invalid=true;}}}catch{invalid=true;}return{records,invalid};}
 const sessionLoader=createCalendarLoader({
  isActive:isUnlocked,
  read:async()=>{if(clientSheetConnected())return loadSheetSessions();if(ownerConnected())return{...await request('admin/classes',{role:'admin'}),private:true};const local=localSessions();return{classes:local.records,local:true,invalid:local.invalid};},
  apply:response=>{
   if(!Array.isArray(response.classes))throw Error('The calendar response was incomplete. Please try again.');
   const removed=removedPortalClientIds(win.localStorage);
   sessions=response.classes.filter(item=>!removed.has(item.clientId));
   if(!response.local&&!response.private){blockedDates=new Set(response.blockedDates||[]);availabilityReady=response.calendarAvailabilityReady===true;sessionEditingReady=response.sessionEditingReady===true;}
   storageReadable=!response.invalid;hasSharedData=!response.local;sessionError=false;resetRetry();
   if(!root.querySelector('#calendar-session-dialog').open)populateClients();render();
   doc.dispatchEvent(new win.CustomEvent('instructor-calendar-sync',{detail:true}));
   if(!dashboardMode||response.local)status.textContent=response.local?(response.invalid?'Saved browser sessions could not all be read. Connect your sheet to view shared appointments.':'Calendar is on this device only. Connect the Clients sheet to sync appointments.'):slotErrors.size?'Sessions updated. Available times will retry automatically.':'Calendar is up to date. Open a day to manage your sessions.';
  },
  onError:error=>{sessionError=true;status.textContent='Calendar could not sync. '+error.message+' It will retry automatically.';if(!hasSharedData){sessions=localSessions().records;storageReadable=false;render();}doc.dispatchEvent(new win.CustomEvent('instructor-calendar-sync',{detail:false}));scheduleRetry();}
 });
 async function migrateBrowserSessions(){
  if(legacyMigrated||legacyPending||!clientSheetConnected()||root.querySelector('#calendar-session-dialog').open)return;
  const local=localSessions(),missing=local.records.filter(item=>item.time&&!sessions.some(saved=>saved.clientId===item.clientId&&saved.number===item.number&&saved.date===item.date&&saved.time===item.time));
  if(!missing.length){legacyMigrated=true;return;}legacyPending=true;const current=loadEpoch;let failed=0;
  try{sessionLoader.invalidate();for(const record of missing){if(!isUnlocked()||current!==loadEpoch)return;try{await saveSheetSession(record,undefined,{importPast:true,allowOverlap:true});}catch{failed++;}}if(!isUnlocked()||current!==loadEpoch)return;legacyMigrated=failed===0;await sessionLoader.refresh({force:true});if(failed)status.textContent=failed+' saved browser appointment(s) could not sync. Your shared sessions are still shown.';}finally{legacyPending=false;}
 }
 async function load(options={}){
  const settings=typeof options==='boolean'?{background:options}:options;
  if(!isUnlocked()||(!dashboardMode&&calendarPanel&&!calendarPanel.open&&!settings.forTotals))return false;
  if(availabilitySaving||form.dataset.saving||(settings.background&&root.querySelector('#calendar-session-dialog').open)){needsSync=true;return false;}
  needsSync=false;if(!root.querySelector('#calendar-session-dialog').open)populateClients();render();
  if((dashboardMode?dayDialog.open:calendarPanel?.open)&&clientSheetConnected())void fetchVisibleSlots({force:settings.force===true});
  const success=await sessionLoader.refresh({force:settings.force===true});
  if(success&&!settings.background&&calendarPanel?.open)await migrateBrowserSessions();return success;
 }
 function invalidateCalendar(){sessionLoader.invalidate();for(const loader of slotLoaders.values())loader.invalidate();needsSync=true;if(isUnlocked())win.setTimeout(()=>{if(isUnlocked())void load({background:true,forTotals:true});},0);}
 doc.addEventListener(SESSION_NOTES_EVENT,event=>{
  const {clientId,sessionId}=event.detail;
  sessions=sessions.map(item=>item.id===sessionId&&item.clientId===clientId?{...item,notesSent:true}:item);
  if(isUnlocked())render();
 });
 win.addEventListener('storage',event=>{if(isUnlocked()&&isSessionNotesStorageEvent(event))render();});
 doc.addEventListener('instructor-data-changed',invalidateCalendar);
 doc.addEventListener('calendar-availability-changed',invalidateCalendar);
 doc.addEventListener('client-sheet-configured',()=>{hasSharedData=false;legacyMigrated=false;invalidateCalendar();});
 root.querySelector('#calendar-session-dialog').addEventListener('close',()=>{if(needsSync)win.setTimeout(()=>{if(isUnlocked())void load({background:true,forTotals:true,force:true});},0);});
 doc.addEventListener('portal-sign-out',()=>dayDialog.close());
 const poll=()=>{if(isUnlocked()&&!doc.hidden&&(dashboardMode||calendarPanel?.open)&&(clientSheetConnected()||ownerConnected()))void load({background:true,forTotals:true});};
 let pollTimer=win.setInterval(poll,30000);
 win.addEventListener('focus',poll);win.addEventListener('online',()=>{if(isUnlocked()&&!doc.hidden)void load({background:true,forTotals:true,force:true});});
 doc.addEventListener('visibilitychange',()=>{if(!doc.hidden)poll();});doc.addEventListener('speak-boldly-app-resume',poll);
 win.addEventListener('pagehide',()=>{win.clearInterval(pollTimer);win.clearTimeout(retryTimer);retryTimer=null;});
 win.addEventListener('pageshow',()=>{win.clearInterval(pollTimer);pollTimer=win.setInterval(poll,30000);poll();});
 async function shift(step){if(!isUnlocked())return;const [year,m]=month.split('-').map(Number),date=calendarView==='month'?new Date(Date.UTC(year,m-1+step,1)):new Date(selected+'T12:00:00Z');if(calendarView!=='month')date.setUTCDate(date.getUTCDate()+step*(calendarView==='week'?7:1));if(date.getUTCFullYear()<1900||date.getUTCFullYear()>9999)return;selected=date.toISOString().slice(0,10);month=selected.slice(0,7);const requested=month;render();if(clientSheetConnected()){try{await fetchVisibleSlots();if(month!==requested||!isUnlocked())return;}catch(error){status.textContent=error.message;}}render();}
 root.querySelector('#calendar-previous').onclick=()=>shift(-1);root.querySelector('#calendar-next').onclick=()=>shift(1);
 root.querySelector('#calendar-today').onclick=()=>{if(!isUnlocked())return;selected=cairoToday();month=selected.slice(0,7);form.elements.date.value=selected;render();fetchVisibleSlots().then(render).catch(error=>status.textContent=error.message);};
 form.onsubmit=async event=>{event.preventDefault();if(!isUnlocked()||form.dataset.saving||!form.reportValidity())return;if(!storageReadable){status.textContent='Browser storage is unavailable or contains unreadable records. Existing sessions have been kept.';return;}
  form.dataset.saving='true';const submit=form.querySelector('[type=submit]');if(submit)submit.disabled=true;status.textContent='Saving session…';
  const finishProgress=beginActionProgress(doc,'Saving the session…');
  let successMessage='Session added';
  try{loadEpoch++;sessionLoader.invalidate();const input=Object.fromEntries(new doc.defaultView.FormData(form)),client=getClients().find(c=>c.id===(editingSession?.clientId||input.clientId));if(!client)throw new Error('Choose an existing client.');
   const grantFreeSession=!editingSession&&input.freeSession==='on';
   const startNewRound=!editingSession&&input.newRound==='on';
   if(startNewRound&&grantFreeSession)throw Error('Choose one session email option.');
   if(!editingSession&&client.active===false&&!startNewRound)throw Error('Book the first session of a new round or reactivate this client.');
   const sendOnSave=grantFreeSession||startNewRound;
   const appointmentProgram=editingSession?.program===FREE_SESSION?FREE_SESSION:editingSession?.program==='Trial session'?'Trial session':calendarProgramForType(input.appointmentType,input.program);
   const packagePlan=nextPackageAppointment(client,sessions,{program:appointmentProgram,date:input.date,time:input.time});
   if(!editingSession&&!grantFreeSession&&!startNewRound&&packagePlan&&Number(input.number)>packagePlan.target)throw Error('This round is complete. Book Session 1 of the new round.');
   // The sheet uses a positive reference for every appointment. Free references are separate from paid round numbers.
   const priorFree=grantFreeSession?sessions.find(item=>item.clientId===client.id&&item.program===FREE_SESSION&&item.date===input.date&&item.time===input.time&&item.reminderStatus!=='cancelled'):null;
   if(priorFree&&(priorFree.course!==appointmentProgram||String(priorFree.level)!==input.level))throw Error('A free session is already saved for this client at this time. Edit that appointment first to change its details.');
   const freeReference=grantFreeSession?(priorFree?.number??sessions.reduce((highest,item)=>item.clientId===client.id&&item.program===FREE_SESSION?Math.max(highest,Number(item.number)||0):highest,0)+1):undefined;
   const nowTime=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());
   const today=cairoToday();
   const isPast=input.date<today||(input.date===today&&input.time<nowTime);
   const savedDuration=Number(editingSession?.duration);
   const duration=isPast&&Date.parse(editingSession?.startsAt)<=Date.now()&&SESSION_DURATIONS.includes(savedDuration)?savedDuration:SESSION_MINUTES;
   const record=validateSession({...input,clientId:client.id,duration,program:grantFreeSession?FREE_SESSION:appointmentProgram,course:grantFreeSession?appointmentProgram:editingSession?.program===FREE_SESSION?editingSession.course:'',number:grantFreeSession?freeReference:editingSession?.program===FREE_SESSION?editingSession.number:startNewRound?1:input.number,name:client.name});if(startNewRound)record.newRound=true;if(!record.time)throw new Error('Choose a class time.');
   if(editingSession){const previous={...editingSession};if(clientSheetConnected()){if(!sessionEditingReady)throw new Error('Update the Clients Apps Script to save calendar edits.');const response=await sheetLibraryRequest('editSession',{sessionId:previous.id,session:record,expectedSession:previous,allowOverlap:true});if(!isUnlocked())return;sessions=response.classes;}else if(ownerConnected())throw new Error('Connect the Clients sheet to edit shared sessions.');else{sessions=sessions.map(item=>item.id===previous.id?{...item,...record,id:previous.id}:item);doc.defaultView.localStorage.setItem(STORAGE_KEY,JSON.stringify(sessions));}if(sessionConfirmationFingerprint(previous)!==sessionConfirmationFingerprint({...previous,...record}))markConfirmationChanged({...previous,...record,id:previous.id});selected=record.date;month=record.date.slice(0,7);render();status.textContent=appointmentLabel(record)+' updated.';doc.dispatchEvent(new doc.defaultView.Event('instructor-data-changed'));root.querySelector('#calendar-session-dialog').close();finishProgress();showSubmissionSuccess(doc,{message:'Session updated',isCurrent:isUnlocked});return;}
   if(sendOnSave&&isPast)throw new Error('Choose a future date and time to email the client about this session.');
   if(sendOnSave&&(!clientSheetConnected()||!client.email))throw new Error('Connect the Clients sheet and check the client email before saving and sending.');
   if(clientSheetConnected()){
    const response=await saveSheetSession(record,undefined,{importPast:isPast,allowOverlap:true});
    if(!isUnlocked())return;
    const removed=removedPortalClientIds(doc.defaultView.localStorage);
    sessions=response.classes.filter(item=>!removed.has(item.clientId));selected=record.date;month=record.date.slice(0,7);form.reset();updateType();form.elements.date.value=selected;render();
    if(sendOnSave){
     const saved=sessions.find(item=>item.clientId===record.clientId&&item.program===record.program&&item.number===record.number&&item.date===record.date&&item.time===record.time&&item.reminderStatus!=='cancelled');
     const savedLabel=grantFreeSession?'Free session saved.':'First session of the new round saved.';
     status.textContent=savedLabel+' Sending the client’s confirmation…';
     try{
      if(!saved?.id||(startNewRound&&!saved.newRound))throw new Error('The calendar did not confirm the appointment type.');
      if(grantFreeSession&&(saved.course!==record.course||String(saved.level)!==record.level))throw Error('The saved course or level differs from this booking. Check the appointment before sending.');
      const requestId=await confirmationRequestId(saved);
      const result=await sheetLibraryRequest('sendClientEmail',{clientId:client.id,kind:'confirmation',requestId,sessionId:saved.id,calendarSession:true});
      if(!isUnlocked())return;
      if(result.status!=='sent')throw new Error('Delivery could not be confirmed. Check EmailLog before retrying.');
      const confirmation={requestId,status:'sent',recipient:result.recipient,sentAt:result.sentAt||new Date().toISOString(),checkedAt:Date.now()};
      saved.confirmation=confirmation;confirmationState.set(saved.id,confirmation);
      status.textContent=savedLabel+' Confirmation sent to '+result.recipient+'.';successMessage='Session added. Confirmation sent.';
     }catch(error){if(!isUnlocked())return;status.textContent=savedLabel+' Email not confirmed. '+error.message;successMessage='Session added. Email delivery unconfirmed.';}
    }else status.textContent='Session '+record.number+' saved to your sheet for '+record.date+' at '+record.time+' Cairo time. '+(isPast?'Past session recorded. Hours will be recalculated; no confirmation was sent.':'Send the confirmation from this client’s Actions button.');
   }
   else if(ownerConnected()){const response=await request('admin/classes',{role:'admin',method:'POST',data:record});if(!isUnlocked())return;await load();status.textContent='Session '+record.number+' saved for '+record.date+' at '+record.time+' Cairo time. '+'Confirmations are sent only when you authorize sending.';}
   else{const updated=[...sessions,record];doc.defaultView.localStorage.setItem(STORAGE_KEY,JSON.stringify(updated));sessions=updated;selected=record.date;month=record.date.slice(0,7);form.reset();updateType();form.elements.date.value=selected;render();status.textContent=sessionInitials(record.name)+' #'+record.number+' saved in this browser. Send class confirmations manually from Actions after connecting your Clients sheet.';}}

  catch(error){status.textContent=error.message;editHelp.textContent=error.message;editHelp.hidden=false;return;}
  finally{finishProgress();delete form.dataset.saving;if(submit)submit.disabled=Boolean(editingSession&&clientSheetConnected()&&!sessionEditingReady);}
  doc.dispatchEvent(new doc.defaultView.Event('instructor-data-changed'));
  root.querySelector('#calendar-session-dialog')?.close();
  showSubmissionSuccess(doc,{message:successMessage,isCurrent:isUnlocked});
 };
 updateType();
 function openDay(date){
  if(!isUnlocked()||!/^\d{4}-\d{2}-\d{2}$/.test(date))return;
  selected=date;month=date.slice(0,7);calendarView='day';viewSelect.value='day';
  render(date);void fetchVisibleSlots();
  if(!legacyMigrated)void migrateBrowserSessions();
 }
 function openNewRound(clientId){
  const client=getClients().find(item=>item.id===clientId);
  if(!isUnlocked()||!clientSheetConnected()||!client)return false;
  const dialog=root.querySelector('#calendar-session-dialog');
  if(dialog.open)return false;
  resetSessionEdit();populateClients(clientId);
  form.elements.date.value=cairoToday();
  form.elements.time.value='';timeManuallyEdited=false;
  chooser.value=clientId;
  chooser.dispatchEvent(new doc.defaultView.Event('change'));
  newRound.checked=true;
  updateType();
  openPopup(dialog);
  form.elements.date.focus();
  return true;
 }
 return{load,openDay,openNewRound,getSessions:()=>sessions.map(item=>({...item})),refreshClients:populateClients,refresh(background=false){if(clientSheetConnected()||ownerConnected())return load({background,forTotals:true});populateClients();render();return Promise.resolve(true);},lock(){confirmationState.clear();loadEpoch++;sessionLoader.clear();for(const loader of slotLoaders.values())loader.clear();slotLoaders.clear();slotErrors.clear();win.clearTimeout(retryTimer);retryTimer=null;retryAttempt=0;needsSync=false;hasSharedData=false;legacyMigrated=false;sessionError=false;sessions=[];blockedDates.clear();sharedSlots={};slotRevisions={};availabilityReady=false;availabilitySaving=false;grid.replaceChildren();heading.textContent='';form.reset();updateType();status.textContent='';const dialog=root.querySelector('#calendar-session-dialog');if(dialog?.open)dialog.close();}};
}

