const games=[
 [
  ['Point & Say','Choose a word. Give your partner a clue without saying the word. They guess it and say it in a sentence.'],
  ['Ask Three','Take turns asking and answering three short questions about the situation. Use a different word each time.'],
  ['One True, One False','Say two short sentences about the situation. Change one detail. Your partner spots the changed detail.']
 ],
 [
  ['Missing Detail','Read the situation, then cover the text. Ask your partner to recover one time, place or detail from memory.'],
  ['Role Swap','Act out the situation. Swap roles and change one detail. Your partner must adapt their next line.'],
  ['Three-Word Challenge','Choose two of the words. You have 30 seconds to use both in a short message about the situation.']
 ],
 [
  ['Rank & Defend','Choose three possible next actions. Rank them with your partner, then defend your first choice with a reason.'],
  ['Curveball','Plan a response. Your partner changes a constraint, such as time or cost. Adapt your plan in two sentences.'],
  ['Story Relay','Start with a sentence about the people in the situation. Take turns adding a detail, a reason or a consequence.']
 ],
 [
  ['Red Team the Plan','Propose what the people should do next. Your partner identifies an overlooked risk. Revise the plan in response.'],
  ['Evidence Auction','List three details you would verify. Spend five imaginary credits on the checks that matter most and justify your choices.'],
  ['Stakeholder Switch','Take two roles with different priorities. Argue both positions, then propose a compromise you can both defend.']
 ]
];

const practice=[
 ['Make it personal','Change the place, the people and one fact. Practise the scene again with the new details.'],
 ['Say it two ways','Give a short answer first. Then repeat it and add one useful detail.'],
 ['Listen and rebuild','Take turns reading two lines aloud. Your partner retells their main idea without looking at the text.']
];

export function arrangeBookEdition(sections,pages,lessons,makePage,{separateVocabulary=false}={}){
 if(!lessons?.length)return {sections,pages};
 const lessonsByStart=new Map(lessons.map((lesson,index)=>[lesson.start,{lesson,index}]));
 const longest=Math.max(...sections.map(({page},index)=>lessonsByStart.has(page)?(sections[index+1]?.page||pages.length+1)-page:0));
 const output=[], chapters=[];
 for(const [index,section] of sections.entries()){
  const original=pages.slice(section.page-1,(sections[index+1]?.page||pages.length+1)-1);
  const match=lessonsByStart.get(section.page);
  chapters.push({...section,sourcePage:section.page,page:output.length+1});
  if(!match){output.push(...original);continue;}
  const {lesson,index:lessonIndex}=match;
  const add=(kind,variant=0)=>output.push(makePage(lesson,lessonIndex,kind,variant));
  output.push(...original.slice(0,2));
  add('scene');
  if(separateVocabulary)add('vocabulary');
  add('game');
  output.push(...original.slice(2));
  for(let i=0;i<longest-original.length;i++)add('practice',i);
  add('culture');
  add('recap');
 }
 return {sections:chapters,pages:output};
}

