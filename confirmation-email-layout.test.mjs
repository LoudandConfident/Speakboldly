import test from 'node:test';
import assert from 'node:assert/strict';
import {createSheetExamFixture} from './sheet-exam-fixture.mjs';

test('confirmation emails separate appointment details and omit the duration',()=>{
 const {context}=createSheetExamFixture();
 for(const duration of [30,60,90,120]){
  const row=['session-1','student-1',2,'2026-11-19','18:00','2026-11-19T16:00:00Z','','pending','','','General English','2','',duration,'General English'];
  const email=context.sbCalendarEmail(['student-1','Monica'],[row]);
  for(const text of [email.body,email.htmlBody]){
   assert.match(text,/Level 2/);
   assert.doesNotMatch(text,/duration|minute session/i);
  }
  assert.match(email.htmlBody,/Date:<\/strong>/);
  assert.match(email.htmlBody,/Time:<\/strong>/);
  assert.match(email.htmlBody,/line-height:26px/);
  assert.match(email.htmlBody,/padding:20px/);
  assert.match(email.htmlBody,/margin:4px 0 14px/);
  assert.doesNotMatch(email.htmlBody,/<\/td><td/);
  for(const text of [email.body,email.htmlBody])assert.doesNotMatch(text,/reply to this e-?mail|Founded by Mira Nasser Louis/i);
  assert.match(email.htmlBody,/Speak Boldly\. All rights reserved/);
 }
});

test('the first enrollment email welcomes the client by first name, including after a trial',()=>{
 const {context,sheets}=createSheetExamFixture();
 const book=context.sbExamBook(),client=['student-1','Nancy Morgan'];
 const trial=['trial-1','student-1'];trial[10]='Trial session';
 const session=['session-1','student-1',1,'2026-11-19','18:00','2026-11-19T16:00:00Z'];session[10]='General English';session[13]=90;
 assert.equal(context.sbEnrollmentGreeting(client,[],'confirmation',[trial],book),'');
 const sessions=book.insertSheet('Sessions');sessions.appendRow(['ID']);sessions.appendRow(trial);sessions.appendRow(session);
 const confirmations=book.insertSheet('Session confirmations');confirmations.appendRow(['Session ID']);confirmations.appendRow(['trial-1','','trial-request']);
 const logs=[['trial-request','student-1','confirmation','','sent']];
 const welcome=context.sbEnrollmentGreeting(client,logs,'confirmation',[session],book);
 assert.equal(welcome,'Welcome, Nancy!');
 const email=context.sbCalendarEmail(client,[session],false,welcome);
 assert.match(email.body,/^Welcome, Nancy!/);
 assert.match(email.htmlBody,/Welcome, Nancy!/);
 assert.equal(context.sbEnrollmentGreeting(client,logs,'registration',[],book),'Welcome, Nancy!');
 logs.push(['registration-request','student-1','registration','','sent']);
 assert.equal(context.sbEnrollmentGreeting(client,logs,'confirmation',[session],book),'');
 assert.equal(context.sbEnrollmentGreeting(client,logs,'registration',[],book),'');
 const returning=[...client];returning[10]='[{"reason":"advanced"}]';
 assert.equal(context.sbEnrollmentGreeting(returning,[],'registration',[],book),'');
});

test('a confirmation without an assessed level omits the empty details row',()=>{
 const {context}=createSheetExamFixture();
 const row=['session-1','student-1',1,'2026-11-19','18:00','2026-11-19T16:00:00Z','','pending','','','Assessment','Not assessed','',30,''];
 const email=context.sbCalendarEmail(['student-1','Monica'],[row]);
 assert.match(email.body,/English assessment —/);
 assert.match(email.htmlBody,/English assessment<\/strong><\/p><p style="margin:0;line-height:26px"><strong>Date:/);
 assert.doesNotMatch(email.htmlBody,/Not assessed|30-minute session/);
});
