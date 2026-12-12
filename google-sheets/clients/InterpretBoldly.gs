// Phase-one quote and partnership intake. Credentials come from the existing owner session.
function sbInterpretBoldly(p, size) {
 const action=String(p.action||'');
 if(size>7950000)throw Error('Keep files below 6 MB total.');
 const props=PropertiesService.getScriptProperties();
 const book=SpreadsheetApp.openById(props.getProperty('CLIENT_SHEET_ID'));
 const reply=result=>response({ok:true,...result});
 const defaults={services:[],pairs:[],faq:[],attachments:false,tracking:true};
 const serviceIds=['simultaneous','consecutive','remote','liaison','specialized'];
 const statuses=['Request submitted','Under review','Additional information required','Quotation prepared','Quotation sent','Closed'];
 const settingsSheet=book.getSheetByName('Interpret settings');
 const raw=settingsSheet?.getRange(2,1).getValue()||'';
 const config={...defaults,...(raw?JSON.parse(raw):{}),tracking:true};
 if(action==='interpretSettings'){
  return reply({settings:{services:config.services,pairs:config.pairs,faq:config.faq,attachments:config.attachments,tracking:true}});
 }
 const owner=action.startsWith('interpretOwner');
 if(owner)sbRequireClientConnection(p);
 const lock=LockService.getScriptLock();
 lock.waitLock(20000);
 try{
  if(action==='interpretOwnerSettings'){
   const input=p.settings;
   if(!input)return reply({settings:config});
   if(!Array.isArray(input.services)||!input.services.every(id=>serviceIds.includes(id))||
      !Array.isArray(input.pairs)||input.pairs.length>40||input.pairs.some(pair=>typeof pair!=='string'||!pair.trim()||pair.length>90)||
      !Array.isArray(input.faq)||input.faq.length>30||input.faq.some(row=>!Array.isArray(row)||row.length!==2||row.some(text=>typeof text!=='string'||!text.trim()||text.length>500)))
    throw Error('Check service IDs, pairs and FAQ entries.');
   const saved={services:[...new Set(input.services)],pairs:[...new Set(input.pairs)],faq:input.faq,attachments:input.attachments===true};
   if(!settingsSheet){
    const sheet=book.insertSheet('Interpret settings');sheet.appendRow(['Public catalog JSON','Private materials folder ID']);sheet.appendRow([JSON.stringify(saved)]);
    if(saved.attachments)sheet.getRange(2,2).setValue(DriveApp.createFolder('Interpret Boldly · Private request materials').getId());
   }else{
    if(saved.attachments&&!settingsSheet.getRange(2,2).getValue())settingsSheet.getRange(2,2).setValue(DriveApp.createFolder('Interpret Boldly · Private request materials').getId());
    settingsSheet.getRange(2,1).setValue(JSON.stringify(saved));
   }
   return reply({settings:{...saved,tracking:true}});
  }
  let sheet=book.getSheetByName('Interpret requests');
  const headers=['Reference','Received at (UTC)','Client email','Category','Request JSON','Status','Tracking hash','Private file IDs','Notification status','Audit JSON'];
  if(!sheet&&action==='interpretSubmit'){
   sheet=book.insertSheet('Interpret requests');sheet.appendRow(headers);sheet.setFrozenRows(1);
  }
  const rows=sheet&&sheet.getLastRow()>1?sheet.getRange(2,1,sheet.getLastRow()-1,headers.length).getValues():[];
  const id=String(p.requestId||'');
  const index=rows.findIndex(row=>row[0]===id);
  if(action==='interpretTrack'){
   const token=String(p.token||'');
   if(index<0||!/^[a-f0-9]{40,64}$/i.test(token)||sbExamHash(token)!==rows[index][6])throw Error('The reference and tracking code could not be verified.');
   return reply({status:rows[index][5]});
  }
  if(action==='interpretOwnerList'){
   return reply({statuses,requests:rows.slice(-120).reverse().map(row=>({id:row[0],received:row[1],email:String(row[2]).replace(/^'/,''),category:row[3],fields:JSON.parse(row[4]),status:row[5],notification:row[8],audit:JSON.parse(row[9]||'[]'),materials:JSON.parse(row[7]||'[]').map(file=>({id:file.id,name:file.name}))}))});
  }
  if(action==='interpretOwnerStatus'){
   if(index<0||!statuses.includes(p.status))throw Error('Choose a valid request and status.');
   if(rows[index][5]!==p.status){
    const audit=JSON.parse(rows[index][9]||'[]');
    audit.push({at:new Date().toISOString(),by:Session.getEffectiveUser().getEmail(),status:p.status});
    sheet.getRange(index+2,6,1,5).setValues([[p.status,rows[index][6],rows[index][7],rows[index][8],JSON.stringify(audit.slice(-100))]]);
   }
   return reply({status:p.status});
  }
  if(action!=='interpretSubmit')throw Error('Invalid interpretation request.');
  const input=p.fields||{},fields={};
  const allowed=['name','company','role','email','phone','clientCountry','clientType','service','source','target','direction','industry','subject','description','audience','speakers','languages','date','start','end','timezone','duration','eventType','lastDate','country','city','venue','platform','equipment','recording','travel','requirements','nda','frequency','volume'];
  for(const name of allowed){const value=input[name];if(value!==undefined&&typeof value!=='string')throw Error('Invalid request detail.');if(value?.trim())fields[name]=value.trim();}
  const category=String(p.category||''),email=String(fields.email||'').toLowerCase(),date=fields.date||'';
  const iso=value=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+'T00:00:00Z'))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;
  const time=value=>/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(value);
  if(p.website||!/^IB-[A-F0-9]{32}$/.test(id)||!['quotation','partnership'].includes(category)||!fields.name||fields.name.length>100||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||
     !fields.source||!fields.target||fields.source.toLowerCase()===fields.target.toLowerCase()||!fields.description||!iso(date)||!time(fields.start)||!time(fields.end)||
     !fields.timezone||!['On-site','Remote','Hybrid'].includes(fields.eventType)||!['One way','Both ways'].includes(fields.direction)||
     fields.lastDate&&(!iso(fields.lastDate)||fields.lastDate<date)||(!fields.lastDate||fields.lastDate===date)&&fields.end<=fields.start||
     fields.service&&!config.services.includes(fields.service)||Object.values(fields).some(value=>value.length>1200))
   throw Error('Check your contact, language and event details.');
  if(index>=0){
   if(rows[index][3]!==category||rows[index][4]!==JSON.stringify(fields))throw Error('Start a new request to change these details.');
   return reply({reference:id,confirmationSent:rows[index][8]==='sent',alreadyReceived:true});
  }
  const today=Utilities.formatDate(new Date(),'Africa/Cairo','yyyy-MM-dd');
  const daily=rows.filter(row=>Utilities.formatDate(new Date(row[1]),'Africa/Cairo','yyyy-MM-dd')===today);
  if(daily.length>=45||daily.filter(row=>String(row[2]).replace(/^'/,'')===email).length>=3)throw Error('The daily intake limit has been reached. Please contact Speak Boldly.');
  const attachments=p.attachments||[];
  if(!Array.isArray(attachments)||attachments.length>3||attachments.length&&!config.attachments)throw Error('File upload is unavailable or exceeds the limit.');
  const validated=attachments.map(file=>{
   const name=String(file.name||''),ext=name.split('.').pop().toLowerCase(),encoded=file.base64;
   if(!['pdf','docx','pptx'].includes(ext)||name.length>120||/[\\/\r\n]/.test(name)||typeof encoded!=='string'||encoded.length>2600000||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))throw Error('Use a PDF, DOCX or PPTX file under 2 MB.');
   const bytes=Utilities.base64Decode(encoded);
   const pdf=String.fromCharCode(...bytes.slice(0,5).map(byte=>byte&255))==='%PDF-';
   if(bytes.length>1900000||(ext==='pdf'?!pdf:(bytes[0]&255)!==80||(bytes[1]&255)!==75))throw Error('A preparation file does not match its format.');
   const mime=ext==='pdf'?'application/pdf':ext==='docx'?'application/vnd.openxmlformats-officedocument.wordprocessingml.document':'application/vnd.openxmlformats-officedocument.presentationml.presentation';
   return {blob:Utilities.newBlob(bytes,mime,name),name};
  });
  const materialFiles=[];
  try{
   if(validated.length){
    const folder=DriveApp.getFolderById(settingsSheet.getRange(2,2).getValue());
    sbInterpretPrivateFolder(folder);
    for(const file of validated)materialFiles.push({name:file.name,id:folder.createFile(file.blob).getId()});
   }
   const token=(Utilities.getUuid()+Utilities.getUuid()).replace(/-/g,'').slice(0,48);
   const audit=[{at:new Date().toISOString(),by:'Verified intake form',status:'Request submitted'}];
   sheet.appendRow([id,new Date().toISOString(),"'"+email,category,JSON.stringify(fields),'Request submitted',sbExamHash(token),JSON.stringify(materialFiles),'pending',JSON.stringify(audit)]);
   SpreadsheetApp.flush();
   const row=sheet.getLastRow();
   let sent=false;
   try{
    MailApp.sendEmail({to:'interpret@speakboldly.space',replyTo:email,subject:'Interpret Boldly request '+id,body:'Review the new '+category+' request in your private dashboard.\n\nReference '+id,name:'Interpret Boldly'});
    MailApp.sendEmail({to:email,subject:'Interpret Boldly request received',body:'We received your request. It will be reviewed before a quotation or booking is confirmed.\n\nReference '+id+'\nPrivate tracking code '+token+'\n\nhttps://speakboldly.space/literatespace/interpret-boldly/#ib-tracker',name:'Interpret Boldly'});
    sent=true;
   }catch{}
   sheet.getRange(row,9).setValue(sent?'sent':'delivery unconfirmed');
   return reply({reference:id,token,confirmationSent:sent});
  }catch(error){
   if(!sheet.getRange(2,1,Math.max(1,sheet.getLastRow()-1),1).getValues().some(row=>row[0]===id)){
    for(const file of materialFiles)DriveApp.getFileById(file.id).setTrashed(true);
   }
   throw error;
  }
 }finally{lock.releaseLock();}
}

// Run in the private project editor after saving. Existing configuration is preserved.
function enableInterpretBoldlyUploads() {
 const lock=LockService.getScriptLock();
 lock.waitLock(20000);
 try{
  const book=SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('CLIENT_SHEET_ID'));
  let sheet=book.getSheetByName('Interpret settings');
  if(!sheet){
   sheet=book.insertSheet('Interpret settings');
   sheet.appendRow(['Public catalog JSON','Private materials folder ID']);
  }
  const range=sheet.getRange(2,1,1,2),[raw,id]=range.getValues()[0];
  const config=raw?JSON.parse(raw):{services:[],pairs:[],faq:[]};
  const folder=id?DriveApp.getFolderById(id):DriveApp.createFolder('Interpret Boldly · Private request materials');
  sbInterpretPrivateFolder(folder);
  range.setValues([[JSON.stringify({...config,attachments:true}),folder.getId()]]);
  SpreadsheetApp.flush();
  const result=JSON.parse(sbInterpretBoldly({action:'interpretSettings'},0).getContent());
  if(!result.ok||!result.settings.attachments||!result.settings.tracking)throw Error('Interpret Boldly settings failed verification.');
  console.log('Interpret Boldly uploads are enabled. Drive folder is private and tracking settings passed.');
 }finally{lock.releaseLock();}
}

function sbInterpretPrivateFolder(folder){
 if(folder.isTrashed()||folder.getSharingAccess()!==DriveApp.Access.PRIVATE||folder.getEditors().length||folder.getViewers().length)
  throw Error('Preparation materials require an owner-only private Drive folder.');
}
