import {createLearningDocumentCard} from './learning-document-cards.js?v=reading-tabs-2';

export const practiceTitle=title=>String(title||'Practice activity').replace(/^level[\s_-]*(?:1[0-2]|[1-9])\s*[—–:-]\s*/i,'').replace(/^practice\s*[—–:-]\s*/i,'').replace(/\.(pdf|docx?|pptx?|png|jpe?g|webp)$/i,'').replace(/_+/g,' ').trim();
export const PRACTICE_ACCESS_KEY='exercises:1';
export function practiceItems(items){return items.filter(item=>item.driveFolder==='practice');}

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
 target.append(grid);
}
