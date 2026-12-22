const clean=value=>(value||'').replace(/\s+/g,' ').trim();
const normalize=value=>clean(value).normalize('NFKC').toLocaleLowerCase().replace(/[’‘]/g,"'").replace(/[.!?]+$/,'');
const names=[
 ['Amara','Hiro'],['Linh','Mateo'],['Zofia','Kwame'],['Noor','Ji-woo'],
 ['Ravi','Inês'],['Nour','Tomás'],['Chinedu','Mei'],['Ana María','Tariq']
];

export function sessionCast(opening,number,level){
 const line=clean(opening).match(/(?:already know|partner)\.\s*([\p{L}][\p{L}\p{M} ’'-]{0,90})\s+will be your practice roles/iu)?.[1];
 const cast=clean(line).split(/\s+and\s+/i);
 return cast.length===2&&cast.every(name=>name.length>1)?cast:names[(number+level-2)%names.length];
}

export function grammarItems(text){
 const exercise=text.split(/Practice zone\s*\n/i)[1]?.split(/Cover the model|Check after you try/i)[0]||'';
 const key=text.split(/Check after you try\s*:\s*/i)[1]||'';
 const solutions=new Map(Array.from(key.matchAll(/(?:^|[•·])\s*(\d+)\s+([^•·]+)/g),([,number,answer])=>[Number(number),clean(answer)]));
 return Array.from(exercise.matchAll(/^\s*0?(\d+)\s+([^\n]+)/gm),([,number,line])=>{
  const answer=solutions.get(Number(number)),prompt=clean(line);
  return {prompt,answer};
 }).filter(({prompt,answer})=>answer&&prompt.length<=150&&answer.length<=150);
}

function firstSentence(paragraph){
 return paragraph?.match(/^.{4,135}?[.!?](?=\s|$)/)?.[0]||(paragraph?.length<=135?paragraph:'');
}

export function sessionTasks({passages,words,grammar},activity=false){
 const index=Number(activity),original=grammarItems(grammar);
 const repairs=original
  .filter(item=>/^Repair\s*:/i.test(item.prompt))
  .map(({prompt,answer})=>({prompt:prompt.replace(/^Repair\s*:\s*/i,''),answer}))
  .filter(({prompt,answer})=>normalize(prompt)!==normalize(answer));
 const blanks=original.filter(item=>/___/.test(item.prompt)&&!/^Repair\s*:/i.test(item.prompt));
 const first=firstSentence(passages[index]),second=firstSentence(passages[1-index]);
 const repair=repairs[index]||repairs[0];
 const alternate=blanks[1-index];
 const options=alternate?.prompt.match(/^(.*?)\s*\(([^()/]+)\s*\/\s*([^()/]+)\)\s*$/);
 const other=options?.slice(2).map(clean).find(option=>normalize(option)!==normalize(alternate.answer));
 const choice=repair
  ?{instruction:'Choose the corrected sentence.',correct:repair.answer,other:repair.prompt}
  :options&&other
   ?{instruction:'Choose the complete sentence.',correct:options[1].replace(/_+/g,()=>alternate.answer),other:options[1].replace(/_+/g,()=>other)}
   :first&&second&&normalize(first)!==normalize(second)
   ?{instruction:'Choose the opening sentence of the '+(activity?'second text':'first text')+'.',correct:first,other:second}
   :null;
 const exercise=blanks[index]||blanks[0];
 if(exercise)return {choice,complete:exercise};
 if(repair)return {choice,complete:{...(repairs[(index+1)%repairs.length]),repair:true}};
 const word=words[index]||words[0];
 return {choice,complete:word?.practice?{prompt:word.practice,answer:word.term}:null};
}

export function appendSessionTasks(doc,leaf,material,{activity,number}){
 const make=(tag,text,cls)=>{
  const node=doc.createElement(tag);
  if(text)node.textContent=text;
  if(cls)node.className=cls;
  return node;
 };
 const {choice,complete}=sessionTasks(material,activity);
 if(!choice&&!complete){leaf.append(make('p','Continue to the chapter practice pages.'));return;}
 leaf.append(make('h4','Work with sentences'));
 if(choice){
  const field=make('fieldset',null,'book-session-choice');
  field.append(make('legend',choice.instruction));
  const feedback=make('p',null,'book-session-feedback');
  feedback.setAttribute('role','status');
  const answers=number%2?[choice.other,choice.correct]:[choice.correct,choice.other];
  for(const answer of answers){
   const control=make('button',answer);
   control.type='button';
   control.onclick=()=>{
    for(const option of field.querySelectorAll('button'))option.setAttribute('aria-pressed',String(option===control));
    feedback.textContent=answer===choice.correct?'Correct.':'Try the other sentence.';
   };
   field.append(control);
  }
  field.append(feedback);
  leaf.append(field);
 }
 if(!complete)return;
 const form=make('form',null,'book-session-completion');
 const prompt=make('label',(complete.repair?'Correct the sentence. ':'Complete the sentence. ')+complete.prompt);
 const input=make('input');
 input.type='text';
 input.autocomplete='off';
 input.spellcheck=true;
 prompt.append(input);
 const check=make('button','Check');
 check.type='submit';
 const correction=make('p',null,'book-session-feedback');
 correction.setAttribute('role','status');
 form.append(prompt,check,correction);
 form.onsubmit=event=>{
  event.preventDefault();
  correction.textContent=!input.value.trim()?'Write an answer first.':
   normalize(input.value)===normalize(complete.answer)?'Correct.':'Model answer: '+complete.answer;
 };
 leaf.append(form);
}
