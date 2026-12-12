import {cairoMissionDate,readMissionState} from './daily-mission-data.js';

export const firstMissionDate='2026-10-15';
const storageKey='sb-learning-progress-v1';
const stores=new WeakMap();
const dateOptions={timeZone:'UTC',dateStyle:'full'};
const dayLabel=new Intl.DateTimeFormat('en-GB',dateOptions);
export function moveLearningDate(day,number){
 const date=new Date(day+'T12:00:00Z');
 date.setUTCDate(date.getUTCDate()+number);
 return date.toISOString().slice(0,10);
}
export function validLearningDate(day){
 return typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&
  Number.isFinite(Date.parse(day+'T12:00:00Z'))&&moveLearningDate(day,0)===day;
}
export function learningDay(win){return cairoMissionDate(new win.Date());}
export function missionStatus(day,today,record){
 if(day<firstMissionDate)return 'Unavailable';
 if(day>today)return 'Upcoming';
 if(record?.steps?.includes('complete'))return 'Completed';
 if(record?.steps?.length)return 'Incomplete';
 return day===today?'Today':'Missed';
}
export function mergeProgress(base,changes){
 const records=new Map(base.map(item=>[item.id,item]));
 for(const item of changes){
  const previous=records.get(item.id);
  const steps=[...new Set([...(previous?.steps||[]),...item.steps])];
  if(item.id.startsWith('mission:')&&['try','fix','dictation'].every(step=>steps.includes(step))&&!steps.includes('complete'))steps.push('complete');
  records.set(item.id,{...item,steps});
 }
 return [...records.values()].sort((a,b)=>a.day.localeCompare(b.day)).slice(-190);
}
export function learningProgress(doc){
 if(stores.has(doc))return stores.get(doc);
 const win=doc.defaultView;
 let account=null,net=null,pending=[],remote=[],events=[],working=false,notice='',retry=null;
 const listeners=new Set();
 function guest(){
  try{
   const saved=JSON.parse(win.localStorage.getItem(storageKey)||'[]');
   const legacy=Object.entries(readMissionState(win.localStorage).days)
    .filter(([,item])=>item.done).map(([day])=>({id:'mission:'+day,day,steps:['complete'],label:'Daily Challenge'}));
   return mergeProgress(legacy,Array.isArray(saved)?saved:[]);
  }catch{return [];}
 }
 const notify=()=>listeners.forEach(callback=>callback());
 const records=()=>account?mergeProgress(remote,pending):guest();
 async function sync(){
  if(!account||working)return;
  const identity=account,send=net,batch=pending.splice(0,40);
  working=true;
  pending=batch.concat(pending);
  try{
   const result=await send(batch);
   if(identity!==account)return;
   remote=result.records;
   events=result.events;
   pending=pending.slice(batch.length);
   notice='Synced to your account.';
  }catch{
   if(identity===account){
    notice='Account sync is unavailable. Recent changes are pending in this tab.';
    win.clearTimeout(retry);
    retry=win.setTimeout(sync,30000);
   }
  }finally{
   working=false;
   notify();
   if(account&&(identity!==account||notice.startsWith('Synced')&&pending.length))void sync();
  }
 }
 function save(item){
  if(account){pending.push(item);void sync();}
  else{
   try{win.localStorage.setItem(storageKey,JSON.stringify(mergeProgress(guest(),[item])));notice='Progress is saved on this device.';}
   catch{notice='This browser could not save your progress.';}
  }
  notify();
 }
 let requestedMission=null;
 const store={
  requestMission(day){requestedMission=day;},
  takeMission(){const day=requestedMission;requestedMission=null;return day;},
  records,events:()=>events,notice:()=>notice||'Guest progress is saved on this device.',
  signedIn:()=>Boolean(account),subscribe(callback){listeners.add(callback);return ()=>listeners.delete(callback);},
  connect(id,send){
   if(account===id){net=send;void sync();return;}
   account=id;net=send;pending=[];remote=[];events=[];notice='Loading your account progress…';notify();void sync();
  },
  disconnect(){account=null;net=null;pending=[];remote=[];events=[];notice='';win.clearTimeout(retry);notify();},
  mission(day,step){
   if(validLearningDate(day)&&day<=learningDay(win))save({id:'mission:'+day,day,steps:[step],label:'Daily Challenge'});
  },
  studio(activity,level){
   const day=learningDay(win);
   save({id:'studio:'+activity+':'+level+':'+day,day,steps:['complete'],label:activity,level});
  }
 };
 win.addEventListener('storage',event=>{if(event.key===storageKey&&!account)notify();});
 win.addEventListener('online',()=>void sync());
 stores.set(doc,store);
 return store;
}

