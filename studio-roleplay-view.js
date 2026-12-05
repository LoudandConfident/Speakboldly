import {STUDIO_TOPICS,STUDIO_SCENES,STUDIO_LEVELS,studioLevel,studioSceneVersion,studioPrompt,studioHistory,studioGuidedReply,createStudioSession} from './studio-roleplay-data.js?v=studio-practice-136';

export function createStudioRoleplay(doc,{engineFactory}){
 const win=doc.defaultView,el=(tag,text,cls)=>{const node=doc.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node;};
 const root=el('section',null,'studio-conversation'),heading=el('div',null,'studio-roleplay-heading');
 heading.append(el('h3','Step into a situation.'));
 root.append(heading,el('p','Choose a situation. Speak or type, then listen.','studio-roleplay-intro'));
 const topics=el('div',null,'studio-topic-tabs');topics.setAttribute('role','group');topics.setAttribute('aria-label','Conversation topics');let topic='everyday';const topicButtons=new Map();
 for(const value of STUDIO_TOPICS){const button=el('button',null,'studio-topic-tab');button.type='button';button.dataset.topic=value.id;button.setAttribute('aria-pressed',String(value.id===topic));button.append(el('span',value.title));if(value.pro)button.append(el('span','Pro service','studio-pro-badge'));topics.append(button);topicButtons.set(value.id,button);}
 const settings=el('div',null,'studio-conversation-settings'),sceneLabel=el('label','Your situation'),scene=el('select'),levelLabel=el('label','Your pace'),level=el('select');
 scene.setAttribute('aria-label','Conversation scene');level.setAttribute('aria-label','Conversation level');for(const value of STUDIO_LEVELS)level.append(new win.Option(value.title,value.id));sceneLabel.append(scene);levelLabel.append(level);settings.append(sceneLabel,levelLabel);
 const goal=el('p',null,'studio-conversation-goal'),proNote=el('p','Professional scenario · Free to try for now.','studio-professional-note');proNote.hidden=true;
 const timerRow=el('div',null,'studio-session-clock'),timer=el('strong','5:00'),timerHint=el('span','Starts with your first reply.');timer.setAttribute('role','timer');timer.setAttribute('aria-live','off');timer.setAttribute('aria-label','Practice time remaining');timerRow.append(timer,timerHint);
 const controls=el('div',null,'studio-conversation-controls'),ai=el('button','Try free AI','button small'),guided=el('button','Guided practice','button light small'),restart=el('button','Start again','button light small');for(const button of [ai,guided,restart])button.type='button';guided.setAttribute('aria-pressed','true');ai.setAttribute('aria-pressed','false');controls.append(ai,restart);
 const note=el('details',null,'studio-ai-details');note.append(el('summary','About free AI & guided practice'),el('p','Guided practice uses prepared prompts and works without an AI download. For replies that adapt to your words, try free AI: it runs on supported devices, with no paid account. First use downloads several hundred MB; Wi-Fi and an up-to-date Chrome or Edge browser are recommended. AI replies can be imperfect.','studio-ai-note'));
 const status=el('p','Ready to practise. Suggested replies are in Need help?.','studio-ai-status');status.setAttribute('role','status');const progress=el('progress');progress.max=1;progress.hidden=true;progress.setAttribute('aria-label','Downloading conversation model');
 const audioAvailable=Boolean(win.speechSynthesis&&win.SpeechSynthesisUtterance),audio=el('div',null,'studio-audio-controls'),accentLabel=el('label','Audio accent'),accent=el('select');accent.setAttribute('aria-label','Conversation audio accent');accent.append(new win.Option('British English','en-GB'),new win.Option('American English','en-US'));accentLabel.append(accent);accent.disabled=!audioAvailable;
 const autoLabel=el('label',null,'studio-auto-listen'),auto=el('input');auto.type='checkbox';auto.disabled=!audioAvailable;autoLabel.append(auto,doc.createTextNode('Read character replies aloud'));audio.append(accentLabel,autoLabel);
 const audioNote=el('p',audioAvailable?'Tap Listen on either side to hear the words. Audio uses your device’s available English voices.':'Read-aloud is unavailable in this browser. You can still type and practise aloud.','studio-audio-note');
 const log=el('div',null,'studio-conversation-log');log.setAttribute('role','log');log.setAttribute('aria-live','polite');log.setAttribute('aria-label','Practice conversation');
 const choices=el('div',null,'studio-response-choices'),form=el('form'),input=el('textarea'),send=el('button','Send reply','button small');input.rows=2;input.maxLength=600;input.required=true;input.placeholder='Your reply in English…';input.setAttribute('aria-label','Your conversation reply');send.type='submit';
 const help=el('details',null,'studio-guided-help');help.append(el('summary','Need help?'),el('p','Use a suggested reply, or switch back to prepared conversation practice.'),guided,choices);
 const replyActions=el('div',null,'studio-reply-actions');replyActions.append(help,send);form.append(input,replyActions);
 const dictation=el('p',null,'studio-dictation-tip'),mic=el('span',null,'studio-keyboard-mic');mic.innerHTML='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3" stroke="currentColor" stroke-width="1.6"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
 const dictationText=el('span');dictationText.append(el('strong','Prefer speaking? '),doc.createTextNode('Tap the microphone on your phone’s keyboard, speak English, check the text, then send. Available keyboards vary.'));dictation.append(mic,dictationText);
 const end=el('div',null,'studio-session-end');end.setAttribute('role','status');end.hidden=true;end.append(el('strong','That’s your practice, wrapped.'),el('p','Keep one useful expression. Try the scene again, or explore another situation.'));
 const audioSettings=el('details',null,'studio-audio-settings');audioSettings.append(el('summary','Audio options'),audio,audioNote);const sessionTools=el('div',null,'studio-session-tools');sessionTools.append(timerRow,audioSettings);
 root.append(topics,settings,goal,proNote,sessionTools,controls,note,status,progress,log,form,dictation,end);
 let loadController=null,engine=null,loading=false,busy=false,mode='guided',turn=0,generation=0,messages=[],tickHandle=null,ended=false,speakingButton=null,speechGeneration=0;
 const session=createStudioSession(level.value,{now:()=>win.Date.now()}),selected=()=>STUDIO_SCENES.find(value=>value.id===scene.value)||STUDIO_SCENES[0];
 function stopSpeech(){speechGeneration++;if(audioAvailable)win.speechSynthesis.cancel();if(speakingButton){speakingButton.textContent='Listen';speakingButton.setAttribute('aria-pressed','false');speakingButton=null;}}
 function speak(text,button){
  if(!audioAvailable)return;if(button&&speakingButton===button){stopSpeech();return;}stopSpeech();const ticket=speechGeneration,utterance=new win.SpeechSynthesisUtterance(text);utterance.lang=accent.value;utterance.rate=level.value==='simplified'?.9:1;const voices=win.speechSynthesis.getVoices(),matching=voices.filter(v=>v.lang.toLowerCase()===accent.value.toLowerCase());utterance.voice=matching.find(v=>/natural|google|microsoft/i.test(v.name))||matching[0]||voices.find(v=>/^en[-_]/i.test(v.lang))||null;
  if(button){speakingButton=button;button.textContent='Stop';button.setAttribute('aria-pressed','true');}const finish=()=>{if(ticket===speechGeneration&&button&&speakingButton===button){button.textContent='Listen';button.setAttribute('aria-pressed','false');speakingButton=null;}};utterance.onend=finish;utterance.onerror=()=>{finish();if(ticket===speechGeneration)audioNote.textContent='Read-aloud paused. Try Listen again, or continue speaking on your own.';};
  try{win.speechSynthesis.speak(utterance);}catch{finish();audioNote.textContent='Read-aloud is unavailable right now. You can still practise aloud.';}
 }
 function bubble(text,user=false,ready=true){
  const row=el('div',null,user?'studio-conversation-line is-learner':'studio-conversation-line'),body=el('p',text),listen=el('button','Listen','studio-line-listen');listen.type='button';listen.disabled=!audioAvailable||!ready;listen.setAttribute('aria-pressed','false');listen.setAttribute('aria-label',user?'Listen to your reply':'Listen to character reply');listen.onclick=()=>speak(body.textContent,listen);row.append(el('small',user?'You':mode==='ai'?'AI character':'Practice character'),body,listen);log.append(row);while(log.children.length>18)log.firstElementChild.remove();log.scrollTop=log.scrollHeight;return {body,listen};
 }
 function idle(value){busy=value;const locked=value||loading||ended;send.disabled=locked;input.disabled=locked;scene.disabled=level.disabled=value||loading;topicButtons.forEach(button=>button.disabled=value||loading);choices.querySelectorAll('button').forEach(button=>button.disabled=locked);}
 function clearTick(){if(tickHandle!==null)win.clearTimeout(tickHandle);tickHandle=null;}
 function refreshClock(){
  const seconds=Math.ceil(session.remaining/1000);timer.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');timerRow.dataset.phase=session.phase;timerHint.textContent=session.phase==='ready'?'Starts with your first reply.':session.phase==='paused'?'Paused · resumes with your next reply.':session.phase==='complete'?'Practice complete.':'Your time to practise.';
 }
 function finishSession(){if(ended)return;ended=true;generation++;engine?.interrupt();stopSpeech();clearTick();session.pause();refreshClock();choices.hidden=true;end.hidden=false;idle(false);}
 function tick(){clearTick();refreshClock();if(session.phase==='complete'){finishSession();return;}if(session.phase==='running')tickHandle=win.setTimeout(tick,250);}
 function pauseClock(){session.pause();clearTick();refreshClock();}
 function reset(){
  generation++;engine?.interrupt();stopSpeech();clearTick();session.reset(level.value);levelLabel.firstChild.textContent='Your pace · '+studioLevel(level.value).minutes+' min';ended=false;end.hidden=true;messages=[];turn=0;idle(false);log.replaceChildren();choices.replaceChildren();choices.hidden=false;goal.textContent=selected().goal;proNote.hidden=!selected().pro;refreshClock();const version=studioSceneVersion(selected(),level.value);messages.push({role:'assistant',content:version.opening});bubble(version.opening);for(const text of version.choices){const choice=el('button',text);choice.type='button';choice.onclick=()=>{input.value=text;form.requestSubmit();};choices.append(choice);}input.value='';
 }
 function fillScenes(){scene.replaceChildren();for(const value of STUDIO_SCENES.filter(value=>value.topic===topic))scene.append(new win.Option(value.title,value.id));topicButtons.forEach((button,key)=>button.setAttribute('aria-pressed',String(key===topic)));}
 for(const [key,button]of topicButtons)button.onclick=()=>{topic=key;fillScenes();reset();};
 async function submit(){
  if(busy||loading||ended||!input.value.trim())return;if(session.phase==='complete'){finishSession();return;}session.start();tick();const ticket=generation,text=input.value.trim();messages.push({role:'user',content:text});bubble(text,true);input.value='';choices.hidden=true;idle(true);
  try{let answer,target;if(mode==='ai'&&engine){target=bubble('…',false,false);answer=await engine.reply([{role:'system',content:studioPrompt(selected(),level.value)},...studioHistory(messages)],value=>{if(ticket===generation){target.body.textContent=value||'…';log.scrollTop=log.scrollHeight;}});if(ticket!==generation)return;if(!answer)throw Error('Paused');target.body.textContent=answer;target.listen.disabled=!audioAvailable;}else{answer=studioGuidedReply(selected(),level.value,text,turn++);target=bubble(answer);}messages.push({role:'assistant',content:answer});if(auto.checked&&!doc.hidden)speak(answer,target.listen);}
  catch(error){if(ticket===generation)status.textContent='The conversation paused. Try again, or choose Guided practice.';}finally{if(ticket===generation)idle(false);}
 }
 form.onsubmit=event=>{event.preventDefault();if(form.reportValidity())submit();};input.onkeydown=event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing){event.preventDefault();form.requestSubmit();}};scene.onchange=level.onchange=reset;
 restart.onclick=()=>{if(loading){generation++;loadController?.abort();loadController=null;loading=false;ai.disabled=false;progress.hidden=true;status.textContent='Ready to practise. Suggested replies are in Need help?.';}reset();};
 function modeButtons(){guided.setAttribute('aria-pressed',String(mode==='guided'));ai.setAttribute('aria-pressed',String(mode==='ai'));}
 ai.onclick=async()=>{
  if(loading)return;pauseClock();if(engine){mode='ai';modeButtons();status.textContent='On-device AI · AI replies can be imperfect.';reset();return;}loading=true;const controller=new win.AbortController();loadController=controller;const ticket=++generation;ai.disabled=true;progress.hidden=false;status.textContent='Checking your device…';idle(true);stopSpeech();
  try{const loaded=await engineFactory(win,(text,value)=>{if(ticket===generation){status.textContent='Preparing on-device AI… '+Math.round(Math.max(0,Math.min(1,value||0))*100)+'%';progress.value=value||0;}},{signal:controller.signal});if(ticket!==generation){await loaded.dispose();return;}engine=loaded;mode='ai';modeButtons();ai.textContent='AI is ready';status.textContent='On-device AI · AI replies can be imperfect.';reset();}
  catch(error){if(ticket===generation)status.textContent=/browser|device|Guided/.test(error.message)?error.message:'The model could not load. Check your connection or try Guided practice.';}
  finally{if(loadController===controller){loadController=null;loading=false;progress.hidden=true;ai.disabled=false;idle(false);}}
 };
 guided.onclick=()=>{generation++;loadController?.abort();loadController=null;loading=false;ai.disabled=false;progress.hidden=true;engine?.interrupt();mode='guided';modeButtons();status.textContent='Guided practice · prepared prompts to help you keep speaking.';reset();};
 auto.onchange=()=>{if(!auto.checked)stopSpeech();};accent.onchange=stopSpeech;
 const stop=()=>{const paused=mode==='ai'||loading;generation++;loadController?.abort();loadController=null;engine?.interrupt();if(engine){engine.dispose().catch(()=>{});engine=null;}loading=false;mode='guided';modeButtons();ai.disabled=false;ai.textContent='Try free AI';progress.hidden=true;pauseClock();stopSpeech();idle(false);status.textContent=paused?'AI paused. Guided practice is ready; choose Try free AI to start it again.':'Ready to practise. Suggested replies are in Need help?.';};
 function open(){
  topic=STUDIO_TOPICS[0].id;
  level.value=STUDIO_LEVELS[0].id;
  accent.value='en-GB';
  auto.checked=false;
  audioSettings.open=false;
  note.open=false;
  help.open=false;
  fillScenes();
  reset();
 }
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden){pauseClock();stopSpeech();}});
 open();
 return {root,stop,open};
}
