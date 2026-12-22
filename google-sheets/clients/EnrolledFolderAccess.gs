// Enrolled access for SB Student Zone and Practice Zone only.
// Requires the registered client email and the existing instructor-managed folder password.
var SB_ENROLLED_ACCESS_INSTALLED=false;
var SB_ENROLLED_ROSTER=null;
function sbEnrolledAccessGroup(key){return /^exercises:(?:[1-9]|1[0-2])$/.test(String(key))?'exercises:1':String(key);}
function sbEnrolledAccessKey(key){return /^(?:material|listening|exercises):(?:[1-9]|1[0-2])$/.test(String(key))||/^library:[a-z-]+$/.test(String(key));}
function sbEnrolledEmail(value){return String(value||'').trim().toLowerCase();}
function sbEnrolledRoster(){
 if(SB_ENROLLED_ROSTER)return SB_ENROLLED_ROSTER;
 const sheet=sbExamBook().getSheetByName('Clients');
 const rows=sheet&&sheet.getLastRow()>1?sheet.getRange(2,1,sheet.getLastRow()-1,15).getValues():[];
 SB_ENROLLED_ROSTER=rows.filter(row=>row[0]&&sbEnrolledEmail(row[2])).map(row=>({
  id:String(row[0]),email:sbEnrolledEmail(row[2]),displayName:String(row[1]||'').replace(/^'/,'').trim(),active:row[14]!==false&&String(row[14]).toLowerCase()!=='false'
 }));
 return SB_ENROLLED_ROSTER;
}
function sbEnrolledFind(email){
 const matches=sbEnrolledRoster().filter(client=>client.active&&client.email===email);
 return matches.length===1?matches[0]:null;
}
function sbEnrolledLogin(data){
 const key=sbEnrolledAccessGroup(data.group),entry=sbHubEntry(key),browser=String(data.browserId||'');
 if(!/^[a-zA-Z0-9-]{10,100}$/.test(browser))throw Error('Reload the page and try again.');
 if(!entry.enabled||!entry.available)throw Error('This folder is currently unavailable.');
 const lock=LockService.getScriptLock();lock.waitLock(20000);
 try{
  const cache=CacheService.getScriptCache(),attemptKey='enrolled-hub-tries:'+sbExamHash(browser+':'+key+':'+entry.version);let tries={count:0,lockedUntil:0};
  try{tries=JSON.parse(cache.get(attemptKey)||'null')||tries;}catch{}
  if(tries.lockedUntil>Date.now())return response({ok:false,error:'Two incorrect attempts. Try again in 15 minutes.',attemptsRemaining:0,lockedUntil:tries.lockedUntil});
  if(tries.lockedUntil)tries={count:0,lockedUntil:0};
  const email=sbEnrolledEmail(data.username||data.email),password=String(data.password||'');
  const accountKey='enrolled-hub-account:'+sbExamHash(email+':'+key);let account={count:0,lockedUntil:0};try{account=JSON.parse(cache.get(accountKey)||'null')||account;}catch{}if(account.lockedUntil>Date.now())return response({ok:false,error:'Access is temporarily paused. Try again in 15 minutes.',lockedUntil:account.lockedUntil});if(account.lockedUntil)account={count:0,lockedUntil:0};
  const client=email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)?sbEnrolledFind(email):null;
  if(!client||password!==entry.password){account.count++;if(account.count>=10)account.lockedUntil=Date.now()+15*60000;cache.put(accountKey,JSON.stringify(account),900);tries.count++;if(tries.count>=2)tries.lockedUntil=Date.now()+15*60000;cache.put(attemptKey,JSON.stringify(tries),900);return response({ok:false,error:tries.lockedUntil?'Two incorrect attempts. Try again in 15 minutes.':'Check your registered email and folder password.',attemptsRemaining:Math.max(0,2-tries.count),lockedUntil:tries.lockedUntil||0});}
  cache.remove(attemptKey);cache.remove(accountKey);const token=Utilities.getUuid()+Utilities.getUuid(),expires=Date.now()+6*60*60000;
  cache.put('hub-grant:'+sbExamHash(token),JSON.stringify({key,version:entry.version,passwordHash:sbExamHash(entry.password),expires,enrollmentClientId:client.id,enrollmentEmail:client.email,enrollmentVerified:true}),21600);
  return response({ok:true,grant:token,expires,version:entry.version,enrollmentVerified:true,studentId:client.id,displayName:client.displayName});
 }finally{lock.releaseLock();}
}
function sbInstallEnrolledLearningAccess(event){
 if(SB_ENROLLED_ACCESS_INSTALLED)return;
 if(typeof SB_INLINE_PROGRAM_FOLDERS!=='undefined'&&Array.isArray(SB_INLINE_PROGRAM_FOLDERS)&&!Object.isFrozen(SB_INLINE_PROGRAM_FOLDERS)&&!SB_INLINE_PROGRAM_FOLDERS.includes('business-english'))SB_INLINE_PROGRAM_FOLDERS.push('business-english');
 if(typeof sbOtherInstallAccess==='function')sbOtherInstallAccess();else if(typeof sbInlineFolderInstall==='function')sbInlineFolderInstall();
 let action='';try{action=JSON.parse(event?.postData?.contents||'{}').action||'';}catch{}
 const entry=sbHubEntry,snapshot=sbHubSnapshot,allowed=sbHubAllowed,publicAccess=sbHubPublic;
 sbHubEntry=function(key,state){const value=entry(key,state);if(sbEnrolledAccessKey(key)){const group=sbEnrolledAccessGroup(key),base=group===key?value:entry(group,state);return {...value,enabled:true,available:true,protected:true,requiresEnrollment:true,enrollmentAccessVersion:2,accessGroup:group,password:base.password,version:base.version+':enrolled-v2'};}if(['mission','monthly','studio'].includes(key))return {...value,protected:false,mode:'free'};return value;};
 sbHubSnapshot=function(owner){return {...snapshot(owner),enrollmentAccessVersion:2};};
 sbHubPublic=function(data){return data.action==='hubLevelLogin'&&sbEnrolledAccessKey(data.group)?sbEnrolledLogin(data):publicAccess(data);};
 sbHubAllowed=function(requested,token){
  if(!sbEnrolledAccessKey(requested))return allowed(requested,token);
  const key=sbEnrolledAccessGroup(requested),value=sbHubEntry(key);if(!value.enabled||!value.available||typeof token!=='string'||token.length>200)return false;
  let grant;try{grant=JSON.parse(CacheService.getScriptCache().get('hub-grant:'+sbExamHash(token))||'null');}catch{}
  if(!grant||grant.enrollmentVerified!==true||grant.key!==key||grant.version!==value.version||grant.passwordHash!==sbExamHash(value.password)||!Number.isFinite(grant.expires)||grant.expires<=Date.now())return false;
  return sbEnrolledFind(grant.enrollmentEmail)?.id===grant.enrollmentClientId;
 };
 const items=sbPortalItems;
 sbPortalItems=function(book){const rows=items(book);return rows.filter(item=>action!=='studentPortalAccess'||['levels','exercises','tests'].includes(item.section)).map(item=>['levels','exercises'].includes(item.section)?{...item,enabled:true}:item);};
 if(typeof sbDriveTitle==='function'){const title=sbDriveTitle;sbDriveTitle=function(kind,path,name,mime){const original=title(kind,path,name,mime);if(/instructor|different.learners/i.test(path.join(' / ')))return original;const whole=path.concat(name).join(' / '),level=whole.match(/\blevel[\s_-]*(1[0-2]|[1-9])\b/i)?.[1];if(kind==='practice')return 'Level '+(level||1)+' — Practice — '+path.concat(name).join(' / ');if(/business[\s_-]+english/i.test(whole)){const part=/^(audio|video)\//.test(mime)||/\baudio\b/i.test(whole)?'Audio':/activit|worksheet|practice/i.test(whole)?'Activity':'Main Book';return 'Level '+(level||1)+' — '+part+' — '+name+' [SB-folder:business-english]';}return original&&level?original.replace(/^Level[\s_-]*(?:1[0-2]|[1-9])/, 'Level '+level):original;};}
 if(typeof sbDriveCatalog==='function'){const catalog=sbDriveCatalog;sbDriveCatalog=function(){return catalog().map(item=>['levels','exercises'].includes(item.section)?{...item,enabled:true}:item);};}
 if(typeof sbLearningLevelAccess==='function')sbLearningLevelAccess=function(){return Object.fromEntries(Array.from({length:12},(_,i)=>[String(i+1),true]));};
 SB_ENROLLED_ACCESS_INSTALLED=true;
}
