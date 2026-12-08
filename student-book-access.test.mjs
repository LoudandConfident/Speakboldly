import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('./google-sheets/clients/StudentBookAccess.gs',import.meta.url),'utf8');
const first=Buffer.alloc(32,1).toString('base64');
const second=Buffer.alloc(32,2).toString('base64');
const twelfth=Buffer.alloc(32,12).toString('base64');
function access(extras={}){
 const properties={
  SB_FIRST_STEPS_V1_KEY:first,
  SB_SERIES_BOOK_KEYS_V1:JSON.stringify({'building-connections-v1':second,'beyond-fluency-v1':twelfth})
 };
 const ctx=runInNewContext(source+'\nsbStudentBookAccess',{
  PropertiesService:{getScriptProperties:()=>({getProperty:name=>properties[name]})},
  response:value=>value,
  sbRequireClientConnection(data){
   if(data.key!=='owner-session')throw Error('Unauthorized instructor.');
  },
  ...extras
 });
 return ctx;
}

test('native books check the enrolled level before returning its independent key',()=>{
 const request=access({sbHubVerifiedGrant:(level,token)=>token===level+'-verified'?{enrollment:true}:null});
 const book='building-connections-v1';
 const hubGrants={'material:2':'material:2-verified'};
 const summary=request({book,hubGrants,checkOnly:true});
 assert.equal(summary.available,true);
 assert.equal(summary.contentKey,undefined);
 assert.equal(request({book,hubGrants}).contentKey,second);
 assert.throws(()=>request({book:'first-steps-v1',hubGrants}),/enrolled Level 1/);
 assert.throws(()=>request({book}),/enrolled Level 2/);
});

test('instructor book mode requires verified dashboard credentials',()=>{
 const request=access();
 const book='first-steps-v1';
 assert.throws(()=>request({book,mode:'instructor'}),/Unauthorized instructor/);
 assert.equal(request({book,mode:'instructor',key:'owner-session'}).contentKey,first);
 assert.throws(()=>request({book:'first-steps-v1-activity',mode:'instructor',key:'owner-session'}),/valid Student Book/);
});

test('the deployed enrolled-folder flow requires an enrolled grant at the matching level',()=>{
 const request=access({
  SB_ENROLLED_ACCESS_INSTALLED:true,sbEnrolledAccessKey:level=>level.startsWith('material:'),
  sbHubAllowed:(level,token)=>level==='material:1'&&token==='current-level-1'
 });
 assert.equal(request({book:'first-steps-v1',hubGrants:{'material:1':'current-level-1'}}).contentKey,first);
 assert.throws(()=>request({book:'building-connections-v1',hubGrants:{'material:2':'current-level-1'}}),/enrolled Level 2/);
});

test('the final level uses its own enrollment grant and key',()=>{
 const request=access({sbHubVerifiedGrant:(level,token)=>token===level+'-verified'?{enrollment:true}:null});
 const book='beyond-fluency-v1';
 assert.throws(()=>request({book,hubGrants:{'material:12':'material:11-verified'}}),/enrolled Level 12/);
 const hubGrants={'material:12':'material:12-verified'};
 assert.equal(request({book,hubGrants,checkOnly:true}).contentKey,undefined);
 assert.equal(request({book,hubGrants}).contentKey,twelfth);
});
