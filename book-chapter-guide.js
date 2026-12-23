import {appendChapterPassage,createChapterLesson} from './book-lesson-flow.js?v=chapter-context-1';
import {appendSessionTasks,sessionCast} from './book-session-practice.js?v=unified-book-type-1';
import {chapterMotionTheme,mountChapterMotion} from './book-chapter-motion.js';

const levelFourChapters = [
 ['level-four-0','Career choices','Suggest a low-risk way to try a different job.','Second conditional'],
 ['level-four-3','News and information','Check a claim before sharing it.','Modals of possibility and deduction'],
 ['level-four-1','Access to public spaces','Explain your view and recognise another person’s concern.','Reason, contrast and concession'],
 ['level-four-1','New routines','Explain what was unfamiliar and how you adjusted.','Used to, be used to and get used to'],
 ['2','Designing a service','Give clear instructions and add useful details.','Defining and non-defining relative clauses'],
 ['level-four-review','Service trials','Agree on a one-week trial and explain how you will review it.','Review of Chapters 1–5'],
 ['level-four-2','Conflicting accounts','Report what different people said or asked.','Reported statements and questions'],
 ['2','Coordinating plans','Put tasks in order and suggest a backup plan.','Future time and condition clauses'],
 ['level-four-0','Past decisions','Explain what could have happened and what could have gone better.','Should have, could have and might have'],
 ['level-four-2','Checks and repairs','Arrange for work to be done and confirm who will do it.','Have or get something done'],
 ['level-four-3','Fair reporting','Say where a claim came from and make a balanced recommendation.','Attribution and reporting verbs'],
 ['level-four-review','Event planning','Evaluate a new entry system and recommend a change.','Review of the Level 4 grammar']
];

export function bookPageKind(text,step=''){
 const opening=String(text||'').split('\n').map(line=>line.trim()).filter(Boolean).slice(0,7).join('\n');
 if(/ICEBREAKER OR GAME/i.test(opening)){
  return /\b(?:icebreaker|warm[ -]?up)\b/i.test(opening.replace(/ICEBREAKER OR GAME/gi,''))?'Icebreaker':'Game';
 }
 const candidates=[
  [/CULTURE CORNER|\/\s*(?:LANGUAGE AND )?CULTURE\b/i,'Culture Corner'],
  [/\/\s*ICEBREAKER|^(?:Icebreaker|Warm[ -]?up)\b/im,'Icebreaker'],
  [/\/\s*GAMES?\b|^Game time/im,'Game'],
  [/\bIDIOMS?\b|PHRASAL VERBS|MULTIWORD EXPRESSIONS/i,'Idioms & phrases'],
  [/LANGUAGE FOCUS\s*[•·]\s*GRAMMAR|\/\s*(?:(?:LEARN|CHECK)\s+)?GRAMMAR\b/i,'Grammar'],
  [/\bVOCABULARY\b|\bCOLLOCATIONS\b|^Words in context/im,'Vocabulary'],
  [/\bGRAMMAR\b/i,'Grammar'],
  [/LISTENING AND SPEAKING|\/\s*LISTEN(?:ING)?\b|^Listen for/im,'Listening'],
  [/\/\s*(?:READ(?:ING)?|PRACTICAL READING|DIALOGUE)\b|^Reading in context/im,'Reading'],
  [/\/\s*WRIT(?:E|ING)\b|WRITING AND REVIEW/i,'Writing'],
  [/\/\s*SPEAK(?:ING)?\b/im,'Speaking']
 ];
 return candidates.find(([pattern])=>pattern.test(opening))?.[1]||
  (/Game time/i.test(step)?'Game':/read/i.test(step)?'Reading':/speak/i.test(step)?'Speaking':/practi[cs]e/i.test(step)?'Practice':'Chapter guide');
}

