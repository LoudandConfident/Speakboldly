// Requires the enrollment-aware hub grant verifier from the existing live Clients project.
function sbLearningProgress(data) {
 const grants=data.hubGrants||{};
 const load=typeof sbHubEnrolledClients==='function'?sbHubEnrolledClients:null;
 if(!load||typeof sbHubVerifiedGrant!=='function')throw Error('Learning progress needs enrolled account access.');
 const clients=load();
 let student;
 for(const key of Object.keys(grants).slice(0,60)){
  if(!/^(?:(?:material|listening|exercises|exams):(?:[1-9]|1[0-2])|other-exams:[1-6]|library:[a-z-]+)$/.test(key))continue;
  const verified=sbHubVerifiedGrant(key,grants[key],()=>clients);
  if(verified?.enrollment){student=clients.find(client=>client.fingerprint===verified.enrollment);if(student)break;}
 }
 if(!student)throw Error('Connect your enrolled account first.');
 const today=Utilities.formatDate(new Date(),'Africa/Cairo','yyyy-MM-dd');
 const changes=data.changes;
 if(!Array.isArray(changes)||changes.length>190)throw Error('Invalid progress update.');
 const activities=['At the café','At the airport','At the hotel','Job interview','Business meeting','Negotiation','Shopping','At the doctor’s',
  'Making a complaint','A difficult conversation','Giving a presentation','Everyday conversation','Picture Storytelling','Continue the Story',
  'Choose Your Adventure','Story Sequencing','Listen and Retell','Creative Writing','Phonetics Lab','Shadowing Studio','Connected Speech',
  'Speak for 60 Seconds','Record, Improve and Retry'];
 const date=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+'T12:00:00Z'))&&new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value;
 for(const item of changes){
  if(!item||!date(item.day)||item.day>today||!Array.isArray(item.steps))throw Error('Invalid progress record.');
  if(item.id==='mission:'+item.day){
   if(item.day<'2026-10-15'||item.label!=='Daily Challenge'||item.steps.length>5||!item.steps.every(step=>['started','try','fix','dictation','complete'].includes(step)))throw Error('Invalid mission progress.');
  }else if(!activities.includes(item.label)||!/^[ABC][12]$/.test(item.level)||item.id!=='studio:'+item.label+':'+item.level+':'+item.day||item.steps.join()!=='complete'){
   throw Error('Invalid Studio progress.');
  }
 }
 const book=SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('CLIENT_SHEET_ID'));
 const lock=LockService.getScriptLock();
 lock.waitLock(20000);
 try{
  let sheet=book.getSheetByName('Learning progress');
  if(!sheet&&changes.length){
   sheet=book.insertSheet('Learning progress');
   sheet.appendRow(['Student ID','Progress JSON']);
  }
  const rows=sheet&&sheet.getLastRow()>1?sheet.getRange(2,1,sheet.getLastRow()-1,2).getValues():[];
  const index=rows.findIndex(row=>String(row[0])===student.id);
  const previous=index<0?[]:JSON.parse(rows[index][1]||'[]');
  const merged=new Map(previous.map(item=>[item.id,item]));
  for(const item of changes){
   const {id,day,label,level,steps}=item;
   const prior=merged.get(id);
   const checks=[...new Set([...(prior?.steps||[]),...steps])];
   if(id.startsWith('mission:')&&['try','fix','dictation'].every(step=>checks.includes(step))&&!checks.includes('complete'))checks.push('complete');
   merged.set(id,{id,day,label,...(id.startsWith('studio:')?{level}:{}),steps:checks});
  }
  const records=[...merged.values()].sort((a,b)=>a.day.localeCompare(b.day)).slice(-190);
  if(changes.length){
   const row=index<0?sheet.getLastRow()+1:index+2;
   sheet.getRange(row,1,1,2).setValues([[student.id,JSON.stringify(records)]]);
   SpreadsheetApp.flush();
  }
  const asDay=value=>{
   if(value instanceof Date)return Utilities.formatDate(value,'Africa/Cairo','yyyy-MM-dd');
   return String(value||'').replace(/^'/,'');
  };
  const read=(name,columns)=>{
   const source=book.getSheetByName(name);
   return source&&source.getLastRow()>1?source.getRange(2,1,source.getLastRow()-1,columns).getValues():[];
  };
  const events=read('Sessions',15).filter(row=>String(row[1]).replace(/^'/,'')===student.id&&date(asDay(row[3]))&&String(row[7]).toLowerCase()!=='cancelled')
   .map(row=>({kind:'Session',day:asDay(row[3]),time:row[4] instanceof Date?Utilities.formatDate(row[4],'Africa/Cairo','HH:mm'):String(row[4]).replace(/^'/,''),label:String(row[10]||'English coaching').replace(/^'/,'')}));
  for(const row of read('Learning assignments',5)){
   if(String(row[0]).replace(/^'/,'')!==student.id||!row[1]||String(row[4]).toLowerCase()==='cancelled')continue;
   const label=String(row[1]).replace(/^'/,'').slice(0,150);
   if(date(asDay(row[2])))events.push({kind:'Assignment',day:asDay(row[2]),label});
   if(date(asDay(row[3])))events.push({kind:'Deadline',day:asDay(row[3]),label});
  }
  return response({ok:true,records,events});
 }finally{lock.releaseLock();}
}
