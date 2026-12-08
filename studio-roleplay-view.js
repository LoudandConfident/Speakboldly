import {STUDIO_TOPICS,STUDIO_LEVELS,createGuidedConversation} from './studio-roleplay-data.js?v=guided-room-1';

export function createStudioRoleplay(doc){
 const win=doc.defaultView,el=(tag,text,cls)=>{
  const node=doc.createElement(tag);
  if(text)node.textContent=text;
  if(cls)node.className=cls;
  return node;
 };
 const button=(text,cls='button light small')=>{
  const node=el('button',text,cls);
  node.type='button';
  return node;
 };
 const root=el('section',null,'studio-conversation');
 const intro=el('ol',null,'studio-activity-instructions');
 for(const line of [
  'Choose Everyday, Travel or Business and pick Simplified or Advanced.',
  'Read or listen to the character’s question. Tap the microphone and answer aloud, or type your reply.',
  'Check your words, then send. Open Guided practice for examples that match the current question.'
 ])intro.append(el('li',line));
 const settings=el('div',null,'studio-conversation-settings');
 function selector(name,options){
  const label=el('label',name),select=el('select');
  for(const option of options)select.append(new win.Option(option.title,option.id));
  label.append(select);
  settings.append(label);
  return select;
 }
 const topic=selector('Topic',STUDIO_TOPICS),level=selector('Level',STUDIO_LEVELS);
 const log=el('div',null,'studio-conversation-log');
 log.setAttribute('role','log');
 log.setAttribute('aria-label','Practice conversation');
 const help=el('details',null,'studio-guided-help studio-reply-help');
 const choices=el('div',null,'studio-response-choices');
 help.append(el('summary','Guided practice'),el('p','Try one of these replies, or use it to start your own.'),choices);
 const form=el('form'),input=el('textarea'),label=el('label','Your reply');
 input.rows=2;
 input.maxLength=600;
 input.required=true;
 label.append(input);
 const actions=el('div',null,'studio-reply-actions');
 const mic=button('Speak your reply'),send=button('Send reply','button small'),restart=button('Start again');
 mic.classList.add('studio-speak-reply');
 const icon=doc.createElementNS('http://www.w3.org/2000/svg','svg');
 icon.setAttribute('viewBox','0 0 24 24');
 icon.setAttribute('aria-hidden','true');
 icon.innerHTML='<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/>';
 const micLabel=el('span',mic.textContent);
 mic.replaceChildren(icon,micLabel);
 mic.setAttribute('aria-pressed','false');
 send.type='submit';
 actions.append(mic,send);
 const status=el('p',null,'studio-input-status');
 status.setAttribute('role','status');
 form.append(label,actions);
 root.append(el('h3','Roleplay Room'),intro,settings,restart,log,help,form,status);

 const Recognition=win.SpeechRecognition||win.webkitSpeechRecognition;
 const speech=win.SpeechSynthesisUtterance&&win.speechSynthesis;
 let recognition=null,conversation;
 function releaseMic(cancel=false){
  const recording=recognition;
  recognition=null;
  if(recording&&cancel)recording.abort();
  micLabel.textContent='Speak your reply';
  mic.setAttribute('aria-pressed','false');
 }
 mic.onclick=()=>{
  if(recognition){recognition.stop();return;}
  if(!Recognition){
   status.textContent='This browser can’t transcribe from this button. Use your keyboard’s microphone if available, or speak aloud and type your reply.';
   input.focus();
   return;
  }
  speech?.cancel();
  const recording=new Recognition(),draft=input.value;
  recognition=recording;
  recording.lang='en-US';
  recording.interimResults=true;
  recording.onresult=event=>{
   if(recognition!==recording)return;
   const spoken=Array.from(event.results,result=>result[0].transcript).join(' ');
   input.value=[draft.trim(),spoken.trim()].filter(Boolean).join(' ').slice(0,input.maxLength);
  };
  recording.onerror=()=>{
   if(recognition===recording){
    releaseMic();
    status.textContent='The microphone couldn’t capture your reply. Try again or type it below.';
   }
  };
  recording.onend=()=>{
   if(recognition===recording){
    releaseMic();
    status.textContent=input.value.trim()?'Check the text, then send your reply.':'Try speaking again, or type your reply.';
   }
  };
  try{
   recording.start();
   micLabel.textContent='Stop listening';
   mic.setAttribute('aria-pressed','true');
   status.textContent='Speak now. Your words will appear in the reply box.';
  }catch{
   releaseMic();
   status.textContent='The microphone couldn’t start. You can type your reply.';
  }
 };

 function bubble(text,learner=false){
  const row=el('div',null,'studio-conversation-line'+(learner?' is-learner':''));
  row.append(el('small',learner?'You':conversation.role),el('p',text));
  if(!learner&&speech){
   const listen=button('Listen','studio-line-listen');
   listen.onclick=()=>{
    releaseMic(true);
    speech.cancel();
    const spoken=new win.SpeechSynthesisUtterance(text);
    spoken.lang='en-GB';
    spoken.rate=level.value==='simplified'?.9:1;
    speech.speak(spoken);
   };
   row.append(listen);
  }
  log.append(row);
  log.scrollTop=log.scrollHeight;
 }
 function refreshHelp(){
  choices.replaceChildren();
  help.hidden=conversation.complete;
  form.hidden=conversation.complete;
  for(const suggestion of conversation.suggestions){
   const example=button(suggestion,'');
   example.onclick=()=>{
    releaseMic(true);
    input.value=suggestion;
    input.focus();
   };
   choices.append(example);
  }
 }
 function stop(){
  releaseMic(true);
  speech?.cancel();
 }
 function resetConversation(){
  stop();
  conversation=createGuidedConversation(topic.value,level.value);
  log.replaceChildren();
  input.value='';
  status.textContent='';
  help.open=false;
  bubble(conversation.question());
  refreshHelp();
 }
 form.onsubmit=event=>{
  event.preventDefault();
  const reply=input.value.trim();
  if(!reply||conversation.complete)return;
  stop();
  bubble(reply,true);
  input.value='';
  status.textContent='';
  bubble(conversation.reply(reply));
  refreshHelp();
 };
 function open(){
  topic.value=STUDIO_TOPICS[0].id;
  level.value=STUDIO_LEVELS[0].id;
  resetConversation();
 }
 topic.onchange=level.onchange=restart.onclick=resetConversation;
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)stop();});
 win.addEventListener('pagehide',stop);
 win.addEventListener('pageshow',event=>{if(event.persisted&&!root.closest('[hidden]'))open();});
 open();
 return {root,open,stop};
}