function chapterPhoto(title,number){
 const themes=[
  [/food|dining|restaurant|café/i,'dining'],[/shop|money|market/i,'shopping'],
  [/getting around|travel|transport|journey|commut|new place|moving|life changes/i,'travel'],[/health|medical|wellbeing/i,'health'],
  [/news|report|headline|information|sources/i,'level-four-3'],
  [/work|career|job|plans/i,'level-four-0'],[/place|public space|access/i,'level-four-1'],
  [/people|social|meeting|friends/i,'0']
 ];
 return themes.find(([pattern])=>pattern.test(title))?.[1]||['level-four-review','2','level-four-2'][number%3];
}

export function addBookChapterGuides(doc, layout, {level,kind,readText,readParagraph,lessonEdition=false,practiceForChapter,signal}){
 const chapters=[], pages=[], hydrate=new Map(),chapterPractices=new Map();
 const activity=kind==='Activity Book';
 for(const [index,section] of layout.sections.entries()){
  const end=(layout.sections[index+1]?.page||layout.pages.length+1)-1;
  const match=section.title.match(/^(?:Chapter\s+)?(\d{1,2})[.\s:–-]+(.+)$/i);
  const sourcePage=section.sourcePage??section.page;
  const chapter=match&&level===4?levelFourChapters[Number(match[1])-1]:null;
  const photo=match?(chapter?.[0]||chapterPhoto(match[2],Number(match[1]))):null;
  chapters.push({...section,sourcePage,page:pages.length+1,photo});
  if(match){
   const [,number,title]=match;
   const [,topic,objective,language]=chapter||[];
   const guide=doc.createElement('article');
   guide.className='book-chapter-guide document-book-leaf';
   guide.dataset.bookPageKey='chapter-guide-'+sourcePage;
   guide.dataset.bookStep='Start the chapter';
   guide.dataset.bookKind='Chapter guide';
   const kicker=doc.createElement('p');
   kicker.className='book-edition-kicker';
   kicker.textContent='Chapter '+number;
   const heading=doc.createElement('h3');
   heading.textContent=title;
   const picture=doc.createElement('canvas');
   picture.className='book-chapter-motion';
   const replay=doc.createElement('button');
   replay.type='button';
   replay.className='book-chapter-replay';
   replay.textContent='Replay illustration';
   replay.onclick=mountChapterMotion(picture,chapterMotionTheme(topic||title),signal);
   const visual=doc.createElement('div');
   visual.className='book-chapter-visual';
   visual.append(picture,replay);
   const plan=doc.createElement('dl');
   const values=[];
   for(const [label,detail] of [['Topic',topic||title],['Your goal',objective||(activity?'Use your notes to prepare for the partner task.':'Discuss the case and explain your ideas to a partner.')],['Language focus',language||'Use the chapter’s key words in the speaking task.']]){
    const field=doc.createElement('div');
    const term=doc.createElement('dt');
    const value=doc.createElement('dd');
    term.textContent=label;
    value.textContent=detail;
    values.push(value);
    field.append(term,value);
    plan.append(field);
   }
   guide.append(kicker,heading,visual,plan);
   pages.push(guide);
   if(!chapter)hydrate.set(pages.length,async()=>{
    const next=layout.sections[index+1];
    const limit=next?.sourcePage??next?.page??Infinity;
    const offsets=(activity?[0,1]:[0,1,2,3,5]).filter(offset=>sourcePage+offset<limit);
    const texts=await Promise.all(offsets.map(offset=>readText(sourcePage+offset).catch(()=>'')));
    const details=chapterDetails(texts,title,activity);
    for(const [index,detail] of details.entries())if(detail)values[index].textContent=detail;
   });
  }
  const original=layout.pages.slice(section.page-1,end);
  if(match&&activity&&practiceForChapter){
   const number=Number(match[1]);
   const leaf=doc.createElement('article');
   leaf.className='document-book-leaf book-lesson-page';
   leaf.dataset.bookPageKey='chapter-'+sourcePage+'-activity-sentences';
   leaf.dataset.bookStep='Practise the chapter sentences';
   leaf.dataset.bookKind='Grammar practice';
   const heading=doc.createElement('h3');
   heading.textContent=match[2];
   const status=doc.createElement('p');
   status.textContent='Loading chapter practice…';
   leaf.append(heading,status);
   pages.push(original[0],leaf);
   hydrate.set(pages.length,async()=>{
    const shared=await practiceForChapter(number);
    const text=shared?'':await readText(sourcePage).catch(()=>'');
    const material=shared||{cast:sessionCast(text,number,level),passages:[],grammar:'',words:[]};
    status.remove();
    leaf.dataset.bookCast=material.cast.join(' and ');
    if(material.passages[0])appendChapterPassage(doc,leaf,material.passages[0],{readParagraph});
    appendSessionTasks(doc,leaf,material,{activity:true,number});
   });
   pages.push(...original.slice(1));
   continue;
  }
  const lesson=match&&lessonEdition&&createChapterLesson(doc,section,original.map(leaf=>Number(leaf.dataset.sourcePage)),{
   readText,readParagraph,level,lastChapter:!layout.sections[index+1]?.title.match(/^(?:Chapter\s+)?\d{1,2}[.\s:–-]+/i)
  });
  if(!lesson){pages.push(...original);continue;}
  const source=number=>original[number-section.page];
  const {plan}=lesson;
  chapterPractices.set(plan.number,lesson.studyMaterial);
  pages.push(lesson.reading);
  hydrate.set(pages.length,lesson.read);
  pages.push(lesson.vocabulary);
  hydrate.set(pages.length,lesson.learnWords);
  if(lesson.idioms){
   pages.push(lesson.idioms);
   hydrate.set(pages.length,lesson.learnIdioms);
  }
  pages.push(lesson.sentences);
  hydrate.set(pages.length,lesson.practise);
  pages.push(source(plan.listen),lesson.speaking);
  hydrate.set(pages.length,lesson.speak);
  pages.push(...plan.extensions.map(source));
  if(plan.keepGame)pages.push(source(plan.game));
 }
 return {sections:chapters,pages,hydrate,chapterPractices};
}

