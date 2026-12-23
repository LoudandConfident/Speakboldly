import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {surveyEmailDraft} from './client-actions.js';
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
 const draft=new URL(surveyEmailDraft({name:'Test Student',email:'private@example.com'}));
 assert.equal(draft.protocol,'mailto:');
 assert.equal(draft.pathname,email.to);
 assert.equal(draft.searchParams.get('subject'),email.subject);
 assert.equal(draft.searchParams.get('body'),email.body);
});
