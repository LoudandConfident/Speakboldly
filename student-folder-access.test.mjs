import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID,createHash} from 'node:crypto';
import {createContext,runInContext} from 'node:vm';
import {test} from 'node:test';

const source=readFileSync(new URL('./google-sheets/clients/EnrolledFolderAccess.gs',import.meta.url),'utf8');
function fixture(){
 const hub=new Map();
 const rows=[
  ['one','',' Learner@example.test ','','','','','','','','','','','',true],
  ['two','Inactive Student','inactive@example.test','','','','','','','','','','','',false],
 ];
 let password='7042';
 const ctx=createContext({
  sbExamBook:()=>({getSheetByName:()=>({getLastRow:()=>rows.length+1,getRange:()=>({getValues:()=>rows})})}),
  sbHubEntry:key=>({key,enabled:true,available:true,protected:true,version:'current',password}),
  sbHubSnapshot:()=>({}),sbHubAllowed:()=>false,sbHubPublic:()=>({ok:false}),sbPortalItems:()=>[],
  response:value=>value,
  sbExamHash:value=>createHash('sha256').update(value).digest('hex'),
  LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
  CacheService:{getScriptCache:()=>({get:key=>hub.get(key),put:(key,value)=>hub.set(key,value),remove:key=>hub.delete(key)})},
  Utilities:{getUuid:randomUUID}
 });
 runInContext(source+'\nsbInstallEnrolledLearningAccess();',ctx);
 const login=(group,username='learner@example.test',folderPassword=password)=>
  ctx.sbHubPublic({action:'hubLevelLogin',group,username,password:folderPassword,browserId:randomUUID()});
 return {ctx,rows,login,setPassword:value=>{password=value;}};
}

test('every enrolled folder accepts registered email and the folder password when both name and Student Code are blank',()=>{
 const {ctx,login}=fixture();
 for(const group of ['material:6','listening:6','library:business-english','exercises:1']){
  const grant=login(group,' LEARNER@example.test ');
  assert.equal(grant.ok,true,grant.error);
  assert.equal(ctx.sbHubEntry(group).enrollmentAccessVersion,2);
  assert.equal(ctx.sbHubAllowed(group,grant.grant),true);
 }
 const practice=login('exercises:4');
 assert.equal(ctx.sbHubAllowed('exercises:12',practice.grant),true);
 assert.equal(ctx.sbHubAllowed('material:4',practice.grant),false);
});

test('folder access requires both credentials, a unique active enrollment, and the current folder password',()=>{
 const {ctx,login,rows,setPassword}=fixture();
 assert.equal(login('material:1','unknown@example.test').ok,false);
 assert.equal(login('material:1','inactive@example.test').ok,false);
 assert.equal(login('material:1','learner@example.test','').ok,false);
 const grant=login('material:1');
 assert.equal(grant.ok,true);
 setPassword('6325');
 assert.equal(ctx.sbHubAllowed('material:1',grant.grant),false);
 const current=login('material:1');
 rows[0][14]=false;ctx.SB_ENROLLED_ROSTER=null;
 assert.equal(ctx.sbHubAllowed('material:1',current.grant),false);
 rows[0][14]=true;rows.push([...rows[0]]);ctx.SB_ENROLLED_ROSTER=null;
 assert.equal(login('material:1').ok,false);
});

test('a successful folder sign-in returns only the matched client’s saved display name',()=>{
 const {ctx,login,rows}=fixture();
 rows[0][1]="'Maya Hassan ";
 const denied=login('material:1','learner@example.test','0000');
 assert.equal(denied.ok,false);
 assert.equal('displayName' in denied,false);
 assert.equal(login('material:1','LEARNER@example.test').displayName,'Maya Hassan');
 rows[0][1]='';
 ctx.SB_ENROLLED_ROSTER=null;
 assert.equal(login('exercises:1').displayName,'');
});
