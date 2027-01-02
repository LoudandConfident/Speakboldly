import {createDashboardNotifications} from './dashboard-notifications.js';
import {clientSessionProgress,sessionProgressLabel} from './client-session-progress.js?v=round-continuity-3';
import {initializeRoundFinance} from './instructor-round-finance.js?v=round-continuity-3';
import {cairoToday} from './admin-calendar.js?v=session-analysis-2';
import {clockText12} from './platform-time.js';
import {loadFrenchDay} from './french-practice.js?v=fr-365-v2';
import {initializeInstructorExpenses} from './instructor-expenses.js';
import {initializeMonthlyPasswords} from './instructor-monthly-passwords.js';

const money=new Intl.NumberFormat('en',{maximumFractionDigits:2});
const monthTitle=new Intl.DateTimeFormat('en',{month:'long',year:'numeric',timeZone:'UTC'});
const fullDate=new Intl.DateTimeFormat('en',{dateStyle:'full',timeZone:'UTC'});
const weekdays=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

export function calendarClientColors(names){
 const hueCount=24,lightness=[92,85,78,71];
 const paletteSize=hueCount*lightness.length;
 const variants=Math.max(15,Math.ceil(names.size/paletteSize));
 const capacity=paletteSize*variants;
 const hueAt=slot=>(slot%hueCount)*15+Math.floor(slot/paletteSize)*15/variants;
 const used=new Set(),byFirstName=new Map(),colors=new Map();
 for(const key of [...names.keys()].sort()){
  let hash=2166136261;
  for(const character of String(key))hash=Math.imul(hash^character.codePointAt(0),16777619);
  const firstName=String(names.get(key)||'').trim().toLowerCase().split(/\s+/,1)[0];
  const neighbours=byFirstName.get(firstName)||[];
  const preferred=(hash>>>0)%capacity;
  let slot,available;
  // Clients with the same first name need clearly separated hues, even when hashes differ.
  for(let offset=0;offset<capacity;offset++){
   const candidate=(preferred+offset)%capacity;
   if(used.has(candidate))continue;
   available??=candidate;
   const hue=hueAt(candidate);
   if(neighbours.every(other=>Math.min(Math.abs(hue-other),360-Math.abs(hue-other))>=60)){
    slot=candidate;
    break;
   }
  }
  slot??=available;
  used.add(slot);
  const hue=hueAt(slot),light=lightness[Math.floor(slot/hueCount)%lightness.length];
  if(firstName)byFirstName.set(firstName,[...neighbours,hue]);
  colors.set(key,{background:`hsl(${hue} 65% ${light}%)`,accent:`hsl(${hue} 58% 36%)`});
 }
 return colors;
}

