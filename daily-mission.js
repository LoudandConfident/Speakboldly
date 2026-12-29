import {createLearningCalendar,firstMissionDate,learningProgress,validLearningDate} from './learning-progress.js';
import {learningIntro} from './learning-editorial.js';
import {createLearningStepHistory} from './learning-step-history.js?v=ready-hub-1';
import {openSection} from './section-navigation.js?v=same-tab-112';
import {accentSelect,voiceForAccent,readyAccentVoice} from './english-accents.js?v=natural-priority-21';
import {idiomForDate} from './daily-idiom.js?v=seven-side-3';
import {createDictation} from './daily-dictation.js?v=learning-activities-1';
import {grammarName,completionChoice,normalizePractice} from './daily-challenge-tools.js?v=illustrated-1';
import {dailyMissionSet} from './daily-mission-set.js?v=level-topics-3';
import {cairoMissionDate,missionLevels,readMissionState,writeMissionState} from './daily-mission-data.js?v=five-practices';
export function initializeDailyMission(doc,win=doc.defaultView){
 const host=doc.querySelector('#daily-mission');if(!host||host.dataset.initialized)return;host.dataset.initialized='true';host.classList.add('daily-seven','daily-step-layout');
 const el=(tag,text,cls)=>{const node=doc.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node;};
 let state;try{state=readMissionState(win.localStorage);}catch{state={name:'',level:'foundation',days:{}};}
 let ready;
 const store=learningProgress(doc);
 const today=()=>cairoMissionDate(new win.Date());
 const requested=store.takeMission()||new URL(win.location.href).searchParams.get('mission');
 const validDay=value=>validLearningDate(value)&&value>=firstMissionDate&&value<=today();
 let audioGeneration=0;let missionOpen=false;let writing;let day=validDay(requested)?requested:today(),playing=false,activeButton=null,mission,renderTicket=0;
 const levelLabel=el('label','Choose your level'),level=el('select');for(const [key,text]of Object.entries(missionLevels)){const option=el('option',text);option.value=key;level.append(option);}level.value=state.level;levelLabel.append(level);
 const voice=accentSelect(doc,'Daily Challenge reading accent'),voiceLabel=el('label','Reading accent');voiceLabel.append(voice);const controls=el('div',null,'daily-reading-controls');controls.append(levelLabel,voiceLabel);
 voice.onchange=()=>stop();
 const content=el('div',null,'daily-content');
 const status=el('p',null,'daily-mission-status');
 status.setAttribute('role','status');
 const studio=el('div',null,'daily-challenge-main');
 studio.append(status,content);

 const idiomBox=el('details',null,'daily-challenge-idiom');
 function renderIdiom(){
  const item=idiomForDate(new win.Date());
  const summary=el('summary');
  summary.append(el('span','Today’s'),doc.createTextNode(' '),el('span','idiom'));
  const idiom=el('div',null,'daily-idiom-note');
  const meaning=el('p'),example=el('p');
  meaning.append(el('strong','Meaning '),doc.createTextNode(item.meaning));
  example.append(el('strong','Example '),doc.createTextNode(item.example));
  idiom.append(el('h4',item.expression),meaning,example);
  idiomBox.replaceChildren(summary,idiom);
 }
 renderIdiom();
 const intro=learningIntro(doc,{title:'Daily Challenge',description:'A little English, one step at a time.',art:'daily'});
 const ask=el('button','Ask your coach','button light small');
 ask.type='button';
 ask.onclick=()=>openSection(doc,'students-portal/student/contact');
 const calendar=createLearningCalendar(doc,{missions:true,onSelect:selected=>{
  if(!validDay(selected)||selected===day)return;
  day=selected;dates.open=false;render();
 }});
 calendar.select(day);
 const dates=el('details',null,'daily-step-settings'),settings=el('details',null,'daily-step-settings');
 const dayLabel=el('summary','Choose a date');
 dates.append(dayLabel,calendar.root);
 settings.append(el('summary','Level & reading accent'),controls);
 const options=el('div',null,'daily-step-options');options.append(settings,dates);
 const history=createLearningStepHistory(doc,'mission',0,index=>showStep?.(index,true));
 let showStep;
 doc.addEventListener('learning-step-back',event=>{
  if(event.detail==='mission'&&history.back())event.preventDefault();
 });
 host.replaceChildren(intro,options,studio);
 function save(){try{const fresh=readMissionState(win.localStorage);fresh.level=state.level;fresh.name='';writeMissionState(win.localStorage,fresh);state=fresh;status.textContent='';}catch{status.textContent='Your browser could not remember this level. You can still use today’s mission.';}}
 function stop(){audioGeneration++;writing?.stop?.();win.speechSynthesis?.cancel();playing=false;if(activeButton)activeButton.textContent=activeButton.dataset.label||'Listen';activeButton=null;}
 function audioButton(text,spoken,before){const button=el('button',text,'button light small');button.type='button';button.dataset.label=text;button.onclick=async()=>{if(playing&&activeButton===button){stop();return;}stop();before?.();if(!win.speechSynthesis||!win.SpeechSynthesisUtterance){status.textContent='Read-aloud audio is unavailable in this browser. Use the paragraph as your transcript.';return;}const ticket=audioGeneration;activeButton=button;playing=true;button.textContent='Preparing audio…';const selectedVoice=await readyAccentVoice(win.speechSynthesis,voice.value);if(ticket!==audioGeneration||host.hidden||!button.isConnected)return;const speech=new win.SpeechSynthesisUtterance(spoken);speech.lang=voice.value;speech.pitch=1;speech.volume=1;if(selectedVoice){speech.voice=selectedVoice;speech.lang=selectedVoice.lang;}speech.rate=state.level==='foundation'?.94:state.level==='developing'?.98:1;activeButton=button;playing=true;button.textContent='Stop';speech.onend=()=>{if(activeButton===button)stop();};speech.onerror=event=>{if(activeButton!==button)return;stop();if(!['canceled','interrupted'].includes(event.error))status.textContent='Audio could not play. You can still read the paragraph and practise aloud.';};win.speechSynthesis.speak(speech);};return button;}
 function render(){
  dayLabel.textContent=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'))+' · Change date';
  ready=renderChallenge();
  return ready;
 }
 async function renderChallenge(){
  const ticket=++renderTicket;stop();writing?.destroy();content.replaceChildren();status.textContent='Loading your Daily Challenge…';
  try{const loaded=await dailyMissionSet(day,state.level);if(ticket!==renderTicket)return;mission={...loaded,paragraphs:loaded.paragraphs};mission.transcript=mission.paragraphs.join(' ');status.textContent='';}
  catch(error){if(ticket!==renderTicket)return;status.textContent='This mission could not load. Check your connection and try again.';const retry=el('button','Try again','button small');retry.type='button';retry.onclick=render;content.append(retry);return;}
  const attemptDay=day;
  const checks=['try','fix','dictation'];
  function track(step){
   const saved=store.records().find(item=>item.id==='mission:'+attemptDay)?.steps||[];
   if(!saved.includes(step))store.mission(attemptDay,step);
   if(checks.every(check=>check===step||saved.includes(check))&&!saved.includes('complete')){
    store.mission(attemptDay,'complete');
    doc.dispatchEvent(new win.CustomEvent('sb-learning-mission-complete',{detail:attemptDay}));
   }
  }
  const readInstruction='Read the paragraph after listening. Try to say the words the same way you heard them.';
  const steps=[];
  const title=el('div',null,'daily-task-heading');title.append(el('h4',mission.title));content.append(title);const practices=el('div',null,'mission-practices');const tips={'Hear it':'Listen once without reading. What is happening? Listen again and copy the speaker’s rhythm.','Read it':readInstruction,'Learn it':'Notice the useful phrase. Say the example, then make your own sentence with it.','Build it':'Look at the grammar pattern. Say the example and change one detail to make it about you.','Try it':'Choose the word that completes the expression from Learn it. Read the feedback after you choose.','Fix it':'Type the whole corrected sentence. For example: “she can speaks english” → “She can speak English.” Check the grammar, capitals and final punctuation.','Nail it':'Play the short clip and type exactly what you hear. Replay as needed, then press Check my dictation. If the clip ends mid-sentence, do not add words you did not hear.'};const activity=name=>{const section=el('section',null,'mission-practice');section.dataset.challengeStep=name;const row=el('div',null,'challenge-step-heading');const heading=el('h4',name);heading.tabIndex=-1;row.append(heading);section.append(row);practices.append(section);steps.push(section);return section;};
  const instruction=(label,copy,cls)=>{const paragraph=el('p',null,cls);paragraph.append(el('strong',label+' '),doc.createTextNode(copy));return paragraph;};
  const example=(copy,phrase='')=>{const paragraph=instruction('Example:', '', 'daily-language-example'),index=phrase?copy.toLowerCase().indexOf(phrase.toLowerCase()):-1;if(index>=0)paragraph.append(doc.createTextNode(copy.slice(0,index)),el('strong',copy.slice(index,index+phrase.length)),doc.createTextNode(copy.slice(index+phrase.length)));else paragraph.append(doc.createTextNode(copy));return paragraph;};
  const hear=activity('Hear it');hear.append(instruction('Listen first:', 'What is the scene about? Listen once before reading.'),audioButton('Listen to the paragraph',mission.transcript,()=>track('started')));const paragraph=el('div',null,'daily-reading-paragraphs');
  paragraph.append(el('p',readInstruction,'daily-read-instruction'),...mission.paragraphs.map(text=>el('p',text)));
  activity('Read it').append(paragraph);
  const learn=activity('Learn it');for(const item of mission.useItems.slice(0,1)){learn.append(instruction(item.expression+' —',item.meaning),example(item.example,item.expression));}learn.append(idiomBox);
  const build=activity('Build it');for(const rule of mission.build.rules.slice(0,1)){build.append(instruction('Grammar:',grammarName(rule.structure)),instruction('Pattern:',rule.structure),example(rule.example));}
  const task=completionChoice(mission);
  const choices=el('fieldset',null,'daily-completion');
  choices.append(el('legend',task.prompt));
  const answers=el('div',null,'daily-completion-options');
  const feedback=el('p',null,'daily-choice-feedback');
  feedback.setAttribute('role','status');
  for(const option of task.options){
   const button=el('button',option);
   const symbol=el('span',null,'daily-choice-symbol');
   symbol.setAttribute('aria-hidden','true');
   button.append(symbol);
   button.type='button';
   button.setAttribute('aria-pressed','false');
   button.onclick=()=>{
    for(const previous of answers.children){
     previous.setAttribute('aria-pressed','false');
     delete previous.dataset.result;
     previous.lastElementChild.textContent='';
    }
    track('try');
    const correct=option===task.answer;
    button.setAttribute('aria-pressed','true');
    button.dataset.result=correct?'correct':'incorrect';
    symbol.textContent=correct?'✓':'✗';
    feedback.replaceChildren(
     el('strong',correct?'Correct. ':'Not quite. '),
     doc.createTextNode('“'+task.expression+'” — '+task.meaning.replace(/[.!?]$/,'')+'. '),
     doc.createTextNode('“'+task.prompt.replace('_____',task.answer)+'”')
    );
   };
   answers.append(button);
  }
  choices.append(answers,feedback);
  activity('Try it').append(el('p','Choose from the following to complete the expression from Learn it.'),choices);

  function correction(item){
   const form=el('form',null,'daily-two-exercise');
   const label=el('label','1. '+item.mistake);
   const input=el('input');
   input.type='text';
   input.required=true;
   input.maxLength=300;
   input.autocomplete='off';
   input.spellcheck=true;
   input.setAttribute('aria-label','Fix it sentence 1');
   const button=el('button','Check','button light small sentence-check');
   button.type='submit';
   button.setAttribute('aria-label','Check Fix it sentence 1');
   const controls=el('div',null,'sentence-answer-controls');
   controls.append(input,button);
   label.append(controls);
   const message=el('div');
   message.setAttribute('role','status');
   input.oninput=()=>message.replaceChildren();
   form.onsubmit=event=>{
    event.preventDefault();
    const caseKey=value=>value.normalize('NFKC').replace(/[’‘]/g,"'").replace(/[^a-zA-Z0-9']/g,'');
    const sameWords=normalizePractice(input.value)===normalizePractice(item.answer);
    const caseMismatch=sameWords&&caseKey(input.value)!==caseKey(item.answer);
    const missingEnd=!/[.!?][”"’']?$/.test(input.value.trim());
    track('fix');
    const correct=sameWords&&!caseMismatch&&!missingEnd;
    message.replaceChildren();
    message.className=correct?'daily-answer-correct':'daily-answer-retry';
    if(correct){
     message.append(el('p','Correct. Your sentence matches the answer.'));
     return;
    }
    const points=el('ul'),point=el('li');
    const explain=el('button','Explain my mistake','button light small');
    const explanation=el('p',caseMismatch?'Check capital letters: begin the sentence and names with capitals, and always write “I”.':missingEnd?'End your sentence with a full stop, exclamation mark or question mark.':item.explanation||'Compare the verb forms and word order with the model: '+item.answer,'mistake-explanation');
    explain.type='button';
    explanation.hidden=true;
    explain.setAttribute('aria-expanded','false');
    explain.onclick=()=>{
     explanation.hidden=!explanation.hidden;
     explain.setAttribute('aria-expanded',String(!explanation.hidden));
    };
    point.append(instruction('Suggested answer:',item.answer),explain,explanation);
    points.append(point);
    message.append(points);
   };
   form.append(label,message);
   return form;
  }
  const fix=activity('Fix it');
  fix.append(instruction('Rewrite correctly:', 'Fix the grammar, use capital letters, and finish with punctuation.'));
  if(mission.fixItems[0])fix.append(correction(mission.fixItems[0]));
  writing=createDictation(doc,{text:mission.transcript,level:state.level,beforePlay:stop,getVoice:()=>voiceForAccent(win.speechSynthesis,voice.value),getLanguage:()=>voice.value,onCheck:()=>track('dictation')});activity('Nail it').append(writing.root,ask);
  for(const section of steps){
   const help=el('details',null,'daily-step-help');
   help.append(el('summary','Practice tip'),el('p',tips[section.dataset.challengeStep]));
   section.querySelector('.challenge-step-heading').append(help);
  }
  const stepStatus=el('p',null,'daily-step-count'),progress=el('progress',null,'daily-step-progress');
  stepStatus.setAttribute('role','status');
  progress.max=steps.length;progress.setAttribute('aria-label','Current Daily Challenge step');
  const meter=el('div',null,'daily-step-meter');meter.append(stepStatus,progress);
  const nav=el('nav',null,'daily-step-nav');nav.setAttribute('aria-label','Challenge steps');
  const previous=el('button','Previous step','button light small'),next=el('button','Next step','button small');
  previous.type=next.type='button';nav.append(previous,next);
  showStep=(index,focus=false)=>{
   const step=Math.max(0,Math.min(steps.length-1,index));
   stop();
   steps.forEach((section,position)=>{section.hidden=position!==step;});
   stepStatus.textContent='Step '+(step+1)+' of '+steps.length;
   progress.value=step+1;
   previous.hidden=step===0;
   next.hidden=step===steps.length-1;
   if(!next.hidden)next.textContent='Next: '+steps[step+1].dataset.challengeStep;
   previous.onclick=()=>{if(!history.back())showStep(step-1,true);};
   next.onclick=()=>history.visit(step+1);
   if(focus)steps[step].querySelector('h4').focus();
  };
  content.append(meter,practices,nav);
  showStep(history.current());

 }
 function removeSavedAnswers(){try{for(let i=win.localStorage.length-1;i>=0;i--){const key=win.localStorage.key(i);if(key?.startsWith('sb-daily-answer:')||key?.startsWith('sb-daily-writing:'))win.localStorage.removeItem(key);}}catch{}}removeSavedAnswers();
 function leaveMission(){stop();if(!missionOpen)return;missionOpen=false;removeSavedAnswers();render();}
 let latestToday=today();
 function rollover(){const current=today();if(current===latestToday)return false;const follow=day===latestToday;latestToday=current;renderIdiom();if(follow){day=current;calendar.select(day);render();}else calendar.refresh();return follow;}
 level.onchange=()=>{state.level=level.value;save();render();};doc.addEventListener('daily-mission-open',()=>{missionOpen=true;rollover();});doc.addEventListener('daily-mission-pause',leaveMission);doc.addEventListener('student-portal-locking',leaveMission);doc.addEventListener('visibilitychange',()=>{if(doc.hidden)stop();else rollover();});win.addEventListener('hashchange',()=>{rollover();if(!win.location.hash.startsWith('#students-portal'))leaveMission();});
 let timer;const startTimer=()=>{if(timer==null)timer=win.setInterval(()=>{if(!doc.hidden)rollover();},30000);};startTimer();win.addEventListener('pageshow',()=>{rollover();startTimer();});win.addEventListener('pagehide',()=>{leaveMission();win.clearInterval(timer);timer=null;});render();return {refresh:rollover,open(){
  missionOpen=true;rollover();
  const selected=store.takeMission();
  if(validDay(selected)&&selected!==day){day=selected;calendar.select(day);return render();}
  return ready;
 }};
}
