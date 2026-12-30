import {methodPracticePages,renderMethodPractice} from './method-practice.js?v=chapter-practice-2';
import {chapterMotionTheme,mountChapterMotion} from '../book-chapter-motion.js';
import {createMethodListening} from './method-listening.js?v=chapter-workbooks-2';
import {bookSinglePageQuery,createBookFlow} from '../book-reading-flow.js?v=refinement-1';
import {animateWordMove,badgeCorrection,dialoguePlayer} from './method-motion.js?v=chapter-workbooks-2';
import {listeningIcon} from '../listening-icon.js';
import {createStudioFeedback,createStudioRecorder,studioElements} from '../studio-activity-tools.js?v=chapter-practice-2';
import {activityPages,grammarRoles,revisionSections,sixPageDestinations,studentPages,transferTasks,unitPhotoCredits} from './method.js?v=practical-outcomes-1';

const norm=value=>String(value).normalize('NFKC').toLocaleLowerCase('en').replace(/[’‘]/g,"'").replace(/[.!?]+$/,'').replace(/\s+/g,' ').trim();
const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const chapterLabel=chapter=>(chapter.optionalProject?'Optional capstone':'Chapter '+chapter.number)+' · '+chapter.title;

export function createMethodReader(doc,item,{signal,presentation,stopAudio,onChapter,onPageChange}){
 const {el,button}=studioElements(doc);
 const edition=item.book.method;
 const win=doc.defaultView;
 const singlePage=win.matchMedia(bookSinglePageQuery);
 const cleanups=new Map();
 const completed=new Map();
 const expanded=new Set();
 let visibleLeaves=[];
 let stopListening=null,listeningDialog=null,worksheetDialog=null,sceneDialog=null,sceneSignal=null,playClickTimer;
 const listeningAccents=new Map();
 function claimListening(stop){
  if(stopListening&&stopListening!==stop)stopListening();
  stopListening=stop;
 }
 function stopCurrentListening(){
  win.clearTimeout(playClickTimer);
  stopListening?.();
  stopListening=null;
 }
 let current=edition.chapters[0];
 function register(leaf,stop){
  leaf=leaf.closest('.method-leaf')||leaf;
  if(!cleanups.has(leaf))cleanups.set(leaf,[]);
  cleanups.get(leaf).push(stop);
 }
 function pause(){
  stopCurrentListening();
  for(const leaf of visibleLeaves)for(const stop of cleanups.get(leaf)||[])stop();
  visibleLeaves=[];
 }
 signal.addEventListener('abort',()=>{pause();listeningDialog?.remove();worksheetDialog?.remove();sceneSignal?.abort();sceneDialog?.remove();},{once:true});
 function bullets(values,ordered=false){
  const list=el(ordered?'ol':'ul');
  list.append(...values.map(value=>el('li',value)));
  return list;
 }
 function fold(label,...content){
  const panel=el('details');panel.append(el('summary',label),...content);
  return panel;
 }
 function paragraphs(container,values){
  for(const value of values.filter(Boolean)){
   const paragraph=el('p');
   for(const part of String(value).split(/(“[^”]+”)/u)){
    paragraph.append(part.startsWith('“')&&part.endsWith('”')?el('em',part):doc.createTextNode(part));
   }
   container.append(paragraph);
  }
 }
 function saveActivity(leaf,id){
  completed.set(id,true);
  const state=leaf.querySelector('[data-method-complete]');
  if(state)state.textContent='Practised in this reading tab.';
 }
 function worksheet(leaf,tasks,id){
  const form=el('form',null,'method-worksheet');
  const fields=tasks.map((task,index)=>{
   const label=el('label',(index+1)+'. '+task.prompt);
   const input=el(task.options?'select':task.answer?'input':'textarea');
   if(task.options){
    input.append(new win.Option('Choose an answer',''),...task.options.map(option=>new win.Option(option,option)));
   }else{
    if(!task.answer)input.rows=task.rows||3;
    input.maxLength=2000;
    input.placeholder=task.answer?'Type your answer':'Write your response';
   }
   const feedback=el('p',null,'method-answer-feedback');
   feedback.setAttribute('aria-live','polite');
   label.append(input);
   form.append(label,feedback);
   return {input,feedback,task};
  });
  const check=button('Check answers',()=>{});
  check.type='submit';
  const retry=button('Try again',()=>{
   for(const {input,feedback} of fields){input.value='';feedback.textContent='';}
   result.textContent='';
   fields[0]?.input.focus();
  });
  const result=el('p');result.setAttribute('role','status');
  form.onsubmit=event=>{
   event.preventDefault();
   if(fields.some(item=>!item.input.value.trim())){result.textContent='Fill in each response before checking.';return;}
   let correct=0,questions=0,review=0;
   for(const {input,feedback,task} of fields){
    if(!task.answer){review++;feedback.textContent='Compare your response with this guidance. '+task.model;continue;}
    const right=task.answer.some(value=>norm(value)===norm(input.value));
    if(task.options||task.check==='exact'||right)questions++;
    else review++;
    if(right)correct++;
    const lead=right?'Correct. ':task.options||task.check==='exact'?'Check this model: ':'Your wording may also work. Compare with this model: ';
    feedback.textContent=lead+(right?'':'“'+task.answer[0]+'”. ')+task.model;
   }
   if(id)saveActivity(leaf,id);
   const summary=questions?correct+' of '+questions+' automatically checked answers correct. ':'';
   result.textContent=summary+(review?review+' '+(review===1?'response needs':'responses need')+' a comparison with the guidance.':'Use the explanations to revise.');
  };
  form.append(check,retry,result);
  return form;
 }
 function openWorksheet(leaf,title,render){
  if(!worksheetDialog){
   worksheetDialog=el('dialog',null,'book-method-resources method-workbook-dialog');
   worksheetDialog.append(button('Back to the page',()=>worksheetDialog.close()),el('div'));
   worksheetDialog.addEventListener('close',()=>worksheetDialog.lastElementChild.replaceChildren());
   (leaf.closest('.book-shell')||doc.body).append(worksheetDialog);
  }
  const panel=worksheetDialog.lastElementChild;
  panel.replaceChildren();
  worksheetDialog.setAttribute('aria-label',title);
  render(panel);
  worksheetDialog.showModal();
 }
 function grammarBlock(role,value){
  const block=el('span');
  block.dataset.role=role;
  block.append(el('small',grammarRoles[role]),el('strong',value));
  return block;
 }
 function grammar(leaf,chapter){
  const lab=el('div',null,'method-grammar');
  paragraphs(lab,[chapter.rule]);
  if(chapter.structures&&!chapter.grammarForms)lab.append(definitionList(chapter.structures));
  if(chapter.grammarForms){
   const forms=el('div',null,'method-grammar-forms');
   for(const [index,[label,formula]] of chapter.grammarForms.entries()){
    const row=el('section',null,'method-grammar-form');
    const blocks=el('div',null,'method-sentence');
    blocks.append(...chapter.pattern[index].map(([role,value])=>grammarBlock(role,value)));
    row.append(el('h5',label),el('span',formula,'method-grammar-formula'),blocks);
    forms.append(row);
   }
   lab.append(forms);
  }
  if(chapter.pattern?.length){
   const cells=el('div',null,'method-sentence');
   cells.setAttribute('aria-live','polite');
   let example=0,cycle=0,animations=[];
   const reduced=win.matchMedia('(prefers-reduced-motion: reduce)');
   const formNames=chapter.grammarForms?.map(([label])=>label)||[];
   const formName=el('strong');
   formName.setAttribute('role','status');
   function stopMotion(){
    for(const animation of animations)animation.cancel();
    animations=[];
   }
   register(leaf,stopMotion);
   function show(){
    stopMotion();
    const old=new Map([...cells.children].map(block=>[block.dataset.motionKey,{block,rect:block.getBoundingClientRect(),value:block.lastElementChild.textContent}]));
    const usedRoles=new Map();
    const order=chapter.pattern[example].map(([role,value])=>{
     const count=usedRoles.get(role)||0;
     usedRoles.set(role,count+1);
     const motionKey=role+':'+count;
     const saved=old.get(motionKey);
     const block=saved?.block||el('span');
     block.dataset.motionKey=motionKey;
     block.dataset.role=role;
     block.replaceChildren(el('small',grammarRoles[role]),el('strong',value));
     return block;
    });
    formName.textContent=formNames[example]||'Sentence form '+(example+1);
    cells.replaceChildren(...order);
    animations=order.map(block=>{
     const previous=old.get(block.dataset.motionKey);
     const move=animateWordMove(block,previous?.rect,reduced.matches);
     if(move||reduced.matches||!previous||previous.value===block.lastElementChild.textContent)return move;
     return block.animate([{opacity:.4},{opacity:1}],{duration:300,easing:'ease-out'});
    }).filter(Boolean);
   }
   const nextLabel=()=>formNames.length?'Show '+formNames[(example+1)%chapter.pattern.length].toLowerCase():'Next example';
   const change=button(nextLabel(),()=>{
    example=(example+1)%chapter.pattern.length;
    show();
    change.textContent=nextLabel();
   });
   show();
   const builder=el('div');
   builder.append(formName,cells,change);
   const tokenSet=chapter.pattern[0].map(([,value],index)=>({value,index}));
   const controls=el('div',null,'method-word-bank');
   const arrangement=el('p'),status=el('p');status.setAttribute('role','status');
   let selected=[];
   function draw(){
    const tokens=cycle%2===0?[...tokenSet].reverse():[...tokenSet.slice(1),tokenSet[0]];
    controls.replaceChildren(...tokens.map(token=>{
     const choice=button(token.value,()=>{selected.push(token.index);draw();});
     choice.disabled=selected.includes(token.index);
     return choice;
    }));
    arrangement.textContent=selected.map(index=>tokenSet[index].value).join(' ');
   }
   draw();
   builder.append(el('h4','Rebuild the model'),controls,arrangement,button('Check the order',()=>{
    status.textContent=selected.length===tokenSet.length&&selected.every((value,index)=>value===index)?'Correct. Say the model aloud, then change one detail.':'Check the order of the words. Look at the coloured roles above.';
   }),button('Reset the words',()=>{cycle++;selected=[];status.textContent='';draw();}),status);
   lab.append(fold('Try the animated sentence builder',builder));
  }
  if(chapter.edit)lab.append(fold('Common mistake',el('p',chapter.edit.before),el('p',chapter.edit.after),el('p',chapter.edit.why)));
  return lab;
 }
 function definitionList(entries){
  const list=el('dl',null,'method-definitions');
  for(const [term,meaning] of entries)list.append(el('dt',term),el('dd',meaning));
  return list;
 }
 function listen(leaf,track){
  const audio=el('section',null,'method-listen');
  const title=el('h4',track.title+' · '+track.id);
  title.prepend(listeningIcon(doc),' ');
  audio.append(title);
  if(Object.values(track.recordings||{}).some(Boolean)&&item.book.loadMethodRecording){
   const control=createMethodListening(doc,{
    el,button,track,load:item.book.loadMethodRecording,claim:claimListening,
    accentValue:listeningAccents.get(track.id),
    onAccentChange:accent=>listeningAccents.set(track.id,accent)
   });
   audio.append(control.tools);
   if(leaf.closest('.method-leaf'))register(leaf,control.stop);
  }else{
   audio.append(el('p','Recording pending · Your instructor can read this task aloud.','method-recording-pending'));
  }
  if(track.script?.length){
   const script=fold('Listening script',dialogueText(track.script));
   script.open=true;
   audio.append(script);
  }
  for(const [title,questions] of [['Before listening',track.before],['Listen for the main idea',track.gist],['Listen for details',track.detail],['After listening',track.follow]]){
   if(questions.length)audio.append(el('strong',title),bullets(questions));
  }
  return audio;
 }
 function listeningTask(leaf,track,label){
  const row=el('div',null,'method-listening-row');
  function openOptions(){
   if(!listeningDialog){
    const dialog=el('dialog',null,'book-method-resources method-listening-dialog');
    const close=button('Close listening',()=>dialog.close());
    const content=el('div');
    dialog.append(close,content);
    dialog.addEventListener('close',()=>{stopCurrentListening();content.replaceChildren();});
    (leaf.closest('.book-shell')||doc.body).append(dialog);
    listeningDialog=dialog;
   }
   if(listeningDialog.open)return;
   stopCurrentListening();
   listeningDialog.setAttribute('aria-label',track.title+' listening');
   listeningDialog.lastElementChild.replaceChildren(listen(listeningDialog,track));
   listeningDialog.showModal();
  }
  const hasAudio=Object.values(track.recordings||{}).some(Boolean)&&item.book.loadMethodRecording;
  const options=button('Script & accent',openOptions);
  options.classList.add('method-listening-options');
  options.setAttribute('aria-label','Script and accent for '+label);
  options.setAttribute('aria-haspopup','dialog');
  const trigger=button(label,()=>{});
  trigger.classList.add('method-listening-link');
  trigger.prepend(listeningIcon(doc),' ');
  if(hasAudio){
   let quick,pointerType;
   function playNow(){
    if(!trigger.isConnected)return;
    if(!quick){
     quick=createMethodListening(doc,{
      el,button,track,load:item.book.loadMethodRecording,claim:claimListening,compact:true,
      onPlaybackChange:playing=>trigger.setAttribute('aria-pressed',String(playing))
     });
     row.append(quick.tools);
    }
    void quick.playRecording({accent:listeningAccents.get(track.id)||'en-GB',toggle:true});
   }
   trigger.setAttribute('aria-label','Play or pause '+label);
   trigger.setAttribute('aria-pressed','false');
   trigger.title='Play or pause. Double-click for the script and accent.';
   trigger.onpointerdown=event=>{pointerType=event.pointerType;};
   trigger.onclick=event=>{
    win.clearTimeout(playClickTimer);
    if(event.detail===0||pointerType==='touch'||event.pointerType==='touch'){playNow();return;}
    if(event.detail===1)playClickTimer=win.setTimeout(playNow,350);
   };
   trigger.ondblclick=event=>{if(pointerType!=='touch'){event.preventDefault();openOptions();}};
   row.append(trigger,options);
  }else{
   trigger.append(' · Recording pending');
   trigger.onclick=openOptions;
   trigger.setAttribute('aria-haspopup','dialog');
   row.append(trigger);
  }
  return row;
 }
 function visual(leaf,chapter){
  if(chapter.photo){
   const img=el('img',null,'method-photo');img.alt=chapter.photoAlt;img.loading='lazy';
   img.src=new URL('../images/student-book-chapter-'+chapter.photo+'.webp',import.meta.url).href;
   leaf.append(img);
  }
  if(chapter.cards?.length){
   const cards=el('div',null,'method-visual-options');
   cards.append(...chapter.cards.map(card=>fold(card[0],el('p',card[1]))));
   leaf.append(fold('Meet the participants',cards));
  }
 }
 function dialogueText(lines){
  const exchange=el('div',null,'method-exchange');
  for(const line of lines){
   const row=el('p');
   const speaker=line.match(/^[\p{L}][\p{L} .’'-]{0,23}:\s/u)?.[0];
   if(!speaker)row.textContent=line;
   else row.append(el('strong',speaker.trim()),' ',el('em',line.slice(speaker.length).trim()));
   exchange.append(row);
  }
  return exchange;
 }
 function stepDialogue(leaf,lines){
  const scene=dialoguePlayer(doc,{el,button,dialogue:lines});
  register(leaf,scene.stop);
  return scene.stage;
 }
 function openScene(leaf,chapter){
  if(!sceneDialog){
   const dialog=el('dialog',null,'book-method-resources method-scene-dialog');
   dialog.append(button('Back to the page',()=>dialog.close()),el('div'));
   dialog.addEventListener('close',()=>{sceneSignal?.abort();dialog.lastElementChild.replaceChildren();});
   (leaf.closest('.book-shell')||doc.body).append(dialog);
   sceneDialog=dialog;
  }
  if(sceneDialog.open)return;
  sceneSignal=new win.AbortController();
  const canvas=el('canvas');
  const theme=chapter.motion==='auto'?chapterMotionTheme(chapter.title):chapter.motion;
  const first=chapter.greetingModel[0],firstSpeaker=first.split(':',1)[0];
  const second=chapter.greetingModel.find(line=>line.split(':',1)[0]!==firstSpeaker);
  const turns=[first,second].filter(Boolean).map(line=>{
   const colon=line.indexOf(':');
   return colon<0?['Speaker',line]:[line.slice(0,colon),line.slice(colon+1).trim()];
  });
  sceneDialog.setAttribute('aria-label','Animated scene · '+chapter.title);
  const play=mountChapterMotion(canvas,theme,sceneSignal.signal,turns);
  sceneDialog.lastElementChild.replaceChildren(canvas,button('Replay scene',play));
  sceneDialog.showModal();
 }
 function pageArt(leaf,art,chapter){
  if(art.photo||art.assetPhoto){
   const image=el('img',null,'method-page-art');
   image.src=art.assetPhoto?new URL('../images/'+art.assetPhoto,import.meta.url).href:
    new URL('../images/first-steps-unit-one/photos/'+art.photo+'.jpg',import.meta.url).href;
   image.alt=art.alt;
   image.style.objectPosition=art.position;
   image.loading='lazy';
   image.decoding='async';
   if(art.large)image.classList.add('method-page-art-large');
   if(chapter.motion){
    const frame=el('figure',null,'method-art-frame');
    const animate=button('Play scene',()=>openScene(leaf,chapter));
    animate.classList.add('method-art-play');
    animate.setAttribute('aria-haspopup','dialog');
    frame.append(image,animate);
    leaf.append(frame);
   }else leaf.append(image);
  }else{
   const sheet=el('figure',null,'method-document');
   sheet.append(el('figcaption',art.label),definitionList(art.rows));
   if(chapter.motion&&chapter.greetingModel.length>1&&art.label==='The situation at a glance'){
    const animate=button('Play scene',()=>openScene(leaf,chapter));
    animate.setAttribute('aria-haspopup','dialog');
    sheet.append(animate);
   }
   leaf.append(sheet);
  }
 }
 function pagePractice(leaf,practice){
  if(!practice)return;
  const block=el('aside',null,'method-page-practice');
  block.append(el('strong',practice.title),el('p',practice.prompt));
  if(practice.example){
   const example=el('p');
   example.append(el('em',practice.example));
   block.append(example);
  }
  leaf.append(block);
 }
 function speaking(leaf,chapter,task,id,record=false,compact=false){
  paragraphs(leaf,[task.prompt,compact?'':task.stimulus]);
  if(compact&&(task.steps?.length||task.stimulus)){
   const guidance=el('div');
   paragraphs(guidance,[task.stimulus]);
   if(task.steps?.length)guidance.append(bullets(task.steps,true));
   leaf.append(fold('Speaking steps',guidance));
  }else if(task.steps?.length)leaf.append(bullets(task.steps,true));
  if(task.model||task.dialogue){
   const model=task.dialogue?stepDialogue(leaf,task.dialogue):el('p');
   if(!task.dialogue)model.append(el('em',task.model));
   leaf.append(fold(task.dialogue?'Read the model conversation':'Language model',model));
  }
  if(task.criteria?.length)leaf.append(fold('Success criteria',bullets(task.criteria)));
  if(record){
   const panel=el('details');panel.append(el('summary','Record, play back and review'));
   leaf.append(panel);
   panel.addEventListener('toggle',()=>{
    if(!panel.open||expanded.has(panel))return;
    expanded.add(panel);
    const feedback=createStudioFeedback(doc,{objective:chapter.goal,level:item.book.series.band,responseLabel:'Transcript or notes from your recording',onComplete:()=>saveActivity(leaf,id)});
    const recorder=createStudioRecorder(doc,{duration:item.book.series.level>=11?210:item.book.series.level>=7?135:90,onTranscript:text=>feedback.setResponse(text),onRecord:()=>saveActivity(leaf,id)});
    panel.append(recorder.root,feedback.root);
    register(leaf,()=>{recorder.stop();feedback.stop();});
   });
  }else if(id){
   leaf.append(button('Mark as practised',()=>saveActivity(leaf,id)));
  }
 }
 function game(leaf,chapter){
  paragraphs(leaf,[chapter.game.setup,chapter.game.outcome]);
  const cards=el('div');
  for(const [name,info] of chapter.game.roles)cards.append(fold(name,el('p',info)));
  paragraphs(cards,[chapter.game.solo]);
  leaf.append(fold('Open the game cards',cards));
 }
 function preparation(leaf,chapter){
  if(!chapter.preparation)return;
  const kit=chapter.preparation;
  const rows=[['Vocabulary',kit.words],['Read before class',[kit.text]],['Grammar preview',[kit.grammar]],['Conversation',kit.questions],['Prepare one thing',[kit.task]]];
  const contents=fold('Prepare for Your Next Chapter',...rows.map(([label,values])=>fold(label,bullets(values))));
  leaf.append(contents);
  if(item.book.readingOnly)return;
  const download=button('Download preparation kit',()=>{
   const title='Prepare for Chapter '+kit.number+' · '+kit.title;
   const html='<!doctype html><html lang="en"><meta charset="utf-8"><title>'+escape(title)+'</title><style>body{max-width:44rem;margin:2rem auto;padding:0 1rem;font:1rem/1.55 system-ui;color:#193c32}li{margin:.4rem 0}</style><main><p>Speak Boldly</p><h1>'+escape(title)+'</h1>'+rows.map(([label,values])=>'<h2>'+escape(label)+'</h2><ul>'+values.map(value=>'<li>'+escape(value)+'</li>').join('')+'</ul>').join('')+'</main></html>';
   const url=win.URL.createObjectURL(new win.Blob([html],{type:'text/html'}));
   const link=el('a');link.href=url;link.download='Speak Boldly Level '+edition.level+' Chapter '+kit.number+' Preparation.html';
   doc.body.append(link);link.click();link.remove();win.setTimeout(()=>win.URL.revokeObjectURL(url),30000);
  });
  contents.append(download);
 }
 function functionExample(body,lesson){
  const labels=['Respond','Follow up','Build on the reply','Move the conversation on'];
  const heading=el('h4',lesson.title,'method-part-title');
  const models=definitionList(lesson.turns.map((turn,i)=>[labels[i],turn]));
  models.classList.add('method-function-models');
  const exchange=dialogueText([lesson.cue,...lesson.turns].map((line,i)=>(i%2?'Speaker B: ':'Speaker A: ')+line));
  const warning=el('aside',null,'method-function-note');
  warning.append(el('strong','Common mistake'),el('p',lesson.warning));
  body.append(heading,el('p',lesson.when),models,fold('Read the mini-dialogue',exchange),warning);
  if(lesson.extension){
   const note=el('aside',null,'method-function-note');
   note.append(el('strong',lesson.extension.heading),el('p',lesson.extension.body));
   body.append(note);
  }
 }
 function functionPractice(body,chapter,activeBook){
  const lesson=chapter.languageFunction;
  body.append(el('h4',lesson.title,'method-part-title'),el('p',lesson.when));
  body.append(el('p','You hear “'+lesson.cue+'”'));
  const model=lesson.turns[0];
  const options=[...lesson.turns.slice(1),model];
  const rotation=chapter.number%options.length;
  const tasks=[{prompt:'Which reply fits this moment in the conversation?',options:options.slice(rotation).concat(options.slice(0,rotation)),answer:[model],
   model:'This responds to the opening cue. The other choices fit later turns.'}];
  if(activeBook)tasks.push({prompt:'Write a different reply with the same purpose. Add a follow-up that would keep this exchange going.',
   model:'Try a reply that addresses the cue directly. Compare its tone with “'+model+'” and check that your follow-up refers to what the other speaker said.'});
  body.append(worksheet(body,tasks));
  const task=el('aside',null,'method-function-note');
  task.append(el('strong','Conversation Challenge'),el('p',lesson.speaking));
  body.append(task);
  if(activeBook)body.append(fold('Check your response',bullets(['Answer the other speaker’s actual point.','Use an expression that fits the relationship and setting.','Listen and continue from your partner’s reply.'])));
 }
 function purposeTrack(chapter,purpose,fallback){
  return chapter.tracks[chapter.listeningByPurpose?.[purpose]??fallback];
 }
 function addStudentPart(leaf,chapter,index){
  if(chapter.review){
   const exercise=chapter.reviewSequences[index];
   if(index===8){
    for(const [i,text] of exercise.intro.entries())leaf.append(fold('Source '+(i+1),el('p',text)));
   }else paragraphs(leaf,exercise.intro||[]);
   if(exercise.tasks)leaf.append(fold('Do the review exercises',worksheet(leaf,exercise.tasks)));
   if(exercise.track!==undefined){const track=chapter.tracks[exercise.track];leaf.append(listeningTask(leaf,track,track.title));}
   if(exercise.game)game(leaf,chapter);
   if(exercise.speaking)speaking(leaf,chapter,exercise.speaking,'',index===9);
   if(index===9)preparation(leaf,chapter);
   return;
  }
  switch(index){
  case 0:
   paragraphs(leaf,[chapter.scene]);
   if(chapter.objectives?.length)leaf.append(el('strong','By the end, I can'),bullets(chapter.objectives));
   else paragraphs(leaf,['I can '+chapter.goal+'.']);
   visual(leaf,chapter);
   paragraphs(leaf,chapter.warmup);
   break;
  case 1:
   const exchange=dialogueText(chapter.greetingModel);
   if(chapter.greetingModel.length>1){
    leaf.append(stepDialogue(leaf,chapter.greetingModel),fold('Read all lines',exchange));
   }else leaf.append(exchange);
   const track=purposeTrack(chapter,'dialogue',0);
   if(track)leaf.append(listeningTask(leaf,track,track.title));
   if(chapter.conversationPrompts){
    leaf.append(fold('Check the conversation',worksheet(leaf,chapter.conversationPrompts.comprehension)));
    leaf.append(fold('Keep talking',bullets(chapter.conversationPrompts.followup)));
   }
   break;
  case 2:
   paragraphs(leaf,[chapter.wordContext]);
   leaf.append(definitionList(chapter.words.map(entry=>[entry.term,entry.definition])));
   if(chapter.wordStudio){
    leaf.append(fold('Examples in use',definitionList(chapter.words.map(word=>[word.term,word.example]))));
    for(const {title,entries} of chapter.wordStudio)leaf.append(fold(title,definitionList(entries)));
   }
   leaf.append(fold('Use it',worksheet(leaf,chapter.written[0].tasks)));
   if(purposeTrack(chapter,'supplement',2))leaf.append(listeningTask(leaf,purposeTrack(chapter,'supplement',2),'Extra listening'));
   break;
  case 3: leaf.append(grammar(leaf,chapter));break;
  case 4:
   paragraphs(leaf,chapter.questionModel);
   leaf.append(fold('Check your questions',worksheet(leaf,chapter.guided)));
   break;
  case 5: game(leaf,chapter);break;
  case 6:
   paragraphs(leaf,chapter.reading.paragraphs);
   leaf.append(fold('Check the reading',worksheet(leaf,chapter.reading.tasks)));
   if(purposeTrack(chapter,'reading',1))leaf.append(listeningTask(leaf,purposeTrack(chapter,'reading',1),'Listen to the reading'));
   if(chapter.readingSpeaking?.length)leaf.append(fold('Talk about the reading',bullets(chapter.readingSpeaking)));
   if(chapter.advancedDossier)leaf.append(el('p','Continue to the companion source on the next page.'));
   break;
  case 7:
   paragraphs(leaf,[chapter.pronunciation.point]);
   const soundModel=el('p');
   soundModel.append(el('em',chapter.pronunciation.model));
   leaf.append(soundModel);
   paragraphs(leaf,[chapter.pronunciation.try]);
   if(chapter.soundSteps)leaf.append(fold('Listen, articulate, connect, record and review',bullets(chapter.soundSteps,true)));
   if(purposeTrack(chapter,'pronunciation',3))leaf.append(listeningTask(leaf,purposeTrack(chapter,'pronunciation',3),'Listen to the sound model'));
   break;
  case 8:
   paragraphs(leaf,[chapter.expressionContext]);
   const expressions=chapter.expressions.filter(([,note])=>!chapter.languageFunction||!/^Model a useful phrase\b/.test(note));
   if(expressions.length)leaf.append(chapter.languageFunction?fold('More useful expressions',definitionList(expressions)):definitionList(expressions));
   if(chapter.checkingDialogue)leaf.append(fold('Read the second conversation',stepDialogue(leaf,chapter.checkingDialogue)));
   if(chapter.badgeDemo){
    const demo=badgeCorrection(doc,{el,button,...chapter.badgeDemo});
    register(leaf,demo.stop);
    leaf.append(fold('Try the badge correction',demo.row));
   }
   leaf.append(fold('Culture Corner · Outside the curriculum',el('p',chapter.culture)));
   break;
  case 9: speaking(leaf,chapter,chapter.mission,null,false,!chapter.grammarForms);if(chapter.advancedDossier)leaf.append(fold('Extended task',el('p',chapter.advancedDossier.task)));preparation(leaf,chapter);
  }
 }
 function activityPart(leaf,chapter,index,paired){
  const id=chapter.number+'-'+index;
  const state=el('p');state.dataset.methodComplete='1';state.setAttribute('role','status');
  if(completed.has(id))state.textContent='Practised in this reading tab.';
  if(index<6){
   const activity=chapter.written[index];
   if(chapter.review&&activity.reading?.length){
    for(const [i,text] of activity.reading.entries())leaf.append(fold('Source '+(i+1),el('p',text)));
   }else paragraphs(leaf,activity.reading||[]);
   if(index===3&&chapter.advancedDossier&&!chapter.editorialPages)leaf.append(el('p','The two sources are on the next page.'));
   if(activity.track!==undefined)leaf.append(listeningTask(leaf,chapter.tracks[activity.track],chapter.tracks[activity.track].title));
   if(activity.model)paragraphs(leaf,[activity.model]);
   const form=worksheet(leaf,activity.tasks,id);
   if(chapter.grammarForms){
    if(activity.wordBank)leaf.append(el('p',activity.wordBank.join('  ·  '),'method-exercise-bank'));
    const exercises=el('ol',null,'method-exercise-preview');
    for(const task of activity.tasks){
     const question=el('li',task.prompt);
     if(task.options&&!task.options.every(option=>activity.wordBank?.includes(option))){
      question.append(el('span',task.options.join('  /  '),'method-exercise-options'));
     }else if(!task.options){
      const line=el('span',null,task.answer?'method-answer-line':'method-answer-line method-answer-line-long');
      line.setAttribute('aria-hidden','true');
      question.append(line);
     }
     exercises.append(question);
    }
    leaf.append(exercises);
    const open=button('Do these exercises',()=>openWorksheet(leaf,'Chapter '+chapter.number+' exercises',panel=>panel.append(form)));
    open.setAttribute('aria-haspopup','dialog');
    leaf.append(open);
   }else leaf.append(paired||index===3?fold('Open the exercises',form):form);
  }else{
   speaking(leaf,chapter,chapter.speaking[index-6],id,index===9||(index===6&&Boolean(chapter.soundSteps)),paired);
   if((index===9||(index===6&&chapter.soundSteps))&&purposeTrack(chapter,'pronunciation',3))leaf.append(listeningTask(leaf,purposeTrack(chapter,'pronunciation',3),'Listen to the sound model'));
  }
  leaf.append(state);
 }
 function mount(host,kind){
  const activeBook=kind==='activity';
  const chapters=el('ul',null,activeBook?'book-activity-chapters':'book-method-chapters');
  const pages=[],sections=[],hydrate=[],legacyKeys=new Map();
  const practiceSpace=new WeakMap();
  const chapterByNumber=new Map(edition.chapters.map(chapter=>[chapter.number,chapter]));
  function addPage(chapter,key,title,render){
   const leaf=el('article',null,activeBook?'book-activity-page method-leaf':'book-edition-page method-leaf');
   const pageNumber=pages.length+1;
   leaf.dataset.bookPageKey=key;
   leaf.dataset.bookStep=title;
   leaf.dataset.methodChapter=chapter.number;
   if(chapter.grammarForms)leaf.classList.add('method-editorial-chapter');
   const header=el('header',null,'method-page-header');
   header.append(el('p',chapter.optionalProject?'Optional capstone':'Chapter '+String(chapter.number).padStart(2,'0'),'method-page-meta'),el('h3',title,'method-page-title'));
   const body=el('div',null,'method-page-body');
   body.tabIndex=0;
   body.setAttribute('aria-label',title+' page content');
   body.addEventListener('toggle',event=>{
    if(event.target.tagName==='DETAILS')fitPage(body);
   },{capture:true});
   const footer=el('footer',null,'method-page-footer');
   const number=el('span',String(pageNumber),'method-page-number');
   number.setAttribute('aria-label','Page '+pageNumber);
   footer.append(number);
   leaf.append(header,body,footer);
   pages.push(leaf);
   hydrate.push(()=>{
    render(body);
    const end=el('div',null,'method-content-end');
    end.setAttribute('aria-hidden','true');
    body.append(end);
    practiceSpace.set(body,{chapter,end});
    presentation?.decoratePage(kind,pageNumber,leaf);
   });
  }
  for(const chapter of edition.chapters){
   const start=pages.length+1;
   sections.push({page:start,title:chapterLabel(chapter),optionalProject:Boolean(chapter.optionalProject)});
   const layout=chapter.layout?.[kind]||(activeBook?activityPages:studentPages);
   const practice=chapter.pagePractice?.[kind]||[];
   const extra=methodPracticePages(chapter,activeBook);
   const layoutPages=[];
   const functionKey=edition.version+'-'+kind+'-'+chapter.number+'-language-functions';
   const joinFunction=()=>flow.goTo(byKey.get(functionKey));
   let partNumber=0;
   for(const [index,page] of layout.entries()){
    const pageKey=edition.version+'-'+kind+'-'+chapter.number;
    const title=chapter.review&&!activeBook?(chapter.reviewSequences[partNumber]?.title||revisionSections[partNumber]):page.title;
    const pageNumber=pages.length+1;
    layoutPages.push(pageNumber);
    legacyKeys.set(pageKey+'-illustrated-'+(index+1),pageNumber);
    const parts=page.parts.map(([lessonStep,partTitle])=>{
     const review=chapter.review&&!activeBook;
     const step=review?partNumber:lessonStep;
     legacyKeys.set(edition.version+'-'+kind+'-'+chapter.number+'-'+(step+1),pageNumber);
     return {step,title:review?(chapter.reviewSequences[step]?.title||revisionSections[step]):partTitle,number:++partNumber};
    });
    addPage(chapter,pageKey+(chapter.number===1?'-editorial-':'-level-one-')+(index+1),title,body=>{
     if(index===0&&chapter.originalExtension){
      const original=chapter.originalExtension;
      const parts=[el('p',original.scene),fold('Original conversation',dialogueText(original.greetingModel)),
       fold('Original reading',...original.reading.paragraphs.map(value=>el('p',value))),
       fold('Original grammar',el('p',original.rule)),
       fold('Original activities',...original.written.map((activity,i)=>
        fold('Activity '+(i+1),worksheet(body,activity.tasks))))];
      body.append(fold('Optional extension · '+original.title,...parts));
     }
     if(index===0&&extra.length){
      const link=button(activeBook?'Open chapter exercises':'Open chapter practice',()=>flow.goTo(byKey.get(pageKey+'-practice-'+extra[0].key)));
      link.classList.add('method-practice-link');
      body.append(link);
     }
     if(page.art)pageArt(body,page.art,chapter);
     for(const {step,title,number} of parts){
      const block=el('section',null,'method-part');
      block.dataset.methodPart=String(number);
      const heading=el('h4',null,'method-part-title');
      heading.append(el('span',String(number).padStart(2,'0'),'method-part-number'),doc.createTextNode(' '+title));
      block.append(heading);
      if(chapter.languageFunction&&step===8){
       const link=button(activeBook?'Practise Language Functions':'Open Language Functions',joinFunction);
       link.classList.add('method-practice-link');
       block.append(el('p',chapter.languageFunction.title),link);
      }
      if(step===5&&!activeBook&&!chapter.review)block.append(el('strong','Game','method-game-label'));
      body.append(block);
      if(activeBook)activityPart(block,chapter,step,parts.length>1);else addStudentPart(block,chapter,step);
      const skill=chapter.performancePractice;
      if(skill){
       if(!activeBook&&step===0)block.append(fold('Speaking goal',el('p',skill.goal)));
       if(!activeBook&&step===1)block.append(fold('Model language',el('p',skill.model)));
       if(step===(activeBook?6:4))block.append(fold('Guided rehearsal',el('p',skill.guided)));
       if(step===9){
        const task=el('div');
        if(activeBook)task.append(el('p',skill.independent),el('p','Record one attempt. Listen for how clearly you answered the other speaker, then repeat with one improvement.'));
        else task.append(el('p',skill.independent));
        block.append(fold('Independent task · '+skill.goal,task));
       }
      }
     }
     if(page.game)body.append(fold(page.game.title,el('p',page.game.prompt)));
     pagePractice(body,practice[index]);
     const transfer=transferTasks[edition.level]?.[chapter.number];
     if(transfer&&parts.some(({step})=>step===(activeBook?8:9))){
      const task=fold(transfer[0],el('p',transfer[activeBook?2:1]));
      task.classList.add('method-page-practice');
      task.open=!singlePage.matches;
      body.append(task);
     }
    });
    if(chapter.languageFunction&&parts.some(part=>part.step===8)){
     addPage(chapter,functionKey,activeBook?'Language Functions · Practice':'Language Functions',body=>{
      body.classList.add('method-function-body');
      if(activeBook)functionPractice(body,chapter,true);
      else{
       const lesson=chapter.languageFunction;
       functionExample(body,lesson);
       body.append(el('strong','Conversation Challenge'),el('p',lesson.speaking));
       const check=button('Try the response',()=>openWorksheet(body,'Language Functions quick check',panel=>functionPractice(panel,chapter,false)));
       check.setAttribute('aria-haspopup','dialog');
       body.append(check);
      }
     });
    }
    const dossier=activeBook&&chapter.editorialPages?null:chapter.advancedDossier;
    if(dossier&&parts.some(part=>part.step===(activeBook?3:6))){
     const [first,second]=dossier.sources;
     addPage(chapter,pageKey+'-source-comparison','Compare the sources',body=>{
      if(activeBook)body.append(fold(first[0],el('p',first[1])));
      body.append(el('h4',second[0],'method-part-title'),el('p',second[1]),el('h4','Compare the evidence','method-part-title'));
      body.append(worksheet(body,chapter.reading.tasks.slice(0,2)));
      if(dossier.track!==undefined)body.append(listeningTask(body,chapter.tracks[dossier.track],'Listen to the companion source'));
     });
    }
   }
   sixPageDestinations[kind].forEach((page,index)=>{
    legacyKeys.set(edition.version+'-'+kind+'-'+chapter.number+'-page-'+(index+1),layoutPages[page-1]||layoutPages.at(-1));
   });
   for(const page of chapter.editorialPages?.[kind]||[]){
    addPage(chapter,edition.version+'-'+kind+'-'+chapter.number+'-editorial-'+page.key,page.title,body=>{
     paragraphs(body,page.context||[]);
     if(page.document)pageArt(body,page.document,chapter);
     if(page.steps?.length)body.append(bullets(page.steps,true));
     if(page.tasks?.length)body.append(fold('Open the exercises',worksheet(body,page.tasks)));
     if(page.speaking)speaking(body,chapter,page.speaking,chapter.number+'-'+page.key,Boolean(page.record),true);
     if(page.track!==undefined)body.append(listeningTask(body,chapter.tracks[page.track],chapter.tracks[page.track].title));
    });
   }
   for(const page of extra){
    addPage(chapter,edition.version+'-'+kind+'-'+chapter.number+'-practice-'+page.key,page.title,body=>{
     renderMethodPractice(doc,body,page,chapter,item.book.series.band,{
      el,button,fold,worksheet,listeningTask,dialogueText,register
     });
    });
   }
  }
  const byKey=new Map(pages.map((node,index)=>[node.dataset.bookPageKey,index+1]));
  const mapping={
   key:page=>pages[page-1]?.dataset.bookPageKey,
   fromKey:key=>byKey.get(key)||legacyKeys.get(key),
   fromSource:unit=>sections.find(section=>pages[section.page-1].dataset.methodChapter===String(unit))?.page||1,
   toSource:page=>Number(pages[page-1]?.dataset.methodChapter)||0
  };
  function fitPage(body){
   const space=practiceSpace.get(body);
   if(!space||!body.clientHeight)return;
   if(space.panel)space.panel.hidden=true;
   if(!body.classList.contains('method-function-body')){
    for(const size of ['large','medium','regular','compact','dense']){
     body.dataset.pageFit=size;
     if(body.scrollHeight<=body.clientHeight+1)break;
    }
   }
   const bodyTop=body.getBoundingClientRect().top;
   const end=space.end.getBoundingClientRect().top;
   const remaining=Math.floor(body.clientHeight-(end-bodyTop+body.scrollTop))-7;
   if(remaining<67)return;
   if(!space.panel){
    const chapter=space.chapter;
    const content=body.textContent;
    const prompts=[chapter.languageFunction?.speaking,...(chapter.speaking||[]).map(task=>task.prompt)];
    const prompt=prompts.find(text=>text&&!content.includes(text))||
     'Use a phrase from “'+chapter.title+'” in a new example. Say it aloud, then write a possible reply.';
    const panel=el('section',null,'method-apply-space');
    const label=el('label');
    const answer=el('textarea');
    answer.rows=2;
    answer.maxLength=2000;
    answer.placeholder='Write your response';
    label.append(el('strong',activeBook?'Extend your practice':'Apply it'),el('span',prompt),answer);
    panel.append(label);
    body.append(panel);
    space.panel=panel;
    space.answer=answer;
   }
   space.panel.classList.toggle('method-apply-space-compact',remaining<104);
   space.panel.hidden=false;
   space.panel.style.blockSize=remaining+'px';
   if(space.answer.clientHeight<25&&!space.answer.value)space.panel.hidden=true;
  }
  const resize=new win.ResizeObserver(entries=>{
   for(const {target} of entries)fitPage(target);
  });
  signal.addEventListener('abort',()=>resize.disconnect(),{once:true});
  let activePage=1;
  const flow=createBookFlow(doc,host,{pages,sections,idPrefix:'method-'+kind,readingFit:true,kind:activeBook?'Activity Book':'Student Book',signal,preview:true,paginate:true,spreadGuide:true,visibleOnly:item.book.readingOnly,
   initialPage:mapping.fromKey(presentation?.initialKey(kind))||1,
   onNear(number,visible){
    if(!visible)return;
    hydrate[number-1]?.();
    hydrate[number-1]=null;
   },
   onChange(page,visible){
    activePage=page;
    pause();
    stopAudio();
    visibleLeaves=visible.map(number=>pages[number-1]);
    resize.disconnect();
    for(const leaf of visibleLeaves)resize.observe(leaf.querySelector('.method-page-body'));
    current=chapterByNumber.get(mapping.toSource(page))||edition.chapters[0];
    onPageChange(kind,page,visible,current.number);
   }
  });
  for(const chapter of sections){
   const row=el('li'),link=button(chapter.title,()=>{onChapter();flow.goTo(chapter.page);});
   link.className='book-chapter-link';row.append(link);chapters.append(row);
  }
  return {shell:host,chapters,show(unit){
   presentation?.onNavigation(kind,flow.goTo,mapping);
   if(unit&&unit!==mapping.toSource(activePage))flow.goTo(mapping.fromSource(unit));
   current=chapterByNumber.get(mapping.toSource(activePage))||edition.chapters[0];
   visibleLeaves=[...host.querySelectorAll('.method-leaf:not([hidden])')];
   flow.restore();
  },dismiss:pause};
 }
 function renderResources(container,part){
  if(part==='guide'&&presentation&&current.teacherGuide){
   const guide=current.teacherGuide;
   const panel=el('div',null,'method-resources');
   panel.append(el('h3',chapterLabel(current)),el('p','Can-do · '+guide.mission),
    definitionList(guide.route||[
     ['0–8 min','Set the scene and ask the first question.'],
     ['8–20 min','Work through the dialogue. Check the main idea and one detail.'],
     ['20–32 min','Model the grammar and change one detail aloud.'],
     ['32–42 min','Read for a practical detail and practise the sound or stress.'],
     ['42–55 min',guide.decision],
     ['55–60 min',guide.evidence],
     ['Homework or optional extension',guide.homework||'Complete a remaining Activity Book task or prepare for the next chapter.'],
     ['Remedial practice',guide.support],['Optional extension',guide.challenge]
    ]));
   container.append(panel);
   return;
  }
  if(part==='audio'){
   const group=el('div');
   for(const track of current.tracks)group.append(listeningTask(group,track,track.title));
   const credits=el('p');
   const vctk=el('a','CSTR VCTK Corpus v0.92');
   vctk.href='https://datashare.ed.ac.uk/handle/10283/3443';
   const license=el('a','CC BY 4.0');
   license.href='https://creativecommons.org/licenses/by/4.0/';
   for(const link of [vctk,license]){link.target='_blank';link.rel='noopener noreferrer';}
   credits.append('The model recordings use synthesized Piper voices. VCTK source for First Steps and Building Connections: ',vctk,
    ' by Junichi Yamagishi, Christophe Veaux and Kirsten MacDonald (',license,'). Synthesized from the Speak Boldly scripts.');
   group.append(fold('Voice credits',credits));
   container.append(group);
   return;
  }
  if(part==='kit'){
   const group=el('div');
   preparation(group,current);
   if(!group.children.length)group.append(el('p','Preparation kits appear at the end of teaching chapters.'));
   container.append(group);
   return;
  }
  const resources=edition.resources;
  const group=el('div',null,'method-resources');
  if(edition.level===1||edition.photoCredits?.length){
   const sources=el('ul');
   for(const [label,id] of [...(edition.level===1?unitPhotoCredits:[]),...(edition.photoCredits||[]).map(photo=>['Chapter '+photo.unit+' · '+photo.book,photo.id])]){
    const link=el('a',label);
    link.href='https://www.pexels.com/photo/'+id+'/';
    link.target='_blank';
    link.rel='noopener noreferrer';
    const entry=el('li');entry.append(link);sources.append(entry);
   }
   group.append(fold('Photo credits',sources));
  }
  const allWords=edition.chapters.flatMap(chapter=>chapter.words);
  const words=[...new Map(allWords.map(word=>[word.term.toLocaleLowerCase('en'),word])).values()].sort((a,b)=>a.term.localeCompare(b.term,'en'));
  if(part==='grammar')group.append(fold('Grammar revision',...edition.chapters.filter(chapter=>!chapter.review).map(chapter=>el('p',chapterLabel(chapter)+' · '+chapter.rule))));
  const list=(name,entries)=>group.append(fold(name,bullets(entries)));
  list('Vocabulary glossary',words.map(word=>word.term+' · '+word.definition+' Example: '+word.example));
  list('IPA pronunciation glossary',words.filter(word=>word.ipa).map(word=>word.term+' · '+word.ipa));
  list('Idioms and fixed expressions',resources.idioms);
  list('Phrasal verbs',resources.phrasal);
  list('Irregular verbs · V1 / V2 / V3',resources.irregular);
  list('Speaking revision',edition.chapters.map(chapter=>chapterLabel(chapter)+' · '+chapter.speaking[2].prompt));
  list('Self-assessment',resources.selfAssessment);
  group.append(fold('More ways to check politely',definitionList(current.tips.map(note=>[note.title,note.body]))));
  group.append(fold('Listening transcript index',...edition.chapters.map(chapter=>fold(chapterLabel(chapter),...chapter.tracks.map(track=>el('p',track.id+' · '+track.title)),))));
  if(presentation){
   group.append(fold('Activity Book answer key',...edition.chapters.map(chapter=>fold(chapterLabel(chapter),...chapter.written.flatMap(activity=>activity.tasks.map(task=>el('p',task.prompt+' '+(task.answer?.join(' / ')||'Open response.')+' '+task.model)))))));
  }
  const written=edition.chapters.length*10;
  group.append(el('p',completed.size+' of '+written+' activities practised in this tab.'));
  container.append(group);
 }
 return {mount,renderResources,pause,stopCurrentListening,currentUnit:()=>current.number};
}
