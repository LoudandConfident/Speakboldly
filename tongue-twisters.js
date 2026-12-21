import {tongueTwisterGroups,tongueTwisters} from './tongue-twister-lines.js';

export function initializeTongueTwisters(doc){
 const root=doc.getElementById('portal-tongue-twisters'),win=doc.defaultView;
 const make=(tag,text,cls)=>{
  const node=doc.createElement(tag);
  if(text)node.textContent=text;
  if(cls)node.className=cls;
  return node;
 };
 const button=(text,action,cls='twister-button')=>{
  const node=make('button',text,cls);node.type='button';node.onclick=action;return node;
 };
 const filter=(label,options)=>{
  const field=make('label',label),select=make('select');
  for(const [value,name] of options)select.add(new win.Option(name,value));
  field.append(select);return {field,select};
 };
 root.classList.add('tongue-twister-room');
 const controls=make('div',null,'twister-filters');
 const difficulty=filter('Difficulty',[['','All difficulties'],...['Warm-up','Tricky','Challenge'].map(level=>[level,level])]);
 const sound=filter('Sound',[['','All sounds'],...tongueTwisterGroups.map(([key,label])=>[key,label])]);
 controls.append(difficulty.field,sound.field);
 const section=make('section',null,'twister-stage');
 const metadata=make('p',null,'twister-sound');
 const line=make('p',null,'twister-line');
 line.tabIndex=-1;line.setAttribute('aria-live','polite');
 const audioStatus=make('p',null,'twister-status');audioStatus.setAttribute('role','status');
 const playback=make('div',null,'twister-playback');
 const listen=button('Listen',()=>play(1),'twister-button twister-primary'),slow=button('Listen slowly',()=>play(.72));
 playback.append(listen,slow);
 section.append(metadata,line,playback,make('p','Your turn. Say it clearly, then try it three times.','twister-instruction'),audioStatus);

 const navigation=make('nav',null,'twister-nav');navigation.setAttribute('aria-label','Tongue twister cards');
 const previous=button('Previous',()=>pick(index-1));
 const next=button('Next',()=>pick(index+1));
 const counter=make('p');counter.setAttribute('aria-live','polite');
 const shuffle=button('Surprise me',()=>{
  if(matches.length<2)return;
  pick(index+1+Math.floor(Math.random()*(matches.length-1)));
 });
 navigation.append(previous,counter,next,shuffle);
 const collection=make('details',null,'twister-collection');
 const summary=make('summary','Browse the collection'),list=make('ul');
 collection.append(summary,list);
 root.replaceChildren(make('h3','Tongue Twister Pop!'),controls,section,navigation,collection);

 let matches=tongueTwisters,index=0,media=null,currentRate=0;
 function stop(){
  if(media){const previous=media;media=null;previous.pause();previous.removeAttribute('src');previous.load();}
  currentRate=0;listen.textContent='Listen';slow.textContent='Listen slowly';audioStatus.textContent='';
 }
 async function play(rate){
  if(media&&currentRate===rate){stop();return;}
  stop();
  const entry=matches[index];
  const track=new win.Audio(new URL('./audio/tongue-twisters/'+entry.id+'.mp3',import.meta.url).href);
  media=track;currentRate=rate;track.playbackRate=rate;
  (rate===1?listen:slow).textContent='Stop';
  track.addEventListener('ended',()=>{if(media===track)stop();},{once:true});
  function failed(){
   if(media!==track)return;
   stop();audioStatus.textContent='The audio could not play. Tap Listen to retry.';
  }
  track.addEventListener('error',failed,{once:true});
  try{await track.play();}catch{failed();}
 }
 function pick(position){
  stop();index=(position+matches.length)%matches.length;
  const entry=matches[index];
  metadata.textContent=entry.label+' · '+entry.level;
  line.textContent=entry.line;
  counter.textContent=(index+1)+' of '+matches.length;
  for(const [i,item] of [...list.children].entries()){
   if(i===index)item.firstChild.setAttribute('aria-current','true');
   else item.firstChild.removeAttribute('aria-current');
  }
 }
 function applyFilters(){
  matches=tongueTwisters.filter(item=>(!difficulty.select.value||item.level===difficulty.select.value)&&(!sound.select.value||item.sound===sound.select.value));
  list.replaceChildren(...matches.map((item,i)=>{
   const row=make('li');
   row.append(button(item.line,()=>{pick(i);collection.open=false;line.focus();},'twister-list-button'));
   return row;
  }));
  summary.textContent='Browse '+matches.length+' tongue twisters';
  previous.disabled=next.disabled=shuffle.disabled=matches.length<2;
  pick(0);
 }
 difficulty.select.onchange=sound.select.onchange=applyFilters;
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)stop();});
 applyFilters();
 return {open(){},lock:stop};
}
