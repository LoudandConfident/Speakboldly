import {createStudioRecorder} from '../studio-activity-tools.js?v=chapter-practice-1';

const gapPattern=/\{([^{}]+)\}/;

export function methodPracticePages(chapter,activity){
 const practice=chapter.practice;
 if(!practice)return [];
 const track=chapter.tracks.find(entry=>entry.id===practice.trackId);
 if(activity)return [
  {key:'edit',title:'Complete and correct',practice},
  {key:'writing',title:'Writing workshop',practice},
  {key:'voice',title:'Voice memo',practice}
 ];
 return [
  {key:'reading',title:'Read and answer',practice},
  {key:'dialogue',title:'Listen and complete the dialogue',practice,track},
  {key:'match',title:'Match the words to their meanings',practice}
 ];
}

function complete(line,model){
 const answer=line.match(gapPattern)[1];
 return {prompt:line.replace(gapPattern,'_____'),answer:[answer],model};
}

export function renderMethodPractice(doc,body,page,chapter,band,tools){
 const {el,button,fold,worksheet,listeningTask,dialogueText,register}=tools;
 const {practice}=page;
 const form=tasks=>worksheet(body,tasks);
 if(page.key==='reading'){
  const passage=el('div',null,'method-practice-passage');
  passage.append(el('p',practice.reading));
  const questions=[practice,practice.more].filter(Boolean);
  body.append(passage,form(questions.map(({question,answer})=>({
   prompt:question,rows:2,
   model:'Check that your answer includes this detail: '+answer+'.'
  }))));
  return;
 }
 if(page.key==='dialogue'){
  const [opening,reply]=practice.dialogue;
  body.append(dialogueText(['Speaker A: '+opening,'Speaker B: '+reply.replace(gapPattern,'_____')]));
  if(page.track)body.append(listeningTask(body,page.track,'Chapter dialogue'));
  body.append(form([complete(reply,'Say the complete reply aloud after checking.')]));
  return;
 }
 if(page.key==='match'){
  const words=chapter.words.slice(0,3);
  const choices=words.map(({term})=>term).sort((a,b)=>a.localeCompare(b));
  body.append(form(words.map(({term,definition})=>({
   prompt:definition,answer:[term],options:choices,model:'Use “'+term+'” in your own sentence about this chapter.'
  }))));
  return;
 }
 if(page.key==='edit'){
  const [mistake,correction]=practice.edit;
  body.append(fold('Complete the sentence',form([complete(practice.complete,'Read the finished sentence as a complete thought.')])),
   fold('Correct the mistake',form([{prompt:mistake,answer:[correction],model:'Compare the changed words with the original sentence.'}])));
  if(practice.more){
   const choice=complete(practice.more.choice,'Read the completed sentence aloud.');
   choice.options=[...practice.more.distractors];
   choice.options.splice(chapter.number%3,0,choice.answer[0]);
   body.append(fold('Choose the best answer',form([choice])));
  }
  for(const group of body.querySelectorAll('details'))group.open=true;
  return;
 }
 if(page.key==='writing'){
  const level=band.charAt(0);
  const length={A:'3–5 sentences',B:'60–90 words',C:'100–140 words'}[level]||'a short paragraph';
  body.append(el('p','Write a message that changes one detail in this situation.'),el('p',practice.complete.replace(gapPattern,'$1'),'method-practice-passage'),
   form([{prompt:'Write '+length+'. Explain the change, give a reason, and say what should happen next.',
    model:'Check your purpose, the reason for the change, and the next step.'}]));
  return;
 }
 const win=doc.defaultView;
 const seconds=band.startsWith('A')?30:60;
 body.append(el('p','Your coach has just asked:'),dialogueText(['Coach: '+practice.dialogue[0]]),
  el('p','Record up to '+seconds+' seconds. Answer in your own words, add one detail, and ask a follow-up question.'));
 const recorderPanel=fold('Record or share your voice memo');
 recorderPanel.classList.add('method-memo-panel');
 body.append(recorderPanel);
 let recorder,file;
 const status=el('p',null,'method-answer-feedback');
 status.setAttribute('role','status');
 const share=button('Share voice memo',async()=>{
  if(!file)return;
  try{await win.navigator.share({files:[file],title:'Speak Boldly · Chapter '+chapter.number});}
  catch(error){if(error.name!=='AbortError')status.textContent='Sharing was unavailable. Save the memo to attach it to a message.';}
 });
 const save=button('Save my recording',()=>{
  if(!file)return;
  const href=win.URL.createObjectURL(file);
  const link=el('a');
  link.download=file.name;
  link.href=href;
  recorderPanel.append(link);
  link.click();
  link.remove();
  win.setTimeout(()=>win.URL.revokeObjectURL(href),30000);
 });
 const actions=el('div',null,'method-memo-actions');
 actions.hidden=true;
 actions.append(share,save);
 function clearMemo(){
  file=null;
  actions.hidden=true;
  status.textContent='';
 }
 function stop(){
  clearMemo();
  recorder?.stop();
 }
 recorderPanel.addEventListener('toggle',()=>{
  if(!recorderPanel.open){stop();return;}
  if(recorder)return;
  recorder=createStudioRecorder(doc,{
   duration:seconds,labels:['Voice memo'],beforeRecord:clearMemo,
   onRecord(index,blob){
    const extension=blob.type.includes('mp4')?'m4a':blob.type.includes('ogg')?'ogg':'webm';
    file=new win.File([blob],'Speak Boldly - Chapter '+chapter.number+' voice memo.'+extension,{type:blob.type});
    share.hidden=!win.navigator.canShare?.({files:[file]});
    actions.hidden=false;
    status.textContent='Play it back before sharing with your coach.';
   }
  });
  recorderPanel.append(recorder.root,actions,status);
 });
 register(body,stop);
}
