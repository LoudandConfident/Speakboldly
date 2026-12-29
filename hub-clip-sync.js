import {hubAccountSession} from './hub-account-session.js';
import {createClipResumeStore} from './hub-personalization.js';

export function createHubClipSync(doc,id,{onSyncError=()=>{}}={}){
 const account=hubAccountSession(doc);
 if(!account?.endpoint||!account.user.uid)return null;
 const win=doc.defaultView;
 let storage;
 try{storage=win.localStorage;}catch{}
 const local=createClipResumeStore(storage,account.user.uid);
 let position=local.read(id),revision=null,pending=null,writing=false,conflict=false,auth;
 const stillSignedIn=()=>hubAccountSession(doc)===account;
 async function send(action,fields={},keepalive=false){
  const idToken=auth=await account.user.getIdToken();
  return request(action,idToken,fields,keepalive);
 }
 async function request(action,idToken,fields,keepalive){
  const result=await win.fetch(account.endpoint,{
   method:'POST',credentials:'omit',keepalive,headers:{'Content-Type':'text/plain;charset=UTF-8'},
   body:JSON.stringify({action,idToken,clip:id,...fields}),
   ...(keepalive?{}:{signal:win.AbortSignal?.timeout?.(7000)})
  });
  const data=await result.json();
  if(!result.ok||!data.ok||!Number.isSafeInteger(data.revision)||data.revision<0||
     !Number.isSafeInteger(data.position)||data.position<0||data.position>86400)throw Error('Video progress unavailable');
  return data;
 }
 async function load(){
  try{
   const result=await send('learningHubVideoProgressGet');
   revision=result.revision;
   if(revision){position=result.position;local.save(id,position);}
  }catch{
   onSyncError('Video progress could not sync. This browser can still remember your place.');
  }
  return position;
 }
 async function flush(keepalive=false){
  if(!pending||conflict||revision===null||(!keepalive&&writing)||!stillSignedIn())return;
  const update=pending;
  const fields={revision,position:update.position};
  if(keepalive){
   // Send while the page is still active. The revision check makes a duplicate harmless.
   if(auth)void request('learningHubVideoProgressSave',auth,fields,true).catch(()=>{});
   return;
  }
  writing=true;
  try{
   const result=await send('learningHubVideoProgressSave',fields,true);
   revision=result.revision;
   conflict=result.conflict===true;
   if(conflict){
    position=result.position;
    local.save(id,position);
    pending=null;
    onSyncError('This video was updated on another device. Reopen the scene to use the latest saved place.');
    return;
   }
   if(pending===update)pending=null;
  }catch{
   onSyncError('Video progress could not sync yet. Your place is saved in this browser.');
   return;
  }finally{
   writing=false;
  }
  if(pending)void flush();
 }
 return {
  load,
  read:()=>position,
  save(_id,time,duration,{immediate=false,keepalive=false}={}){
   if(!Number.isFinite(time)||time<0||time>86400||conflict||!stillSignedIn())return;
   const next=time<5||(Number.isFinite(duration)&&duration>0&&time>=duration-3)?0:Math.floor(time);
   if(next!==position){
    position=next;
    local.save(id,time,duration);
    pending={position};
   }
   if(immediate||pending)void flush(keepalive);
  }
 };
}
