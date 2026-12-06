export function createBookSpeakingPractice(doc,container,onRecord,{instructions:prompt='Read a line from the page aloud, then play your recording back.'}={}){
 const win=doc.defaultView;
 const instructions=doc.createElement('p');
 instructions.textContent=prompt;
 const record=doc.createElement('button'),clear=doc.createElement('button');
 record.type=clear.type='button';
 record.textContent='Record';
 clear.textContent='Delete recording';
 clear.hidden=true;
 const actions=doc.createElement('div');
 actions.className='book-speaking-actions';
 actions.append(record,clear);
 const audio=doc.createElement('audio');
 audio.controls=true;
 audio.setAttribute('aria-label','Your speaking recording');
 audio.hidden=true;
 const status=doc.createElement('p');
 status.setAttribute('role','status');
 container.append(instructions,actions,audio,status);
 let generation=0,recorder,stream,take,timer;
 function stopTracks(){
  stream?.getTracks().forEach(track=>track.stop());
  stream=null;
 }
 function clearTake(){
  audio.pause();
  audio.removeAttribute('src');
  if(take)win.URL.revokeObjectURL(take);
  take=null;
  audio.hidden=clear.hidden=true;
 }
 function reset(){
  generation++;
  win.clearTimeout(timer);
  if(recorder?.state==='recording')recorder.stop();
  recorder=null;
  stopTracks();
  clearTake();
  record.textContent='Record';
  record.disabled=false;
  status.textContent='';
 }
 function finish(){
  win.clearTimeout(timer);
  if(recorder?.state==='recording'){
   record.disabled=true;
   recorder.stop();
   stopTracks();
  }
 }
 function dismiss(){
  if(recorder?.state==='recording')finish();
  else if(!recorder){
   generation++;
   record.disabled=false;
   if(!take)status.textContent='';
  }
  audio.pause();
 }
 record.onclick=async()=>{
  if(recorder?.state==='recording'){finish();return;}
  onRecord?.();
  reset();
  if(!win.navigator.mediaDevices?.getUserMedia||!win.MediaRecorder){
   status.textContent='Recording isn’t supported in this browser.';
   return;
  }
  const attempt=generation;
  record.disabled=true;
  status.textContent='Opening your microphone…';
  try{
   const opened=await win.navigator.mediaDevices.getUserMedia({audio:true});
   if(attempt!==generation){opened.getTracks().forEach(track=>track.stop());return;}
   stream=opened;
   recorder=new win.MediaRecorder(stream);
   const chunks=[];
   recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data);};
   recorder.onstop=()=>{
    if(attempt!==generation)return;
    stopTracks();
    if(chunks.length){
     take=win.URL.createObjectURL(new win.Blob(chunks,{type:recorder.mimeType}));
     audio.src=take;
     audio.hidden=clear.hidden=false;
    }
    status.textContent=take?'Recording ready. It stays in this tab.':'No audio was captured. Try again.';
    recorder=null;
    record.textContent='Record again';
    record.disabled=false;
   };
   recorder.onerror=()=>{if(attempt===generation){reset();status.textContent='Recording stopped unexpectedly. Try again.';}};
   recorder.start();
   record.textContent='Stop recording';
   record.disabled=false;
   status.textContent='Recording…';
   timer=win.setTimeout(finish,120000);
  }catch{
   if(attempt===generation){reset();status.textContent='The microphone couldn’t be opened.';}
  }
 };
 clear.onclick=reset;
 return {dismiss,reset};
}
