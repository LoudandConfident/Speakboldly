// Run once in Apps Script to grant email permission. This does not send an email.
function authorizeClientEmails(){MailApp.getRemainingDailyQuota();GmailApp.getAliases();}
// Run resetPermissions once, then retryPermissions in the Apps Script editor.
function resetPermissions(){ScriptApp.invalidateAuth();}
function retryPermissions(){
 const id=PropertiesService.getScriptProperties().getProperty('CLIENT_SHEET_ID');
 if(!id)throw new Error('CLIENT_SHEET_ID is missing. Keep your existing script properties.');
 SpreadsheetApp.openById(id).getName();
 MailApp.getRemainingDailyQuota();
 GmailApp.getAliases();
 console.log('Spreadsheet and email access confirmed. Deploy a New version with Execute as: Me.');
}

const SB_DOCUMENT_CREDENTIALS="English Language Coaching\nFounded by Mira Nasser Louis\n© 2026 Mira Nasser Louis. All rights reserved.";
const SB_EMAIL_CREDENTIALS="English Language Coaching\n© 2026 Speak Boldly. All rights reserved.";
const SB_EMAIL_LOGO='https://speakboldly.space/document-templates/sb-policy-logo.png';
const SB_ZOOM_URL=PropertiesService.getScriptProperties().getProperty('SB_ZOOM_URL')||'';
const SB_ZOOM_PASSCODE=PropertiesService.getScriptProperties().getProperty('SB_ZOOM_PASSCODE')||'';
function sbEnrollmentGreeting(client,logs,kind,meetings,book){
 if(!['registration','confirmation'].includes(kind))return '';
 const isIntroductory=row=>['Trial session','Assessment'].includes(String(row[10]||'').replace(/^'/,''));
 if(kind==='confirmation'&&(!meetings.length||meetings.every(isIntroductory)))return '';
 const history=client[10]?JSON.parse(String(client[10])):[];
 if(history.some(row=>row.reason==='advanced'||String(row.id||'').startsWith('advanced-')))return '';
 const prior=logs.filter(row=>String(row[1])===String(client[0])&&['sent','sending','delivery_unknown'].includes(String(row[4])));
 if(prior.some(row=>row[2]==='registration'))return '';
 const confirmations=prior.filter(row=>row[2]==='confirmation');
 if(confirmations.length){
  const read=(name,columns)=>{const sheet=book.getSheetByName(name);return sheet&&sheet.getLastRow()>1?sheet.getRange(2,1,sheet.getLastRow()-1,columns).getValues():[];};
  const recorded=read('Session confirmations',8),sessions=read('Sessions',11);
  if(confirmations.some(row=>{const match=recorded.find(sent=>String(sent[2])===String(row[0]));const session=match&&sessions.find(item=>String(item[0])===String(match[0]));return !session||!isIntroductory(session);}))return '';
 }
 const first=String(client[1]||'').replace(/^'/,'').trim().split(/\s+/)[0];
 return first?'Welcome, '+first+'!':'';
}
function sbEmailEscape(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function sbBrandedEmail(title,content,useSiteFont=false){
 const font=useSiteFont?'Rubik,Arial,sans-serif':'Arial,sans-serif';
 const head=useSiteFont?'<head><style>@font-face{font-family:Rubik;src:url(https://speakboldly.space/fonts/rubik-latin-variable.woff2) format(\'woff2\');font-weight:300 900}</style></head>':'';
 return '<!doctype html><html>'+head+'<body style="margin:0;background:#faf9f4;font-family:'+font+';color:#193c32"><table role="presentation" style="width:100%;max-width:600px;margin:auto;background:#fffef9;border-collapse:collapse"><tr><td style="padding:28px 28px 12px"><img src="'+SB_EMAIL_LOGO+'" width="58" height="58" alt="Speak Boldly logo" style="display:block;border-radius:10px"><h1 style="font-size:24px;margin:18px 0">'+sbEmailEscape(title)+'</h1></td></tr><tr><td style="padding:0 28px 28px;font-size:15px;line-height:1.7">'+content+'<p style="margin-top:28px;font-size:11px;line-height:1.45">'+sbEmailEscape(SB_EMAIL_CREDENTIALS).replace(/\n/g,'<br>')+'</p></td></tr></table></body></html>';
}
function sbUpcomingClientMeetings(book,clientId){
 const sheet=book.getSheetByName('Sessions');if(!sheet||sheet.getLastRow()<2)return [];
 return sheet.getRange(2,1,sheet.getLastRow()-1,16).getValues().filter(r=>String(r[1])===String(clientId)&&String(r[7])!=='cancelled'&&Number.isFinite(Date.parse(r[5]))&&Date.parse(r[5])>Date.now()).sort((a,b)=>Date.parse(a[5])-Date.parse(b[5]));
}
function sbEmailProgramName(value){return value==='Trial session'?'Conversation-based General English — Trial session':String(value||'').replace(/^General English/,'Conversation-based General English');}
function sbSessionEmailLabel(row){const program=String(row[10]||'').replace(/^'/,'');if(program==='Free session')return 'Complimentary English session';if(program==='Trial session')return 'Conversation-based General English — Trial session';if(program==='Assessment')return 'English assessment';return (program?sbEmailProgramName(program.replace(/^General English — [48] sessions$/,'General English')):'English class')+' — Session '+row[2];}
function sbSessionEmailDetails(row){const level=String(row[11]||'').replace(/^'/,'');return [sbSessionDuration(row)+' minutes',level&&level!=='Not assessed'?'Level '+level:''].filter(Boolean).join(' · ');}
function sbLearnerCalendarRecord_(id,starts,ends,title){
 const stamp=sbCalendarUtc(Date.now());
 const description='See your Speak Boldly confirmation email for joining details.';
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Speak Boldly//Learner Appointments//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT','UID:'+sbCalendarEscape(id)+'@speakboldly.space','DTSTAMP:'+stamp,'DTSTART:'+sbCalendarUtc(starts),'DTEND:'+sbCalendarUtc(ends),'SUMMARY:'+sbCalendarEscape(title),'DESCRIPTION:'+sbCalendarEscape(description),'STATUS:CONFIRMED','END:VEVENT','END:VCALENDAR'].map(sbCalendarFold).join('\r\n')+'\r\n';
}

function sbLearnerCalendarDownload(data){
 const id=String(data.appointmentCalendar||''), start=Number(data.start), end=Number(data.end), title=String(data.title||'');
 if(!/^[a-zA-Z0-9-]{1,100}$/.test(id)||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||
    start<Date.UTC(2020,0,1)||end>Date.UTC(2100,0,1)||end<=start||end-start>86400000||
    !title.startsWith('Speak Boldly — ')||title.length>180||/[\x00-\x1f\x7f]/.test(title)){
  return ContentService.createTextOutput('Invalid calendar event.');
 }
 return ContentService.createTextOutput(sbLearnerCalendarRecord_(id,start,end,title))
  .setMimeType(ContentService.MimeType.ICAL).downloadAsFile('Speak Boldly appointment.ics');
}

function sbLearnerCalendarLinks(meetings) {
 const deployment=ScriptApp.getService().getUrl();
 const links=[];
 for(const row of meetings){
  const starts=Date.parse(row[5]),id=String(row[0]||'');
  if(!/^[a-zA-Z0-9-]{1,100}$/.test(id)||!Number.isFinite(starts)||row[7]==='cancelled')continue;
  const ends=starts+sbSessionDuration(row)*60000;
  const program=String(row[10]||'').replace(/^'/,'');
  const title=('Speak Boldly — '+(program==='Assessment'?'Placement test':sbSessionEmailLabel(row))).replace(/[\x00-\x1f\x7f]/g,' ').slice(0,180);
  const href=deployment?deployment+'?'+Object.entries({appointmentCalendar:id,start:starts,end:ends,title}).map(([key,value])=>key+'='+encodeURIComponent(value)).join('&'):'';
  const filename='Speak Boldly'+(meetings.length>1?' appointment '+(links.length+1):' appointment')+'.ics';
  links.push({id,href,attachment:Utilities.newBlob(sbLearnerCalendarRecord_(id,starts,ends,title),'text/calendar; charset=utf-8',filename)});
 }
 return links;
}

function sbCalendarEmail(client,meetings,reminder=false,greeting=''){
 if(!/^https:\/\//.test(SB_ZOOM_URL)||!SB_ZOOM_PASSCODE)throw new Error('Set SB_ZOOM_URL and SB_ZOOM_PASSCODE in Apps Script project settings before sending confirmations.');
 const free=meetings.length===1&&String(meetings[0][10]||'')==='Free session';
 const newRound=meetings.length===1&&meetings[0][15]===true;
 const placement=meetings.length===1&&String(meetings[0][10]||'').replace(/^'/,'')==='Assessment';
 const heading=placement?'Your placement test confirmation':reminder?'Your upcoming class reminder':free?'Your free English session':newRound?'Your new English course round':'Your class confirmation',name=String(client[1]),first=meetings[0]||[],course=first[14]||(!['Assessment','Trial session','Free session'].includes(String(first[10]))?first[10]:'')||client[11]||'',program=sbEmailProgramName(course);
 const calendar=sbLearnerCalendarLinks(meetings), calendarById=new Map(calendar.map(item=>[item.id,item]));
 const lines=meetings.map(r=>{const details=placement?sbSessionDuration(r)+' minutes':sbSessionEmailDetails(r);return (placement?'Placement test':sbSessionEmailLabel(r))+(details?' ('+details+')':'')+' — '+Utilities.formatDate(new Date(r[5]),'Africa/Cairo','EEEE, d MMMM yyyy — h:mm a')+' (Cairo time)';});
 const intro=placement?'Your English placement test is confirmed.':reminder?'This is a reminder for your upcoming English class.':free?'Congratulations! You’ve been granted a free session! This session does not count toward the number of sessions in this round.':newRound?'Congrats for the new round! Keep going!':'Your next upcoming English session is confirmed below.';
 const body=(greeting||'Hello '+name+',')+'\n\n'+intro+(program?'\n\nProgram: '+program:'')+'\n\n'+lines.join('\n')+(calendar.length?'\n\nAdd to calendar: use the link or open the attached calendar file.\n'+calendar.map(item=>item.href).filter(Boolean).join('\n'):'')+'\n\nJoin on Zoom:\n'+SB_ZOOM_URL+'\nPasscode: '+SB_ZOOM_PASSCODE+'\n\nPlease note: No same-day cancellations are allowed.\n\nSee you in class!\nSpeak Boldly';
 const rows=meetings.map(r=>{const details=placement?sbSessionDuration(r)+' minutes':sbSessionEmailDetails(r);return '<tr><td style="padding:20px;border-bottom:1px solid #d9e0cf;vertical-align:top;line-height:24px"><p style="margin:0 0 10px;font-size:16px;line-height:24px"><strong>'+sbEmailEscape(placement?'Placement test':sbSessionEmailLabel(r))+'</strong></p>'+(details?'<p style="margin:0 0 14px;line-height:24px">'+sbEmailEscape(details)+'</p>':'')+'<p style="margin:0;line-height:26px"><strong>Date:</strong> '+sbEmailEscape(Utilities.formatDate(new Date(r[5]),'Africa/Cairo','EEEE, d MMMM yyyy'))+'<br><strong>Time:</strong> '+sbEmailEscape(Utilities.formatDate(new Date(r[5]),'Africa/Cairo','h:mm a'))+' · Cairo time</p>'+(calendarById.get(String(r[0]))?.href?'<p style="margin:10px 0 0"><a style="display:inline-block;padding:8px 12px;border:1px solid #749281;border-radius:6px;color:#193c32;text-decoration:none;font-weight:bold" href="'+sbEmailEscape(calendarById.get(String(r[0])).href)+'">Add to calendar</a></p>':'')+'</td></tr>';}).join('');
 const content='<p>'+sbEmailEscape(greeting||'Hello '+name+',')+'</p><p>'+intro+'</p>'+(program?'<p><strong>Program:</strong> '+sbEmailEscape(program)+'</p>':'')+'<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;background:#edf0e6;font-size:14px;line-height:24px;margin:8px 0 24px">'+rows+'</table>'+'<p><a href="'+SB_ZOOM_URL+'" style="display:inline-block;padding:10px 16px;background:#193c32;color:#fffef9;text-decoration:none;border-radius:6px">Join on Zoom</a><br><strong>Zoom passcode:</strong> '+SB_ZOOM_PASSCODE+'</p><p><strong>No same-day cancellations are allowed.</strong></p><p>See you in class!</p>';
 return {...((free||newRound||placement)&&!reminder?{subject:heading+' — Speak Boldly'}:{}),calendarAttachments:calendar.map(item=>item.attachment),body,htmlBody:sbBrandedEmail(heading,content.replace(/<p>/g,'<p style="margin:0 0 18px;line-height:26px">').replace('display:inline-block;padding:10px 16px;','display:inline-block;margin:4px 0 14px;padding:12px 20px;'),true)};
}

// Owner-authorized individual emails. Recipients come from Clients, never from browser input.
function sbFinalReportAttachments(p,kind,reportSize){
 const files=p.additionalAttachments;
 if(files===undefined)return [];
 if(kind!=='final'||!Array.isArray(files)||files.length>5)throw new Error('Choose up to five attachments for a final report.');
 const formats={
  pdf:{type:'application/pdf',signature:[37,80,68,70,45]},
  png:{type:'image/png',signature:[137,80,78,71,13,10,26,10]},
  jpg:{type:'image/jpeg',signature:[255,216,255]},
  jpeg:{type:'image/jpeg',signature:[255,216,255]}
 };
 let total=reportSize;
 return files.map(file=>{
  const name=String(file?.name||'').normalize('NFKC').replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g,'-').trim();
  const extension=name.split('.').pop().toLowerCase(),format=Object.hasOwn(formats,extension)?formats[extension]:null;
  if(!name.includes('.')||name.length>160||!format)throw new Error('Choose a PDF, PNG or JPEG attachment with a filename under 161 characters.');
  const encoded=file.base64;
  if(typeof encoded!=='string'||!encoded.length||encoded.length>7500000||encoded.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))throw new Error('An attachment could not be read.');
  const bytes=Utilities.base64Decode(encoded);
  total+=bytes.length;
  if(total>5500000)throw new Error('The report and attachments must total 5.5 MB or less.');
  if(!format.signature.every((byte,index)=>(bytes[index]&255)===byte))throw new Error('An attachment does not match its file type.');
  return Utilities.newBlob(bytes,format.type,name);
 });
}

function handleClientEmail(p){
 const respond=typeof response==='function'?response:clientSyncResponse;
 const id=String(p.clientId||''),kind=String(p.kind||''),requestId=String(p.requestId||'');
 const survey=kind==='survey',surveyStatus=survey&&p.statusOnly===true;
 if(!/^[a-zA-Z0-9-]{1,100}$/.test(id)||!['confirmation','progress','final','registration','notes','actionplan','paymentReminder','renewalReminder','survey'].includes(kind)||(!surveyStatus&&!/^[a-zA-Z0-9-]{1,100}$/.test(requestId)))throw new Error('Invalid email request.');
 const props=PropertiesService.getScriptProperties(),book=SpreadsheetApp.openById(props.getProperty('CLIENT_SHEET_ID')),clients=book.getSheetByName('Clients');
 const rows=clients.getLastRow()>1?clients.getRange(2,1,clients.getLastRow()-1,12).getValues():[],savedClient=rows.find(r=>String(r[0])===id);
 let client=savedClient;
 if(!client||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(client[2])))throw new Error('Client email missing or invalid.');
 let attachment=null,reportSize=0;
 if(!['confirmation','paymentReminder','renewalReminder','survey'].includes(kind)){
  const word=kind==='notes'&&typeof p.pdfBase64!=='string',encoded=word?p.docxBase64:p.pdfBase64;
  if(typeof encoded!=='string'||encoded.length>7500000||! /^[A-Za-z0-9+/]*={0,2}$/.test(encoded))throw new Error(word?'A valid Word attachment is required.':'A valid completed PDF is required.');
  const bytes=Utilities.base64Decode(encoded);
  if(bytes.length>5500000)throw new Error('Attachment is too large.');
  reportSize=bytes.length;
  if(word){
   if(bytes.length<4||(bytes[0]&255)!==80||(bytes[1]&255)!==75)throw new Error('Invalid Word attachment.');
   let parts;try{parts=Utilities.unzip(Utilities.newBlob(bytes,'application/zip'));}catch{throw new Error('Invalid Word attachment.');}
   const names=parts.map(part=>part.getName());if(!names.includes('[Content_Types].xml')||!names.includes('word/document.xml')||names.some(name=>/vbaProject|\.bin$/i.test(name)))throw new Error('Invalid Word attachment.');
  }else if(String.fromCharCode(...bytes.slice(0,4).map(byte=>byte&255))!=='%PDF')throw new Error('Invalid PDF attachment.');
  const safeName=value=>String(value||'').normalize('NFKC').replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g,'-').replace(/\s+/g,' ').trim().replace(/[. ]+$/,'').slice(0,90);
  const level=safeName(client[4]),levelLabel=level?(/^\d+$/.test(level)?'Level '+level:level):'',title={progress:'Progress report',final:'Final exam report',registration:'Registration & payment confirmation',notes:'Notes',actionplan:'Action plan',paymentReminder:'Payment reminder for new round'}[kind];
  const filename=[safeName(client[1])||'Student',levelLabel,title,Utilities.formatDate(new Date(),'Africa/Cairo','yyyy-MM-dd')].filter(Boolean).join(' — ')+(word?'.docx':'.pdf');
  attachment=Utilities.newBlob(bytes,word?'application/vnd.openxmlformats-officedocument.wordprocessingml.document':'application/pdf',filename);
 }
 const attachments=[...(attachment?[attachment]:[]),...sbFinalReportAttachments(p,kind,reportSize)];
 const lock=LockService.getScriptLock();lock.waitLock(20000);
 try{
  let log=book.getSheetByName('EmailLog');
  const levelKey=value=>String(value??'').replace(/^'/,'').trim().normalize('NFKC').toLowerCase().replace(/^level\s+(?=\d+$)/,'');
  let surveyLevel='';
  if(survey){
   const currentRows=clients.getLastRow()>1?clients.getRange(2,1,clients.getLastRow()-1,5).getValues():[];
   const currentClient=currentRows.find(row=>String(row[0])===id);
   if(!currentClient||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(currentClient[2])))throw new Error('Client email missing or invalid.');
   client=currentClient;
   surveyLevel=levelKey(client[4]);
   if(!surveyLevel)return respond({ok:true,status:'unassigned',level:''});
   if(!surveyStatus&&p.expectedLevel!==undefined&&p.expectedLevel!==surveyLevel)throw new Error('The client level changed. Reopen Actions and try again.');
  }
  const surveyHeader=survey&&log&&log.getLastColumn()>=8?String(log.getRange(1,8).getValue()||''):'';
  if(surveyHeader&&surveyHeader!=='Survey level')throw new Error('EmailLog column H is in use. Survey delivery cannot be checked.');
  if(survey){
   const history=log&&log.getLastRow()>1?log.getRange(2,1,log.getLastRow()-1,surveyHeader?8:7).getValues():[];
   const matches=history.filter(row=>String(row[1])===id&&row[2]==='survey'&&levelKey(row[7])===surveyLevel);
   if(matches.some(row=>row[4]==='sent'))return respond({ok:true,status:'sent',level:surveyLevel,alreadySent:true});
   if(matches.length)return respond({ok:true,status:'pending',level:surveyLevel});
   if(surveyStatus)return respond({ok:true,status:'available',level:surveyLevel});
  }
  if(!log){log=book.insertSheet('EmailLog');log.appendRow(['Request ID','Client ID','Kind','Recipient','Status','Sent at (UTC)','Error']);}
  if(survey&&!surveyHeader)log.getRange(1,8).setValue('Survey level');
  const logs=log.getLastRow()>1?log.getRange(2,1,log.getLastRow()-1,7).getValues():[],existing=logs.find(r=>String(r[0])===requestId);
  if(existing){if(String(existing[1])!==id||String(existing[2])!==kind)throw new Error('Email request identity mismatch.');if(existing[4]==='sent')return respond({ok:true,status:'sent',recipient:String(existing[3])});throw new Error('This email has an uncertain delivery status. Check EmailLog before sending it again.');}
  if(MailApp.getRemainingDailyQuota()<1)throw new Error('Daily email quota reached. Try again tomorrow.');
  const labels={survey:'Share your feedback',confirmation:'Email confirmation',progress:'Progress report',final:'Final report',registration:'Payment and registration confirmation',notes:'Notes',actionplan:'Action plan',paymentReminder:'Payment reminder for new round',renewalReminder:'Renewal reminder'};
  let message;
  if(kind==='survey'){
   const surveyUrl='https://feedback.speakboldly.space/survey/ATrfMFAUceSif-w4ubAGIGLNeGXyzqFoypT5fZFS7pI';
   const greeting='Hi '+String(client[1]).replace(/^'/,'').trim()+'!';
   const text='I’d love your feedback on your Speak Boldly lessons, materials, and website. The survey is short, and you can answer anonymously. Thanks for helping me make Speak Boldly better for you!';
   message={body:greeting+'\n\n'+text+'\n\n'+surveyUrl,htmlBody:sbBrandedEmail(labels[kind],'<p>'+sbEmailEscape(greeting)+'</p><p>'+sbEmailEscape(text)+'</p><p><a href="'+sbEmailEscape(surveyUrl)+'">Open the survey</a></p>')};
  }else if(kind==='renewalReminder'){
   if(String(client[2]).trim().toLowerCase()!==String(p.expectedRecipient||'').trim().toLowerCase())throw Error('The client email changed. Reopen Actions before sending.');
   const text=typeof p.message==='string'?p.message.trim():'';
   if(!text||text.length>1800)throw Error('Enter a renewal message of up to 1800 characters.');
   message={body:text,htmlBody:sbBrandedEmail(labels[kind],'<p>'+sbEmailEscape(text).replace(/\r?\n/g,'<br>')+'</p>')};
  }else if(kind==='paymentReminder'){
   const text='Kindly complete the payment for your course before your new round begins. Thank you for your continued trust in Speak Boldly—we look forward to supporting your progress. Please email your payment screenshot, name and program to billing@speakboldly.space.';
   message={body:'Hello '+client[1]+',\n\n'+text+'\n\nSpeak Boldly',htmlBody:sbBrandedEmail(labels[kind],'<p>Hello '+sbEmailEscape(client[1])+',</p><p>'+sbEmailEscape(text)+'</p>')};
  }else if(kind==='confirmation'){
   let meetings;
   if(p.calendarSession===true){
    const sessions=book.getSheetByName('Sessions'),all=sessions&&sessions.getLastRow()>1?sessions.getRange(2,1,sessions.getLastRow()-1,16).getValues():[],session=all.find(row=>String(row[0])===String(p.sessionId)&&String(row[1])===id);
    const today=Utilities.formatDate(new Date(),'Africa/Cairo','yyyy-MM-dd');
    if(!session||String(session[7])==='cancelled')throw new Error('This appointment is no longer available. Refresh the calendar.');
    if(String(session[3])<today)throw new Error('Confirmations can only be sent for today or a future date.');
    if(!String(session[4]))throw new Error('Add a time to this appointment before sending its confirmation.');
    meetings=[session];
   }else{
    meetings=sbUpcomingClientMeetings(book,id).slice(0,1);if(!meetings.length)throw new Error('No upcoming calendar sessions are saved for this client. Add or sync their appointments first.');
    if(p.sessionId&&String(meetings[0][0])!==String(p.sessionId))throw new Error('The next session changed. Reopen the confirmation preview before sending.');
   }
   const confirmation=sbCalendarEmail(client,meetings,false,sbEnrollmentGreeting(client,logs,kind,meetings,book));
   const {calendarAttachments,...email}=confirmation;
   attachments.push(...calendarAttachments);
   message=email;
  }else{
   const course=sbEmailProgramName(client[11]||''),level=String(client[4]||'');
   const details=kind==='registration'?[course,level?'Level / Program: '+level:''].filter(Boolean).join('\n'):'';
   const learningHubUrl=kind==='notes'?'https://speakboldly.space/learn/':'';
   const learningHubButton=learningHubUrl?'<p><a href="'+learningHubUrl+'" style="display:inline-block;padding:12px 20px;background:#193c32;color:#fffef9;font-weight:bold;text-decoration:none;border-radius:6px">Open Learning Hub</a></p>':'';
   const greeting=sbEnrollmentGreeting(client,logs,kind,[],book)||'Hello '+client[1]+',';
   const body=greeting+'\n\n'+(details?details+'\n\n':'')+'Please find your '+labels[kind].toLowerCase()+' attached.'+(learningHubUrl?'\n\nOpen Learning Hub: '+learningHubUrl:'')+'\n\nSpeak Boldly';
   message={body,htmlBody:sbBrandedEmail(labels[kind],'<p>'+sbEmailEscape(greeting)+'</p>'+(details?'<p>'+sbEmailEscape(details).replace(/\n/g,'<br>')+'</p>':'')+'<p>Please find your '+sbEmailEscape(labels[kind].toLowerCase())+' attached.</p>'+learningHubButton)};
  }
  const sender=sbDomainEmailRoute(kind),verifiedFrom=sbVerifiedFrom(sender.from);
  const row=log.getLastRow()+1;
  const entry=[requestId,id,kind,String(client[2]),'sending','',''];
  if(survey){
   log.getRange(row,8).setNumberFormat('@');
   entry.push(/^[=+\-@]/.test(surveyLevel)?"'"+surveyLevel:surveyLevel);
  }
  log.getRange(row,1,1,entry.length).setValues([entry]);SpreadsheetApp.flush();
  try{sbSendDomainEmail({to:String(client[2]),subject:(kind==='confirmation'?'Your class confirmation':labels[kind])+' — Speak Boldly',...message,name:'Speak Boldly',replyTo:sender.replyTo,...(attachments.length?{attachments}:{})},verifiedFrom);log.getRange(row,5,1,3).setValues([['sent',new Date().toISOString(),'']]);return respond({ok:true,status:'sent',recipient:String(client[2])});}
  catch(error){log.getRange(row,5).setValue('delivery_unknown');log.getRange(row,7).setValue(String(error.message||error));throw new Error('Email delivery could not be confirmed. Check EmailLog before trying another send.');}
 }finally{lock.releaseLock();}
}
