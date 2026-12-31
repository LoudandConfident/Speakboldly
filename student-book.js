import {listeningIcon} from './listening-icon.js';
import {createBookSessionGuide} from './book-session-guide.js?v=60-minute-sessions-1';
import {mountChapterMotion} from './book-chapter-motion.js?v=reviewed-books-1';
import {createEditionLayout} from './student-book-edition.js?v=listening-title-1';
import {bookAccentControl,bookAccentSpeech} from './book-accent-control.js?v=chapter-context-1';
import {createSeriesCover} from './student-book-series.js?v=level-photos-1';
import {createActivityBook} from './student-activity-book.js?v=listening-title-1';
import {learningDocumentTitle,studentBookResourceKind} from './learning-document-cards.js?v=book-world-1';
import {renderPdf} from './portal-document.js?v=reviewed-books-1';

import {createBookSpeakingPractice} from './student-book-speaking.js?v=book-world-1';

export function bookResourcePages(item){
 if(Object.hasOwn(item,'sourcePages'))return item.sourcePages;
 const name=String(item.sourceName||item.title||'').replaceAll('_',' ');
 const match=name.match(/\b(?:pages?|pp?\.?)\s*[-_ ]?\s*(\d{1,4})(?:\s*[-–—]\s*(\d{1,4}))?\b/i);
 if(!match)return null;
 const first=Number(match[1]),last=Number(match[2]||match[1]);
 return first>0&&last>=first?{first,last}:null;
}

