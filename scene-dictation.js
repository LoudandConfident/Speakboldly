import {compareDictation} from './daily-dictation.js?v=learning-activities-1';
import {friendsSceneRotation} from './scene-dictation-scenes.js?v=portal-cycle-1';
import {cycleDate} from './portal-content-cycle.js';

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
  style.href=new URL('./scene-dictation.css?v=portal-cycle-1',import.meta.url).href;
  style.dataset.sceneDictationStyle='';
  doc.head.append(style);
 }

 const root=el('section',null,'scene-dictation');
 root.setAttribute('aria-label','Series listening activities');
 const schedule=el('p',null,'scene-dictation-schedule');
 const controls=el('div',null,'scene-dictation-controls');
 const seriesLabel=el('label','Choose a series');
 const series=el('select');
 series.append(new win.Option('Friends','friends'),new win.Option('Brooklyn Nine-Nine','brooklyn'));
 seriesLabel.append(series);
 const sceneLabel=el('label','Choose a scene');
 const sceneSelect=el('select');
 sceneLabel.append(sceneSelect);
 const scenePrompt=el('p',null,'scene-dictation-prompt');
 const openScene=el('a','Open official clip','button small');
 openScene.target='_blank';
 openScene.rel='noopener noreferrer';
 controls.append(seriesLabel,sceneLabel,openScene);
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
 root.append(schedule,controls,scenePrompt,exercise);

 let playlist;
 const selected=()=>playlist?.scenes[sceneSelect.selectedIndex];
 function stop(){
  exercise.hidden=true;
  exercise.reset();
  referenceTools.open=false;
  feedback.replaceChildren();
 }
 function updateChoice(){
  stop();
  const hasClips=series.value==='friends';
  sceneLabel.hidden=openScene.hidden=!hasClips;
  if(!hasClips){
   scenePrompt.textContent='Brooklyn Nine-Nine clips are pending classroom and caption review.';
   openScene.removeAttribute('href');
   return;
  }
  const scene=selected();
  scenePrompt.textContent=scene.prompt+' Turn on English CC in the official player when available.';
  openScene.href='https://www.youtube.com/watch?v='+scene.videoId+'&cc_lang_pref=en&cc_load_policy=1';
 }
 function refresh(){
  const next=friendsSceneRotation(new win.Date());
  if(next.period!==playlist?.period){
   playlist=next;
   sceneSelect.replaceChildren(...playlist.scenes.map(scene=>new win.Option(scene.title,scene.videoId)));
   updateChoice();
  }
  schedule.textContent='Four scene choices · New set on Mondays. Next set '+cycleDate(playlist.nextDate)+'.';
 }
 series.onchange=sceneSelect.onchange=updateChoice;
 openScene.addEventListener('click',()=>{
  refresh();
  exercise.hidden=false;
 });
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
