import {requestedBookingType,requestedCourseRoutine} from './student-start.js?v=141';
import {bookingProgramLabel} from './booking-program-labels.js?v=faq-programs-127';
import {initializeSlotRequest} from './slot-request.js?v=1';
import {showSubmissionSuccess} from './submission-success.js';
import {createBookingNotice} from './booking-notice.js?v=personalised-placement-1';
import {CLIENT_PROGRAMS,isWorkshopProgram} from './session-programs.js?v=duration-policy-1';
const bookableSessionPrograms=new Set(CLIENT_PROGRAMS.map(program=>program.title).filter(title=>!isWorkshopProgram(title)));
export function bookingClock(value){const [hour,minute]=String(value).split(':').map(Number);return (hour%12||12)+':'+String(minute).padStart(2,'0')+' '+(hour<12?'AM':'PM');}
const today=()=>{const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()),get=t=>p.find(x=>x.type===t).value;return get('year')+'-'+get('month')+'-'+get('day');};
export function initializeStudentBooking(doc){
 const root=doc.querySelector('#portal-calendar');if(!root)return{lock(){},open(){}};
 const win=doc.defaultView,endpoint=doc.querySelector('#client-sheet-connect').elements.endpoint.defaultValue;
 const el=(tag,value)=>{const n=doc.createElement(tag);n.textContent=value;return n;};
 let token='',kind='',month=today().slice(0,7),epoch=0,loadId=0,requestId=null,busy=false,sent=false,programs=[],programDurations={},paymentEmail='',selectedDay,openPending=null,refreshing=false,preferredRoutine=null;
 const accessKey='sb-calendar-access-v1:'+endpoint;
 let accessPending=null;
 const monthRequests=new Map();
 const readCache=key=>{try{const saved=JSON.parse(win.localStorage.getItem(key)||'null');return saved?.expires>Date.now()?saved:null;}catch{return null;}};
 const saveCache=(key,data,ttl)=>{try{win.localStorage.setItem(key,JSON.stringify({expires:Date.now()+ttl,data}));}catch{}};
 const clearAccess=()=>{try{win.localStorage.removeItem(accessKey);}catch{}};
 function calendarAccess(){
  const cached=readCache(accessKey)?.data;
  if(cached?.token&&Number(cached.registrationVersion)===1)return Promise.resolve(cached);
  accessPending ||= call('studentBookingLogin',{public:true}).then(data=>{
   if(Number(data.registrationVersion)!==1)throw Error('Your instructor needs to deploy the updated registration script first.');
   if(!data.token)throw Error('Calendar access could not be confirmed. Please try again.');
   saveCache(accessKey,data,7*60*60*1000);
   return data;
  }).finally(()=>{accessPending=null;});
  return accessPending;
 }
 const completeMonth=(data,month)=>data?.month===month&&Array.isArray(data.days)&&
  data.days.every(day=>Array.isArray(day.slots))&&typeof data.today==='string'&&typeof data.windowEnd==='string';
 function calendarMonth(accessToken,kind,month,course,{force=false}={}){
  const program=['session','workshop'].includes(kind)?course:'';
  const key='sb-calendar-month-v1:'+endpoint+':'+kind+':'+month+':'+program;
  if(!force){
   const data=readCache(key)?.data;
   if(completeMonth(data,month))return Promise.resolve(data);
  }
  if(!monthRequests.has(key)){
   const request=call('studentBookingCalendar',{token:accessToken,kind,month,program}).then(data=>{
    if(!completeMonth(data,month))throw Error('The calendar response was incomplete. Please try again.');
    saveCache(key,data,120000);
    return data;
   }).finally(()=>monthRequests.delete(key));
   monthRequests.set(key,request);
  }
  return monthRequests.get(key);
 }
 async function warm(){
  if(win.navigator.connection?.saveData||/^(?:slow-)?2g$/.test(win.navigator.connection?.effectiveType||''))return;
  const data=await calendarAccess();
  await calendarMonth(data.token,'session',today().slice(0,7),'');
 }
 function consumeRequestedCourse(){try{const linked=requestedCourseRoutine(win.location.search),chosen=win.sessionStorage.getItem('speak-boldly-booking-course')||linked.course,raw=win.sessionStorage.getItem('speak-boldly-booking-routine')||(linked.sessionsPerWeek?JSON.stringify(linked):'');if(chosen){preferredRoutine=null;if(programs.includes(chosen))courseChoice.value=chosen;}if(raw){const routine=JSON.parse(raw);if(routine?.course===courseChoice.value&&courseChoice.value==='General English — 8 sessions'&&[2,3].includes(routine.sessionsPerWeek))preferredRoutine=routine.sessionsPerWeek;}win.sessionStorage.removeItem('speak-boldly-booking-course');win.sessionStorage.removeItem('speak-boldly-booking-routine');}catch{} }
 function routineLabel(){return preferredRoutine===3?'Three times a week':preferredRoutine===2?'Twice a week':'';}

 const status=el('p','');status.className='booking-status';status.setAttribute('role','status');const retry=el('button','Try loading again');retry.type='button';retry.className='button light small';retry.hidden=true;retry.onclick=()=>{token='';return open();};
 const types=el('div','');types.className='booking-types';types.setAttribute('role','group');types.setAttribute('aria-label','What are you booking?');
 const courseLabel=el('label','Program'),courseChoice=el('select','');courseChoice.name='booking-course';courseLabel.className='booking-course-choice';courseLabel.hidden=true;courseLabel.append(courseChoice);courseChoice.onchange=()=>{const button=types.querySelector('[data-booking-type=session]');button.textContent=sessionTypeLabel();load();};
 const appointmentHeading=el('h3','Book your appointment');appointmentHeading.className='booking-start-title';
 const sessionTypeLabel=()=>courseChoice.value==='English Momentum'?'Session · 60 minutes':'Session · 60–90 minutes';
 const chosenCourseNote=el('p','');chosenCourseNote.className='booking-selected-course';chosenCourseNote.hidden=true;
 const content=el('div','');content.className='student-booking-content';content.hidden=true;
 const toolbar=el('div','');toolbar.className='booking-month-toolbar';
 const previous=el('button','‹'),heading=el('h4',''),next=el('button','›');
 for(const b of [previous,next]){b.type='button';b.className='button light small';}
 previous.disabled=next.disabled=true;previous.setAttribute('aria-label','Previous booking month');next.setAttribute('aria-label','Next booking month');toolbar.append(previous,heading,next);
 const weekdays=el('div',''),grid=el('div','');weekdays.className='booking-weekdays';grid.className='booking-month-grid';for(const d of ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'])weekdays.append(el('span',d));const legend=el('p','A dot marks days with available times. All times are in Cairo.');legend.className='booking-month-legend';const agenda=el('section','');agenda.className='booking-day-agenda';agenda.setAttribute('aria-label','Times for your selected date');content.append(toolbar,weekdays,grid,legend,agenda);
 for(const [id,label,duration]of [['session','Session','60–90'],['placement','Placement test',30]]){const b=el('button',label+' · '+duration+' minutes');b.type='button';b.className='button light';b.dataset.bookingType=id;b.setAttribute('aria-pressed','false');b.onclick=()=>chooseType(id);types.append(b);}
 const guidance=el('p','');guidance.className='booking-start-guidance';guidance.innerHTML='<strong>New to General English?</strong> Choose Placement test · 30 minutes. Complete <a href="/assessments/">both free online tests</a> before your appointment. <strong>Already enrolled?</strong> Choose Session. All times are in Cairo.';
 root.replaceChildren(appointmentHeading,guidance,types,courseLabel,chosenCourseNote,status,retry,content);
 const slotRequest=initializeSlotRequest(doc,{endpoint,today,getKind:()=>kind});const alternative=el('div','');alternative.className='detail-actions';alternative.append(el('p','Can’t find a time that works?'),slotRequest.button);root.append(alternative);
 const dialog=el('dialog','');dialog.id='booking-registration-dialog';dialog.className='action-popup booking-registration-dialog';dialog.setAttribute('aria-labelledby','booking-registration-title');
 const close=el('button','×');close.type='button';close.className='popup-close';close.setAttribute('aria-label','Close registration');
 const title=el('h2','Register your appointment');title.id='booking-registration-title';const summary=el('p',''),routineNote=el('p',''),form=el('form','');routineNote.className='booking-routine-note';routineNote.hidden=true;form.className='booking-registration-form';
 function field(label,tag,name){const wrapper=el('label',label),input=el(tag,'');input.name=name;input.required=true;wrapper.append(input);form.append(wrapper);return input;}
 const time=field('Start time · Cairo','select','time'),name=field('Name','input','name'),email=field('Email','input','email'),program=el('select',''),paid=field('Have you paid?','select','paid');
 program.name='program';program.hidden=true;program.required=false;
 name.autocomplete='name';name.maxLength=100;email.type='email';email.autocomplete='email';email.maxLength=254;
 for(const [v,l]of [['','Choose payment status'],['yes','Yes'],['no','No'],['not-required','Payment is not required']])paid.append(new win.Option(l,v));
 const payment=el('div',''),submit=el('button','Send registration request'),note=el('p','');note.setAttribute('role','status');payment.className='booking-payment-instructions';submit.type='submit';submit.className='button';form.append(payment,submit,note);dialog.append(close,title,summary,routineNote,form);doc.body.append(dialog);
 close.onclick=()=>{if(!busy)dialog.close();};dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});form.addEventListener('input',()=>{if(!busy&&!sent)requestId=null;});
 async function call(action,data={}){const controller=new AbortController(),timer=win.setTimeout(()=>controller.abort(),45000);try{const r=await win.fetch(endpoint,{method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action,token,...data}),signal:controller.signal}),result=await r.json();if(!r.ok||!result.ok)throw new Error(result.error||'We couldn’t load the calendar just now. Please try again.');return result;}catch(e){if(e.name==='AbortError')throw new Error('This is taking longer than usual. Please try again in a moment. Keep your details unchanged when retrying.');if(e instanceof TypeError)throw new Error("We couldn’t connect just now. Check your internet connection and try again.");throw e;}finally{win.clearTimeout(timer);}}
 function openDay(day,chosenSlot){
  if(busy)return;selectedDay=day;requestId=null;sent=false;form.reset();form.querySelectorAll('input,select,button').forEach(n=>n.disabled=false);note.textContent='';submit.textContent='Send registration request';time.replaceChildren(new win.Option('Choose a start time',''));
  for(const slot of day.slots.filter(s=>!['past','unavailable'].includes(s.status))){const option=new win.Option(bookingClock(slot.time)+'–'+bookingClock(slot.endTime)+(slot.status==='taken'?' · Taken':''),slot.time);option.disabled=slot.status!=='available';time.append(option);}
  time.value=chosenSlot.time;time.closest('label').hidden=true;program.replaceChildren(new win.Option('Choose a program',''));for(const item of programs.filter(item=>kind==='session'||item!=='Make-up / revision session'))program.append(new win.Option(bookingProgramLabel(item),item));program.value=courseChoice.value;program.disabled=true;paid.closest('label').hidden=kind==='trial';paid.required=kind!=='trial';if(kind==='trial')paid.value='not-required';
  title.textContent=kind==='session'?sessionTypeLabel():{placement:'Placement test · 30 minutes',trial:'Trial session · 60 minutes',workshop:'Workshop · 60 minutes'}[kind];summary.textContent=day.date+' · '+bookingClock(chosenSlot.time)+'–'+bookingClock(chosenSlot.endTime)+' Cairo time. Your instructor must accept your request before this time is reserved.';
  routineNote.hidden=kind!=='session'||!preferredRoutine;routineNote.textContent=preferredRoutine?'Preferred routine: '+routineLabel()+'. Agree your weekly plan with your coach; this request is for the selected appointment.':'';
  payment.replaceChildren(createBookingNotice(doc,kind));
  dialog.showModal();name.focus();
 }
 function showDay(day){
  selectedDay=day;grid.querySelectorAll('[data-date]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.date===day.date)));agenda.replaceChildren();
  const dateLabel=new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(day.date+'T12:00:00Z'));
  agenda.append(el('h4',dateLabel));const slots=day.slots.filter(slot=>['available','taken'].includes(slot.status));
  if(!slots.some(slot=>slot.status==='available'))agenda.append(el('p','No available times on this date. Choose another day or request a slot below.'));
  const times=el('div','');times.className='booking-time-list';
  for(const slot of slots){const button=el('button','');button.type='button';button.className='booking-time-choice';button.disabled=refreshing||slot.status!=='available'||!day.available;button.append(el('span',bookingClock(slot.time)),el('small',slot.status==='taken'?'Taken':bookingClock(slot.endTime)));button.setAttribute('aria-label',dateLabel+' · '+bookingClock(slot.time)+' to '+bookingClock(slot.endTime)+(slot.status==='taken'?' · Taken':''));button.onclick=()=>openDay(day,slot);times.append(button);}agenda.append(times);
 }
 function draw(data){
  if(!Array.isArray(data.days))throw Error('The calendar response was incomplete. Please try again.');
  month=data.month;grid.replaceChildren();const [y,m]=month.split('-').map(Number),offset=new Date(Date.UTC(y,m-1,1)).getUTCDay();heading.textContent=new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(y,m-1,1)));previous.disabled=month<=data.today.slice(0,7);next.disabled=month>=data.windowEnd.slice(0,7);
  for(let i=0;i<offset;i++){const blank=el('div','');blank.className='booking-date-blank';blank.setAttribute('aria-hidden','true');grid.append(blank);}
  for(const day of data.days){const available=day.slots.filter(slot=>slot.status==='available'),cell=el('button','');cell.type='button';cell.className='booking-date'+(available.length?' has-times':'');cell.dataset.date=day.date;cell.disabled=!day.available;cell.setAttribute('aria-pressed','false');cell.setAttribute('aria-label',new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(day.date+'T12:00:00Z'))+' · '+available.length+' available times');cell.append(el('span',String(Number(day.date.slice(-2)))));if(day.date===data.today)cell.setAttribute('aria-current','date');cell.onclick=()=>showDay(day);grid.append(cell);}
  const selected=data.days.find(day=>day.date===selectedDay?.date&&day.available)||data.days.find(day=>day.available&&day.slots.some(slot=>slot.status==='available'))||data.days.find(day=>day.available)||data.days[0];if(selected)showDay(selected);else agenda.replaceChildren(el('p','No dates are available this month.'));
 }

 function chooseType(value){
  if(!value||busy)return;
  kind=value;
  courseLabel.hidden=true;
  types.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.bookingType===kind)));
  return load();
 }
 async function load({force=false}={}){
  if(!kind||!token||busy)return;
  appointmentHeading.textContent=kind==='placement'?'Book your 30-minute placement':'Book your session';
  types.querySelector('[data-booking-type=session]').textContent=sessionTypeLabel();
  chosenCourseNote.hidden=kind!=='session'||!courseChoice.value;
  chosenCourseNote.textContent=courseChoice.value?bookingProgramLabel(courseChoice.value)+(preferredRoutine?' · '+routineLabel()+' · preferred routine':''):'';
  if(month<today().slice(0,7))month=today().slice(0,7);
  const current=epoch,version=++loadId;
  retry.hidden=true;
  refreshing=true;
  content.hidden=true;
  content.setAttribute('aria-busy','true');
  status.textContent='Loading available times…';
  try{
   const data=await calendarMonth(token,kind,month,courseChoice.value,{force});
   if(current!==epoch||version!==loadId)return;
   refreshing=false;
   draw(data);
   content.hidden=false;
   status.textContent='Book until '+new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(data.windowEnd+'T12:00:00Z'))+'. Your instructor confirms each request before the time is reserved.';
  }catch(error){
   if(current!==epoch||version!==loadId)return;
   refreshing=false;
   status.textContent=error.message;
   retry.hidden=false;
   if(/access expired/i.test(error.message)){token='';clearAccess();}
  }finally{
   if(current===epoch&&version===loadId)content.setAttribute('aria-busy','false');
  }
 }
 function takeRequestedType(){
  let stored='';
  try{stored=win.sessionStorage.getItem('speak-boldly-booking-type');win.sessionStorage.removeItem('speak-boldly-booking-type');}catch{}
  const requested=requestedBookingType({requested:root.dataset.requestedBookingType,stored,search:win.location.search});
  delete root.dataset.requestedBookingType;
  return requested;
 }
 async function openCalendar(){
  const current=epoch;
  status.textContent='Connecting to the calendar…';
  retry.hidden=true;
  types.querySelectorAll('button').forEach(button=>button.disabled=true);
  try{
   if(!token){
    const data=await calendarAccess();
    if(current!==epoch)return;
    token=data.token;
    programs=(data.programs||[]).filter(item=>bookableSessionPrograms.has(item));
    programDurations=data.programDurations||{};
    courseChoice.replaceChildren(new win.Option('',''));
    for(const item of programs)courseChoice.append(new win.Option(bookingProgramLabel(item),item));
    paymentEmail='billing@speakboldly.space';
   }
   consumeRequestedCourse();
   await chooseType(takeRequestedType()||kind||'session');
  }catch(error){
   if(current===epoch){status.textContent=error.message;retry.hidden=false;}
  }finally{
   if(current===epoch)types.querySelectorAll('button').forEach(button=>button.disabled=false);
  }
 }
 function open(){if(openPending)return openPending;const pending=openCalendar();openPending=pending;pending.finally(()=>{if(openPending===pending)openPending=null;});return pending;}
 function shift(n){if(busy)return;const [y,m]=month.split('-').map(Number);month=new Date(Date.UTC(y,m-1+n,1)).toISOString().slice(0,7);load();}
 previous.onclick=()=>shift(-1);next.onclick=()=>shift(1);
 form.onsubmit=async event=>{event.preventDefault();if(busy||sent||!selectedDay||!form.reportValidity())return;const current=epoch,payload={kind,date:selectedDay.date,time:time.value,name:name.value.trim(),email:email.value.trim(),program:['session','workshop'].includes(kind)?courseChoice.value:'',paid:kind==='trial'?'not-required':paid.value,requestId:requestId ||= win.crypto.randomUUID()};busy=true;close.disabled=true;form.querySelectorAll('input,select,button').forEach(n=>n.disabled=true);note.textContent='Sending registration request…';
  try{const result=await call('studentRegisterSlot',payload);if(current!==epoch)return;sent=true;submit.textContent='Request received';note.textContent='Request received. Awaiting instructor approval. This time is not reserved yet.'+(kind==='trial'?'':' Please send your payment screenshot to '+paymentEmail+'.');status.textContent='Your registration request is awaiting instructor approval.';if(['failed','delivery_unknown'].includes(result.notificationStatus))note.textContent+=' Your request is saved in the instructor dashboard; the notification email may be delayed.';showSubmissionSuccess(doc,{isCurrent:()=>current===epoch&&dialog.open,onReturn:()=>dialog.close()});}
  catch(e){if(current===epoch){note.textContent=e.message;form.querySelectorAll('input,select,button').forEach(n=>n.disabled=false);program.disabled=kind==='session';}}finally{if(current===epoch){busy=false;close.disabled=false;}}
 };
 const refreshVisible=force=>{if(!doc.hidden&&token&&!root.hidden&&!dialog.open)load({force});};doc.addEventListener('calendar-availability-changed',()=>refreshVisible(true));doc.addEventListener('visibilitychange',()=>refreshVisible(false));
 function lock(){slotRequest.lock();openPending=null;refreshing=false;retry.hidden=true;agenda.replaceChildren();epoch++;loadId++;token='';kind='';month=today().slice(0,7);preferredRoutine=null;requestId=null;selectedDay=null;busy=false;sent=false;form.reset();if(dialog.open)dialog.close();close.disabled=false;content.hidden=true;courseLabel.hidden=true;grid.replaceChildren();status.textContent='';note.textContent='';types.querySelectorAll('button').forEach(n=>n.setAttribute('aria-pressed','false'));}
 return{lock,open,warm};
}

