import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {missionStatus,moveLearningDate,validLearningDate,mergeProgress} from './learning-progress.js';
import {createScenarioConversation,roleplayScenarios,scenariosAt,storyActivities,studioLevels} from './studio-activities-data.js';
import {phonetics} from './studio-phonetics.js';
import {writingObservations} from './studio-activity-tools.js';

const today='2026-12-12',day='2026-12-11';
const mission=step=>({id:'mission:'+day,day,label:'Daily Challenge',steps:[step]});
test('calendar uses valid dates, distinguishes mission states and joins steps across devices',()=>{
 assert.equal(moveLearningDate('2026-12-31',1),'2027-01-01');
 assert.equal(validLearningDate('2026-02-29'),false);
 assert.equal(missionStatus('2026-01-01',today),'Unavailable');
 assert.equal(missionStatus(day,today),'Missed');
 assert.equal(missionStatus(today,today),'Today');
 assert.equal(missionStatus('2026-12-13',today),'Upcoming');
 assert.equal(missionStatus(day,today,mission('try')),'Incomplete');
 const first=mergeProgress([],[mission('try')]);
 const second=mergeProgress(first,[mission('try'),mission('fix'),mission('dictation')]);
 assert.equal(second.length,1);
 assert.equal(missionStatus(day,today,second[0]),'Completed');
});

function worksheet(rows){
 return {
  appendRow(row){rows.push(row);},
  getLastRow:()=>rows.length,
  getRange(start,col,count=1,width=1){
   const values=()=>rows.slice(start-1,start-1+count).map(row=>row.slice(col-1,col-1+width));
   return {getValues:values,getDisplayValues:()=>values().map(row=>row.map(String)),setValues(values){rows.splice(start-1,values.length,...values);}};
  }
 };
}
test('account progress requires an enrolled grant and only returns the current student’s records and schedule',()=>{
 const alpha={id:'a',fingerprint:'fingerprint-a'},beta={id:'b',fingerprint:'fingerprint-b'};
 const session=(id,label,status='confirmed')=>['s',id,1,today,'10:15','',0,status,'','',label,'','','',''];
 const sheets={
  Sessions:worksheet([['headers'],session('a','My class'),session('b','Private class'),session('a','Cancelled class','cancelled')]),
  'Learning assignments':worksheet([['headers'],['a','Reading task',day,today,'active'],['b','Private assignment',day,today,'active']])
 };
 let locked=0;
 const fixture={
  sbHubEnrolledClients:()=>[alpha,beta],
  sbHubVerifiedGrant:(key,token)=>key==='material:1'&&token==='a-token'?{enrollment:alpha.fingerprint}:key==='exams:1'&&token==='b-token'?{enrollment:beta.fingerprint}:false,
  Utilities:{formatDate:()=>today},
  PropertiesService:{getScriptProperties:()=>({getProperty:()=> 'fixture-book'})},
  SpreadsheetApp:{openById:()=>({getSheetByName:name=>sheets[name],insertSheet:name=>sheets[name]=worksheet([])}),flush(){}},
  LockService:{getScriptLock:()=>({waitLock(){locked++;},releaseLock(){locked--;}})},
  response:value=>JSON.parse(JSON.stringify(value))
 };
 runInNewContext(readFileSync('google-sheets/clients/LearningProgress.gs','utf8'),fixture);
 const request=(changes=[],hubGrants={'material:1':'a-token'})=>fixture.sbLearningProgress({changes,hubGrants});
 assert.throws(()=>request([],{'material:1':'unverified'}),/Connect your enrolled account/);
 assert.throws(()=>request([{...mission('try'),day:'2026-12-13'}]),/Invalid progress/);
 assert.throws(()=>request([{id:'studio:Personal information:B1:'+day,day,label:'Personal information',level:'B1',steps:['complete']}]),/Invalid Studio progress/);
 request([mission('try'),mission('fix')]);
 request([mission('dictation')]);
 const result=request();
 assert.deepEqual(result.records,[{id:'mission:'+day,day,label:'Daily Challenge',steps:['try','fix','dictation','complete']}]);
 assert.deepEqual(result.events.map(item=>[item.kind,item.label]),[['Session','My class'],['Assignment','Reading task'],['Deadline','Reading task']]);
 assert.deepEqual(request([],{'exams:1':'b-token'}).records,[]);
 assert.equal(locked,0);
});

test('all activities have playable assets and the roleplay engine follows a relevant response',()=>{
 assert.equal(roleplayScenarios.length,12);
 assert.equal(new Set(roleplayScenarios.map(item=>item.image)).size,12);
 assert.equal(storyActivities.length,6);
 for(const level of studioLevels)assert.ok(scenariosAt(level).length>0);
 for(const item of [...roleplayScenarios,...storyActivities])assert.ok(readFileSync('.'+item.image).length>1000);
 const conversation=createScenarioConversation(roleplayScenarios[0]);
 assert.match(conversation.reply('I need directions'),/clarify/);
 for(const text of ['Coffee, please.','A small, please.','No, thank you.'])conversation.reply(text);
 assert.equal(conversation.complete,true);
 assert.match(conversation.feedback,/completed all 3/);
 for(const [group,rows] of Object.entries(phonetics)){
  for(const [index] of rows.entries())assert.ok(readFileSync('audio/studio/ipa/'+group.toLowerCase()+'-'+index+'.mp3').length>550);
 }
 assert.match(writingObservations('First I left. Then I returned.')[3][1],/first, then/);
});
