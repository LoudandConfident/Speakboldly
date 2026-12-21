import {dailyTwisters,dailyTwisterIndex,dailyArtLabels} from './tongue-twister-daily-data.js';
import {drawTwisterArt} from './tongue-twister-art.js';

const cairoDay=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'});
const dateLabel=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',day:'numeric',month:'long',year:'numeric'});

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
 const todayValue=()=>{
  const parts=cairoDay.formatToParts(new win.Date());
  return ['year','month','day'].map(type=>parts.find(part=>part.type===type).value).join('-');
 };
 function switches(name,label,options,change){
  const group=make('fieldset',null,'twister-switch');
  group.append(make('legend',label));
  const row=make('div');
  for(const [index,[value,text]] of options.entries()){
   const control=make('input');control.type='radio';control.name=name;control.value=value;control.checked=index===0;
   control.onchange=()=>change(value);
   const label=make('label');label.append(control,make('span',text));row.append(label);
  }
  group.append(row);
  return group;
 }

 root.classList.add('tongue-twister-room','daily-twister-room');
 const header=make('div',null,'twister-heading');
 const heading=make('h3','Tongue Twister Pop!');
 const date=make('p',null,'twister-date');
 header.append(heading,date);
 const stage=make('section',null,'twister-daily-stage');
 const figure=make('figure',null,'twister-illustration');
 const canvas=make('canvas');canvas.width=720;canvas.height=430;canvas.setAttribute('role','img');
 const caption=make('figcaption');
 figure.append(canvas,caption);
 const practice=make('div',null,'twister-practice');
 const metadata=make('p',null,'twister-sound');
 const line=make('p',null,'twister-line');line.setAttribute('aria-live','polite');
 const preferences=make('div',null,'twister-preferences');
 const difficulty=switches('twister-difficulty','Difficulty',[['easy','Easy'],['hard','Hard']],value=>{mode=value;updateLine();});
 const accents=switches('twister-accent','Accent',[['us','American'],['uk','British']],value=>{accent=value;stop();});
 preferences.append(difficulty,accents);
 const playback=make('div',null,'twister-playback');
 const listen=button('Listen',()=>play(1),'twister-button twister-primary'),slow=button('Listen slowly',()=>play(.72));
 const wave=make('span',null,'twister-wave');wave.setAttribute('aria-hidden','true');wave.append(...[1,2,3,4].map(()=>make('i')));
 playback.append(listen,slow,wave);
 const status=make('p',null,'twister-status');status.setAttribute('role','status');
 practice.append(metadata,line,preferences,playback,make('p','Say it once clearly, then try it three times.','twister-instruction'),status);
 stage.append(figure,practice);
 root.replaceChildren(header,stage);

 let mode='easy',accent='us',media=null,playingRate=0,entry=null,shownDay='',artDay=0,artFrame=0;
 const reducedMotion=win.matchMedia('(prefers-reduced-motion: reduce)');
 function animateArt(){
  if(reducedMotion.matches)return;
  const start=win.performance.now(),duration=780;
  function frame(now){
   const position=Math.min(1,(now-start)/duration);
   drawTwisterArt(canvas,entry,artDay,Math.sin(position*Math.PI));
   artFrame=position<1?win.requestAnimationFrame(frame):0;
  }
  artFrame=win.requestAnimationFrame(frame);
 }
 function stop(){
  if(media){const track=media;media=null;track.pause();track.removeAttribute('src');track.load();}
  if(artFrame){win.cancelAnimationFrame(artFrame);artFrame=0;drawTwisterArt(canvas,entry,artDay);}
  playingRate=0;listen.textContent='Listen';slow.textContent='Listen slowly';delete stage.dataset.playing;status.textContent='';
 }
 async function play(rate){
  if(media&&playingRate===rate){stop();return;}
  stop();
  const asset=new URL('./audio/twister-daily-voices/'+accent+'/'+entry.id+'-'+mode+'.mp3',import.meta.url);
  asset.searchParams.set('v','natural-voice-2');
  const track=new win.Audio(asset.href);
  track.playbackRate=rate;media=track;playingRate=rate;
  (rate===1?listen:slow).textContent='Stop';stage.dataset.playing='true';
  const failed=()=>{
   if(media!==track)return;
   stop();status.textContent='The audio could not play. Tap Listen to retry.';
  };
  track.addEventListener('error',failed,{once:true});
  track.addEventListener('ended',()=>{if(media===track)stop();},{once:true});
  try{await track.play();if(media===track)animateArt();}catch{failed();}
 }
 function updateLine(){
  stop();line.textContent=entry[mode];
 }
 function updateDay(){
  const value=todayValue();
  if(value===shownDay)return;
  stop();shownDay=value;
  const local=new win.Date(value+'T12:00:00Z');
  artDay=dailyTwisterIndex(local);entry=dailyTwisters[artDay];
  date.textContent=dateLabel.format(local)+' · Day '+(artDay+1)+' of 365';
  metadata.textContent=entry.sound+' sound';
  caption.textContent=entry.title;
  canvas.setAttribute('aria-label',dailyArtLabels[entry.art]);
  drawTwisterArt(canvas,entry,artDay);
  figure.classList.remove('twister-reveal');void figure.offsetWidth;
  figure.classList.add('twister-reveal');updateLine();
 }
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)stop();else if(!root.hidden)updateDay();});
 const timer=win.setInterval(()=>{if(!doc.hidden&&!root.hidden)updateDay();},30000);
 win.addEventListener('pagehide',event=>{if(!event.persisted)win.clearInterval(timer);});
 updateDay();
 return {open:updateDay,lock:stop};
}
