import {closeDeliveredExamReport,examSubmissionLabel} from './exam-report-delivery.js';
import {sheetLibraryRequest, sendSheetClientEmail} from './client-sheet.js?v=shared-sheet-connection-1';
import {buildClientNotesPdf} from './notes-pdf.js?v=report-design-131';
import {sendFinalReportWithAttachments} from './final-report-email.js';
import {confirmClientEmail} from './client-email-confirmation.js';
import {DOCUMENT_BRAND} from './document-branding.js?v=two-line-footer-1';

const SPEAKING_TASKS=['Presentation','Interview and report','Listen and summarize','Roleplay'];

function migrateReportDraft(saved) {
 const text=saved.comments||'';
 const legacy=text.match(/^Overall result [^\n]+\n\nSpeaking breakdown\nPresentation (\d+)\/10\. Interview and report (\d+)\/10\. Listen and summarize (\d+)\/10\. Roleplay (\d+)\/10\.\n\nWritten corrections\n([\s\S]+)$/);
 if(!legacy)return {comments:text,marks:saved.speakingMarks,corrections:{}};
 const corrections={};
 let lastId;
 for(const line of legacy[5].split('\n')){
  const entry=line.match(/^([A-Z]\d*|[A-Z])\. (.+)$/);
  if(entry){lastId=entry[1];corrections[lastId]=entry[2];}
  else if(lastId)corrections[lastId]+='\n'+line;
 }
 return {comments:'',marks:legacy.slice(1,5).map(Number),corrections};
}

