import {appendSessionTasks,sessionCast} from './book-session-practice.js?v=unified-book-type-1';

const lineBreak = /\n\s*/g;
const clean = value => (value||'').trim().replace(lineBreak,' ').replace(/\s+/g,' ');
const contextWords = value => (value.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]).join(' ');

function until(text,start,end){
 const parts=text.split(start);
 if(parts.length<2)return '';
 return clean(parts[1].split(end)[0]);
}

export function chapterReading(text){
 return [
  until(text,/Read\s*[•·]\s*First text\s*\n/i,/\n\s*(?:Second text|Read, mark and compare)/i),
  until(text,/Second text\s*[•·]\s*Compare the details\s*\n/i,/\n\s*Read, mark and compare/i)
 ].filter(Boolean);
}

export function chapterWords(texts,reading){
 const context=contextWords(reading.join(' '));
 const entries=texts.flatMap(text=>Array.from(text.matchAll(/^([^\n]+)\n\s*Meaning\s*\/([\s\S]+?)\n\s*Model\s*\/([\s\S]+?)\n\s*Practice\s*\/\s*([^\n]*)/gim),
  ([,term,meaning,example,practice])=>({term:clean(term),meaning:clean(meaning),example:clean(example),practice:clean(practice)})));
 const unique=[...new Map(entries.map(item=>[contextWords(item.term),item])).values()];
 const occurs=item=>(' '+context+' ').includes(' '+contextWords(item.term)+' ');
 return [...unique.filter(occurs),...unique.filter(item=>!occurs(item))].slice(0,3).map(item=>({...item,inReading:occurs(item)}));
}

function chapterGrammar(text){
 const heading=text.match(/LANGUAGE FOCUS\s*[•·]\s*GRAMMAR\s*\n\s*CHAPTER\s+\d+\s*\n([\s\S]+?)\n[^\n]*\bCh\s*\d+\s*[·•]\s*G\b/i)?.[1];
 const explanation=until(text,/(?:^|\n)\s*Meaning(?: and form)?\s*\n/i,/\n\s*(?:Form and pattern|Common pitfalls|Model to adapt|Practice zone)/i);
 const examples=until(text,/(?:^|\n)\s*Model to adapt\s*\n/i,/\n\s*Practice zone/i).split(/[•·]/).map(clean);
 const model=examples.find(example=>example.length>0&&example.length<=110)||'';
 const rule=explanation.match(/^.{1,140}?[.!?](?=\s|$)/)?.[0]||(explanation.length<=140?explanation:'');
 return [clean(heading),rule,model];
}

function partnerTask(text){
 return until(text,/\bSpeak\s*\/[^\n]+\n/i,/\n\s*(?:Rehearse, switch, report|OPEN WRITING)/i);
}

/** Keep the original readings, audio links and worksheet page IDs while putting practice first. */
export function planChapterLesson(section,sourcePages,lastChapter){
 const number=Number(section.title.match(/^(?:Chapter\s+)?(\d{1,2})[.\s:–-]+/i)?.[1]);
 const find=label=>section.parts?.find(part=>part.title.toLowerCase()===label)?.page;
 const vocabulary=find('vocabulary and grammar practice'),game=find('icebreaker or game'),listen=find('listening and speaking');
 if(!number||!(section.page<vocabulary&&vocabulary<game-1&&game<listen)||
  ![vocabulary,game-1,game,listen].every(page=>sourcePages.includes(page)))return null;
 const vocabularyPages=sourcePages.filter(page=>page>=vocabulary&&page<game-1);
 return {
  number,vocabularyPages,game,listen,grammar:game-1,
  keepGame:number%3===0&&!lastChapter,
  extensions:sourcePages.filter(page=>page!==listen&&page!==game)
 };
}

