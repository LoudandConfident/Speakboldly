import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initializeClientSheet,clearClientSheet,clientSheetConnected,loadClientsFromSheet} from './client-sheet.js';
function device(){const saved=new Map(),events=[];const form={elements:{endpoint:{value:'https://script.google.com/macros/s/test/exec',defaultValue:'https://script.google.com/macros/s/test/exec'},key:{value:''}},addEventListener(){}};const status={};const doc={querySelector:s=>s==='#client-sheet-connect'?form:s==='#client-sheet-status'?status:null,defaultView:{localStorage:{setItem:(k,v)=>saved.set(k,v),getItem:k=>saved.get(k)},Event:class{constructor(type){this.type=type;}}},dispatchEvent:e=>events.push(e.type)};return {connection:initializeClientSheet(doc),saved,events};}

test('the instructor dashboard and both exam tools use the same authenticated sheet connection',async()=>{
 const moduleFor=filename=>{
  const source=readFileSync(new URL(filename,import.meta.url),'utf8');
  const imported=source.match(/from ['"](\.\/client-sheet\.js[^'"]*)['"]/);
  assert.ok(imported,filename+' imports the Clients sheet connection');
  return import(imported[1]);
 };
 const [dashboard,speakBoldly,otherCurriculums]=await Promise.all([
  moduleFor('./admin-portal.js'),moduleFor('./general-english-exams-admin.js'),moduleFor('./other-exam-admin.js'),
 ]);
 assert.strictEqual(dashboard,speakBoldly);
 assert.strictEqual(dashboard,otherCurriculums);
});
test('a fresh device signs into shared records with its private key, without separate setup',async()=>{
 const old=globalThis.fetch;const remote=[{id:'shared-1',name:'Cloud Learner',email:'test@example.com',code:'0012',level:'2',payment:'Paid',amountPaid:0,hours:3,permissions:[]}];
 globalThis.fetch=async(url,options)=>{const data=JSON.parse(options.body);assert.equal(data.key,'private-test-key');return {ok:true,json:async()=>data.action==='checkConnection'?{ok:true,connected:true}:{ok:true,clients:remote}};};
 try{for(let i=0;i<2;i++){clearClientSheet();const d=device();assert(!clientSheetConnected());await d.connection.connect('private-test-key');assert(clientSheetConnected());assert.equal((await loadClientsFromSheet())[0].id,'shared-1');assert.equal(d.saved.size,1);assert(d.events.includes('client-sheet-configured'));}}finally{globalThis.fetch=old;clearClientSheet();}
});
test('invalid sign-in never establishes or saves a connection',async()=>{const old=globalThis.fetch;clearClientSheet();globalThis.fetch=async()=>({ok:true,json:async()=>({ok:false,error:'Incorrect connection key.'})});try{const d=device();await assert.rejects(d.connection.connect('wrong-key'),/Incorrect connection key/);assert(!clientSheetConnected());assert.equal(d.saved.size,0);assert.equal(d.events.length,0);}finally{globalThis.fetch=old;clearClientSheet();}});

test('the first sheet read uses the new password session on the deployment that issued it',async()=>{
 const d=device(),credential='SBI_'+'a'.repeat(72);
 const endpoint='https://script.google.com/macros/s/test/exec';
 clearClientSheet();
 try{
  assert.throws(()=>d.connection.acceptPasswordSession(endpoint.replace('/test/','/other/'),credential),/valid session/);
  assert(!clientSheetConnected());
  assert.equal(d.connection.acceptPasswordSession(endpoint,credential),true);
  assert.deepEqual(d.events,['client-sheet-configured']);
  assert.deepEqual(await loadClientsFromSheet(async(url,options)=>{
   assert.equal(url,endpoint);
   assert.deepEqual(JSON.parse(options.body),{action:'listClients',key:credential});
   return {ok:true,json:async()=>({ok:true,clients:[]})};
  }),[]);
 }finally{clearClientSheet();}
});

test('a short connection deadline interrupts body parsing and keeps failed connections unsaved',async()=>{
 const old=globalThis.fetch;clearClientSheet();const d=device();
 globalThis.fetch=async(url,options)=>({ok:true,json:()=>new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>reject(new DOMException('timeout','AbortError'))))});
 try{await assert.rejects(d.connection.connect('private-test-key',{timeoutMs:5}),error=>error.retryable===true);assert(!clientSheetConnected());assert.equal(d.saved.size,0);assert.equal(d.events.length,0);}finally{globalThis.fetch=old;clearClientSheet();}
});
test('connection transport never automatically retries operations that change client records',async()=>{
 const {sheetLibraryRequest}=await import('./client-sheet.js');const old=globalThis.fetch;clearClientSheet();let updates=0;const d=device();
 globalThis.fetch=async(url,options)=>{const data=JSON.parse(options.body);if(data.action==='checkConnection')return{ok:true,json:async()=>({ok:true,connected:true})};updates++;throw new TypeError('connection interrupted');};
 try{await d.connection.connect('private-test-key');await assert.rejects(sheetLibraryRequest('setClientActive',{clientId:'shared-1',active:false}),error=>error.retryable===true);assert.equal(updates,1);}finally{globalThis.fetch=old;clearClientSheet();}
});
