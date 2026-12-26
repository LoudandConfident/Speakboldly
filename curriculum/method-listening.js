import {accentSelect} from '../english-accents.js';

export function createMethodListening(doc,{el,button,track,load,claim}){
 const win=doc.defaultView;
 const tools=el('div',null,'method-listening-controls');
 const accent=accentSelect(doc,'Listening accent');
 const accentLabel=el('label','Accent');
 accentLabel.append(accent);
 const player=el('audio');player.controls=true;player.preload='none';player.hidden=true;
 player.setAttribute('aria-label',track.title+' recording');
 const status=el('p');status.setAttribute('role','status');
 let request=0,url=null;
 const play=button('Play listening',async()=>{
  claim(stop);
  const selected=accent.value,ticket=++request;
  play.disabled=true;
  try{
   if(!url){
    status.textContent='Loading recording…';
    const blob=await load(track,selected,()=>ticket===request&&tools.isConnected);
    if(ticket!==request)return;
    if(!blob)throw Error('Recording unavailable.');
    url=win.URL.createObjectURL(blob);
    player.src=url;
   }
   player.hidden=false;
   if(player.ended)player.currentTime=0;
   await player.play();
   if(ticket===request)status.textContent='';
  }catch{
   if(ticket===request){
    status.textContent=url?'Tap Play on the audio player.':'Recording unavailable. Try again or read the script.';
   }
  }finally{if(ticket===request)play.disabled=false;}
 });
 function stop(){
  request++;
  play.disabled=false;
  if(url){
   player.pause();
   player.removeAttribute('src');
   player.load();
   win.URL.revokeObjectURL(url);
   url=null;
  }
  player.hidden=true;
  status.textContent='';
 }
 accent.onchange=stop;
 player.addEventListener('play',()=>claim(stop));
 tools.append(accentLabel,play,player,status);
 return {tools,stop};
}
