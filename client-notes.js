import {rememberSessionNotesSent,sessionNotesRequestId,sessionNotesSent} from './session-notes-delivery.js';
import {readNoteRuns,addNotesToolbar} from './notes-formatting.js?v=cursor-74';
import {createTaskPicker} from './notes-tasks.js?v=final-report-workflow-1';
import {finishSentReport} from './report-send-complete.js?v=sent-96';
import {DOCUMENT_BRAND} from './document-branding.js?v=two-line-footer-1';
import {buildClientNotesPdf} from './notes-pdf.js?v=writing-option-96';
import {buildClientNotesWord} from './word-notes.js?v=session-only-3';
import {clientSheetConnected,sendSheetClientEmail} from './client-sheet.js?v=shared-sheet-connection-1';
import {confirmClientEmail} from './client-email-confirmation.js';
import {documentDate,studentDocumentFilename} from './student-document-filenames.js';
const SESSION_SCREEN_QUOTES=["Your ideas are worth sharing, even while you are still finding the words.", "A sentence you try today can become a sentence you use confidently tomorrow.", "Let curiosity lead the conversation. You do not need every answer to take part.", "Give yourself time to think, and give your voice a chance to be heard.", "Every question you ask gives your understanding somewhere new to go.", "Use the English you have today. Experience will help you build the rest.", "A thoughtful pause belongs in a conversation just as much as a confident answer.", "One useful expression, used in your own life, is progress worth noticing.", "The words you practise become easier to reach when you need them.", "Your accent carries part of your story. Let your ideas carry the conversation.", "You can feel nervous and still say something meaningful.", "Try the sentence. Ask the question. Give yourself something to learn from.", "Confidence grows when you give yourself regular chances to speak.", "An unfamiliar word is an invitation to become a little more curious.", "Keep a place in your day for the person you are working to become.", "You have something to contribute before your English is perfect.", "Listen closely, notice one new expression, and make it your own.", "The effort you repeat quietly can change how comfortably you speak.", "A small conversation can teach you something a whole page of notes cannot.", "Let a correction help you choose your next step.", "You are allowed to learn at a pace that helps you understand.", "Make room for mistakes and for the discoveries that follow them.", "Your next conversation is another chance to use what you know.", "Ask for the meaning. Ask for an example. Understanding is worth the question.", "Practise with patience. You are building a skill you can keep using.", "Say it in a simpler way if you need to. Your message still matters.", "Notice what comes more easily now than it did a month ago.", "Choose one thing to practise, and give it your full attention.", "The expression you learn today may help you say exactly what you mean tomorrow.", "Keep bringing your own interests, experiences and questions into your English."];
export function sessionScreenQuoteForDate(date=new Date()){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date),part=key=>Number(parts.find(p=>p.type===key).value);
 const day=Math.floor(Date.UTC(part('year'),part('month')-1,part('day'))/86400000);return SESSION_SCREEN_QUOTES[((day%SESSION_SCREEN_QUOTES.length)+SESSION_SCREEN_QUOTES.length)%SESSION_SCREEN_QUOTES.length];
}
export const SESSION_NOTES_TEMPLATE='□ Book / chapter / page:\n\n◇ Grammar:\n\n○ Vocabulary:\n\n↗ Pronunciation / expressions:\n\n✎ Coach’s notes:\n\n✓ Assignments / practice tasks:\n\n';
export function sessionStudentGreeting(client){const first=String(client?.name||'').trim().replace(/^'/,'').trim().split(/\s+/)[0];return first?'Hi '+first+'!':'Hi!';}
export function sessionNotesHaveContent(value){return String(value||'').split(/\r?\n/).some(line=>line.trim()&&!SESSION_NOTES_TEMPLATE.split('\n').includes(line.trim()));}
export const SESSION_NOTE_FIELDS=[
 {key:'material',label:'Book / learning material',max:250},
 {key:'chapter',label:'Chapter / unit',max:120},
 {key:'pages',label:'Page number(s)',max:120},
 {key:'vocabulary',label:'Vocab',multiline:true,max:4000},
 {key:'grammar',label:'Grammar',multiline:true,max:4000},
 {key:'pronunciation',label:'Pronunciation / expressions',multiline:true,max:3000},
 {key:'homework',label:'Assignments',multiline:true,max:4000}
];
export function composeSessionNotes(notes,tracking={}){
 const sections=SESSION_NOTE_FIELDS.map(field=>{const value=String(tracking[field.key]||'').trim();return value?field.label+':\n'+value:'';}).filter(Boolean);
 const extra=String(notes||'').trim();if(extra)sections.push((sections.length?'Coach’s notes:\n':'')+extra);
 return sections.join('\n\n');
}
export function initializeClientNotes(doc,isUnlocked,{pageMode=false,returnUrl=null,documentKind='notes',liveSession=false}={}){
 const actionPlan=documentKind==='actionplan',title=actionPlan?'Action plan':'Session notes',kind=actionPlan?'actionplan':'notes';
 const dialog=doc.createElement(pageMode?'section':'dialog');dialog.id='client-notes-dialog';dialog.dataset.documentKind=kind;dialog.className=pageMode?'notes-editor-page':'action-popup';dialog.setAttribute('aria-label',title+' to client');dialog.hidden=pageMode;
 dialog.innerHTML='<button type="button" class="popup-close" aria-label="Close session notes">×</button><h2>Session notes</h2><p data-notes-recipient></p><form><label>Session notes<textarea name="notes" rows="18" maxlength="20000" required placeholder="Grammar:\n\nVocab:\n\nChapter / page:\n\nCoach notes:\n\nAssignments:"></textarea></label><div class="detail-actions"><button type="button" class="button light small" data-download-notes>Download Word file</button><button type="button" class="button light small" data-download-notes-pdf>Download final PDF</button><button type="submit" class="button small">Send session notes to client</button></div></form><p role="status" aria-live="polite"></p>';doc.body.append(dialog);
 if(actionPlan){dialog.setAttribute('aria-label','Action plan to client');dialog.querySelector('h2').textContent=title;dialog.querySelector('.popup-close').setAttribute('aria-label','Close action plan');const area=dialog.querySelector('textarea');area.placeholder='Goals, practice activities, schedule and next review';const label=area.closest('label');label.firstChild.textContent='Action plan to attach';dialog.querySelector('button[type=submit]').textContent='Send Action plan to client';}
 const sessionLabel=doc.createElement('label'),sessionNumber=doc.createElement('input'),savedNumbers=doc.createElement('datalist');savedNumbers.id='client-notes-session-numbers';sessionNumber.setAttribute('list',savedNumbers.id);sessionLabel.textContent='Session number';sessionNumber.name='sessionNumber';sessionNumber.type='number';sessionNumber.min='1';sessionNumber.max='9999';sessionNumber.step='1';sessionNumber.required=!actionPlan;sessionLabel.hidden=actionPlan;sessionLabel.append(sessionNumber,savedNumbers);dialog.querySelector('form').prepend(sessionLabel);
 // Display only: outside the form and never included in document text or attachments.
 let screenQuote;
 if(!actionPlan){
  const scene=doc.createElement('div');scene.className='session-quote-scene';
  for(const [index,caption] of ['A little courage for today','One step at a time'].entries()){
   const panel=doc.createElement('aside');panel.className='session-screen-quote'+(index?' session-screen-quote-small':'');panel.dataset.sessionScreenQuote='';panel.setAttribute('aria-label',caption);
   panel.innerHTML='<svg viewBox="0 0 80 70" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">'+(index?'<path d="M25 42c-17-22 21-43 31-19 4 10-3 13-7 20l-2 9H32l-2-10M33 57h14M36 62h8M41 4v7M12 22l8 4M62 16l7-5M64 40l8 4"/><path d="M33 30l8 8 9-12"/>':'<path d="M8 10h60v36H39L24 60V46H8Z"/><path d="M20 24h35M20 33h24M67 57l3-7 3 7 7 3-7 3-3 7-3-7-7-3Z"/>')+'</svg>';
   const label=doc.createElement('p');label.textContent=caption;const quote=doc.createElement('blockquote');quote.textContent='Small steps. A bolder voice.';panel.append(label,quote);if(!index)screenQuote=quote;scene.append(panel);
  }
  dialog.querySelector('form').before(scene);
 }
 function refreshScreenQuote(){if(screenQuote)screenQuote.textContent=sessionScreenQuoteForDate(new doc.defaultView.Date());}
 refreshScreenQuote();
 let quoteTimer;
 function startQuoteTimer(){if(!screenQuote)return;doc.defaultView.clearInterval(quoteTimer);quoteTimer=doc.defaultView.setInterval(()=>{if(!doc.hidden&&(pageMode?!dialog.hidden:dialog.open))refreshScreenQuote();},60000);}
 startQuoteTimer();
 doc.addEventListener('visibilitychange',()=>{if(!doc.hidden)refreshScreenQuote();});
 doc.defaultView.addEventListener('pagehide',()=>doc.defaultView.clearInterval(quoteTimer));
 doc.defaultView.addEventListener('pageshow',()=>{refreshScreenQuote();startQuoteTimer();});
 const numberedTarget=target=>actionPlan||sessionNumber.disabled?{...target}:{...target,sessionNumber:Number(sessionNumber.value)};
 const form=dialog.querySelector('form'),status=dialog.querySelector('[role=status]'),send=form.querySelector('[type=submit]'),download=form.querySelector('[data-download-notes]');const downloadPdf=form.querySelector('[data-download-notes-pdf]');let client=null,draftKey='',generation=0,busy=false,linkedSessionId='',linkedNotesSent=false,requestId=null,requestSignature='';const drafts=new Map();
 form.noValidate=true;
 function validateNotes(){updateNotesRequired();if(!actionPlan&&!sessionNotesHaveContent(form.elements.notes.value)&&!tasks.count()){status.textContent='Add your session notes or a practice file before sending or saving.';(notesEditor||form.elements.notes).focus();return false;}const invalid=[...form.elements].find(field=>field.willValidate&&!field.validity.valid);if(!invalid)return true;for(let parent=invalid.parentElement;parent&&parent!==form;parent=parent.parentElement)if(parent.tagName==='DETAILS')parent.open=true;status.textContent=invalid===sessionNumber?'Choose the session number before sending.':invalid===form.elements.notes?'Write anything in the notes box, or attach a task.':invalid.validationMessage;status.scrollIntoView({block:'nearest'});(invalid===notesArea&&notesEditor?notesEditor:invalid).focus();return false;}

 // The backing textarea keeps the existing draft, validation and PDF text unchanged.
 const notesArea=form.elements.notes;let notesEditor,notesToolbar;
 function renderLiveRuns(runs){
  if(!notesEditor||!Array.isArray(runs)||!runs.length)return;
  notesEditor.replaceChildren();
  for(const run of runs){
   let text=doc.createTextNode(run.text);
   for(const [style,tag]of [['bold','strong'],['underline','u'],['highlight','mark']])if(run[style]){
    const el=doc.createElement(tag);el.append(text);text=el;
   }
   notesEditor.append(text);
  }
 }
 function renderNoteHeadings(){if(!notesEditor)return;notesEditor.replaceChildren();const headings=new Set(SESSION_NOTES_TEMPLATE.split('\n').filter(Boolean));for(const [index,line]of notesArea.value.split('\n').entries()){if(index)notesEditor.append(doc.createTextNode('\n'));if(headings.has(line.trim())){const bold=doc.createElement('strong'),underline=doc.createElement('u');underline.textContent=line;bold.append(underline);notesEditor.append(bold);}else notesEditor.append(doc.createTextNode(line));}}
 if(!actionPlan){notesEditor=doc.createElement('div');notesEditor.className='session-notes-rich-editor';notesEditor.contentEditable='true';notesEditor.setAttribute('role','textbox');notesEditor.setAttribute('aria-label','Session notes');notesEditor.setAttribute('aria-multiline','true');notesEditor.hidden=true;notesArea.after(notesEditor);const syncNotes=()=>{let value=readNoteRuns(notesEditor).map(run=>run.text).join('');if(value.length>notesArea.maxLength){value=value.slice(0,notesArea.maxLength);notesArea.value=value;renderNoteHeadings();}else notesArea.value=value;};notesEditor.addEventListener('input',syncNotes);notesToolbar=addNotesToolbar(doc,notesEditor,()=>{syncNotes();notesEditor.dispatchEvent(new doc.defaultView.Event('input',{bubbles:true}));});}
 function showNotesEditor(){if(!notesEditor)return;const style=doc.defaultView.getComputedStyle(notesArea);for(const property of ['font','color','lineHeight','padding','border','borderRadius','backgroundColor','boxSizing'])notesEditor.style[property]=style[property];notesEditor.style.width='100%';notesEditor.style.minHeight=notesArea.getBoundingClientRect().height+'px';notesArea.hidden=true;notesEditor.hidden=false;notesEditor.focus();}
 function fitWritingArea(area){if(area?.tagName!=='TEXTAREA'||!area.getClientRects().length)return;area.style.height='auto';area.style.height=Math.max(parseFloat(doc.defaultView.getComputedStyle(area).minHeight)||160,area.scrollHeight+2)+'px';}
 dialog.addEventListener('input',event=>fitWritingArea(event.target));
 dialog.addEventListener('toggle',event=>{if(event.target.open)doc.defaultView.requestAnimationFrame(()=>event.target.querySelectorAll('textarea').forEach(fitWritingArea));},true);
 const trackingInputs=new Map();
 const liveMetadataLabels=[];
 if(liveSession){
  const metadata=doc.createElement('div');metadata.className='session-live-metadata';
  for(const [key,title]of [['chapter','Chapter'],['title','Section title']]){
   const label=doc.createElement('label'),input=doc.createElement('input');
   input.type='text';input.maxLength=100;label.textContent=title;label.append(input);
   trackingInputs.set(key,input);liveMetadataLabels.push(label);metadata.append(label);
  }
  const sectionLabel=doc.createElement('label'),heading=doc.createElement('input'),addSection=doc.createElement('button');
  sectionLabel.textContent='New notes section';
  heading.type='text';heading.maxLength=100;heading.addEventListener('input',event=>event.stopPropagation());sectionLabel.append(heading);
  addSection.type='button';addSection.className='button light small';addSection.textContent='Add section';
  const insertSection=()=>{
   const title=heading.value.trim();if(!title||!notesEditor?.isContentEditable)return;
   const section=doc.createElement('strong'),underline=doc.createElement('u');
   underline.textContent=title+':';section.append(underline);
   notesEditor.append(doc.createTextNode('\n\n'),section,doc.createTextNode('\n'));
   heading.value='';notesEditor.dispatchEvent(new doc.defaultView.Event('input',{bubbles:true}));
   notesEditor.focus();
   const range=doc.createRange();range.selectNodeContents(notesEditor);range.collapse(false);
   doc.defaultView.getSelection()?.removeAllRanges();doc.defaultView.getSelection()?.addRange(range);
  };
  addSection.onclick=insertSection;
  heading.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();insertSection();}});
  metadata.append(sectionLabel,addSection);
  sessionLabel.after(metadata);
 }

 const trackingValues=()=>Object.fromEntries([...trackingInputs].map(([key,input])=>[key,input.value]));
 function updateNotesRequired(){form.elements.notes.required=tasks.count()===0;}
 const tasks=actionPlan?{count:()=>0,signature:()=>'',read:async()=>[],answers:()=>false,reset(){},setBusy(){}}:createTaskPicker(doc,form,()=>{updateNotesRequired();requestSignature='';pdfSignature='';});
 if(!actionPlan){const writing=doc.createElement('section');writing.className='session-writing-area';const label=form.elements.notes.closest('label');label.before(writing);writing.append(label);const attachments=doc.createElement('details');attachments.className='session-inline-attachments';const summary=doc.createElement('summary');summary.textContent='Attach practice files';attachments.append(summary,form.querySelector('.notes-task-picker'));writing.append(attachments);}
 const welcome=null;let welcomeText=null;
 if(welcome){welcome.className='session-welcome';const legend=doc.createElement('legend');legend.textContent='Welcome to the session';welcomeText=doc.createElement('textarea');welcomeText.name='welcomePrompts';welcomeText.rows=6;welcomeText.maxLength=6000;welcomeText.setAttribute('aria-label','Welcome to the session prompts');welcome.append(legend,welcomeText);form.querySelector('textarea[name=notes]').closest('label').before(welcome);}
 const defaultWelcome='';
 let studentGreeting;
 if(!actionPlan){studentGreeting=doc.createElement('p');studentGreeting.className='session-student-greeting';dialog.querySelector('[data-notes-recipient]').before(studentGreeting);}
 const notesText=()=>{const written=(actionPlan?form.elements.notes.value.trim():composeSessionNotes(form.elements.notes.value,trackingValues()))||(tasks.count()?'Please complete the attached tasks and send your answers back.':'');return !actionPlan&&written?sessionStudentGreeting(client)+'\n\n'+written:written;};
 if(!actionPlan){download.remove();downloadPdf.textContent='Save as PDF';send.textContent='Send to client';const link=doc.createElement('link');link.rel='stylesheet';link.href=new URL('./client-actions.css?v=final-report-workflow-1',import.meta.url).href;doc.head.append(link);}
 function lock(){notesToolbar?.reset();generation++;client=null;busy=false;requestId=null;requestSignature='';drafts.clear();tasks.reset();pdfPromise=null;pdfSignature='';form.reset();status.textContent='';if(pageMode)dialog.hidden=true;else if(dialog.open)dialog.close();send.disabled=download.disabled=downloadPdf.disabled=false;}
 const closeLiveButton=doc.createElement('button');
 if(liveSession){
  send.hidden=true;send.disabled=true;
  closeLiveButton.type='button';closeLiveButton.className='button';closeLiveButton.textContent='Save and close';send.replaceWith(closeLiveButton);
 }
 if(pageMode)dialog.querySelector('.popup-close').hidden=true;
 dialog.querySelector('.popup-close').onclick=()=>{if(pageMode)doc.defaultView.location.href=returnUrl||'./#students-portal/teacher';else dialog.close();};function rememberDraft(){if(client)drafts.set(draftKey,{notes:form.elements.notes.value,richHtml:notesEditor?.innerHTML,sessionNumber:sessionNumber.value,tracking:trackingValues(),welcomeText:welcomeText?.value});updateNotesRequired();requestSignature='';pdfSignature='';}form.addEventListener('input',rememberDraft);
 let logoPromise;const loadLogo=()=>logoPromise||=(doc.defaultView.fetch(new URL(DOCUMENT_BRAND.logo,doc.baseURI||doc.defaultView.location.href)).then(response=>{if(!response.ok)throw new Error('Could not load the document logo.');return response.arrayBuffer();}).catch(error=>{logoPromise=null;throw error;}));
 let backgroundPromise;const loadBackground=()=>backgroundPromise||=(doc.defaultView.fetch(new URL('./document-templates/session-whiteboard.png?v=1',doc.baseURI)).then(r=>{if(!r.ok)throw Error('Could not load the document background. Please retry.');return r.arrayBuffer();}).catch(error=>{backgroundPromise=null;throw error;}));
 const word=async(target,notes)=>buildClientNotesWord(target,(welcomeText?.value.trim()?'Welcome to the session\n'+welcomeText.value.trim()+'\n\nSession notes\n':'')+notes,{title,logoBytes:await loadLogo(),backgroundBytes:await loadBackground()});
 download.onclick=async()=>{if(!client||!isUnlocked()||busy||!validateNotes())return;const current=generation,target=numberedTarget(client),notes=notesText();download.disabled=true;try{const bytes=await word(target,notes);if(current!==generation||!isUnlocked())return;const url=doc.defaultView.URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})),link=doc.createElement('a');link.href=url;link.download=studentDocumentFilename(target.name,title+(target.sessionNumber?' — Session '+target.sessionNumber:''),{level:target.level}).replace(/\.pdf$/,'.docx');doc.body.append(link);link.click();link.remove();doc.defaultView.setTimeout(()=>doc.defaultView.URL.revokeObjectURL(url),60000);status.textContent=title+' Word file downloaded.';}catch(error){if(current===generation)status.textContent=error.message;}finally{download.disabled=false;}};
 let assetsPromise=null,pdfPromise=null,pdfSignature='';
 const pdf=async(target,notes)=>{const signature=JSON.stringify([target,notes,notesEditor?.innerHTML,documentDate(),tasks.signature(),welcomeText?.value]);if(pdfPromise&&signature===pdfSignature)return pdfPromise;pdfSignature=signature;
 if(!assetsPromise)assetsPromise=Promise.all([doc.defaultView.fetch('./document-templates/DejaVuSans.ttf').then(response=>{if(!response.ok)throw new Error('Could not load the PDF font. Please retry.');return response.arrayBuffer();}),loadLogo(),doc.defaultView.fetch('./document-templates/DejaVuSans-Bold.ttf').then(response=>{if(!response.ok)throw new Error('Could not load the bold PDF font. Please retry.');return response.arrayBuffer();})]).catch(error=>{assetsPromise=null;throw error;});
 const pending=assetsPromise.then(async([font,logo,boldFont])=>buildClientNotesPdf(target,notes,{fontBytes:font,boldFontBytes:boldFont,richRuns:notesEditor?readNoteRuns(notesEditor):null,logoBytes:logo,title,backgroundBytes:await loadBackground(),taskAttachments:await tasks.read(),answerPages:tasks.answers(),writingSpace:tasks.writingSpace(),welcomeText:welcomeText?.value.trim()}));pdfPromise=pending;try{return await pending;}catch(error){if(pdfPromise===pending)pdfPromise=null;throw error;}};

 downloadPdf.onclick=async()=>{if(!client||!isUnlocked()||busy||!validateNotes())return;const current=generation,target=numberedTarget(client);busy=true;tasks.setBusy(true);if(welcome)welcome.disabled=true;send.disabled=download.disabled=downloadPdf.disabled=true;try{const bytes=await pdf(target,notesText());if(current!==generation||!isUnlocked())return;const url=doc.defaultView.URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})),link=doc.createElement('a');link.href=url;link.download=studentDocumentFilename(target.name,title+(target.sessionNumber?' — Session '+target.sessionNumber:''),{level:target.level});doc.body.append(link);link.click();link.remove();doc.defaultView.setTimeout(()=>doc.defaultView.URL.revokeObjectURL(url),60000);status.textContent=title+' PDF downloaded.';}catch(error){if(current===generation)status.textContent=error.message;}finally{if(current===generation){busy=false;tasks.setBusy(false);if(welcome)welcome.disabled=false;send.disabled=liveSession||linkedNotesSent;download.disabled=downloadPdf.disabled=false;}}};
 form.onsubmit=async event=>{event.preventDefault();if(liveSession||busy)return;if(!client||!isUnlocked()){status.textContent='Your instructor session has ended. Go back and sign in again.';return;}if(linkedNotesSent){status.textContent='Session notes have already been sent for this appointment.';return;}if(!validateNotes())return;if(!clientSheetConnected()){status.textContent='Connect your Clients sheet to email this '+title.toLowerCase()+'.';return;}const current=generation,target=numberedTarget(client),notes=notesText();if(!notes){status.textContent='Write your '+title.toLowerCase()+' first.';return;}busy=true;tasks.setBusy(true);if(welcome)welcome.disabled=true;send.disabled=download.disabled=downloadPdf.disabled=true;try{
  if(!await confirmClientEmail(doc,'Send '+title.toLowerCase()+(target.sessionNumber?' for session '+target.sessionNumber:'')+' to the client '+target.name+' ('+target.email+') as a PDF attachment'+(tasks.count()?' with '+tasks.count()+' task file(s)':'')+'?')||current!==generation||!isUnlocked())return;
  const signature=JSON.stringify([target.id,target.sessionNumber,notes,notesEditor?.innerHTML,tasks.signature(),welcomeText?.value]);if(signature!==requestSignature){requestId=sessionNotesRequestId(linkedSessionId)||doc.defaultView.crypto.randomUUID();requestSignature=signature;}
  status.textContent='Preparing '+title.toLowerCase()+' attachment…';const bytes=await pdf(target,notes);if(bytes.length>5500000)throw new Error('The completed PDF is too large to send. Use smaller task files.');if(current!==generation||!isUnlocked())return;let binary='';for(let offset=0;offset<bytes.length;offset+=32768)binary+=String.fromCharCode(...bytes.subarray(offset,offset+32768));
  status.textContent='Sending '+title.toLowerCase()+'…';const sessionId=linkedSessionId;const result=await sendSheetClientEmail(target.id,kind,{requestId,sessionId:sessionId||undefined,sessionNumber:target.sessionNumber,pdfBase64:doc.defaultView.btoa(binary)});if(result?.status==='sent'&&sessionId)rememberSessionNotesSent(doc.defaultView,target.id,sessionId);if(current===generation&&isUnlocked()){if(result?.status!=='sent')throw new Error('Delivery was not confirmed. Check your Sent mail before trying again.');linkedNotesSent=Boolean(sessionId);const sentMessage=title+' sent to '+target.name+'.';status.textContent=sentMessage;finishSentReport(doc.defaultView,result,returnUrl,{message:sentMessage});}
 }catch(error){if(current===generation)status.textContent=/Invalid email request|Invalid action|completed PDF/.test(error.message)?'Update UnifiedCode.gs and deploy a New version to activate '+title+' attachments.':error.message;}finally{if(current===generation){busy=false;tasks.setBusy(false);if(welcome)welcome.disabled=false;send.disabled=liveSession||linkedNotesSent;download.disabled=downloadPdf.disabled=false;}}};
 doc.addEventListener('portal-sign-out',lock);doc.defaultView.addEventListener('hashchange',()=>{if(!doc.defaultView.location.hash.startsWith('#students-portal'))lock();});
 return{lock,closeLiveButton,liveForm:form,liveStatus:status,
  setLiveCapabilities(enhanced){
   notesArea.maxLength=enhanced?20000:12000;
   for(const label of liveMetadataLabels)label.hidden=!enhanced;
  },
  liveSnapshot:()=>({notes:notesArea.value,rich:notesEditor?readNoteRuns(notesEditor):[],...trackingValues()}),
  open(target,{appointment=null,sessionNumbers=[],liveNote=null}={}){if(!isUnlocked())return;generation++;client={...target};
  linkedSessionId=actionPlan?'':appointment?.id||'';
  linkedNotesSent=Boolean(linkedSessionId&&sessionNotesSent(doc.defaultView,{id:linkedSessionId,clientId:target.id,notesSent:appointment?.notesSent}));
  const free=appointment?.program==='Free session',appointmentNumber=free?NaN:Number(appointment?.number);
  sessionLabel.hidden=actionPlan||free;sessionNumber.disabled=actionPlan||free;sessionNumber.required=!sessionNumber.disabled;
  const linkedNumber=Number.isInteger(appointmentNumber)&&appointmentNumber>=1&&appointmentNumber<=9999?appointmentNumber:null;
  draftKey=appointment?.id||linkedNumber?JSON.stringify([target.id,appointment?.id||linkedNumber]):target.id;
  const numbers=[...new Set(sessionNumbers.filter(number=>Number.isInteger(number)&&number>=1&&number<=9999))].sort((a,b)=>a-b);
  savedNumbers.replaceChildren(...numbers.map(number=>new doc.defaultView.Option(String(number),String(number))));
  sessionNumber.readOnly=linkedNumber!==null;if(studentGreeting)studentGreeting.textContent=sessionStudentGreeting(client);refreshScreenQuote();busy=false;requestId=null;requestSignature='';tasks.reset();tasks.setBusy(false);if(welcome)welcome.disabled=false;const draft=drafts.get(draftKey);sessionNumber.value=String(linkedNumber??draft?.sessionNumber??'');if(welcomeText)welcomeText.value=draft?.welcomeText??defaultWelcome;for(const [key,input]of trackingInputs)input.value=liveNote?.[key]||draft?.tracking?.[key]||'';form.elements.notes.value=(liveNote?.notes||(draft?composeSessionNotes(draft.notes,draft.tracking):''))||(actionPlan?'Goals\n\nPractice activities\n\nWeekly schedule\n\nProgress check and next review\n':SESSION_NOTES_TEMPLATE);updateNotesRequired();dialog.querySelector('[data-notes-recipient]').textContent=target.name+' · '+target.email+(free?' · Free session':'');status.textContent='';if(notesEditor){notesArea.hidden=false;notesEditor.hidden=true;renderNoteHeadings();if(liveNote?.rich)renderLiveRuns(liveNote.rich);else if(draft?.richHtml)notesEditor.innerHTML=draft.richHtml;notesToolbar.reset();}send.disabled=liveSession||linkedNotesSent;download.disabled=downloadPdf.disabled=false;if(linkedNotesSent&&!liveSession)status.textContent='Session notes have already been sent for this appointment.';if(pageMode)dialog.hidden=false;else dialog.showModal();doc.defaultView.requestAnimationFrame(()=>{dialog.querySelectorAll('textarea').forEach(fitWritingArea);showNotesEditor();});form.elements.notes.focus();}};
}
