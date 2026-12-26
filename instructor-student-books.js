import {createSeriesCover,studentBookSeries} from './student-book-series.js?v=level-photos-1';
import {loadNativeStudentBook} from './student-book-content.js?v=method-listening-click-1';
import {learningDocumentSource,openStudentBook,studentBookStyle} from './learning-document-viewer.js?v=method-listening-click-1';

const storagePrefix='speak-boldly-instructor-book-notes:';
const svgNS='http://www.w3.org/2000/svg';

function teachingTip(key,step,cast){
 const marker=key+' '+step;
 if(/sentences|complete|grammar/i.test(marker))return 'Say the whole sentence before revealing the answer. Ask which word or time clue helped, then change one detail and say the new version aloud.';
 if(/listening|listen/i.test(marker))return 'Play once for the main idea. Let learners compare notes, then play it again for one detail and ask them to point to the words they heard.';
 if(/speaking|speak|write/i.test(marker))return 'Give each learner one role'+(cast?' from '+cast:'')+'. After the first exchange, swap roles and change the time, place, or outcome. Finish with a brief recap in their own words.';
 if(/reading|read/i.test(marker))return 'Read both texts for meaning first. Ask learners to point to one detail they could act on, then use a new word in a sentence about that detail.';
 if(/game/i.test(marker))return 'Model one short round. Swap roles after a minute and stop while both learners can still explain the language they used.';
 return 'Set one thing learners should be able to do by the end. Preview the chapter goal, then let them try the task before you model an answer.';
}

function readBookmarks(win,id){
 try{
  const record=JSON.parse(win.localStorage.getItem(storagePrefix+id));
  return {resume:record?.resume||1,pages:record?.pages||{}};
 }catch{return {resume:1,pages:{}};}
}

