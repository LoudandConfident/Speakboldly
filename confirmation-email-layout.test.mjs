import test from 'node:test';
import assert from 'node:assert/strict';
import {createSheetExamFixture} from './sheet-exam-fixture.mjs';

test('confirmation emails match the saved duration and calendar attachment',()=>{
 const {context}=createSheetExamFixture();
 for(const duration of [30,60,75,90,120]){
  const row=['session-1','student-1',2,'2026-11-19','18:00','2026-11-19T16:00:00Z','','pending','','','General English','2','',duration,'General English'];
  const email=context.sbCalendarEmail(['student-1','Monica'],[row]);
  for(const text of [email.body,email.htmlBody]){
   assert.match(text,/Level 2/);
   assert.match(text,new RegExp(duration+' minutes'));
  }
  assert.match(email.htmlBody,/Date:<\/strong>/);
  assert.match(email.htmlBody,/Time:<\/strong>/);
  assert.match(email.htmlBody,/line-height:26px/);
  assert.match(email.htmlBody,/padding:20px/);
  assert.match(email.htmlBody,/margin:4px 0 14px/);
  assert.doesNotMatch(email.htmlBody,/<\/td><td/);
  for(const text of [email.body,email.htmlBody])assert.doesNotMatch(text,/reply to this e-?mail|Founded by Mira Nasser Louis/i);
  assert.match(email.htmlBody,/Speak Boldly\. All rights reserved/);
  assert.match(email.htmlBody,/appointmentCalendar=session-1&amp;start=\d+/);
  assert.match(email.htmlBody,/>Add to calendar<\/a>/);
  assert.equal(email.calendarAttachments.length,1);
  const calendar=String(email.calendarAttachments[0].getDataAsString());
  assert.match(calendar,/DTSTART:20261119T160000Z/);
  assert.doesNotMatch(calendar,/Monica|[Pp]asscode/);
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

test('a confirmation without an assessed level includes only the duration in the details row',()=>{
 const {context}=createSheetExamFixture();
 const row=['session-1','student-1',1,'2026-11-19','18:00','2026-11-19T16:00:00Z','','pending','','','Assessment','Not assessed','',30,''];
 const email=context.sbCalendarEmail(['student-1','Monica'],[row]);
 assert.match(email.body,/Placement test \(30 minutes\) —/);
 assert.match(email.htmlBody,/Placement test<\/strong><\/p><p style="margin:0 0 14px;line-height:24px">30 minutes<\/p>/);
 assert.doesNotMatch(email.htmlBody,/Not assessed|30-minute session/);
});

test('a saved free session keeps its course and sends one complimentary confirmation',()=>{
 const fixture=createSheetExamFixture();
 fixture.context.GmailApp={getAliases:()=>['noreply@speakboldly.space'],sendEmail:(to,subject,body,options)=>fixture.emails.push({to,subject,body,...options})};
 const owner=data=>fixture.request({key:'private-test-key',...data});
 const formatDate=fixture.context.Utilities.formatDate;
 fixture.context.Utilities.formatDate=(date,zone,pattern)=>{
  if(!pattern.includes('MMMM')&&!pattern.includes('h:mm a'))return formatDate(date,zone,pattern);
  const day=new Intl.DateTimeFormat('en-GB',{timeZone:zone,day:'numeric',month:'long',year:'numeric'}).format(date);
  const time=new Intl.DateTimeFormat('en-US',{timeZone:zone,hour:'numeric',minute:'2-digit',hour12:true}).format(date);
  return pattern.includes('MMMM')?(pattern.includes('h:mm a')?day+' — '+time:day):time;
 };
 fixture.context.setupStudentPortal();
 fixture.advance(Date.parse('2026-10-27T12:00:00Z')-fixture.context.Date.now());
 const date='2026-10-28';
 const course='General English — 8 sessions';
 const session={clientId:'student-1',date,time:'18:00',number:1,level:'2',program:'Free session',course};
 const result=owner({action:'saveSession',session});
 assert.equal(result.ok,true,result.error);
 const [saved]=result.classes;
 assert.equal(saved.program,'Free session');
 assert.equal(saved.course,course);
 assert.equal(owner({action:'saveSession',session}).classes.length,1);
 const emailRequest={action:'sendClientEmail',kind:'confirmation',clientId:session.clientId,requestId:'free-'+saved.id,sessionId:saved.id,calendarSession:true};
 const sent=owner(emailRequest);
 assert.equal(sent.status,'sent',sent.error);
 assert.equal(owner(emailRequest).status,'sent');
 assert.equal(fixture.emails.length,1);
 const [email]=fixture.emails;
 assert.equal(email.to,'private@example.com');
 assert.match(email.subject,/Your free English session/);
 for(const message of [email.body,email.htmlBody]){
  assert.match(message,/You’ve been granted a free session! This session does not count toward the number of sessions in this round/);
  assert.match(message,/General English/);
  assert.match(message,/Level 2/);
  assert.match(message,/28 October 2026/);
  assert.match(message,/6:00 PM/i);
  assert.doesNotMatch(message,/Session 1\b/i);
  assert.match(message,/Cairo time/);
  assert.match(message,/Join on Zoom/);
 }
});

test('a saved first session sends the new-round email once and stays as session one',()=>{
 const fixture=createSheetExamFixture();
 fixture.context.GmailApp={getAliases:()=>['noreply@speakboldly.space'],sendEmail:(to,subject,body,options)=>fixture.emails.push({to,subject,body,...options})};
 const owner=data=>fixture.request({key:'private-test-key',...data});
 fixture.context.setupStudentPortal();
 fixture.advance(Date.parse('2026-10-27T12:00:00Z')-fixture.context.Date.now());
 const session={clientId:'student-1',date:'2026-10-28',time:'18:00',number:1,level:'2',program:'General English — 8 sessions',newRound:true};
 assert.equal(owner({action:'saveSession',session:{...session,number:2}}).ok,false);
 assert.equal(owner({action:'saveSession',session:{...session,program:'Free session'}}).ok,false);
 const result=owner({action:'saveSession',session});
 assert.equal(result.ok,true,result.error);
 const [saved]=result.classes;
 assert.equal(saved.newRound,true);
 assert.equal(owner({action:'saveSession',session}).classes.length,1);
 const emailRequest={action:'sendClientEmail',kind:'confirmation',clientId:session.clientId,requestId:'round-'+saved.id,sessionId:saved.id,calendarSession:true};
 const sent=owner(emailRequest);
 assert.equal(sent.status,'sent',sent.error);
 assert.equal(owner(emailRequest).status,'sent');
 assert.equal(fixture.emails.length,1);
 const [email]=fixture.emails;
 assert.match(email.subject,/Your new English course round/);
 for(const message of [email.body,email.htmlBody]){
  assert.match(message,/Congrats for the new round! Keep going!/);
  assert.match(message,/Session 1/);
  assert.match(message,/Cairo time/);
  assert.match(message,/Join on Zoom/);
  assert.doesNotMatch(message,/free session/i);
 }
});

test('a final report sends the report and both corrections in a single email and rejects invalid files',()=>{
 const {context,request,emails}=createSheetExamFixture();
 const encode=bytes=>Buffer.from(bytes).toString('base64');
 const pdf=encode('%PDF-1.4');
 context.Utilities.base64Decode=value=>Buffer.from(value,'base64');
 context.Utilities.newBlob=(bytes,type,name)=>({bytes,type,name});
 context.GmailApp={getAliases:()=>['noreply@speakboldly.space','billing@speakboldly.space'],sendEmail:(to,subject,body,options)=>emails.push({to,subject,body,...options})};
 const owner=data=>request({key:'private-test-key',...data});
 assert.equal(owner({action:'emailRoutingSettings'}).finalReportAttachments,true);
 const files=[{name:'First attempt.pdf',base64:pdf},{name:'Retake.pdf',base64:pdf}];
 const payload={action:'sendClientEmail',clientId:'student-1',kind:'final',pdfBase64:pdf,additionalAttachments:files,requestId:'final-with-corrections'};
 assert.equal(owner({...payload,kind:'progress'}).ok,false);
 assert.equal(owner({...payload,additionalAttachments:[{name:'File.png',base64:pdf}]}).ok,false);
 assert.equal(owner({...payload,additionalAttachments:[{name:'Large.pdf',base64:encode(Buffer.concat([Buffer.from('%PDF-'),Buffer.alloc(5500000)]))}]}).ok,false);
 assert.equal(emails.length,0);
 const sent=owner(payload);
 assert.equal(sent.status,'sent',sent.error);
 assert.equal(owner(payload).status,'sent');
 assert.equal(emails.length,1);
 assert.equal(emails[0].to,'private@example.com');
 const attachments=Array.from(emails[0].attachments);
 assert.match(attachments[0].name,/Final exam report/);
 assert.deepEqual(attachments.slice(1).map(file=>file.name),files.map(file=>file.name));
});
