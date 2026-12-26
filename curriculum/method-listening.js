import {accentSelect} from '../english-accents.js';

export function createMethodListening(doc,{
 el,button,track,load,claim,accentValue='en-GB',onAccentChange,onPlaybackChange,compact=false
}){
 const win=doc.defaultView;
 const tools=el('div',null,compact?'method-listening-quick':'method-listening-controls');
 const player=el('audio');player.controls=true;player.preload='none';player.hidden=true;
 player.setAttribute('aria-label',track.title+' recording');
 const status=el('p');status.setAttribute('role','status');
 const play=compact?null:button('Play listening',()=>playRecording());
 let request=0,url=null,pending=false;
 if(compact)tools.hidden=true;
 else{
  const accent=accentSelect(doc,'Listening accent',{value:accentValue});
  const accentLabel=el('label','Accent');
  accentLabel.append(accent);
  accent.onchange=()=>{
   stop();
   accentValue=accent.value;
   onAccentChange?.(accentValue);
  };
  tools.append(accentLabel,play);
 }
 tools.append(player,status);

 function setPending(value){
  pending=value;
  if(play)play.disabled=value;
 }
 function stop(){
  request++;
  setPending(false);
  if(url){
   player.pause();
   player.removeAttribute('src');
   player.load();
   win.URL.revokeObjectURL(url);
   url=null;
  }
  player.hidden=true;
  if(compact)tools.hidden=true;
  status.textContent='';
  onPlaybackChange?.(false);
 }
 async function playRecording({accent=accentValue,toggle=false}={}){
  if(accent!==accentValue){stop();accentValue=accent;}
  if(toggle&&pending){stop();return;}
  if(toggle&&!player.paused&&!player.ended){player.pause();return;}
  claim(stop);
  const ticket=++request;
  setPending(true);
  try{
   if(!url){
    status.textContent='Loading recording…';
    const blob=await load(track,accent,()=>ticket===request&&tools.isConnected);
    if(ticket!==request)return;
    if(!blob)throw Error('Recording unavailable.');
    url=win.URL.createObjectURL(blob);
    player.src=url;
   }
   player.hidden=compact;
   if(compact)tools.hidden=true;
   if(player.ended)player.currentTime=0;
   await player.play();
   if(ticket===request)status.textContent='';
  }catch{
   if(ticket===request){
    tools.hidden=false;
    player.hidden=!url;
    status.textContent=url?'Tap Play on the audio player.':'Recording unavailable. Try again or read the script.';
   }
  }finally{if(ticket===request)setPending(false);}
 }
 player.addEventListener('play',()=>{claim(stop);onPlaybackChange?.(true);});
 player.addEventListener('pause',()=>onPlaybackChange?.(false));
 player.addEventListener('ended',()=>onPlaybackChange?.(false));
 return {tools,stop,playRecording};
}
