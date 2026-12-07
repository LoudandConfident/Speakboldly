import {createBookSpeakingPractice} from './student-book-speaking.js?v=book-world-1';
import {createBookFlow} from './book-reading-flow.js?v=studio-reader-2027';

const instructions={
 choice:'Choose the correct answer.',
 complete:'Complete the sentence.',
 correction:'Correct the mistake.',
 writing:'Write your answer.'
};

function normalize(value){
 return value.normalize('NFKC').toLowerCase().replace(/[‘’]/g,"'").replace(/[.,!?;:]/g,'').replace(/\s+/g,' ').trim();
}

export function createActivityBook(doc,entries,{makeAudio,onTurn,onChapter,signal,preview=false}){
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
 const chapters=el('ul',null,'book-activity-chapters');
 const chapterLinks=[];
 const pages=new Map();
 let shown=-1,reader;
 for(const [index,entry] of entries.entries()){
  const row=el('li');
  const control=button(entry.name,()=>{onChapter();reader.goTo(index*2+1);});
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

  const passage=el('div',null,'book-practice-heading');
  passage.append(el('span','1.','book-exercise-number'));
  const audio=makeAudio(entry.audioId,entry.readingTitle,entry.paragraphs.join(' '));
  if(audio)passage.append(audio);
  passage.append(el('h3',entry.readingTitle));
  reading.append(passage);
  for(const paragraph of entry.paragraphs)reading.append(el('p',paragraph));
  practice.append(el('h3','Check your understanding'));
  for(const [i,item] of entry.exercises.entries())practice.append(exercise(item,i+2));
  const speaking=el('details',null,'book-activity-recording');
  speaking.append(el('summary','Record a response'),el('p',entry.speakingPrompt,'book-speaking-prompt'));
  const recorder=createBookSpeakingPractice(doc,speaking,onTurn,{instructions:'Say your response aloud, then play it back.'});
  practice.append(speaking);
  const views={reading,practice,recorder};
  pages.set(index,views);
  return views;
 }

 const sheets=entries.flatMap((_,index)=>{
  const {reading,practice}=chapter(index);
  return [reading,practice];
 });
 reader=createBookFlow(doc,shell,{
  pages:sheets,sections:entries.map((entry,index)=>({title:entry.name,page:index*2+1})),
  kind:'Activity Book',signal,preview,
  onChange:(page)=>{
   pages.get(shown)?.recorder.dismiss();
   onTurn();
   shown=Math.floor((page-1)/2);
   for(const [index,link] of chapterLinks.entries()){
    if(index===shown)link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
   }
  }
 });
 signal.addEventListener('abort',()=>{for(const view of pages.values())view.recorder.reset();},{once:true});
 return {shell,chapters,show:reader.restore,dismiss:()=>pages.get(shown)?.recorder.dismiss()};
}
