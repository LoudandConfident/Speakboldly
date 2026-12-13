import {compareDictation} from './daily-dictation.js?v=learning-activities-1';
import {dictationScenes} from './scene-dictation-scenes.js';

export function youtubeClipId(value){
 try{
  const url=new URL(value.trim());
  if(url.protocol!=='https:')return null;
  const host=url.hostname;
  const parts=url.pathname.split('/').filter(Boolean);
  const id=host==='youtu.be'&&parts.length===1?parts[0]:
   ['youtube.com','www.youtube.com','m.youtube.com'].includes(host)?
    url.pathname==='/watch'?url.searchParams.get('v'):
    ['shorts','embed'].includes(parts[0])&&parts.length===2?parts[1]:null:null;
  return /^[A-Za-z0-9_-]{11}$/.test(id||'')?id:null;
 }catch{return null;}
}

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
  style.href=new URL('./scene-dictation.css?v=video-scenes-1',import.meta.url).href;
  style.dataset.sceneDictationStyle='';
  doc.head.append(style);
 }

 const root=el('details',null,'scene-dictation');
 const sample=el('details',null,'scene-dictation-mode');
 const sceneLabel=el('label','Choose a scene');
 const sceneSelect=el('select');
 dictationScenes.forEach(({title},index)=>sceneSelect.append(new win.Option(title,String(index))));
 sceneLabel.append(sceneSelect);
 const sceneVideo=el('video',null,'scene-dictation-clip');
 sceneVideo.controls=true;
 sceneVideo.preload='metadata';
 sceneVideo.playsInline=true;
 const sceneForm=el('form',null,'scene-dictation-exercise');
 const sceneAnswerLabel=el('label','Type the line you hear');
 const sceneAnswer=el('textarea');
 sceneAnswer.rows=3;
 sceneAnswer.maxLength=600;
 sceneAnswer.required=true;
 sceneAnswer.spellcheck=false;
 sceneAnswerLabel.append(sceneAnswer);
 const sceneCheck=el('button','Check my answer','button light small');
 sceneCheck.type='submit';
 const sceneFeedback=el('div');
 sceneFeedback.setAttribute('role','status');
 const lineNav=el('div',null,'scene-dictation-line-nav');
 const previous=el('button','Previous line','button light small');
 const next=el('button','Next line','button light small');
 previous.type=next.type='button';
 const replay=el('button','Replay this line','button light small');
 replay.type='button';
 const position=el('span');
 position.setAttribute('role','status');
 lineNav.append(previous,position,next,replay);
 sceneForm.append(sceneAnswerLabel,sceneCheck,sceneFeedback);
 sample.append(el('summary','Ready-to-play scenes'),
  el('p','Choose a scene, watch one line at a time, and type what you hear. Replay the clip whenever you need to. The animated dialogue uses synthetic voices.'),
  sceneLabel,lineNav,sceneVideo,sceneForm);
 let line=0;
 const selectedScene=()=>dictationScenes[Number(sceneSelect.value)];
 function showLine(){
  const scene=selectedScene();
  sceneVideo.pause();
  sceneVideo.src=new URL('./video/scene-dictation/'+scene.slug+'-'+(line+1)+'.mp4',import.meta.url).href;
  sceneVideo.setAttribute('aria-label',scene.title+', line '+(line+1));
  position.textContent='Line '+(line+1)+' of '+scene.lines.length;
  previous.disabled=line===0;
  next.disabled=line===scene.lines.length-1;
  sceneForm.reset();
  sceneFeedback.replaceChildren();
 }
 sceneVideo.addEventListener('error',()=>{sceneFeedback.textContent='The clip could not load. Try reopening the scene.';});
 sceneSelect.onchange=()=>{line=0;showLine();};
 previous.onclick=()=>{line--;showLine();};
 next.onclick=()=>{line++;showLine();};
 replay.onclick=async()=>{
  sceneVideo.currentTime=0;
  try{await sceneVideo.play();}
  catch(error){if(error.name!=='AbortError')sceneFeedback.textContent='The clip could not play. Try using the video controls.';}
 };

 sceneAnswer.oninput=()=>sceneFeedback.replaceChildren();
 sceneForm.onsubmit=event=>{
  event.preventDefault();
  const transcript=selectedScene().lines[line];
  reportAnswer(sceneAnswer.value,transcript,sceneFeedback,'the scene');
  const reveal=el('details');
  reveal.append(el('summary','Read the transcript'),el('p',transcript));
  sceneFeedback.append(reveal);
 };
 sample.addEventListener('toggle',()=>{
  if(!sample.open){sceneVideo.pause();return;}
  custom.open=false;
  if(!sceneVideo.hasAttribute('src'))showLine();
 });

 const custom=el('details',null,'scene-dictation-mode');
 const source=el('form',null,'scene-dictation-source');
 const urlLabel=el('label','YouTube video link');
 const url=el('input');
 url.type='url';
 url.required=true;
 url.inputMode='url';
 urlLabel.append(url);
 const load=el('button','Load video','button light small');
 load.type='submit';
 source.append(urlLabel,load);

 const fileLabel=el('label','Or choose a video from this device');
 const file=el('input');
 file.type='file';
 file.accept='video/*,.mp4,.webm,.mov';
 fileLabel.append(file);
 const player=el('div',null,'scene-dictation-player');
 player.hidden=true;
 const sourceStatus=el('p');
 sourceStatus.setAttribute('role','status');

 const exercise=el('form',null,'scene-dictation-exercise');
 exercise.hidden=true;
 const answerLabel=el('label','Type one line you hear');
 const answer=el('textarea');
 answer.rows=3;
 answer.maxLength=600;
 answer.required=true;
 answer.spellcheck=false;
 answerLabel.append(answer);
 const referenceTools=el('details',null,'scene-dictation-reference');
 const referenceLabel=el('label','Paste the matching line from the captions');
 const reference=el('textarea');
 reference.rows=2;
 reference.maxLength=600;
 referenceLabel.append(reference);
 referenceTools.append(el('summary','Add captions to check your answer'),referenceLabel);
 referenceTools.addEventListener('toggle',()=>{
  if(referenceTools.open){player.querySelector('video')?.pause();reference.focus();}
 });
 const check=el('button','Check my line','button light small');
 check.type='submit';
 const feedback=el('div',null,'scene-dictation-feedback');
 feedback.setAttribute('role','status');
 exercise.append(answerLabel,referenceTools,check,feedback);
 custom.append(el('summary','Use your own clip'),
  el('p','Load a YouTube video or choose a clip from this device. Replay a short line, type it, then compare it with the captions. Files stay on this device.'),
  source,fileLabel,sourceStatus,player,exercise);
 root.append(el('summary','Scene dictation'),el('p','Replay a line, type what you hear, and notice which words you missed.'),sample,custom);

 let objectUrl;
 function clearPlayer(){
  const video=player.querySelector('video');
  if(video){
   video.pause();
   video.removeAttribute('src');
   video.load();
  }
  player.replaceChildren();
  if(objectUrl)win.URL.revokeObjectURL(objectUrl);
  objectUrl=null;
  player.hidden=exercise.hidden=true;
  exercise.reset();
  referenceTools.open=false;
  feedback.replaceChildren();
  sourceStatus.replaceChildren();
 }
 function mount(media){
  sample.open=false;
  sceneVideo.pause();
  player.prepend(media);
  player.hidden=exercise.hidden=false;
 }
 source.onsubmit=event=>{
  event.preventDefault();
  const id=youtubeClipId(url.value);
  if(!id){sourceStatus.textContent='Enter a YouTube watch, Shorts, or youtu.be link.';return;}
  clearPlayer();
  file.value='';
  const frame=el('iframe');
  frame.src='https://www.youtube-nocookie.com/embed/'+id;
  frame.title='Your YouTube practice clip';
  frame.allowFullscreen=true;
  mount(frame);
  const fallback=el('a','Open on YouTube if playback is unavailable');
  fallback.href='https://www.youtube.com/watch?v='+id;
  fallback.target='_blank';
  fallback.rel='noopener';
  player.append(fallback);
 };
 file.onchange=()=>{
  const selected=file.files[0];
  if(!selected)return;
  clearPlayer();
  source.reset();
  const video=el('video');
  video.controls=true;
  video.playsInline=true;
  video.preload='metadata';
  objectUrl=win.URL.createObjectURL(selected);
  video.addEventListener('error',()=>{
   if(!video.isConnected)return;
   clearPlayer();
   file.value='';
   sourceStatus.textContent='This file could not play. Try another video or an MP4 file.';
  });
  video.src=objectUrl;
  mount(video);
 };
 answer.oninput=reference.oninput=()=>feedback.replaceChildren();
 function reportAnswer(response,expected,target,source){
  const report=compareDictation(response,expected);
  target.replaceChildren(el('p',report.correct?'Your line matches '+source+'.':'Compare your line with '+source+'.'));
  if(!report.issues.length)return;
  const list=el('ul');
  for(const issue of report.issues)list.append(el('li',issue.text));
  target.append(list);
 }
 exercise.onsubmit=event=>{
  event.preventDefault();
  feedback.replaceChildren();
  if(!reference.value.trim()){
   referenceTools.open=true;
   feedback.textContent='Add the matching caption line to compare your answer.';
   reference.focus();
   return;
  }
  reportAnswer(answer.value,reference.value,feedback,'the captions');
 };

 function stop(){
  sceneVideo.pause();
  if(sceneVideo.hasAttribute('src')){
   sceneVideo.removeAttribute('src');
   sceneVideo.load();
  }
  sceneSelect.selectedIndex=0;
  line=0;
  sceneForm.reset();
  sceneFeedback.replaceChildren();
  sample.open=custom.open=root.open=false;
  clearPlayer();
  source.reset();
  file.value='';
 }
 root.addEventListener('toggle',()=>{if(!root.open)stop();});
 custom.addEventListener('toggle',()=>{
  if(custom.open)return;
  clearPlayer();
  source.reset();
  file.value='';
 });
 return {root,stop};
}
