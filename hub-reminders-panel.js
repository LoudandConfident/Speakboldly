import {createDashboardNotifications} from './dashboard-notifications.js';
import {learnerCalendarReminders} from './hub-personalization.js?v=notifications-1';
import {portalMonth,portalWeek,cairoPortalDay,cycleDate,cycleIndex} from './portal-content-cycle.js';
import {MONTHLY_NOVELS,MONTHLY_NOVEL_START} from './novels-catalog.js';

export function initializeHubReminders(doc,root,accountBar){
 const host=root.querySelector('[data-portal-panel=calendar]');
 if(host?.querySelector('.sb-hub-reminders'))return;
 const box=doc.createElement('section');
 box.className='sb-hub-reminders';
 box.hidden=true;
 host?.prepend(box);
 const win=doc.defaultView;
 let account=null;
 const notifications=createDashboardNotifications(doc,'learner',target=>renderInto(target,false));
 notifications.button.hidden=true;
 accountBar.append(notifications.button);
 const complete=(identity,kind,period)=>'sb-hub-task-v1:'+identity+':'+kind+':'+period;
 function get(key){try{return win.localStorage.getItem(key)==='1';}catch{return false;}}
 function save(key){try{win.localStorage.setItem(key,'1');}catch{}}
 function render(){
  box.hidden=account?.role!=='enrolled'||!doc.documentElement.dataset.hubAccountId;
  box.replaceChildren();
  if(!box.hidden)renderInto(box,true);
  notifications.refresh();
 }
 function renderInto(target,calendar){
  target.replaceChildren();
  const identity=doc.documentElement.dataset.hubAccountId;
  const now=new win.Date(),day=cairoPortalDay(now).toISOString().slice(0,10),week=new Date(portalWeek(now).start).toISOString().slice(0,10);
  const rotation=portalMonth(now);
  const current=MONTHLY_NOVELS[cycleIndex(rotation.index-MONTHLY_NOVEL_START,MONTHLY_NOVELS.length)]?.title;
  const next=rotation.next;
  const nextTitle=MONTHLY_NOVELS[cycleIndex(rotation.index+1-MONTHLY_NOVEL_START,MONTHLY_NOVELS.length)]?.title;
  const nextDate=next.toISOString().slice(0,10);
  const list=learnerCalendarReminders(account,{now,includeGuest:!calendar,
   dailyDone:get(complete(identity,'daily',day)),weeklyDone:get(complete(identity,'weekly',week)),
   culture:{title:current,nextTitle,nextDate}
  });
  if(calendar){const heading=doc.createElement('h3');heading.textContent='Your learning calendar';target.append(heading);}
  if(!list.length){
   const p=doc.createElement('p');p.textContent='You’re caught up. Check back for the next activity.';target.append(p);return;
  }
  const agenda=doc.createElement('ul');
  for(const reminder of list){
   const row=doc.createElement('li'),label=doc.createElement('strong'),copy=doc.createElement('p');
   label.textContent=reminder.label+' · '+cycleDate(new win.Date(reminder.day+'T12:00:00Z'));
   copy.textContent=reminder.text;
   const open=doc.createElement('button');open.type='button';open.className='button light small';open.textContent='Open '+reminder.label;
   open.onclick=()=>{notifications.close();root.querySelector('#portal-tab-'+reminder.section)?.click();};
   row.append(label,copy,open);
   if(reminder.kind==='weekly'){
    const done=doc.createElement('button');done.type='button';done.className='button light small';done.textContent='Mark practised';
    done.onclick=()=>{save(complete(identity,'weekly',week));render();};row.append(' ',done);
   }
   agenda.append(row);
  }
  target.append(agenda);
 }
 doc.addEventListener('sb-learning-account-changed',event=>{
  account=event.detail;
  notifications.button.hidden=!account;
  if(!account)notifications.close();
  render();
 });
 doc.addEventListener('sb-learning-mission-complete',event=>{
  const id=doc.documentElement.dataset.hubAccountId,day=event.detail;
  if(id&&/^\d{4}-\d{2}-\d{2}$/.test(day)){save(complete(id,'daily',day));render();}
 });
}
