// Routes anonymous placement answers to the existing private submissions mailbox.
function sbPlacementCorrectionSubmit(data){
 const send=response=>ContentService.createTextOutput(JSON.stringify(response)).setMimeType(ContentService.MimeType.JSON);
 try{
  const version='speak-boldly-balanced-50-v5',requestId=String(data.requestId||''),browserId=String(data.browserId||'');
  if(data.version!==version||!/^[\w-]{16,80}$/.test(requestId)||!/^[\w-]{16,80}$/.test(browserId)||data.website)throw Error('Refresh the assessment before sending the corrections.');
  const answers=data.answers;
  if(!answers||Array.isArray(answers)||typeof answers!=='object'||Object.keys(answers).some(key=>!/^q(?:[1-9]|[1-4][0-9]|50)$/.test(key)||!/^([0-3])$/.test(String(answers[key]))))throw Error('Invalid assessment answers.');
  const cache=CacheService.getScriptCache(),key='sb-placement-correction-bank-v5';
  let raw=cache.get(key);
  const root='https://speakboldly.space/';
  if(!raw){
   const bankResponse=UrlFetchApp.fetch(root+'student-files/placement-review-v5.json',{muteHttpExceptions:true});
   if(bankResponse.getResponseCode()!==200)throw Error('The marking guide is temporarily unavailable.');
   raw=bankResponse.getContentText();
  }
  const bank=JSON.parse(raw);
  if(bank.version!==version||bank.questions.length!==50)throw Error('The assessment version does not match its marking guide.');
  cache.put(key,raw,21600);
  let score=0,answered=0;
  const corrections=bank.questions.map(q=>{
   const rawAnswer=answers['q'+q.number],selected=rawAnswer===undefined?null:Number(rawAnswer);
   if(selected!==null)answered++;
   if(selected===q.correct)score++;
   return {q,selected};
  });
  const level=score<10?'Below A1':score<20?'A1–A2':score<30?'A2–B1':score<40?'B1–B2':'B2–C1';
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const name='Placement '+sbExamHash(browserId).slice(0,12);
  const reviewId=sbExamHash(JSON.stringify(corrections.map(item=>item.selected)));
  const message='Corrected placement assessment. Score: '+score+' / 50. Estimated level: '+level+'. Answered: '+answered+' / 50. Correction record: '+reviewId;
  const saved=sbPlacementDeliveryRow_(requestId,name,reviewId,false);
  if(saved==='sent')return send({ok:true,status:'sent'});
  let paper='',logo='';
  try{
   const images=UrlFetchApp.fetchAll(['session-whiteboard.png','sb-policy-logo.png'].map(name=>({url:root+'document-templates/'+name,muteHttpExceptions:true})));
   [paper,logo]=images.map(image=>image.getResponseCode()===200?'data:image/png;base64,'+Utilities.base64Encode(image.getContent()):'');
  }catch(_){}
  const blocks=corrections.map(({q,selected})=>'<section><h2>'+q.number+'. '+escape(q.question)+'</h2><p><strong>'+(
   selected===q.correct?'Correct':selected===null?'Unanswered':'Incorrect')+'</strong> · Answer: '+escape(selected===null?'No answer':q.options[selected])+'<br>Correct answer: '+escape(q.options[q.correct])+'<br>'+escape(q.why)+'</p></section>').join('');
  const html='<!doctype html><html><head><meta charset="utf-8"><style>@page{size:A4;margin:42pt}body{font:11pt Arial,sans-serif;color:#193c32;'+(paper?'background:#fff url("'+paper+'") repeat;':'')+'}h1{font-size:20pt}h2{font-size:12pt;margin:0 0 5pt}section{break-inside:avoid;page-break-inside:avoid;border-bottom:1px solid #cbd8cc;margin:0 0 8pt}p{line-height:1.45;margin:0 0 8pt}footer{margin-top:15pt;font-size:8pt}</style></head><body>'+(logo?'<img width="44" height="44" src="'+logo+'" alt="Speak Boldly">':'')+'<h1>Corrected Speak Boldly placement assessment</h1><p>Score: '+score+' / 50 · Estimated level: '+escape(level)+' · Answered: '+answered+' / 50</p><p>Anonymous attempt '+escape(requestId)+'</p>'+blocks+'<footer>English Language Coaching<br>© 2026 Speak Boldly. All rights reserved.</footer></body></html>';
  const pdf=Utilities.newBlob(html,'text/html','placement.html').getAs('application/pdf').setName('Corrected Speak Boldly placement assessment.pdf');
  if(MailApp.getRemainingDailyQuota()<1)throw Error('Email is temporarily unavailable.');
  const job=sbPlacementDeliveryRow_(requestId,name,reviewId,true);
  if(job==='sent')return send({ok:true,status:'sent'});
  try{
   MailApp.sendEmail({to:'Submissions@speakboldly.space',subject:'Corrected Speak Boldly placement assessment',body:message,attachments:[pdf],name:'Speak Boldly'});
  }catch(error){
   job.sheet.getRange(job.row,5).setValue('delivery_unknown');
   throw Error('The assessment is saved. Email delivery is unconfirmed.');
  }
  job.sheet.getRange(job.row,5).setValue('sent');
  return send({ok:true,status:'sent'});
 }catch(error){return send({ok:false,error:String(error.message||error)});}
}

function sbPlacementDeliveryRow_(requestId,name,reviewId,claim){
 const lock=LockService.getScriptLock();
 lock.waitLock(20000);
 try{
  const book=sbExamBook(),tabName='Placement submissions';
  let sheet=book.getSheetByName(tabName);
  const rows=sheet&&sheet.getLastRow()>1?sheet.getRange(2,1,sheet.getLastRow()-1,5).getValues():[];
  const existing=rows.find(row=>row[0]===requestId);
  if(existing){
   if(existing[2]!==name||existing[3]!==reviewId)throw Error('The saved assessment does not match this submission.');
   if(existing[4]==='sent')return 'sent';
   throw Error('The assessment is saved. Email delivery is unconfirmed.');
  }
  if(!claim)return null;
  const since=Date.now()-86400000,recent=rows.filter(row=>Date.parse(row[1])>since);
  if(recent.length>=50||recent.filter(row=>row[2]===name).length>=3)throw Error('The daily submission limit has been reached. Try again tomorrow.');
  if(!sheet){sheet=book.insertSheet(tabName);sheet.appendRow(['Request ID','Created at (UTC)','Anonymous learner','Answer fingerprint','Email status']);sheet.setFrozenRows(1);}
  const row=sheet.getLastRow()+1;
  sheet.getRange(row,1,1,5).setValues([[requestId,new Date().toISOString(),name,reviewId,'sending']]);
  SpreadsheetApp.flush();
  return {sheet,row};
 }finally{lock.releaseLock();}
}
