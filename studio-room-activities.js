import {learningProgress} from './learning-progress.js';
import {createStudioConversation} from './studio-conversation.js?v=learning-activities-1';
import {studioLevels,scenariosAt,roleplayScenarios,voiceActivities,storyActivities,shadowScripts,shadowAlternates,speakingTopics} from './studio-activities-data.js';
import {createStudioAudio,createStudioFeedback,createStudioRecorder,studioElements} from './studio-activity-tools.js';
import {phonetics,arabicPractice} from './studio-phonetics.js';
import {retellSceneForDate,STORY} from './studio-story-data.js';
import {storySceneArt} from './studio-story-art.js';
import {compareStudioWords} from './studio-word-comparison.js';

const titles={voice:'Voice Lab',roleplay:'Roleplay Room',story:'Story Room'};
const levelsByBand={
 A1:'Use short sentences and one clear example.',
 A2:'Connect two or three ideas with and, but or because.',
 B1:'Add a reason or a consequence and at least one concrete detail.',
 B2:'Vary sentence structure and make the order of your ideas clear.',
 C1:'Use precise wording and make the tone fit the situation.',
 C2:'Make deliberate choices about voice, emphasis and what to leave implied.'
};
const speechPatterns=[
 ['Word stress','Photograph. Photography. Photographic.','Try PHO-to-graph, pho-TOG-ra-phy and pho-to-GRAPH-ic. Make the stressed syllable longer and clearer.'],
 ['Sentence stress','I asked for two tickets, not three.','Emphasise “two” to correct the number. Then emphasise “asked” to correct what happened.'],
 ['Intonation','You’ve finished? You’ve finished.','Say the first as a checking question with a rise. Say the second as a statement with a fall.'],
 ['Linking','Pick it up and put it on the table.','Join the final consonant to the next vowel in “pick it”, “it up”, “put it” and “it on”.'],
 ['Weak forms','I can go to the shop and get a map.','Keep “go”, “shop”, “get” and “map” clear. Try weaker forms of can, to and and when they are unstressed.'],
 ['Natural speech rhythm','At the end of the day, we decided to take a break.','Group the sentence into two thought groups. Keep one main beat in each group and shorten the weaker syllables.']
];
export function createRoomActivities(doc,room){
 const win=doc.defaultView,{el,button}=studioElements(doc),store=learningProgress(doc);
 const root=el('section',null,'studio-activities studio-activities-'+room);
 const toolbar=el('div',null,'studio-activity-toolbar'),grid=el('div',null,'studio-activity-grid');
 const activity=el('section',null,'studio-activity-body');
 const history=el('details',null,'studio-history'),historyList=el('ul');
 history.append(el('summary','Practice history'),historyList);
 const back=button('Back to activities',()=>showCatalogue(true));
 const course=el('label','Level'),levelSelect=el('select');
 if(room==='roleplay')levelSelect.append(new win.Option('All levels',''));
 for(const level of studioLevels)levelSelect.append(new win.Option(level,level));
 levelSelect.value=room==='roleplay'?'':'B1';course.append(levelSelect);
 const modeChoice=el('label','Mode'),mode=el('select');
 mode.append(new win.Option('Practice Mode','practice'),new win.Option('Challenge Mode','challenge'));modeChoice.append(mode);
 toolbar.append(course,modeChoice);
 root.append(el('h3',titles[room]),toolbar,grid,activity,history);
 let cleanup=()=>{},active=false;
 const completed=(title,level=levelSelect.value)=>store.studio(title,level);
 const roleplayChoices=()=>levelSelect.value?scenariosAt(levelSelect.value):roleplayScenarios;
 const toggle=()=>mode.value==='challenge';
 const feedbackStatus=()=>{const node=el('p',null,'studio-feedback-status');node.setAttribute('role','status');return node;};
 function renderHistory(){
  const names=room==='roleplay'?new Set(roleplayChoices().map(item=>item.title)):
   new Set((room==='story'?storyActivities.map(item=>item.title):voiceActivities.map(item=>item[1])));
  const entries=store.records().filter(item=>(!levelSelect.value||item.level===levelSelect.value)&&names.has(item.label)).slice(-12).reverse();
  historyList.replaceChildren(...(entries.length?entries.map(item=>el('li',item.day+' · '+item.label)):
   [el('li','Your completed activities will appear here.')]));
 }
 store.subscribe(renderHistory);
 function card(title,description,select,{image,caption,symbol}={}){
  const control=button('',select);control.className='studio-activity-card';
  if(image){
   const photo=el('img');photo.src=image;photo.alt='';photo.loading='lazy';photo.decoding='async';control.append(photo);
  }
  if(symbol){const icon=el('span',symbol,'studio-activity-symbol');icon.setAttribute('aria-hidden','true');control.append(icon);}
  const body=el('div');body.append(el('strong',title),el('span',description));
  if(caption)body.append(el('small',caption));
  control.append(body);
  return control;
 }
 function showCatalogue(focus=false){
  cleanup();
  cleanup=()=>{};
  activity.hidden=true;
  grid.hidden=false;
  history.hidden=false;
  grid.replaceChildren();
  if(room==='roleplay')for(const item of roleplayChoices()){
   const {title,description,min,max,minutes,image}=item;
   grid.append(card(title,description,()=>show(item),{image,caption:(min===max?min:min+'–'+max)+' · '+minutes+' min'}));
  }else if(room==='story')for(const item of storyActivities){
   grid.append(card(item.title,item.prompt,()=>show(item),{image:item.image,caption:item.theme}));
  }else for(const [id,title,symbol,description] of voiceActivities){
   grid.append(card(title,description,()=>show({id,title}),{symbol}));
  }
  renderHistory();
  if(focus)grid.querySelector('button')?.focus({preventScroll:true});
 }
 function show(item){
  cleanup();
  grid.hidden=true;
  history.hidden=true;
  activity.replaceChildren(back);
  activity.hidden=false;
  if(room==='roleplay'){
   const level=levelSelect.value||item.min;
   const conversation=createStudioConversation(doc,{scenario:item,cefr:level,challenge:toggle(),onComplete:()=>completed(item.title,level)});
   activity.append(conversation.root);
   cleanup=conversation.destroy;
  }else{
   const heading=el('h4',item.title);heading.tabIndex=-1;
   activity.append(heading);
   cleanup=(room==='story'?showStory(item):showVoice(item));
  }
  back.focus({preventScroll:true});
  activity.scrollIntoView({block:'nearest'});
 }
 function addReview(item,node,objective=item.title,{mark=true}={}){
  const review=createStudioFeedback(doc,{objective,level:levelSelect.value,onComplete:mark?()=>completed(item.title):null});
  node.append(review.root);
  return review.stop;
 }
 function showStory(item){
  const audio=createStudioAudio(doc),status=feedbackStatus(),challenge=toggle();
  const illustration=el('img',null,'studio-story-prompt');illustration.src=item.image;illustration.alt=item.scene;
  activity.append(el('p',item.theme,'studio-activity-theme'),el('p',item.prompt));
  if(!['sequence','retell'].includes(item.id))activity.append(illustration,el('p',item.scene));
  if(!challenge)activity.append(el('p',levelsByBand[levelSelect.value],'studio-activity-hint'));
  const body=el('div',null,'studio-story-work');activity.append(body);
  let stopReview=()=>{},stopRecorder=()=>{};
  if(item.id==='retell'){
   const {scene,index}=retellSceneForDate(new win.Date());
   const figure=el('figure',null,'studio-retell-picture');
   figure.innerHTML=storySceneArt(index,'new-retell');
   figure.append(el('figcaption',scene.caption));
   const transcript=el('details');transcript.append(el('summary','Read the model transcript'),el('p',scene.text));
   transcript.hidden=challenge;
   const activities=el('div',null,'studio-activity-actions');
   for(const [caption,language] of [['Listen US','en-US'],['Listen UK','en-GB']])activities.append(button(caption,()=>audio.play(scene.text,{language,status})));
   activities.append(button('Stop audio',audio.stop));
   const rec=createStudioRecorder(doc,{labels:['retelling'],beforeRecord:audio.stop,onRecord:()=>completed(item.title)});
   stopRecorder=rec.stop;
   body.append(el('p',STORY.title+' · '+scene.title),figure,activities,transcript,rec.root,status);
   stopReview=addReview(item,body,item.prompt);
   if(challenge)body.querySelector('form').addEventListener('submit',()=>{transcript.hidden=false;});
  }else if(item.id==='sequence'){
   let order=[2,0,3,1],checked=false;
   const ordered=[0,1,2,3],captions=[
    'The waiter carries two drinks to an outdoor table.',
    'The wind opens the umbrella into the waiter’s path.',
    'The waiter catches both drinks as the empty tray falls.',
    'The diner holds the umbrella while the waiter serves the drinks.'
   ],list=el('ol',null,'studio-sequence-list');
   const refresh=focus=>{
    list.replaceChildren();
    for(const [position,index] of order.entries()){
     const row=el('li'),art=el('img');
     art.src='/images/studio/activities/sequence-0'+index+'.webp';
     art.alt=captions[index];
     const adjust=(delta)=>{
      const target=position+delta;
      [order[position],order[target]]=[order[target],order[position]];
      refresh(target);
     };
     const up=button('Move earlier',()=>adjust(-1)),down=button('Move later',()=>adjust(1));
     up.disabled=position===0;down.disabled=position===order.length-1;
     row.append(art,up,down);
     list.append(row);
    }
    if(focus!==undefined)list.children[focus]?.querySelector('button:not(:disabled)')?.focus();
   };
   refresh();
   body.append(list,button('Check the order',()=>{
    const correct=order.every((entry,index)=>entry===ordered[index]);
    status.textContent=correct?'That order follows the events. Now narrate the story in your own words.':'One or more scenes are out of order. Look for what happens before the tray falls.';
    if(correct&&!checked){checked=true;stopReview=addReview(item,body,item.prompt);}
   }),status);
  }else if(item.id==='adventure'){
   let path=[];
   const routes=[
    {description:'A baker offers you shelter. A storm is moving towards the village.',choices:[
     ['Help the baker warn the market','The market closes safely. The baker asks if you want to stay and help reopen it in the morning.'],
     ['Ask for a room and wait','You find an old map in your room. It shows a sheltered route you can take the next morning.']]},
    {description:'The pass is windy. A short trail heads down to a stone hut.',choices:[
     ['Take shelter in the stone hut','A ranger offers tea and shows you a safe way off the mountain.'],
     ['Continue towards the summit','You reach a viewpoint, but heavy rain hides the valley. You turn back before dark.']]}
   ];
   const steps=el('div',null,'studio-adventure-steps');
   function start(){
    stopReview();stopReview=()=>{};body.replaceChildren(steps);path=[];
    steps.replaceChildren(...['Go down to the village','Try the mountain pass'].map((label,index)=>button(label,()=>choose(index,label))));
   }
   function choose(index,label){
    const route=routes[index];path.push(label);
    steps.replaceChildren(el('p',route.description),...route.choices.map(([choice,ending])=>button(choice,()=>{
     path.push(choice);
     steps.replaceChildren(el('p',path.join(' → ')),el('p',ending),button('Try a different path',start));
     stopReview=addReview(item,body,item.prompt+' Decisions: '+path.join(' then ')+'. Ending: '+ending);
    })));
   }
   start();
  }else stopReview=addReview(item,body,item.prompt+' '+item.scene);
  return ()=>{audio.stop();stopReview();stopRecorder();};
 }
 function showVoice(item){
  const audio=createStudioAudio(doc),status=feedbackStatus(),challenge=toggle();
  let stopReview=()=>{},stopExtra=()=>{},rec;
  activity.append(status);
  const listen=(text,options)=>audio.play(text,{status,...options});
  const practiceComplete=()=>completed(item.title);
  const help=text=>{if(!challenge)activity.append(el('p',text,'studio-activity-hint'));};
  if(item.id==='phonetics'){
   help('Choose a sound. Listen to it in isolation and in a word. Look at the mouth diagram, then say the two words and compare.');
   const chart=el('div',null,'studio-ipa-chart'),detail=el('div',null,'studio-phoneme-detail');activity.append(chart,detail);
   const MOUTH={lips:12,'teeth and lip':21,teeth:27,ridge:39,'behind ridge':48,palate:59,velum:76,throat:87,'lips and velum':16};
   const tongueHeight={high:41,'near-high':48,mid:57,low:68};
   function selectSound(group,index){
    const [sound,,word,pair,position,quality,lips]=phonetics[group][index];
    chart.querySelectorAll('button').forEach(control=>control.setAttribute('aria-pressed',String(control.dataset.sound===sound)));
    const side=position.split(' → ')[0],height=quality.split(' → ')[0];
    const consonant=group==='Consonants';
    const x=consonant?MOUTH[side]:{front:35,central:54,back:74}[side],y=consonant?44:tongueHeight[height];
    const x2={front:35,central:54,back:74}[position.split(' → ')[1]]||x;
    const y2=tongueHeight[quality.split(' → ')[1]]||y;
    const useRelease=['b','d','ɡ','dʒ'].includes(sound);
    const instruction=consonant?position+' · '+quality+' · '+lips:position+' tongue · '+quality+' · '+lips+' lips';
    const diagram=el('div',null,'studio-mouth-diagram');
    diagram.setAttribute('role','img');diagram.setAttribute('aria-label','Mouth position: '+instruction);
    const canvas=doc.createElement('canvas');canvas.width=240;canvas.height=120;diagram.append(canvas);
    const context=canvas.getContext('2d');
    context.scale(2.4,1.2);
    context.lineWidth=2;context.strokeStyle='#785857';context.fillStyle='#f5dfd6';
    context.beginPath();context.moveTo(7,43);context.bezierCurveTo(38,7,88,16,93,58);context.quadraticCurveTo(84,94,8,75);context.closePath();context.fill();context.stroke();
    context.strokeStyle='#c37071';context.lineWidth=5;context.lineCap='round';
    context.beginPath();context.moveTo(13,66);context.quadraticCurveTo(x,y,87,70);context.stroke();
    context.fillStyle='#176b56';context.beginPath();context.arc(x,y,4,0,2*Math.PI);context.fill();
    if(x!==x2||y!==y2){context.beginPath();context.moveTo(x,y);context.lineTo(x2,y2);context.stroke();context.beginPath();context.arc(x2,y2,4,0,2*Math.PI);context.fill();}
    const actions=el('div',null,'studio-activity-actions');
    const src='/audio/studio/ipa/'+group.toLowerCase()+'-'+index+'.mp3';
    actions.append(button('Play /'+sound+'/',()=>listen('',{src})),button('Hear '+word,()=>listen(word)),
     button('Hear in a sentence',()=>listen('I can say '+word+' clearly.')));
    if(pair)actions.append(button('Compare '+word+' and '+pair,()=>listen(word+'. '+pair+'. '+word+'. '+pair+'.',{rate:.86})));
    actions.append(button('Stop audio',audio.stop));
    detail.replaceChildren(el('h5','/'+sound+'/ · '+word),diagram,el('p',instruction),actions);
    if(useRelease)detail.append(el('small','The sound is followed by a short neutral vowel so you can hear its release.'));
    if(arabicPractice[sound]&&!challenge)detail.append(el('p',arabicPractice[sound],'studio-activity-hint'));
   }
   for(const [group,rows] of Object.entries(phonetics)){
    const section=el('section'),sounds=el('div',null,'studio-phonemes');
    section.append(el('h5',group),sounds);
    rows.forEach(([symbol,,word],index)=>{
     const control=button('/'+symbol+'/',()=>selectSound(group,index));control.dataset.sound=symbol;
     control.setAttribute('aria-label','/'+symbol+'/ as in '+word);
     sounds.append(control);
    });
    chart.append(section);
   }
   selectSound('Vowels',0);
   rec=createStudioRecorder(doc,{labels:['sound practice'],duration:20,beforeRecord:audio.stop,onRecord:practiceComplete});
   activity.append(rec.root);
  }else if(item.id==='shadowing'){
   help('Listen to one line, repeat it while matching the speaker’s rhythm, then record the whole passage.');
   const scripts=[shadowScripts[levelSelect.value],shadowAlternates[levelSelect.value]];
   const scriptLabel=el('label','Model passage'),scriptChoice=el('select');
   for(const [index,[title]] of scripts.entries())scriptChoice.append(new win.Option(title,index));
   scriptLabel.append(scriptChoice);
   const lines=()=>scripts[Number(scriptChoice.value)][1];
   const actions=el('div',null,'studio-activity-actions'),speedLabel=el('label','Playback speed'),speed=el('select');
   for(const value of [.75,.9,1,1.15])speed.append(new win.Option(value+'×',value));
   speed.value='1';speedLabel.append(speed);
   const lineList=el('ol',null,'studio-shadow-lines'),transcript=el('details');
   function showLines(){
    audio.stop();rec?.stop();transcript.remove();
    transcript.replaceChildren(el('summary','Show transcript'),el('p',lines().join(' ')));
    transcript.open=false;lineList.replaceChildren();
    for(const [index,line] of lines().entries()){
     const row=el('li');row.append(button('Play line '+(index+1),()=>listen(line,{rate:Number(speed.value)})));lineList.append(row);
    }
    if(!challenge)lineList.after(transcript);
   }
   scriptChoice.onchange=showLines;
   actions.append(button('Play model',()=>listen(lines().join(' '),{rate:Number(speed.value)})),button('Stop audio',audio.stop));
   activity.append(scriptLabel,speedLabel,actions,lineList);showLines();
   rec=createStudioRecorder(doc,{labels:['shadowing'],beforeRecord:audio.stop,onRecord:()=>{practiceComplete();if(challenge)activity.append(transcript);}});
   activity.append(rec.root);
  }else if(item.id==='connected'){
   help('Choose a feature, listen to the model, then record the same line. Compare where you put the strongest beat.');
   const picker=el('select'),label=el('label','Speech feature'),example=el('div');
   speechPatterns.forEach(([title],index)=>picker.append(new win.Option(title,index)));
   label.append(picker);
   function display(){
    audio.stop();
    const [,line,tip]=speechPatterns[Number(picker.value)];
    example.replaceChildren(el('p',line),button('Listen to example',()=>listen(line)),button('Stop audio',audio.stop));
    if(!challenge)example.append(el('p',tip,'studio-activity-hint'));
   }
   picker.onchange=display;display();activity.append(label,example);
   rec=createStudioRecorder(doc,{labels:['connected speech'],duration:25,beforeRecord:audio.stop,onRecord:()=>{
    practiceComplete();
    if(challenge)status.textContent=speechPatterns[Number(picker.value)][2];
   }});
   activity.append(rec.root);
  }else{
   const compare=item.id==='retry';
   help(compare?'Make an initial recording. Add your transcript and review the suggestions. Then record again and play the two versions.':levelsByBand[levelSelect.value]+' Use the preparation timer if you need it, then speak for up to 60 seconds.');
   const topic=el('div'),notes=el('p',null,'studio-feedback-status');
   let last=-1,preparation=null;
   const recordings=new Set(),transcripts=[];
   const review=createStudioFeedback(doc,{level:levelSelect.value,responseLabel:'What you said (transcript)',objective:'Give feedback on the learner’s speaking transcript without assessing audio, accent or pronunciation.'});
   const differences=el('p',null,'studio-feedback-status');
   function clearPrep(){win.clearInterval(preparation);preparation=null;}
   function nextTopic(){
    rec?.stop();recordings.clear();transcripts.length=0;clearPrep();notes.textContent='';differences.textContent='';review.setResponse('');
    const random=Math.floor(Math.random()*(speakingTopics.length-1));
    last=random>=last?random+1:random;
    const [title,prompt,vocab]=speakingTopics[last];
    topic.replaceChildren(el('h5',title),el('p',prompt));
    if(!challenge){const box=el('details');box.append(el('summary','Vocabulary to try'),el('p',vocab));topic.append(box);}
   }
   function startPrep(){
    clearPrep();
    const until=win.Date.now()+15000;
    const tick=()=>{
     const remaining=Math.max(0,Math.ceil((until-win.Date.now())/1000));
     notes.textContent=remaining?'Preparation · '+remaining+' seconds':'Preparation finished. Start recording when ready.';
     if(!remaining)clearPrep();
    };
    preparation=win.setInterval(tick,250);tick();
   }
   const actions=el('div',null,'studio-activity-actions');
   actions.append(button('New random topic',nextTopic),button('Start 15-second preparation',startPrep));
   activity.append(topic,actions,notes);nextTopic();
   let legacy=null,closed=false;
   if(!compare&&!challenge){
    const daily=el('details');daily.append(el('summary','Open the original daily speaking practice'));
    daily.addEventListener('toggle',async()=>{
     if(!daily.open){legacy?.close();return;}
     rec?.stop();
     if(legacy){legacy.open();return;}
     try{
      const {createVoiceLab}=await import('./studio-voice-lab.js?v=live-words-1');
      if(closed||!daily.open)return;
      legacy=createVoiceLab(doc,{onReview:()=>{legacy.showReview(true);practiceComplete();}});
      daily.append(legacy.root);
     }catch{notes.textContent='The daily speaking practice could not load.';}
    });
    activity.append(daily);
   }
   rec=createStudioRecorder(doc,{duration:60,labels:compare?['first attempt','improved attempt']:['60-second response'],beforeRecord:()=>{clearPrep();audio.stop();},onTranscript:(text,index)=>{
    transcripts[index]=text;
    review.setResponse(text);
    if(compare&&transcripts[0]&&transcripts[1]){
     const diff=compareStudioWords(transcripts[0],transcripts[1]);
     const changed=diff.words.filter(item=>!item.heard).map(item=>item.word);
     differences.textContent=(changed.length?'Earlier wording the browser did not hear again: '+changed.join(', ')+'. ':'The browser heard the same wording from the first attempt. ')+
      (diff.extras.length?'Newly heard: '+diff.extras.join(', ')+'. ':'')+' Compare the recordings to check what actually changed.';
    }
   },onRecord:index=>{
    recordings.add(index);
    if(!compare||recordings.size===2)practiceComplete();
   }});
   activity.append(rec.root,differences,review.root);
   stopReview=review.stop;
   stopExtra=()=>{closed=true;clearPrep();legacy?.close();};
  }
  return ()=>{audio.stop();rec?.stop();stopReview();stopExtra();};
 }
 levelSelect.onchange=mode.onchange=()=>showCatalogue();
 function open(){active=true;showCatalogue();}
 function stop(){active=false;cleanup();cleanup=()=>{};}
 function pause(){if(doc.hidden&&active)showCatalogue();}
 doc.addEventListener('visibilitychange',pause);
 win.addEventListener('pagehide',stop);
 open();
 return {root,open,stop};
}
