import {openLearnerAnalysis} from './session-analysis.js?v=analysis-1';
import {mountEnrolledDashboard} from './hub-enrolled-dashboard.js?v=analysis-1';
import {loadNotebookStyle,openPortalSessionNotebook,sessionNotebookReady} from './session-notebook-portal.js?v=live-notes-2';
import {notebookElement,noteColor,noteColorChoice} from './session-notebook.js';

const learningQuotes=[
 'A sentence you use is worth more than ten you only memorise.',
 'Give yourself time to think. A good pause belongs in a good conversation.',
 'Use one new phrase today. Give it a place in your own life.',
 'A mistake can show you exactly what to practise next.',
 'A short conversation can take you further than a long list of words.',
 'Read it out loud. Then try saying it in your own words.',
 'Keep one example you are proud of from every lesson.'
];

export function initializeHubSessionNotes(doc,host,accountBar,endpoint) {
 const win=doc.defaultView;
 const el=(tag,text,cls)=>notebookElement(doc,tag,text,cls);
 const outside=el('div','','sn-hub-personal');
 outside.hidden=true;
 accountBar.after(outside);

 let readiness, cardObserver, removeDashboard;
 function mountCards(capabilities) {
  const list=host.querySelector('[data-card-group="enrolled"] .hub-card-group-list');
  if(!list)return false;
  const button=el('button','Session Notes','sn-hub-card');
  button.type='button';button.setAttribute('aria-haspopup','dialog');
  button.append(el('small','Follow your lesson live and revisit your notes.'));
  button.onclick=()=>openPortalSessionNotebook(doc,{role:'learner'});
  if(capabilities.notes)list.append(button);
  if(capabilities.analysis){
   const analysis=el('button','Analysis','sn-hub-card');analysis.type='button';
   analysis.setAttribute('aria-haspopup','dialog');
   analysis.append(el('small','My Language Profile, goals and progress.'));
   analysis.onclick=()=>void openLearnerAnalysis(doc);
   list.append(analysis);
  }
  cardObserver?.disconnect();
  return true;
 }

 function render(profile,user) {
  cardObserver?.disconnect();
  removeDashboard?.();
  host.querySelectorAll('.sn-hub-card').forEach(card=>card.remove());
  outside.replaceChildren();outside.hidden=!profile||!user?.uid;
  if(outside.hidden)return;
  loadNotebookStyle(doc);
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
  const part=name=>today.find(item=>item.type===name).value;
  const day=Math.floor(Date.UTC(Number(part('year')),Number(part('month'))-1,Number(part('day')))/86400000);
  const quote=el('div','','sn-student-quote');
  quote.append(el('strong','Today’s student quote'),el('p',learningQuotes[day%learningQuotes.length]));
  outside.append(quote);

  const key='sb-hub-sticky-note:'+user.uid;
  const sticky=el('aside','','sn-sticky');
  const field=el('textarea');field.rows=2;field.maxLength=300;
  field.setAttribute('aria-label','My sticky note');field.placeholder='Something to remember…';
  const colors=noteColorChoice(doc);
  const status=el('small','','sn-sticky-status');status.setAttribute('role','status');
  let saved={};
  try{saved=JSON.parse(win.localStorage.getItem(key)||'{}')||{};}catch{}
  field.value=typeof saved.text==='string'?saved.text:'';
  sticky.dataset.color=colors.select.value=noteColor(saved.color);
  function save(){
   sticky.dataset.color=colors.select.value;
   try{
    win.localStorage.setItem(key,JSON.stringify({text:field.value,color:colors.select.value}));
    status.textContent='Saved on this device';
   }catch{status.textContent='This browser could not save your reminder.';}
  }
  field.addEventListener('input',save);colors.select.addEventListener('change',save);
  sticky.append(el('strong','My sticky note'),field,colors.label,status);outside.append(sticky);

  if(profile.role!=='enrolled')return;
  removeDashboard=mountEnrolledDashboard(doc,host,outside,user);
  const renderToken=quote;
  readiness||=sessionNotebookReady(win,endpoint).catch(()=>null);
  void readiness.then(ready=>{
   if(!ready?.notes&&!ready?.analysis){readiness=null;return;}
   if(!outside.contains(renderToken)||mountCards(ready))return;
   cardObserver=new win.MutationObserver(()=>mountCards(ready));
   cardObserver.observe(host,{childList:true,subtree:true});
  });
 }
 return render;
}
