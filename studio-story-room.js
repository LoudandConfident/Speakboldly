import {STORY,retellSceneForDate} from './studio-story-data.js?v=retell-1';
import {storySceneArt} from './studio-story-art.js?v=adult-145';
import {voiceForAccent,voiceSpeechChunks} from './studio-voice-data.js?v=voice-daily-138';

const draftKey='sb-studio-retell-scene-v1';

export function createStudioStoryRoom(doc){
 const win=doc.defaultView;
 const el=(tag,text,cls)=>{
  const node=doc.createElement(tag);
  if(text)node.textContent=text;
  if(cls)node.className=cls;
  return node;
 };
 const button=(text,cls='button light small')=>{
  const node=el('button',text,cls);
  node.type='button';
  return node;
 };
 const root=el('section',null,'studio-story-room studio-retell');
 const intro=el('ol',null,'studio-activity-instructions');
 for(const line of [
  'Look at the picture and read the scene. A different scene appears every two days.',
  'Retell this scene out loud in your own words. Type it, or use your keyboard’s microphone to write down what you said.',
  'Read your version and check that you kept the important details. Listen in US or UK English and say it again.'
 ])intro.append(el('li',line));

 const layout=el('div',null,'story-room-layout');
 const picture=el('figure',null,'story-scene story-retell-scene');
 const art=el('div',null,'story-scene-art');
 const caption=el('figcaption');
 picture.append(art,caption);
 const visual=el('div',null,'story-visual-panel'),title=el('h4'),source=el('p',null,'story-current-line');
 visual.append(el('p',STORY.title,'story-credit'),title,picture,source,el('small',STORY.credit,'story-credit'));

 const practice=el('div',null,'story-task-panel'),label=el('label','Your retelling'),input=el('textarea');
 input.rows=5;
 input.maxLength=1800;
 input.placeholder='Tell the scene in your own words.';
 label.append(input);
 const listen=el('div',null,'story-voice-actions'),us=button('Listen US','story-accent-button'),uk=button('Listen UK','story-accent-button'),stopButton=button('Stop','story-voice-stop');
 listen.append(us,uk,stopButton);
 const status=el('p',null,'story-room-status');
 status.setAttribute('role','status');
 practice.append(label,listen,status);
 layout.append(visual,practice);
 root.append(el('h3','Retell the Story'),intro,layout);

 const speech=win.SpeechSynthesisUtterance&&win.speechSynthesis;
 let current,timer=null,generation=0;
 function stopPlayback(){
  generation++;
  speech?.cancel();
  stopButton.hidden=true;
 }
 function refreshVoices(){
  const voices=speech?.getVoices()||[];
  us.disabled=!input.value.trim()||!voiceForAccent(voices,'us');
  uk.disabled=!input.value.trim()||!voiceForAccent(voices,'uk');
  status.textContent=input.value.trim()&&us.disabled&&uk.disabled?'This device has no available US or UK voice. You can still retell the scene aloud.':'';
 }
 function save(){
  try{win.localStorage.setItem(draftKey,JSON.stringify({slot:current.slot,text:input.value}));}catch{}
 }
 function refreshScene(){
  const next=retellSceneForDate(new win.Date());
  if(current?.slot===next.slot)return;
  current=next;
  stopPlayback();
  title.textContent=current.scene.title;
  root.dataset.scene=String(current.index+1);
  art.innerHTML=storySceneArt(current.index,'studio-retell');
  caption.textContent=current.scene.caption;
  source.textContent=current.scene.text;
  input.value='';
  try{
   const draft=JSON.parse(win.localStorage.getItem(draftKey));
   if(draft?.slot===current.slot&&typeof draft.text==='string')input.value=draft.text.slice(0,input.maxLength);
  }catch{}
  refreshVoices();
 }
 function play(accent){
  const voice=voiceForAccent(speech?.getVoices()||[],accent);
  if(!voice||!input.value.trim())return;
  stopPlayback();
  const ticket=generation,chunks=voiceSpeechChunks(input.value.trim());
  stopButton.hidden=false;
  function next(){
   if(ticket!==generation)return;
   const text=chunks.shift();
   if(!text){stopButton.hidden=true;return;}
   const phrase=new win.SpeechSynthesisUtterance(text);
   phrase.voice=voice;
   phrase.lang=voice.lang;
   phrase.onend=next;
   phrase.onerror=()=>{if(ticket===generation){stopPlayback();status.textContent='Read-aloud stopped. Try again or say your version aloud.';}};
   speech.speak(phrase);
  }
  next();
 }
 input.oninput=()=>{stopPlayback();save();refreshVoices();};
 us.onclick=()=>play('us');
 uk.onclick=()=>play('uk');
 stopButton.onclick=stopPlayback;
 function open(){
  refreshScene();
  if(timer===null){
   speech?.addEventListener('voiceschanged',refreshVoices);
   timer=win.setInterval(refreshScene,30000);
  }
  refreshVoices();
 }
 function stop(){
  stopPlayback();
  win.clearInterval(timer);
  timer=null;
  speech?.removeEventListener('voiceschanged',refreshVoices);
 }
 open();
 return {root,open,stop};
}
