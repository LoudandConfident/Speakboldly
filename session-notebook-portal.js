import {notebookElement,noteColor,noteColorChoice} from './session-notebook.js';
import {sheetLibraryRequest} from './client-sheet.js?v=shared-sheet-connection-1';
import {hubAccountSession} from './hub-account-session.js';

export function loadNotebookStyle(doc) {
 if(doc.querySelector('[data-session-notebook-style]'))return;
 const css=doc.createElement('link');
 css.rel='stylesheet';css.href=new URL('./session-notebook.css?v=analysis-2',import.meta.url);
 css.dataset.sessionNotebookStyle='';doc.head.append(css);
}

export async function sessionNotebookReady(win,endpoint) {
 const result=await win.fetch(endpoint,{
  method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain;charset=UTF-8'},
  body:JSON.stringify({action:'sessionNotebookStatus'}),signal:win.AbortSignal?.timeout(8000)
 });
 const data=await result.json();
 return result.ok&&data.ok===true?{notes:data.version===2,analysis:data.analysisVersion===1}:null;
}

export function openPortalSessionNotebook(doc,{clientId,sessionId='',role}) {
 const coach=role==='coach',win=doc.defaultView;
 const account=coach?null:hubAccountSession(doc);
 if(!coach&&(!account||doc.querySelector('#portal-content')?.dataset.accountRole!=='enrolled'))return;
 if(doc.querySelector('.sn-dialog[open]'))return;
 loadNotebookStyle(doc);
 const el=(tag,text,cls)=>notebookElement(doc,tag,text,cls);
 const dialog=el('dialog','','sn-dialog');
 dialog.setAttribute('aria-labelledby','live-notebook-heading');
 const heading=el('h2',coach?'Lesson notes':'Session Notes');
 heading.id='live-notebook-heading';
 const badge=el('span','','sn-live-badge');
 const header=el('header','','sn-header');
 const exit=el('button','Close','sn-button');exit.type='button';
 header.append(heading,badge,exit);
 const host=el('div','','sn-notebook');
 const status=el('p','Loading session notes…','sn-status');status.setAttribute('role','status');
 const meta=el('p','','sn-meta');
 const chooser=el('select');chooser.setAttribute('aria-label','Session');
 chooser.hidden=true;
 const pad=el('div','','sn-pad');pad.hidden=true;
 host.append(meta,chooser,pad,status);dialog.append(header,host);
 const note=el('textarea');note.maxLength=coach?12000:6000;note.rows=7;
 note.setAttribute('aria-label',coach?'What we covered':'My notes');
 const reminder=el('textarea');reminder.rows=2;reminder.maxLength=300;reminder.setAttribute('aria-label','Sticky reminder');
 const sticky=el('aside','','sn-sticky');sticky.append(el('strong','Sticky reminder'));
 const colors=noteColorChoice(doc);
 const clock=win.setTimeout.bind(win);
 let epoch=0,current=null,desiredSession=sessionId,mine=false,alive=true,timer,interval,revision=0,change=0,savedChange=0,inFlight,closing=false;
 let editorActive=false,polling=false;

 async function request(action,fields={}) {
  if(coach)return sheetLibraryRequest('sessionNotebookCoach'+action,{clientId,sessionId,...fields});
  if(hubAccountSession(doc)!==account)throw Error('Sign in again to open Session Notes.');
  const result=await win.fetch(account.endpoint,{
   method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain;charset=UTF-8'},
   body:JSON.stringify({action:'sessionNotebookLearnerList',idToken:await account.user.getIdToken(),sessionId:desiredSession}),
   signal:win.AbortSignal?.timeout(12000)
  });
  const data=await result.json();
  if(hubAccountSession(doc)!==account)throw Error('Sign in again to open Session Notes.');
  if(!result.ok||!data.ok)throw Error(data.error||'Session Notes is unavailable.');
  return data;
 }

 function report(error) {
  status.textContent=error.message||'Could not connect to Session Notes. Try again.';
 }

 function persistPrivate() {
  if(!current)return;
  try {
   win.localStorage.setItem(privateKey(),note.value);
   status.textContent='My notes saved on this device.';
  } catch {
   status.textContent='This browser could not save your notes.';
  }
 }
 function privateKey(){return 'sb-lesson-my-notes:'+account.user.uid+':'+current.id;}

 function drawLearner() {
  pad.replaceChildren();
  if(!current){badge.textContent='';pad.hidden=true;return;}
  const shared=current.coach;
  badge.textContent=shared.live?'Live':shared.opened?'Available':'Waiting';
  pad.hidden=false;
  if(mine) {
   const label=el('label','Only you can see these notes. They’re saved on this device.');
   label.append(note);pad.append(label);
   try{note.value=win.localStorage.getItem(privateKey())||'';}catch{note.value='';}
   return;
  }
  if(!shared.opened){pad.append(el('p','Your coach hasn’t opened the lesson notes yet.','sn-waiting'));return;}
  if(shared.reminder){
   sticky.dataset.color=noteColor(shared.color);
   sticky.replaceChildren(el('strong','Sticky reminder'),el('p',shared.reminder));pad.append(sticky);
  }
  pad.append(el('p',shared.notes||'Your coach has opened the notes.','sn-reading'));
 }

 const tabs=el('div','','sn-tabs');
 if(!coach){
  for(const [personal,title] of [[false,'Coach’s notes'],[true,'My notes']]){
   const button=el('button',title,'sn-button');button.type='button';
   button.setAttribute('aria-pressed',String(!personal));
   button.onclick=()=>{
    if(mine===personal)return;
    if(mine)persistPrivate();
    mine=personal;
    for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab===button));
    status.textContent='';drawLearner();
   };
   tabs.append(button);
  }
  pad.before(tabs);
 }

 async function refreshLearner() {
  const requestId=++epoch;
  const data=await request('List');
  if(!alive||requestId!==epoch)return;
  const old=current;
  current=data.session;
  desiredSession=current?.id||'';
  const options=data.sessions||[];
  if(chooser.options.length!==options.length||options.some((item,index)=>chooser.options[index]?.value!==item.id)){
   chooser.replaceChildren(...options.map(item=>new win.Option(item.label,item.id)));
  }
  chooser.value=desiredSession;chooser.hidden=options.length<2;
  tabs.hidden=!current;
  meta.textContent=current?.label||'Your appointments will appear here when they’re booked.';
  const changed=old?.id!==current?.id||old?.coach.notes!==current?.coach.notes||
   old?.coach.reminder!==current?.coach.reminder||old?.coach.color!==current?.coach.color||
   old?.coach.opened!==current?.coach.opened;
  if(old?.id!==current?.id||(!mine&&changed))drawLearner();
  else if(current)badge.textContent=current.coach.live?'Live':current.coach.opened?'Available':'Waiting';
  if(!mine)status.textContent='';
 }

 chooser.onchange=()=>{
  if(mine)persistPrivate();
  desiredSession=chooser.value;
  pad.inert=true;
  void refreshLearner().catch(report).finally(()=>{pad.inert=false;});
 };

 async function startCoach() {
  const result=await request('Open');
  if(!alive)return;
  const shared=result.session.coach;
  revision=shared.revision;
  meta.textContent=result.session.label;
  badge.textContent='Live';
  note.value=shared.notes;reminder.value=shared.reminder;colors.select.value=noteColor(shared.color);
  sticky.dataset.color=colors.select.value;
  const field=el('label','What we covered');field.append(note);
  sticky.append(reminder,colors.label);pad.append(sticky,field);pad.hidden=false;
  editorActive=true;status.textContent='The learner can now see these notes.';
 }

 function saveCoach(action) {
  const version=change;
  status.textContent='Saving…';
  return request(action,{revision,notes:note.value,reminder:reminder.value,color:colors.select.value}).then(result=>{
   revision=result.session.coach.revision;
   savedChange=version;
   status.textContent='Saved';
  });
 }

 function autosave() {
  if(closing||inFlight||change===savedChange)return;
  inFlight=saveCoach('Save').catch(report).finally(()=>{
   inFlight=null;
   if(!closing&&change>savedChange&&status.textContent==='Saved')autosave();
  });
 }
 function changed() {
  change++;status.textContent='Saving…';
  sticky.dataset.color=colors.select.value;
  win.clearTimeout(timer);timer=clock(autosave,700);
 }
 note.addEventListener('input',coach?changed:persistPrivate);
 if(coach){
  reminder.addEventListener('input',changed);
  colors.select.addEventListener('change',changed);
 }

 async function close() {
  if(closing)return;
  if(!coach||!editorActive){if(mine)persistPrivate();dialog.close();return;}
  closing=true;exit.disabled=true;pad.inert=true;win.clearTimeout(timer);
  try{
   await inFlight;
   await saveCoach('Close');
   dialog.close();
  }catch(error){report(error);}
  finally{closing=false;pad.inert=false;exit.disabled=false;}
 }
 exit.onclick=()=>void close();
 dialog.addEventListener('cancel',event=>{event.preventDefault();void close();});
 const signout=()=>{if(coach){dialog.close();return;}if(mine)persistPrivate();dialog.close();};
 const accountChanged=()=>{if(!coach&&hubAccountSession(doc)!==account)signout();};
 dialog.addEventListener('close',()=>{
  alive=false;win.clearTimeout(timer);win.clearInterval(interval);
  doc.removeEventListener('portal-sign-out',signout);
  doc.removeEventListener('student-portal-locking',signout);
  doc.removeEventListener('sb-learning-account-changed',accountChanged);
  dialog.remove();
 },{once:true});
 doc.addEventListener('portal-sign-out',signout);
 doc.addEventListener('student-portal-locking',signout);
 doc.addEventListener('sb-learning-account-changed',accountChanged);
 if(coach)exit.disabled=true;
 doc.body.append(dialog);dialog.showModal();
 if(coach)void startCoach().catch(report).finally(()=>{exit.disabled=false;});
 else{
  const poll=()=>{
   if(doc.hidden||polling||pad.inert)return;
   polling=true;
   void refreshLearner().catch(report).finally(()=>{polling=false;});
  };
  poll();interval=win.setInterval(poll,5000);
 }
}
