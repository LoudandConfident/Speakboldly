import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSheetExamFixture} from './sheet-exam-fixture.mjs';
import {validateSession} from './admin-calendar.js';
import {weeklySessionPlan} from './session-series.js';
function fixture(filename){const f=createSheetExamFixture(filename);if(filename==='Clients.gs')for(const file of ['Sessions.gs','BookingActions.gs','RegistrationActions.gs','EmailActions.gs','EmailRouting.gs'])vm.runInContext(readFileSync(new URL('./google-sheets/clients/'+file,import.meta.url),'utf8'),f.context);f.context.GmailApp={getAliases:()=>['noreply@speakboldly.space'],sendEmail:(to,subject,body,options)=>f.emails.push({to,subject,body,...options})};f.context.setupStudentPortal();f.advance(Date.parse('2026-11-15T09:00:00Z')-f.context.Date.now());return{...f,owner:p=>f.request({key:'private-test-key',...p})};}
test('duration survives validation and weekly scheduling; invalid lengths are rejected',()=>{const record=validateSession({name:'Learner',clientId:'student-1',number:1,date:'2026-12-01',time:'18:00',duration:'120',program:'General English — 8 sessions'});assert.equal(record.duration,120);assert(weeklySessionPlan(record,'six').every(s=>s.duration===120));for(const duration of [0,45,119,121,10000,'bad',''])assert.throws(()=>validateSession({...record,duration}));});
for(const filename of ['UnifiedCode.gs','Clients.gs']){
 test(filename+': owner can undim December and re-dim it without losing the explicit choice',()=>{const f=fixture(filename),date='2026-12-01';assert(f.owner({action:'calendarAvailability'}).blockedDates.includes(date));assert.equal(f.request({action:'saveCalendarDay',date,available:true}).ok,false);let result=f.owner({action:'saveCalendarDay',date,available:true});assert.equal(result.ok,true,result.error);assert(!result.blockedDates.includes(date));assert(!f.owner({action:'calendarAvailability'}).blockedDates.includes(date));const token=f.request({action:'studentBookingLogin',public:true}).token;const calendar=f.request({action:'studentBookingCalendar',token,month:'2026-12',kind:'session'});assert.equal(calendar.ok,true,calendar.error);assert(calendar.days.find(day=>day.date===date).slots.some(slot=>slot.status==='available'));assert(f.owner({action:'saveCalendarDay',date,available:false}).blockedDates.includes(date));});
 test(filename+': older booking forms create one-hour appointments, prevent overlaps and count one hour',()=>{const f=fixture(filename),date='2026-12-01';f.owner({action:'saveCalendarDay',date,available:true});const record={clientId:'student-1',number:1,date,time:'18:00',duration:120,program:'General English — 8 sessions',level:'2'};const saved=f.owner({action:'saveSession',session:record});assert.equal(saved.ok,true,saved.error);const session=saved.classes.find(s=>s.clientId==='student-1');assert.equal(session.duration,60);assert.equal(Date.parse(session.endsAt)-Date.parse(session.startsAt),3600000);assert.equal(f.owner({action:'saveSession',session:record}).classes.length,1);assert.equal(f.owner({action:'saveSession',session:{...record,duration:90}}).ok,true);assert.equal(f.owner({action:'saveSession',session:{...record,clientId:'student-2',time:'18:30'}}).ok,false);const sent=f.owner({action:'sendClientEmail',clientId:'student-1',kind:'confirmation',sessionId:session.id,calendarSession:true,requestId:'two-hour-confirmation'});assert.equal(sent.ok,true,sent.error);assert.match(f.emails.at(-1).body,/Cairo time/);f.advance(Date.parse(session.endsAt)+86400000-f.context.Date.now());f.context.updateSessionHours();assert.equal(f.sheets.get('Clients').rows[1][7],1);f.context.updateSessionHours();assert.equal(f.sheets.get('Clients').rows[1][7],1);});
 test(filename+': repeated bookings from older forms save as one hour and retry without duplicates',()=>{const f=fixture(filename);const record={clientId:'student-1',number:1,date:'2026-11-17',time:'18:00',duration:120,program:'General English — 8 sessions',level:'2'},sessions=weeklySessionPlan(record,'six');for(const s of sessions)f.owner({action:'saveCalendarDay',date:s.date,available:true});const saved=f.owner({action:'saveSessionSeries',sessions});assert.equal(saved.ok,true,saved.error);assert.equal(saved.classes.length,6);assert(saved.classes.every(s=>s.duration===60));assert.equal(f.owner({action:'saveSessionSeries',sessions}).classes.length,6);});
}

test('one-time conversion keeps start times and completed hours, and reports extensions that would overlap',()=>{
 const f=fixture('UnifiedCode.gs');
 const sheet=f.sheets.get('Sessions');
 sheet.rows[0][13]='Duration (minutes)';
 const add=(id,stamp,duration,status='pending')=>{
  const date=stamp.slice(0,10);
  sheet.rows.push([id,'student-1',1,date,stamp.slice(11,16),stamp,'',status,'','','','2','',duration]);
 };
 add('historical','2026-11-14T15:00:00Z',90);
 add('shorten','2026-11-17T15:00:00Z',90);
 add('conflict','2026-11-17T17:00:00Z',30);
 add('next','2026-11-17T17:30:00Z',60);
 add('extend','2026-11-18T15:00:00Z',30);
 add('cancelled','2026-11-19T15:00:00Z',90,'cancelled');
 const original=f.context.SpreadsheetApp.flush;
 f.context.SpreadsheetApp.flush=()=>{};
 try{
  const result=f.context.standardizeUpcomingSessionsTo60Minutes();
  assert.equal(result.updated,2);
  assert.equal(result.needsReview.length,1);
  assert.equal(result.needsReview[0].time,'17:00');
  assert.deepEqual(sheet.rows.slice(1).map(row=>row[13]),[90,60,30,60,60,90]);
  assert.equal(sheet.rows[2][5],'2026-11-17T15:00:00Z');
  assert.equal(f.context.standardizeUpcomingSessionsTo60Minutes().updated,0);
  assert.equal(f.emails.length,0);
 }finally{f.context.SpreadsheetApp.flush=original;}
});
