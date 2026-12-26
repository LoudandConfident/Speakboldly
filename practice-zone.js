import {createLearningDocumentCard} from './learning-document-cards.js?v=listening-title-1';

export const practiceTitle=title=>String(title||'Practice activity').replace(/^level[\s_-]*(?:1[0-2]|[1-9])\s*[—–:-]\s*/i,'').replace(/^practice\s*[—–:-]\s*/i,'').replace(/\.(pdf|docx?|pptx?|png|jpe?g|webp)$/i,'').replace(/_+/g,' ').trim();
export const PRACTICE_ACCESS_KEY='exercises:1';
export function practiceItems(items){return items.filter(item=>item.driveFolder==='practice');}

function practiceListening(doc){
 const panel=doc.createElement('details');
 panel.className='practice-listening';
 const summary=doc.createElement('summary');
 summary.textContent='Listening practice';
 const prompt=doc.createElement('p');
 prompt.textContent='Listen for the two times in the message. When does the shop close, and when does the speaker finish work?';
 const player=doc.createElement('audio');
 player.controls=true;
 player.preload='none';
 player.src=new URL('./audio/studio/listening/easy-model-gb.mp3',import.meta.url).href;
 player.setAttribute('aria-label','A change of plans · British English');
 const answer=doc.createElement('details');
 const answerToggle=doc.createElement('summary');
 answerToggle.textContent='Check your answer';
 const solution=doc.createElement('p');
 solution.textContent='The shop closes at six. The speaker finishes at five.';
 answer.append(answerToggle,solution);
 panel.append(summary,prompt,player,answer);
 panel.ontoggle=()=>{if(!panel.open)player.pause();};
 return panel;
}

export function renderPracticeZone(doc,target,items,open){
 delete target.dataset.learningLevel;
 target.dataset.learningCategory='exercises';
 const grid=doc.createElement('div');
 grid.className='learning-document-grid';
 grid.setAttribute('aria-label','Practice activities');
 for(const item of practiceItems(items)){
  const title=practiceTitle(item.sourceName||item.title);
  grid.append(createLearningDocumentCard(doc,{...item,title},event=>open(item,event)));
 }
 if(!grid.children.length){
  const empty=doc.createElement('p');
  empty.textContent='Practice activities will appear here when your instructor adds them.';
  grid.append(empty);
 }
 target.append(practiceListening(doc),grid);
}