function chapterDetails(texts,title,activity){
 const [opening]=texts;
 const lines=opening.split('\n').map(line=>line.trim()).filter(Boolean);
 const titleIndex=lines.findIndex(line=>line.toLowerCase()===title.toLowerCase());
 const pageLabel=lines.findIndex((line,index)=>index>titleIndex&&/\b[AS]\d{2}\s*\/\s*[A-Z]$/i.test(line));
 const subtitle=pageLabel>=0?lines[pageLabel+1]||'':lines[titleIndex+1]||'';
 const prompt=texts.map(text=>text.match(/(?:Speak|Partner work)\s*\/[^\n]+\n\s*([\s\S]+?)(?=\n\s*(?:Rehearse, switch, report|[AS]\d{2}\s*\/|OPEN WRITING)|\n\s*\n|$)/i)?.[1]).find(Boolean)?.replace(/\s+/g,' ').trim();
 const goal=prompt?.length<=170?prompt:prompt?.match(/^.{1,150}?[.!?](?=\s|$)/)?.[0];
 const grammar=texts.map(text=>{
  const label=text.match(/^\s*Grammar:\s*([^\n]+)/im)?.[1];
  if(label)return label.trim();
  const lesson=text.match(/LANGUAGE FOCUS\s*[•·]\s*GRAMMAR\s*\n\s*CHAPTER\s+\d+\s*\n([^\n]+)\n([^\n]*)/i);
  if(lesson)return [lesson[1],/^[a-z]/.test(lesson[2].trim())?lesson[2]:''].join(' ').trim();
  return text.match(/GRAMMAR IN THIS CHAPTER\s*\n((?:\s*•[^\n]+\n?)+)/i)?.[1]
   .split('•').map(line=>line.trim()).filter(Boolean).join(' · ');
 }).find(Boolean);
 return [subtitle.length<=80&&!/^\d/.test(subtitle)?subtitle:'',goal,grammar?.length<=100?grammar:activity?'Review the chapter vocabulary and practise the sentence patterns.':''];
}

