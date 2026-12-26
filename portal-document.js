import {addBookChapterGuides,bookPageKind,bookPageStep} from './book-chapter-guide.js?v=chapter-motion-1';
import {fileBytes} from './exam-api.js';
import {bookSinglePageQuery,createBookFlow} from './book-reading-flow.js?v=fullscreen-1';

export async function renderPdf(doc,viewer,url,{signal,onPageChange,onNavigation,pageChooser=false,spread=false,controlsHost=viewer,initialPage=1,decoratePage,flow}={}){
 const status=doc.createElement('p');
 status.className='document-load-status';
 status.textContent='Loading document…';
 viewer.append(status);
 let loadingTask,observer,stopWatching,disposed=false;
 const dispose=()=>{
  if(disposed)return;
  disposed=true;
  signal?.removeEventListener('abort',dispose);
  observer?.disconnect();
  stopWatching?.();
  loadingTask?.destroy().catch(()=>{});
 };
 if(signal?.aborted){dispose();return;}
 signal?.addEventListener('abort',dispose,{once:true});
 try{
  const pdfjs=await import('./vendor/pdf.mjs');
  if(disposed)return;
  pdfjs.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.mjs',import.meta.url).href;
  const file=new URL(url,doc.baseURI),privateFile=file.pathname.startsWith('/api/files/');
  const source=privateFile?{data:await fileBytes(url)}:{url:file.href,rangeChunkSize:131072,disableAutoFetch:true};
  if(disposed)return;
  loadingTask=pdfjs.getDocument({...source,isEvalSupported:false,ownerDocument:doc});
  const pdf=await loadingTask.promise;
  if(!viewer.isConnected||disposed){dispose();return;}
  observer=new doc.defaultView.MutationObserver(()=>{if(!viewer.isConnected)dispose();});
  observer.observe(doc.body,{childList:true,subtree:true});
  if(flow){
   const [cover,sections]=await Promise.all([pdf.getPage(1),flow.sections?[{title:'Start of book',page:1},...flow.sections]:outline(flow.lessonEdition)]);
   if(disposed)return;
   const size=cover.getViewport({scale:1});
   const ratio=flow.a4?210/297:size.width/size.height;
   const pages=Array.from({length:pdf.numPages},()=>{
    const leaf=doc.createElement('div');
    leaf.className='document-book-leaf book-flow-pdf-leaf';
    leaf.style.aspectRatio=String(ratio);
    leaf.style.setProperty('--book-page-ratio',String(ratio));
    return leaf;
   });
   pages.forEach((leaf,index)=>{
    leaf.dataset.sourcePage=String(index+1);
    leaf.dataset.bookPageKey='pdf-'+(index+1);
   });
   if(flow.cover){pages[0].dataset.bookStep='Open the book';pages[0].append(flow.cover);}
   const baseLayout=flow.layout?.(sections,pages)||{sections,pages};
   const layout=flow.spreadGuide&&!flow.prepared?addBookChapterGuides(doc,baseLayout,{
    level:flow.level,kind:flow.kind,lessonEdition:flow.lessonEdition,practiceForChapter:flow.practiceForChapter,readParagraph:flow.readParagraph,signal,
    readText:async number=>asText((await (await pdf.getPage(number)).getTextContent()).items)
   }):baseLayout;
   flow.onChapterPractices?.(layout.chapterPractices);
   const pageMap={
    fromSource:page=>layout.pages.findIndex(leaf=>Number(leaf.dataset.sourcePage)===page)+1,
    toSource:page=>Number(layout.pages[page-1]?.dataset.sourcePage)||null,
    key:page=>layout.pages[page-1]?.dataset.bookPageKey,
    fromKey:key=>layout.pages.findIndex(leaf=>leaf.dataset.bookPageKey===key)+1
   };
   function signPage(leaf,kind){
    const sign=doc.createElement('span');
    sign.className='book-page-corner';
    sign.textContent=kind;
    sign.dataset.kind=kind;
    leaf.prepend(sign);
   }
   layout.pages.forEach((leaf,index)=>{
    if(flow.spreadGuide&&(!leaf.dataset.sourcePage||leaf===pages[0])){
     signPage(leaf,leaf===pages[0]?'Book cover':leaf.dataset.bookKind||bookPageKind('',leaf.dataset.bookStep));
    }
    if(!leaf.dataset.sourcePage||(flow.decorateCover&&leaf===pages[0]))flow.decorateExtraPage?.(index+1,leaf);
   });
   const requests=new Map();
   async function loadPage(number,visible){
    const leaf=pages[number-1];
    if(number===1&&flow.cover)return;
    if(!visible){
     requests.get(number)?.abort();
     requests.delete(number);
     const canvas=leaf.querySelector('canvas');
     if(canvas)canvas.width=canvas.height=0;
     leaf.replaceChildren();
     delete leaf.bookPageAudio;
     delete leaf.dataset.pdfPageKind;
     return;
    }
    if(disposed||requests.has(number)||leaf.firstChild)return;
    const pending=new doc.defaultView.AbortController();
    requests.set(number,pending);
    const board=doc.createElement('canvas');
    const loading=doc.createElement('p');
    loading.className='book-page-loading';
    loading.setAttribute('role','status');
    loading.textContent='Loading page…';
    leaf.replaceChildren(loading);
    try{
     const win=doc.defaultView;
     const mobile=win.matchMedia(bookSinglePageQuery).matches;
     const pixelWidth=flow.paginate?(mobile
      ?Math.min(1800,Math.max(1100,leaf.clientWidth*win.devicePixelRatio*1.35))
      :Math.min(3000,Math.max(1550,leaf.clientWidth*win.devicePixelRatio*1.8))):0;
     const read=await draw(number,board,pending.signal,flow.preview?3:1.55,pixelWidth,flow.a4?ratio:0);
     if(disposed||pending.signal.aborted||!leaf.isConnected)return;
     leaf.replaceChildren(board);
     decoratePage?.(number,leaf,read);
     if(flow.spreadGuide)void read().then(({text})=>{
      if(!board.isConnected)return;
      leaf.dataset.bookStep=bookPageStep(text);
      leaf.dataset.pdfPageKind=bookPageKind(text,leaf.dataset.bookStep);
      leaf.dispatchEvent(new doc.defaultView.Event('bookpagestep',{bubbles:true}));
     }).catch(()=>{});
    }catch{
     if(!pending.signal.aborted&&!disposed){
      const retry=doc.createElement('button');
      retry.textContent='Retry page '+number;
      retry.onclick=()=>{leaf.replaceChildren();void loadPage(number,true);};
      leaf.replaceChildren(retry);
     }
    }finally{if(requests.get(number)===pending)requests.delete(number);}
   }
   signal.addEventListener('abort',()=>requests.forEach(pending=>pending.abort()),{once:true});
   const reader=createBookFlow(doc,viewer,{
    pages:layout.pages,sections:layout.sections,
    initialPage:(flow.initialKey&&pageMap.fromKey(flow.initialKey))||pageMap.fromSource(initialPage)||1,
    kind:flow.kind||'Student Book',onChange:onPageChange,
    onNear:(page,visible)=>{
     const original=pageMap.toSource(page);
     if(original){void loadPage(original,visible);return;}
     const hydrate=visible&&layout.hydrate?.get(page);
     if(hydrate){layout.hydrate.delete(page);void hydrate().catch(()=>{});}
    },
    signal,scrollHost:flow.scrollHost,preview:flow.preview,paginate:flow.paginate,spreadGuide:flow.spreadGuide
   });
   onNavigation?.(layout.sections,reader.goTo,pageTexts,reader.restore,pageMap);
   status.remove();
   reader.restore();
   return;
  }

   const bar=doc.createElement('div'),prev=doc.createElement('button'),next=doc.createElement('button');
  const label=doc.createElement('span'),canvas=doc.createElement('canvas');
  const phone=spread?doc.defaultView.matchMedia(bookSinglePageQuery):null;
  const showSpread=()=>spread&&!phone.matches;
  const hasLeaves=spread||decoratePage;
  const folio=hasLeaves?doc.createElement('div'):viewer;
  if(hasLeaves){
   folio.className='document-book-spread';
   folio.dataset.pages='1';
  }
  bar.className='document-page-controls';
  label.setAttribute('role','status');
  for(const [control,icon,title]of [[prev,'←','Previous page'],[next,'→','Next page']]){
   control.type='button';
   control.className='button light small';
   control.textContent=icon;
   control.setAttribute('aria-label',title);
   control.title=title;
  }
  bar.append(prev,label,next);
  let go,number;
  if(pageChooser){
   go=doc.createElement('form');
   go.className='document-page-picker';
   number=doc.createElement('input');
   number.type='number';
   number.min=1;
   number.max=pdf.numPages;
   number.step=1;
   number.required=true;
   number.setAttribute('aria-label','Page number');
   const jump=doc.createElement('button');
   jump.type='submit';
   jump.textContent='Go';
   go.append(number,jump);
   bar.append(go);
   go.onsubmit=event=>{
    event.preventDefault();
    if(go.reportValidity())void render(number.valueAsNumber);
   };
  }
  let chapterSelect,chapters=[];
  if(spread&&!onNavigation){
   chapterSelect=doc.createElement('select');
   chapterSelect.className='document-chapter-picker';
   chapterSelect.setAttribute('aria-label','Chapter');
   chapterSelect.hidden=true;
   bar.prepend(chapterSelect);
  }
  controlsHost.append(bar);
  if(hasLeaves)viewer.append(folio);
  else folio.append(canvas);
  canvas.style.maxWidth='100%';
  canvas.style.height='auto';
  let page=1,busy=false,queued=null;
  const requestedPage=Math.max(1,Math.min(pdf.numPages,Number(initialPage)||1));
  const bookPages=target=>{
   const left=showSpread()?target-((target-1)%2):target;
   return showSpread()&&left<pdf.numPages?[left,left+1]:[left];
  };
  const syncChapter=()=>{
   if(!chapterSelect||!chapters.length)return;
   chapterSelect.value=String(chapters.findLast(chapter=>chapter.page<=page)?.page||1);
  };
  async function outline(includeParts=false){
   const sections=[{title:'Start of book',page:1}];
   try{
    const entries=await pdf.getOutline();
    async function targetFor(entry){
     try{
      const destination=Array.isArray(entry.dest)?entry.dest:await pdf.getDestination(entry.dest);
      if(!destination)return null;
      const reference=destination[0];
      const index=Number.isInteger(reference)?reference:await pdf.getPageIndex(reference);
      const target={title:entry.title,page:index+1};
      if(includeParts&&entry.items?.length)target.parts=(await Promise.all(entry.items.map(targetFor))).filter(Boolean);
      return target;
     }catch{return null;}
    }
    const targets=await Promise.all((entries||[]).filter(entry=>entry.dest).map(targetFor));
    for(const target of targets){
     if(target&&target.page>1&&target.page<=pdf.numPages&&!sections.some(entry=>entry.page===target.page))sections.push(target);
    }
   }catch{/* A PDF can omit or provide an unreadable outline. */}
   return sections.sort((a,b)=>a.page-b.page);
  }
  async function loadChapters(){
   chapters=await outline();
   if(disposed)return;
   if(onNavigation){onNavigation(chapters,render,pageTexts);return;}
   if(chapters.length===1)return;
   for(const chapter of chapters)chapterSelect.append(new doc.defaultView.Option(chapter.title,chapter.page));
   chapterSelect.hidden=false;
   syncChapter();
   chapterSelect.onchange=()=>render(Number(chapterSelect.value));
  }
  if(chapterSelect||onNavigation)void loadChapters();
  function asText(items){return items.map(item=>item.str+(item.hasEOL?'\n':' ')).join('');}
  async function* pageTexts(){
   for(let number=1;number<=pdf.numPages&&!disposed;number++){
    try{
     const item=await pdf.getPage(number);
     const {items}=await item.getTextContent();
     yield {number,text:asText(items)};
    }
    catch{if(disposed)return;}
   }
  }
  async function draw(number,board,requestSignal,scale=1.55,pixelWidth=0,paperRatio=0){
   const item=await pdf.getPage(number);
   if(disposed||requestSignal?.aborted)return;
   const size=item.getViewport({scale:1});
   const width=pixelWidth||size.width*scale;
   const height=paperRatio?width/paperRatio:size.height*width/size.width;
   const viewport=item.getViewport({scale:Math.min(width/size.width,height/size.height)});
   board.width=Math.round(width);
   board.height=Math.round(height);
   const xOffset=(width-viewport.width)/2,yOffset=(height-viewport.height)/2;
   const paint=item.render({canvasContext:board.getContext('2d'),viewport,transform:[1,0,0,1,xOffset,yOffset]});
   const cancel=()=>paint.cancel();
   requestSignal?.addEventListener('abort',cancel,{once:true});
   try{await paint.promise;}
   finally{requestSignal?.removeEventListener('abort',cancel);}
   board.setAttribute('aria-label','Book page '+number);
   let textContent;
   return ()=>textContent||=(async()=>{
    const {items}=await item.getTextContent();
    const labels=items.filter(part=>/^\s*(?:[AS]\d{2}\.\d{2}\b|\d{1,2}\s*[/.)]|(?:exercise|activity|task)\s+\d{1,2}\b)/i.test(part.str));
    const label=labels.find(part=>/\/\s*(?:READING|DIALOGUE|SOUND LAB)\b/i.test(part.str))||labels[0];
    const [x,y]=label?viewport.convertToViewportPoint(label.transform[4],label.transform[5]):[];
    return {
     text:asText(items),
     anchor:label?{left:100*(x+xOffset)/width,top:100*(y+yOffset-label.height*viewport.scale/2)/height}:null
    };
   })();
  }
  async function render(target){
   if(disposed||!Number.isInteger(target)||target<1||target>pdf.numPages)return;
   if(busy){queued=target;return;}
   busy=true;
   const pages=bookPages(target);
   prev.disabled=next.disabled=true;
   if(go)for(const field of go.elements)field.disabled=true;
   try{
    if(hasLeaves){
     const boards=pages.map(()=>doc.createElement('canvas'));
     const readPages=await Promise.all(boards.map((board,index)=>draw(pages[index],board)));
     if(disposed)return;
     folio.dataset.pages=String(pages.length);
     folio.style.setProperty('--spread-ratio',String(boards.reduce((sum,board)=>sum+board.width/board.height,0)));
     folio.replaceChildren(...boards.map((board,index)=>{
      const leaf=doc.createElement('div');
      leaf.className='document-book-leaf';
      leaf.dataset.page=String(pages[index]);
      leaf.append(board);
      decoratePage?.(pages[index],leaf,readPages[index]);
      return leaf;
     }));
    }else{
     await draw(target,canvas);
     if(disposed)return;
    }
    page=target;
    if(number)number.value=page;
    label.textContent=(pages.length===2?'Pages '+pages.join('–'):'Page '+page)+' of '+pdf.numPages;
    status.textContent='';
    syncChapter();
    onPageChange?.(page,pages);
   }catch{
    if(!disposed)status.textContent='This page could not load.';
   }finally{
    busy=false;
    const shown=bookPages(page);
    prev.disabled=shown[0]===1;
    next.disabled=shown.at(-1)===pdf.numPages;
    if(go)for(const field of go.elements)field.disabled=false;
    if(queued!==null){const waiting=queued;queued=null;void render(waiting);}
   }
  }
  prev.onclick=()=>render(bookPages(page)[0]-(showSpread()?2:1));
  next.onclick=()=>render(bookPages(page).at(-1)+1);
  const resize=()=>render(page);
  phone?.addEventListener('change',resize);
  stopWatching=()=>phone?.removeEventListener('change',resize);
  await render(requestedPage);
 }catch{
  if(!disposed)status.textContent='Document could not load. Please reopen it to try again.';
  dispose();
 }
}