export function createChapterLesson(doc,section,sourcePages,{readText,level,lastChapter}){
 const plan=planChapterLesson(section,sourcePages,lastChapter);
 if(!plan)return null;
 const make=(tag,text,cls)=>{
  const element=doc.createElement(tag);
  if(text)element.textContent=text;
  if(cls)element.className=cls;
  return element;
 };
 const title=section.title.replace(/^(?:Chapter\s+)?\d{1,2}[.\s:–-]+/i,'');
 function page(kind,label,heading,step){
  const leaf=make('article',null,'document-book-leaf book-lesson-page');
  leaf.dataset.bookPageKey='chapter-'+section.page+'-'+kind;
  leaf.dataset.bookStep=step;
  leaf.append(make('p',label,'book-edition-kicker'),make('h3',heading));
  return leaf;
 }
 const reading=page('reading-context','Read & notice',title,'Read the situation, then notice three useful words');
 const speaking=page('speaking-practice','Speak & report',title,'Follow the chapter’s speaking instructions');
 const sentences=page('sentences','Use the language',title,'Read the grammar example, then practise');
 const cached=new Map();
 function source(number){
  if(!cached.has(number))cached.set(number,readText(number).catch(()=> ''));
  return cached.get(number);
 }
 const status=leaf=>{
  const loading=make('p','Loading chapter…','book-lesson-loading');
  leaf.append(loading);
  return loading;
 };
 const readingStatus=status(reading),speakingStatus=status(speaking),sentenceStatus=status(sentences);
 let material;
 function studyMaterial(){
  return material??=Promise.all([source(section.page),source(plan.grammar),...plan.vocabularyPages.map(source)]).then(([opening,grammar,...vocabulary])=>{
   const passages=chapterReading(opening);
   return {passages,grammar,words:chapterWords(vocabulary,passages),cast:sessionCast(opening,plan.number,level)};
  });
 }
 async function read(){
  const {passages,words,cast}=await studyMaterial();
  readingStatus.remove();
  reading.dataset.bookCast=cast.join(' and ');
  if(!passages.length){
   reading.append(make('p','Read the opening text in the extended chapter pages, then tell a partner what the situation is.'));
   return;
  }
  for(const [i,passage] of passages.entries()){
   if(i===0){
    reading.append(make('h4','First text'),make('p',passage,'book-lesson-passage'));
    continue;
   }
   const entries=passage.split(/\s+(?=(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\s+\d{1,2}:\d{2})/i);
   if(entries.length>1){
    const schedule=make('ul',null,'book-session-text book-session-schedule');
    for(const entry of entries)schedule.append(make('li',entry));
    reading.append(make('h4','Schedule'),schedule);
   }else reading.append(make('h4','Second text'),make('p',passage,'book-lesson-passage book-session-text'));
  }
  if(words.length){
   const list=make('dl',null,'book-lesson-words');
   for(const word of words){
    const entry=make('div');
    entry.append(make('dt',word.term),make('dd',word.meaning));
    if(!word.inReading)entry.append(make('dd',word.example,'book-lesson-example'));
    list.append(entry);
   }
   reading.append(make('h4','Words in context'),list);
  }
 }
 async function speak(){
  const [{words,cast},listening]=await Promise.all([studyMaterial(),source(plan.listen)]);
  speakingStatus.remove();
  speaking.dataset.bookCast=cast.join(' and ');
  const task=partnerTask(listening);
  const followUp=until(listening,/(?:^|\n)\s*Rehearse, switch, report\s*\n/i,/\n\s*(?:OPEN WRITING|Write\s*\/|[AS]\d{2}\s*\/)/i);
  if(task) speaking.append(make('h4','Say it with a partner'),make('p',task));
  if(followUp&&followUp.length<=260) speaking.append(make('h4','Rehearse, switch, report'),make('p',followUp));
  if(!task) speaking.append(make('p','Use the speaking instructions on the listening page.'));
  if(words.length) speaking.append(make('p',words.map(({term})=>term).join(' · '),'book-lesson-word-cue'));
 }
 async function practise(){
  const data=await studyMaterial();
  sentenceStatus.remove();
  sentences.dataset.bookCast=data.cast.join(' and ');
  const [grammar,rule,example]=chapterGrammar(data.grammar);
  if(grammar&&(rule||example)){
   const note=make('div',null,'book-lesson-grammar');
   note.append(make('h4',grammar));
   if(rule)note.append(make('p',rule));
   if(example)note.append(make('p',example,'book-lesson-grammar-model'));
   sentences.append(note);
  }
  appendSessionTasks(doc,sentences,data,{number:plan.number});
 }
 return {reading,speaking,sentences,read,speak,practise,studyMaterial,plan};
}
