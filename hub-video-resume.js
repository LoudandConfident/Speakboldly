const requests=new WeakMap();

function youTubeApi(win){
 if(win.YT?.Player)return Promise.resolve(win.YT);
 if(requests.has(win))return requests.get(win);
 const loading=new Promise((resolve,reject)=>{
  const prior=win.onYouTubeIframeAPIReady;
  const script=win.document.createElement('script');
  const timeout=win.setTimeout(()=>fail(),10000);
  function fail(){
   win.clearTimeout(timeout);
   if(win.onYouTubeIframeAPIReady===ready)win.onYouTubeIframeAPIReady=prior;
   script.remove();
   reject(Error('YouTube playback tracking is unavailable.'));
  }
  function ready(){
   win.clearTimeout(timeout);
   win.onYouTubeIframeAPIReady=prior;
   resolve(win.YT);
   prior?.();
  }
  win.onYouTubeIframeAPIReady=ready;
  script.src='https://www.youtube.com/iframe_api';
  script.addEventListener('error',fail,{once:true});
  win.document.head.append(script);
 }).catch(error=>{requests.delete(win);throw error;});
 requests.set(win,loading);
 return loading;
}

export function trackHubYouTube(win,frame,store,id,leavePage=win){
 let player,timer,disposed=false,ready=false,started=false,playing=false;
 const save=(options)=>{if(ready&&started)store.save(id,player.getCurrentTime(),player.getDuration(),options);};
 const leaving=()=>save({immediate:true,keepalive:true});
 function onState(event){
  const states=win.YT?.PlayerState;
  if(!states)return;
  playing=event.data===states.PLAYING;
  if(playing)started=true;
  if(event.data===states.PAUSED||event.data===states.ENDED)save({immediate:true});
 }
 leavePage.addEventListener('pagehide',leaving);
 void youTubeApi(win).then(YT=>{
  if(disposed||!frame.isConnected)return;
  player=new YT.Player(frame,{events:{
   onReady:()=>{if(disposed)return;ready=true;timer=win.setInterval(()=>{if(playing)save();},20000);},
   onStateChange:onState
  }});
 }).catch(()=>{});
 return ()=>{
  save({immediate:true});disposed=true;ready=false;win.clearInterval(timer);
  leavePage.removeEventListener('pagehide',leaving);
  player?.destroy();
 };
}

export function trackHubNative(win,video,store,id){
 const restore=()=>{
  const at=store.read(id);
  if(at>=5&&Number.isFinite(video.duration)&&at<video.duration-3)video.currentTime=at;
 };
 let started=false;
 const begin=()=>{started=true;};
 const save=options=>{if(started)store.save(id,video.currentTime,video.duration,options);};
 const pause=()=>save({immediate:true});
 const leaving=()=>save({immediate:true,keepalive:true});
 const timer=win.setInterval(()=>{if(!video.paused)save();},20000);
 video.addEventListener('loadedmetadata',restore,{once:true});
 video.addEventListener('play',begin);
 video.addEventListener('pause',pause);
 video.addEventListener('ended',pause);
 win.addEventListener('pagehide',leaving);
 return ()=>{
  pause();win.clearInterval(timer);
  video.removeEventListener('loadedmetadata',restore);
  video.removeEventListener('play',begin);video.removeEventListener('pause',pause);video.removeEventListener('ended',pause);
  win.removeEventListener('pagehide',leaving);
 };
}
