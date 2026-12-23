import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createSheetExamFixture} from './sheet-exam-fixture.mjs';

test('the survey email greets the selected client and uses the saved address and survey',()=>{
 const fixture=createSheetExamFixture();
 fixture.context.sbVerifiedFrom=()=> 'noreply@speakboldly.space';
 fixture.context.sbSendDomainEmail=message=>fixture.emails.push(message);
 const request={action:'sendClientEmail',key:'private-test-key',clientId:'student-1',kind:'survey',
  requestId:randomUUID(),recipient:'override@example.com',surveyUrl:'https://example.com/unrelated'};
 const result=fixture.request(request);
 assert.equal(result.status,'sent',result.error);
 assert.equal(fixture.request(request).status,'sent');
 assert.equal(fixture.emails.length,1);
 const [email]=fixture.emails;
 assert.equal(email.to,'private@example.com');
 assert.match(email.body,/^Hi Test Student!\n\nI’d love your feedback/);
 assert.match(email.body,/you can answer anonymously/);
 assert.match(email.body,/https:\/\/feedback\.speakboldly\.space\/survey\//);
 assert.doesNotMatch(email.htmlBody,/example\.com/);
 assert.equal(email.attachments,undefined);
});

test('a survey can be sent once per client level, including after a refresh or new round',()=>{
 const fixture=createSheetExamFixture();
 fixture.context.sbVerifiedFrom=()=> 'noreply@speakboldly.space';
 fixture.context.sbSendDomainEmail=message=>fixture.emails.push(message);
 const request={action:'sendClientEmail',key:'private-test-key',clientId:'student-1',kind:'survey'};
 const status=()=>fixture.request({...request,statusOnly:true});
 const send=expectedLevel=>fixture.request({...request,requestId:randomUUID(),expectedLevel});
 const row=fixture.sheets.get('Clients').rows[1];
 assert.equal(status().status,'available');
 assert.equal(fixture.emails.length,0);
 assert.equal(send('2').status,'sent');
 row[11]='Next round';
 assert.equal(status().status,'sent');
 assert.equal(send('2').alreadySent,true);
 assert.equal(fixture.emails.length,1);
 row[4]='Level 3';
 assert.equal(status().status,'available');
 assert.match(send('2').error,/client level changed/i);
 assert.equal(send('3').status,'sent');
 assert.equal(fixture.emails.length,2);
 row[4]='Level 2';
 assert.equal(status().status,'sent');
 assert.equal(send('2').alreadySent,true);
 assert.equal(fixture.emails.length,2);
});

test('an uncertain delivery blocks another survey for the same client level',()=>{
 const fixture=createSheetExamFixture();
 fixture.context.sbVerifiedFrom=()=> 'noreply@speakboldly.space';
 let calls=0;
 fixture.context.sbSendDomainEmail=()=>{calls++;throw Error('Test transport error');};
 const request={action:'sendClientEmail',key:'private-test-key',clientId:'student-1',kind:'survey'};
 assert.match(fixture.request({...request,requestId:randomUUID()}).error,/delivery could not be confirmed/i);
 assert.equal(fixture.request({...request,statusOnly:true}).status,'pending');
 assert.equal(fixture.request({...request,requestId:randomUUID()}).status,'pending');
 assert.equal(calls,1);
});
