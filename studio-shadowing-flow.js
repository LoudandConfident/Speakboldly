import {listeningIcon} from './listening-icon.js';
import {createStudioAudio,createStudioRecorder,studioElements} from './studio-activity-tools.js?v=coaching-audio-1';
import {compareStudioWords} from './studio-word-comparison.js';

export const shadowingLessons={
 easy:{
  lines:[
   'I need to pick up a package after work.',
   'The shop closes at six, and I finish at five.',
   'Could you call me when you get there?',
   'If we miss it today, we can go tomorrow.'
  ],
  sounds:[
   ['pick','/ɪ/','Keep your tongue slightly lower and more relaxed than in “peach”.','Pick it up.'],
   ['shop','/ʃ/','Round your lips a little. Let the air continue after you start the sound.','The shop closes.'],
   ['there','/ð/','Touch the tip of your tongue to your upper teeth and let your voice vibrate.','When you get there.']
  ],
  connected:[
   ['Stress','The SHOP closes at SIX.','Make the information words longer and clearer. Keep “the” and “at” light.'],
   ['Linking','Pick_it_up.','Join the last consonant to the next vowel without a pause.'],
   ['Rhythm','Could you CALL me | when you get THERE?','Keep the two strong beats and fit the lighter words around them.']
  ],
  instruction:'Repeat the model as closely as you can. Then explain the plan in your own words and say what you would do if the shop were closed.'
 },
 hard:{
  lines:[
   'The committee initially dismissed the proposal as impractical.',
   'Nevertheless, the evidence persuaded them to reconsider their assumptions.',
   'Their eventual compromise depended on a more realistic assessment of the risks.',
   'By the end of the discussion, even the most sceptical members acknowledged the potential benefits.'
  ],
  sounds:[
   ['initially','/ɪˈnɪʃəli/','Stress the second syllable. Use a short /ɪ/, then move into /ʃ/ without adding a stop. The following /ə/ is weak.','They initially dismissed it.'],
   ['nevertheless','/ˌnevəðəˈles/','Give the last syllable primary stress. Keep the two middle vowels light, and keep the dental fricative voiced. In American English you may hear an /r/ after the second vowel.','Nevertheless, they agreed.'],
   ['assessment','/əˈsesmənt/','The first and last written vowels are weak schwas. Hold the middle stressed vowel clearly, then release the final consonant cluster without adding another syllable.','An assessment of the risks.'],
   ['acknowledged','/əkˈnɒlɪdʒd/','Stress the second syllable and finish with /dʒd/. British English commonly uses /ɒ/ here and American English often uses /ɑː/.','They acknowledged the benefits.']
  ],
  connected:[
   ['Word and sentence stress','The COMmittee inITially disMISSED the proPOSal as imPRACtical.','Keep each stressed syllable distinct. Reduce the unstressed syllables, especially the /ə/ sounds before and after the strongest peaks.'],
   ['Linking and weak forms','An_assessment_of_the risks.','Join “an” to the next vowel, and let the final consonant in “assessment” connect to the weak “of”. Keep “of the” light without dropping the consonants.'],
   ['Phrasing and rhythm','By the END of the discussion | even the most SCEPTICAL members | acknowledged the potential BENEFITS.','Use three thought groups. Put a clear prominence in each group and let your pitch fall naturally at the end.']
  ],
  instruction:'Shadow the passage first. Then explain why the committee changed its position and give your own different example. Aim for two to three minutes including the shadowing and explanation.'
 }
};

