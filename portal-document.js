import {fileBytes} from './exam-api.js';
export const bookSinglePageQuery='(orientation: portrait) and (max-width: 899px), (pointer: coarse) and (max-height: 600px)';

export async function renderPdf(doc,viewer,url,{signal,onPageChange,onNavigation,pageChooser=false,spread=false,controlsHost=viewer,initialPage=1,decoratePage}={}){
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
  async function loadChapters(){
   try{
    const outline=await pdf.getOutline();
    const targets=await Promise.all((outline||[]).filter(entry=>entry.dest).map(async entry=>{
     try{
      const destination=Array.isArray(entry.dest)?entry.dest:await pdf.getDestination(entry.dest);
      if(!destination)return null;
      const reference=destination[0];
      const index=Number.isInteger(reference)?reference:await pdf.getPageIndex(reference);
      return {title:entry.title,page:index+1};
     }catch{return null;}
    }));
    if(disposed)return;
    chapters=[{title:'Start of book',page:1},...targets.filter(chapter=>chapter&&chapter.page>1)].sort((a,b)=>a.page-b.page);
    if(onNavigation){onNavigation(chapters,render,pageTexts);return;}
    if(!targets.some(Boolean))return;
    for(const chapter of chapters)chapterSelect.append(new doc.defaultView.Option(chapter.title,chapter.page));
    chapterSelect.hidden=false;
    syncChapter();
    chapterSelect.onchange=()=>render(Number(chapterSelect.value));
   }catch{if(!disposed)onNavigation?.([{title:'Start of book',page:1}],render,pageTexts);}
  }
  if(chapterSelect||onNavigation)void loadChapters();
  const asText=items=>items.map(item=>item.str+(item.hasEOL?'\n':' ')).join('');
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
  async function draw(number,board){
   const item=await pdf.getPage(number);
   if(disposed)return;
   const viewport=item.getViewport({scale:1.55});
   board.width=viewport.width;
   board.height=viewport.height;
   await item.render({canvasContext:board.getContext('2d'),viewport}).promise;
   board.setAttribute('aria-label','Book page '+number);
   return async()=>{
    const {items}=await item.getTextContent();
    const labels=items.filter(part=>/^\s*(?:\d{1,2}\s*[/.)]|(?:exercise|activity|task)\s+\d{1,2}\b)/i.test(part.str));
    const label=labels.find(part=>/\/\s*(?:READING|DIALOGUE|SOUND LAB)\b/i.test(part.str))||labels[0];
    const [x,y]=label?viewport.convertToViewportPoint(label.transform[4],label.transform[5]):[];
    return {
     text:asText(items),
     anchor:label?{left:100*x/viewport.width,top:100*(y-label.height*viewport.scale/2)/viewport.height}:null
    };
   };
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
