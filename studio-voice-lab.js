import {VOICE_MINUTE,voiceDateKey,loadVoiceDay,voiceForAccent,voiceSpeechChunks} from './studio-voice-data.js?v=one-adventure-1';

export function createVoiceLab(doc,{onReview}={}){
 const win=doc.defaultView;
 const el=(tag,text,cls)=>{
  const node=doc.createElement(tag);
  if(text)node.textContent=text;
  if(cls)node.className=cls;
  return node;
 };
 const button=(text,primary=false)=>{
  const node=el('button',text,primary?'button small':'button light small');
  node.type='button';
  return node;
 };
 const root=el('div',null,'studio-voice-lab');
 const heading=el('h3','Voice Lab');
 const instructions=el('ol',null,'studio-activity-instructions');
 for(const line of [
  'Read the prompt. Tap Start speaking and talk for one minute.',
  'Tap Finish speaking, then Review my words. Listen to your recording and compare it with the transcript. Edit any words the browser missed.',
  'Tap Listen US or Listen UK to hear the same words in that accent. Compare the sounds, stress and rhythm with your recording.',
  'Tap Repeat and say it again, matching the accent you just heard.'
 ])instructions.append(el('li',line));
 const speakPanel=el('section',null,'voice-practice-card');
 const topic=el('h4'),prompt=el('p',null,'voice-prompt');
 const clock=el('strong','1:00','voice-minute-clock');
 clock.setAttribute('role','timer');
 clock.setAttribute('aria-label','Speaking time remaining');
 const speak=button('Start speaking',true),spoke=button('Finish speaking',true),next=button('Review my words',true);
 const speakingActions=el('div',null,'voice-actions');
 speakingActions.append(speak,spoke,next);
 speakPanel.append(el('p','Your one-minute prompt','voice-note voice-prompt-label'),topic,prompt,clock,speakingActions);

 const liveTranscript=el('div',null,'voice-live-transcript');
 const liveWords=el('p','Listening for words…');
 liveTranscript.hidden=true;
 liveTranscript.append(el('strong','Words recognized so far'),liveWords);
 speakPanel.append(liveTranscript);

 const review=el('section',null,'voice-practice-card');
 const reviewHeading=el('h4','Your words');
 reviewHeading.tabIndex=-1;
 const transcript=el('p',null,'voice-transcript');
 const original=el('details',null,'voice-original');
 const originalText=el('p',null,'voice-transcript');
 original.append(el('summary','What the browser heard'),originalText);
 const editor=el('form',null,'voice-editor');
 const label=el('label','Your transcript');
 const text=el('textarea');
 text.rows=5;
 text.maxLength=6000;
 text.placeholder='Type what you said or use your keyboard’s English dictation.';
 label.append(text);
 const saveEdit=button('Save',true),cancelEdit=button('Cancel');
 saveEdit.type='submit';
 const editActions=el('div',null,'voice-actions');
 editActions.append(saveEdit,cancelEdit);
 editor.append(label,editActions);
 const edit=button('Edit'),us=button('Listen US'),uk=button('Listen UK'),repeat=button('Repeat',true);
 const actions=el('div',null,'voice-actions');
 actions.append(edit,us,uk,repeat);
 const ownAudio=el('label','Your recording','voice-own-playback');
 const audio=el('audio');
 audio.controls=true;
 audio.preload='none';
 ownAudio.append(audio);
 const repeatClock=el('strong',null,'voice-minute-clock');
 repeatClock.setAttribute('role','timer');
 repeatClock.setAttribute('aria-label','Repeat time remaining');
 const repeatNotes=el('p',null,'voice-repeat-notes');
 const voiceNote=el('p',null,'voice-note');
 review.append(reviewHeading,transcript,original,ownAudio,editor,actions,repeatClock,repeatNotes,voiceNote);

 const status=el('p',null,'voice-lab-status');
 status.setAttribute('role','status');
 const about=el('details',null,'voice-lab-about');
 about.append(el('summary','About transcription and audio'),el('p','Your browser may mishear words and may use an online transcription service. US and UK playback uses synthetic voices. You can compare what you recorded, what the browser heard, and what you edited. The transcript and recordings reset when you leave Voice Lab.'));
 root.append(heading,instructions,speakPanel,review,status,about);

 const Mic=win.SpeechRecognition||win.webkitSpeechRecognition;
 const canRecord=Boolean(win.MediaRecorder&&win.navigator.mediaDevices?.getUserMedia);
 const synth=win.SpeechSynthesisUtterance?win.speechSynthesis:null;
 let state,capture=null,timer=null,editing=false,active=true;
 let recordingUrl='',speechToken=0,currentAccent=null;
 const now=()=>win.Date.now();
 const task=()=>state.task;

 function readDay(){state=loadVoiceDay(null,new win.Date());}
 function resetDay(){
  if(state.date===voiceDateKey(new win.Date()))return;
  stop();
  active=true;
  editing=false;
  clearRecording();
  readDay();
  status.textContent='';
  render();
 }
 function clearRecording(){
  audio.pause();
  audio.removeAttribute('src');
  if(recordingUrl)win.URL.revokeObjectURL(recordingUrl);
  recordingUrl='';
 }
 function stopSpeech(){
  speechToken++;
  if(currentAccent)synth?.cancel();
  currentAccent=null;
  us.textContent='Listen US';
  uk.textContent='Listen UK';
 }
 function timeLabel(ms){
  const seconds=Math.ceil(Math.max(0,ms)/1000);
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
 }
 function accentVoice(accent){return voiceForAccent(synth?.getVoices()||[],accent);}
 function refreshVoices(){
  const hasText=Boolean(task().text.trim());
  const usVoice=accentVoice('us'),ukVoice=accentVoice('uk');
  us.disabled=Boolean(capture)||!hasText||!usVoice;
  uk.disabled=Boolean(capture)||!hasText||!ukVoice;
  voiceNote.hidden=!hasText||Boolean(usVoice&&ukVoice);
  voiceNote.textContent=!usVoice&&!ukVoice?'US and UK read-aloud are unavailable on this device.':
   !usVoice?'US read-aloud is unavailable on this device.':'UK read-aloud is unavailable on this device.';
 }
 function updateLiveTranscript(){
  liveTranscript.hidden=!capture||!Mic||capture.noTranscription;
  if(liveTranscript.hidden)return;
  const parent=capture.kind==='repeat'?review:speakPanel;
  if(liveTranscript.parentElement!==parent){
   if(parent===review)repeatClock.after(liveTranscript);
   else speakPanel.append(liveTranscript);
  }
  const previous=capture.kind==='speak'?task().transcript:'';
  liveWords.textContent=[previous,capture.finalText].filter(Boolean).join(' ')||'Listening for words…';
 }
 function render(){
  const t=task();
  updateLiveTranscript();
  root.dataset.stage=t.reviewed?'review':'speak';
  speakPanel.hidden=t.reviewed;
  review.hidden=!t.reviewed;
  topic.textContent=t.title;
  prompt.textContent=t.prompt;
  clock.textContent=timeLabel(VOICE_MINUTE-t.spokenMs);
  speak.hidden=Boolean(capture)||t.spoken||t.spokenMs>=VOICE_MINUTE;
  spoke.hidden=t.spoken||(!capture&&t.spokenMs<VOICE_MINUTE);
  spoke.disabled=Boolean(capture&&(capture.started===null||capture.stopping));
  next.hidden=!t.spoken||Boolean(capture);
  transcript.hidden=editing;
  transcript.textContent=t.text||'No words were transcribed. Tap Edit to add what you said.';
  original.hidden=editing||!t.transcript||t.transcript===t.text;
  originalText.textContent=t.transcript;
  ownAudio.hidden=!recordingUrl||Boolean(capture);
  editor.hidden=!editing;
  actions.hidden=editing;
  edit.disabled=Boolean(capture);
  repeat.textContent=capture?.kind==='repeat'?'I repeated':'Repeat';
  repeat.disabled=Boolean(capture&&(capture.started===null||capture.stopping));
  repeatClock.hidden=capture?.kind!=='repeat';
  repeatNotes.hidden=editing||Boolean(capture)||!t.repeated;
  repeatNotes.textContent=t.repeatText?'On your repeat, the browser heard: '+t.repeatText:'You’ve repeated the practice. You can try again any time today.';
  refreshVoices();
 }
 function updateClock(){
  const op=capture;
  if(!op||op.started===null||op.stopping)return;
  const remaining=op.limit-(now()-op.started);
  (op.kind==='speak'?clock:repeatClock).textContent=timeLabel(remaining);
  if(remaining<=0)finishCapture();
  else timer=win.setTimeout(updateClock,200);
 }
 function transcribe(op){
  if(!Mic||op.noTranscription||op.stopping||capture!==op)return;
  const recognition=new Mic(),prefix=op.finalText;
  op.recognition=recognition;
  recognition.lang='en-US';
  recognition.continuous=true;
  recognition.interimResults=true;
  recognition.onresult=event=>{
   if(capture!==op||op.recognition!==recognition)return;
   const final=Array.from(event.results)
    .filter(result=>result.isFinal)
    .map(result=>result[0].transcript.trim());
   op.finalText=[prefix,...final].filter(Boolean).join(' ').slice(0,6000);
   updateLiveTranscript();
  };
  recognition.onerror=event=>{
   if(capture!==op||op.recognition!==recognition||op.stopping||['no-speech','aborted'].includes(event.error))return;
   op.noTranscription=true;
   updateLiveTranscript();
   status.textContent='Automatic transcription is unavailable. You can add your words after speaking.';
  };
  recognition.onend=()=>{
   if(capture!==op||op.recognition!==recognition)return;
   op.recognition=null;
   if(op.stopping)completeCapture(op);
   else if(op.restarts++<10){
    win.setTimeout(()=>transcribe(op),150);
   }
  };
  try{recognition.start();}catch{op.recognition=null;op.noTranscription=true;}
 }
 function record(op,stream){
  op.stream=stream;
  try{
   const recorder=new win.MediaRecorder(stream),chunks=[];
   op.recorder=recorder;
   recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data);};
   recorder.onstop=()=>{
    if(!active||op.kind!=='speak'||state.task!==op.task||!chunks.length)return;
    clearRecording();
    recordingUrl=win.URL.createObjectURL(new win.Blob(chunks,{type:recorder.mimeType||chunks[0].type}));
    audio.src=recordingUrl;
    render();
   };
   recorder.start();
  }catch{}
 }
 async function startCapture(kind){
  resetDay();
  if(capture||(kind==='speak'&&task().spoken)||(kind==='repeat'&&!task().reviewed))return;
  stopSpeech();
  audio.pause();
  const limit=kind==='speak'?VOICE_MINUTE-task().spokenMs:VOICE_MINUTE;
  const op={kind,task:task(),limit,started:null,finalText:'',restarts:0,acknowledged:false};
  capture=op;
  render();
  status.textContent=canRecord?'Opening your microphone…':'';
  if(canRecord){
   try{
    const stream=await win.navigator.mediaDevices.getUserMedia({audio:true});
    if(capture!==op){stream.getTracks().forEach(track=>track.stop());return;}
    record(op,stream);
   }catch{
    op.noTranscription=true;
   }
  }
  if(capture!==op)return;
  op.started=now();
  transcribe(op);
  render();
  status.textContent=op.recognition||op.recorder?'Speak naturally. Pauses are okay.':'The timer is running. Speak aloud and add your words afterwards.';
  updateClock();
 }
 function completeCapture(op){
  if(capture!==op)return;
  win.clearTimeout(op.grace);
  capture=null;
  const t=op.task;
  const heard=op.finalText;
  const elapsed=op.started===null?0:Math.min(op.limit,Math.max(0,op.ended-op.started));
  if(op.kind==='speak'){
   t.spokenMs=Math.min(VOICE_MINUTE,t.spokenMs+elapsed);
   if(heard){
    t.transcript=[t.transcript,heard].filter(Boolean).join(' ').slice(0,6000);
    t.text=t.transcript;
   }
   t.spoken=op.acknowledged;
  }else if(op.acknowledged||elapsed>=op.limit){
   t.repeatText=heard.slice(0,6000);
   t.repeated=true;
  }
  render();
  if(!active)return;
  if(op.kind==='speak'){
   status.textContent=t.spoken?'':t.spokenMs>=VOICE_MINUTE?'Time’s up. Tap Finish speaking to review your words.':'';
   if(t.spoken)next.focus({preventScroll:true});
   else if(t.spokenMs>=VOICE_MINUTE)spoke.focus({preventScroll:true});
  }else{
   status.textContent='';
   repeat.focus({preventScroll:true});
  }
 }
 function finishCapture({acknowledged=false,leaving=false}={}){
  const op=capture;
  if(!op)return;
  if(!op.stopping){
   op.stopping=true;
   op.acknowledged=acknowledged;
   op.ended=now();
   win.clearTimeout(timer);
   if(op.recorder?.state==='recording')op.recorder.stop();
   op.stream?.getTracks().forEach(track=>track.stop());
   render();
   try{
    if(leaving)op.recognition?.abort();
    else op.recognition?.stop();
   }catch{}
  }
  if(leaving||!op.recognition)completeCapture(op);
  else if(capture===op)op.grace=win.setTimeout(()=>completeCapture(op),600);
 }
 function listen(accent){
  resetDay();
  if(capture||!task().reviewed)return;
  if(currentAccent===accent){stopSpeech();return;}
  const voice=accentVoice(accent),chunks=voiceSpeechChunks(task().text);
  if(!voice||!chunks.length)return;
  stopSpeech();
  audio.pause();
  const ticket=speechToken;
  currentAccent=accent;
  (accent==='us'?us:uk).textContent=accent==='us'?'Stop US':'Stop UK';
  let position=0;
  function readNext(){
   if(ticket!==speechToken)return;
   if(position===chunks.length){stopSpeech();return;}
   const utterance=new win.SpeechSynthesisUtterance(chunks[position++]);
   utterance.voice=voice;
   utterance.lang=accent==='us'?'en-US':'en-GB';
   utterance.rate=.92;
   utterance.onend=readNext;
   utterance.onerror=failed;
   try{synth.speak(utterance);}catch{failed();}
  }
  function failed(){
   if(ticket!==speechToken)return;
   stopSpeech();
   status.textContent='Read-aloud stopped. Tap Listen to try again.';
  }
  status.textContent='';
  readNext();
 }
 function close(){
  stop();
  clearRecording();
  editing=false;
  original.open=false;
  about.open=false;
  state=loadVoiceDay(null,new win.Date());
  status.textContent='';
  render();
 }
 function stop(){
  active=false;
  stopSpeech();
  audio.pause();
  finishCapture({leaving:true});
 }

 speak.onclick=()=>startCapture('speak');
 spoke.onclick=()=>{
  resetDay();
  if(capture){finishCapture({acknowledged:true});return;}
  if(task().spokenMs<VOICE_MINUTE)return;
  task().spoken=true;
  status.textContent='';
  render();
  next.focus({preventScroll:true});
 };
 function showReview(reviewed){
  resetDay();
  if(!task().spoken)return;
  stopSpeech();
  audio.pause();
  editing=false;
  task().reviewed=reviewed;
  render();
  (reviewed?reviewHeading:next).focus({preventScroll:true});
 }
 next.onclick=()=>{if(onReview)onReview();else showReview(true);};
 edit.onclick=()=>{
  stopSpeech();
  audio.pause();
  editing=true;
  text.value=task().text;
  render();
  text.focus();
 };
 function closeEditor(){
  editing=false;
  render();
  edit.focus({preventScroll:true});
 }
 editor.onsubmit=event=>{
  event.preventDefault();
  resetDay();
  if(!editing)return;
  task().text=text.value.trim().slice(0,6000);
  closeEditor();
 };
 cancelEdit.onclick=closeEditor;
 us.onclick=()=>listen('us');
 uk.onclick=()=>listen('uk');
 audio.onplay=stopSpeech;
 repeat.onclick=()=>capture?finishCapture({acknowledged:true}):startCapture('repeat');

 doc.addEventListener('visibilitychange',()=>{
  if(doc.hidden)stop();
  else if(!root.closest('[hidden]')){active=true;resetDay();refreshVoices();}
 });
 win.addEventListener('pagehide',close);
 win.addEventListener('pageshow',()=>{if(!root.closest('[hidden]'))active=true;});
 synth?.addEventListener?.('voiceschanged',()=>{if(active)refreshVoices();});
 readDay();
 render();
 return {root,close,showReview,open(){active=true;resetDay();render();}};
}
