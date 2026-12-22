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
 const entries=texts.flatMap(text=>Array.from(text.matchAll(/^([^\n]+)\n\s*Meaning\s*\/([\s\S]+?)\n\s*Model\s*\/([\s\S]+?)(?=\n\s*Practice\s*\/)/gim),
  ([,term,meaning,example])=>({term:clean(term),meaning:clean(meaning),example:clean(example)})));
 const unique=[...new Map(entries.map(item=>[contextWords(item.term),item])).values()];
 const occurs=item=>(' '+context+' ').includes(' '+contextWords(item.term)+' ');
 return [...unique.filter(occurs),...unique.filter(item=>!occurs(item))].slice(0,3).map(item=>({...item,inReading:occurs(item)}));
}

function chapterGrammar(text){
 const heading=text.match(/LANGUAGE FOCUS\s*[•·]\s*GRAMMAR\s*\n\s*CHAPTER\s+\d+\s*\n([\s\S]+?)\n[^\n]*\bCh\s*\d+\s*[·•]\s*G\b/i)?.[1];
 const explanation=until(text,/(?:^|\n)\s*Meaning\s*\n/i,/\n\s*(?:Form and pattern|Common pitfalls|Model to adapt|Practice zone)/i);
 return [clean(heading),explanation.match(/^.{1,140}?[.!?](?=\s|$)/)?.[0]||(explanation.length<=140?explanation:'')].filter(Boolean);
}

function partnerTask(text){
 return until(text,/\bSpeak\s*\/[^\n]+\n/i,/\n\s*(?:Rehearse, switch, report|OPEN WRITING)/i);
}

const dialogue=[
 ['What do we know so far?','We know … but we still need to check …','What’s a good next step?','Let’s … first.'],
 ['Can you tell me what happened?','At first … . Then … .','What would you do differently?','Next time, I’d … because … .'],
 ['Which option would you choose?','I’d choose … because … .','What about …?','That could work if … .'],
 ['What would you tell the people involved?','I’d explain … and ask them to … .','How would you respond if they disagreed?','I’d acknowledge … and suggest … .']
];
const advancedDialogue=[
 ['What does the evidence actually establish?','It supports …, although it leaves … unresolved.','What would change your recommendation?','I’d reconsider if … .'],
 ['What’s the strongest case for the other option?','Its main advantage is … .','Which trade-off would you accept?','I could accept … provided that … .'],
 ['How should we explain this to a different audience?','I’d keep … and clarify … .','Which claim needs a qualification?','I’d say … rather than make a definite promise.']
];
const everydayDialogue=[
 [/commute|bus station|train|timetable/i,["Can we meet near the station?","Yes. I can get there by bus, but it takes twenty minutes.","Shall we meet at half past six?","That works. I’ll message you if I’m late."]],
 [/restaurant|menu|table for|café/i,["Would you like to eat here or take it away?","Let’s eat here. Is there a table outside?","There’s one near the door. Shall I ask if it’s free?","Yes, please. I’ll get the menus."]],
 [/name badge|guest|visitor|sign in/i,["Hi, I’m Lena. Is this where visitors sign in?","Yes. Please write your name and take a badge.","Thanks. Where does the meeting start?","Room three. I’m going there too."]],
 [/shop|refund|price|receipt/i,["Can I exchange this jacket? It’s too small.","Of course. Do you still have the receipt?","Yes, here it is. Is the next size available?","Let me check. If it is, you can try it on."]]
];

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
 const speaking=page('speaking-practice','Speak & write',title,'Use the words in a conversation, then write a short message');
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
 const readingStatus=status(reading),speakingStatus=status(speaking);
 let material;
 function studyMaterial(){
  return material??=Promise.all([source(section.page),...plan.vocabularyPages.map(source)]).then(([opening,...vocabulary])=>{
   const passages=chapterReading(opening);
   return {passages,words:chapterWords(vocabulary,passages)};
  });
 }
 async function read(){
  const {passages,words}=await studyMaterial();
  readingStatus.remove();
  if(!passages.length){
   reading.append(make('p','Read the opening text in the extended chapter pages, then tell a partner what the situation is.'));
   return;
  }
  for(const [i,passage] of passages.entries()){
   reading.append(make('h4',i===0?'The situation':'Compare with this text'),make('p',passage,'book-lesson-passage'));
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
  const [{passages,words},listening,grammarPage]=await Promise.all([studyMaterial(),source(plan.listen),source(plan.grammar)]);
  speakingStatus.remove();
  const [grammar,rule]=chapterGrammar(grammarPage);
  const task=partnerTask(listening);
  if(grammar&&rule){
   const note=make('div',null,'book-lesson-grammar');
   note.append(make('h4',grammar),make('p',rule));
   speaking.append(note);
  }
  speaking.append(make('h4','Say it with a partner'),make('p',task||'Describe what happened in the chapter. Ask your partner what they would do next.'));
  const choices=level>=7?advancedDialogue:dialogue;
  const example=level<=6&&everydayDialogue.find(([pattern])=>pattern.test(title+' '+passages[0]));
  const lines=example?.[1]||choices[(plan.number-1)%choices.length];
  const model=make('ol',null,'book-lesson-dialogue');
  model.setAttribute('aria-label',example?'Example conversation':'Conversation starters');
  for(const [index,line] of lines.entries()){
   const turn=make('li');
   turn.append(make('strong',index%2?'B':'A'),make('span',line));
   model.append(turn);
  }
  speaking.append(model);
  if(words.length)speaking.append(make('p','Use two in your own answers: '+words.map(({term})=>term).join(' · '),'book-lesson-word-cue'));
  speaking.append(make('h4','Make it real'),make('p','Change one detail and swap roles. Then write a short message to someone who missed the conversation. Explain what you agreed and what happens next.'));
 }
 return {reading,speaking,read,speak,plan};
}
