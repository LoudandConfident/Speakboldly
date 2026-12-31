import {MATERIAL_FOLDERS} from './material-library.js?v=hub-148';
import {clientSheetConnected,sheetLibraryRequest} from './client-sheet.js?v=shared-sheet-connection-1';
import {cairoToday} from './admin-calendar.js?v=confirmation-duration-1';

const title='This month’s passwords';
const labels=new Map([
 ['material','SB Student Zone'],['exercises','Practice Zone'],['listening','Listening'],['exams','Speak Boldly exams'],
 ['other-exams','Other curriculum exams'],['library','Program folders'],['mission','Daily Challenge'],
 ['monthly','Culture Corner'],['studio','SB Studio']
]);
const formatMonth=new Intl.DateTimeFormat('en',{month:'long',year:'numeric',timeZone:'UTC'});
const words=value=>value.replace(/[-_]+/g,' ').replace(/^./,initial=>initial.toUpperCase());

export function initializeMonthlyPasswords(doc,isUnlocked){
 const win=doc.defaultView;
 const make=(tag,text)=>{const node=doc.createElement(tag);if(text)node.textContent=text;return node;};
 const control=(label,action)=>{
  const button=make('button',label);button.type='button';button.className='button light small';button.onclick=action;return button;
 };
 const dialog=make('dialog');dialog.className='instructor-password-dialog';dialog.id='instructor-monthly-passwords';
 const heading=make('h2',title);heading.id='instructor-password-heading';dialog.setAttribute('aria-labelledby',heading.id);
 const monthLabel=make('p'),groups=make('div'),status=make('p');status.setAttribute('role','status');
 const refreshButton=control('Refresh',refresh),closeButton=control('Close',()=>dialog.close());
 const actions=make('div');actions.className='instructor-password-actions';actions.append(refreshButton,closeButton);
 const header=make('div');header.className='instructor-password-header';header.append(heading,monthLabel,actions);
 dialog.append(header,status,groups);
 const button=control(title,()=>{
  if(!isUnlocked()||dialog.open)return;
  dialog.showModal();void refresh();
 });
 button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls',dialog.id);
 let generation=0,busy=false,shownMonth='';

 function render(entries){
  const byFolder=new Map();
  const byKey=new Map(entries.map(entry=>[entry.key,entry]));
  for(const entry of entries){
   if(typeof entry.key!=='string')continue;
   const [folder,level]=entry.key.split(':',2);
   const name=folder==='library'&&level?(MATERIAL_FOLDERS.find(item=>item.id===level)?.title||words(level)):
    level?(/^\d+$/.test(level)?'Level '+Number(level):words(level)):labels.get(folder)||words(folder);
   if(!byFolder.has(folder))byFolder.set(folder,[]);
   byFolder.get(folder).push({name,entry});
  }
  const rendered=[];
  for(const folder of new Set([...labels.keys(),...byFolder.keys()])){
   const entries=byFolder.get(folder);if(!entries)continue;
   const section=make('section'),groupLabel=labels.get(folder)||words(folder);
   const table=make('dl');section.append(make('h3',groupLabel),table);
   for(const {name,entry} of entries.sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true}))){
    const row=make('div'),description=make('dd'),effective=byKey.get(entry.accessGroup)||entry;
    const password=typeof effective.password==='string'&&/^\d{4,6}$/.test(effective.password)?effective.password:'';
    const term=make('dt',name);
    const protectedFolder=entry.protected!==false&&effective.protected!==false;
    const available=entry.available!==false&&entry.enabled!==false;
    if(password&&protectedFolder){
     const code=make('code',password),copy=control('Copy',async()=>{
      if(!isUnlocked()||!dialog.open)return;
      try{await win.navigator.clipboard.writeText(password);if(dialog.open&&isUnlocked())status.textContent=groupLabel+' · '+name+' copied.';}
      catch{if(dialog.open&&isUnlocked())status.textContent='Select the password to copy it.';}
     });
     copy.setAttribute('aria-label','Copy '+groupLabel+' '+name+' password');description.append(code,copy);
     if(!available)term.append(make('small',' · Unavailable'));
    }else description.textContent=!available?'Unavailable':protectedFolder?'No password returned':'Free access';
    row.append(term,description);table.append(row);
   }
   rendered.push(section);
  }
  groups.replaceChildren(...rendered);
  if(!rendered.length)status.textContent='No folder passwords were returned.';
 }
 async function refresh(){
  if(!isUnlocked()||!dialog.open||busy)return;
  const month=cairoToday().slice(0,7);
  const current=++generation;
  shownMonth=month;
  monthLabel.textContent=formatMonth.format(new Date(month+'-01T12:00:00Z'))+' · Cairo time';
  groups.replaceChildren();
  if(!clientSheetConnected()){status.textContent='Connect your Clients sheet to view the passwords.';return;}
  busy=true;refreshButton.disabled=true;status.textContent='Loading passwords…';
  try{
   const result=await sheetLibraryRequest('hubAccessOwnerSettings');
   if(current!==generation||!isUnlocked()||!dialog.open)return;
   if(result.month!==cairoToday().slice(0,7)||!Array.isArray(result.entries))throw Error('The current month’s settings could not be read. Refresh to try again.');
   status.textContent='';render(result.entries);
  }catch(error){if(current===generation&&dialog.open)status.textContent=error.message;}
  finally{if(current===generation){busy=false;refreshButton.disabled=false;}}
 }
 function clear(){
  generation++;busy=false;shownMonth='';refreshButton.disabled=false;
  monthLabel.textContent='';groups.replaceChildren();status.textContent='';
 }
 function checkMonth(){
  if(dialog.open&&isUnlocked()&&shownMonth!==cairoToday().slice(0,7))void refresh();
 }
 dialog.addEventListener('close',()=>{if(!dialog.open)clear();});
 doc.addEventListener('visibilitychange',checkMonth);
 doc.addEventListener('client-sheet-configured',()=>{if(dialog.open)void refresh();});
 const timer=win.setInterval(checkMonth,30000);
 win.addEventListener('pagehide',event=>{if(!event.persisted)win.clearInterval(timer);});
 return {button,dialog,lock(){if(dialog.open)dialog.close();clear();}};
}
