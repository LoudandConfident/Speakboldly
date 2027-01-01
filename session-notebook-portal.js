import {notebookElement,noteColor} from './session-notebook.js';
import {hubAccountSession} from './hub-account-session.js';

export function loadNotebookStyle(doc) {
 if(doc.querySelector('[data-session-notebook-style]'))return;
 const css=doc.createElement('link');
 css.rel='stylesheet';css.href=new URL('./session-notebook.css?v=session-window-1',import.meta.url).href;
 css.dataset.sessionNotebookStyle='';doc.head.append(css);
}

export async function sessionNotebookReady(win,endpoint) {
 const result=await win.fetch(endpoint,{
  method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain;charset=UTF-8'},
  body:JSON.stringify({action:'sessionNotebookStatus'}),signal:win.AbortSignal?.timeout(8000)
 });
 const data=await result.json();
 return result.ok&&data.ok===true?{notes:data.version>=2,privateNotes:data.version>=3,analysis:data.analysisVersion===1}:null;
}

export function openPortalSessionNotebook(doc,{privateNotes=false}={}) {
 const account=hubAccountSession(doc),win=doc.defaultView;
 if(!account||doc.querySelector('#portal-content')?.dataset.accountRole!=='enrolled'||doc.querySelector('.sn-session-library[open]'))return;
 loadNotebookStyle(doc);
 const el=(tag,text,cls)=>notebookElement(doc,tag,text,cls);
 const dialog=el('dialog','','sn-dialog sn-session-library'),heading=el('h2','Sessions');
 heading.id='sn-library-title';dialog.setAttribute('aria-labelledby',heading.id);
 const close=el('button','Close','sn-button');close.type='button';
 const header=el('header','','sn-header');header.append(heading,close);
 const body=el('div','','sn-notebook'),status=el('p','Loading sessions…','sn-status');status.setAttribute('role','status');
 const chooser=el('select');chooser.setAttribute('aria-label','Choose a session');chooser.hidden=true;
 const columns=el('div','','sn-lesson-columns');columns.hidden=true;
 const shared=el('section','','sn-coach-pane'),personal=el('label','My notes','sn-personal-pane');
 const text=el('textarea');text.rows=9;text.maxLength=12000;
 const saved=el('small','Only you can see these notes.','sn-private-status');saved.setAttribute('role','status');
 personal.append(text,saved);columns.append(shared,personal);
 body.append(chooser,status,columns);dialog.append(header,body);
 let current,desired='',revision=0,dirty=false,pending,polling=false,switching=false,timer,interval,lastShared='';

 async function request(action,values){
  if(hubAccountSession(doc)!==account)throw Error('Sign in again to open your sessions.');
  const result=await win.fetch(account.endpoint,{
   method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain;charset=UTF-8'},
   body:JSON.stringify({action:'sessionNotebookLearner'+action,idToken:await account.user.getIdToken(),...values}),
   signal:win.AbortSignal?.timeout(12000)
  });
  const data=await result.json();
  if(hubAccountSession(doc)!==account)throw Error('Sign in again to open your sessions.');
  if(!result.ok||data.ok!==true)throw Error(data.error||'Session notes are unavailable.');
  return data;
 }
 function storageKey(){return 'sb-lesson-my-notes:'+account.user.uid+':'+current.id;}
 function paintShared(session){
  const note=session.coach,signature=JSON.stringify([session.label,note]);
  if(signature===lastShared)return;
  lastShared=signature;shared.dataset.color=noteColor(note.color);
  const badge=el('span',note.live?'Live':note.opened?'Saved':'Waiting','sn-live-badge');
  const title=el('h3',note.title||'Coach’s notes');
  const text=el('p',note.opened?(note.notes||'Your coach has opened the notes.'):'Your coach hasn’t opened these notes yet.','sn-reading');
  if(Array.isArray(note.rich)&&note.rich.length&&note.rich.map(run=>run.text).join('')===note.notes){
   text.replaceChildren();
   for(const run of note.rich){
    const line=el('span',run.text);
    if(run.bold)line.style.fontWeight='700';
    if(run.underline)line.style.textDecoration='underline';
    if(run.highlight)line.style.background='#f5eab0';
    text.append(line);
   }
  }
  shared.replaceChildren(title,badge,text);
  if(note.reminder)shared.append(el('p',note.reminder,'sn-coach-reminder'));
 }
 function drawChoices(sessions){
  const signature=JSON.stringify(sessions.map(item=>[item.id,item.level,item.chapter,item.title,item.label]));
  if(chooser.dataset.sessions===signature)return;
  chooser.dataset.sessions=signature;chooser.replaceChildren();
  const groups=new Map();
  for(const session of sessions){
   const key=[session.level&&('Level '+String(session.level).replace(/^Level\s+/i,'')),session.chapter].filter(Boolean).join(' · ')||'Sessions';
   let group=groups.get(key);
   if(!group){group=el('optgroup');group.label=key;groups.set(key,group);chooser.append(group);}
   group.append(new win.Option([session.label,session.title].filter(Boolean).join(' · '),session.id));
  }
 }
 async function refresh(){
  if(!dialog.open||polling||doc.hidden)return;
  polling=true;
  const requested=desired;
  try{
   const data=await request('List',{sessionId:requested});
   if(!dialog.open||requested!==desired)return;
   drawChoices(data.sessions||[]);
   const next=data.session;
   chooser.hidden=!next;columns.hidden=!next;
   status.textContent=next?.label||'Your sessions will appear here as soon as your coach opens the notes.';
   if(!next){current=null;return;}
   chooser.value=next.id;
   if(current?.id!==next.id){
    desired=next.id;current=next;revision=next.myNotes?.revision||0;
    let legacy='';try{legacy=win.localStorage.getItem(storageKey())||'';}catch{}
    text.value=next.myNotes?.revision?next.myNotes.text:legacy;
    dirty=false;lastShared='';
    saved.textContent='Only you can see these notes.';
   }
   personal.hidden=next.coach.opened!==true;
   paintShared(next);
  }catch(error){status.textContent=error.message;}
  finally{polling=false;}
 }
 function persist(){
  if(!current||!dirty)return Promise.resolve(true);
  if(pending)return pending;
  const value=text.value;
  dirty=false;
  const write=async()=>{
   try{
    win.localStorage.setItem(storageKey(),value);
   }catch(error){if(!privateNotes)throw error;}
   if(!privateNotes){saved.textContent='Saved on this device.';return;}
   const data=await request('Save',{sessionId:current.id,revision,text:value});
   revision=data.session.myNotes.revision;saved.textContent='Saved to your account.';
  };
  pending=write().then(()=>true).catch(error=>{
   dirty=true;saved.textContent=error.message||'Could not save your notes. Try again.';return false;
  }).finally(()=>{pending=null;if(dirty&&text.value!==value&&!switching)void persist();});
  return pending;
 }
 text.oninput=()=>{
  dirty=true;saved.textContent='Saving…';
  win.clearTimeout(timer);timer=win.setTimeout(()=>void persist(),600);
 };
 async function leave(next){
  if(switching)return;
  switching=true;text.disabled=true;close.disabled=true;chooser.disabled=true;
  win.clearTimeout(timer);
  try{
   await pending;
   if(!await persist()){chooser.value=current?.id||'';return;}
   if(next){
    while(polling&&dialog.open)await new Promise(resolve=>win.setTimeout(resolve,35));
    desired=next;await refresh();
   }else dialog.close();
  }finally{switching=false;text.disabled=false;close.disabled=false;chooser.disabled=false;}
 }
 chooser.onchange=()=>void leave(chooser.value);
 close.onclick=()=>void leave('');
 dialog.addEventListener('cancel',event=>{event.preventDefault();void leave('');});
 const signout=()=>{if(dialog.open)dialog.close();};
 const accountChanged=()=>{if(hubAccountSession(doc)!==account)signout();};
 doc.addEventListener('sb-learning-account-changed',accountChanged);
 doc.addEventListener('portal-sign-out',signout);
 doc.addEventListener('student-portal-locking',signout);
 dialog.addEventListener('close',()=>{
  if(dirty&&current)try{win.localStorage.setItem(storageKey(),text.value);}catch{}
  win.clearInterval(interval);win.clearTimeout(timer);
  doc.removeEventListener('sb-learning-account-changed',accountChanged);
  doc.removeEventListener('portal-sign-out',signout);
  doc.removeEventListener('student-portal-locking',signout);
  dialog.remove();
 },{once:true});
 doc.body.append(dialog);dialog.showModal();
 void refresh();interval=win.setInterval(refresh,4000);
}