export function createShadowingFlow(doc){
 const win=doc.defaultView,{el,button}=studioElements(doc);
 const root=el('section',null,'studio-linked-flow studio-shadowing-flow');
 const settings=el('div',null,'studio-linked-settings');
 const accentLabel=el('label','Accent'),accent=el('select');
 const difficultyLabel=el('label','Difficulty'),mode=el('select');
 for(const [value,label]of [['en-GB','British English'],['en-US','American English']])accent.append(new win.Option(label,value));
 for(const [value,label]of [['easy','Easy'],['hard','Hard']])mode.append(new win.Option(label,value));
 accentLabel.append(accent);difficultyLabel.append(mode);settings.append(accentLabel,difficultyLabel);
 const heading=el('h2','Voice Lab'),counter=el('p',null,'studio-flow-counter');
 const page=el('section',null,'studio-flow-page'),nav=el('nav',null,'studio-flow-nav');
 nav.setAttribute('aria-label','Shadowing activity steps');
 const previous=button('Previous step',()=>go(step-1)),next=button('Next step',()=>go(step+1));
 const audio=createStudioAudio(doc),status=el('p',null,'studio-feedback-status');
 status.setAttribute('role','status');
 nav.append(previous,next);
 const header=el('header',null,'studio-exercise-header');
 const options=el('details',null,'studio-session-tools');
 options.append(el('summary','Accent & difficulty'),settings);
 header.append(heading,options,counter);
 root.append(header,page,nav,status);
 let step=0,recorder=null,transcript='',recorded=false,recordingPanel=null,reviewClip=null;
 const titles=['Listen to the model','Phonetics','Connected speech','Speak and match','Review what you said'];
 const lesson=()=>shadowingLessons[mode.value];
 const playModel=(track,rate=1)=>audio.play('',{rate,status,src:new URL(
  './audio/studio/listening/'+mode.value+'-'+track+'-'+(accent.value==='en-US'?'us':'gb')+'.mp3',import.meta.url
 ).href});
 function phonetics(target,rows=lesson().sounds){
  for(const [index,[word,ipa,instructions]]of rows.entries()){
   const card=el('article',null,'studio-flow-example');
   card.append(el('h4',word),el('p',ipa,'studio-ipa-label'),el('p',instructions),
    button('Hear '+word,()=>playModel('word-'+index)),button('Hear it in context',()=>playModel('phrase-'+index)));
   target.append(card);
  }
 }
 function rhythm(target){
  for(const [index,[type,phrase,advice]]of lesson().connected.entries()){
   const card=el('article',null,'studio-flow-example');
   card.append(el('h4',type),el('p',phrase),el('p',advice),
    button('Hear the example',()=>playModel('rhythm-'+index)));
   target.append(card);
  }
 }
 function makeRecording(){
  if(recordingPanel)return recordingPanel;
  const panel=el('div'),durationLabel=el('label','Recording time'),duration=el('select');
  const times=mode.value==='easy'?[30,45,60]:[120,150,180];
  for(const seconds of times)duration.append(new win.Option(seconds<60?seconds+' seconds':seconds/60+' minute'+(seconds>60?'s':''),seconds));
  duration.value=String(times.at(-1));durationLabel.append(duration);
  function build(){
   recorder?.stop();
   recorded=false;transcript='';
   const options={duration:Number(duration.value),labels:['your shadowing'],beforeRecord:audio.stop,transcribeByDefault:true,
    onRecord:()=>{recorded=true;},
    onTranscript:text=>{transcript=text;}};
   recorder=createStudioRecorder(doc,options);
   panel.replaceChildren(durationLabel,recorder.root);
  }
  duration.onchange=build;build();recordingPanel=panel;
  return panel;
 }
 function render(){
  audio.stop();
  reviewClip?.pause();reviewClip=null;
  counter.textContent='Step '+(step+1)+' of 5';
  status.textContent='';
  const title=el('h3',titles[step]);title.tabIndex=-1;
  page.replaceChildren(title);
  previous.hidden=step===0;
  next.textContent=step===4?'Start again':step===3?'Review my recording':'Next step';
  if(step===0){
   const playback=el('div',null,'studio-button-row');
   const listen=button('Play the full model',()=>playModel('model'));
   listen.setAttribute('aria-label','Listen to the full model');
   listen.replaceChildren(listeningIcon(doc));
   title.append(' ',listen);
   playback.append(button('Stop audio',audio.stop));
   page.append(el('p','Listen once. Then play each line and repeat it aloud.'),playback);
   const linePractice=el('details',null,'studio-line-practice');
   linePractice.append(el('summary','Practise line by line'),button('Listen slowly',()=>playModel('model',.8)));
   const list=el('ol',null,'studio-model-lines');
   lesson().lines.forEach((line,index)=>{const item=el('li');item.append(el('span',line),button('Play line '+(index+1),()=>playModel('line-'+index)));list.append(item);});
   linePractice.append(list);
   page.append(linePractice);
  }else if(step===1){
   page.append(el('p','Listen to the target sound, then copy it in the sentence you just heard. IPA examples are British unless an American difference is noted.'));
   phonetics(page);
  }else if(step===2){
   page.append(el('p','Read the strong words first. Then join the lighter words between those beats.'));
   rhythm(page);
  }else if(step===3){
   page.append(el('p',lesson().instruction),makeRecording());
  }else{
   const reference=lesson().lines.join(' ');
   const summary=el('p',recorded?'Play your recording and review what the browser heard.':'You can return to Speak and match to record, or review a transcript below.');
   const label=el('label','What the browser heard'),field=el('textarea');
   field.value=transcript;field.rows=5;field.maxLength=4000;
   field.placeholder='If transcription was unavailable, type or edit what you said.';
   field.oninput=()=>{transcript=field.value;};
   label.append(field);
   const observations=el('div',null,'studio-linked-review');
   observations.setAttribute('aria-live','polite');
   const refresh=()=>{
    observations.replaceChildren();
    if(!field.value.trim())return;
    const heard=field.value.trim();
    const comparison=compareStudioWords(reference,heard);
    let firstDifference;
    const line=lesson().lines.find(candidate=>{
     const count=(candidate.match(/[\p{L}\p{N}]+(?:[’'][\p{L}]+)*/gu)||[]).length;
     const words=comparison.words.splice(0,count);
     firstDifference=words.find(entry=>!entry.heard)?.word;
     return firstDifference;
    });
    const sound=lesson().sounds.find(([word])=>word.toLowerCase()===firstDifference?.toLowerCase());
    if(!line){
     observations.append(el('p','Your transcript includes the model wording. Listen back for stress and rhythm.'));
     return;
    }
    observations.append(el('h4','One line to try again'),el('p',line),
     el('p','Check “'+firstDifference+'” against your recording. The transcription can miss words.'));
    if(sound)observations.append(el('p',sound[2]));
    observations.append(button('Play this line',()=>{reviewClip?.pause();playModel('line-'+lesson().lines.indexOf(line));}));
   };
   page.append(summary,label,button('Check my transcript',()=>{
    if(!field.value.trim()){status.textContent='Add your transcript first.';field.focus();return;}
    status.textContent='';refresh();
   }),observations);
   const guidance=el('details');guidance.append(el('summary','Review the sounds and connected speech'));
   guidance.append(button('Play the model again',()=>{reviewClip?.pause();playModel('model');}));
   phonetics(guidance);rhythm(guidance);page.append(guidance);
   if(recorded&&recordingPanel){
    const clip=recordingPanel.querySelector('audio');
    if(clip?.src){
     reviewClip=clip.cloneNode();
     reviewClip.hidden=false;
     reviewClip.onplay=audio.stop;
     page.insertBefore(reviewClip,label);
    }
   }
   refresh();
  }
 }
 function go(value){
  if(step===3&&value!==step){
   if(recorder?.busy()){status.textContent='Stop the recording before changing pages.';return;}
  }
  if(value>4){reset();return;}
  step=Math.max(0,value);render();
  page.querySelector('h3')?.focus({preventScroll:true});
 }
 function stop(){audio.stop();reviewClip?.pause();reviewClip=null;recorder?.stop();recordingPanel=null;recorder=null;transcript='';recorded=false;}
 function reset(){stop();step=0;render();}
 previous.onclick=()=>go(step-1);next.onclick=()=>go(step+1);
 mode.onchange=reset;accent.onchange=()=>audio.stop();
 win.addEventListener('pagehide',stop);
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)audio.stop();});
 reset();
 return {root,open(){mode.value='easy';accent.value='en-GB';reset();},stop,back(){if(!step)return false;go(step-1);return true;}};
}
