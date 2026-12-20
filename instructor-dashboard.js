import {cairoToday} from './admin-calendar.js?v=dashboard-tabs-1';
import {clockText12} from './platform-time.js';
import {loadFrenchDay} from './french-practice.js?v=fr-365-v2';
import {initializeMonthlyPasswords} from './instructor-monthly-passwords.js';

const expensesKey='speak-boldly-instructor-expenses-total-v1';
const money=new Intl.NumberFormat('en',{maximumFractionDigits:2});
const monthTitle=new Intl.DateTimeFormat('en',{month:'long',year:'numeric',timeZone:'UTC'});
const fullDate=new Intl.DateTimeFormat('en',{dateStyle:'full',timeZone:'UTC'});
const weekdays=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

export function initializeInstructorDashboard(doc,{isUnlocked,getClients,openClient,dailyQuote,refreshQuote}){
 const host=doc.querySelector('#admin-overview');
 const win=doc.defaultView;
 const fetcher=win.fetch.bind(win);
 const css=doc.createElement('link');
 css.rel='stylesheet';css.href=new URL('./instructor-dashboard.css?v=dashboard-tabs-1',import.meta.url).href;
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
  if(index===1&&isUnlocked())updateDaily();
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
 host.append(tablist,schedule,daily);
 doc.addEventListener('instructor-show-tools',()=>select(0));

 let today=cairoToday(),month=today.slice(0,7),sessions=[],calendarReady=false,revenueReady=false,expenses=null,lessonDay='',displayedDay='';
 const monthCard=el('section',null,'instructor-dashboard-card instructor-dashboard-calendar');
 const title=el('h3');title.id='instructor-month-title';title.setAttribute('aria-live','polite');
 const previous=button('‹',()=>shift(-1)),next=button('›',()=>shift(1)),thisMonth=button('This month',()=>{month=cairoToday().slice(0,7);drawMonth();});
 previous.setAttribute('aria-label','Previous month');next.setAttribute('aria-label','Next month');
 const monthActions=el('div',null,'instructor-month-actions');monthActions.append(previous,thisMonth,next);
 const monthHeader=el('div',null,'instructor-month-header');monthHeader.append(title,monthActions);
 const calendar=el('table',null,'instructor-month-table');calendar.setAttribute('aria-labelledby',title.id);
 const header=calendar.createTHead().insertRow();
 for(const day of weekdays){const cell=el('th',day);cell.scope='col';header.append(cell);}
 const monthBody=calendar.createTBody();
 const calendarStatus=el('p','Loading appointments…','instructor-month-status');calendarStatus.setAttribute('role','status');
 monthCard.append(monthHeader,calendar,calendarStatus);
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
 function scheduled(){
  const names=new Map(getClients().map(client=>[client.id,client.name]));
  return sessions.filter(item=>typeof item.date==='string'&&item.reminderStatus!=='cancelled'&&item.status!=='cancelled')
   .map(item=>({...item,clientName:names.get(item.clientId)||item.name||'Client'}))
   .sort((a,b)=>(a.time||'99:99').localeCompare(b.time||'99:99'));
 }
 function drawMonth(){
  const first=localDate(month+'-01'),[year,number]=month.split('-').map(Number);
  const offset=first.getUTCDay(),count=new Date(Date.UTC(year,number,0)).getUTCDate();
  title.textContent=monthTitle.format(first);
  thisMonth.disabled=month===today.slice(0,7);
  const appointments=new Map();
  for(const item of scheduled().filter(item=>item.date.startsWith(month+'-'))){
   if(!appointments.has(item.date))appointments.set(item.date,[]);
   appointments.get(item.date).push(item);
  }
  const rows=doc.createDocumentFragment();
  for(let start=0;start<offset+count;start+=7){
   const row=el('tr');
   for(let col=0;col<7;col++){
    const day=start+col-offset+1,cell=row.insertCell();
    if(day<1||day>count){cell.className='instructor-month-blank';continue;}
    const date=month+'-'+String(day).padStart(2,'0'),dayNumber=el('time',String(day),'instructor-month-day');
    dayNumber.dateTime=date;
    if(date===today){cell.className='instructor-month-today';dayNumber.setAttribute('aria-current','date');}
    cell.append(dayNumber);
    const items=appointments.get(date);
    if(!items)continue;
    const names=el('ul');
    for(const item of items){
     const name=el('li',item.clientName);
     names.append(name);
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
 const expenseForm=el('form',null,'instructor-expense-form');
 const expenseLabel=el('label','Expense total'),expenseInput=el('input');
 expenseInput.type='number';expenseInput.min='0';expenseInput.max='1000000000000';expenseInput.step='0.01';expenseInput.required=true;
 expenseLabel.append(expenseInput);
 const saveExpenses=el('button','Save','button light small');saveExpenses.type='submit';
 const expenseStatus=el('p');expenseStatus.setAttribute('role','status');
 expenseForm.append(expenseLabel,saveExpenses);
 expenseCard.append(el('h3','Total expenses'),expenseValue,el('p','Enter your total in the same currency as client payments. Saved on this browser.'),expenseForm,expenseStatus);
 revenueCard.append(el('h3','Total revenue'),revenueValue,el('p','Sum of the Amount paid fields on your client records.'));
 stats.append(expenseCard,revenueCard);
 expenseForm.onsubmit=event=>{
  event.preventDefault();
  if(!isUnlocked()||!expenseForm.reportValidity())return;
  const amount=expenseInput.valueAsNumber;
  if(!Number.isFinite(amount)||amount<0)return;
  try{
   win.localStorage.setItem(expensesKey,String(amount));expenses=amount;
   expenseValue.textContent=money.format(amount);expenseStatus.textContent='Expense total saved.';
  }catch{expenseStatus.textContent='This browser could not save the expense total.';}
 };
 const classes=el('section',null,'instructor-dashboard-card'),classDate=el('p'),classList=el('ul',null,'instructor-today-list'),classStatus=el('p');
 classes.append(el('h3','Today’s classes'),classDate,classList,classStatus);
 const quoteCard=el('section',null,'instructor-dashboard-card'),quote=el('blockquote'),quoteLink=el('a','Read today’s reflection');
 quoteCard.append(el('h3','Quote of the day'),quote,quoteLink);
 const frenchCard=el('section',null,'instructor-dashboard-card'),lesson=el('p'),excerpt=el('p');
 lesson.lang=excerpt.lang='fr';
 const frenchButton=button('Open French practice',()=>doc.querySelector('#instructor-french-button')?.click());
 frenchCard.append(el('h3','French'),lesson,excerpt,frenchButton);
 const inspiration=el('div',null,'instructor-dashboard-inspiration');inspiration.append(quoteCard,frenchCard);
 daily.append(stats,classes,inspiration);

 function drawQuote(){
  const entry=dailyQuote();
  quote.textContent=entry.quote;
  quoteLink.href=entry.url;
 }
 function updateDaily(){
  const total=getClients().reduce((sum,client)=>sum+Math.round((Number(client.amountPaid)||0)*100),0)/100;
  revenueValue.textContent=revenueReady?money.format(total):'—';
  classDate.textContent=fullDate.format(localDate(today))+' · Cairo time';
  const items=scheduled().filter(item=>item.date===today);
  classList.replaceChildren(...items.map(item=>{
   const row=el('li');
   row.append(el('span',item.time?clockText12(item.time):'Time pending','instructor-class-time'));
   const client=getClients().some(entry=>entry.id===item.clientId);
   row.append(client?button(item.clientName,()=>openClient(item.clientId),'instructor-class-client'):el('strong',item.clientName));
   return row;
  }));
  classStatus.textContent=items.length?'':calendarReady?'No classes scheduled today.':calendarStatus.textContent;
  if(displayedDay!==today){
   displayedDay=today;drawQuote();
   void refreshQuote().then(()=>{if(isUnlocked()&&!daily.hidden)drawQuote();}).catch(()=>{});
  }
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
  today=day;drawMonth();if(!daily.hidden)updateDaily();
 }
 doc.addEventListener('calendar-sessions-updated',event=>{
  if(!isUnlocked())return;
  sessions=event.detail||[];drawMonth();if(!daily.hidden)updateDaily();
 });
 doc.addEventListener('instructor-calendar-sync',event=>{
  if(!isUnlocked())return;
  calendarReady ||= event.detail;
  calendarStatus.textContent=event.detail?'':'The calendar could not sync. Open Session calendar to retry.';
  if(!daily.hidden)updateDaily();
 });
 doc.addEventListener('daily-motivation-settings-changed',()=>{if(isUnlocked()&&!daily.hidden)drawQuote();});
 doc.addEventListener('visibilitychange',rollover);
 doc.addEventListener('speak-boldly-app-resume',rollover);
 const timer=win.setInterval(rollover,30000);
 win.addEventListener('pagehide',event=>{if(!event.persisted)win.clearInterval(timer);});
 select(0);
 return {
  open(){
   today=cairoToday();month=today.slice(0,7);select(0);drawMonth();
   try{const saved=win.localStorage.getItem(expensesKey);if(saved!==null&&Number.isFinite(Number(saved)))expenses=Number(saved);}catch{}
   expenseValue.textContent=expenses===null?'—':money.format(expenses);
   expenseInput.value=expenses??'';
  },
  clientsUpdated(ready=false){revenueReady ||= ready;if(!daily.hidden)updateDaily();drawMonth();},
  lock(){
   passwords.lock();sessions=[];calendarReady=false;revenueReady=false;expenses=null;lessonDay='';displayedDay='';
   monthBody.replaceChildren();classList.replaceChildren();lesson.textContent='';excerpt.textContent='';quote.textContent='';
   quoteLink.removeAttribute('href');
   classStatus.textContent='';expenseValue.textContent='—';revenueValue.textContent='—';expenseStatus.textContent='';expenseForm.reset();
   calendarStatus.textContent='Loading appointments…';select(0);
  }
 };
}
