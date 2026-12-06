import {createLearningStepHistory} from './learning-step-history.js?v=learning-back-1';
import {createCoachExcuses} from './coach-excuses.js?v=1';
import {createStudioConversation,createLocalStudioEngine} from './studio-conversation.js?v=portal-next-2';
import {createStoryStore} from './studio-story-data.js?v=hub-149';
const roomTitles={voice:'Voice Lab',roleplay:'Roleplay Room',story:'Story Studio',shorter:'Say It Shorter'};
const roomArt={
 story:'<svg viewBox="0 0 120 100" fill="none" aria-hidden="true"><path d="M17 24q22-9 43 0 21-9 43 0v57q-21-9-43 0-21-9-43 0Z" fill="#e4eccd" stroke="currentColor" stroke-width="2"/><path d="M60 24v57M26 56h25m18-19h25m-25 9h18M26 65h17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="38" cy="40" r="10" fill="#c6d69d"/><path d="M31 45q7-14 14 0M77 66l6-8 11 12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
 shorter:'<svg viewBox="0 0 120 100" fill="none" aria-hidden="true"><rect x="17" y="13" width="57" height="71" rx="9" fill="#e4eccd" stroke="currentColor" stroke-width="2"/><path d="M28 28h34M28 39h34M28 50h25M28 61h17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="83" cy="65" r="23" fill="#d5e5a8" stroke="currentColor" stroke-width="2"/><path d="M83 51v15l9 5m-16-30h13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
 voice:'<svg viewBox="0 0 120 100" fill="none" aria-hidden="true"><circle cx="60" cy="46" r="35" fill="#e4eccd"/><rect x="49" y="18" width="22" height="45" rx="11" stroke="currentColor" stroke-width="2"/><path d="M39 49v4a21 21 0 0 0 42 0v-4M60 74v13M47 87h26M25 31q-11 15 0 30M95 31q11 15 0 30M34 37q-6 9 0 18M86 37q6 9 0 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M55 30h10M55 38h10" stroke="currentColor" stroke-width="1.5"/></svg>',
 roleplay:'<svg viewBox="0 0 120 100" fill="none" aria-hidden="true"><circle cx="62" cy="48" r="36" fill="#d5e5a8"/><path d="M18 21h58v35H49L32 70V56H18Z" fill="#f9faf1" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M80 42h23v35H90l-9 10V77H60V63" fill="#d5ed98" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M31 34h31M31 43h21M72 57h18M72 66h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
};
export function initializeStudioPreview(doc,{engineFactory=createLocalStudioEngine}={}){
 const root=doc.querySelector('#portal-studio');if(!root)return {open(){},lock(){}};
 const win=doc.defaultView,el=(tag,text,cls)=>{const node=doc.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node;};
 let built=false,directRoomOpened=false,active=null,selection=0,voice=null,voiceModule=null,conversation=null,home,frame,voiceHost,roleHost,fun,back,previousTitle,studioTitle;const cards=new Map(),storyHosts=new Map(),storyControllers=new Map(),storyStore=createStoryStore(win);let storyModule;
 const history=createLearningStepHistory(doc,'studio','home',showStep);
 function showStep(step){
  if(!built)return;
  if(step==='home'){showHome(true);return;}
  const key=step==='voice-review'?'voice':step;
  if(active!==key){
   void enterRoom(key);
   return;
  }
  if(key==='voice'){
   voice?.showReview(step==='voice-review');
   back.setAttribute('aria-label',step==='voice-review'?'Back to speaking':'Back to Studio rooms');
  }
 }
 function backInStudio(){
  if(!active)return false;
  if(history.back())return true;
  showHome(true);
  return true;
 }
 doc.addEventListener('learning-step-back',event=>{
  if(event.detail==='studio'&&backInStudio())event.preventDefault();
 });
 function setStudioTitle(key){
  if(!studioTitle)previousTitle=doc.title;
  studioTitle=roomTitles[key]?'SB Studio – '+roomTitles[key]:'SB Studio';
  root.dataset.studioTitle=studioTitle;
  doc.title=studioTitle;
 }
 function restoreTitle(){
  delete root.dataset.studioTitle;
  if(studioTitle&&doc.title===studioTitle)doc.title=previousTitle;
  studioTitle=null;
 }
 function closeActive(){
  selection++;
  if(active==='voice')voice?.close();
  if(active==='roleplay')conversation?.stop();
  if(active==='story'||active==='shorter')storyControllers.get(active)?.stop();
  active=null;
 }
 function showHome(focus=false){const previous=active;closeActive();root.dataset.studioRoom='home';setStudioTitle('home');home.hidden=false;frame.hidden=true;fun.hidden=true;if(focus){cards.get(previous)?.focus({preventScroll:true});root.scrollIntoView({block:'start',behavior:'auto'});}}
 async function enterRoom(key){
  closeActive();active=key;const ticket=selection;root.dataset.studioRoom=key;home.hidden=true;frame.hidden=false;voiceHost.hidden=key!=='voice';roleHost.hidden=key!=='roleplay';fun.hidden=key!=='roleplay';storyHosts.forEach((host,id)=>host.hidden=id!==key);setStudioTitle(key);back.setAttribute('aria-label','Back to Studio rooms');back.focus({preventScroll:true});root.scrollIntoView({block:'start',behavior:'auto'});
  if(key==='roleplay'){if(!conversation){conversation=createStudioConversation(doc,{engineFactory});roleHost.append(conversation.root);}else conversation.open();return;}
  if(key==='story'||key==='shorter'){
   const host=storyHosts.get(key),ready=storyControllers.get(key);if(ready){ready.open();return;}
   host.replaceChildren(el('p','Opening your story…','studio-room-loading'));
   try{storyModule||=import('./studio-story-room.js?v=hub-149');const {createStudioStoryRoom}=await storyModule;if(ticket!==selection||active!==key||root.hidden)return;const controller=createStudioStoryRoom(doc,{mode:key,store:storyStore,engineFactory});storyControllers.set(key,controller);host.replaceChildren(controller.root);}
   catch{storyModule=null;if(ticket===selection)host.replaceChildren(el('p','This story could not load. Go back and try again.','studio-room-loading'));}return;
  }
  if(voice){voice.open();return;}
  voiceHost.replaceChildren(el('p','Opening Voice Lab…','studio-room-loading'));
  try{voiceModule||=import('./studio-voice-lab.js?v=portal-next-2');const {createVoiceLab}=await voiceModule;if(ticket!==selection||active!=='voice'||root.hidden)return;voice=createVoiceLab(doc,{onReview:()=>history.visit('voice-review')});voiceHost.replaceChildren(voice.root);}
  catch{voiceModule=null;if(ticket===selection)voiceHost.replaceChildren(el('p','Voice Lab could not load. Go back and try opening it again.','studio-room-loading'));}
 }
 function build(){
  built=true;root.removeAttribute('data-stay-tuned');root.classList.add('studio-open');root.replaceChildren();
  home=el('div',null,'studio-room-home');home.append(el('p','Choose your room. Practise at your own pace.','studio-room-intro'));const grid=el('div',null,'studio-room-grid');
  for(const [key,title,copy,action]of [['voice','Voice Lab','Speak for one minute.','Explore Voice Lab'],['roleplay','Roleplay Room','Practise real-life conversations.','Enter Roleplay Room'],['story','Story Studio','An adult story in six pictures. Retell it in your own words.','Tell the story'],['shorter','Say It Shorter','Keep the meaning. Find clear words for a 30-second telling.','Try the short version']]){
   const card=el('button',null,'studio-room-card studio-room-card-'+key);card.type='button';card.dataset.studioRoomChoice=key;card.setAttribute('aria-label',title);const art=el('span',null,'studio-room-art');art.innerHTML=roomArt[key];card.append(el('span','Free','studio-free-badge'),art,el('strong',title,'studio-room-title'),el('span',copy,'studio-room-copy'),el('span',action+' →','studio-room-action'));card.onclick=()=>history.visit(key);cards.set(key,card);grid.append(card);
  }
  home.append(grid);frame=el('div',null,'studio-room-frame');frame.hidden=true;const nav=el('div',null,'studio-room-nav');nav.setAttribute('aria-label','Studio navigation');back=el('button',null,'button light small');back.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m0 0 6-6m-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';back.type='button';back.setAttribute('aria-label','Back to Studio rooms');back.onclick=backInStudio;nav.append(back);
  voiceHost=el('section',null,'studio-room-view studio-voice-area');voiceHost.dataset.studioRoomView='voice';voiceHost.setAttribute('aria-label','Voice Lab');roleHost=el('section',null,'studio-room-view');roleHost.dataset.studioRoomView='roleplay';roleHost.setAttribute('aria-label','Roleplay Room');frame.append(nav,voiceHost,roleHost);for(const key of ['story','shorter']){const host=el('section',null,'studio-room-view');host.hidden=true;host.dataset.studioRoomView=key;host.setAttribute('aria-label',roomTitles[key]);storyHosts.set(key,host);frame.append(host);}
  fun=createCoachExcuses(doc,{excuses:['negotiating a coffee break with the microphone.','trying to persuade the silent letters to introduce themselves.','untangling the headphones. It’s a whole subplot.','giving the tongue twisters a little personal space.'],lead:'The microphone is ',heading:'ONE MORE EXCUSE?',note:'Try a scene. Say it differently. Come back for another conversation.'});fun.classList.add('studio-fun-status');fun.hidden=true;root.append(home,frame,fun);
 }
 new win.MutationObserver(()=>{if(root.hidden){closeActive();restoreTitle();}}).observe(root,{attributes:true,attributeFilter:['hidden']});
 return {open(){if(!built)build();showHome();if(history.current()!=='home'){showStep(history.current());return;}const requested=({'voice-lab':'voice','roleplay-room':'roleplay','story-studio':'story','say-it-shorter':'shorter'})[new URL(win.location.href).searchParams.get('room')];if(!directRoomOpened&&requested){directRoomOpened=true;history.visit(requested);}},lock(){closeActive();restoreTitle();}};
}
