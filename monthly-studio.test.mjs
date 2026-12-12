import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {storyEpisode} from './studio-monthly-story.js';
import {shadowingLessons} from './studio-shadowing-flow.js';
import {validateInterpretRequest} from './interpret-boldly.js';
import {runInNewContext} from 'node:vm';

test('a new episode opens on each Cairo story week and the same scenes are used for both difficulty choices',()=>{
 for(const [date,week] of [['2026-12-01',0],['2026-12-08',1],['2026-12-15',2],['2026-12-22',3],['2026-12-31',3],['2027-01-01',0]]){
  const {story,unlocked}=storyEpisode(date);
  assert.equal(unlocked,week);
  assert.equal(story.episodes.length,4);
  for(let i=0;i<8;i++)assert.ok(readFileSync('images/studio/monthly/'+story.art+'-'+String(i).padStart(2,'0')+'.webp').length>1000);
  assert.ok(readFileSync('audio/studio/'+story.music+'-score.mp3').length>1000);
 }
 assert.notEqual(storyEpisode('2026-12-12').story.title,storyEpisode('2027-01-12').story.title);
 assert.ok(shadowingLessons.hard.sounds.length>shadowingLessons.easy.sounds.length);
});
const fields={
 name:'Fixture Client',email:'fixture@example.invalid',source:'Arabic',target:'English',description:'Project interview.',
 date:'2027-01-12',start:'10:00',end:'11:00',timezone:'Africa/Cairo',eventType:'Remote',direction:'Both ways'
};
test('quotation validation accepts the real request shape and rejects invalid choices',()=>{
 assert.equal(validateInterpretRequest(fields),true);
 assert.throws(()=>validateInterpretRequest({...fields,target:'arabic'}),/different languages/);
 assert.throws(()=>validateInterpretRequest({...fields,end:'09:00'}),/ending time/);
});
test('interpretation intake creates a quote request, gates tracking, and restricts the owner queue',()=>{
 const sheets=new Map(),mail=[];
 const worksheet=()=>{
  const rows=[];
  return {
   getLastRow:()=>rows.length,setFrozenRows(){},appendRow(row){rows.push(row);},
   getRange(start,col,count=1,width=1){
    const read=()=>rows.slice(start-1,start-1+count).map(row=>row.slice(col-1,col-1+width));
    return {getValues:read,getValue:()=>read()[0]?.[0]||'',setValue(value){rows[start-1]??=[];rows[start-1][col-1]=value;},
     setValues(values){values.forEach((row,index)=>{rows[start-1+index]??=[];rows[start-1+index].splice(col-1,row.length,...row);});}};
   }
  };
 };
 const context={
  PropertiesService:{getScriptProperties:()=>({getProperty:()=> 'fixture'})},
  SpreadsheetApp:{openById:()=>({getSheetByName:name=>sheets.get(name),insertSheet:name=>{const sheet=worksheet();sheets.set(name,sheet);return sheet;}}),flush(){}},
  LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
  Utilities:{getUuid:()=> '5ead5ead-1234-aaaa-bbbb-123456789000',formatDate:()=> '2026-12-12'},
  MailApp:{sendEmail:message=>mail.push(message)},
  Session:{getEffectiveUser:()=>({getEmail:()=> 'owner@example.invalid'})},
  sbRequireClientConnection:p=>{if(p.key!=='fixture-owner')throw Error('Unauthorized');},
  sbExamHash:value=>'fixture-hash-'+value,
  response:value=>JSON.parse(JSON.stringify(value))
 };
 runInNewContext(readFileSync('google-sheets/clients/InterpretBoldly.gs','utf8'),context);
 const request=(action,payload={})=>context.sbInterpretBoldly({action,...payload},500);
 assert.deepEqual(request('interpretSettings').settings.services,[]);
 assert.throws(()=>request('interpretOwnerList'),/Unauthorized/);
 const requestId='IB-'+'A'.repeat(32);
 const saved=request('interpretSubmit',{requestId,category:'quotation',fields});
 assert.equal(saved.confirmationSent,true);
 assert.equal(mail.length,2);
 assert.equal(request('interpretSubmit',{requestId,category:'quotation',fields}).alreadyReceived,true);
 assert.equal(mail.length,2);
 assert.throws(()=>request('interpretTrack',{requestId,token:'a'.repeat(48)}),/could not be verified/);
 assert.deepEqual(Object.keys(request('interpretTrack',{requestId,token:saved.token})),['ok','status']);
 assert.equal(request('interpretTrack',{requestId,token:saved.token}).status,'Request submitted');
 assert.equal(request('interpretOwnerStatus',{requestId,key:'fixture-owner',status:'Under review'}).status,'Under review');
 assert.equal(request('interpretOwnerList',{key:'fixture-owner'}).requests[0].audit.length,2);
});