export function initializeInstructorDashboard(doc,{isUnlocked,getClients,openClient,openDay,refreshCalendar,saveClientPaidAmount}){
 const host=doc.querySelector('#admin-overview');
 const win=doc.defaultView;
 const fetcher=win.fetch.bind(win);
 const css=doc.createElement('link');
 css.rel='stylesheet';css.href=new URL('./instructor-dashboard.css?v=round-continuity-3',import.meta.url).href;
 doc.head.append(css);
 const el=(tag,text,cls)=>{const node=doc.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node;};
 const button=(label,action,cls='button light small')=>{
  const node=el('button',label,cls);node.type='button';node.onclick=action;return node;
 };
 const localDate=value=>new Date(value+'T12:00:00Z');
 const tools=el('div',null,'instructor-dashboard-sections');
 const schedule=el('section',null,'instructor-dashboard-panel'),daily=el('section',null,'instructor-dashboard-panel');
 const tablist=el('div',null,'instructor-dashboard-tabs');
 tablist.setAttribute('role','tablist');tablist.setAttribute('aria-label','Instructor dashboard');
 const tabs=[['schedule','Calendar & tools',schedule],['daily','Daily overview',daily]].map(([key,label,panel],index)=>{
  const control=button(label,()=>select(index),'instructor-dashboard-tab');
  control.id='instructor-tab-'+key;control.setAttribute('role','tab');control.setAttribute('aria-controls','instructor-panel-'+key);
  panel.id='instructor-panel-'+key;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',control.id);panel.tabIndex=0;
  tablist.append(control);
  return {control,panel};
 });
 function select(index,focus=false){
  tabs.forEach(({control,panel},position)=>{
   const active=index===position;
   control.setAttribute('aria-selected',String(active));
   control.tabIndex=active?0:-1;
   panel.hidden=!active;
  });
  if(focus)tabs[index].control.focus();
  if(index===1&&isUnlocked()){updateDaily();updatePayments();}
 }
 tablist.onkeydown=event=>{
  const current=tabs.findIndex(tab=>tab.control===event.target);
  if(current<0)return;
  const next={ArrowLeft:1-current,ArrowRight:1-current,Home:0,End:1}[event.key];
  if(next===undefined)return;
  event.preventDefault();select(next,true);
 };
 tools.append(...host.childNodes);
 const toolCards=doc.querySelector('#admin-dashboard .instructor-tool-cards');
 if(toolCards)tools.append(toolCards);
 const notifications=createDashboardNotifications(doc,'instructor',renderNotifications);
 host.append(notifications.button,tablist,schedule,daily);
 doc.addEventListener('instructor-show-tools',()=>select(0));

 let today=cairoToday(),month=today.slice(0,7),sessions=[],calendarReady=false,revenueReady=false,lessonDay='';
 let colors=new Map();
 const clientKey=item=>item.clientId||item.clientName||item.name||'Client';
 function assignColors(){
  const names=new Map(sessions.map(item=>[clientKey(item),item.clientName||item.name||'']));
  for(const client of getClients())names.set(client.id||client.name||'Client',client.name);
  colors=calendarClientColors(names);
 }
 function colorClient(node,item){
  const color=colors.get(clientKey(item));
  if(color){node.style.setProperty('--client-background',color.background);node.style.setProperty('--client-accent',color.accent);}
  return node;
 }
 const monthCard=el('section',null,'instructor-dashboard-card instructor-dashboard-calendar');
 monthCard.id='instructor-month-calendar';
 const title=el('h3');title.id='instructor-month-title';title.setAttribute('aria-live','polite');
 const previous=button('‹',()=>shift(-1)),next=button('›',()=>shift(1)),thisMonth=button('This month',()=>{month=cairoToday().slice(0,7);drawMonth();});
 previous.setAttribute('aria-label','Previous month');next.setAttribute('aria-label','Next month');
 const monthActions=el('div',null,'instructor-month-actions');monthActions.append(previous,thisMonth,next);
 const monthHeader=el('div',null,'instructor-month-header');monthHeader.append(title,monthActions);
 const calendar=el('table',null,'instructor-month-table');calendar.setAttribute('aria-labelledby',title.id);
 const header=calendar.createTHead().insertRow();
 for(const day of weekdays){const cell=el('th',day);cell.scope='col';header.append(cell);}
 const monthBody=calendar.createTBody();
 const calendarStatus=el('p','','instructor-month-status');calendarStatus.setAttribute('role','status');
 const caption=el('p','Choose a date to manage appointments.','instructor-month-caption');
 const retry=button('Retry calendar',()=>{retry.hidden=true;calendarStatus.textContent='';void refreshCalendar();});
 retry.hidden=true;
 const controller=doc.querySelector('#admin-calendar.calendar-dashboard-controller');
 monthCard.append(monthHeader,caption,calendar,calendarStatus,retry);
 if(controller)monthCard.append(controller);
 const passwords=initializeMonthlyPasswords(doc,isUnlocked);
 const shortcuts=el('div',null,'instructor-dashboard-shortcuts');
 shortcuts.append(passwords.button);
 schedule.append(shortcuts,monthCard,tools);
 host.append(passwords.dialog);

 function shift(step){
  const [year,number]=month.split('-').map(Number);
  const date=new Date(Date.UTC(year,number-1+step,1));
  if(date.getUTCFullYear()<1900||date.getUTCFullYear()>9999)return;
  month=date.toISOString().slice(0,7);drawMonth();
 }
 function scheduled(matches){
  const names=new Map(getClients().map(client=>[client.id,client.name]));
  return sessions.filter(item=>typeof item.date==='string'&&matches(item.date)&&item.reminderStatus!=='cancelled'&&item.status!=='cancelled')
   .map(item=>({...item,clientName:names.get(item.clientId)||item.name||'Client'}))
   .sort((a,b)=>(a.time||'99:99').localeCompare(b.time||'99:99'));
 }
 function drawMonth(){
  const first=localDate(month+'-01'),[year,number]=month.split('-').map(Number);
  const offset=first.getUTCDay(),count=new Date(Date.UTC(year,number,0)).getUTCDate();
  title.textContent=monthTitle.format(first);
  thisMonth.disabled=month===today.slice(0,7);
  const appointments=new Map(),clientsById=new Map(getClients().map(client=>[client.id,client]));
  for(const item of scheduled(date=>date.startsWith(month+'-'))){
   if(!appointments.has(item.date))appointments.set(item.date,[]);
   appointments.get(item.date).push(item);
  }
  const rows=doc.createDocumentFragment();
  for(let start=0;start<offset+count;start+=7){
   const row=el('tr');
   for(let col=0;col<7;col++){
    const day=start+col-offset+1,cell=row.insertCell();
    if(day<1||day>count){cell.className='instructor-month-blank';continue;}
    if(col===0||col===6)cell.classList.add('instructor-month-weekend');
    const date=month+'-'+String(day).padStart(2,'0'),dayNumber=el('time',String(day),'instructor-month-day');
    dayNumber.dateTime=date;
    const pick=button(null,()=>openDay(date),'instructor-month-pick');
    pick.setAttribute('aria-label','Manage appointments on '+fullDate.format(localDate(date)));
    if(date===today){cell.classList.add('instructor-month-today');pick.setAttribute('aria-current','date');}
    pick.append(dayNumber);cell.append(pick);
    cell.onclick=event=>{if(!event.target.closest('button'))openDay(date);};
    const items=appointments.get(date);
    if(!items)continue;
    const names=el('ul');
    for(const item of items){
     const entry=el('li'),appointment=button(item.clientName,()=>{},'sb-round-appointment');
     const client=clientsById.get(item.clientId);
     const progress=clientSessionProgress(client,sessions,{today,appointment:item});
     if(progress){
      appointment.replaceChildren(el('span',item.clientName,'calendar-client-name'),el('small',progress.booked+'/'+progress.target,'calendar-session-count'));
      appointment.setAttribute('aria-label',item.clientName+' · '+progress.booked+'/'+progress.target+' sessions');
     }
     colorClient(entry,item);entry.append(appointment);names.append(entry);
     roundFinance.bindAppointment(appointment,item);
    }
    cell.append(names);
   }
   rows.append(row);
  }
  monthBody.replaceChildren(rows);
 }

 const stats=el('div',null,'instructor-dashboard-stats');
 const expenseCard=el('section',null,'instructor-dashboard-card'),revenueCard=el('section',null,'instructor-dashboard-card');
 const expenseValue=el('p','—','instructor-dashboard-value'),revenueValue=el('p','—','instructor-dashboard-value');
 expenseCard.append(el('h3','Total expenses'),expenseValue);
 const financeKey='speak-boldly-instructor-revenue-changes-v1';
 const periodCard=el('section',null,'instructor-dashboard-card instructor-finance-periods');
 const financeSummary=el('div',null,'instructor-finance-grid'),financeStatus=el('p');
 financeStatus.setAttribute('role','status');
 periodCard.append(el('h3','Revenue and expenses'),financeSummary,
  el('p','Dated expenses and payment changes on this browser. Edit older expenses to add their dates.'),financeStatus);
 let expenseEntries=[];
 const roundFinance=initializeRoundFinance(doc,{isUnlocked,getClients,getSessions:()=>sessions,getExpenses:()=>expenseEntries,getLegacyPayments:()=>{try{return readPayments();}catch{return [];}},today:cairoToday,onChanged:drawMonth});
 function readPayments(){
  const entries=JSON.parse(win.localStorage.getItem(financeKey)||'[]');
  if(!Array.isArray(entries)||entries.some(entry=>!Number.isSafeInteger(entry.cents)||!/^\d{4}-\d{2}-\d{2}$/.test(entry.date)))throw Error('Saved payment history could not be read.');
  return entries;
 }
 function updateFinance(){
  let payments;
  try{payments=readPayments();}catch{financeStatus.textContent='This browser could not read the payment history.';return;}
  const day=cairoToday();
  const columns=[[monthTitle.format(localDate(day)),day.slice(0,7)],['Year to date',day.slice(0,4)]];
  financeSummary.replaceChildren(...columns.map(([title,prefix])=>{
   const dated=entries=>entries.filter(entry=>entry.date?.startsWith(prefix)&&entry.date<=day).reduce((sum,entry)=>sum+entry.cents,0);
   const revenue=dated(payments),spending=dated(expenseEntries),group=el('section'),totals=el('dl');
   for(const [label,cents] of [['Revenue',revenue],['Expenses',spending],['Net',revenue-spending]])totals.append(el('dt',label),el('dd',money.format(cents/100)));
   group.append(el('h4',title),totals);
   return group;
  }));
 }
 const expenses=initializeInstructorExpenses(doc,expenseCard,expenseValue,isUnlocked,{
  today:cairoToday,onChange(entries){expenseEntries=entries;updateFinance();roundFinance.render();}
 });
 win.addEventListener('storage',event=>{if(event.key===financeKey&&isUnlocked())updateFinance();});
 revenueCard.append(el('h3','Legacy paid amounts'),revenueValue,el('p','Sum of the older paid amounts on your client records.'));
 stats.append(expenseCard,revenueCard);
 const payments=el('section',null,'instructor-dashboard-card');
 const paymentList=el('div',null,'instructor-client-payments');
 const paymentMessage=el('p');
 paymentMessage.setAttribute('role','status');
 payments.append(el('h3','Client payments'),paymentMessage,paymentList);
 const paymentRows=new Map();

 function updatePayments(){
  const clients=getClients(),ids=new Set(clients.map(client=>client.id));
  for(const [id,state] of paymentRows){
   if(!ids.has(id)){state.form.remove();paymentRows.delete(id);}
  }
  paymentMessage.textContent=revenueReady?(clients.length?'':'No clients yet.'):'Loading client payments…';
  clients.forEach((client,index)=>{
   let state=paymentRows.get(client.id);
   if(!state){state=paymentRow(client.id);paymentRows.set(client.id,state);}
   const {form,name,input,save}=state,amount=Number(client.amountPaid)||0;
   name.textContent=client.name;
   input.setAttribute('aria-label','Paid amount for '+client.name);
   save.setAttribute('aria-label','Save paid amount for '+client.name);
   if(!state.dirty&&!state.busy){state.previous=amount;input.value=String(amount);}
   input.disabled=!revenueReady||state.busy;
   save.disabled=input.disabled||!state.dirty;
   if(form!==paymentList.children[index])paymentList.insertBefore(form,paymentList.children[index]||null);
  });
 }

 function paymentRow(id){
  const form=el('form',null,'instructor-client-payment'),name=el('strong');
  const input=el('input'),save=el('button','Save','button light small'),status=el('p',null,'instructor-client-payment-status');
  input.type='number';input.min='0';input.max='100000000';input.step='0.01';input.required=true;input.inputMode='decimal';
  save.type='submit';status.setAttribute('role','status');
  form.append(name,input,save,status);
  const state={form,name,input,save,dirty:false,busy:false,previous:0};
  input.oninput=()=>{
   state.dirty=input.value===''||input.valueAsNumber!==state.previous;
   save.disabled=!state.dirty;
   status.textContent='';
  };
  form.onsubmit=async event=>{
   event.preventDefault();
   if(!isUnlocked()||!revenueReady||!state.dirty||state.busy||!form.reportValidity())return;
   state.busy=true;
   input.disabled=save.disabled=true;
   status.textContent='Saving…';
   try{
    const change=Math.round(input.valueAsNumber*100)-Math.round(state.previous*100);
    await saveClientPaidAmount(id,input.value,state.previous);
    if(change){
     try{
      win.localStorage.setItem(financeKey,JSON.stringify([...readPayments(),{date:cairoToday(),cents:change}]));
      updateFinance();
     }catch{financeStatus.textContent='The paid amount was saved. Its change could not be recorded in this browser.';}
    }
    if(paymentRows.get(id)!==state)return;
    state.dirty=false;
    status.textContent='Saved.';
   }catch(error){
    if(paymentRows.get(id)===state)status.textContent=error.message;
   }finally{
    state.busy=false;
    if(paymentRows.get(id)===state)updatePayments();
   }
  };
  return state;
 }
 const classes=el('section',null,'instructor-dashboard-card'),classDate=el('p'),classList=el('ul',null,'instructor-today-list'),classStatus=el('p');
 classes.append(el('h3','Today’s classes'),classDate,classList,classStatus);
 const frenchCard=el('section',null,'instructor-dashboard-card'),lesson=el('p'),excerpt=el('p');
 lesson.lang=excerpt.lang='fr';
 const frenchButton=button('Open French practice',()=>doc.querySelector('#instructor-french-button')?.click());
 frenchCard.append(el('h3','French'),lesson,excerpt,frenchButton);
 const renewals=el('section',null,'instructor-dashboard-card');
 const renewalList=el('ul');
 renewals.append(el('h3','Renewal reminders'),renewalList);
 daily.append(roundFinance.panel,periodCard,stats,payments,classes,renewals);
 const teachingMetrics=doc.querySelector('#admin-dashboard .admin-metrics');
 if(teachingMetrics)daily.append(teachingMetrics);
 daily.append(frenchCard);

 function renewalReminders(){
  return calendarReady?getClients().map(client=>({client,progress:clientSessionProgress(client,sessions,{today})})).filter(entry=>entry.progress?.due):[];
 }
 function renderNotifications(target){
  target.replaceChildren();
  if(!isUnlocked())return;
  const items=scheduled(date=>date===today);
  const reminders=renewalReminders();
  if(calendarStatus.textContent)target.append(el('p',calendarStatus.textContent));
  if(!calendarReady&&!items.length&&!calendarStatus.textContent)target.append(el('p','Calendar alerts will appear after sync.'));
  if(calendarReady&&!items.length&&!reminders.length&&!calendarStatus.textContent)target.append(el('p','No class or renewal reminders today.'));
  if(items.length){
   const list=el('ul');
   for(const item of items){
    const row=el('li',item.clientName+(item.time?' · '+clockText12(item.time):''));
    list.append(row);
   }
   target.append(el('h3','Today’s classes'),list,button('Open today’s calendar',()=>{
    notifications.close();select(0);openDay(today);
   }));
  }
  if(reminders.length){
   const list=el('ul');
   for(const {client,progress} of reminders){
    const row=el('li');
    row.append(el('strong',client.name+' · '+sessionProgressLabel(progress)+' '),button('Open reminder',()=>{
     notifications.close();
     doc.dispatchEvent(new win.CustomEvent('instructor-renewal-open',{detail:client.id}));
    }));
    list.append(row);
   }
   target.append(el('h3','Renewal reminders'),list);
  }
 }

 function updateDaily(){
  updateFinance();
  roundFinance.render();
  const total=getClients().reduce((sum,client)=>sum+Math.round((Number(client.amountPaid)||0)*100),0)/100;
  revenueValue.textContent=revenueReady?money.format(total):'—';
  classDate.textContent=fullDate.format(localDate(today))+' · Cairo time';
  const items=scheduled(date=>date===today);
  classList.replaceChildren(...items.map(item=>{
   const row=el('li');
   row.append(el('span',item.time?clockText12(item.time):'Time pending','instructor-class-time'));
   const client=getClients().some(entry=>entry.id===item.clientId);
   const name=client?button(item.clientName,()=>openClient(item.clientId),'instructor-class-client'):el('strong',item.clientName,'instructor-class-client');
   row.append(colorClient(name,item));
   return row;
  }));
  const due=renewalReminders();
  renewalList.replaceChildren(...due.map(({client,progress})=>{
   const row=el('li'),label=client.name+' · '+sessionProgressLabel(progress);
   row.append(el('strong',label+' '),
    button('Open reminder',()=>doc.dispatchEvent(new win.CustomEvent('instructor-renewal-open',{detail:client.id}))));
   return row;
  }));
  renewals.hidden=!due.length;
  classStatus.textContent=items.length?'':calendarReady?'No classes scheduled today.':(calendarStatus.textContent||'Appointments will appear here after sync.');
  if(lessonDay===today)return;
  const day=today;lessonDay=day;lesson.textContent='Lecture du jour';excerpt.textContent='';
  void loadFrenchDay(day,fetcher).then(task=>{
   if(!isUnlocked()||lessonDay!==day)return;
   let level;
   try{level=JSON.parse(win.localStorage.getItem('speak-boldly-french-settings-v1')||'{}').level;}catch{}
   const reading=task.readings[level]||task.readings.foundation;
   lesson.textContent=task.title;excerpt.textContent=reading.paragraphs[0];
  }).catch(()=>{if(lessonDay===day)lessonDay='';});
 }
 function rollover(){
  if(!isUnlocked()||doc.hidden)return;
  const day=cairoToday();
  if(day===today)return;
  if(month===today.slice(0,7))month=day.slice(0,7);
  today=day;drawMonth();if(!daily.hidden)updateDaily();notifications.refresh();
 }
 doc.addEventListener('calendar-sessions-updated',event=>{
  if(!isUnlocked())return;
  sessions=event.detail||[];assignColors();drawMonth();if(!daily.hidden)updateDaily();notifications.refresh();
 });
 doc.addEventListener('instructor-calendar-sync',event=>{
  if(!isUnlocked())return;
  calendarReady ||= event.detail;
  calendarStatus.textContent=event.detail?'':'The calendar could not sync.';
  retry.hidden=Boolean(event.detail);notifications.refresh();
  if(!daily.hidden)updateDaily();
 });
 doc.addEventListener('visibilitychange',rollover);
 doc.addEventListener('speak-boldly-app-resume',rollover);
 const timer=win.setInterval(rollover,30000);
 win.addEventListener('pagehide',event=>{if(!event.persisted)win.clearInterval(timer);});
 select(0);
 return {
  open(){
   today=cairoToday();month=today.slice(0,7);select(0);drawMonth();
   expenses.open();
   void roundFinance.open();
  },
  clientsUpdated(ready=false){revenueReady ||= ready;assignColors();if(!daily.hidden){updateDaily();updatePayments();}drawMonth();notifications.refresh();},
  lock(){
   notifications.close();roundFinance.lock();passwords.lock();expenses.lock();expenseEntries=[];financeSummary.replaceChildren();financeStatus.textContent='';sessions=[];colors.clear();calendarReady=false;revenueReady=false;lessonDay='';
   monthBody.replaceChildren();classList.replaceChildren();lesson.textContent='';excerpt.textContent='';
   paymentRows.clear();paymentList.replaceChildren();paymentMessage.textContent='';
   classStatus.textContent='';revenueValue.textContent='—';
   calendarStatus.textContent='';retry.hidden=true;select(0);
  }
 };
}
