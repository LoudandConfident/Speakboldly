import {openLearnerAnalysis} from './session-analysis.js?v=session-window-1';
import {mountEnrolledDashboard} from './hub-enrolled-dashboard.js?v=session-window-1';
import {loadNotebookStyle,openPortalSessionNotebook,sessionNotebookReady} from './session-notebook-portal.js?v=session-window-1';
import {notebookElement,noteColor,noteColors} from './session-notebook.js';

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
 const zone=el('section','','sb-personal-zone');
 zone.hidden=true;zone.id='sb-personal-zone';zone.tabIndex=-1;
 const zoneHeading=el('h2','SB Student Zone');
 const identity=el('span','','sn-zone-identity');
 const outside=el('div','','sn-hub-personal');
 const jump=el('button','Go to SB Student Zone ↓','sn-button sn-zone-jump');
 jump.type='button';jump.hidden=true;
 jump.onclick=()=>{zone.focus({preventScroll:true});zone.scrollIntoView({block:'start'});};
 accountBar.after(jump);
 const zoneTitle=el('div','','sn-zone-title');zoneTitle.append(zoneHeading,identity);zone.append(zoneTitle);
 jump.after(outside);
 const grid=host.querySelector('.learning-space-destinations');
 grid?.append(zone);

 let readiness, cardObserver, removeDashboard;
 function mountCards(capabilities) {
  const list=host.querySelector('[data-card-group="enrolled"] .hub-card-group-list');
  if(!list)return false;
  const button=el('button','Session Notes','sn-hub-card sn-hub-card-notes');
  button.type='button';button.setAttribute('aria-haspopup','dialog');
  button.append(el('small','Follow your lesson live and revisit your notes.'));
  button.onclick=()=>openPortalSessionNotebook(doc,{privateNotes:capabilities.privateNotes});
  if(capabilities.notes)list.append(button);
  if(capabilities.analysis){
   const analysis=el('button','Analysis','sn-hub-card sn-hub-card-analysis');analysis.type='button';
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
  outside.replaceChildren();
  zone.hidden=jump.hidden=profile?.role!=='enrolled'||!user?.uid;
  const privateGroups=[...host.querySelectorAll('[data-card-group="enrolled"],[data-card-group="class"]')];
  if(zone.hidden){for(const group of privateGroups)group.hidden=profile?.role==='free';return;}
  for(const group of privateGroups){
   group.hidden=false;zone.append(group);
   if(group.dataset.cardGroup==='enrolled'){
    const label='For '+(profile.nickname||profile.displayName||'you');
    group.querySelector('h4')?.replaceChildren(label);group.setAttribute('aria-label',label);
   }
  }
  const level=String(profile.level||'').replace(/^Level\s+/i,'');
  identity.textContent=[profile.nickname||profile.displayName,level&&('Level '+level)].filter(Boolean).join(' · ');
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
  const swatches=el('div','','sn-sticky-swatches');swatches.setAttribute('role','group');swatches.setAttribute('aria-label','Sticky note color');
  const status=el('small','','sn-sticky-status');status.setAttribute('role','status');
  let saved={};
  try{saved=JSON.parse(win.localStorage.getItem(key)||'{}')||{};}catch{}
  field.value=typeof saved.text==='string'?saved.text:'';
  let color=noteColor(saved.color);
  sticky.dataset.color=color;
  for(const [value,name]of Object.entries(noteColors)){
   const swatch=el('button');swatch.type='button';swatch.dataset.color=value;
   swatch.setAttribute('aria-label',name);swatch.setAttribute('aria-pressed',String(color===value));
   swatch.onclick=()=>{color=value;for(const item of swatches.children)item.setAttribute('aria-pressed',String(item===swatch));save();};
   swatches.append(swatch);
  }
  function save(){
   sticky.dataset.color=color;
   try{
    win.localStorage.setItem(key,JSON.stringify({text:field.value,color}));
    status.textContent='Saved on this device';
   }catch{status.textContent='This browser could not save your reminder.';}
  }
  field.addEventListener('input',save);
  sticky.append(el('strong','My sticky note'),field,swatches,status);

  removeDashboard=mountEnrolledDashboard(doc,host,outside,user,{sticky});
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
