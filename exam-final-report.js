import {closeDeliveredExamReport,examSubmissionLabel} from './exam-report-delivery.js';
import {sheetLibraryRequest, sendSheetClientEmail} from './client-sheet.js?v=shared-sheet-connection-1';
import {buildClientNotesPdf} from './notes-pdf.js?v=report-design-131';
import {sendFinalReportWithAttachments} from './final-report-email.js';
import {confirmClientEmail} from './client-email-confirmation.js';
import {DOCUMENT_BRAND} from './document-branding.js?v=two-line-footer-1';

export function openExamFinalReport(doc, client, draft,{returnUrl=null}={}) {
 const win=doc.defaultView;
 const make=(tag,text)=>Object.assign(doc.createElement(tag),{textContent:text??''});
 const main=make('main'),form=make('form'),status=make('p');
 main.className='exam-final-report';
 const submitted=examSubmissionLabel(draft.submittedAt);
 main.append(make('h1','Final exam report'),make('p',draft.exam));
 if(submitted)main.append(make('p',submitted));
 main.append(form,status);
 status.setAttribute('role','status');
 const field=(label,input,parent=form)=>{
  const wrapper=make('label');wrapper.append(make('span',label),input);parent.append(wrapper);return input;
 };
 const mark=(label,max,value,parent)=>{
  const input=make('input');Object.assign(input,{type:'number',min:'0',max:String(max),step:'1',value:value??''});
  return field(label+' / '+max,input,parent);
 };
 const inputs=draft.sections.map((section,i)=>{
  const row=make('section');form.append(row);
  const initial=draft.saved.marks?draft.saved.marks[i]:section.pending.length?null:Math.round(section.confirmed);
  const input=mark(section.title,section.max,initial,row);
  if(section.pending.length){
   row.append(make('p','Automatically confirmed: '+Math.round(section.confirmed)+' marks.'));
   const details=make('details');details.append(make('summary','Review '+section.pending.length+' response'+(section.pending.length===1?'':'s')));
   for(const item of section.pending){
    const article=make('article');
    article.append(make('h3',item.id+' · '+item.prompt),make('p',item.answer||'No response'),make('p',item.guidance));
    details.append(article);
   }
   row.append(details);
  }
  return input;
 });
 const speaking=mark('Speaking',40,draft.saved.speaking);
 const comments=field('Comments',make('textarea'));
 comments.value=draft.saved.comments||'';
 comments.maxLength=4000;comments.rows=5;
 const attachments=make('input');
 Object.assign(attachments,{type:'file',accept:'.pdf,.png,.jpg,.jpeg',multiple:true});
 field('Optional attachments',attachments);
 form.append(make('small','Up to five PDF, PNG or JPEG files. Total email attachments may be up to 5.5 MB.'));
 const review=make('details');review.append(make('summary','Mark in a PDF'));
 const download=make('button','Download fillable marks sheet'),upload=make('input');
 download.type='button';upload.type='file';upload.accept='.pdf';
 review.append(make('p','Open the marks sheet in a PDF reader, save your edits, then upload it here.'),download);
 field('Import marks sheet',upload,review);form.append(review);
 const actions=make('div'),save=make('button','Save draft'),send=make('button','Send PDF to client');
 actions.className='exam-final-actions';save.type='button';send.type='button';actions.append(save,send);form.append(actions);
 form.addEventListener('submit',event=>event.preventDefault());
 const read=input=>input.value===''?null:input.valueAsNumber;
 let revision=draft.saved.revision;
 const reviewFields=[...inputs,speaking,comments];
 const labels=[...draft.sections.map(section=>section.title+' / '+section.max),'Speaking / 40','Comments'];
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
  const marks=inputs.map(read),speakingMark=read(speaking);
  if(sending&&marks.some(value=>value===null)){
   status.textContent='Enter the mark for every written section before sending.';return;
  }
  const files=sending?[...attachments.files]:[];
  if(files.length>5||files.some(file=>file.size===0||file.name.length>160||!/[.](pdf|png|jpe?g)$/i.test(file.name))){
   status.textContent='Choose up to five non-empty PDF, PNG or JPEG files.';return;
  }
  save.disabled=send.disabled=true;
  if(sending&&!await confirmClientEmail(doc,'Send the final report to '+client.name+'?')){
   save.disabled=send.disabled=false;return;
  }
  status.textContent=sending?'Preparing the report…':'Saving the draft…';
  try{
   const result=await sheetLibraryRequest('examFinalSave',{attemptId:draft.attemptId,clientId:client.id,revision,marks,speaking:speakingMark,comments:comments.value});
   if(!result.draft?.saved)throw Error('The draft could not be saved.');
   revision=result.draft.saved.revision;
   if(!sending){status.textContent='Draft saved.';return;}
   const [fontBytes,boldFontBytes,logoBytes,backgroundBytes]=await Promise.all([
    asset('./document-templates/DejaVuSans.ttf'),asset('./document-templates/DejaVuSans-Bold.ttf'),
    asset(DOCUMENT_BRAND.logo),asset('./document-templates/session-whiteboard.png?v=1')
   ]);
   const score=marks.reduce((sum,value)=>sum+value,0),maximum=draft.sections.reduce((sum,section)=>sum+section.max,0);
   const lines=draft.sections.map((section,i)=>section.title+'  '+marks[i]+' / '+section.max);
   const greeting='Congratulations, '+client.name.trim().split(/\s+/)[0]+'!';
   const bytes=await buildClientNotesPdf({...client,level:draft.level,program:draft.exam},'',{
    fontBytes,boldFontBytes,logoBytes,backgroundBytes,title:'Final exam report',writingSpace:false,answerPages:false,
    richRuns:[{text:submitted?'Written exam submitted · '+submitted+'\n\n':''},{bold:true,text:greeting+'\n\n'},{text:lines.join('\n')+'\n\n'},
     {bold:true,text:'Written total  '+score+' / '+maximum+'\n'},
     {text:speakingMark===null?'':'Speaking  '+speakingMark+' / 40\nOverall  '+(score+speakingMark)+' / '+(maximum+40)+'\n'},
     {text:comments.value.trim()?'\nCoach comments\n'+comments.value.trim():''}]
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
 doc.body.append(main);
}
