import {createLearningStepHistory} from './learning-step-history.js?v=ready-hub-1';
import {createRoomActivities} from './studio-room-activities.js?v=learning-activities-1';
const roomTitles={voice:'Voice Lab',roleplay:'Roleplay Room',story:'Story Room'};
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
  frame.replaceChildren(room.root);
  room.open();
  back.setAttribute('aria-label','Back to Studio rooms');
  back.focus({preventScroll:true});
  root.scrollIntoView({block:'start',behavior:'auto'});
 }
 function build(){
  built=true;root.removeAttribute('data-stay-tuned');root.classList.add('studio-open');root.replaceChildren();
  home=el('div',null,'studio-room-home studio-floating-rooms');const grid=el('div',null,'studio-room-grid');
  for(const [key,title] of Object.entries(roomTitles)){
   const card=el('button',null,'studio-room-card studio-room-card-'+key);
   card.type='button';
   card.dataset.studioRoomChoice=key;
   card.setAttribute('aria-label',title);
   const art=el('img',null,'studio-room-art');
   art.alt='';
   art.src=new URL('./images/studio/'+roomArt[key],import.meta.url).href;
   card.append(art,el('strong',title,'studio-room-title'));
   card.onclick=()=>history.visit(key);
   cards.set(key,card);
   grid.append(card);
  }
  home.append(grid);frame=el('div',null,'studio-room-frame');frame.hidden=true;roomNav=el('nav',null,'studio-room-nav');roomNav.hidden=true;roomNav.setAttribute('aria-label','Studio navigation');back=el('button',null,'button light small');back.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m0 0 6-6m-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';back.type='button';back.setAttribute('aria-label','Back to Studio rooms');back.onclick=backInStudio;roomNav.append(back);
  root.append(roomNav,home,frame);
 }
 new win.MutationObserver(()=>{if(root.hidden){closeActive();restoreTitle();}}).observe(root,{attributes:true,attributeFilter:['hidden']});
 return {open(){if(!built)build();showHome();if(history.current()!=='home')return showStep(history.current());const requested=({'voice-lab':'voice','roleplay-room':'roleplay','story-studio':'story','story-room':'story','say-it-shorter':'story'})[new URL(win.location.href).searchParams.get('room')];if(!directRoomOpened&&requested){directRoomOpened=true;return history.visit(requested);}},lock(){closeActive();restoreTitle();}};
}
