import {sendFinalReportWithAttachments} from './final-report-email.js';
import {migrateReportValues,prefillStudentReport} from './report-style.js?v=report-type-2027-1';
import {finishSentReport} from './report-send-complete.js?v=success-return-1';
import {fitReportInput,reportPageScale} from './report-field-fit.js?v=centered-small-report';
import {studentDocumentFilename} from './student-document-filenames.js';
import {confirmClientEmail} from './client-email-confirmation.js';
import {clientSheetConnected,loadSheetTeacherDocuments,saveSheetTeacherDocument,sendSheetClientEmail} from './client-sheet.js?v=shared-sheet-connection-1';
import {renderPdf} from './portal-document.js?v=pdf-lifecycle';
import {fillTeacherPdf} from './teacher-pdf.js?v=two-line-footer-1';
export const DOCUMENT_TEMPLATES={progress:{title:'Progress report'},final:{title:'Final exam report'},registration:{title:'Registration & payment confirmation'}};
const isFreshReport=type=>type==='progress'||type==='final';
const DRAFT_KEY='speak-boldly-teacher-pdf-drafts-v1',READY_KEY='speak-boldly-teacher-pdf-documents-v1';
export function initializeTeacherDocuments(doc,isUnlocked,getClients,loader,{pageMode=false,returnUrl=null}={}){
 const overview=doc.querySelector('#admin-overview');if(!overview)return;
 const section=doc.createElement('details');section.className='admin-detail teacher-documents';section.hidden=true;section.id='teacher-documents';
 section.innerHTML='<summary>Reports and Confirmation Documents</summary><div class="teacher-document-types" aria-label="Document templates"></div><div class="teacher-saved-documents"></div><p class="demo-note">Open a PDF template, fill in the fields, then choose a client. Progress and final reports open fresh each time. Registration confirmations support saved drafts.</p>';
 const examReview=overview.querySelector('#exam-review');if(examReview)examReview.after(section);else overview.append(section);
 const editor=doc.createElement('dialog');editor.id='teacher-pdf-editor';editor.className='action-popup teacher-pdf-editor';editor.setAttribute('aria-labelledby','teacher-pdf-title');
 editor.innerHTML='<button type="button" class="popup-close" aria-label="Close PDF editor">×</button><h2 id="teacher-pdf-title"></h2><div class="teacher-pdf-tools"><button type="button" class="button light small" id="teacher-pdf-mode">Edit fields</button><label>Zoom<select id="teacher-pdf-zoom"><option value="fit">Fit width</option><option value="0.5">50%</option><option value="0.75">75%</option><option value="1">100%</option><option value="1.25">125%</option><option value="1.5">150%</option></select></label></div><div id="teacher-pdf-pages" class="teacher-pdf-pages"></div><div id="teacher-pdf-fields" class="teacher-pdf-fields" hidden></div><div class="teacher-document-actions"><button type="button" class="button light small" id="teacher-pdf-save">Save draft</button><button type="button" class="button light small" id="teacher-pdf-download">Download editable PDF</button><button type="button" class="button light small" id="teacher-pdf-preview">Preview final PDF</button><button type="button" class="button small" id="teacher-pdf-send">Send to client</button></div><p id="teacher-pdf-status" role="status" aria-live="polite"></p>';
 doc.body.append(editor);
 if(pageMode){editor.classList.add('teacher-report-page');const close=editor.querySelector('.popup-close');close.textContent=returnUrl?'Dashboard':'Close tab';close.setAttribute('aria-label',returnUrl?'Return to instructor app':'Close report tab');}
 const reportHeader=doc.createElement('div');reportHeader.className='teacher-report-header';reportHeader.append(editor.querySelector('h2'),editor.querySelector('.popup-close'),editor.querySelector('.teacher-pdf-tools'),editor.querySelector('.teacher-document-actions'));editor.prepend(reportHeader);
 const recipientDialog=doc.createElement('dialog');recipientDialog.id='teacher-document-dialog';recipientDialog.className='action-popup teacher-document-dialog';recipientDialog.setAttribute('aria-labelledby','teacher-document-dialog-title');
 recipientDialog.innerHTML='<button type="button" class="popup-close" aria-label="Close client selection">×</button><h2 id="teacher-document-dialog-title">Send to which client?</h2><div id="teacher-document-clients"></div><p id="teacher-document-recipient"></p><button type="button" class="button" id="teacher-document-prepare" hidden>Send email</button><p id="teacher-document-dialog-status" role="status" aria-live="polite"></p>';
 doc.body.append(recipientDialog);
 const previewDialog=doc.createElement('dialog');previewDialog.id='teacher-pdf-preview-dialog';previewDialog.className='action-popup teacher-pdf-preview-dialog';previewDialog.setAttribute('aria-label','Final PDF preview');previewDialog.innerHTML='<button type="button" class="popup-close" aria-label="Close PDF preview">×</button><div class="teacher-pdf-pages"></div><p role="status"></p>';doc.body.append(previewDialog);
 for(const dialog of [editor,recipientDialog,previewDialog])dialog.querySelector('.popup-close').onclick=()=>dialog.close();
 const pages=editor.querySelector('#teacher-pdf-pages'),fieldList=editor.querySelector('#teacher-pdf-fields'),status=editor.querySelector('[role=status]'),zoom=editor.querySelector('select'),mode=editor.querySelector('#teacher-pdf-mode'),savedDocuments=section.querySelector('.teacher-saved-documents'),prepare=recipientDialog.querySelector('#teacher-document-prepare'),note=recipientDialog.querySelector('[role=status]');
 const attachmentGroup=doc.createElement('fieldset');
 attachmentGroup.hidden=true;
 const attachmentTitle=doc.createElement('legend');
 attachmentTitle.textContent='Additional attachments';
 const attachmentInput=doc.createElement('input');
 attachmentInput.type='file';
 attachmentInput.multiple=true;
 attachmentInput.accept='.pdf,.png,.jpg,.jpeg';
 attachmentInput.setAttribute('aria-label','Attach files to final report');
 const attachmentHint=doc.createElement('p');
 attachmentHint.textContent='Add up to five PDF, PNG or JPEG files. The email can include up to 5.5 MB in total, including the report.';
 const attachmentList=doc.createElement('ul');
 const attachmentStatus=doc.createElement('p');
 attachmentStatus.setAttribute('role','status');
 attachmentGroup.append(attachmentTitle,attachmentInput,attachmentHint,attachmentList,attachmentStatus);
 prepare.before(attachmentGroup);
 let extraFiles=[];
 function showAttachments(){
  attachmentList.replaceChildren();
  for(const file of extraFiles){
   const row=doc.createElement('li');
   row.textContent=file.name+' ';
   const remove=doc.createElement('button');
   remove.type='button';
   remove.className='button light small';
   remove.textContent='Remove';
   remove.setAttribute('aria-label','Remove '+file.name);
   remove.onclick=()=>{
    extraFiles=extraFiles.filter(item=>item!==file);
    attachmentStatus.textContent='';
    showAttachments();
    attachmentInput.focus();
   };
   row.append(remove);
   attachmentList.append(row);
  }
 }
 function clearAttachments(){
  attachmentInput.value='';
  extraFiles=[];
  attachmentStatus.textContent='';
  showAttachments();
 }
 attachmentInput.onchange=()=>{
  const files=[...extraFiles,...attachmentInput.files];
  attachmentInput.value='';
  if(files.length>5){attachmentStatus.textContent='You can attach up to five files.';return;}
  if(files.some(file=>!/\.(pdf|png|jpe?g)$/i.test(file.name)||file.name.length>160||!file.size)){
   attachmentStatus.textContent='Choose non-empty PDF, PNG or JPEG files with filenames up to 160 characters.';
   return;
  }
  if(files.reduce((total,file)=>total+file.size,0)>5500000){
   attachmentStatus.textContent='The report and attachments must total 5.5 MB or less.';
   return;
  }
  extraFiles=files;
  attachmentStatus.textContent='';
  showAttachments();
 };
 function toBase64(data){
  let binary='';
  for(let offset=0;offset<data.length;offset+=32768)binary+=String.fromCharCode(...data.subarray(offset,offset+32768));
  return doc.defaultView.btoa(binary);
 }
 recipientDialog.addEventListener('close',clearAttachments);
 const layoutLabel=doc.createElement('label'),layoutSelect=doc.createElement('select');
 layoutLabel.append('Exam paper',layoutSelect);
 editor.querySelector('.teacher-pdf-tools').prepend(layoutLabel);
 layoutLabel.style.display='none';
 let finalTemplates=null,activeTemplate=null;
 const draftButton=editor.querySelector('#teacher-pdf-save'),downloadButton=editor.querySelector('#teacher-pdf-download');
 let targetClient=null,emailRequestId=null;let catalog=null,type=null,values={},templateBytes=null,fontBytes=null,pdf=null,renderGeneration=0,session=0,editingId=null,recipient=null,easy=false,busy=false;
 const inputs=new Map();let sharedLoading=false,sharedEpoch=0;const sharedVersions=new Map();
 const syncNotice=doc.createElement('p');syncNotice.className='demo-note';syncNotice.setAttribute('role','status');section.append(syncNotice);
 function read(key,fallback){try{const value=JSON.parse(doc.defaultView.localStorage.getItem(key)||'null');return value||fallback;}catch{return fallback;}}
 function save(key,value){doc.defaultView.localStorage.setItem(key,JSON.stringify(value));}
 async function bytes(url){const response=await fetch(new URL(url+(url.includes('?')?'&':'?')+'v=report-type-2027-1',doc.baseURI));if(!response.ok)throw new Error('The PDF template could not be loaded. Please try again.');return new Uint8Array(await response.arrayBuffer());}
 async function getCatalog(){if(catalog)return catalog;const response=await fetch(new URL('./document-templates/templates.json?v=report-type-2027-1',doc.baseURI));if(!response.ok)throw new Error('Document templates could not load.');catalog=await response.json();for(const template of Object.values(catalog)){const url=new URL(template.url,doc.baseURI);url.searchParams.set('v','report-type-2027-1');template.url=url.href;}return catalog;}
 function setValue(name,value){values[name]=value;for(const input of inputs.get(name)||[]){if(input.value!==value)input.value=value;fitReportInput(input);}}
 function inputFor(field){
  const input=doc.createElement(field.multiline?'textarea':'input');
  if(field.multiline){input.rows=3;input.wrap='soft';}
  else input.type='text';
  input.name=field.name;
  input.maxLength=field.maxLength;
  input.value=values[field.name]||'';
  input.setAttribute('aria-label',field.label+(field.markMax?' out of '+field.markMax:''));
  input.autocomplete='off';
  input.spellcheck=!field.markMax;
  if(field.markMax)input.inputMode='numeric';
  if(field.calculated)input.readOnly=true;
  input.oninput=()=>{
   if(field.markMax&&input.value&&(!/^\d+$/.test(input.value)||Number(input.value)>field.markMax)){
    status.textContent='Enter a whole number from 0 to '+field.markMax+' for '+field.label+'.';
    input.value=values[field.name]||'';
    return;
   }
   setValue(field.name,input.value);
   if(field.markMax){updateTotals();status.textContent='';}
  };
  if(!inputs.has(field.name))inputs.set(field.name,[]);
  inputs.get(field.name).push(input);
  return input;
 }
 function updateTotals(){
  const sections=activeTemplate.pages[0].fields.filter(field=>field.markMax&&!field.calculated&&field.label!=='Speaking');
  const written=sections.every(field=>values[field.name]!==undefined&&values[field.name]!=='')?sections.reduce((total,field)=>total+Number(values[field.name]),0):null;
  setValue('Marks: Written total',written===null?'':String(written));
  const speaking=values['Marks: Speaking'];
  setValue('Marks: Final exam grade',written===null||speaking===undefined||speaking===''?'':String(written+Number(speaking)));
 }
 function setMode(showFields){easy=showFields;pages.hidden=easy;fieldList.hidden=!easy;zoom.closest('label').hidden=easy;mode.textContent=easy?'PDF view':'Edit fields';if(!easy)for(const input of pages.querySelectorAll('.teacher-pdf-overlay'))fitReportInput(input);}
 function buildFields(){fieldList.replaceChildren();for(const [index,page]of activeTemplate.pages.entries()){const group=doc.createElement('fieldset'),legend=doc.createElement('legend');legend.textContent='Page '+(index+1);group.append(legend);for(const field of page.fields){const label=doc.createElement('label');label.textContent=field.label+(field.markMax?' / '+field.markMax:'');label.append(inputFor(field));group.append(label);}fieldList.append(group);}}
 async function draw(){if(!pdf||!type)return;const current=++renderGeneration;pages.replaceChildren();for(const [index,meta]of activeTemplate.pages.entries()){const page=await pdf.getPage(index+1);if(current!==renderGeneration||!editor.open||!isUnlocked())return;const scale=zoom.value==='fit'?reportPageScale(meta.width,meta.height,Math.max(120,(pages.clientWidth||editor.clientWidth||850)-24),doc.defaultView.innerHeight||900):Number(zoom.value);const viewport=page.getViewport({scale}),wrapper=doc.createElement('div');wrapper.className='teacher-pdf-page';wrapper.style.width=viewport.width+'px';wrapper.style.height=viewport.height+'px';const canvas=doc.createElement('canvas');canvas.width=viewport.width*1.5;canvas.height=viewport.height*1.5;canvas.style.width=viewport.width+'px';canvas.style.height=viewport.height+'px';wrapper.append(canvas);pages.append(wrapper);await page.render({canvasContext:canvas.getContext('2d'),viewport:page.getViewport({scale:scale*1.5}),annotationMode:0}).promise;if(current!==renderGeneration)return;for(const field of meta.fields){const input=inputFor(field);input.className='teacher-pdf-overlay';Object.assign(input.style,{left:(field.x*100)+'%',top:(field.y*100)+'%',width:(field.width*100)+'%',height:(field.height*100)+'%',fontSize:(11*scale)+'px'});input.dataset.reportFont=String(11*scale);wrapper.append(input);fitReportInput(input);}}}
 function applyShared(result){
  const drafts=read(DRAFT_KEY,{}),ready=read(READY_KEY,[]);const nextDrafts={...drafts},nextReady=Array.isArray(ready)?ready.slice():[];
  for(const item of result.records){if(isFreshReport(item.record.type))continue;sharedVersions.set(item.id,item.version);if(item.id.startsWith('draft:'))nextDrafts[item.record.type]=item.record.values;else{const record={...item.record,id:item.id.slice(9)},index=nextReady.findIndex(r=>r.id===record.id);if(index<0)nextReady.push(record);else nextReady[index]=record;}}
  save(DRAFT_KEY,nextDrafts);save(READY_KEY,nextReady);renderSaved();
 }
 async function refreshShared(){
  if(!isUnlocked()||!clientSheetConnected()||sharedLoading||editor.open||recipientDialog.open)return;
  sharedLoading=true;const epoch=sharedEpoch;
  try{
   let result=await loadSheetTeacherDocuments();if(!isUnlocked()||epoch!==sharedEpoch)return;
   const ids=new Set(result.records.map(r=>r.id)),pending=[];
   const drafts=read(DRAFT_KEY,{});for(const [key,value]of Object.entries(drafts)){const id='draft:'+key;if(DOCUMENT_TEMPLATES[key]&&!isFreshReport(key)&&!ids.has(id))pending.push({id,type:key,values:value});}
   const records=read(READY_KEY,[]);if(Array.isArray(records))for(const r of records){const id='document:'+r.id;if(DOCUMENT_TEMPLATES[r.type]&&!isFreshReport(r.type)&&!ids.has(id))pending.push({...r,id});}
   const errors=[];for(const record of pending){if(!isUnlocked()||epoch!==sharedEpoch)return;try{await saveSheetTeacherDocument(record,0);}catch(error){errors.push(error.message);}}
   if(pending.length)result=await loadSheetTeacherDocuments();if(!isUnlocked()||epoch!==sharedEpoch)return;applyShared(result);
   syncNotice.textContent='Saved registration confirmations are synced with your sheet.'+(errors.length?' Some local reports could not upload: '+errors[0]:'');
  }catch(error){if(isUnlocked()&&epoch===sharedEpoch)syncNotice.textContent='Reports could not sync: '+error.message;}
  finally{sharedLoading=false;}
 }
 async function saveSharedRecord(record){
  if(!clientSheetConnected())return false;
  const epoch=sharedEpoch,result=await saveSheetTeacherDocument(record,sharedVersions.get(record.id)||0);
  if(!isUnlocked()||epoch!==sharedEpoch)return false;applyShared(result);return true;
 }
 async function getFinalTemplates(){
  if(finalTemplates)return finalTemplates;
  const response=await fetch(new URL('./document-templates/final-report-templates.json?v=whole-marks-1',doc.baseURI));
  if(!response.ok)throw Error('The final report templates could not load.');
  finalTemplates=await response.json();
  layoutSelect.replaceChildren(...Object.entries(finalTemplates).map(([key,template])=>new doc.defaultView.Option(template.label,key)));
  return finalTemplates;
 }
 async function loadTemplate(template,epoch){
  activeTemplate=template;
  templateBytes=null;
  inputs.clear();fieldList.replaceChildren();pages.replaceChildren();
  const old=pdf;pdf=null;
  if(old)await old.loadingTask.destroy();
  const [data,font,pdfjs]=await Promise.all([bytes(template.url),fontBytes||bytes('./document-templates/DejaVuSans.ttf'),import('./vendor/pdf.mjs')]);
  if(epoch!==session||!editor.open||!isUnlocked())return;
  pdfjs.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.mjs',import.meta.url).href;
  const loaded=await pdfjs.getDocument({data:data.slice(),isEvalSupported:false}).promise;
  if(epoch!==session||!editor.open){await loaded.loadingTask.destroy();return;}
  templateBytes=data;fontBytes=font;pdf=loaded;
  buildFields();setMode(false);await draw();
 }
 async function openTemplate(key,record=null){
  if(!isUnlocked())return;
  const epoch=++session;
  type=key;
  targetClient ||= record?.client?{...record.client}:null;
  editingId=record?.id||null;
  values=isFreshReport(key)?{}:{...(record?.values||read(DRAFT_KEY,{})[key]||{})};
  if(isFreshReport(key))draftButton.remove();else downloadButton.before(draftButton);
  recipient=null;templateBytes=null;layoutLabel.style.display=key==='final'?'':'none';
  editor.querySelector('h2').textContent=DOCUMENT_TEMPLATES[key].title;
  if(pageMode)editor.show();else editor.showModal();
  status.textContent='Loading editable PDF…';zoom.value='fit';busy=true;setButtons(true);
  try{
   let template;
   if(key==='final'){
    const templates=await getFinalTemplates();
    const level=Number(String(targetClient?.level||'').match(/\d+/)?.[0]||0);
    layoutSelect.value=/berlitz/i.test(targetClient?.program||'')?'berlitz':level>=9?'sb-advanced':'sb-foundation';
    template=templates[layoutSelect.value];
   }else{
    const templates=await getCatalog();
    template=templates[key];
   }
   if(epoch!==session||!editor.open)return;
   values=migrateReportValues(key,values,template);
   if(targetClient)values=prefillStudentReport(key,values,targetClient,{replaceIdentity:!record});
   await loadTemplate(template,epoch);
   if(epoch===session)status.textContent=record?'Editing saved PDF for '+record.client.name+'.':'';
  }catch(error){if(epoch===session)status.textContent=error.message||'PDF could not load. Please reopen the template.';}
  finally{if(epoch===session){busy=false;setButtons(false);}}
 }
 layoutSelect.onchange=async()=>{
  if(type!=='final'||busy||!editor.open||!isUnlocked())return;
  const epoch=++session;
  busy=true;setButtons(true);
  const fields=finalTemplates[layoutSelect.value].pages[0].fields;
  values=Object.fromEntries(Object.entries(values).filter(([key])=>fields.some(field=>field.name===key&&!field.calculated&&(!field.markMax||key==='Marks: Speaking'))));
  status.textContent='Loading exam paper…';
  try{
   await loadTemplate(finalTemplates[layoutSelect.value],epoch);
   if(epoch===session){updateTotals();status.textContent='';}
  }catch(error){if(epoch===session)status.textContent=error.message;}
  finally{if(epoch===session){busy=false;setButtons(false);}}
 };
 function setButtons(disabled){
  layoutSelect.disabled=mode.disabled=zoom.disabled=disabled;
  for(const button of editor.querySelectorAll('.teacher-document-actions button'))button.disabled=disabled;
 }
 async function makePdf(flatten){if(!isUnlocked()||!templateBytes)throw new Error('Open a PDF template first.');return fillTeacherPdf(templateBytes,values,{flatten,fontBytes});}
 async function action(work){if(busy||!isUnlocked())return;busy=true;setButtons(true);status.textContent='Preparing PDF…';const epoch=session;try{await work(epoch);}catch(error){if(epoch===session)status.textContent=error.message||'PDF could not be prepared.';}finally{if(epoch===session){busy=false;setButtons(false);}}}
 function download(data){const url=doc.defaultView.URL.createObjectURL(new Blob([data],{type:'application/pdf'})),link=doc.createElement('a');link.href=url;const client=targetClient||recipient;const studentName=client?.name||Object.entries(values).find(([key])=>/(?:Student|Client) name$/i.test(key))?.[1];link.download=studentDocumentFilename(studentName,DOCUMENT_TEMPLATES[type].title,{level:client?.level||''});doc.body.append(link);link.click();link.remove();doc.defaultView.setTimeout(()=>doc.defaultView.URL.revokeObjectURL(url),60000);}
 draftButton.onclick=async()=>{if(!isUnlocked()||!templateBytes||busy||isFreshReport(type))return;busy=true;setButtons(true);try{const snapshot={...values};if(clientSheetConnected()){await saveSharedRecord({id:'draft:'+type,type,values:snapshot});status.textContent='Draft saved to your sheet and available on connected devices.';}else{save(DRAFT_KEY,{...read(DRAFT_KEY,{}),[type]:snapshot});status.textContent='Draft saved on this device only. Connect your sheet to sync it.';}}catch(error){status.textContent=error.message||'Draft could not be saved. Keep the editor open.';}finally{busy=false;setButtons(false);}};
 downloadButton.onclick=()=>action(async epoch=>{const output=await makePdf(false);if(epoch!==session||!editor.open||!isUnlocked())return;download(output);status.textContent='Editable PDF downloaded.';});
 editor.querySelector('#teacher-pdf-preview').onclick=()=>action(async epoch=>{const output=await makePdf(true);if(epoch!==session||!editor.open||!isUnlocked())return;const container=previewDialog.querySelector('div');container.replaceChildren();previewDialog.showModal();const pdfjs=await import('./vendor/pdf.mjs');const preview=await pdfjs.getDocument({data:output,isEvalSupported:false}).promise;try{for(let i=1;i<=preview.numPages;i++){if(!previewDialog.open||!isUnlocked())return;const page=await preview.getPage(i),viewport=page.getViewport({scale:1.25}),canvas=doc.createElement('canvas');canvas.width=viewport.width;canvas.height=viewport.height;container.append(canvas);await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;}}finally{await preview.loadingTask.destroy();}status.textContent='Final PDF preview ready.';});
 editor.querySelector('#teacher-pdf-send').onclick=()=>{if(!isUnlocked()||!templateBytes)return;const choices=recipientDialog.querySelector('#teacher-document-clients');choices.replaceChildren();clearAttachments();attachmentGroup.hidden=type!=='final';recipient=null;prepare.hidden=true;prepare.disabled=false;recipientDialog.querySelector('#teacher-document-recipient').textContent='';note.textContent='';for(const client of getClients().filter(c=>!targetClient||c.id===targetClient.id)){const button=doc.createElement('button');button.type='button';button.className='button light teacher-document-client';const name=doc.createElement('strong'),email=doc.createElement('span');name.textContent=client.name;email.textContent=client.email;button.append(name,email);button.onclick=()=>{if(!isUnlocked())return;if(recipient&&recipient.id!==client.id)clearAttachments();recipient={id:client.id,name:client.name,email:client.email,level:client.level,program:client.program};choices.querySelectorAll('button').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));recipientDialog.querySelector('#teacher-document-recipient').textContent=DOCUMENT_TEMPLATES[type].title+' → '+client.name+' · '+client.email;prepare.hidden=false;emailRequestId=null;note.textContent=clientSheetConnected()?'The completed PDF will be emailed to this client.':'Connect your Clients sheet to send this PDF.';};choices.append(button);}if(!choices.children.length)note.textContent='No clients are saved on this device yet.';recipientDialog.showModal();if(targetClient)choices.querySelector('button')?.click();};
 prepare.onclick=async()=>{if(!isUnlocked()||!recipient||!type||prepare.disabled)return;
 const epoch=session,target={...recipient},selectedType=type,selectedTemplate=templateBytes,snapshot=prefillStudentReport(type,values,target);
 const files=selectedType==='final'?[...extraFiles]:[];
 const included=files.length?' with '+files.length+' additional '+(files.length===1?'attachment':'attachments'):'';
 if(!await confirmClientEmail(doc,'Send '+DOCUMENT_TEMPLATES[selectedType].title.toLowerCase()+included+' to '+target.name+' ('+target.email+')?')||!isUnlocked()||epoch!==session||!recipientDialog.open)return;
 prepare.disabled=true;
 attachmentGroup.disabled=true;
 try{
  if(isFreshReport(selectedType)){
   if(!clientSheetConnected())throw new Error('Connect your Clients sheet to email this report.');
  }else{
   const stored=read(READY_KEY,[]);if(!Array.isArray(stored))throw new Error('Saved documents could not be read.');
   const record={id:editingId||doc.defaultView.crypto.randomUUID(),type:selectedType,title:DOCUMENT_TEMPLATES[selectedType].title,templateUrl:catalog[selectedType].url,client:target,values:snapshot,status:'prepared',preparedAt:new Date().toISOString()};
   const index=stored.findIndex(item=>item.id===record.id);if(index<0)stored.push(record);else stored[index]=record;
   if(clientSheetConnected())await saveSharedRecord({...record,id:'document:'+record.id});else save(READY_KEY,stored);
   editingId=record.id;renderSaved();
   if(!clientSheetConnected())throw new Error('The document is saved locally. Connect your Clients sheet to email it.');
  }
  const data=await fillTeacherPdf(selectedTemplate,snapshot,{flatten:true,fontBytes});
  if(files.length&&data.length+files.reduce((total,file)=>total+file.size,0)>5500000)throw new Error('The report and attachments must total 5.5 MB or less.');
  const additionalAttachments=await Promise.all(files.map(async file=>({name:file.name,base64:toBase64(new Uint8Array(await file.arrayBuffer()))})));
  if(epoch!==session||!isUnlocked()||!recipientDialog.open||recipient?.id!==target.id)return;
  emailRequestId ||= doc.defaultView.crypto.randomUUID();
  note.textContent=files.length?'Sending report and attachments…':'Sending completed PDF…';
  const pdfBase64=toBase64(data);
  const sent=files.length
   ?await sendFinalReportWithAttachments(target.id,pdfBase64,additionalAttachments,emailRequestId)
   :await sendSheetClientEmail(target.id,selectedType,{pdfBase64,requestId:emailRequestId});
  if(epoch===session&&isUnlocked()){
   note.textContent='Email sent to '+sent.recipient+'.';
   finishSentReport(doc.defaultView,sent,returnUrl);
  }
 }catch(error){
  if(epoch===session)note.textContent=error.message||'Document could not be sent.';
 }finally{
  if(epoch===session){prepare.disabled=false;attachmentGroup.disabled=false;}
 }};
 function renderSaved(){const container=section.querySelector('.teacher-saved-documents');container.replaceChildren();if(!isUnlocked())return;const records=read(READY_KEY,[]);if(!Array.isArray(records))return;const valid=records.filter(record=>record&&DOCUMENT_TEMPLATES[record.type]&&!isFreshReport(record.type)&&record.values&&record.client);if(!valid.length)return;const heading=doc.createElement('h4');heading.textContent='Saved documents — not sent';container.append(heading);for(const record of valid.slice().reverse()){const button=doc.createElement('button');button.type='button';button.className='button light small';button.textContent=DOCUMENT_TEMPLATES[record.type].title+' · '+record.client.name;button.onclick=()=>openTemplate(record.type,record);container.append(button);}}
 for(const [key,template]of Object.entries(DOCUMENT_TEMPLATES)){const button=doc.createElement('button');button.type='button';button.className='teacher-template-folder button light';const title=doc.createElement('strong'),hint=doc.createElement('span');title.textContent=template.title;hint.textContent='Editable PDF · 1 page';button.append(title,hint);button.onclick=()=>openTemplate(key);section.querySelector('.teacher-document-types').append(button);}
 mode.onclick=()=>setMode(!easy);zoom.onchange=()=>{inputs.clear();buildFields();draw().catch(()=>{status.textContent='PDF view could not render. Use Edit fields to continue.';});};
 function closeEditor(){targetClient=null;emailRequestId=null;++session;++renderGeneration;busy=false;if(pdf){pdf.loadingTask.destroy().catch(()=>{});pdf=null;}templateBytes=null;values={};inputs.clear();pages.replaceChildren();fieldList.replaceChildren();if(recipientDialog.open)recipientDialog.close();if(previewDialog.open)previewDialog.close();}
 editor.addEventListener('close',closeEditor);
 if(pageMode)editor.addEventListener('close',()=>{if(returnUrl){doc.defaultView.location.href=returnUrl;return;}doc.defaultView.close();doc.querySelector('#report-tab-status').hidden=false;doc.querySelector('#report-tab-status').textContent='Report closed.';doc.querySelector('#report-tab-return').hidden=false;});
 return {async openForClient(key,client){if(!isUnlocked()||!DOCUMENT_TEMPLATES[key])return;let saved=null;
  if(!isFreshReport(key)){
   await Promise.all([refreshShared(),getCatalog()]);
   const records=read(READY_KEY,[]);if(Array.isArray(records))saved=records.filter(r=>r.type===key&&r.client?.id===client.id).at(-1);
  }
  targetClient={...client};emailRequestId=null;await openTemplate(key,saved);},lock(){sharedEpoch++;sharedVersions.clear();syncNotice.textContent='';if(editor.open)editor.close();else closeEditor();section.open=false;savedDocuments.replaceChildren();},refresh(){renderSaved();if(!section.hidden&&section.open)refreshShared();}};
}
