import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';
import {loadNativeStudentBook,studentBookForLevel,studentBookVersion} from './student-book-content.js';
import {chapterReading,chapterWords,planChapterLesson} from './book-lesson-flow.js';
import {sessionCast,sessionTasks} from './book-session-practice.js';
import {bookPageKind} from './book-chapter-guide.js';

const source=readFileSync(new URL('./google-sheets/clients/StudentBookAccess.gs',import.meta.url),'utf8');
const first=Buffer.alloc(32,1).toString('base64');
const second=Buffer.alloc(32,2).toString('base64');
const twelfth=Buffer.alloc(32,12).toString('base64');
test('page bookmarks distinguish lesson sections and optional activities',()=>{
 assert.equal(bookPageKind('CHAPTER 01 / GRAMMAR LAB\nWorking with new vocabulary','Grammar practice'),'Grammar');
 assert.equal(bookPageKind('CHAPTER 02 / ICEBREAKER\nAsk a partner'),'Icebreaker');
 assert.equal(bookPageKind('ACTION PRACTICE • ICEBREAKER OR GAME\nThree clues'),'Game');
 assert.equal(bookPageKind('CHAPTER 01 / EVERYDAY ENGLISH\nIdioms in context'),'Idioms & phrases');
 assert.equal(bookPageKind('CULTURE CORNER • READING COMPREHENSION'),'Culture Corner');
});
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

test('both shelf cards open the illustrated Student Book and its recorded Activity Book at every level',async()=>{
 const raw=Buffer.alloc(32,7);
 const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt']);
 const encoder=new TextEncoder();
 const assetContents={
  'reviewed-book':'illustrated student pages',
  'reviewed-manifest':JSON.stringify({
   sections:{},companions:[],activityPdf:true,
   listeningPages:{student:{9:[{track:'student-track'}]},activity:{4:[{track:'activity-track'}]}},
   recordings:{'student-track':{'en-GB':'student-recording'},'activity-track':{'en-GB':'activity-recording'}}
  }),
  'reviewed-activity':'activity pages',
  'activity-recording':'recorded activity audio',
  'method-print-student':'current Student Book print edition',
  'method-print-activity':'current Activity Book print edition'
 };
 const win={atob,crypto,Blob,async fetch(url){
  const [,version,asset]=url.pathname.match(/\/([^/]+)\/([^/]+)\.enc$/);
  assert.ok(Object.hasOwn(assetContents,asset),asset);
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode(version+'/'+asset)},key,encoder.encode(assetContents[asset]));
  return new Response(new Blob([iv,bytes]));
 }};
 for(let level=1;level<=12;level++){
  const series=studentBookForLevel(level);
  const authorize=async version=>{
   assert.equal(version,studentBookVersion(series));
   return {contentKey:raw.toString('base64')};
  };
  const learner=await loadNativeStudentBook(win,authorize,()=>true,{series,languageAndCulture:true,readingOnly:true});
  assert.equal(learner.book.loadMethodPdf,undefined);
  for(const openActivity of [false,true]){
   const result=await loadNativeStudentBook(win,authorize,()=>true,{series,openActivity,languageAndCulture:true});
   assert.equal(result.book.openActivity,openActivity);
   assert.equal(await result.inline.blob.text(),'illustrated student pages');
   assert.deepEqual(result.book.listeningPages.student,{9:[{track:'student-track'}]});
   assert.deepEqual(result.book.listeningPages.activity,{4:[{track:'activity-track'}]});
   assert.equal(await (await result.book.loadActivity(()=>true)).inline.blob.text(),'activity pages');
   assert.equal(await (await result.book.readRecording('activity-track','en-GB',()=>true)).inline.blob.text(),'recorded activity audio');
   const kind=openActivity?'activity':'student';
   const printable=await result.book.loadMethodPdf(kind,()=>true);
   assert.equal(printable.type,'application/pdf');
   assert.equal(await printable.text(),'current '+(openActivity?'Activity Book':'Student Book')+' print edition');
   assert.equal(await result.book.loadMethodPdf(kind,()=>false),null);
  }
 }
});

test('chapter practice keeps contextual words short and places games only between selected chapters',()=>{
 const passages=chapterReading('Read • First text\nI check the timetable.\nSecond text • Compare the details\nThe next bus stops at the library.\nRead, mark and compare');
 assert.deepEqual(passages,['I check the timetable.','The next bus stops at the library.']);
 const lines=(term,meaning)=>term+'\nMeaning / '+meaning+'\nModel / Here is my '+term+'.\nPractice / Write an example.';
 const words=chapterWords([['ticket','timetable','stop','platform'].map(word=>lines(word,'Meaning of '+word)).join('\n')],passages);
 assert.deepEqual(words.map(({term})=>term),['timetable','ticket','stop']);
 const section={title:'03 Planning a journey',page:50,parts:[{title:'Vocabulary and grammar practice',page:51},{title:'Icebreaker or game',page:53},{title:'Listening and speaking',page:54}]};
 const plan=planChapterLesson(section,[50,51,52,53,54,55],false);
 assert.equal(plan.listen,54);
 assert.equal(plan.keepGame,true);
 assert.deepEqual(plan.extensions,[50,51,52,55]);
 assert.equal(planChapterLesson(section,[50,51,52,53,54],true).keepGame,false);
 assert.equal(planChapterLesson({...section,parts:[]},[50,51,52,53,54],false),null);
});

test('sentence practice reuses the chapter cast and gives the Activity Book a second context',()=>{
 const cast=sessionCast('Say one word or example you already know. Linh and João will be your\npractice roles today.',1,3);
 assert.deepEqual(cast,['Linh','João']);
 const material={cast,passages:['The evening train leaves at six.','The bus makes three stops.'],words:[],
  grammar:'Practice zone\n01 The train ___ (leave) at six.\n02 The bus ___ (make) three stops.\nCover the model.\nCheck after you try: 1 leaves • 2 makes'};
 const student=sessionTasks(material);
 const activity=sessionTasks(material,true);
 assert.equal(student.choice.correct,'The evening train leaves at six.');
 assert.equal(student.complete.answer,'leaves');
 assert.equal(activity.choice.correct,'The bus makes three stops.');
 assert.equal(activity.complete.answer,'makes');
});
