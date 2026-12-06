import {createBookSpeakingPractice} from './student-book-speaking.js?v=book-workbook-1';
import {bookSinglePageQuery} from './portal-document.js?v=book-workbook-1';

const instructions={
 choice:'Choose the correct answer.',
 complete:'Complete the sentence.',
 correction:'Correct the mistake.',
 writing:'Write your answer.'
};

function normalize(value){
 return value.normalize('NFKC').toLowerCase().replace(/[‘’]/g,"'").replace(/[.,!?;:]/g,'').replace(/\s+/g,' ').trim();
}

export function createActivityBook(doc,entries,{makeAudio,onTurn,onChapter,signal}){
 const el=(tag,text,cls)=>{
  const node=doc.createElement(tag);
  if(text)node.textContent=text;
  if(cls)node.className=cls;
  return node;
 };
 const button=(label,action)=>{
  const control=el('button',label);
  control.type='button';
  control.onclick=action;
  return control;
 };
 const shell=el('section',null,'book-activity-reader');
 shell.setAttribute('aria-label','Activity Book pages');
 const actions=el('nav',null,'book-reader-bar book-activity-nav');
 actions.setAttribute('aria-label','Activity Book page navigation');
 const previous=button('←',()=>turn(start-1));
 const next=button('→',()=>turn(start+(onePage.matches?1:2)));
 previous.setAttribute('aria-label','Previous activity page');
 next.setAttribute('aria-label','Next activity page');
 const pageStatus=el('span');
 pageStatus.setAttribute('role','status');
 actions.append(previous,pageStatus,next);
 const spread=el('div',null,'book-activity-spread');
 shell.append(actions,spread);
 const chapters=el('ul',null,'book-activity-chapters');
 const onePage=doc.defaultView.matchMedia(bookSinglePageQuery);
 const chapterLinks=[];
 const pages=new Map();
 let page=0,start=0,shown=-1;
 for(const [index,entry] of entries.entries()){
  const row=el('li');
  const control=button(entry.name,()=>{onChapter();turn(index*2);});
  control.className='book-chapter-link';
  chapterLinks.push(control);
  row.append(control);
  chapters.append(row);
 }

 function exercise(item,number){
  const form=el('form',null,'book-exercise');
  const group=el('fieldset');
  group.append(el('legend',number+'. '+instructions[item.kind]));
  const prompt=el('label',item.prompt,'book-exercise-prompt');
  let field;
  if(item.kind==='choice'){
   group.append(el('p',item.prompt,'book-exercise-prompt'));
   for(const option of item.options){
    const label=el('label',null,'book-exercise-choice');
    const radio=el('input');
    radio.type='radio';
    radio.name='answer';
    radio.value=option;
    label.append(radio,el('span',option));
    group.append(label);
   }
  }else{
   field=el(item.kind==='writing'?'textarea':'input');
   if(item.kind==='writing')field.rows=3;
   field.name='answer';
   field.spellcheck=item.kind==='writing';
   field.autocomplete='off';
   prompt.append(field);
   group.append(prompt);
  }
  const check=el('button',item.kind==='writing'?'Compare with an example':'Check answer');
  check.type='submit';
  const feedback=el('p',null,'book-exercise-feedback');
  feedback.setAttribute('role','status');
  group.append(check,feedback);
  form.append(group);
  form.oninput=()=>{feedback.textContent='';delete feedback.dataset.result;};
  form.onsubmit=event=>{
   event.preventDefault();
   const answer=new doc.defaultView.FormData(form).get('answer')?.trim();
   if(!answer){feedback.textContent=item.kind==='choice'?'Choose an answer first.':'Write an answer first.';return;}
   if(item.kind==='writing'){feedback.textContent='Example: '+item.example;return;}
   const correct=item.answers.some(value=>normalize(value)===normalize(answer));
   feedback.dataset.result=correct?'correct':'retry';
   feedback.textContent=correct?'Correct. '+item.explanation:'Try again. '+item.hint;
  };
  return form;
 }

 function chapter(index){
  if(pages.has(index))return pages.get(index);
  const entry=entries[index];
  const reading=el('article',null,'book-activity-page');
  const practice=el('article',null,'book-activity-page');
  reading.append(el('p','Activity Book','book-activity-series'),el('h2',entry.name));
  const passage=el('div',null,'book-practice-heading');
  passage.append(el('span','1.','book-exercise-number'));
  const audio=makeAudio(entry.audioId,entry.readingTitle);
  if(audio)passage.append(audio);
  passage.append(el('h3',entry.readingTitle));
  reading.append(passage);
  for(const paragraph of entry.paragraphs)reading.append(el('p',paragraph));
  practice.append(el('p','Activity Book','book-activity-series'),el('h2','Check your understanding'));
  for(const [i,item] of entry.exercises.entries())practice.append(exercise(item,i+2));
  const speaking=el('details',null,'book-activity-recording');
  speaking.append(el('summary','Record a response'),el('p',entry.speakingPrompt,'book-speaking-prompt'));
  const recorder=createBookSpeakingPractice(doc,speaking,onTurn,{instructions:'Say your response aloud, then play it back.'});
  practice.append(speaking);
  const views={reading,practice,recorder};
  pages.set(index,views);
  return views;
 }

 function turn(target,{focus=true}={}){
  const total=entries.length*2;
  if(target<0||target>=total)return;
  pages.get(shown)?.recorder.dismiss();
  onTurn();
  page=target;
  shown=Math.floor(page/2);
  start=onePage.matches?page:shown*2;
  const {reading,practice}=chapter(shown);
  const visible=onePage.matches?[page%2?practice:reading]:[reading,practice];
  spread.replaceChildren(...visible);
  spread.dataset.pages=String(visible.length);
  pageStatus.textContent=onePage.matches?'Page '+(start+1)+' of '+total:'Pages '+(start+1)+'–'+(start+2)+' of '+total;
  previous.disabled=start===0;
  next.disabled=start+visible.length===total;
  for(const [index,link] of chapterLinks.entries()){
   if(index===shown)link.setAttribute('aria-current','location');
   else link.removeAttribute('aria-current');
  }
  if(focus){actions.tabIndex=-1;actions.focus({preventScroll:true});shell.scrollIntoView({block:'start'});}
 }
 const resize=()=>{if(!shell.hidden)turn(page,{focus:false});};
 onePage.addEventListener('change',resize,{signal});
 signal.addEventListener('abort',()=>{for(const view of pages.values())view.recorder.reset();},{once:true});
 return {shell,chapters,show:()=>turn(page,{focus:false}),dismiss:()=>pages.get(shown)?.recorder.dismiss()};
}
