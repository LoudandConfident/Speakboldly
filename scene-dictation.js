import {compareDictation} from './daily-dictation.js?v=learning-activities-1';
import {friendsSceneRotation} from './scene-dictation-scenes.js?v=biweekly-1';

export function createSceneDictation(doc){
 const win=doc.defaultView;
 const el=(tag,text,className)=>{
  const node=doc.createElement(tag);
  if(text)node.textContent=text;
  if(className)node.className=className;
  return node;
 };
 if(!doc.querySelector('[data-scene-dictation-style]')){
  const style=el('link');
  style.rel='stylesheet';
  style.href=new URL('./scene-dictation.css?v=biweekly-1',import.meta.url).href;
  style.dataset.sceneDictationStyle='';
  doc.head.append(style);
 }

 const root=el('section',null,'scene-dictation');
 root.setAttribute('aria-label','Friends listening activity');
 const schedule=el('p',null,'scene-dictation-schedule');
 const controls=el('div',null,'scene-dictation-controls');
 const sceneLabel=el('label','Choose a scene');
 const sceneSelect=el('select');
 sceneLabel.append(sceneSelect);
 const scenePrompt=el('p',null,'scene-dictation-prompt');
 const openScene=el('button','Load scene','button small');
 openScene.type='button';
 controls.append(sceneLabel,openScene);
 const player=el('div',null,'scene-dictation-player');
 const exercise=el('form',null,'scene-dictation-exercise');
 const answerLabel=el('label','Type one line you hear'),answer=el('textarea');
 answer.rows=3;
 answer.maxLength=600;
 answer.required=true;
 answer.spellcheck=false;
 answerLabel.append(answer);
 const referenceTools=el('details',null,'scene-dictation-reference');
 const referenceLabel=el('label','Paste the matching line from the captions'),reference=el('textarea');
 reference.rows=2;
 reference.maxLength=600;
 referenceLabel.append(reference);
 referenceTools.append(el('summary','Add captions to check your answer'),referenceLabel);
 const check=el('button','Check my line','button light small');
 check.type='submit';
 const feedback=el('div',null,'scene-dictation-feedback');
 feedback.setAttribute('role','status');
 exercise.append(answerLabel,referenceTools,check,feedback);
 root.append(schedule,controls,scenePrompt,player,exercise);

 let playlist;
 const selected=()=>playlist.scenes[sceneSelect.selectedIndex];
 function stop(){
  player.replaceChildren();
  player.hidden=exercise.hidden=true;
  exercise.reset();
  referenceTools.open=false;
  feedback.replaceChildren();
 }
 function refresh(){
  const next=friendsSceneRotation(new win.Date());
  if(next.period===playlist?.period)return;
  stop();
  playlist=next;
  sceneSelect.replaceChildren(...playlist.scenes.map(scene=>new win.Option(scene.title,scene.videoId)));
  schedule.textContent='New scenes every two weeks. Next change: '+new Intl.DateTimeFormat('en-GB',{
   day:'numeric',month:'long',timeZone:'UTC'
  }).format(playlist.nextDate)+'.';
  scenePrompt.textContent=selected().prompt;
 }
 sceneSelect.onchange=()=>{
  stop();
  scenePrompt.textContent=selected().prompt;
 };
 openScene.onclick=()=>{
  refresh();
  const scene=selected();
  stop();
  const frame=el('iframe');
  frame.src='https://www.youtube-nocookie.com/embed/'+scene.videoId+'?rel=0&playsinline=1';
  frame.title=scene.title+' · '+scene.publisher;
  frame.referrerPolicy='strict-origin-when-cross-origin';
  frame.allow='encrypted-media; picture-in-picture; fullscreen';
  frame.allowFullscreen=true;
  player.append(frame);
  player.hidden=exercise.hidden=false;
 };
 answer.oninput=reference.oninput=()=>feedback.replaceChildren();
 exercise.onsubmit=event=>{
  event.preventDefault();
  feedback.replaceChildren();
  if(!reference.value.trim()){
   referenceTools.open=true;
   feedback.textContent='Add the matching caption line to compare your answer.';
   reference.focus();
   return;
  }
  const report=compareDictation(answer.value,reference.value);
  feedback.append(el('p',report.correct?'Your line matches the captions.':'Compare your line with the captions.'));
  if(report.issues.length){
   const list=el('ul');
   for(const issue of report.issues)list.append(el('li',issue.text));
   feedback.append(list);
  }
 };
 refresh();
 return {root,stop,refresh};
}
