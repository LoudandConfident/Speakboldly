import {learnerSessionRequest} from './session-analysis.js?v=analysis-2';
import {notebookElement} from './session-notebook.js';
import {portalMonth,cycleIndex} from './portal-content-cycle.js';
import {MONTHLY_NOVELS,MONTHLY_NOVEL_START} from './novels-catalog.js';

const dateText=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'});
const formatMonth=new Intl.DateTimeFormat('en',{month:'long',year:'numeric',timeZone:'UTC'});
const formatDay=new Intl.DateTimeFormat('en',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
const date=value=>new Date(value+'T12:00:00Z');
const key=day=>day.toISOString().slice(0,10);
const add=(day,count)=>new Date(day.getTime()+count*86400000);
const monday=day=>add(day,-((day.getUTCDay()+6)%7));

export function mountEnrolledDashboard(doc,host,after,user){
 const win=doc.defaultView;
 const el=(tag,copy,css)=>notebookElement(doc,tag,copy,css);
 const button=(copy,fn)=>{const item=el('button',copy,'sn-button');item.type='button';item.onclick=fn;return item;};
 const dashboard=el('section','','sb-enrolled-dashboard');
 dashboard.setAttribute('aria-label','Your enrolled learner dashboard');after.after(dashboard);
 let online=false,settings={revision:0,tasks:[],words:[],days:[]},queue=Promise.resolve(),removed=false;
 let appointments=[],targets=[],firstDate='',homework=null,mode='week',anchor=date(dateText.format(new Date())),selected=key(anchor);
 const localPrefix='sb-hub-task-v1:'+user.uid+':daily:';
 const dailyKeys=()=>{
  try{return Object.keys(win.localStorage).filter(k=>k.startsWith(localPrefix)&&win.localStorage.getItem(k)==='1').map(k=>k.slice(localPrefix.length));}
  catch{return [];}
 };
 const progress=el('div','','sb-dashboard-counts'),calendar=el('section','','sb-learner-calendar');
 const todo=el('section','','sb-learner-checklist'),status=el('p','','sn-status');status.setAttribute('role','status');
 dashboard.append(el('h2','My Learning Dashboard'),progress,calendar,todo,status);
 function renderCounts(){
  progress.replaceChildren();
  const end=Date.parse(dateText.format(new Date())),first=Date.parse(firstDate);
  const enrolled=Number.isFinite(first)&&Number.isFinite(end)?Math.max(1,Math.round((end-first)/86400000)+1):null;
  const counts=[
   [enrolled??'—','Days enrolled',enrolled===null?'Enrollment start unavailable':'Estimated from your first recorded session'],
   [settings.words.length,'Words logged','Your own vocabulary log'],
   [new Set([...settings.days,...dailyKeys()]).size,'Daily challenges completed',online?'Saved challenge dates':'This device'],
   [homework??'—','Homework sent',homework===null?'Submission history unavailable':'Confirmed assignment deliveries']
  ];
  for(const [value,title,detail] of counts){
   const card=el('div');card.append(el('strong',String(value)),el('span',title),el('small',detail));progress.append(card);
  }
 }
 function renderCalendar(){
  calendar.replaceChildren();
  const period=el('div','','sb-dashboard-controls');
  const heading=el('h3','Learning calendar');period.append(heading);
  for(const [view,label] of [['week','Weekly'],['month','Monthly']]){
   const pick=button(label,()=>{mode=view;renderCalendar();});pick.setAttribute('aria-pressed',String(view===mode));period.append(pick);
  }
  const start=mode==='week'?monday(anchor):monday(new Date(Date.UTC(anchor.getUTCFullYear(),anchor.getUTCMonth(),1,12)));
  const final=mode==='week'?add(start,6):new Date(Date.UTC(anchor.getUTCFullYear(),anchor.getUTCMonth()+1,0,12));
  const count=mode==='week'?7:Math.ceil(((final-start)/86400000+1)/7)*7;
  const nav=el('div','','sb-dashboard-controls');
  function move(direction){
   anchor=mode==='week'?add(anchor,direction*7):new Date(Date.UTC(anchor.getUTCFullYear(),anchor.getUTCMonth()+direction,1,12));
   selected=key(anchor);renderCalendar();
  }
  const prev=button('‹',()=>move(-1)),next=button('›',()=>move(1));
  prev.setAttribute('aria-label','Previous '+mode);next.setAttribute('aria-label','Next '+mode);
  nav.append(prev,el('strong',mode==='week'?formatDay.format(start)+' – '+formatDay.format(final):formatMonth.format(anchor)),next);
  const grid=el('div','','sb-learner-days');
  for(const title of ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'])grid.append(el('small',title));
  const today=dateText.format(new Date()), completed=new Set([...settings.days,...dailyKeys()]);
  for(let offset=0;offset<count;offset++){
   const day=add(start,offset),value=key(day),events=appointments.filter(item=>item.date===value);
   const item=button(String(day.getUTCDate()),()=>{selected=value;renderCalendar();});
   item.setAttribute('aria-pressed',String(selected===value));
   item.setAttribute('aria-label',formatDay.format(day)+(events.length?', '+events.length+' lessons':'')+(completed.has(value)?', challenge completed':''));
   if(events.length)item.append(el('small','Class','sb-day-marker'));
   if(completed.has(value))item.append(el('small','✓','sb-day-marker'));
   else if(value===today)item.append(el('small','★','sb-day-marker'));
   grid.append(item);
  }
  const agenda=el('div','','sb-dashboard-agenda');
  agenda.append(el('strong',formatDay.format(date(selected))));
  for(const session of appointments.filter(item=>item.date===selected))agenda.append(el('p','Session '+session.number+' · '+session.time+' Cairo time'));
  const open=panel=>host.querySelector('#portal-tab-'+panel)?.click();
  if(selected===today){
   agenda.append(el('p',completed.has(today)?'Daily Challenge complete. Take a bow!':'Daily Challenge · A little English goes a long way.'));
   if(!completed.has(today))agenda.append(button('Open Daily Challenge',()=>open('mission')));
   agenda.append(button('Weekly tongue twister',()=>open('tongue-twisters')));
   const rotation=portalMonth();
   const upcoming=MONTHLY_NOVELS[cycleIndex(rotation.index+1-MONTHLY_NOVEL_START,MONTHLY_NOVELS.length)]?.title;
   if(upcoming&&rotation.next-date(today)<=7*86400000){
    agenda.append(el('p',upcoming+' is coming to Culture Corner.'),button('Explore Culture Corner',()=>open('monthly')));
   }
  }
  calendar.append(period,nav,grid,agenda);
 }
 function renderTodo(){
  todo.replaceChildren();todo.append(el('h3','My to-do list'));
  if(targets.length)todo.append(el('p','Practice from your coach'));
  for(const target of targets){
   const label=el('label','','sb-task-row'),check=el('input');
   check.type='checkbox';check.checked=settings.tasks.some(task=>task.id===target.id&&task.done);
   check.onchange=()=>save(current=>({...current,tasks:[...current.tasks.filter(task=>task.id!==target.id),
    {id:target.id,label:target.label.slice(0,180),done:check.checked}]}));
   label.append(check,doc.createTextNode(target.label+(target.review?' · Review '+target.review:'')));todo.append(label);
  }
  if(targets.length)todo.append(el('p','My tasks'));
  for(const task of settings.tasks.filter(task=>!task.id.startsWith('coach-'))){
   const line=el('div','','sb-task-row'),label=el('label'),check=el('input');check.type='checkbox';check.checked=task.done;
   check.onchange=()=>save(current=>({...current,tasks:current.tasks.map(item=>item.id===task.id?{...item,done:check.checked}:item)}));
   label.append(check,doc.createTextNode(task.label));
   const remove=button('Remove',()=>save(current=>({...current,tasks:current.tasks.filter(item=>item.id!==task.id)})));
   remove.setAttribute('aria-label','Remove '+task.label);
   line.append(label,remove);todo.append(line);
  }
  addForm('Add a task',180,value=>save(current=>({...current,tasks:[...current.tasks,{id:win.crypto.randomUUID(),label:value,done:false}]})));
  addForm('Log a word or phrase',60,value=>save(current=>({...current,words:[...new Set([...current.words,value.toLowerCase()])]})));
 }
 function addForm(title,max,onAdd){
  const form=el('form','','sb-task-add'),label=el('label',title),input=el('input'),submit=el('button','Add','sn-button');
  input.required=true;input.maxLength=max;label.append(input);submit.type='submit';form.append(label,submit);
  form.onsubmit=event=>{event.preventDefault();const value=input.value.trim();if(value)onAdd(value);};todo.append(form);
 }
 const clean=()=>{if(!removed){renderCounts();renderCalendar();renderTodo();}};
 const localKey='sb-enrolled-checklist:'+user.uid;
 const store=()=>{try{win.localStorage.setItem(localKey,JSON.stringify(settings));}catch{}};
 function save(change){
  queue=queue.catch(()=>{}).then(async()=>{
   if(removed)return;
   const next=change(settings);
   if(!online){settings=next;store();clean();return;}
   status.textContent='Saving…';
   try {
    const result=await learnerSessionRequest(doc,'DashboardSave',next);
    if(removed)return;
    settings=result.settings;store();clean();status.textContent='Saved';
   }catch(error){if(!removed)status.textContent=error.message;}
  });
 }
 const challenge=()=>{
  if(!removed) {
   renderCounts();renderCalendar();
   save(current=>({...current,days:[...new Set([...current.days,...dailyKeys()])]}));
  }
 };
 try{settings=JSON.parse(win.localStorage.getItem(localKey)||'null')||settings;}catch{}
 clean();
 doc.addEventListener('sb-learning-mission-complete',challenge);
 void learnerSessionRequest(doc,'Dashboard').then(result=>{
  if(removed)return;
  online=true;appointments=result.sessions;targets=result.targets||[];firstDate=result.firstDate;homework=result.homework;
  const onlineSettings=result.settings,tasks=new Map([...settings.tasks,...onlineSettings.tasks].map(task=>[task.id,task]));
  const combined={...onlineSettings,tasks:[...tasks.values()],words:[...new Set([...settings.words,...onlineSettings.words])],
   days:[...new Set([...settings.days,...onlineSettings.days,...dailyKeys()])]};
  settings=onlineSettings;clean();
  if(JSON.stringify(combined)!==JSON.stringify(onlineSettings))save(()=>combined);
 }).catch(()=>{if(!removed)status.textContent='Your checklist and word log are saved on this device.';});
 return ()=>{
  removed=true;doc.removeEventListener('sb-learning-mission-complete',challenge);dashboard.remove();
 };
}
