import test from 'node:test';import assert from 'node:assert/strict';import {initializeClientSheet,sendSheetClientEmail,clearClientSheet} from './client-sheet.js';
const endpoint='https://script.google.com/macros/s/test-email-routing/exec';
function connect(){const form={elements:{endpoint:{defaultValue:endpoint,value:endpoint},key:{value:''}},addEventListener(){},querySelector(){return {disabled:false};}},status={textContent:''};const doc={querySelector:s=>s==='#client-sheet-connect'?form:s==='#client-sheet-status'?status:null,defaultView:{localStorage:{getItem:()=>JSON.stringify({endpoint,key:'test-key'})}}};initializeClientSheet(doc).restore();}
test('an old deployment cannot send a report from the previous Gmail identity',async()=>{connect();const calls=[];const fetcher=async(_url,options)=>{const p=JSON.parse(options.body);calls.push(p.action);return{ok:true,json:async()=>({ok:false,error:'Invalid action.'})};};await assert.rejects(()=>sendSheetClientEmail('student-1','progress',{requestId:'test'},fetcher),/No email was sent/);assert.deepEqual(calls,['emailRoutingSettings']);clearClientSheet();});
test('report and financial sends proceed only after the matching sender route is verified',async()=>{for(const kind of ['progress','final','actionplan','notes','registration','paymentReminder']){connect();const calls=[];const sender=['registration','paymentReminder'].includes(kind)?'billing@speakboldly.space':'noreply@speakboldly.space';const fetcher=async(_url,options)=>{const p=JSON.parse(options.body);calls.push(p.action);return{ok:true,json:async()=>p.action==='emailRoutingSettings'?{ok:true,version:'domain-email-2026-10-24',routes:{[kind]:{from:sender}}}:{ok:true,status:'sent'}};};assert.equal((await sendSheetClientEmail('student-1',kind,{requestId:'test-'+kind},fetcher)).status,'sent');assert.deepEqual(calls,['emailRoutingSettings','sendClientEmail']);clearClientSheet();}});

test('the final report sends its additional files only after attachment support is verified',async()=>{
 const {sendFinalReportWithAttachments}=await import('./final-report-email.js');
 const files=[{name:'First attempt.pdf',base64:'JVBERi0='},{name:'Retake.pdf',base64:'JVBERi0='}];
 for(const supported of [false,true]){
  const calls=[];
  const request=async(action,data)=>{
   calls.push({action,data});
   if(action==='emailRoutingSettings')return {
    version:'domain-email-2026-10-24',routes:{final:{from:'noreply@speakboldly.space'}},finalReportAttachments:supported
   };
   return {ok:true,status:'sent'};
  };
  const send=()=>sendFinalReportWithAttachments('student-1','reportData',files,'report-request',request);
  if(supported){
   assert.equal((await send()).status,'sent');
   assert.deepEqual(calls[1],{action:'sendClientEmail',data:{clientId:'student-1',kind:'final',pdfBase64:'reportData',additionalAttachments:files,requestId:'report-request'}});
  }else{
   await assert.rejects(send(),/No email was sent/);
   assert.equal(calls.length,1);
  }
 }
});