export function createLearningCalendar(doc,{missions=false,onSelect,signIn,onMission}={}){
 const win=doc.defaultView,store=learningProgress(doc);
 const css=new URL('./learning-activities.css?v=1',import.meta.url).href;
 if(!doc.querySelector('[data-learning-activities-style]')){
  const link=doc.createElement('link');link.rel='stylesheet';link.href=css;link.dataset.learningActivitiesStyle='';
  doc.head.append(link);
 }
 const el=(tag,text,cls)=>{const node=doc.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node;};
 const button=(text,handler)=>{const node=el('button',text,'button light small');node.type='button';node.onclick=handler;return node;};
 const root=el('section',null,'learning-calendar'),header=el('div',null,'learning-calendar-header');
 const heading=el('h3',missions?'Mission calendar':'Learning calendar');
 const toolbar=el('div',null,'learning-calendar-tools'),range=el('strong');
 const grid=el('div',null,'learning-calendar-grid'),detail=el('div',null,'learning-calendar-details');
 const status=el('p',null,'learning-calendar-status');
 status.setAttribute('role','status');
 let selected=learningDay(win),anchor=selected,monthly=false;
 const switchView=button('Month view',()=>{monthly=!monthly;anchor=selected;render();});
 const previous=button('‹',()=>shift(-1)),next=button('›',()=>shift(1));
 previous.setAttribute('aria-label','Previous period');
 next.setAttribute('aria-label','Next period');
 const today=button('Today',()=>choose(learningDay(win)));
 const sign=signIn&&button('Connect enrolled account',signIn);
 toolbar.append(previous,range,next,today,switchView);
 header.append(heading,toolbar);
 root.append(header,grid,detail,status);
 if(sign)root.append(sign);
 function choose(day){
  selected=day;anchor=day;render();grid.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});onSelect?.(day);
 }
 function shift(delta){
  if(monthly){
   const date=new Date(anchor.slice(0,7)+'-01T12:00:00Z');
   date.setUTCMonth(date.getUTCMonth()+delta);
   anchor=date.toISOString().slice(0,10);
  }else anchor=moveLearningDate(anchor,delta*7);
  render();
 }
 function render(){
  const current=learningDay(win),records=store.records(),events=store.events();
  const focus=grid.contains(doc.activeElement)?doc.activeElement.dataset.day:null;
  const week=new Date(anchor+'T12:00:00Z').getUTCDay(),first=monthly?anchor.slice(0,7)+'-01':moveLearningDate(anchor,-(week+6)%7);
  const start=new Date(first+'T12:00:00Z'),last=monthly?new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+1,0)).getUTCDate():7;
  range.textContent=monthly?new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric',timeZone:'UTC'}).format(start):
   new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',timeZone:'UTC'}).formatRange(start,new Date(moveLearningDate(first,6)+'T12:00:00Z'));
  switchView.textContent=monthly?'Week view':'Month view';
  previous.setAttribute('aria-label','Previous '+(monthly?'month':'week'));
  next.setAttribute('aria-label','Next '+(monthly?'month':'week'));
  grid.replaceChildren();
  for(const day of ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'])grid.append(el('span',day,'learning-calendar-weekday'));
  if(monthly)for(let i=0;i<(start.getUTCDay()+6)%7;i++)grid.append(el('span'));
  let count=0,available=0;
  for(let index=0;index<last;index++){
   const day=moveLearningDate(first,index),entry=records.find(record=>record.id==='mission:'+day),
    items=records.filter(record=>record.day===day),appointments=events.filter(event=>event.day===day);
   const state=missionStatus(day,current,entry),done=missions?state==='Completed':items.some(item=>item.steps.includes('complete'));
   if(done)count++;
   if(day>=firstMissionDate&&day<=current)available++;
   const marker=done?'✓':missions?{Incomplete:'◐',Missed:'–',Upcoming:'○',Today:'•'}[state]||'':'';
   const control=button(String(Number(day.slice(8))),()=>choose(day));
   control.className='learning-calendar-day';
   control.dataset.day=day;
   if(missions)control.dataset.missionState=state;
   if(marker)control.append(el('span',marker,'learning-calendar-marker'));
   if(appointments.length&&!missions){
    const types=[...new Set(appointments.map(event=>event.kind))];
    control.append(el('span',types.map(type=>type[0]).join(' '),'learning-calendar-event-types'));
   }
   control.setAttribute('aria-pressed',String(day===selected));
   if(day===current)control.setAttribute('aria-current','date');
   control.setAttribute('aria-label',dayLabel.format(new Date(day+'T12:00:00Z'))+' · '+
    (missions?state:[done?'Learning completed':'',...appointments.map(event=>event.kind)].filter(Boolean).join(', ')||'No recorded activity'));
   grid.append(control);
  }
  if(focus)grid.querySelector('[data-day="'+focus+'"]')?.focus({preventScroll:true});
  const selectedMission=records.find(item=>item.id==='mission:'+selected);
  const state=missionStatus(selected,current,selectedMission);
  detail.replaceChildren(el('strong',dayLabel.format(new Date(selected+'T12:00:00Z'))));
  if(missions){
   const steps=(selectedMission?.steps||[]).filter(step=>['try','fix','dictation'].includes(step)).length;
   detail.append(el('p',state+(state==='Incomplete'?' · '+steps+' of 3 practice steps checked':state==='Upcoming'?' · This mission opens on its date.':'')),
    el('small',count+' of '+available+' available missions completed this '+(monthly?'month':'week')));
  }else{
   const list=el('ul');
   for(const event of events.filter(item=>item.day===selected))list.append(el('li',event.kind+' · '+event.label+(event.time?' · '+event.time:'')));
   for(const item of records.filter(item=>item.day===selected&&!item.id.startsWith('mission:')))list.append(el('li',item.label+(item.level?' · '+item.level:'')+' ✓'));
   if(list.children.length)detail.append(list);
   if(selected>=firstMissionDate&&selected<=current){
    const link=el('a','Daily Challenge · '+state);
    link.href='/learn/daily-challenges/?mission='+selected+'#students-portal/student/mission';
    if(onMission)link.onclick=event=>{
     if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
     event.preventDefault();onMission(selected);
    };
    detail.append(link);
   }
   if(!list.children.length&&!selectedMission)detail.append(el('p','No activity recorded for this date.'));
   if(events.length)detail.append(el('small','S Session · A Assignment · D Deadline'));
   status.textContent=store.notice();
   if(sign)sign.hidden=store.signedIn();
  }
 }
 store.subscribe(render);
 render();
 return {root,select(day){selected=anchor=day;render();},refresh:render};
}
