import {BACK_ARROW} from './back-control.js';
import {isRetiredCourseMaterial} from './retired-course-materials.js?v=retired-kids-program-1';
import {loadSeriesStyles} from './student-book-series.js?v=level-photos-1';
import {learningDocumentPart,learningDocumentLevel,createLearningDocumentCard} from './learning-document-cards.js?v=listening-title-1';
import {courses} from './courses.js?v=hub-welcome-1';
import {courseIllustration} from './course-illustrations.js?v=outings-22';
const aliases={writing:'business-writing',speaking:'meetings','reclaim-focus':'focus'};
const learnerPrograms=courses.filter(c=>!c.catalogHidden&&!c.formatOnly&&c.category!=='Training'&&!['general-4','general-8','information-technology','instructor-training','different-learners'].includes(c.id));
export const MATERIAL_FOLDERS=[{id:'general',title:'General English',art:'general'},...learnerPrograms.map(c=>({id:aliases[c.id]||c.id,title:c.displayTitle||c.title,art:c.art}))];
export function learningDocumentFolder(item){if(isRetiredCourseMaterial(item))return null;const key=String(item.title||'').match(/\[SB-folder:([a-z-]+)\]/)?.[1];return key?(MATERIAL_FOLDERS.some(f=>f.id===key)?key:null):'general';}
export function materialFolderLevels(items,folder){if(folder==='general')return Array.from({length:12},(_,i)=>i+1);return [...new Set(items.filter(item=>learningDocumentFolder(item)===folder).map(learningDocumentLevel).filter(n=>n>0))].sort((a,b)=>a-b);}
export function materialFilesForLevel(items,folder,level){
 return items.filter(item=>learningDocumentFolder(item)===folder&&
  (!learningDocumentLevel(item)||learningDocumentLevel(item)===level));
}
export function renderMaterialLibrary(doc,target,{folder,level,items,assigned=null,learnerName='',enabled,chooseFolder,chooseLevel,back,open}){
 const el=(tag,value)=>{const n=doc.createElement(tag);if(value)n.textContent=value;return n;},button=(label,action)=>{const b=el('button',label);b.type='button';b.className='portal-level-button';b.onclick=action;return b;};
 if(assigned){folder='general';level=assigned;items=items.filter(item=>learningDocumentLevel(item)===assigned);}
 target.replaceChildren(el('h3',assigned?['SB Student Zone',learnerName,'Level '+assigned].filter(Boolean).join(' · '):'SB Student Zone'));delete target.dataset.learningLevel;delete target.dataset.learningCategory;
 if(!folder){const grid=el('div');grid.className='material-folder-grid';grid.setAttribute('aria-label','Material Library folders');for(const entry of MATERIAL_FOLDERS){const b=button('',()=>chooseFolder(entry.id));b.dataset.libraryFolder=entry.id;const illustration=el('span');illustration.className='material-program-illustration';illustration.innerHTML=courseIllustration(entry);const label=el('span',entry.title);label.className='material-program-title';b.append(illustration,label);grid.append(b);}target.append(grid);return;}
 const entry=MATERIAL_FOLDERS.find(f=>f.id===folder);if(!entry)return;const levels=materialFolderLevels(items,folder);const heading=el('div');heading.className='book-shelf-heading';
 loadSeriesStyles(doc);
 const pickLevel=(folder==='general'||levels.length>1)&&level;
 const title=el('h4',entry.title+(pickLevel?' · Level '+level:''));
 const goBack=button('',back);
 goBack.className='book-level-switch';
 goBack.dataset.hubStepBack='';
 goBack.innerHTML=BACK_ARROW;
 goBack.append(el('strong',pickLevel?'Back to levels':'Back to library folders'));
 heading.append(title);if(!assigned){goBack.setAttribute('aria-label',goBack.textContent);heading.append(goBack);}
 target.append(heading);
 if(!level&&(folder==='general'||levels.length>1)){target.append(el('p','Choose your level.'));const grid=el('div');grid.className='portal-level-menu';grid.setAttribute('aria-label',entry.title+' levels');for(const n of levels){const b=button('Level '+n,()=>chooseLevel(n));b.disabled=false;grid.append(b);}target.append(grid);return;}
 target.dataset.learningLevel=level;target.dataset.learningCategory='material';
 const interactive=items.filter(item=>item.studentBook&&learningDocumentLevel(item)===level);
 if(interactive.length){
  const shelf=el('div');
  shelf.className='learning-document-grid';
  for(const book of interactive)shelf.append(createLearningDocumentCard(doc,book,e=>open(book,e)));
  target.append(shelf);
  return;
 }
 const parts=el('div');parts.className='library-level-parts';for(const [part,label]of [['book','Main book'],['activity','Activities'],['audio','Audio']]){const section=el('section');section.className='library-level-part';section.dataset.libraryPart=part;section.append(el('h4',label));const files=el('div');files.className='learning-document-grid';for(const item of items.filter(i=>learningDocumentFolder(i)===folder&&(!learningDocumentLevel(i)||learningDocumentLevel(i)===level)&&learningDocumentPart(i)===part))files.append(createLearningDocumentCard(doc,item,e=>open(item,e)));if(!files.children.length)files.append(el('p','No files uploaded yet.'));section.append(files);parts.append(section);}target.append(parts);
}