export function bookPageStep(text){
 const opening=String(text||'').slice(0,900);
 if(/\b(?:CULTURE CORNER|CHAPTER\s+\d{1,2}\s*\/\s*(?:LANGUAGE AND )?CULTURE)\b/i.test(opening))return 'Culture Corner · Optional enrichment';
 if(/\bSESSION\s*[•·]\s*OPENING AND READING\b/i.test(opening))return 'Open the lesson and read';
 if(/\bLANGUAGE FOCUS\s*[•·]\s*VOCABULARY\b/i.test(opening))return 'Learn the words, then try them';
 if(/\bLANGUAGE FOCUS\s*[•·]\s*GRAMMAR\b/i.test(opening))return 'Study the grammar and practise';
 if(/\b(?:ACTION PRACTICE\s*[•·]\s*ICEBREAKER OR GAME|CHAPTER\s+\d{1,2}\s*\/\s*(?:ICEBREAKER|GAMES?))\b/i.test(opening))return 'Game time · Optional enrichment';
 if(/\bSESSION\s*[•·]\s*LISTENING AND SPEAKING\b/i.test(opening))return 'Listen, then speak';
 if(/\b(?:SESSION\s*[•·]\s*WRITING AND REVIEW|WRITE AND REVIEW)\b/i.test(opening))return 'Write, then review';
 if(/\b(?:COURSE GUIDE|YOUR SESSION MAP)\b/i.test(opening))return 'Use the course guide';
 if(/\bACTIVITY BOOK\s*[•·]\s*SESSION PRACTICE\b/i.test(opening))return 'Take reading and listening notes, then speak';
 if(/\bACTIVITY BOOK\s*[•·]\s*WRITING WORKSHOP\b/i.test(opening))return 'Plan, write and check your work';
 const label=opening.match(/(?:^|\n)\s*(?:CHAPTER\s+)?\d{1,2}\s*\/\s*([A-Z ]+)/i)?.[1]?.trim().toUpperCase();
 const steps={
  'CHAPTER':'Discuss the chapter topic','CHAPTER OPENER':'Discuss the chapter topic','NOTICE':'Notice the language in context',
  'VOCABULARY':'Work with the key words','COLLOCATIONS':'Practise word combinations',
  'VISUAL VOCABULARY':'Match words with pictures','DIALOGUE':'Read and practise the dialogue',
  'ENGLISH FOUNDATIONS':'Practise the language basics','REAL ENGLISH':'Practise English in context',
  'EVERYDAY DOCUMENT':'Find details in the document','REVIEW':'Review the chapter',
  'GRAMMAR':'Practise the grammar','GRAMMAR LAB':'Study the grammar examples',
  'GRAMMAR REVIEW':'Review the grammar','GRAMMAR REVISION':'Review the grammar',
  'SOUND LAB':'Practise pronunciation','PHONETICS':'Practise pronunciation',
  'WRITING':'Write','WRITING AND ASSESSMENT':'Write and assess your work','WRITING WORKSHOP':'Plan, write and check your work',
  'LISTENING':'Listen and answer','SPEAKING':'Speak with a partner',
  'READING':'Read and answer','PRACTICAL READING':'Read for practical details',
  'CUMULATIVE REVIEW':'Review earlier chapters','CHAPTER CHECK':'Check what you learned',
  'EVERYDAY ENGLISH':'Practise everyday English','FUNCTIONAL ENGLISH':'Practise English for the situation'
 };
 if(label&&steps[label])return steps[label];
 if(/(?:^|\n)\s*(?:GLOSSARY|GRAMMAR REFERENCE|LANGUAGE AND SKILLS REFERENCE)\b/i.test(opening))return 'Use the language reference';
 return 'Follow the instructions on the page';
}
