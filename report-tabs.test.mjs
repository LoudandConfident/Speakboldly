import test from 'node:test';import assert from 'node:assert/strict';
import {openClientReportTab,readReportTab,REPORT_TAB_PREFIX} from './report-tabs.js';
function windowStub(blocked=false){const items=new Map();return {location:{href:'https://example.com/Speakboldly/#students-portal',hash:'#test-id'},crypto:{randomUUID:()=> 'test-id'},sessionStorage:{setItem:(k,v)=>items.set(k,v),getItem:k=>items.get(k)||null,removeItem:k=>items.delete(k)},open(url,target){this.opened={url,target,payload:JSON.parse(items.get(REPORT_TAB_PREFIX+'test-id'))};return blocked?null:{};}};}
test('report handoff opens a same-origin tab with selected client and no credentials in URL',()=>{
 for(const type of ['progress','final','registration','notes','actionplan']){const win=windowStub();openClientReportTab(win,type,{id:'client-1',name:'Sara',email:'sara@example.com',code:'1234'},'https://script.google.com/macros/s/test/exec');assert.equal(win.opened.url,'https://example.com/Speakboldly/report-editor.html#test-id');assert.equal(win.opened.target,'_blank');assert.equal(win.opened.payload.type,type);assert.deepEqual(win.opened.payload.client,{id:'client-1',name:'Sara',email:'sara@example.com'});assert.equal(win.sessionStorage.getItem(REPORT_TAB_PREFIX+'test-id'),null);}
});
test('blocked tabs keep a useful retry message and clean up handoff',()=>{const win=windowStub(true);assert.throws(()=>openClientReportTab(win,'progress',{id:'client-1'}),/Allow pop-ups/);assert.equal(win.sessionStorage.getItem(REPORT_TAB_PREFIX+'test-id'),null);});
test('report tab accepts its valid session handoff and rejects missing, invalid and expired payloads',()=>{const win=windowStub();assert.equal(readReportTab(win),null);const key=REPORT_TAB_PREFIX+'test-id',payload={type:'final',client:{id:'client-1'},createdAt:Date.now()};win.sessionStorage.setItem(key,JSON.stringify(payload));assert.deepEqual(readReportTab(win),payload);win.sessionStorage.setItem(key,JSON.stringify({...payload,type:'bad'}));assert.equal(readReportTab(win),null);win.sessionStorage.setItem(key,JSON.stringify({...payload,createdAt:Date.now()-9*60*60*1000}));assert.equal(readReportTab(win),null);});

test('instructor app keeps reports in its own window and preserves a private session handoff',()=>{const win=windowStub();win.location.href='https://example.com/Speakboldly/instructor.html#students-portal/teacher';win.location.assign=url=>win.assigned=url;openClientReportTab(win,'notes',{id:'client-1',name:'Sara',email:'sara@example.com'});assert.equal(win.opened,undefined);assert.equal(win.assigned,'https://example.com/Speakboldly/report-editor.html#test-id');const payload=JSON.parse(win.sessionStorage.getItem(REPORT_TAB_PREFIX+'test-id'));assert.equal(payload.appMode,true);assert.equal('key' in payload,false);assert.equal('connection' in payload,false);});

test('report handoff remembers the exact page that opened it',()=>{const store=new Map();let opened;const win={location:{href:'https://speakboldly.space/#students-portal/teacher'},crypto:{randomUUID:()=> 'return-test'},sessionStorage:{setItem:(k,v)=>store.set(k,v),removeItem(){}},open:url=>{opened=url;return {};}};openClientReportTab(win,'notes',{id:'client-1',name:'Test',email:'test@example.com'});const payload=JSON.parse([...store.values()][0]);assert.equal(payload.returnUrl,win.location.href);});

test('calendar session notes carry the appointment’s saved number in the private handoff',()=>{
 const win=windowStub();
 openClientReportTab(win,'notes',{id:'client-1'},'',{id:'appointment-7',number:'7'});
 assert.deepEqual(win.opened.payload.appointment,{id:'appointment-7',number:7});
 assert.doesNotMatch(win.opened.url,/appointment-7/);
 assert.throws(()=>openClientReportTab(win,'notes',{id:'client-1'},'',{number:0}),/valid session number/);
});

 test('generated student portal routes open the report at the website base, not under the tab folder',()=>{for(const route of ['/student-portal/','#students-portal']){const win=windowStub();win.location.href='https://speakboldly.space/student-portal/#students-portal/teacher';win.document={baseURI:'https://speakboldly.space/'};openClientReportTab(win,'notes',{id:'client-1'});assert.equal(win.opened.url,'https://speakboldly.space/report-editor.html#test-id');}});