export function createEditionLayout(doc,level,lessons,{makeAudio,visuals=false}={}){
 const make=(tag,text,cls)=>{
  const element=doc.createElement(tag);
  if(text)element.textContent=text;
  if(cls)element.className=cls;
  return element;
 };
 function glossary(lesson){
  const list=make('dl',null,'book-edition-words');
  for(const {word,definition} of lesson.vocab){
   const term=make('dt',word);
   if(lesson.pronunciation.word===word){
    const sound=make('small',lesson.pronunciation.ipa);
    sound.setAttribute('aria-label','British pronunciation '+lesson.pronunciation.ipa);
    term.append(sound);
   }
   list.append(term,make('dd',definition));
  }
  return list;
 }
 function reveal(title,text){
  const box=make('details',null,'book-edition-reveal');
  box.append(make('summary',title),make('p',text));
  return box;
 }
 function wordCheck(lesson,position){
  const word=lesson.vocab[position];
  const group=make('fieldset',null,'book-edition-check');
  group.append(make('legend',word.definition));
  const feedback=make('p',null,'book-edition-feedback');
  feedback.setAttribute('role','status');
  for(const item of lesson.vocab){
   const answer=make('button',item.word);
   answer.type='button';
   answer.onclick=()=>{feedback.textContent=item===word?'Correct. '+word.word+' fits this meaning.':'Try a different word.';};
   group.append(answer);
  }
  group.append(feedback);
  return group;
 }
 return (sections,pages)=>arrangeBookEdition(sections,pages,lessons,(lesson,index,kind,variant)=>{
  const labels={scene:'Around the world',vocabulary:'Vocabulary',game:'Mini game',practice:'Extra practice',culture:'Culture Corner',recap:'Chapter recap'};
  const [game,gameRule]=(games[level-1]||games.at(-1))[index%3];
  const heading={scene:lesson.place,vocabulary:'Words to use',game,practice:practice[variant]?.[0],culture:lesson.place,recap:'What can you do now?'};
  const page=make('article',null,'document-book-leaf book-flow-pdf-leaf book-edition-page');
  page.dataset.editionPage=kind;
  page.dataset.bookStep={scene:'Read or listen to the dialogue',vocabulary:'Learn vocabulary',game:'Play the mini game',practice:'Practise with a partner',culture:'Read and compare cultures',recap:'Review the chapter'}[kind];
  page.dataset.bookPageKey='chapter-'+lesson.start+'-'+kind+'-'+variant;
  page.append(make('p',labels[kind],'book-edition-kicker'));
  const title=make('h3',heading[kind]);
  page.append(title);
  if(visuals&&(kind==='scene'||kind==='culture')){
   const visual=make('div',null,'book-chapter-photo');
   visual.dataset.photo=kind==='culture'?(level===4?'level-four-review':'3'):String(index%3);
   visual.setAttribute('aria-hidden','true');
   page.append(visual);
  }
  if(kind==='scene'){
   const icon=makeAudio?.(lesson.place,lesson.dialogue.join(' '),'chapter-'+lesson.start+'-scene');
   if(icon){page.append(icon);icon.classList.add('book-edition-speaker');}
   for(const line of lesson.dialogue)page.append(make('p',line,'book-edition-line'));
  }
  if(kind==='vocabulary'||(kind==='scene'&&!visuals)){
   if(kind==='scene')page.append(make('h4','Words to use'));
   page.append(glossary(lesson));
   if(!lesson.vocab.some(word=>word.word===lesson.pronunciation.word)){
    page.append(make('p',lesson.pronunciation.word+' '+lesson.pronunciation.ipa,'book-edition-pronunciation'));
   }
   const sound=makeAudio?.('British pronunciation of '+lesson.pronunciation.word,lesson.pronunciation.word,'chapter-'+lesson.start+'-word','en-GB');
   if(sound)page.append(sound);
  }
  if(kind==='game'){
   page.append(make('p',gameRule),make('p',lesson.place+' · '+lesson.vocab.map(({word})=>word).join(' / ')));
   page.append(reveal('Open the scene clue',lesson.dialogue[0]));
  }
  if(kind==='culture'){
   page.append(make('p',lesson.culture),make('h4','Compare with a place you know'),make('p','Share one similarity and one difference. Ask your partner a follow-up question.'));
  }
  if(kind==='recap'){
   page.append(make('p',lesson.recap),make('h4','Check a word'),wordCheck(lesson,index%lesson.vocab.length),reveal('Review the key words',lesson.vocab.map(({word,definition})=>word+' — '+definition).join(' · ')));
  }
  if(kind==='practice')page.append(make('p',practice[variant][1]),reveal('Revisit the scene',lesson.dialogue.join(' ')));
  return page;
 },{separateVocabulary:visuals});
}
