import {createHubClipSync} from './hub-clip-sync.js';
import {trackHubNative,trackHubYouTube} from './hub-video-resume.js';
import {compareDictation} from './daily-dictation.js?v=learning-activities-1';
import {SERIES,SCENES_PER_SERIES,seriesSceneRotation} from './scene-dictation-scenes.js?v=friends-january-1';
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
  style.href=new URL('./scene-dictation.css?v=fortnight-2',import.meta.url).href;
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
 const watchOnYouTube=el('a','Open on YouTube','button light small');
 watchOnYouTube.target='_blank';
 watchOnYouTube.rel='noopener noreferrer';
 watchOnYouTube.hidden=true;
 const practice=el('ol',null,'scene-dictation-tips');
 for(const tip of ['Listen once for the main idea.','Turn on CC if available. Pause after one line and read it aloud.','Play the line again. Try saying it at the same speed and stress the same words.']){
  practice.append(el('li',tip));
 }
 const practiceGuide=el('aside',null,'scene-dictation-practice');
 practiceGuide.setAttribute('aria-label','Listening and pronunciation tips');
 practiceGuide.append(el('h4','Try it aloud'),practice);
 practiceGuide.hidden=true;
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
 root.append(feature,schedule,controls,scenePrompt,player,playerStatus,watchOnYouTube,practiceGuide,exercise);

 let rotation,media,stopResume,openRequest=0;
 function stop(){
  openRequest++;
  stopResume?.();stopResume=null;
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
  practiceGuide.hidden=true;
  exercise.hidden=true;
  exercise.reset();
  referenceTools.open=false;
  feedback.replaceChildren();
 }
 function updateSelectedScene(){
  const scenes=rotation.playlists[series.value]||[];
  const scene=scenes[sceneSelect.selectedIndex];
  watchOnYouTube.hidden=!scene?.videoId;
  if(scene?.videoId){
   const watchUrl=new URL('https://www.youtube.com/watch');
   watchUrl.searchParams.set('v',scene.videoId);
   if(scene.startSeconds!==undefined)watchUrl.searchParams.set('t',String(scene.startSeconds));
   watchOnYouTube.href=watchUrl.href;
  }else watchOnYouTube.removeAttribute('href');
  if(!series.value){
   scenePrompt.textContent='Choose a series to see its scenes.';
  }else if(!scene){
   scenePrompt.textContent='Clips for '+SERIES[series.value]+' are pending review.';
  }else{
   const count=scenes.length<SCENES_PER_SERIES?scenes.length+' of '+SCENES_PER_SERIES+' scenes available. ':'';
   scenePrompt.textContent=count+scene.prompt;
  }
 }
 function showChoices(){
  stop();
  const scenes=rotation.playlists[series.value]||[];
  sceneSelect.replaceChildren(...scenes.map((scene,index)=>new win.Option(scene.title,index)));
  sceneLabel.hidden=openScene.hidden=!scenes.length;
  updateSelectedScene();
 }
 function refresh(){
  const next=getRotation(new win.Date());
  const setChanged=rotation?.period!==next.period;
  rotation=next;
  if(setChanged)showChoices();
  feature.hidden=!rotation.featured;
  feature.textContent=rotation.featured?'Featured this month · '+SERIES[rotation.featured]:'';
  const available=Object.values(rotation.playlists).reduce((total,scenes)=>total+scenes.length,0);
  const capacity=Object.keys(SERIES).length*SCENES_PER_SERIES;
  const nextDate=rotation.nextSet||rotation.nextMonth;
  const dateLabel=rotation.nextSet?'Next scene set':'Next featured series';
  schedule.textContent=[
   available===capacity?capacity+' scenes this month':available+' of '+capacity+' scenes available this month',
   nextDate?dateLabel+' · '+cycleDate(nextDate)+' (Cairo time)':'New scene sets are pending clip review.'
  ].join(' · ');
 }
 series.onchange=showChoices;
 sceneSelect.onchange=()=>{
  stop();
  updateSelectedScene();
 };
 openScene.onclick=async()=>{
  refresh();
  const scene=rotation.playlists[series.value]?.[sceneSelect.selectedIndex];
  if(!scene)return;
  stop();
  const request=openRequest;
  let clipId=scene.videoId||'scene:'+scene.video.split('/').pop().replace('.',':');
  const ranged=scene.endSeconds!==undefined;
  if(ranged)clipId+=':'+scene.startSeconds+':'+scene.endSeconds;
  let syncError='';
  const resume=createHubClipSync(doc,clipId,{onSyncError:message=>{
   if(request!==openRequest)return;
   syncError=message;
   playerStatus.textContent=message;
  }});
  if(resume){
   playerStatus.textContent='Checking your saved place…';
   await resume.load();
   if(request!==openRequest||!root.isConnected)return;
  }
  if(scene.videoId){
   const frame=el('iframe');
   const source=new URL('https://www.youtube-nocookie.com/embed/'+scene.videoId);
   source.search=new URLSearchParams({playsinline:'1',cc_lang_pref:'en',cc_load_policy:'1',rel:'0'}).toString();
   const savedTime=resume?.read(clipId)||0;
   const startTime=scene.startSeconds??0;
   const at=ranged
    ? (savedTime>startTime&&savedTime<scene.endSeconds-3?savedTime:0)
    : savedTime;
   if(resume){
    source.searchParams.set('enablejsapi','1');
    source.searchParams.set('origin',win.location.origin);
   }
   if(ranged)source.searchParams.set('end',String(scene.endSeconds));
   if(ranged||at)source.searchParams.set('start',String(at||startTime));
   frame.title=scene.title+(scene.publisher?' · '+scene.publisher:'');
   frame.referrerPolicy='strict-origin-when-cross-origin';
   frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation');
   frame.allowFullscreen=true;
   frame.src=source.href;
   player.append(frame);
   if(resume)stopResume=trackHubYouTube(win,frame,resume,clipId);
   playerStatus.textContent=syncError||(at?'Pick up where you left off at '+Math.floor(at/60)+':'+String(at%60).padStart(2,'0')+'. Tap Play.':
    'Tap Play in the player. If English captions are available, tap CC.');
   practiceGuide.hidden=false;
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
   practiceGuide.hidden=false;
   playerStatus.textContent=syncError;
   exercise.hidden=false;
  },{once:true});
  captions.addEventListener('error',fail,{once:true});
  video.addEventListener('error',fail,{once:true});
  media=video;
  if(resume)stopResume=trackHubNative(win,video,resume,clipId);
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
