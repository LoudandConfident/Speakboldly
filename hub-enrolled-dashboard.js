import {learnerSessionRequest} from './session-analysis.js?v=session-window-1';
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

export function mountEnrolledDashboard(doc,host,after,user,{sticky=null}={}){
 const win=doc.defaultView;
 const el=(tag,copy,css)=>notebookElement(doc,tag,copy,css);
 const button=(copy,fn)=>{const item=el('button',copy,'sn-button');item.type='button';item.onclick=fn;return item;};
 const dashboard=el('section','','sb-enrolled-dashboard');
 dashboard.setAttribute('aria-label','Your enrolled learner dashboard');after.after(dashboard);
 let online=false,settings={revision:0,tasks:[],words:[],days:[],activities:[]},queue=Promise.resolve(),removed=false;
 let appointments=[],targets=[],firstDate='',homework=null,mode='week',anchor=date(dateText.format(new Date())),selected=key(anchor);
 const localPrefix='sb-hub-task-v1:'+user.uid+':daily:';
 const dailyKeys=()=>{
  try{return Object.keys(win.localStorage).filter(k=>k.startsWith(localPrefix)&&win.localStorage.getItem(k)==='1').map(k=>k.slice(localPrefix.length));}
  catch{return [];}
 };
 const progress=el('div','','sb-dashboard-counts'),calendar=el('section','','sb-learner-calendar');
 const main=el('div','','sb-dashboard-main'),sidebar=el('aside','','sb-dashboard-side');
 const code=el('div','','sb-dashboard-student-code');code.hidden=true;
 const agendaCard=el('section','','sb-next-session');
 const existingCalendar=host.querySelector('#portal-calendar');
 const calendarIntro=el('section','','sb-next-session');existingCalendar?.prepend(calendarIntro);
 const calendarDetails=el('details','','sb-calendar-details');
 calendarDetails.append(el('summary','Learning calendar'),calendar);
 calendarDetails.open=win.matchMedia('(min-width: 760px)').matches;
 const todo=el('section','','sb-learner-checklist'),words=el('section','','sb-learner-wordbook');
 const pencil=el('dialog','','sn-dialog sb-dashboard-log'),logTitle=el('h2');logTitle.id='sb-dashboard-log-title';
 pencil.setAttribute('aria-labelledby',logTitle.id);
 const logHeader=el('header','','sn-header'),logBody=el('div','','sn-notebook');
 const logStatus=el('p','','sn-status');logStatus.setAttribute('role','status');
 logHeader.append(logTitle,button('Close',()=>pencil.close()));logBody.append(words,todo,logStatus);pencil.append(logHeader,logBody);
 doc.body.append(pencil);
 let returnFocus;
 pencil.addEventListener('close',()=>returnFocus?.focus());
 function openLog(kind,launcher){
  returnFocus=launcher;logTitle.textContent=kind==='words'?'My wordbook':'My tasks';
  words.hidden=kind!=='words';todo.hidden=kind!=='tasks';
  if(!pencil.open)pencil.showModal();
 }
 const activity=el('section','','sb-dashboard-routine'),status=el('p','','sn-status');status.setAttribute('role','status');
 main.append(el('h2','My Learning Dashboard'),progress,activity,status);
 sidebar.append(code);if(sticky)sidebar.append(sticky);sidebar.append(agendaCard,calendarDetails);
 dashboard.append(main,sidebar);
 const open=panel=>host.querySelector('#portal-tab-'+panel)?.click();
 function renderNext(){
  const now=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
  const part=key=>now.find(x=>x.type===key)?.value||'';
  const stamp=part('year')+'-'+part('month')+'-'+part('day')+' '+part('hour')+':'+part('minute');
  const start=item=>item.date+' '+String(item.time||'').padStart(5,'0');
  const next=appointments.filter(item=>item.time&&start(item)>=stamp).sort((a,b)=>start(a).localeCompare(start(b)))[0];
  for(const card of [agendaCard,calendarIntro]){
   card.replaceChildren(el('h3','Your next session'));
   if(next){
    const [hour,minute]=String(next.time).split(':').map(Number);
    card.append(el('strong','Session '+next.number+' · '+formatDay.format(date(next.date))+' · '+(hour%12||12)+':'+String(minute).padStart(2,'0')+' '+(hour<12?'AM':'PM')+' Cairo'));
   }else card.append(el('p',online?'You have no upcoming confirmed session.':'Your appointment will show here when the calendar connects.'));
   card.append(el('small','No same-day cancellations. Contact your coach to discuss a change.'));
  }
  agendaCard.append(button('Find a time',()=>open('calendar')));
  if(!completeDay())calendarIntro.append(button('Do today’s Daily Challenge',()=>open('mission')));
 }
 const completeDay=()=>new Set([...settings.days,...dailyKeys()]).has(dateText.format(new Date()));
 const routine=[
  {kind:'twister',panel:'tongue-twisters',label:'Tongue Twister',period:'today'},
  {kind:'studio',panel:'studio',label:'SB Studio',period:'this week'},
  {kind:'culture',panel:'monthly',label:'Culture Corner',period:'this month'}
 ];
 const activityKey=kind=>{
  const today=dateText.format(new Date());
  return kind+':'+(kind==='studio'?key(monday(date(today))):kind==='culture'?today.slice(0,7):today);
 };
 const done=item=>settings.activities?.includes(activityKey(item.kind));
 const completionControls=[];
 for(const item of routine){
  const panel=host.querySelector('#portal-'+item.panel);
  if(!panel)continue;
  const completion=button('Mark '+item.label+' done '+item.period,()=>{
   const id=activityKey(item.kind);
   save(current=>({...current,activities:[...new Set([...(current.activities||[]),id])].slice(-60)}));
  });
  const wrap=el('div','','sb-practice-mark');wrap.append(completion);
  panel.after(wrap);wrap.dataset.activityFor=item.panel;
  completionControls.push({item,wrap,completion});
 }
 function renderRoutine(){
  activity.replaceChildren(el('h3','My practice rhythm'));
  const list=el('ul');
  const daily=el('li');daily.append(el('strong','Daily Challenge'),button(completeDay()?'Done today':'Do today’s challenge',()=>open('mission')));
  list.append(daily);
  for(const item of routine){
   const line=el('li');line.append(el('strong',item.label),button(done(item)?'Done '+item.period:'Open practice',()=>open(item.panel)));list.append(line);
  }
  for(const {item,completion}of completionControls){
   completion.disabled=done(item);
   completion.textContent=done(item)?item.label+' complete '+item.period:'Mark '+item.label+' done '+item.period;
  }
  activity.append(list);
 }
 function renderWords(){
  words.replaceChildren(el('h3','Logged words and phrases'));
  if(!settings.words.length)words.append(el('p','Add a word or phrase you want to use again.'));
  const list=el('ul');for(const word of settings.words)list.append(el('li',word));words.append(list);
  addForm(words,'Add a word or phrase',60,value=>save(current=>({...current,words:[...new Set([...current.words,value.toLowerCase()])]})));
 }
 function renderCounts(){
  progress.replaceChildren();
  const end=Date.parse(dateText.format(new Date())),first=Date.parse(firstDate);
  const enrolled=Number.isFinite(first)&&Number.isFinite(end)?Math.max(1,Math.round((end-first)/86400000)+1):null;
  const start=key(monday(date(dateText.format(new Date()))));
  const weekly=new Set([...settings.days,...dailyKeys()].filter(day=>day>=start)).size;
  const counts=[
   [enrolled??'—','Days enrolled',enrolled===null?'Enrollment start unavailable':'Estimated from your first recorded session'],
   [settings.words.length,'Words logged','View or add words','words'],
   [settings.tasks.filter(item=>item.done).length+'/'+settings.tasks.length,'Tasks done','View or add tasks','tasks'],
   [weekly+' / 7','Daily challenges this week',completeDay()?'Done today':'Today’s challenge is ready'],
   ...(homework===null?[]:[[homework,'Homework sent','Confirmed assignment deliveries']])
  ];
  for(const [value,title,detail,openKind] of counts){
   const card=openKind?button('',()=>openLog(openKind,card)):el('div');
   card.classList.add('sb-dashboard-tile');card.append(el('strong',String(value)),el('span',title),el('small',detail));progress.append(card);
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
  addForm(todo,'Add a task',180,value=>save(current=>({...current,tasks:[...current.tasks,{id:win.crypto.randomUUID(),label:value,done:false}]})));
 }
 function addForm(parent,title,max,onAdd){
  const form=el('form','','sb-task-add'),label=el('label',title),input=el('input'),submit=el('button','Add','sn-button');
  input.required=true;input.maxLength=max;label.append(input);submit.type='submit';form.append(label,submit);
  form.onsubmit=event=>{event.preventDefault();const value=input.value.trim();if(value)onAdd(value);};parent.append(form);
 }
 const clean=()=>{if(!removed){renderCounts();renderNext();renderCalendar();renderRoutine();renderWords();renderTodo();}};
 const localKey='sb-enrolled-checklist:'+user.uid;
 const store=()=>{try{win.localStorage.setItem(localKey,JSON.stringify(settings));}catch{}};
 function saveStatus(value){status.textContent=value;logStatus.textContent=value;}
 function save(change){
  queue=queue.catch(()=>{}).then(async()=>{
   if(removed)return;
   const next=change(settings);
   if(!online){settings=next;store();clean();saveStatus('Saved on this device.');return;}
   saveStatus('Saving…');
   try {
    const result=await learnerSessionRequest(doc,'DashboardSave',next);
    if(removed)return;
    settings={...result.settings,activities:result.settings.activities??next.activities};store();clean();saveStatus('Saved');
   }catch(error){if(!removed)saveStatus(error.message);}
  });
 }
 const challenge=()=>{
  if(!removed) {
   renderCounts();renderNext();renderCalendar();renderRoutine();
   save(current=>({...current,days:[...new Set([...current.days,...dailyKeys()])]}));
  }
 };
 const reminders=mountPracticeNudges(doc,host,{routine,done,open});
 try{settings=JSON.parse(win.localStorage.getItem(localKey)||'null')||settings;}catch{}
 clean();
 doc.addEventListener('sb-learning-mission-complete',challenge);
 void learnerSessionRequest(doc,'Dashboard').then(result=>{
  if(removed)return;
  if(/^\d{4}$/.test(result.studentCode)){
   const digits=el('strong','','sb-student-code-digits');digits.setAttribute('aria-label',result.studentCode);
   for(const digit of result.studentCode)digits.append(el('span',digit));
   code.replaceChildren(el('span','Student Code'),digits);code.hidden=false;
  }
  online=true;appointments=result.sessions;targets=result.targets||[];firstDate=result.firstDate;homework=result.homework;
  const onlineSettings={...result.settings,activities:result.settings.activities??[]},tasks=new Map([...settings.tasks,...onlineSettings.tasks].map(task=>[task.id,task]));
  const combined={...onlineSettings,tasks:[...tasks.values()],words:[...new Set([...settings.words,...onlineSettings.words])],
   days:[...new Set([...settings.days,...onlineSettings.days,...dailyKeys()])],
   activities:[...new Set([...(settings.activities||[]),...(onlineSettings.activities||[])])].slice(-60)};
  settings=onlineSettings;clean();
  if(JSON.stringify(combined)!==JSON.stringify(onlineSettings))save(()=>combined);
 }).catch(()=>{if(!removed)status.textContent='Your checklist and word log are saved on this device.';});
 return ()=>{
  removed=true;doc.removeEventListener('sb-learning-mission-complete',challenge);dashboard.remove();calendarIntro.remove();
  pencil.remove();for(const {wrap}of completionControls)wrap.remove();reminders.remove();
 };
}

function mountPracticeNudges(doc,host,{routine,done,open}){
 const win=doc.defaultView, tray=notebookElement(doc,'aside','','sb-activity-nudge');
 tray.hidden=true;tray.setAttribute('aria-label','Practice reminder');
 host.append(tray);
 const queue=[
  {side:'right',panel:'monthly',copy:()=>{
   const month=portalMonth(),novel=MONTHLY_NOVELS[cycleIndex(month.index-MONTHLY_NOVEL_START,MONTHLY_NOVELS.length)];
   return (novel?.title||'Your next chapter')+' is waiting for you.';
  }},
  {side:'left',panel:'monthly',copy:()=> 'Ross is fine. Ready for a Friends scene?'},
  {side:'top',panel:'studio',copy:()=> 'We haven’t heard your voice in a while. Got a minute for SB Studio?'}
 ];
 let dismissal;
 const timers=queue.map((message,index)=>win.setTimeout(()=>{
  const panel=routine.find(item=>item.panel===message.panel);
  if(doc.hidden||host.inert||host.hidden||!host.getClientRects().length||
     doc.querySelector('dialog[open]')||host.closest('.learning-section-open')||panel&&done(panel))return;
  tray.dataset.side=message.side;tray.hidden=false;
  const copy=notebookElement(doc,'span',message.copy());copy.setAttribute('role','status');
  const start=notebookElement(doc,'button','Open','sn-button'),dismiss=notebookElement(doc,'button','×','sn-button');
  start.type=dismiss.type='button';dismiss.setAttribute('aria-label','Dismiss reminder');
  dismiss.onclick=()=>{tray.hidden=true;};
  start.onclick=()=>{tray.hidden=true;open(message.panel);};
  tray.replaceChildren(copy,start,dismiss);
  win.clearTimeout(dismissal);dismissal=win.setTimeout(()=>{tray.hidden=true;},14000);
 },[120000,300000,480000][index]));
 return {remove(){for(const timer of timers)win.clearTimeout(timer);win.clearTimeout(dismissal);tray.remove();}};
}
