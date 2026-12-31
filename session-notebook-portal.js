import {mountSessionNotebook} from './session-notebook.js';
import {sheetLibraryRequest} from './client-sheet.js?v=shared-sheet-connection-1';
import {hubAccountSession} from './hub-account-session.js';

export function openPortalSessionNotebook(doc,{clientId,sessionId='',role}){
 const coach=role==='coach',win=doc.defaultView;
 const account=coach?null:hubAccountSession(doc);
 if(!coach&&!account)return;
 const dialog=doc.createElement('dialog');dialog.className='sn-dialog';
 dialog.setAttribute('aria-label',coach?'Coach’s lesson notes':'My Session Notes');
 const heading=doc.createElement('h2');heading.textContent=coach?'Coach’s lesson notes':'My Session Notes';
 const exit=doc.createElement('button');exit.type='button';exit.className='sn-dialog-close';exit.textContent='Close';exit.onclick=()=>dialog.close();
 const header=doc.createElement('header');header.append(heading,exit);
 const host=doc.createElement('div');dialog.append(header,host);
 if(!doc.querySelector('[data-session-notebook-style]')){
  const css=doc.createElement('link');css.rel='stylesheet';css.href=new URL('./session-notebook.css',import.meta.url);css.dataset.sessionNotebookStyle='';
  doc.head.append(css);
 }
 const prefix=coach?'sessionNotebookCoach':'sessionNotebookLearner';
 async function request(action,fields){
  if(coach)return sheetLibraryRequest(prefix+action,{clientId,...fields});
  if(hubAccountSession(doc)!==account)throw Error('Sign in to Learning Hub again.');
  const result=await win.fetch(account.endpoint,{
   method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain;charset=UTF-8'},
   body:JSON.stringify({action:prefix+action,idToken:await account.user.getIdToken(),...fields})
  });
  const data=await result.json();
  if(hubAccountSession(doc)!==account)throw Error('Sign in to Learning Hub again.');
  if(!result.ok||!data.ok)throw Error(data.error||'Session Notes is unavailable.');
  return data;
 }
 const view=mountSessionNotebook(host,{role,initialSession:sessionId,service:{
  list:id=>request('List',{sessionId:id}),
  save:(id,fields)=>request('Save',{sessionId:id,...fields}),
  subscribe(listener){
   const timer=win.setInterval(listener,12000);
   return ()=>win.clearInterval(timer);
  }
 }});
 const signout=()=>dialog.close();
 const accountChanged=()=>{if(!coach&&hubAccountSession(doc)!==account)dialog.close();};
 dialog.addEventListener('close',()=>{
  view.close();doc.removeEventListener('portal-sign-out',signout);doc.removeEventListener('student-portal-locking',signout);doc.removeEventListener('sb-learning-account-changed',accountChanged);dialog.remove();
 },{once:true});
 doc.addEventListener('portal-sign-out',signout);
 doc.addEventListener('student-portal-locking',signout);
 doc.addEventListener('sb-learning-account-changed',accountChanged);
 doc.body.append(dialog);dialog.showModal();
}
