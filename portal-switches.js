import {learningDocumentTitle} from './learning-document-cards.js?v=exercise-titles-1';
import {learningHubItemSection} from './learning-hub-sections.js?v=exam-rebuild';
import {clientSheetConnected,sheetLibraryRequest} from './client-sheet.js?v=shared-sheet-connection-1';
export function initializePortalSwitches(doc,isUnlocked,loader) {
 const root=doc.querySelector('#portal-switches');if(!root)return;
 const list=root.querySelector('.portal-switch-list'),status=root.querySelector('[role=status]');let generation=0,loading=false;
 const text=(tag,value)=>{const el=doc.createElement(tag);el.textContent=value;return el;};
 function render(catalog,preview=false){const current=generation;list.replaceChildren();
  for(const [section,title]of [['material','Learning Library'],['listening','Audio files'],['exams','Exam files']]) {
    const group=doc.createElement('details'),summary=text('summary',title);group.append(summary);
    for(const item of catalog.filter(item=>learningHubItemSection(item)===section&&!String(item.id||'').startsWith('test:')&&!item.isFolder&&!item.folder&&(item.driveFileId||item.url||String(item.id||'').startsWith('file:')))) {
     const row=doc.createElement('div');row.className='portal-access-switch';const name=text('span',learningDocumentTitle(item.title)),button=doc.createElement('button');button.type='button';button.className='button light small';button.disabled=preview;
     function update(){row.classList.toggle('portal-item-dimmed',!item.enabled);button.textContent=item.enabled?'Dim':'Undim';button.setAttribute('aria-pressed',String(item.enabled));button.setAttribute('aria-label',(item.enabled?'Dim ':'Undim ')+item.title);}
     update();button.onclick=async()=>{
      if(!isUnlocked())return;button.disabled=true;status.textContent='Saving access…';
      try{const result=await sheetLibraryRequest('savePortalAccess',{item:{...item,enabled:!item.enabled}});if(current!==generation||!isUnlocked())return;Object.assign(item,result.item);update();status.textContent=item.title+' is now '+(item.enabled?'open':'dimmed')+' for everyone.';}
      catch(error){if(current===generation)status.textContent=error.message;}finally{button.disabled=false;}
     };row.append(name,button);group.append(row);
    }
    if(group.children.length===1)group.append(text('p','No files uploaded yet.'));list.append(group);
   }
 }
 const defaults=[];
 render(defaults,true);
 async function refresh() {
  if(!isUnlocked()||loading)return;const current=generation;loading=true;
  if(!clientSheetConnected()){status.textContent='Connect your Clients sheet first.';loading=false;return;}
  status.textContent='Loading access switches…';
  try {
   const saved=await sheetLibraryRequest('listPortalAccess');if(current!==generation||!isUnlocked())return;
   const catalog=[...saved.items],notes=[];
   const sections=[['exercises','exercises'],['material','levels'],['exams','levels'],['listening','levels']];
   const results=await Promise.all(sections.map(async([section,group])=>({section,group,results:await Promise.allSettled([Promise.resolve().then(()=>loader(section)),sheetLibraryRequest('listLibrary',{section})])})));
   for(const {section,group,results:entries}of results){
    for(const [index,entry]of entries.entries()){
     if(entry.status==='rejected'){notes.push(index===0?'Website '+section+' files could not load.':'Drive '+section+' folder is not connected.');continue;}
     const items=index===0?entry.value:entry.value?.items;if(!Array.isArray(items)){notes.push(index===0?'Website '+section+' files could not load.':'Drive '+section+' folder is not connected.');continue;}for(let item of items){if(section==='listening')item={...item,title:'Listening — '+item.title};if(!catalog.some(value=>value.section===group&&value.url===item.url))catalog.push({section:group,title:item.title,url:item.url,enabled:false});}
    }
   }
   if(current!==generation||!isUnlocked())return;list.replaceChildren();
   render(catalog);
   status.textContent=[...new Set(notes)].join(' ');
  }catch(error){if(current===generation)status.textContent=error.message;}
  finally{if(current===generation)loading=false;}
 }
 root.querySelector('button[data-refresh-access]').onclick=refresh;
 root.addEventListener('toggle',()=>{if(root.open)refresh();});
 doc.addEventListener('client-sheet-configured',()=>{if(root.open)refresh();});
 return{refresh,lock(){generation++;loading=false;render(defaults,true);status.textContent='';}};
}

