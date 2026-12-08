import {completionChoice} from './daily-challenge-tools.js';
import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {dailyMissionSet,MISSION_DAYS,MISSION_VERSION,missionPositionForDate} from './daily-mission-set.js';
const fetcher=async url=>({ok:true,json:async()=>JSON.parse(await readFile(new URL(url),'utf8'))});
test('all 365 dates have complete graded readings and exactly three explained everyday expressions',async()=>{const transcripts=new Map(['foundation','developing','stretching'].map(l=>[l,new Set()]));for(let index=0;index<MISSION_DAYS;index++){const date=new Date(Date.UTC(2026,9,15+index)).toISOString().slice(0,10),sets=await Promise.all(['foundation','developing','stretching'].map(level=>dailyMissionSet(date,level,fetcher)));const lengths=sets.map(m=>m.transcript.split(/\s+/).length);const story=sets[0].explorationType==='Original story';assert(lengths[0]>=(story?65:90));assert(lengths[1]>=(story?90:135));assert(lengths[2]>=(story?110:230));assert(lengths[1]>lengths[0]);assert(lengths[2]>lengths[1]);for(const m of sets){assert.equal(m.number,index+1);assert.equal(m.title,sets[0].title);assert(m.paragraphs.length>=4);assert.equal(m.transcript,m.paragraphs.map(p=>p.trim().split(/\s+/).join(' ')).join(' '));assert.equal(m.useItems.length,3);assert.equal(new Set(m.useItems.map(e=>e.expression)).size,3);for(const expression of m.useItems){assert(expression.meaning&&expression.example&&expression.instruction);assert(m.transcript.includes(expression.example));assert(expression.example.toLowerCase().includes(expression.expression.replace(/[?!.…]+$/g,'').toLowerCase())||expression.expression.includes('…'));}assert(m.question&&m.answer);assert(m.afterInstruction&&m.followUp?.text&&m.followUp?.model&&m.followUp?.question);assert.equal(m.followUp.kind,'read');assert(!m.followUp.url);assert.equal(m.readingGroup,index%2===0?'scenario':'explore');transcripts.get(m.level).add(m.transcript);}}for(const set of transcripts.values())assert.equal(set.size,365);});
test('date rotation, chunk boundaries and versioned retries remain consistent',async()=>{for(const [index,chunk,offset]of [[0,'01',0],[30,'01',30],[31,'02',0],[182,'06',27],[183,'06',28],[185,'06',30],[186,'07',0],[364,'12',23],[365,'01',1],[366,'01',0],[367,'01',3]]){const day=new Date(Date.UTC(2026,9,15+index)).toISOString().slice(0,10);assert.deepEqual(missionPositionForDate(day),{index:index===365?1:index===366?0:index===367?3:index,chunk,offset});}assert.throws(()=>missionPositionForDate('2026-02-30'));let calls=0;const retry=async url=>{calls++;if(calls===1)throw new Error('offline');return fetcher(url);};await assert.rejects(dailyMissionSet('2026-10-15','foundation',retry));const m=await dailyMissionSet('2026-10-15','foundation',retry);assert.equal(m.number,1);assert(m.id.startsWith(MISSION_VERSION));assert.equal(calls,2);});

test('every daily reading offers three distinct choices with one correct word and an explanation',async()=>{
 for(const level of ['foundation','developing','stretching']){
  for(let index=0;index<MISSION_DAYS;index++){
   const date=new Date(Date.UTC(2026,9,15+index)).toISOString().slice(0,10);
   const lesson=await dailyMissionSet(date,level,fetcher);
   const {prompt,answer,options,expression,meaning}=completionChoice(lesson);
   assert.equal(options.length,3);
   assert.equal(new Set(options.map(option=>option.toLowerCase())).size,3);
   assert.equal(options.filter(option=>option===answer).length,1);
   assert.equal(expression,lesson.useItems[0].expression);
   assert.equal(meaning,lesson.useItems[0].meaning);
   assert(prompt.includes('_____'));
   assert.equal(prompt.replace('_____',answer).toLowerCase(),lesson.useItems[0].example.toLowerCase());
  }
 }
});