export function initializeInstructorStudentBooks(doc,unlocked,authorize){
 const win=doc.defaultView;
 const library=doc.querySelector('[data-instructor-book-list]');
 const el=(tag,cls,text)=>{
  const node=doc.createElement(tag);
  if(cls)node.className=cls;
  if(text)node.textContent=text;
  return node;
 };
 const button=(label,action,cls)=>{
  const node=el('button',cls,label);
  node.type='button';
  node.onclick=action;
  return node;
 };
 const sheet=el('link');
 sheet.rel='stylesheet';
 sheet.href=new URL('./instructor-student-books.css?v=unified-book-type-1',import.meta.url);
 doc.head.append(sheet);
 let active;
 function close(){active?.close();}
 for(const book of studentBookSeries){
  const tile=button('',()=>void open(book),'instructor-book-tile');
  tile.setAttribute('aria-label','Open Level '+book.level+' — '+book.name);
  tile.append(createSeriesCover(doc,book));
  library.append(tile);
 }

 function open(book){
  if(!unlocked()||active)return;
  const lifetime=new win.AbortController();
  let load,legacy=false,view='student',mode='mouse';
  let presentationTools=[],bookmarkButton;
  const models={
   student:{page:1,visible:[1],drawn:new Map()},
   activity:{page:1,visible:[1],drawn:new Map()}
  };
  const bookmarkLists=[];
  const dialog=el('dialog','instructor-book-dialog book-enrolled');
  dialog.setAttribute('aria-label',book.name);
  const pointer=el('span','instructor-book-pointer');
  pointer.hidden=true;
  const legacyNotes=readBookmarks(win,book.id);
  const learnerNotes=readBookmarks(win,book.id+':learner');
  const notesFor=(isLegacy,kind)=>{
   const useLegacy=isLegacy&&kind==='student';
   return {id:book.id+(useLegacy?'':':learner'),record:useLegacy?legacyNotes:learnerNotes,prefix:kind==='activity'?'activity:':''};
  };
  const titleOf=kind=>kind==='activity'?'Activity Book':'Student Book';
  const storedKey=(kind,key)=>notesFor(legacy,kind).prefix+key;
  const readKey=(key,prefix)=>String(key).slice(prefix.length);
  function resumeKey(isLegacy,kind){
   const {record,prefix}=notesFor(isLegacy,kind);
   const saved=String(record.resume);
   if(!saved.startsWith(prefix)||(!prefix&&saved.startsWith('activity:')))return 'pdf-1';
   const key=readKey(saved,prefix);
   return /^\d+$/.test(key)?'pdf-'+key:key;
  }
  const locationOf=(model,key)=>/^\d+$/.test(key)?model.mapping?.fromSource(Number(key)):model.mapping?.fromKey(key);
  function refreshBookmarks(){
   for(const list of bookmarkLists){
    list.replaceChildren();
    const groups=[
     [false,'student','Student Book'],
     [false,'activity','Activity Book'],
     [true,'student','Earlier session edition']
    ];
    for(const [isLegacy,kind,label] of groups){
     const {record,prefix}=notesFor(isLegacy,kind);
     const entries=Object.entries(record.pages).filter(([key])=>prefix?key.startsWith(prefix):!key.startsWith('activity:'));
     if(!entries.length)continue;
     list.append(el('h3',null,label));
     for(const [stored,note] of entries){
      const key=readKey(stored,prefix);
      const page=(legacy===isLegacy||kind==='activity')?locationOf(models[kind],key):null;
      const sourcePage=key.match(/^(?:pdf-)?(\d+)$/)?.[1];
      const label=page||sourcePage?'Page '+(page||sourcePage):'Chapter bookmark';
      const entry=button(label,()=>void jumpTo(isLegacy,kind,key),'instructor-book-bookmark-link');
      if(note)entry.append(el('small',null,note));
      list.append(entry);
     }
    }
    list.hidden=!list.childElementCount;
   }
   dialog.querySelectorAll('[data-instructor-bookmark]').forEach(ribbon=>{
    const {kind,page}=ribbon.dataset;
    const key=models[kind].mapping?.key(Number(page));
    ribbon.hidden=!key||!Object.hasOwn(notesFor(legacy,kind).record.pages,storedKey(kind,key));
   });
  }
  async function jumpTo(isLegacy,kind,key){
   if(isLegacy!==legacy||view!==kind){await render(isLegacy,kind,key);return;}
   const model=models[kind];
   const page=locationOf(model,key);
   if(page)model.jump(page);
  }
  function setMode(value){
   mode=value;
   dialog.dataset.bookMode=value;
   for(const tool of presentationTools)tool.setAttribute('aria-pressed',String(tool.dataset.bookTool===mode));
   pointer.hidden=true;
  }
  function updateBookmarkButton(){
   if(bookmarkButton)bookmarkButton.disabled=!models[view].mapping;
  }
  function mount({shell,header,shelf,sidebar,heading}){
   if(legacy){
    heading.append(el('span','instructor-edition-label','Earlier session edition'));
    const learner=button('Back to learner edition',()=>void render(false),'book-preview-rail-link');
    const listBack=button('Back to learner edition',()=>void render(false),'book-contents-link');
    shelf.append(learner);
    sidebar.append(listBack);
   }
   const toolbar=el('nav','instructor-book-tools');
   toolbar.setAttribute('aria-label','Presentation tools');
   presentationTools=[['mouse','Mouse'],['pointer','Spotlight'],['marker','Highlighter']].map(([value,label])=>{
    const tool=button(label,()=>setMode(value));
    tool.dataset.bookTool=value;
    return tool;
   });
   const clear=button('Clear highlights',()=>{
    models.student.drawn.clear();
    models.activity.drawn.clear();
    dialog.querySelectorAll('.instructor-book-ink').forEach(layer=>layer.replaceChildren());
   });
   bookmarkButton=button('Bookmark…',()=>openNotes(view,models[view].page));
   toolbar.append(...presentationTools,clear,bookmarkButton);
   header.append(toolbar);
   shell.append(pointer);
   for(const side of [shelf,sidebar]){
    const list=el('nav','instructor-reader-bookmarks');
    list.setAttribute('aria-label','Instructor bookmarks');
    side.append(list);
    bookmarkLists.push(list);
   }
   setMode(mode);
   updateBookmarkButton();
   refreshBookmarks();
   return toolbar;
  }
  function openNotes(kind,target){
   const model=models[kind];
   if(!model.mapping)return;
   const {id,record}=notesFor(legacy,kind);
   const editor=el('dialog','instructor-book-note');
   editor.setAttribute('aria-label','Page bookmark');
   const form=el('form');
   const pageLabel=el('label',null,'Page');
   const pages=el('select');
   pages.setAttribute('aria-label','Bookmark page');
   pageLabel.append(pages);
   for(const page of new Set([...model.visible,target]))if(model.mapping.key(page))pages.add(new win.Option(titleOf(kind)+' · Page '+page,page));
   pages.value=target;
   const noteLabel=el('label',null,'Bookmark note');
   const note=el('textarea');
   note.maxLength=1000;
   note.rows=4;
   note.placeholder='Add a note for your next session';
   noteLabel.append(note);
   const tip=el('aside','instructor-book-tip');
   const guidance=el('p');
   tip.append(el('strong',null,'Teaching tip'),guidance);
   const actions=el('div','instructor-note-actions');
   const error=el('p');
   error.setAttribute('role','alert');
   const selected=()=>storedKey(kind,model.mapping.key(Number(pages.value)));
   function persist(remove){
    const key=selected(),updated={resume:record.resume,pages:{...record.pages}};
    if(remove){
     delete updated.pages[key];
     if(updated.resume===key)updated.resume=Object.keys(updated.pages).at(-1)||1;
    }else{
     updated.pages[key]=note.value.trim();
     updated.resume=key;
    }
    try{win.localStorage.setItem(storagePrefix+id,JSON.stringify(updated));}
    catch{error.textContent='Bookmarks could not be saved in this browser.';return;}
    Object.assign(record,updated);
    refreshBookmarks();
    editor.close();
   }
   const remove=button('Remove',()=>persist(true));
   const save=el('button',null,'Save bookmark');
   save.type='submit';
   actions.append(button('Cancel',()=>editor.close()),remove,save);
   function fill(){
    note.value=record.pages[selected()]||'';
    remove.hidden=!Object.hasOwn(record.pages,selected());
    const reader=dialog.querySelector(kind==='activity'?'.book-activity-reader':'.book-pages');
    const leaf=reader?.querySelector('[data-flow-page="'+Number(pages.value)+'"]');
    guidance.textContent=teachingTip(model.mapping.key(Number(pages.value)),leaf?.dataset.bookStep,leaf?.dataset.bookCast);
   }
   pages.onchange=fill;
   fill();
   form.onsubmit=event=>{event.preventDefault();persist(false);};
   form.append(el('h2',null,'Bookmark'),pageLabel,tip,noteLabel,error,actions);
   editor.append(form);
   editor.addEventListener('close',()=>editor.remove(),{once:true});
   dialog.append(editor);
   editor.showModal();
   note.focus();
  }
  function installPage(kind,number,leaf){
   const model=models[kind];
   const ink=doc.createElementNS(svgNS,'svg');
   ink.setAttribute('viewBox','0 0 1000 1000');
   ink.setAttribute('preserveAspectRatio','none');
   ink.setAttribute('class','instructor-book-ink');
   ink.setAttribute('aria-hidden','true');
   const ribbon=button('✦',()=>openNotes(kind,number),'instructor-book-ribbon');
   Object.assign(ribbon.dataset,{instructorBookmark:'',kind,page:number});
   ribbon.setAttribute('aria-label','Edit bookmark for page '+number);
   ribbon.hidden=true;
   leaf.append(ink,ribbon);
   const editionPage=(legacy?'session:':'learner:')+leaf.dataset.bookPageKey;
   const pageStrokes=()=>model.drawn.get(editionPage)||[];
   function paint(stroke){
    const mark=doc.createElementNS(svgNS,'polyline');
    mark.setAttribute('points',stroke.join(' '));
    ink.append(mark);
    return mark;
   }
   pageStrokes().forEach(paint);
   let drawing,pointerId,mark;
   function extend(event){
    const {left,top,width,height}=ink.getBoundingClientRect();
    const x=Math.round(1000*(event.clientX-left)/width);
    const y=Math.round(1000*(event.clientY-top)/height);
    drawing.push(x+','+y);
   }
   ink.onpointerdown=event=>{
    if(mode!=='marker'||!event.isPrimary||event.button!==0)return;
    event.preventDefault();
    pointerId=event.pointerId;
    ink.setPointerCapture(pointerId);
    drawing=[];
    extend(event);
    drawing.push(drawing[0]);
    model.drawn.set(editionPage,[...pageStrokes(),drawing]);
    mark=paint(drawing);
   };
   ink.onpointermove=event=>{
    if(!drawing||event.pointerId!==pointerId)return;
    extend(event);
    mark.setAttribute('points',drawing.join(' '));
   };
   ink.onlostpointercapture=()=>{drawing=null;};
   if(model.mapping)refreshBookmarks();
  }
  function releaseSource(url){if(url)win.URL.revokeObjectURL(url);}
  async function render(isLegacy=false,kind='student',target){
   load?.abort();
   load=new win.AbortController();
   const {signal}=load;
   const valid=()=>dialog.open&&!signal.aborted&&unlocked();
   legacy=isLegacy;
   view=kind;
   for(const model of Object.values(models))Object.assign(model,{page:1,visible:[1],mapping:null,jump:null});
   bookmarkLists.length=0;
   const status=el('p','instructor-book-error','Opening '+titleOf(kind)+'…');
   status.setAttribute('role','status');
   const closeLoading=button('Close book',close,'instructor-book-loading-close');
   dialog.replaceChildren(closeLoading,status,pointer);
   try{
    const [item,style]=await Promise.all([
     loadNativeStudentBook(win,async version=>{
      const result=await authorize(version);
      if(!result.available)throw Error('This Student Book is unavailable.');
      return result;
     },valid,{series:book,openActivity:kind==='activity',languageAndCulture:!isLegacy}),
     studentBookStyle(win)
    ]);
    if(!item||!valid())return;
    const url=win.URL.createObjectURL(item.inline.blob);
    signal.addEventListener('abort',()=>releaseSource(url),{once:true});
    status.remove();
    closeLoading.remove();
    item.book.style=style;
    openStudentBook(doc,item,{kind:'pdf',url},{
     host:dialog,back:close,signal,releaseSource,
     makeSource:file=>learningDocumentSource(doc,file),
     presentation:{
      mount,decoratePage:installPage,
      initialKey:sourceKind=>sourceKind===kind&&target?(/^\d+$/.test(target)?'pdf-'+target:target):resumeKey(isLegacy,sourceKind),
      onView(sourceKind){view=sourceKind;updateBookmarkButton();},
      onNavigation(sourceKind,jump,mapping){
       Object.assign(models[sourceKind],{jump,mapping});
       refreshBookmarks();
       updateBookmarkButton();
      },
      onPageChange(sourceKind,page,visible){Object.assign(models[sourceKind],{page,visible});}
     }
    });
   }catch(error){
    if(valid()){
     status.textContent=error.message;
     if(!status.isConnected)dialog.append(closeLoading,status);
    }
   }
  }
  doc.body.append(dialog);
  active=dialog;
  dialog.addEventListener('close',()=>{
   lifetime.abort();
   load?.abort();
   dialog.remove();
   if(active===dialog)active=null;
  },{once:true});
  doc.addEventListener('portal-sign-out',close,{signal:lifetime.signal});
  dialog.addEventListener('pointermove',event=>{
   if(mode!=='pointer'||!event.target.closest('[data-flow-page]')){
    pointer.hidden=true;
    return;
   }
   pointer.hidden=false;
   pointer.style.transform='translate('+event.clientX+'px,'+event.clientY+'px)';
  },{signal:lifetime.signal});
  dialog.addEventListener('pointerleave',()=>{pointer.hidden=true;},{signal:lifetime.signal});
  dialog.addEventListener('scroll',()=>{pointer.hidden=true;},{capture:true,passive:true,signal:lifetime.signal});
  dialog.showModal();
  void render();
 }
 return {close};
}
