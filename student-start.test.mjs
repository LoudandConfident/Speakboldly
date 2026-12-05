import test from 'node:test';
import assert from 'node:assert/strict';
import {courseBookingUrl,requestedBookingType,requestedCourseRoutine,GENERAL_ENGLISH_BOOKING_TITLE} from './student-start.js';
test('new General English learners reach a shareable placement address on either schedule',()=>{
 for(const weekly of [2,3]){
  const url=new URL(courseBookingUrl({course:'general-8',sessionsPerWeek:weekly}),'https://speakboldly.space');
  assert.equal(url.pathname,'/learn/session-calendar/');assert.equal(url.searchParams.get('booking'),'placement');
  assert.equal(url.hash,'#students-portal/student/calendar');
  assert.deepEqual(requestedCourseRoutine(url.search),{course:GENERAL_ENGLISH_BOOKING_TITLE,sessionsPerWeek:weekly});
  assert.equal(requestedBookingType({search:url.search}),'placement');
 }
});
test('enrolled booking remains a session and intentional choices override an earlier placement URL',()=>{
 const url=new URL(courseBookingUrl({kind:'session',course:'general-8'}),'https://speakboldly.space');
 assert.equal(url.searchParams.get('booking'),'session');
 assert.equal(requestedBookingType({stored:'session',search:'?booking=placement'}),'session');
 assert.equal(requestedBookingType({requested:'placement',stored:'session',search:'?booking=session'}),'placement');
 assert.throws(()=>courseBookingUrl({kind:'trial'}));
 assert.equal(requestedCourseRoutine('?program=general-8&weekly=10').sessionsPerWeek,null);
 assert.deepEqual(requestedCourseRoutine('?program=untrusted&weekly=2'),{course:'',sessionsPerWeek:null});
});
