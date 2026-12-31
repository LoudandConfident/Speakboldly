import {test} from 'node:test';
import assert from 'node:assert/strict';
import {clientSessionProgress,nextPackageAppointment,sessionProgressLabel,sessionRoundLabel} from './client-session-progress.js';

const client={id:'fixture',level:'1',packageSessions:12};
const booking=(day,number,extra={})=>({
 id:'fixture-'+day+'-'+number,clientId:client.id,level:'1',number,date:'2026-12-'+day,
 time:'16:00',startsAt:'2026-12-'+day+'T14:00:00Z',duration:60,...extra
});
const asOf=(day,time)=>Date.parse('2026-12-'+day+'T'+time+'Z');

test('calendar shows three remaining after appointment nine, including imported rounds without earlier dates',()=>{
 const lesson=booking('10',9);
 const sessions=[lesson,booking('11',10)];
 assert.equal(clientSessionProgress(client,sessions,{now:asOf('10','13:00'),appointment:lesson}).remaining,3);
 assert.equal(clientSessionProgress(client,sessions,{now:asOf('10','15:00')}).remaining,3);
});

test('a completed round stays editable and a booked new round resets its progress',()=>{
 const end=booking('10',12),next=booking('20',1,{newRound:true});
 const now=asOf('10','16:00');
 assert.equal(sessionProgressLabel(clientSessionProgress(client,[end],{now})),'Round complete · 0 sessions remaining');
 const restarted=clientSessionProgress(client,[end,next],{now});
 assert.equal(restarted.remaining,12);
 assert.equal(restarted.reenrollments,1);
});

test('cancelled, free, trial and other-level sessions stay outside the package',()=>{
 const sessions=[booking('06',8),booking('07',9,{reminderStatus:'cancelled'}),booking('08',10,{program:'Free session'}),
  booking('09',11,{program:'Trial session'}),booking('10',12,{level:'2'})];
 assert.equal(clientSessionProgress(client,sessions,{now:asOf('10','16:00')}).remaining,4);
 assert.equal(clientSessionProgress(client,sessions,{appointment:sessions[2]}),null);
});

test('the appointment uses its saved number after the client moves up a level',()=>{
 const program='General English';
 const appointment=booking('10',9,{program});
 const promoted={...client,program,level:'2',enrollmentHistory:[{level:'1',closedAt:'2026-12-11T00:00:00Z'}]};
 assert.deepEqual(clientSessionProgress(promoted,[appointment],{appointment}),{target:12,completed:9,booked:9,remaining:3,reenrollments:0});
});

test('a level change in the middle of the same package leaves the next spot at ten',()=>{
 const program='General English';
 const promoted={...client,program,level:'2',enrollmentHistory:[{level:'1',reason:'advanced',closedAt:'2026-12-10T08:00:00Z'}]};
 const lessons=[booking('01',1,{program}),booking('10',9,{program})];
 const visible=clientSessionProgress(promoted,lessons,{now:asOf('10','15:30')});
 assert.equal(sessionRoundLabel(visible),'9/12 sessions · First enrolment');
 assert.equal(visible.remaining,3);
 assert.equal(nextPackageAppointment(promoted,lessons,{program,date:'2026-12-11'}).number,10);
 const next=booking('11',10,{program,level:'2'});
 assert.equal(nextPackageAppointment(promoted,[...lessons,next],{program,date:'2026-12-12'}).number,11);
 const switched=booking('20',1,{program,level:'2',newRound:true});
 const newRound=nextPackageAppointment({...promoted,active:false},[...lessons,switched],{program,date:'2026-12-21'});
 assert.equal(newRound.number,2);
 assert.match(sessionRoundLabel(newRound,newRound.number),/Re-enrolled 1st time/);
});


test('the active General English round survives a four-to-eight-session programme label change',()=>{
 const client={id:'sample',level:'2',program:'General English — 4 sessions',packageSessions:8};
 const dates=['2026-12-23','2026-12-30','2026-12-31'];
 const appointments=dates.map((date,index)=>({
  id:'s'+index,clientId:client.id,number:index+1,date,time:'10:00',
  level:'2',program:'General English — 8 sessions',newRound:index===0
 }));
 assert.equal(clientSessionProgress(client,appointments,{today:'2027-01-01',appointment:appointments[2]}).remaining,5);
 assert.equal(clientSessionProgress(client,appointments,{today:'2027-01-01'}).booked,3);
 assert.equal(nextPackageAppointment(client,appointments,{date:'2027-01-01'}).number,4);
});
