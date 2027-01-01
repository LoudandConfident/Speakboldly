import {examSubmissionLabel} from './exam-report-delivery.js';
import {sheetLibraryRequest} from './client-sheet.js?v=shared-sheet-connection-1';
import {openExamFinalReport} from './exam-final-workflow.js?v=report-privacy-1';

export async function openExamination(doc, client, attemptId, submissionList=null,{returnUrl=null}={}) {
 const win=doc.defaultView;
 const make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
 const root=make('main');root.className='exam-final-report';
 const chooser=make('select'),label=make('label','Written submission'),status=make('p');
 const written=make('section');status.setAttribute('role','status');
 label.append(chooser);
 root.append(make('h1','Final report'),make('p',client.name),label,status,written);
 doc.body.append(root);
 const {attempts,waiting}=submissionList??await sheetLibraryRequest('examFinalList',{clientId:client.id});
 if(!attempts.length){
  label.hidden=true;
  status.textContent=waiting?'The written submission is saved. Final report opens after the submission email is sent.':'No submitted written exam matches this client’s registered email.';
  return;
 }
 for(const attempt of attempts){
  const date=examSubmissionLabel(attempt.submittedAt);
  chooser.append(new win.Option(attempt.exam+' · '+date,attempt.id));
 }
 if(attemptId){
  if(!attempts.some(item=>item.id===attemptId))throw Error('The linked submission is unavailable or its email has not been sent.');
  chooser.value=attemptId;
 }
 async function choose(){
  status.textContent='Opening report…';chooser.disabled=true;
  try{
   const {draft}=await sheetLibraryRequest('examFinalDraft',{clientId:client.id,attemptId:chooser.value});
   if(!draft)throw Error('The selected written submission could not be loaded.');
   written.replaceChildren();
   const selected=attempts.find(item=>item.id===chooser.value);
   const report={...draft,exam:draft.exam||selected?.exam,submittedAt:draft.submittedAt||selected?.submittedAt};
   openExamFinalReport(doc,client,report,{host:written,returnUrl,openOral:()=>showOral(doc,client,report)});
   status.textContent='';
  }catch(error){status.textContent=error.message;written.replaceChildren();}
  finally{chooser.disabled=false;}
 }
 chooser.onchange=async()=>{
  if(written.querySelector('[data-unsaved="true"]')&&!win.confirm('Discard the unsaved changes to this report?')){
   chooser.value=written.dataset.attempt;return;
  }
  await choose();
  written.dataset.attempt=chooser.value;
 };
 await choose();
 written.dataset.attempt=chooser.value;
}

function showOral(doc,client,draft){
 const make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
 const dialog=make('dialog');dialog.className='examination-oral';
 const title=make('h2','Oral exam · Level '+draft.level);title.id='exam-oral-title';
 dialog.setAttribute('aria-labelledby',title.id);
 const status=make('p','Opening the oral prompts…');status.setAttribute('role','status');
 const controls=make('div');controls.className='exam-final-actions';
 const close=make('button','Back to final report');close.type='button';close.onclick=()=>dialog.close();
 controls.append(close);dialog.append(title,controls,status);
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 doc.body.append(dialog);dialog.showModal();close.focus();
 void sheetLibraryRequest('examOralPrompts',{clientId:client.id,attemptId:draft.attemptId}).then(({template})=>{
  status.textContent='';
  for(const [index,section] of template.sections.entries()){
   const task=make('details');task.open=index===0;
   task.append(make('summary',section.title+(section.marks?' · '+section.marks+'/10':'')),make('p',section.learnerPrompt));
   const prompts=make('ul');
   for(const step of section.steps||[])prompts.append(make('li',step));
   if(prompts.children.length)task.append(prompts);
   if(section.coachInstructions)task.append(make('p',section.coachInstructions));
   if(section.passage)task.append(make('h3','Read aloud'),make('p',section.passage));
   for(const cue of [...(section.coachBrief||[]),...(section.followUps||[])])task.append(make('p',cue));
   dialog.append(task);
  }
 }).catch(error=>{status.textContent=error.message;});
}
