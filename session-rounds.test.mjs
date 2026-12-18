import test from 'node:test';import assert from 'node:assert/strict';import{nextSessionNumber}from'./session-programs.js';
import {programSessionCount,weeklySessionPlan} from './session-series.js';
const program='General English';
const completed=Array.from({length:8},(_,i)=>({clientId:'learner',program,level:'1',number:i+1,date:'2026-10-'+String(i+1).padStart(2,'0'),time:'18:00'}));
test('next level starts at session 1 while the completed round is retained',()=>{const before=JSON.stringify(completed);assert.equal(nextSessionNumber(completed,'learner',program,'2',true,{date:'2026-11-05',history:[{id:'advanced-a',closedAt:'2026-11-04T12:00:00Z'}]}),1);assert.equal(JSON.stringify(completed),before);});
test('a saved Session 1 starts a new same-level round across devices',()=>{const records=[...completed,{...completed[0],date:'2026-11-04',number:1},{...completed[0],date:'2026-11-11',number:2}];assert.equal(nextSessionNumber(records,'learner',program,'1',false,{date:'2026-11-05'}),2);assert.equal(nextSessionNumber(records,'learner',program,'1',false,{date:'2026-11-12'}),3);assert.equal(nextSessionNumber(records,'learner',program,'1',false,{date:'2026-10-05'}),6);});
test('new-round history prevents an older visit to the same level accumulating',()=>{assert.equal(nextSessionNumber(completed,'learner',program,'1',true,{date:'2026-11-05',history:[{id:'advanced-back-to-one',closedAt:'2026-11-04T12:00:00Z'}]}),1);});
test('cancelled appointments and another learner or program do not change the round number',()=>{const rows=[...completed,{...completed[0],date:'2026-11-04',number:1},{...completed[0],date:'2026-11-05',number:99,reminderStatus:'cancelled'},{...completed[0],clientId:'other',date:'2026-11-04',number:23},{...completed[0],program:'Different program',date:'2026-11-04',number:40}];assert.equal(nextSessionNumber(rows,'learner',program,'1',false,{date:'2026-11-06'}),2);});

test('a round opened after Cairo midnight does not include the previous local day',()=>{const records=[{...completed[0],date:'2026-11-04',number:8}];assert.equal(nextSessionNumber(records,'learner',program,'1',true,{date:'2026-11-05',history:[{id:'advanced-midnight',closedAt:'2026-11-04T23:00:00Z'}]}),1);});
test('English Momentum weekly wording preserves all sixteen monthly sessions',()=>{assert.equal(programSessionCount('English Momentum'),16);const remaining=weeklySessionPlan({clientId:'learner',program:'English Momentum',number:15,date:'2026-11-17',time:'18:00',level:'2'},'course');assert.deepEqual(remaining.map(session=>session.number),[15,16]);});

test('a complimentary appointment does not advance the paid session number',()=>{
 const free={...completed[0],number:9,program:'Free session',course:program,date:'2026-11-02'};
 assert.equal(nextSessionNumber([...completed,free],'learner',program,'1',false,{date:'2026-11-03'}),9);
});

test('the appointment after a free fourth visit is paid session 4',()=>{
 const paid=completed.slice(0,3);
 const free={...paid[0],number:4,program:'Free session',course:program,date:'2026-10-04'};
 assert.equal(nextSessionNumber([...paid,free],'learner',program,'1',false,{date:'2026-10-05'}),4);
 assert.equal(nextSessionNumber([...paid,free],'learner','Free session','1',false,{date:'2026-10-05'}),1);
});
