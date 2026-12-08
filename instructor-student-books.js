import {createEditionLayout} from './student-book-edition.js?v=book-world-1';
import {createSeriesCover,studentBookSeries} from './student-book-series.js?v=session-books-1';
import {loadNativeStudentBook} from './student-book-content.js?v=session-books-1';
import {renderPdf} from './portal-document.js?v=studio-reader-2027';

const storagePrefix='speak-boldly-instructor-book-notes:';
const svgNS='http://www.w3.org/2000/svg';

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
 const button=(text,fn,cls)=>{
  const node=el('button',cls,text);
  node.type='button';
  node.onclick=fn;
  return node;
 };
 for(const file of ['student-book.css','instructor-student-books.css']){
  const sheet=el('link');
  sheet.rel='stylesheet';
  sheet.href=new URL('./'+file+'?v=book-world-1',import.meta.url);
  doc.head.append(sheet);
 }
 let active;
 function close(){active?.close();}
 for(const book of studentBookSeries){
  const tile=button('',()=>void open(book),'instructor-book-tile');
  tile.setAttribute('aria-label','Open Level '+book.level+' — '+book.name);
  tile.append(createSeriesCover(doc,book));
  library.append(tile);
 }

 async function open(book){
  if(!unlocked()||active)return;
  const session=new win.AbortController();
  const {signal}=session;
  const saved=readBookmarks(win,book.id);
  const strokes=new Map();
  let mode='mouse',currentPage=saved.resume,visible=[saved.resume],jump,source,pageMap;
  const dialog=el('dialog','student-book instructor-book-dialog');
  const heading=el('h1',null,book.name);
  heading.id='instructor-book-title';
  dialog.setAttribute('aria-labelledby',heading.id);
  const header=el('header','book-header instructor-book-header');
  const brand=el('div','book-brand');
  brand.append(el('span','book-brand-logo'),el('span',null,'Speak Boldly'));
  header.append(brand,heading,button('Close book',close,'button book-back'));
  const tools=el('nav','instructor-book-tools');
  tools.setAttribute('aria-label','Presentation tools');
  const modes=[['mouse','Mouse'],['pointer','Spotlight'],['marker','Highlighter']].map(([value,label])=>{
   const tool=button(label,()=>setMode(value));
   tool.dataset.bookTool=value;
   tools.append(tool);
   return tool;
  });
  function setMode(value){
   mode=value;
   dialog.dataset.bookMode=value;
   for(const tool of modes)tool.setAttribute('aria-pressed',String(tool.dataset.bookTool===mode));
   pointer.hidden=true;
  }
  const pointer=el('span','instructor-book-pointer');
  pointer.hidden=true;
  pointer.setAttribute('aria-hidden','true');
  const clear=button('Clear highlights',()=>{
   strokes.clear();
   reader.querySelectorAll('.instructor-book-ink').forEach(layer=>layer.replaceChildren());
  });
  const bookmark=button('Bookmark…',()=>openNotes(currentPage));
  bookmark.disabled=true;
  tools.append(clear,bookmark);
  header.append(tools);
  const layout=el('div','instructor-book-layout');
  const reader=el('div','instructor-book-reader');
  const sidebar=el('aside','instructor-book-sidebar');
  const chapters=el('nav');
  chapters.setAttribute('aria-label','Book contents');
  const bookmarks=el('nav');
  bookmarks.setAttribute('aria-label','Bookmarks');
  const savedHeading=el('h2',null,'Bookmarks');
  sidebar.append(savedHeading,bookmarks,el('h2',null,'Contents'),chapters);
  layout.append(reader,sidebar);
  const status=el('p','instructor-book-error','Opening Student Book…');
  status.setAttribute('role','status');
  reader.append(status);
  dialog.append(header,layout,pointer);
  setMode(mode);
  doc.body.append(dialog);
  active=dialog;
  dialog.addEventListener('close',()=>{
   session.abort();
   if(source)win.URL.revokeObjectURL(source);
   dialog.remove();
   if(active===dialog)active=null;
  },{once:true});
  doc.addEventListener('portal-sign-out',close,{signal});
  dialog.showModal();
  const headerSize=new win.ResizeObserver(()=>{
   dialog.style.setProperty('--book-header-height',header.offsetHeight+'px');
  });
  headerSize.observe(header);
  signal.addEventListener('abort',()=>headerSize.disconnect(),{once:true});
  reader.addEventListener('pointermove',event=>{
   if(mode!=='pointer'||!event.target.closest('[data-flow-page]')){
    pointer.hidden=true;
    return;
   }
   pointer.hidden=false;
   pointer.style.transform='translate('+event.clientX+'px,'+event.clientY+'px)';
  },{signal});
  reader.addEventListener('pointerleave',()=>{pointer.hidden=true;},{signal});
  dialog.addEventListener('scroll',()=>{pointer.hidden=true;},{passive:true,signal});
  function updateBookmarks(){
   bookmarks.replaceChildren();
   const pages=Object.keys(saved.pages).map(Number).sort((a,b)=>a-b);
   for(const page of pages){
    const entry=button('Page '+page,()=>jump?.(page),'instructor-book-bookmark-link');
    if(saved.pages[page])entry.append(el('small',null,saved.pages[page]));
    bookmarks.append(entry);
   }
   savedHeading.hidden=bookmarks.hidden=!pages.length;
   reader.querySelectorAll('[data-book-ribbon]').forEach(ribbon=>{
    const page=Number(ribbon.closest('[data-flow-page]').dataset.flowPage);
    ribbon.hidden=saved.pages[page]===undefined;
   });
  }
  function openNotes(target){
   const editor=el('dialog','instructor-book-note');
   editor.setAttribute('aria-label','Page bookmark');
   const form=el('form');
   const label=el('label',null,'Page');
   const pageControl=el('select');
   pageControl.setAttribute('aria-label','Bookmark page');
   label.append(pageControl);
   for(const page of new Set([...visible,target]))pageControl.add(new win.Option('Page '+page,page));
   pageControl.value=target;
   const noteLabel=el('label',null,'Bookmark note');
   const note=el('textarea');
   note.maxLength=1000;
   note.rows=4;
   note.placeholder='Add a note for your next session';
   noteLabel.append(note);
   const actions=el('div','instructor-note-actions');
   const error=el('p',null);
   error.setAttribute('role','alert');
   function persist(){
    try{win.localStorage.setItem(storagePrefix+book.id,JSON.stringify({
     resume:pageMap.key(saved.resume),
     pages:Object.fromEntries(Object.entries(saved.pages).map(([page,note])=>[pageMap.key(Number(page)),note]))
    }));}
    catch{error.textContent='Bookmarks could not be saved in this browser.';return false;}
    updateBookmarks();
    editor.close();
    return true;
   }
   const remove=button('Remove',()=>{
    const page=Number(pageControl.value);
    const previous={resume:saved.resume,note:saved.pages[page]};
    delete saved.pages[page];
    if(saved.resume===page)saved.resume=Number(Object.keys(saved.pages).at(-1))||1;
    if(!persist()){saved.resume=previous.resume;saved.pages[page]=previous.note;}
   });
   const save=el('button',null,'Save bookmark');
   save.type='submit';
   actions.append(button('Cancel',()=>editor.close()),remove,save);
   function fill(){
    note.value=saved.pages[pageControl.value]||'';
    remove.hidden=saved.pages[pageControl.value]===undefined;
   }
   fill();
   pageControl.onchange=fill;
   form.onsubmit=event=>{
    event.preventDefault();
    const page=Number(pageControl.value);
    const previous={resume:saved.resume,note:saved.pages[page]};
    saved.resume=page;
    saved.pages[page]=note.value.trim();
    if(!persist()){
     saved.resume=previous.resume;
     if(previous.note===undefined)delete saved.pages[page];
     else saved.pages[page]=previous.note;
    }
   };
   form.append(el('h2',null,'Bookmark'),label,noteLabel,error,actions);
   editor.append(form);
   editor.addEventListener('close',()=>editor.remove(),{once:true});
   dialog.append(editor);
   editor.showModal();
   note.focus();
  }
  function installPage(number,leaf){
   const ink=doc.createElementNS(svgNS,'svg');
   ink.setAttribute('viewBox','0 0 1000 1000');
   ink.setAttribute('preserveAspectRatio','none');
   ink.setAttribute('class','instructor-book-ink');
   ink.setAttribute('aria-hidden','true');
   const ribbon=button('✦',()=>openNotes(number),'instructor-book-ribbon');
   ribbon.dataset.bookRibbon='';
   ribbon.setAttribute('aria-label','Edit bookmark for page '+number);
   ribbon.hidden=saved.pages[number]===undefined;
   leaf.append(ink,ribbon);
   const pageStrokes=()=>strokes.get(number)||[];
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
    strokes.set(number,[...pageStrokes(),drawing]);
    mark=paint(drawing);
   };
   ink.onpointermove=event=>{
    if(!drawing||event.pointerId!==pointerId)return;
    extend(event);
    mark.setAttribute('points',drawing.join(' '));
   };
   ink.onlostpointercapture=()=>{drawing=null;};
  }
  updateBookmarks();
  try{
   const item=await loadNativeStudentBook(win,async version=>{
    const result=await authorize(version);
    if(!result.available)throw Error('This Student Book is unavailable.');
    return result;
   },()=>dialog.open&&!signal.aborted&&unlocked(),{series:book});
   if(!item)return;
   source=win.URL.createObjectURL(item.inline.blob);
   const cover=createSeriesCover(doc,book);
   installPage(1,cover);

   status.remove();
   await renderPdf(doc,reader,source,{
    signal,initialPage:typeof saved.resume==='number'?saved.resume:1,flow:{
     cover,scrollHost:dialog,initialKey:typeof saved.resume==='string'?saved.resume:null,
     layout:createEditionLayout(doc,book.level,item.book.lessons),decorateExtraPage:installPage
    },
    decoratePage:(_page,leaf)=>installPage(Number(leaf.dataset.flowPage),leaf),
    onPageChange:(page,pages)=>{currentPage=page;visible=pages;},
    onNavigation:(sections,goTo,_texts,_restore,mapping)=>{
     pageMap=mapping;
     jump=goTo;
     const displayPage=key=>/^\d+$/.test(key)?mapping.fromSource(Number(key)):mapping.fromKey(key);
     saved.resume=displayPage(saved.resume)||1;
     saved.pages=Object.fromEntries(Object.entries(saved.pages)
      .map(([page,note])=>[displayPage(page),note]).filter(([page])=>page));
     updateBookmarks();
     bookmark.disabled=false;
     for(const entry of sections){
      chapters.append(button(entry.title,()=>goTo(entry.page),'instructor-book-chapter'));
     }
    }
   });
  }catch(error){
   if(signal.aborted)return;
   status.textContent=error.message;
   if(!status.isConnected)reader.append(status);
  }
 }
 return {close};
}
