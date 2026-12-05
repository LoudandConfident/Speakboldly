import {learningDocumentCategory,learningDocumentLevel,createLearningDocumentCard} from './learning-document-cards.js?v=reading-tabs-2';
export const practiceTitle=title=>String(title||'Practice activity').replace(/^level[\s_-]*(?:1[0-2]|[1-9])\s*[—–:-]\s*/i,'').replace(/^practice\s*[—–:-]\s*/i,'').replace(/\.(pdf|docx?|pptx?|png|jpe?g|webp)$/i,'').replace(/_+/g,' ').trim();
export function practiceAccessKey(item){return 'exercises:'+(item?.driveFolder==='practice'?1:learningDocumentLevel(item)||1);}
export function practiceItems(items,level=null){return items.filter(item=>learningDocumentCategory(item)==='exercises'&&(!level||learningDocumentLevel(item)===level));}
export function renderPracticeZone(doc,target,items,open,{level=null,chooseLevel=()=>{}}={}){
 delete target.dataset.learningLevel;target.dataset.learningCategory='exercises';
 const intro=doc.createElement('p');intro.textContent='Choose an activity, or find the practice for your level.';
 const label=doc.createElement('label');label.className='practice-level-filter';label.textContent='Level';const select=doc.createElement('select');select.setAttribute('aria-label','Practice level');select.append(new doc.defaultView.Option('All levels',''));for(let n=1;n<=12;n++)select.append(new doc.defaultView.Option('Level '+n,String(n)));select.value=level?String(level):'';select.onchange=()=>chooseLevel(select.value?Number(select.value):null);label.append(select);
 const grid=doc.createElement('div');grid.className='learning-document-grid';grid.setAttribute('aria-label','Practice activities');
 for(const item of practiceItems(items,level)){const n=learningDocumentLevel(item),title=(level||!n?'':'Level '+n+' · ')+practiceTitle(item.title);grid.append(createLearningDocumentCard(doc,{...item,title},event=>open(item,event)));}
 if(!grid.children.length){const empty=doc.createElement('p');empty.textContent=level?'No practice files have been uploaded for this level yet.':'Practice activities will appear here when your instructor adds them.';grid.append(empty);}target.append(intro,label,grid);
}