export function openExamFinalReport(doc, client, draft,{host=null,openOral=null,returnUrl=null}={}) {
 const win=doc.defaultView;
 const make=(tag,text)=>Object.assign(doc.createElement(tag),{textContent:text??''});
 const main=make(host?'section':'main'),form=make('form'),status=make('p');
 main.className=host?'examination-written':'exam-final-report';
 const migrated=migrateReportDraft(draft.saved);
 const summary=make('header'),result=make('output','—'),totals=make('p');
 summary.className='exam-score-summary';
 result.setAttribute('aria-label','Overall result');
 result.setAttribute('aria-live','polite');
 summary.append(make('span','Overall result'),result,totals);
 const writtenScore=make('p');
 writtenScore.setAttribute('aria-live','polite');
 const submitted=examSubmissionLabel(draft.submittedAt);
 const metadata=make('div');metadata.className='exam-submission-metadata';
 if(draft.exam)metadata.append(make('p',draft.exam));
 if(submitted){const time=make('time',submitted);time.dateTime=draft.submittedAt;metadata.append(time);}
 main.append(metadata,summary,writtenScore,form,status);
 status.setAttribute('role','status');
 const field=(label,input,parent=form)=>{
  const wrapper=make('label');wrapper.append(make('span',label),input);parent.append(wrapper);return input;
 };
 const mark=(label,max,value,parent)=>{
  const input=make('input');Object.assign(input,{type:'number',min:'0',max:String(max),step:'1',value:value??''});
  return field(label+' / '+max,input,parent);
 };
 const greeting=field('Report heading',make('input'));
 greeting.type='text';greeting.maxLength=160;greeting.value=draft.saved.greeting??('Congratulations, '+client.name.trim().split(/\s+/)[0]+'!');
 const corrections=new Map();
 const noteFor=(item,row,{initial='',pending=false}={})=>{
  const article=make('article');article.className='exam-correction';
  article.append(make('h3',item.id+(item.prompt?' · '+item.prompt:'')));
  const response=draft.answers?.[item.id];
  if(item.answer!==undefined)article.append(make('p',(typeof response==='string'?response:item.answer)||'No response'));
  if(item.guidance)article.append(make('p',item.guidance));
  const value=draft.saved.corrections?.[item.id]??migrated.corrections[item.id]??initial;
  const note=Object.assign(make('textarea'),{rows:2,maxLength:1000,value});
  field(pending?'Marking notes (instructor only)':'Correction for student',note,article);
  const toggle=make('button');toggle.type='button';toggle.className='exam-correction-toggle';
  const state=make('span');
  const correction={note,privateReview:pending,hidden:pending||(draft.saved.hiddenCorrections||[]).includes(item.id)};
  const refresh=()=>{
   toggle.textContent=correction.hidden?'Include in PDF':'× Hide from PDF';
   toggle.setAttribute('aria-label',toggle.textContent+' · '+item.id);
   state.textContent=correction.hidden?'Instructor only':'Included when filled';
   article.classList.toggle('exam-correction-private',correction.hidden);
  };
  toggle.onclick=()=>{correction.hidden=!correction.hidden;refresh();markDirty();};
  refresh();if(!pending)article.append(toggle,state);row.append(article);
  corrections.set(item.id,correction);
 };
 const writtenGroup=make('section');writtenGroup.append(make('h2','Written exam'));form.append(writtenGroup);
 const inputs=draft.sections.map((section,i)=>{
  const row=make('section');row.className='exam-written-section';writtenGroup.append(row);
  const initial=draft.saved.marks ? draft.saved.marks[i] : (draft.legacy?null:Math.round(section.confirmed));
  const input=mark(section.title,section.max,initial,row);
  const sectionId=section.title.split('.')[0];
  if(section.pending.length){
   const details=make('details');details.append(make('summary','Review '+section.pending.length+' response'+(section.pending.length===1?'':'s')));
   for(const item of section.pending)noteFor(item,details,{pending:true});
   row.append(make('p','Automatically marked '+Math.round(section.confirmed)+'/'+section.max+'. Review responses before finalising the section.'),details);
  }
  const mistakes=make('div');
  for(const item of section.mistakes||[])if(!corrections.has(item.id))noteFor(item,mistakes,{initial:item.guidance});
  for(const [id,value] of Object.entries({...migrated.corrections,...draft.saved.corrections})){
   if(id.match(/^[A-Z]/)?.[0]===sectionId&&!corrections.has(id))noteFor({id},mistakes,{initial:value});
  }
  if(mistakes.children.length){mistakes.prepend(make('h3','Corrections'));row.append(mistakes);}
  return input;
 });
 const oralSection=make('section');oralSection.className='exam-speaking';
 const oralHeader=make('div');oralHeader.className='exam-speaking-header';
 oralHeader.append(make('h2','Speaking · 40 marks'));
 if(openOral){const open=make('button','Open oral exam');open.type='button';open.onclick=openOral;oralHeader.append(open);}
 oralSection.append(oralHeader);
 const speakingFields=make('div');speakingFields.className='exam-speaking-marks';
 const originalMarks=draft.saved.speakingMarks??migrated.marks;
 const speakingInputs=SPEAKING_TASKS.map((task,index)=>mark(task,10,originalMarks?.[index],speakingFields));
 if(Number.isInteger(draft.saved.speaking)&&!originalMarks)oralSection.append(make('p','Saved speaking total '+draft.saved.speaking+'/40. Enter the individual marks when available.'));
 oralSection.append(speakingFields);form.append(oralSection);
 const comments=field('Final feedback',make('textarea'));
 comments.value=migrated.comments;
 comments.maxLength=4000;comments.rows=5;
 const attachmentBox=make('fieldset');attachmentBox.className='exam-attachments';
 attachmentBox.append(make('legend','Attachments'));
 const attachments=make('input');
 Object.assign(attachments,{type:'file',accept:'.pdf,.png,.jpg,.jpeg',multiple:true});
 const attachLabel=make('label','＋ Add files');attachLabel.className='exam-attach-button';attachLabel.append(attachments);
 const fileList=make('ul'),attachmentStatus=make('p');attachmentStatus.setAttribute('role','status');
 attachmentBox.append(attachLabel,fileList,attachmentStatus);form.append(attachmentBox);
 let selectedFiles=[];
 function renderFiles(){
  fileList.replaceChildren();
  for(const file of selectedFiles){
   const item=make('li'),remove=make('button','Remove');remove.type='button';
   remove.setAttribute('aria-label','Remove '+file.name);
   remove.onclick=()=>{selectedFiles=selectedFiles.filter(candidate=>candidate!==file);renderFiles();};
   item.append(make('span',file.name),remove);fileList.append(item);
  }
 }
 attachments.onchange=()=>{
  const next=[...selectedFiles,...attachments.files];attachments.value='';
  const invalid=next.some(file=>file.size===0||file.name.length>160||!/[.](pdf|png|jpe?g)$/i.test(file.name));
  if(next.length>5||invalid){attachmentStatus.textContent='Choose up to five non-empty PDF, PNG or JPEG files.';return;}
  selectedFiles=next;attachmentStatus.textContent='';renderFiles();
 };
 const review=make('details');review.append(make('summary','Mark in a PDF'));
 const download=make('button','Download fillable marks sheet'),upload=make('input');
 download.type='button';upload.type='file';upload.accept='.pdf';
 review.append(make('p','Open the marks sheet in a PDF reader, save your edits, then upload it here.'),download);
 field('Import marks sheet',upload,review);form.append(review);
 const actions=make('div'),save=make('button','Save draft'),send=make('button','Send PDF to client');
 actions.className='exam-final-actions';save.type='button';send.type='button';actions.append(save,send);form.append(actions);
 form.addEventListener('submit',event=>event.preventDefault());
 const read=input=>input.value===''?null:input.valueAsNumber;
 const maximum=draft.sections.reduce((sum,section)=>sum+section.max,0);
 let scoreEdited=false;
 const oralMarks=()=>speakingInputs.map(read);
 const oralTotal=()=>{
  const values=oralMarks();
  if(values.every(value=>Number.isInteger(value)&&value>=0&&value<=10))return values.reduce((sum,value)=>sum+value,0);
  return !scoreEdited&&!originalMarks&&values.every(value=>value===null)?draft.saved.speaking??null:null;
 };
 function markDirty(){form.dataset.unsaved='true';}
 form.addEventListener('input',markDirty);
 function showWrittenScore(){
  if(draft.answers&&Object.keys(draft.answers).length===0){
   writtenScore.textContent='No answers were stored for this attempt. Verify the submission before marking.';
   return;
  }
  const values=inputs.map(read),speaking=oralTotal();
  const valid=values.every((value,i)=>Number.isInteger(value)&&value>=0&&value<=draft.sections[i].max);
  const written=valid?values.reduce((sum,value)=>sum+value,0):null;
  result.textContent=written!==null&&speaking!==null?Math.round((written+speaking)/(maximum+40)*100)+'%':'—';
  totals.textContent='Written '+(written??'—')+'/'+maximum+'  ·  Speaking '+(speaking??'—')+'/40';
  if(values.every((value,i)=>Number.isInteger(value)&&value>=0&&value<=draft.sections[i].max)){
   writtenScore.textContent='Written total: '+values.reduce((sum,value)=>sum+value,0)+' / '+maximum;
   return;
  }
  if(draft.legacy){
   writtenScore.textContent='This submission needs written marking.';
   return;
  }
  const confirmed=draft.sections.reduce((sum,section)=>sum+Math.round(section.confirmed),0);
  const pending=draft.sections.reduce((sum,section)=>sum+section.pending.length,0);
  writtenScore.textContent='Automatically confirmed: '+confirmed+' / '+maximum+
   (pending?' · '+pending+(pending===1?' response to review':' responses to review'):'');
 }
 for(const input of inputs)input.addEventListener('input',showWrittenScore);
 for(const input of speakingInputs)input.addEventListener('input',()=>{scoreEdited=true;showWrittenScore();});
 showWrittenScore();
 let revision=draft.saved.revision;
 const reviewFields=[...inputs,...speakingInputs,comments];
 const labels=[...draft.sections.map(section=>section.title+' / '+section.max),...SPEAKING_TASKS.map(task=>task+' / 10'),'Comments'];
 download.onclick=async()=>{
  download.disabled=true;
  try{
   const {PDFDocument,StandardFonts,rgb}=await import('./vendor/pdf-lib.esm.min.js');
   const pdf=await PDFDocument.create(),page=pdf.addPage([595.28,841.89]),acro=pdf.getForm();
   const font=await pdf.embedFont(StandardFonts.Helvetica),ink=rgb(.098,.235,.196);
   const draw=(value,y,size=12)=>page.drawText(value,{x:44,y,font,color:ink,size});
   draw('Speak Boldly — Final exam marks',785,20);
   draw('Save this PDF and import it in Final report.',756);
   let top=704;
   reviewFields.forEach((element,index)=>{
    const field=acro.createTextField('mark-'+index),last=element===comments,height=last?190:24;
    if(last){field.enableMultiline();field.setMaxLength(4000);}
    else field.setMaxLength(3);
    draw(labels[index],top+18);
    field.addToPage(page,{x:44,y:top-height+9,width:last?507:92,height,font});
    field.setText(element.value);
    top-=58;
   });
   const identity=acro.createTextField('attempt-id');
   identity.setText(draft.attemptId);identity.enableReadOnly();
   const url=win.URL.createObjectURL(new win.Blob([await pdf.save()],{type:'application/pdf'})),link=make('a');
   link.href=url;link.download='Speak Boldly - Final exam marks.pdf';doc.body.append(link);link.click();link.remove();
   win.setTimeout(()=>win.URL.revokeObjectURL(url),60000);
  }catch(error){status.textContent=error.message;}
  finally{download.disabled=false;}
 };
 upload.onchange=async()=>{
  const file=upload.files[0];upload.value='';if(!file)return;
  try{
   if(file.size>4000000)throw Error('Choose a marks sheet under 4 MB.');
   const {PDFDocument}=await import('./vendor/pdf-lib.esm.min.js');
   const acro=(await PDFDocument.load(await file.arrayBuffer())).getForm();
   if(acro.getTextField('attempt-id').getText()!==draft.attemptId)throw Error('This marks sheet belongs to a different exam attempt.');
   const values=reviewFields.map((_,index)=>acro.getTextField('mark-'+index).getText()?.trim()||'');
   if(values.some((value,index)=>index===values.length-1?value.length>4000:value!==''&&(!/^\d+$/.test(value)||Number(value)>Number(reviewFields[index].max)))){
    throw Error('Enter whole marks within each section’s maximum and shorten any long comments.');
   }
   reviewFields.forEach((element,index)=>{element.value=values[index];});
   scoreEdited=true;markDirty();showWrittenScore();
   status.textContent='Marks imported. Save the draft or send the report to apply them.';
  }catch(error){status.textContent=error.message;}
 };
 const asset=async path=>{
  const result=await win.fetch(new URL(path,doc.baseURI));
  if(!result.ok)throw Error('Could not load the report design. Please retry.');
  return result.arrayBuffer();
 };
 async function complete(sending){
  if(!form.reportValidity())return;
  const marks=inputs.map(read),speakingMark=oralTotal();
  const breakdown=oralMarks();
  if(sending&&speakingMark===null){status.textContent='Enter all four speaking marks before sending.';return;}
  const writtenCorrections=Object.fromEntries([...corrections].map(([id,entry])=>[id,entry.note.value.trim()]).filter(([,value])=>value));
  const hiddenCorrections=[...corrections].filter(([,entry])=>entry.hidden).map(([id])=>id);
  const sharedCorrections=Object.entries(writtenCorrections).filter(([id])=>!corrections.get(id).privateReview&&!hiddenCorrections.includes(id));
  if(sending&&marks.some(value=>value===null)){
   status.textContent='Enter the mark for every written section before sending.';return;
  }
  const files=sending?[...selectedFiles]:[];
  save.disabled=send.disabled=true;
  if(sending&&!await confirmClientEmail(doc,'Send the final report to '+client.name+'?')){
   save.disabled=send.disabled=false;return;
  }
  status.textContent=sending?'Preparing the report…':'Saving the draft…';
  try{
   const result=await sheetLibraryRequest('examFinalSave',{attemptId:draft.attemptId,clientId:client.id,revision,marks,speaking:speakingMark,comments:comments.value,greeting:greeting.value,corrections:writtenCorrections,hiddenCorrections,...(originalMarks||scoreEdited?{speakingMarks:breakdown}:{})});
   if(!result.draft?.saved)throw Error('The draft could not be saved.');
   revision=result.draft.saved.revision;
   delete form.dataset.unsaved;
   if(!sending){status.textContent='Draft saved.';return;}
   const [fontBytes,boldFontBytes,logoBytes,backgroundBytes]=await Promise.all([
    asset('./document-templates/DejaVuSans.ttf'),asset('./document-templates/DejaVuSans-Bold.ttf'),
    asset(DOCUMENT_BRAND.logo),asset('./document-templates/session-whiteboard.png?v=1')
   ]);
   const score=marks.reduce((sum,value)=>sum+value,0);
   const lines=draft.sections.map((section,i)=>section.title+'  '+marks[i]+' / '+section.max);
   const percent=Math.round((score+speakingMark)/(maximum+40)*100);
   const bytes=await buildClientNotesPdf({...client,level:draft.level,program:draft.exam},'',{
    fontBytes,boldFontBytes,logoBytes,backgroundBytes,title:'Final exam report',writingSpace:false,answerPages:false,
    richRuns:[{text:submitted?'Written exam submitted · '+submitted+'\n\n':''},{bold:true,text:greeting.value.trim()+'\nOverall result  '+percent+'%\n\n'},{text:lines.join('\n')+'\n\n'},
     {bold:true,text:'Written total  '+score+' / '+maximum+'\n'},
     {text:speakingMark===null?'':'Speaking  '+speakingMark+' / 40\nOverall  '+(score+speakingMark)+' / '+(maximum+40)+'\n'},
     {text:comments.value.trim()?'\nCoach comments\n'+comments.value.trim():''},
     {text:sharedCorrections.length?'\n\nWritten corrections\n'+sharedCorrections.map(([id,value])=>id+' · '+value).join('\n'):''}]
   });
   if(bytes.length+files.reduce((total,file)=>total+file.size,0)>5500000)throw Error('The report and attachments must total 5.5 MB or less.');
   const toBase64=blob=>new Promise((resolve,reject)=>{
    const reader=new win.FileReader();
    reader.onload=()=>resolve(String(reader.result).split(',')[1]);
    reader.onerror=()=>reject(Error('Could not prepare the attachments.'));
    reader.readAsDataURL(blob);
   });
   const pdfBase64=await toBase64(new win.Blob([bytes],{type:'application/pdf'}));
   const requestId=result.draft.saved.requestId;
   const delivery=files.length
    ? await sendFinalReportWithAttachments(client.id,pdfBase64,await Promise.all(files.map(async file=>({name:file.name,base64:await toBase64(file)}))),requestId)
    : await sendSheetClientEmail(client.id,'final',{pdfBase64,requestId});
   if(delivery.status!=='sent')throw Error('Delivery could not be confirmed. Check the email log before retrying.');
   status.textContent='Final report sent to '+client.name+'.';
   closeDeliveredExamReport(win,returnUrl);
  }catch(error){status.textContent=error.message;}
  finally{save.disabled=send.disabled=false;}
 }
 save.onclick=()=>complete(false);
 send.onclick=()=>complete(true);
 (host||doc.body).append(main);
}