let styleRequest;
const fontRequests=new Map();
async function loadReaderFont(doc,style='normal'){
 if([...doc.fonts].some(face=>face.family==='Rubik'&&face.style===style&&face.status==='loaded'))return;
 try{
  if(!fontRequests.has(style)){
   const filename=style==='italic'?'rubik-latin-italic-variable.woff2':'rubik-latin-variable.woff2';
   fontRequests.set(style,fetch(new URL('./fonts/'+filename,import.meta.url)).then(response=>{
    if(!response.ok)throw Error('The book font could not load.');
    return response.arrayBuffer();
   }).catch(error=>{fontRequests.delete(style);throw error;}));
  }
  const bytes=await fontRequests.get(style);
  const font=new doc.defaultView.FontFace('Rubik',bytes,{weight:'300 900',style});
  doc.fonts.add(await font.load());
 }catch{/* The reader can use the browser's system font if the branded font is unavailable. */}
}
export function studentBookStyle(win){
 if(styleRequest)return styleRequest;
 const stylesheet=win.fetch(new URL('./student-book.css?v=curriculum-release-1',import.meta.url)).then(response=>{
  if(!response.ok)throw Error('The student book layout could not load.');
  return response.text();
 });
 const artwork=['/document-templates/session-whiteboard.svg','/sb-logo-green.svg'];
 const seriesStylesheet=new URL('./student-book-series.css?v=level-page-theme-1',import.meta.url);
 const coverStyles=win.fetch(seriesStylesheet).then(async response=>{
  if(!response.ok)return '';
  return (await response.text()).replace(/@font-face\s*\{[^}]*\}/i,'').replace(
   /url\((['"]?)([^'")]+)\1\)/g,(_url,_quote,path)=>'url("'+new URL(path,seriesStylesheet).href+'")'
  );
 }).catch(()=>'');
 const illustrations=artwork.map(path=>win.fetch(new URL('.'+path,import.meta.url))
  .then(response=>response.ok?response.text():'').catch(()=>''));
 styleRequest=Promise.all([stylesheet,coverStyles,...illustrations]).then(([css,series,...svgs])=>
  svgs.reduce((result,svg,index)=>svg?result.replace(artwork[index],'data:image/svg+xml,'+encodeURIComponent(svg)):result,css)+'\n'+series
 ).catch(error=>{styleRequest=null;throw error;});
 return styleRequest;
}

export function openStudentBook(doc,item,source,{makeSource,releaseSource,back,signal,host=doc.body,presentation}){
 const el=(tag,text,cls)=>{
  const node=doc.createElement(tag);
  if(text)node.textContent=text;
  if(cls)node.className=cls;
  return node;
 };
 const button=(text,cls)=>{
  const node=el('button',text,cls);
  node.type='button';
  return node;
 };
 const readerStyle=el('style',item.book.style);
 if(item.book.style?.includes('.sb-series-cover'))readerStyle.dataset.seriesCoverStyle='level-photos-1';
 (host===doc.body?doc.head:host).append(readerStyle);
 host.classList.add('student-book','book-paginated-reader');
 void loadReaderFont(doc);
 const preview=Boolean(item.book.series),readingOnly=item.book.readingOnly===true;
 const shell=el('div',null,'book-shell'+(preview?' book-preview-shell':''));
 if(preview){host.classList.add('book-preview');host.dataset.readerLevel=item.book.series.id;}

 const header=el('header',null,'book-header');
 const brand=el('div',null,'book-brand');
 const mark=el('span',null,'book-brand-logo');
 mark.setAttribute('role','img');
 mark.setAttribute('aria-label','Speak Boldly logo');
 const wordmark=el('span','Speak Boldly','book-brand-name');
 wordmark.setAttribute('aria-hidden','true');
 brand.append(mark,wordmark);
 if(preview){wordmark.removeAttribute('aria-hidden');brand.append(el('span','General English','book-preview-course'));}
 const heading=el('div',null,'book-heading');
 const level=Number(item.book.level);
 const bookType=el('p',level?'Student Book · Level '+level:'Student Book');
 if(preview)heading.append(el('span','Level '+level+' · '+item.book.series.band,'book-preview-level'));
 heading.append(bookType,el('h1',item.title));
 if(item.book.greeting){host.classList.add('book-enrolled');heading.append(el('p',item.book.greeting,'book-enrolled-greeting'));}
 const exit=button('←','book-back');
 exit.append(el('span',' Library','book-back-label'));
 exit.setAttribute('aria-label','Back to library');
 exit.onclick=back;
 header.append(brand,heading,exit);
 if(preview)header.classList.add('book-preview-header');

 const main=el('main',null,'book-layout');
 const pageArea=el('section',null,'book-pages');
 pageArea.setAttribute('aria-label','Book pages');
 const shelf=preview?el('aside',null,'book-preview-shelf'):null;
 const primary=preview?el('nav',null,'book-preview-primary'):null;
 if(primary)primary.setAttribute('aria-label','Book sections');
 const sections={
  audio:['Listening',item.book.listeningPages?.student
   ?'Select Listen on a listening page in either book.'
   :'Open a page with a speaker icon to choose a voice.'],
  activity:['Activity Book','No activities are available for this level.'],
  glossary:['Glossary','No glossary is available for this level.'],
  grammar:['Grammar','No grammar reference is available for this level.'],
  kit:['Prepare for the Next Level','No preparation material is available for this level.'],
  answers:['My Answers']
 };
 const sidebar=el('aside',null,'book-contents');
 sidebar.id='book-contents';
 const contentsHeader=el('div',null,'book-contents-header');
 const contentsClose=button('×','book-contents-close');
 contentsClose.setAttribute('aria-label','Close contents');
 contentsHeader.append(el('h2',preview?'Reader tools':'Contents'),contentsClose);
 const nav=el('nav',null,'book-contents-nav');
 nav.setAttribute('aria-label','Book contents');
 const chapters=el('details',null,'book-chapter-list');
 chapters.open=true;
 const chapterList=el('ul');
 chapters.append(el('summary','Chapters'),chapterList);
 nav.append(chapters);
 sidebar.append(contentsHeader,nav);
 const contents=button('Contents','book-contents-toggle');
 contents.setAttribute('aria-controls',sidebar.id);
 contents.setAttribute('aria-expanded','false');
 const setContents=(open,focus=false)=>{
  sidebar.classList.toggle('book-contents-open',open);
  contents.setAttribute('aria-expanded',String(open));
  if(focus)(open?contentsClose:contents).focus();
 };
 contents.onclick=()=>setContents(contents.getAttribute('aria-expanded')!=='true',true);
 contentsClose.onclick=()=>setContents(false,true);
 sidebar.addEventListener('keydown',event=>{if(event.key==='Escape')setContents(false,true);});
 function sideDrawer(panel,label,side){
  const drawer=el('div',null,'book-side-drawer');
  drawer.dataset.side=side;
  panel.id ||= 'book-side-'+side;
  const handle=button(label,'book-side-handle');
  handle.setAttribute('aria-controls',panel.id);
  let pinned=false,hovered=false;
  const setOpen=open=>{
   drawer.classList.toggle('book-side-open',open);
   handle.setAttribute('aria-expanded',String(open));
  };
  setOpen(false);
  handle.onclick=()=>{pinned=!pinned;setOpen(pinned);};
  drawer.onpointerenter=event=>{if(event.pointerType==='mouse'){hovered=true;setOpen(true);}};
  drawer.onpointerleave=()=>{hovered=false;if(!pinned&&!panel.contains(doc.activeElement))setOpen(false);};
  drawer.onfocusout=event=>{if(!pinned&&!hovered&&!drawer.contains(event.relatedTarget))setOpen(false);};
  drawer.onkeydown=event=>{
   if(event.key!=='Escape'||!drawer.classList.contains('book-side-open'))return;
   event.preventDefault();
   pinned=false;
   setOpen(false);
   handle.focus();
  };
  drawer.append(handle,panel);
  return drawer;
 }
 const actions=el('div',null,'book-header-actions');
 const compactTools=el('div',null,'book-compact-tools');
 const toggleTools=button('Compact view','book-tools-toggle');
 const fullscreenToggleTools=button('Compact view','book-tools-toggle');
 const focusMode=button('Focus mode','book-tools-toggle book-enter-focus');
 const focusBar=el('div',null,'book-focus-tools');
 focusBar.hidden=true;
 const focusTeach=button('Teaching tools','book-focus-teach');
 const focusRestore=button('Expand tools','book-focus-restore');
 const focusExit=button('Exit focus','book-focus-exit');
 const focusControls=el('div',null,'book-focus-actions');
 const focusPanel=el('div',null,'book-focus-panel');
 focusPanel.id='book-focus-tool-panel';
 focusPanel.hidden=true;
 focusTeach.setAttribute('aria-expanded','false');
 focusTeach.setAttribute('aria-controls',focusPanel.id);
 focusControls.append(focusTeach,focusRestore,focusExit);
 focusBar.append(focusControls,focusPanel);
 compactTools.id='book-reader-tools';
 const modes=['expanded','compact','focus'];
 const modeKey='sb-book-toolbar-mode-v1';
 let toolbarMode='expanded',beforeFocus='expanded';
 let placePresentation=()=>{};
 function setToolbarMode(mode){
  if(!modes.includes(mode))return;
  if(mode==='focus'&&toolbarMode!=='focus')beforeFocus=toolbarMode;
  toolbarMode=mode;
  shell.dataset.toolbarMode=mode;
  const expanded=mode==='expanded';
  compactTools.hidden=!expanded;
  focusBar.hidden=mode!=='focus';
  focusPanel.hidden=true;
  focusTeach.setAttribute('aria-expanded','false');
  if(mode==='focus')setContents(false);
  for(const control of [toggleTools,fullscreenToggleTools]){
   control.textContent=expanded?'Compact view':'Expand tools';
   control.setAttribute('aria-expanded',String(expanded));
   control.setAttribute('aria-controls',compactTools.id);
  }
  placePresentation();
  try{doc.defaultView.localStorage.setItem(modeKey,mode);}catch{}
 }
 for(const control of [toggleTools,fullscreenToggleTools])control.onclick=()=>setToolbarMode(toolbarMode==='expanded'?'compact':'expanded');
 focusMode.onclick=()=>{setToolbarMode('focus');focusExit.focus();};
 focusRestore.onclick=()=>{setToolbarMode('expanded');toggleTools.focus();};
 focusExit.onclick=()=>{setToolbarMode(beforeFocus);focusMode.focus();};
 focusTeach.hidden=!presentation;
 focusTeach.onclick=()=>{
  focusPanel.hidden=!focusPanel.hidden;
  focusTeach.setAttribute('aria-expanded',String(!focusPanel.hidden));
 };
 if(preview){
  let preferred='expanded';
  try{preferred=doc.defaultView.localStorage.getItem(modeKey)||preferred;}catch{}
  setToolbarMode(modes.includes(preferred)?preferred:'expanded');
  const resize=new doc.defaultView.ResizeObserver(()=>{
   const height=header.offsetHeight;
   if(height)shell.style.setProperty('--book-header-height',height+'px');
  });
  resize.observe(header);
  signal.addEventListener('abort',()=>resize.disconnect(),{once:true});
 }


 exit.replaceWith(actions);
 const fullscreen=button('Full screen','book-fullscreen-toggle');
 const closeFullscreen=button('Exit full screen','book-fullscreen-exit');
 closeFullscreen.setAttribute('aria-label','Exit full screen');
 fullscreen.setAttribute('aria-pressed','false');
 closeFullscreen.hidden=true;
 actions.append(contents,fullscreen,exit);
 if(preview)actions.prepend(toggleTools,focusMode);
 const fullscreenBar=el('div',null,'book-fullscreen-bar');
 fullscreenBar.hidden=true;
 fullscreenBar.append(closeFullscreen);
 if(preview)fullscreenBar.prepend(fullscreenToggleTools);
 shell.prepend(focusBar,fullscreenBar);
 const applyFullscreen=active=>{
  shell.classList.toggle('book-fullscreen',active);
  fullscreenBar.hidden=!active;
  closeFullscreen.hidden=!active;
  fullscreen.setAttribute('aria-pressed',String(active));
  (active?closeFullscreen:fullscreen).focus({preventScroll:true});
 };
 let nativeFullscreen=false;
 fullscreen.onclick=async()=>{
  applyFullscreen(true);
  if(!shell.requestFullscreen||doc.fullscreenElement)return;
  try{
   await shell.requestFullscreen();
   if(signal.aborted||!shell.classList.contains('book-fullscreen')){
    if(doc.fullscreenElement===shell)await doc.exitFullscreen();
    return;
   }
   nativeFullscreen=doc.fullscreenElement===shell;
  }catch{/* Browsers without native fullscreen keep the viewport-sized reader. */}
 };
 const exitFullscreen=()=>{
  applyFullscreen(false);
  if(doc.fullscreenElement===shell)void doc.exitFullscreen().catch(()=>{});
 };
 closeFullscreen.onclick=exitFullscreen;
 doc.addEventListener('fullscreenchange',()=>{
  if(!nativeFullscreen||doc.fullscreenElement===shell)return;
  nativeFullscreen=false;
  if(shell.classList.contains('book-fullscreen'))applyFullscreen(false);
 },{signal});
 doc.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||(toolbarMode!=='focus'&&!shell.classList.contains('book-fullscreen')))return;
  const activeDialog=event.target.closest?.('dialog[open]');
  if(activeDialog&&activeDialog!==host)return;
  event.preventDefault();
  event.stopPropagation();
  if(toolbarMode==='focus')focusExit.click();else exitFullscreen();
 },{capture:true,signal});
 signal.addEventListener('abort',()=>{
  if(doc.fullscreenElement===shell)void doc.exitFullscreen().catch(()=>{});
 },{once:true});
 const recordLink=button('Record a response','book-contents-link');
 recordLink.hidden=true;
 recordLink.onclick=()=>{
  setContents(false);
  openTool('record',contents.getClientRects().length?contents:recordLink);
 };
 let activityLink;
 for(const kind of ['glossary','grammar','activity','kit']){
  const control=button(sections[kind][0],'book-contents-link');
  control.setAttribute('aria-haspopup','dialog');
  control.onclick=()=>{
   const mobile=contents.getClientRects().length>0;
   setContents(false);
   if(kind==='activity'&&(workbook||readingOnly)){showWorkbook(methodActive||readingOnly?methodKind!=='activity':workbook.shell.hidden);return;}
   openTool(kind,mobile?contents:control);
  };
  if(kind==='activity')activityLink=control;
  nav.append(control);
 }


 nav.append(recordLink);
 const dialog=el('dialog',null,'book-tool-dialog');
 const dialogHeader=el('div',null,'book-tool-header');
 const title=el('h2');
 title.id='book-tool-title';
 dialog.setAttribute('aria-labelledby',title.id);
 const close=button('Close','book-tool-close');
 close.onclick=()=>dialog.close();
 dialogHeader.append(title,close);
 const tools=el('div',null,'book-tools');
 const player=el('div',null,'book-player');
 const status=el('p',null,'book-player-status');
 status.setAttribute('role','status');
 const list=el('ul',null,'book-resource-list');
 const switchView=button('My Answers','book-tool');
 const notesLabel=el('label','Your draft answers','book-answer-field');
 const notes=el('textarea');
 notes.rows=6;
 notesLabel.append(notes,el('small','Kept in this reading tab while it’s open.'));
 const shortcuts=el('ul',null,'book-shortcuts');
 const speaking=el('details',null,'book-activity-recording');
 speaking.append(el('summary','Record a response'));
 const speakingPractice=createBookSpeakingPractice(doc,speaking,stopInlineAudio);
 tools.append(shortcuts,list,player,status,speaking,switchView,notesLabel);
 dialog.append(dialogHeader,tools);
 const contentsArea=preview?sideDrawer(sidebar,'Chapters', 'right'):sidebar;
 main.append(pageArea,contentsArea);
 shell.prepend(header);
 shell.append(main);
 host.append(shell,dialog);

 const resources=item.book.companions.map(entry=>({
  ...entry,name:entry.label||learningDocumentTitle(entry.sourceName||entry.title),
  part:entry.part||bookSection(entry),pages:bookResourcePages(entry)
 }));
 function bookSection(entry){
  const kind=studentBookResourceKind(entry);
  if(kind!=='resources')return kind;
  const descriptor=[entry.sourceName,entry.title,entry.folderPath].join(' ');
  return /\bgrammar\b/i.test(descriptor)?'grammar':'glossary';
 }
 let part=null,visiblePages=[],selected=null,ticket=0,resourceUrl=null;
 let activity=null,returnFocus=null;
 let inlineTrack=null,inlineRequest=0;
 let activeChapter,goToPage,pageTexts,sectionIndex,restoreStudent;
 const sectionLinks={...item.book.sections};
 const chapterButtons=[];
 let setChapterPractices;
 const chapterPractices=new Promise(resolve=>{setChapterPractices=resolve;});
 const exerciseChapters=resources.filter(entry=>entry.practice&&entry.exercises?.length);
 const interactiveWorkbook=exerciseChapters.length?createActivityBook(doc,exerciseChapters.sort((a,b)=>a.chapterPage-b.chapterPage),{
  makeAudio:(id,label,passage)=>{
   const track=resources.find(entry=>entry.id===id);
   return audioControl(label,track,()=>passage,id);
  },
  onTurn:stopInlineAudio,onChapter:()=>setContents(false),signal,preview,spreadGuide:true
 }):null;
 const workbook=item.book.loadActivity?createPdfWorkbook():interactiveWorkbook;
 if(interactiveWorkbook&&workbook!==interactiveWorkbook){
  const interactiveLink=button('Interactive practice','book-contents-link');
  const practiceDialog=el('dialog',null,'book-tool-dialog');
  practiceDialog.setAttribute('aria-label','Interactive practice');
  const practiceHeader=el('div',null,'book-tool-header');
  const closePractice=button('Close','book-tool-close');
  closePractice.onclick=()=>practiceDialog.close();
  practiceHeader.append(el('h2','Interactive practice'),closePractice);
  practiceDialog.append(practiceHeader,interactiveWorkbook.chapters,interactiveWorkbook.shell);
  practiceDialog.addEventListener('close',()=>{
   interactiveWorkbook.dismiss();
   stopInlineAudio();
  });
  interactiveLink.onclick=()=>{
   setContents(false);
   practiceDialog.showModal();
   interactiveWorkbook.show();
  };
  nav.append(interactiveLink);
  host.append(practiceDialog);
 }
 function createPdfWorkbook(){
  const workbookShell=el('section',null,'book-activity-reader');
  workbookShell.setAttribute('aria-label','Activity Book pages');
  const workbookChapters=el('ul',null,'book-activity-chapters');
  let pending=false,restore,objectUrl;
  const chapterItems=[];
  signal.addEventListener('abort',()=>releaseSource(objectUrl),{once:true});
  const enabled=()=>!signal.aborted;
  async function show(){
   if(restore){restore();return;}
   if(pending)return;
   pending=true;
   const loading=el('p','Loading Activity Book…','document-load-status');
   workbookShell.append(loading);
   try{
    const file=await item.book.loadActivity(enabled);
    if(!file||!enabled())return;
    const {source:pdf,objectUrl:url}=makeSource(file);
    objectUrl=url;
    loading.remove();
    void renderPdf(doc,workbookShell,pdf.url,{
     signal,flow:{kind:'Activity Book',level,preview,paginate:true,spreadGuide:true,a4:true,prepared:item.book.reviewed,sections:item.book.activitySections,cover:item.book.reviewed?null:createSeriesCover(doc,item.book.series,true),
      readParagraph,
      practiceForChapter:item.book.lessonEdition?async number=>(await chapterPractices)?.get(number)?.():null,
      initialKey:presentation?.initialKey('activity'),decorateCover:Boolean(presentation),decorateExtraPage:(page,leaf)=>presentation?.decoratePage('activity',page,leaf)},
     decoratePage:(page,leaf,read)=>{decorateListening(page,leaf,read,null,true);presentation?.decoratePage('activity',Number(leaf.dataset.flowPage),leaf);},
     onNavigation:(entries,navigate,_texts,reopen,mapping)=>{
      restore=reopen;
      originalNavigation.activity={navigate,mapping};
      if(!methodActive)presentation?.onNavigation('activity',navigate,mapping);
      for(const {title,page} of entries){
       const row=el('li');
       const link=button(title,'book-chapter-link');
       link.onclick=()=>{setContents(false);navigate(page);};
       chapterItems.push({link,page});
       row.append(link);
       workbookChapters.append(row);
      }
      highlight(1);
     },
     onPageChange:(page,pages)=>{activityPage=page;stopInlineAudio();highlight(page);if(!methodActive)presentation?.onPageChange('activity',page,pages);}
    });
   }catch{
    if(enabled())loading.textContent='The Activity Book could not load. Reopen it to try again.';
    pending=false;
   }
  }
  function highlight(page){
   const current=chapterItems.findLast(entry=>entry.page<=page);
   for(const item of chapterItems){
    if(item===current)item.link.setAttribute('aria-current','location');
    else item.link.removeAttribute('aria-current');
   }
  }
  return {shell:workbookShell,chapters:workbookChapters,show,dismiss:stopInlineAudio};
 }
 const viewButtons=[],railButtons=[];
 let activityPage=1;
 const originalNavigation={};
 let methodReader=null,methodView=null,methodActive=false,methodKind='student';
 let openInteractiveBook,pendingMethodKind;

 function showWorkbook(open){
  stopInlineAudio();
  if(methodActive){showMethod(open?'activity':'student');return;}
  if(pendingMethodKind){pendingMethodKind=open?'activity':'student';return;}
  if(readingOnly){void openInteractiveBook(open?'activity':'student');return;}
  workbook.dismiss();
  workbook.shell.hidden=!open;
  workbook.chapters.hidden=!open;
  chapterList.hidden=open;
  pageArea.hidden=open;
  recordLink.hidden=!(open&&item.book.loadActivity);
  activityLink.textContent=open?'Student Book':'Activity Book';
  for(const controls of [viewButtons,railButtons])controls.forEach((control,index)=>control.setAttribute('aria-pressed',String(index===Number(open))));
  bookType.textContent=(open?'Activity Book':'Student Book')+(level?' · Level '+level:'');
  if(host===doc.body)doc.title=item.title+(open?' Activity Book':' Student Book')+' | Speak Boldly';
  presentation?.onView(open?'activity':'student');
  if(open)workbook.show();
  else if(restoreStudent)restoreStudent();
  else doc.defaultView.scrollTo(0,0);
  if(sidebar.classList.contains('book-contents-open'))contents.focus({preventScroll:true});
 }
 if(preview){
  shelf.append(createSeriesCover(doc,item.book.series));
  for(const [name,icon,kind] of [
   ['Student Book','▤','student'],['Activity Book','✓','activity'],
   ['Listening','◉','audio'],['Glossary','Aa','glossary'],['Grammar','≡','grammar']
  ]){
   const entry=button(null,'book-preview-rail-link');
   const glyph=el('span',icon,'book-preview-glyph');glyph.setAttribute('aria-hidden','true');
   entry.append(kind==='audio'?listeningIcon(doc):glyph,el('span',name));
   entry.onclick=()=>{
    if(kind==='student'){if(workbook||readingOnly)showWorkbook(false);}
    else if(kind==='activity'&&(workbook||readingOnly))showWorkbook(true);
    else if(kind==='audio')openCurrentAudio(entry);
    else openTool(kind,entry);
   };
   if(kind==='student'||kind==='activity')railButtons.push(entry);
   shelf.append(entry);
  }
  for(const [index,name] of ['Student Book','Activity Book'].entries()){
   const control=button(name,'book-preview-tab');
   control.onclick=()=>{if(workbook||readingOnly)showWorkbook(Boolean(index));else if(index)openTool('activity',control);};
   control.setAttribute('aria-pressed',String(index===0));
   viewButtons.push(control);
   primary.append(control);
  }
  const materials=button('Resources','book-preview-tab');
  materials.setAttribute('aria-haspopup','dialog');
  materials.onclick=()=>{setContents(false);if(methodActive)methodView.openResources('grammar');else openTool('glossary',materials);};
  primary.append(materials);
 const audio=button('Listening','book-preview-tab book-listening-tab');
  audio.prepend(listeningIcon(doc));
  audio.onclick=()=>openCurrentAudio(audio);
  primary.append(audio);
  if(item.book.loadMethod){
   const interactiveLabel='Open interactive book';
   const chapter=button(readingOnly?'Retry opening book':interactiveLabel,'book-preview-tab');
   chapter.hidden=readingOnly;
   chapter.setAttribute('aria-pressed','false');
   const notice=el('p',null,'book-method-notice');
   notice.setAttribute('role','status');
   header.append(notice);
   chapter.onclick=()=>{
    if(methodActive){
     methodActive=false;
     methodView.host.hidden=true;
     for(const panel of Object.values(methodView.panels))panel.chapters.hidden=true;
     methodReader.pause();
     for(const [kind,{navigate,mapping}] of Object.entries(originalNavigation))presentation?.onNavigation(kind,navigate,mapping);
     chapter.textContent=interactiveLabel;
     chapter.setAttribute('aria-pressed','false');
     showWorkbook(methodKind==='activity');
     return;
    }
    void openInteractiveBook(readingOnly?(item.book.openActivity?'activity':'student'):(workbook.shell.hidden?'student':'activity'));
   };
   openInteractiveBook=async(kind,initial=false)=>{
    chapter.disabled=true;
    pendingMethodKind=kind;
    notice.textContent='Opening '+item.book.series.name+'…';
    try{
     if(!methodReader){
      const [{createMethodReader},edition]=await Promise.all([import('./curriculum/method-reader.js?v=curriculum-release-1'),item.book.loadMethod(()=>!signal.aborted)]);
      if(signal.aborted)return;
      if(!edition)throw Error('The interactive book could not load.');
      methodView={host:el('section',null,'book-pages book-method-view'),panels:{}};
      methodView.host.dataset.series=item.book.series.theme;
      main.insertBefore(methodView.host,contentsArea);
      const resources=el('dialog',null,'book-method-resources');
      resources.setAttribute('aria-label',item.book.series.name+' resources');
      const resourcePanel=el('div');
      const dismiss=button('Close resources');
      dismiss.onclick=()=>resources.close();
      resources.addEventListener('close',()=>{methodReader.stopCurrentListening();resourcePanel.replaceChildren();});
      resources.append(dismiss,resourcePanel);
      methodView.openResources=part=>{
       methodReader.renderResources(resourcePanel,part);
       resources.showModal();
      };
      methodView.host.prepend(resources);
      methodReader=createMethodReader(doc,{...item,book:{...item.book,method:edition}},{
       signal,presentation,stopAudio:stopInlineAudio,onChapter:()=>setContents(false),
       onPageChange:(kind,page,pages)=>{if(methodActive&&kind===methodKind)presentation?.onPageChange(kind,page,pages);}
      });
     }
     void loadReaderFont(doc,'italic');
     methodActive=true;
     if(readingOnly)chapter.hidden=true;
     else chapter.textContent='Reference PDF';
     chapter.setAttribute('aria-pressed','true');
     showMethod(pendingMethodKind);
     notice.textContent='';
    }catch{
     notice.textContent=readingOnly?'The book could not load. Please try again.':'The interactive book could not load. The PDF edition is available.';
     if(readingOnly)chapter.hidden=false;
     else if(initial&&!signal.aborted){
      const showActivity=pendingMethodKind==='activity';
      pendingMethodKind=null;
      showWorkbook(showActivity);
     }
    }finally{pendingMethodKind=null;chapter.disabled=false;}
   };
   primary.append(chapter);
  }
  if(item.book.loadGuide){
   const openGuide=createBookSessionGuide(doc,host,{
    signal,load:item.book.loadGuide,
    currentChapter:()=>workbook&&!workbook.shell.hidden?Math.floor((activityPage-3)/2)+1:Math.floor((lastPage-3)/4)+1,
    stopAudio:stopInlineAudio
   });
   const guide=button('Session guide','book-preview-tab');
   guide.setAttribute('aria-haspopup','dialog');
   guide.onclick=()=>{if(methodActive&&presentation)methodView.openResources('guide');else void openGuide(guide);};
   primary.append(guide);
  }
  if(presentation&&item.book.loadMethodPdf){
   const print=button('Download A4 PDF','book-preview-tab');
   const printStatus=el('p',null,'book-method-notice');
   printStatus.setAttribute('role','status');
   header.append(printStatus);
   print.onclick=async()=>{
    if(print.disabled)return;
    const kind=methodActive?methodKind:(workbook&&!workbook.shell.hidden?'activity':'student');
    const win=doc.defaultView;
    print.disabled=true;
    printStatus.textContent='Preparing the A4 PDF…';
    try{
     const pdf=await item.book.loadMethodPdf(kind,()=>!signal.aborted);
     if(!pdf||signal.aborted)return;
     const url=win.URL.createObjectURL(pdf);
     const link=el('a');
     link.href=url;
     link.download=item.book.series.name+' - '+(kind==='activity'?'Activity Book':'Student Book')+' - A4.pdf';
     doc.body.append(link);link.click();link.remove();
     win.setTimeout(()=>win.URL.revokeObjectURL(url),30000);
     printStatus.textContent='A4 PDF downloaded.';
    }catch{
     if(!signal.aborted)printStatus.textContent='The A4 PDF could not load. Try again.';
    }finally{print.disabled=false;}
   };
   primary.append(print);
  }
  compactTools.append(primary);
  header.append(compactTools);
  main.prepend(sideDrawer(shelf,'Book tools','left'));
 }
  const presentationToolbar=presentation?.mount({shell,header,shelf,sidebar,heading,setContents});
 if(presentationToolbar){
  // Use the same controls and annotation state in both layouts.
  placePresentation=()=>{
   if(toolbarMode==='focus')focusPanel.append(presentationToolbar);
   else if(shell.classList.contains('book-fullscreen'))fullscreenBar.prepend(presentationToolbar);
   else if(preview)compactTools.append(presentationToolbar);
   else header.append(presentationToolbar);
  };
  placePresentation();
  const observer=new doc.defaultView.MutationObserver(placePresentation);
  observer.observe(shell,{attributes:true,attributeFilter:['class']});
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
 }
 if(workbook){
  activityLink.removeAttribute('aria-haspopup');
  chapters.append(workbook.chapters);
  main.insertBefore(workbook.shell,contentsArea);
  if(openInteractiveBook){
   pageArea.hidden=true;
   workbook.shell.hidden=true;
   chapterList.hidden=true;
   workbook.chapters.hidden=true;
  }else showWorkbook(Boolean(item.book.openActivity));
 }
 function showMethod(kind){
  const retainUnit=methodView.panels[methodKind]?methodReader.currentUnit():null;
  methodKind=kind;
  stopInlineAudio();
  methodReader.pause();
  pageArea.hidden=true;
  if(workbook){workbook.shell.hidden=true;workbook.chapters.hidden=true;}
  recordLink.hidden=true;
  chapterList.hidden=true;
  methodView.host.hidden=false;
  if(!methodView.panels[kind]){
   const panel=el('section',null,'book-method-pages');
   methodView.host.append(panel);
   methodView.panels[kind]=methodReader.mount(panel,kind);
   chapters.append(methodView.panels[kind].chapters);
  }
  for(const [name,panel] of Object.entries(methodView.panels)){
   panel.shell.hidden=name!==kind;
   panel.chapters.hidden=name!==kind;
   if(readingOnly&&name!==kind)panel.shell.remove();
  }
  const panel=methodView.panels[kind];
  if(readingOnly&&!panel.shell.isConnected)methodView.host.append(panel.shell);
  for(const controls of [viewButtons,railButtons])controls.forEach((control,index)=>control.setAttribute('aria-pressed',String(index===Number(kind==='activity'))));
  bookType.textContent=(kind==='activity'?'Activity Book':'Student Book')+' · Level '+level;
  activityLink.textContent=kind==='activity'?'Student Book':'Activity Book';
  presentation?.onView(kind);
  panel.show(retainUnit);
 }
 function openCurrentAudio(trigger){
  if(methodActive){methodView.openResources('audio');return;}
  const controls=[...main.querySelectorAll('.book-recorded-play,.book-inline-listen')];
  const current=controls.find(control=>{
   const rect=control.getBoundingClientRect();
   return rect.top>=header.offsetHeight&&rect.bottom<doc.defaultView.innerHeight&&rect.width>0;
  });
  if(current)current.click();
  else openTool('audio',trigger);
 }
 function stopInlineAudio(){
  inlineRequest++;
  if(!inlineTrack)return;
  const {control,stop}=inlineTrack;
  inlineTrack=null;
  stop();
  control.dataset.playing='false';
  control.setAttribute('aria-label','Listen to '+control.dataset.title);
 }
 function listeningLabel(label,control){
  const row=el('div',null,'book-listening-label');
  row.append(el('span',label),control);
  return row;
 }
 function audioControl(label,entry,read,track=entry?.id,onlyAccent){
  return bookAccentControl(doc,{label,legacy:Boolean(entry?.asset),onlyAccent,recorded:item.book.recordedAccents?.(track),
   play:(control,accent)=>toggleInlineAudio(control,entry,read,track,accent),stop:stopInlineAudio
  });
 }
 function readParagraph(label,text){
  const speech=bookAccentControl(doc,{
   label,onlyAccent:'en-US',direct:true,stop:stopInlineAudio,
   play:(control,accent)=>toggleInlineAudio(control,null,()=>text,undefined,accent)
  });
  speech.classList.add('book-paragraph-audio');
  return speech;
 }
 async function decorateListening(page,leaf,read,activityEntry,activityPdf=false){
  const placeControls=control=>{
   if(!leaf.closest('.book-flow-sheet')){leaf.prepend(control);return;}
   leaf.bookPageAudio=control;
   leaf.dispatchEvent(new doc.defaultView.Event('bookpageaudio',{bubbles:true}));
  };
  const editionKind=activityPdf?'activity':'student';
  const illustration=!activityEntry&&item.book.illustrations?.[editionKind]?.[page];
  if(illustration){
   const tools=el('div',null,'book-recorded-listening');
   const replay=button('Replay illustration','book-replay-illustration button light small');
   replay.onclick=()=>{
    const scene=el('dialog',null,'book-animated-scene');
    const close=button('Close illustration','book-back');
    const canvas=el('canvas');
    scene.setAttribute('aria-label','Animated chapter illustration');
    canvas.style.cssText='display:block;width:min(72vw,860px);max-width:100%;height:auto';
    const controller=new doc.defaultView.AbortController();
    const dispose=()=>{controller.abort();scene.remove();};
    close.onclick=()=>scene.close();
    scene.addEventListener('close',dispose,{once:true});
    signal.addEventListener('abort',dispose,{once:true,signal:controller.signal});
    scene.append(close,canvas);
    host.append(scene);
    scene.showModal();
    mountChapterMotion(canvas,illustration.theme,controller.signal,illustration.lines,illustration.speakers)();
   };
   tools.append(replay);
   if(illustration.reading)tools.append(listeningLabel('Opening paragraph',readParagraph('the opening paragraph',illustration.reading)));
   placeControls(tools);
   return;
  }
  const recordings=!activityEntry&&item.book.listeningPages?.[editionKind]?.[page];
  if(recordings?.length){
   const bar=el('div',null,'book-recorded-listening');
   for(const {label,track} of recordings){
    const play=button('','book-recorded-play');
    const status=el('span');
    status.setAttribute('role','status');
    play.dataset.title=label;
    play.setAttribute('aria-label','Listen to '+label);
    const icon=el('span',null,'book-recorded-icon');
    icon.setAttribute('aria-hidden','true');
    play.append(icon);
    const accent=item.book.recordedAccents?.(track)?.[0]||'en-US';
    play.onclick=async()=>{
     if(play.dataset.playing==='true'){stopInlineAudio();return;}
     status.textContent='';
     await toggleInlineAudio(play,null,null,track,accent);
     if(play.isConnected&&play.dataset.failed==='true')status.textContent='Audio could not play. Select Listen to retry.';
    };
    const row=listeningLabel(label,play);
    row.append(status);
    bar.append(row);
   }
   placeControls(bar);
   return;
  }
  const tracks=resources.filter(entry=>entry.part==='audio'&&entry.pages
   &&!activityPdf&&page>=entry.pages.first&&page<=entry.pages.last
   &&(activityEntry?entry.activityId===activityEntry.id:!entry.activityId));
  const canvas=leaf.querySelector('canvas');
  const {text}=await read().catch(()=>({text:''}));
  if(signal.aborted||!leaf.isConnected||!canvas?.isConnected)return;
  const wrapper=el('div',null,'book-page-listening');
  const passage=text.match(/(?:^|\n)\s*(?:CHAPTER\s+)?(?:\d+\s*\/\s*)?(PRACTICAL READING|READING|READ|DIALOGUE|SOUND LAB|EVERYDAY ENGLISH|LISTENING|LISTEN)\b[^\n]*\n([^\n]+)/i);
  const listening=/^LISTEN/i.test(passage?.[1]||'');
  const content=passage?text.slice(passage.index+passage[0].length):text;
  const body=content.split(/\n\s*Read\s*\n/i)[1]||content;
  const spoken=listening?null:body.split(/LANGUAGE IN THE TEXT|\n\s*[AS]\d{2}\.\d{2}\b|\n\s*Read and respond\b/i)[0].trim();
  if(!tracks.length&&(listening||(!activityEntry&&!passage)))return;
  const transcript=()=>spoken;
  if(tracks.length){
   for(const entry of tracks)wrapper.append(listeningLabel(entry.label||entry.name,audioControl(entry.label||entry.name,entry,transcript)));
  }else{
   const prefix=activityEntry?activityEntry.id:activityPdf?'activity':'student';
   const label=passage?.[2].trim()||activityEntry?.name||'Practice audio';
   wrapper.append(listeningLabel(label,audioControl(label,null,transcript,prefix+'-page-'+page)));
  }
  placeControls(wrapper);
 }
 async function toggleInlineAudio(control,entry,read,track,accent){
  if(inlineTrack?.control===control){stopInlineAudio();return;}
  stopInlineAudio();
  speakingPractice.dismiss();
  workbook?.dismiss();
  player.querySelector('audio,video')?.pause();
  const request=inlineRequest;
  const win=doc.defaultView;
  const valid=()=>!signal.aborted&&inlineRequest===request&&control.isConnected;
  const failed=()=>{
   if(!valid())return;
   stopInlineAudio();
   control.dataset.failed='true';
   control.title='Audio unavailable. Try again.';
   control.setAttribute('aria-label','Retry audio for '+control.dataset.title);
  };
  const done=()=>{if(valid())stopInlineAudio();};
  control.disabled=true;
  delete control.dataset.failed;
  try{
   const file=accent==='legacy'?await item.book.load(entry.id,valid):await item.book.readRecording?.(track,accent,valid);
   if(!valid())return false;
   if(file){
    const {source,objectUrl}=makeSource(file);
    if(source.kind!=='audio'){
     releaseSource(objectUrl);
     throw Error('This recording is unavailable.');
    }
    const media=new win.Audio(source.url);
    inlineTrack={control,id:track,stop:()=>{media.pause();releaseSource(objectUrl);}};
    media.addEventListener('ended',done,{once:true});
    media.addEventListener('error',failed,{once:true});
    await media.play();
   }else{
    if(accent==='legacy'||item.book.recordedAccents?.(track)?.includes(accent)){failed();return false;}
    const speech=await bookAccentSpeech(win,await read?.(),accent);
    if(!valid())return false;
    if(!speech){failed();return false;}
    speech.onend=done;
    speech.onerror=failed;
    inlineTrack={control,stop:()=>win.speechSynthesis.cancel()};
    win.speechSynthesis.speak(speech);
   }
   if(!valid())return;
   control.dataset.playing='true';
   control.setAttribute('aria-label','Stop '+control.dataset.title);
   return true;
  }catch{failed();return false;}
  finally{control.disabled=false;}
 }

 function openTool(kind,trigger){
  resetPlayer();
  stopInlineAudio();
  speakingPractice.dismiss();
  part=kind;
  title.textContent=kind==='record'?'Record a response':sections[kind][0];
  const showsResources=kind!=='answers'&&kind!=='record';
  list.hidden=!showsResources;
  notesLabel.hidden=kind!=='answers';
  speaking.hidden=kind!=='activity'&&kind!=='record';
  if(kind==='record')speaking.open=true;
  switchView.hidden=kind!=='activity'&&kind!=='answers';
  switchView.textContent=kind==='answers'?'Back to Activity Book':'My Answers';
  showSectionLinks();
  if(showsResources)showResources();
  if((kind==='glossary'||kind==='grammar')&&!sectionLinks[kind]&&pageTexts){
   status.textContent='Finding sections in the book…';
   sectionIndex??=indexSections();
   const request=ticket;
   void sectionIndex.then(()=>{
    if(part!==kind||request!==ticket||signal.aborted)return;
    status.textContent='';
    showSectionLinks();
    showResources();
   });
  }
  if(!dialog.open){
   returnFocus=trigger;
   dialog.showModal();
  }
  close.focus();
 }
 switchView.onclick=()=>openTool(part==='activity'?'answers':'activity');
 dialog.addEventListener('close',()=>{
  if(dialog.open)return;
  resetPlayer();
  speakingPractice.dismiss();
  part=null;
  returnFocus?.focus();
 });
 function resetPlayer(){
  stopInlineAudio();
  ticket++;
  selected=null;
  activity?.abort();
  activity=null;
  player.querySelector('audio,video')?.pause();
  player.replaceChildren();
  status.textContent='';
  releaseSource(resourceUrl);
  resourceUrl=null;
 }
 function showSectionLinks(){
  shortcuts.replaceChildren();
  for(const entry of sectionLinks[part]||[]){
   const control=button(entry.title,'book-resource');
   control.append(el('small','Page '+(pageMap?.fromSource(entry.page)||entry.page)));
   control.onclick=()=>{dialog.close();if(workbook&&!workbook.shell.hidden)showWorkbook(false);goToPage?.(entry.page);};
   const row=el('li');
   row.append(control);
   shortcuts.append(row);
  }
 }
 async function indexSections(){
  const index={glossary:[],grammar:[]};
  for await(const {number,text} of pageTexts()){
   const match=text.match(/(?:^|\n)\s*\d+\s*\/\s*(VOCABULARY|VISUAL VOCABULARY|GRAMMAR LAB)\s*\n([^\n]+)/i);
   if(match)index[/grammar/i.test(match[1])?'grammar':'glossary'].push({title:match[2].trim(),page:number});
  }
  for(const kind of Object.keys(index))sectionLinks[kind]??=index[kind];
 }
 function showResources(){
  const matching=resources.filter(entry=>entry.part===part).map(entry=>({
   entry,here:entry.chapterPage?entry.chapterPage===activeChapter:Boolean(entry.pages&&visiblePages.some(page=>page>=entry.pages.first&&page<=entry.pages.last))
  }));
  matching.sort((a,b)=>Number(b.here)-Number(a.here)||a.entry.name.localeCompare(b.entry.name,undefined,{numeric:true}));
  list.replaceChildren();
  if(!matching.length){if(!shortcuts.childElementCount)list.append(el('li',sections[part][1],'book-resource-empty'));return;}
  for(const {entry,here} of matching){
   const row=el('li');
   const control=button(entry.name,'book-resource');
   control.setAttribute('aria-pressed',String(entry.id===selected));
   if(entry.pages){
    const range=entry.pages.first===entry.pages.last?'Page '+entry.pages.first:'Pages '+entry.pages.first+'–'+entry.pages.last;
    control.append(el('small',here?'On this page · '+range:range));
   }
   control.onclick=()=>play(entry);
   row.append(control);
   list.append(row);
  }
 }
 async function play(entry){
  resetPlayer();
  speakingPractice.dismiss();
  const request=ticket;
  selected=entry.id;
  const valid=()=>request===ticket&&dialog.open&&!signal.aborted;
  const focused=doc.activeElement;
  showResources();
  if(focused?.isConnected===false)list.querySelector('[aria-pressed="true"]')?.focus();
  status.textContent='Loading '+entry.name+'…';
  try{
   const file=await item.book.load(entry.id,valid);
   if(!file||!valid())return;
   if(entry.guide){
    const guide=el('article',null,'book-practice');
    const steps=el('ul');
    for(const step of file.steps)steps.append(el('li',step));
    guide.append(el('h3',entry.name),el('p',file.introduction),steps);
    player.append(guide);
    status.textContent='';
    return;
   }
   if(entry.practice){
    const practice=el('article',null,'book-practice');
    const heading=el('h3',entry.label||entry.name);
    const reading=el('div',null,'book-practice-heading');
    reading.append(el('span','1.','book-exercise-number'),el('h4',file.readingTitle));
    if(file.audioId){
     const track=resources.find(resource=>resource.id===file.audioId);
     reading.append(audioControl(file.readingTitle,track,()=>file.paragraphs.join(' '),file.audioId));
    }
    practice.append(heading,reading);
    for(const paragraph of file.paragraphs)practice.append(el('p',paragraph));
    const prompts=el('ol');
    prompts.start=2;
    for(const question of file.questions)prompts.append(el('li',question));
    practice.append(prompts,el('p',file.speakingPrompt,'book-speaking-prompt'));
    player.append(practice);
    status.textContent='';
    return;
   }
   const {source,objectUrl}=makeSource(file);
   resourceUrl=objectUrl;
   if(source.kind==='pdf'){
    activity=new doc.defaultView.AbortController();
    renderPdf(doc,player,source.url,{
     signal:activity.signal,pageChooser:true,
     decoratePage:(page,leaf,read)=>decorateListening(page,leaf,read,entry),
     onPageChange:stopInlineAudio
    });
   }else{
    const media=el({image:'img',audio:'audio',video:'video',frame:'iframe'}[source.kind]);
    media.src=source.url;
    if(source.kind==='frame'){
     media.title=entry.name;
     media.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms allow-presentation');
    }else if(source.kind==='image')media.alt=entry.name;
    else{
     media.controls=true;
     media.preload='metadata';
     media.setAttribute('playsinline','');
     media.setAttribute('aria-label',entry.name);
    }
    if(source.kind==='audio'||source.kind==='video')media.addEventListener('play',stopInlineAudio);
    player.append(media);
   }
   if(source.kind==='audio'||source.kind==='video')status.textContent=entry.name;
   else status.textContent='';
  }catch(error){if(valid())status.textContent=error.message||'This resource could not load.';}
 }
 signal.addEventListener('abort',()=>{resetPlayer();stopInlineAudio();speakingPractice.reset();},{once:true});
 let lastPage=item.book.initialPage||1,pageMap;
 function highlightChapter(page){
  const current=chapterButtons.findLast(chapter=>chapter.page<=page);
  activeChapter=current?.sourcePage;
  for(const chapter of chapterButtons){
   if(chapter===current)chapter.control.setAttribute('aria-current','location');
   else chapter.control.removeAttribute('aria-current');
  }
 }
 if(readingOnly){
  pageArea.hidden=true;
  chapterList.hidden=true;
  void openInteractiveBook(item.book.openActivity?'activity':'student',true);
 }else if(source.kind==='pdf'){
  void renderPdf(doc,pageArea,source.url,{
   signal,flow:{level,preview,paginate:true,spreadGuide:true,a4:preview,prepared:item.book.reviewed,sections:item.book.reviewed?item.book.sections:null,lessonEdition:item.book.lessonEdition,cover:item.book.series&&!item.book.reviewed?createSeriesCover(doc,item.book.series):null,
    readParagraph,
    onChapterPractices:setChapterPractices,
    initialKey:presentation?.initialKey('student'),decorateCover:Boolean(presentation),decorateExtraPage:(page,leaf)=>presentation?.decoratePage('student',page,leaf),
    layout:item.book.lessonEdition?null:createEditionLayout(doc,level,item.book.lessons,{visuals:true,
     makeAudio:(name,transcript,track,accent)=>audioControl(name,null,()=>transcript,track,accent)
    })},initialPage:item.book.initialPage,
   decoratePage:(page,leaf,read)=>{decorateListening(page,leaf,read);presentation?.decoratePage('student',Number(leaf.dataset.flowPage),leaf);},
   onNavigation:(entries,navigate,texts,restore,mapping)=>{
    pageMap=mapping;
    originalNavigation.student={navigate,mapping};
    if(!methodActive)presentation?.onNavigation('student',navigate,mapping);
    visiblePages=visiblePages.map(mapping.toSource).filter(Boolean);
    restoreStudent=restore;
    goToPage=page=>navigate(mapping.fromSource(page));
    pageTexts=texts;
    for(const {title,page,sourcePage=page} of entries){
     const row=el('li');
     const control=button(title,'book-chapter-link');
     control.onclick=()=>{
      const mobile=contents.getClientRects().length>0;
      setContents(false,mobile);
      navigate(page);
     };
     chapterButtons.push({page,sourcePage,control});
     row.append(control);
     chapterList.append(row);
    }
    highlightChapter(lastPage);
   },
   onPageChange:(page,pages)=>{
    stopInlineAudio();
    visiblePages=pageMap?pages.map(pageMap.toSource).filter(Boolean):pages;
    lastPage=page;
    highlightChapter(page);
    if(!methodActive)presentation?.onPageChange('student',page,pages);
   }
  }).finally(()=>setChapterPractices(null));
 }else{
  const media=el(source.kind==='image'?'img':'iframe');
  media.src=source.url;
  if(source.kind==='image')media.alt=item.title;
  else{
   media.title=item.title;
   media.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms allow-presentation');
  }
  pageArea.append(media);
 }
 if(openInteractiveBook&&workbook)void openInteractiveBook(item.book.openActivity?'activity':'student',true);
 return ()=>selected||inlineTrack?.id;
}
