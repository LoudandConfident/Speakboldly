import test from 'node:test';
import assert from 'node:assert/strict';
import {createSheetExamFixture} from './sheet-exam-fixture.mjs';

test('the finance payment action changes only Amount paid and rejects stale edits',()=>{
 const fixture=createSheetExamFixture();
 const sheet=fixture.sheets.get('Clients'),original=[...sheet.rows[1]];
 const request={action:'setClientAmountPaid',key:'private-test-key',clientId:'student-1',expectedAmount:100,amountPaid:235.75};
 assert.equal(fixture.request(request).amountPaid,235.75);
 assert.equal(fixture.request(request).amountPaid,235.75);
 assert.deepEqual(sheet.rows[1],original.map((value,index)=>index===6?235.75:value));
 assert.match(fixture.request({...request,amountPaid:20}).error,/changed on another device/i);
 assert.equal(fixture.request({...request,expectedAmount:235.75,amountPaid:0}).amountPaid,0);
 assert.match(fixture.request({...request,expectedAmount:0,amountPaid:1.234}).error,/valid client and paid amount/i);
});
