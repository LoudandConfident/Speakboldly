import {compareDictation} from './daily-dictation.js?v=learning-activities-1';
import {SERIES,seriesSceneRotation} from './scene-dictation-scenes.js?v=friends-embedded-1';
import {cycleDate} from './portal-content-cycle.js';

export function createSceneDictation(doc,{getRotation=seriesSceneRotation}={}){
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
  style.href=new URL('./scene-dictation.css?v=friends-embedded-1',import.meta.url).href;
  style.dataset.sceneDictationStyle='';
  doc.head.append(style);
 }

 const root=el('section',null,'scene-dictation');
 root.setAttribute('aria-label','Series listening activities');
 const feature=el('p',null,'portal-content-cadence');
 const schedule=el('p',null,'scene-dictation-schedule');
 const controls=el('div',null,'scene-dictation-controls');
 const seriesLabel=el('label','Choose a series');
 const series=el('select');
 series.append(new win.Option('Select a series',''));
 for(const [id,title] of Object.entries(SERIES))series.append(new win.Option(title,id));
 seriesLabel.append(series);
 const sceneLabel=el('label','Choose a scene');
 const sceneSelect=el('select');
 sceneLabel.append(sceneSelect);
 const scenePrompt=el('p',null,'scene-dictation-prompt');
 const openScene=el('button','Open scene','button small');
 openScene.type='button';
 controls.append(seriesLabel,sceneLabel,openScene);
 const player=el('div',null,'scene-dictation-player');
 const playerStatus=el('p',null,'scene-dictation-status');
 playerStatus.setAttribute('role','status');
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
 root.append(feature,schedule,controls,scenePrompt,player,playerStatus,exercise);

 let rotation,media;
 function stop(){
  if(media){
   const previous=media;
   media=null;
   previous.pause();
   previous.removeAttribute('src');
   previous.replaceChildren();
   previous.load();
  }
  player.replaceChildren();
  playerStatus.textContent='';
  exercise.hidden=true;
  exercise.reset();
  referenceTools.open=false;
  feedback.replaceChildren();
 }
 function showChoices(){
  stop();
  const scenes=rotation.playlists[series.value]||[];
  sceneSelect.replaceChildren(...scenes.map((scene,index)=>new win.Option(scene.title,index)));
  sceneLabel.hidden=openScene.hidden=!scenes.length;
  scenePrompt.textContent=series.value?(scenes[0]?.prompt||'Captioned clips for '+SERIES[series.value]+' will appear once the media is ready.'):'Choose a series to see its scenes.';
 }
 function refresh(){
  const next=getRotation(new win.Date());
  const setChanged=rotation?.period!==next.period;
  rotation=next;
  if(setChanged)showChoices();
  feature.hidden=!rotation.featured;
  feature.textContent=rotation.featured?'Featured this month · '+SERIES[rotation.featured]:'';
  const dates=[];
  if(rotation.nextSet)dates.push('Next scenes '+cycleDate(rotation.nextSet));
  if(rotation.nextMonth)dates.push('Next featured series '+cycleDate(rotation.nextMonth));
  schedule.textContent=dates.length?[...dates,'Cairo time'].join(' · '):'';
 }
 series.onchange=showChoices;
 sceneSelect.onchange=()=>{
  stop();
  scenePrompt.textContent=rotation.playlists[series.value]?.[sceneSelect.selectedIndex]?.prompt||'';
 };
 openScene.onclick=()=>{
  refresh();
  const scene=rotation.playlists[series.value]?.[sceneSelect.selectedIndex];
  if(!scene)return;
  stop();
  if(scene.videoId){
   const frame=el('iframe');
   const source=new URL('https://www.youtube-nocookie.com/embed/'+scene.videoId);
   source.search=new URLSearchParams({playsinline:'1',cc_lang_pref:'en',cc_load_policy:'1',rel:'0'}).toString();
   frame.title=scene.title+(scene.publisher?' · '+scene.publisher:'');
   frame.referrerPolicy='strict-origin-when-cross-origin';
   frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation');
   frame.allowFullscreen=true;
   frame.src=source.href;
   player.append(frame);
   playerStatus.textContent='If English captions are available, use CC in the player.';
   exercise.hidden=false;
   return;
  }
  const video=el('video');
  video.controls=true;
  video.playsInline=true;
  video.preload='metadata';
  video.hidden=true;
  video.setAttribute('aria-label',scene.title);
  const captions=el('track');
  captions.kind='captions';
  captions.srclang='en';
  captions.label='English';
  captions.default=true;
  function fail(){
   if(media!==video)return;
   stop();
   playerStatus.textContent='This video or its English captions could not load. Try another scene.';
  }
  captions.addEventListener('load',()=>{
   if(media!==video)return;
   if(!captions.track.cues?.length){fail();return;}
   video.hidden=false;
   playerStatus.textContent='';
   exercise.hidden=false;
  },{once:true});
  captions.addEventListener('error',fail,{once:true});
  video.addEventListener('error',fail,{once:true});
  media=video;
  video.append(captions);
  player.append(video);
  playerStatus.textContent='Loading scene with English captions…';
  video.src=new URL(scene.video,import.meta.url).href;
  captions.src=new URL(scene.captions,import.meta.url).href;
  captions.track.mode='showing';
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
