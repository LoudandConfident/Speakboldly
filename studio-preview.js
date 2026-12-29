import {cycleDate,portalMonth} from './portal-content-cycle.js';
import {learningIntro} from './learning-editorial.js';
import {BACK_ARROW} from './back-control.js?v=back-links-1';
import {createLearningStepHistory} from './learning-step-history.js?v=ready-hub-1';
import {createRoomActivities} from './studio-room-activities.js?v=listening-title-1';
const roomTitles={voice:'Voice Lab',roleplay:'Roleplay Room',story:'Story Room'};
const roomPurpose={
 voice:['Listen to a model, repeat it, and play back your recording.','Start listening'],
 roleplay:['Pick a situation, answer as yourself, and practise the next turn.','Choose a situation'],
 story:['Follow this month’s illustrated story, then record or write a short summary.','Open the story']
};
const roomCycle={
 voice:'On demand · Choose Easy or Hard',
 roleplay:'On demand · Choose a situation',
 story:'Monthly story · Episodes on the 1st, 8th, 15th and 22nd'
};
const roomArt={
 voice:'voice-lab-illustration.webp',
 roleplay:'roleplay-room-illustration.webp',
 story:'story-room-illustration.webp'
};
export function initializeStudioPreview(doc){
 const root=doc.querySelector('#portal-studio');if(!root)return {open(){},lock(){}};
 const win=doc.defaultView,el=(tag,text,cls)=>{const node=doc.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node;};
 let built=false,directRoomOpened=false,active=null,home,frame,roomNav,back,previousTitle,studioTitle;
 const cards=new Map(),rooms=new Map();
 const history=createLearningStepHistory(doc,'studio','home',showStep);
 function showStep(step){
  if(!built)return;
  if(step==='home'){showHome(true);return;}
  const key=step==='voice-review'?'voice':step==='shorter'?'story':step;
  if(active!==key&&roomTitles[key])enterRoom(key);
 }
 function backInStudio(){
  if(!active)return false;
  if(rooms.get(active)?.back?.())return true;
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
  rooms.get(active)?.stop();
  active=null;
 }
 function showHome(focus=false){const previous=active;closeActive();root.dataset.studioRoom='home';setStudioTitle('home');home.hidden=false;frame.hidden=true;roomNav.hidden=true;if(focus){cards.get(previous)?.focus({preventScroll:true});root.scrollIntoView({block:'start',behavior:'auto'});}}
 function enterRoom(key){
  closeActive();
  active=key;
  root.dataset.studioRoom=key;
  home.hidden=true;frame.hidden=false;roomNav.hidden=false;
  setStudioTitle(key);
  if(!rooms.has(key))rooms.set(key,createRoomActivities(doc,key));
  const room=rooms.get(key);
  const cycle=el('small',key==='story'?roomCycle.story+' · Next story '+cycleDate(portalMonth(new win.Date()).next):roomCycle[key],'portal-content-cadence');
  frame.replaceChildren(cycle,room.root);
  room.open();
  back.setAttribute('aria-label','Back to Studio rooms');
  back.focus({preventScroll:true});
  root.scrollIntoView({block:'start',behavior:'auto'});
 }
 function build(){
  built=true;root.removeAttribute('data-stay-tuned');root.classList.add('studio-open');root.replaceChildren();
  home=el('div',null,'studio-room-home studio-room-guide');const grid=el('div',null,'studio-room-grid');
  for(const [key,title] of Object.entries(roomTitles)){
   const card=el('button',null,'studio-room-card studio-room-card-'+key);
   card.type='button';
   card.dataset.studioRoomChoice=key;
   const art=el('img',null,'studio-room-art');
   art.alt='';
   art.src=new URL('./images/studio/'+roomArt[key],import.meta.url).href;
   const [description,action]=roomPurpose[key];
   const copy=el('span',null,'studio-room-guide-copy');
   copy.append(el('strong',title,'studio-room-title'),el('small',roomCycle[key],'portal-content-cadence'),el('span',description,'studio-room-description'),el('span',action+' →','studio-room-action'));
   card.append(art,copy);
   card.onclick=()=>history.visit(key);
   cards.set(key,card);
   grid.append(card);
  }
  home.append(learningIntro(doc,{title:'SB Studio',description:'Choose a room and practise speaking at your own pace.',art:'studio'}),grid);frame=el('div',null,'studio-room-frame');frame.hidden=true;roomNav=el('nav',null,'studio-room-nav');roomNav.hidden=true;roomNav.setAttribute('aria-label','Studio navigation');back=el('button',null,'button light small');back.innerHTML=BACK_ARROW+'<span>Back</span>';back.type='button';back.setAttribute('aria-label','Back to Studio rooms');back.onclick=backInStudio;roomNav.append(back);
  root.append(roomNav,home,frame);
 }
 new win.MutationObserver(()=>{if(root.hidden){closeActive();restoreTitle();}}).observe(root,{attributes:true,attributeFilter:['hidden']});
 return {open(){if(!built)build();showHome();if(history.current()!=='home')return showStep(history.current());const requested=({'voice-lab':'voice','roleplay-room':'roleplay','story-studio':'story','story-room':'story','say-it-shorter':'story'})[new URL(win.location.href).searchParams.get('room')];if(!directRoomOpened&&requested){directRoomOpened=true;return history.visit(requested);}},lock(){closeActive();restoreTitle();}};
}
