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

export function addBookChapterGuides(doc, layout){
 const chapters=[], pages=[];
 for(const [index,section] of layout.sections.entries()){
  const end=(layout.sections[index+1]?.page||layout.pages.length+1)-1;
  const match=section.title.match(/^(?:Chapter\s+)?(\d{1,2})[.\s:–-]+(.+)$/i);
  const chapter=match&&levelFourChapters[Number(match[1])-1];
  chapters.push({...section,sourcePage:section.sourcePage??section.page,page:pages.length+1,photo:chapter?.[0]});
  if(chapter){
   const [,number,title]=match;
   const [photo,topic,objective,language]=chapter;
   const guide=doc.createElement('article');
   guide.className='book-chapter-guide document-book-leaf';
   guide.dataset.bookPageKey='chapter-guide-'+(section.sourcePage??section.page);
   guide.dataset.bookStep='Start the chapter';
   const kicker=doc.createElement('p');
   kicker.className='book-edition-kicker';
   kicker.textContent='Chapter '+number;
   const heading=doc.createElement('h3');
   heading.textContent=title;
   const picture=doc.createElement('img');
   picture.src=new URL('./images/student-book-chapter-'+photo+'.webp',import.meta.url).href;
   picture.alt='';
   picture.width=760;
   picture.height=512;
   const plan=doc.createElement('dl');
   for(const [label,detail] of [['Topic',topic],['Your goal',objective],['Language focus',language]]){
    const field=doc.createElement('div');
    const term=doc.createElement('dt');
    const value=doc.createElement('dd');
    term.textContent=label;
    value.textContent=detail;
    field.append(term,value);
    plan.append(field);
   }
   guide.append(kicker,heading,picture,plan);
   pages.push(guide);
  }
  pages.push(...layout.pages.slice(section.page-1,end));
 }
 return {sections:chapters,pages};
}

export function bookPageStep(text){
 const opening=String(text||'').slice(0,900);
 if(/\bSESSION\s*[•·]\s*OPENING AND READING\b/i.test(opening))return 'Open the lesson and read';
 if(/\bSESSION\s*[•·]\s*LISTENING AND SPEAKING\b/i.test(opening))return 'Listen, then speak';
 if(/\b(?:SESSION\s*[•·]\s*WRITING AND REVIEW|WRITE AND REVIEW)\b/i.test(opening))return 'Write, then review';
 if(/\b(?:COURSE GUIDE|YOUR SESSION MAP)\b/i.test(opening))return 'Use the course guide';
 if(/\bACTIVITY BOOK\s*[•·]\s*SESSION PRACTICE\b/i.test(opening))return 'Take reading and listening notes, then speak';
 if(/\bACTIVITY BOOK\s*[•·]\s*WRITING WORKSHOP\b/i.test(opening))return 'Plan, write and check your work';
 const label=opening.match(/(?:^|\n)\s*CHAPTER\s+\d{1,2}\s*\/\s*([A-Z ]+)/i)?.[1]?.trim().toUpperCase();
 const steps={
  'CHAPTER OPENER':'Discuss the chapter topic',
  'VOCABULARY':'Work with the key words','COLLOCATIONS':'Practise word combinations',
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
