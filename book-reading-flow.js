export const bookSinglePageQuery='(max-width: 899px), (pointer: coarse) and (max-height: 600px)';

export function createBookFlow(doc,host,{pages,sections,initialPage=1,kind,idPrefix=kind.toLowerCase().replace(/ /g,'-'),onChange,onNear,signal,scrollHost=doc.defaultView,preview=false,paginate=false,spreadGuide=false,visibleOnly=false,readingFit=false}){
 const win=doc.defaultView;
 const paged=preview||paginate;
 const mountSpread=paged&&visibleOnly;
 const mobile=win.matchMedia(bookSinglePageQuery);
 const zoomLevels=[100,125,150,175,200];
 const el=(tag,text,cls)=>{
  const node=doc.createElement(tag);
  if(text)node.textContent=text;
  if(cls)node.className=cls;
  return node;
 };
 const button=(text,label,action)=>{
  const node=el('button',text);
  node.type='button';
  node.setAttribute('aria-label',label);
  node.onclick=action;
  return node;
 };
 const footer=el('footer',null,'book-flow-footer');
 const toolbar=el('nav',null,'book-reader-bar book-flow-toolbar');
 toolbar.setAttribute('aria-label',kind+' navigation');
 footer.append(toolbar);
 const chapterLabel=el('p',null,'book-flow-current');
 const chapterSelect=preview?el('select',null,'book-preview-chapters'):null;
 if(chapterSelect){
  chapterSelect.setAttribute('aria-label','Choose chapter');
  for(const section of sections)chapterSelect.add(new win.Option(section.title,section.page));
  chapterSelect.onchange=()=>goTo(Number(chapterSelect.value));
 }
 const navigation=el('div',null,'book-flow-actions');
 const previous=button(paginate?'‹ Previous':'←','Previous page',()=>goTo(groups[groupIndex-1]?.first));
 const next=button(paginate?'Next ›':'→','Next page',()=>goTo(groups[groupIndex+1]?.first));
 const pageLabel=el('span',null,'book-flow-page-count');
 pageLabel.setAttribute('role','status');
 const picker=el('form',null,'book-flow-picker');
 const pageNumber=el('input');
 pageNumber.type='number';
 pageNumber.min=1;
 pageNumber.max=pages.length;
 pageNumber.required=true;
 pageNumber.setAttribute('aria-label','Page number');
 const go=el('button','Go');
 go.type='submit';
 picker.append(pageNumber,go);
 picker.onsubmit=event=>{event.preventDefault();goTo(pageNumber.valueAsNumber);};
 navigation.append(previous,pageLabel,next,picker);
 const tools=el('div',null,'book-flow-actions book-flow-tools');
 const zoomOut=button('−','Zoom out',()=>setZoom(zoomIndex-1));
 const zoomIn=button('+','Zoom in',()=>setZoom(zoomIndex+1));
 const zoom=el('output','100%','book-flow-zoom');
 zoom.setAttribute('aria-label','Zoom level');
 tools.append(zoomOut,zoom,zoomIn);
 if(readingFit){
  const fit=el('select',null,'book-reading-fit');
  fit.setAttribute('aria-label','Fit book pages');
  fit.add(new win.Option('Fit to page','page'));
  fit.add(new win.Option('Fit to width','width'));
  try{fit.value=win.localStorage.getItem('sb-book-reading-fit')==='width'?'width':'page';}catch{}
  host.dataset.readingFit=fit.value;
  fit.onchange=()=>{
   host.dataset.readingFit=fit.value;
   try{win.localStorage.setItem('sb-book-reading-fit',fit.value);}catch{}
   setZoom(0,{scroll:false});
   shownSection?.scroll.scrollTo(0,0);
  };
  tools.prepend(fit);
 }
 let singleOverride;
 if((preview&&!paginate)||spreadGuide){
  const layout=button('One page','Switch reading layout',()=>{
   if(mobile.matches)return;
   singleOverride=host.dataset.singlePage!=='true';
   regroup();
   if(paginate)shownSection.scroll.scrollTo(0,0);
   else restore();
  });
  layout.className='book-preview-view-toggle';
  tools.append(layout);
 }
 toolbar.append(chapterSelect||chapterLabel,navigation,tools);
 const content=el('div',null,'book-flow-content');
 host.classList.add('book-flow');
 if(paginate)host.classList.add('book-paginated');
 if(paged)host.append(footer,content);
 else host.append(content,footer);
 let groups=[],groupIndex=-1,zoomIndex=0,frame=0;
 let shown=[];
 let shownSection;
 let current=Math.min(pages.length,Math.max(1,initialPage));
 const starts=sections.map((entry,index)=>({
  ...entry,end:(sections[index+1]?.page||pages.length+1)-1
 }));

 for(const [index,section] of starts.entries()){
  const chapter=el('section',null,'book-flow-section');
  const heading=el('h2',section.title,'book-flow-chapter-title');
  if(paginate&&index>0&&!readingFit){
   const image=el(section.photo?'img':'span',null,'book-chapter-photo book-chapter-thumbnail');
   if(section.photo){image.src=new URL('./images/student-book-chapter-'+section.photo+'.webp',import.meta.url).href;image.alt='';}
   else image.dataset.photo=String((index-1)%3);
   image.setAttribute('aria-hidden','true');
   heading.prepend(image);
  }
  if(readingFit)heading.classList.add('book-chapter-accessible-title');
  heading.id=idPrefix+'-chapter-'+section.page;
  chapter.setAttribute('aria-labelledby',heading.id);
  const scroll=el('div',null,'book-flow-scroll');
  const pageTools=el('div',null,'book-spread-tools');
  pageTools.hidden=true;
  const sheet=el('div',null,'book-flow-sheet');
  if(!mountSpread)sheet.append(...pages.slice(section.page-1,section.end));
  scroll.append(pageTools,sheet);
  const steps=el('div',null,'book-page-steps');
  if(spreadGuide){steps.setAttribute('role','status');chapter.append(heading,steps,scroll);}
  else chapter.append(heading,scroll);
  if(!mountSpread)content.append(chapter);
  section.heading=heading;
  section.node=chapter;
  section.sheet=sheet;
  section.scroll=scroll;
  section.steps=steps;
  section.pageTools=pageTools;
  if(paged)chapter.hidden=true;
 }
 const toolbarSize=new win.ResizeObserver(()=>{
  if(!footer.offsetHeight)return;
  const height=footer.offsetHeight+'px';
  host.style.setProperty('--book-toolbar-height',height);
  host.closest('.book-shell')?.style.setProperty('--book-footer-height',height);
 });
 toolbarSize.observe(footer);
 const pageToolsSize=new win.ResizeObserver(entries=>{
  for(const {target} of entries){
   target.parentElement.style.setProperty('--book-page-tools-height',target.offsetHeight+'px');
  }
 });
 for(const section of starts)pageToolsSize.observe(section.pageTools);
 const near=onNear&&!paged?new win.IntersectionObserver(records=>{
  for(const {target,isIntersecting} of records)onNear(Number(target.dataset.flowPage),isIntersecting);
 },{rootMargin:'700px 0px'}):null;
 pages.forEach((page,index)=>{
  page.dataset.flowPage=String(index+1);
  if(paged)page.hidden=true;
  near?.observe(page);
 });

 function regroup(){
  const single=mobile.matches||(singleOverride??(paginate&&!spreadGuide));
  const mode=tools.querySelector('.book-preview-view-toggle');
  if(mode){
   mode.hidden=mobile.matches;
   mode.textContent=single?'Two pages':'One page';
   mode.setAttribute('aria-pressed',String(single));
   mode.title=single?'Show two pages side by side':'Show one page at a time';
  }
  groups=starts.flatMap(section=>{
   const size=single?1:2,items=[];
   for(let first=section.page;first<=section.end;first+=size){
    const last=Math.min(first+size-1,section.end);
    items.push({first,last,section,anchor:first===section.page?section.heading:pages[first-1]});
   }
   return items;
  });
  host.dataset.singlePage=String(single);
  activate(groups.findIndex(group=>group.first<=current&&current<=group.last),current);
 }

 function activate(index,page=groups[index].first){
  const {first,last,section}=groups[index];
  const spread=first===last?[first]:[first,last];
  const changed=groupIndex!==index||current!==page||
   (paged&&(shown[0]!==spread[0]||shown[1]!==spread[1]));
  groupIndex=index;
  current=page;
  if(paged){
   if(mountSpread){
    if(shownSection!==section){
     if(shownSection)shownSection.sheet.replaceChildren();
     content.replaceChildren(section.node);
    }
    section.sheet.replaceChildren(...spread.map(number=>pages[number-1]));
   }else if(shownSection&&shownSection!==section)shownSection.node.hidden=true;
   section.node.hidden=false;
   section.sheet.dataset.pageCount=String(spread.length);
   for(const number of shown){
    if(spread.includes(number))continue;
    pages[number-1].hidden=true;
    onNear?.(number,false);
   }
   for(const number of spread){
    if(shown.includes(number))continue;
    pages[number-1].hidden=false;
    onNear?.(number,true);
   }
   shown=spread;
   shownSection=section;
   updateSteps();
   updatePageTools();
  }
  chapterLabel.textContent=section.title;
  if(chapterSelect)chapterSelect.value=section.page;
  if(doc.activeElement!==pageNumber)pageNumber.value=page;
  pageLabel.textContent=(first===last?'Page '+first:'Pages '+first+'–'+last)+' of '+pages.length;
  previous.disabled=index===0;
  next.disabled=index===groups.length-1;
  if(changed)onChange?.(page,spread);
 }

 function updateSteps(){
  if(!spreadGuide||!shownSection)return;
  const words=shown.map((number,index)=>{
   const {bookStep,editionPage}=pages[number-1].dataset;
   if(!bookStep)return null;
   const side=shown.length>1?(index===0?'Left · ':'Right · '):'';
   const word=el('span',side||null);
   if(editionPage==='game'||bookStep.startsWith('Game time')){
    word.append(el('span','Game time','book-game-bookmark'));
    word.append(' · Optional enrichment');
   }
   else word.append(bookStep);
   return word;
  }).filter(Boolean);
  const text=words.map(node=>node.textContent).join('|');
  if(shownSection.steps.dataset.steps===text)return;
  shownSection.steps.dataset.steps=text;
  shownSection.steps.replaceChildren(...(words.length?[el('strong','Now'),...words]:[]));
 }
 function updatePageTools(){
  if(!shownSection)return;
  const hub=shownSection.pageTools;
  const slots=shown.map(number=>{
   const page=pages[number-1];
   return {kind:page.dataset.pdfPageKind, audio:page.bookPageAudio};
  });
  hub.hidden=!slots.some(slot=>slot.kind||slot.audio);
  if(hub.hidden){hub.replaceChildren();return;}
  hub.dataset.pageCount=String(slots.length);
  if(hub.children.length!==slots.length)hub.replaceChildren(...slots.map(()=>el('div',null,'book-page-tool-slot')));
  slots.forEach(({kind,audio},index)=>{
   const slot=hub.children[index];
   if(slot.querySelector('.book-accent-control,.book-recorded-listening')&&!slot.contains(audio||null))slot.replaceChildren();
   let sign=slot.querySelector('.book-page-corner');
   if(kind&&!sign){sign=el('span',kind,'book-page-corner');slot.append(sign);}
   if(sign&&kind){sign.textContent=kind;sign.dataset.kind=kind;}
   else sign?.remove();
   if(audio&&!slot.contains(audio))slot.prepend(audio);
  });
 }
 content.addEventListener('bookpageaudio',updatePageTools,{signal});
 content.addEventListener('bookpagestep',()=>{updateSteps();updatePageTools();},{signal});

 function goTo(page){
  if(!Number.isInteger(page)||page<1||page>pages.length)return;
  const index=groups.findIndex(group=>group.first<=page&&page<=group.last);
  activate(index,page);
  if(paginate){
   shownSection.scroll.scrollTo(0,0);
   return;
  }
  const target=preview?groups[index].section.heading:groups[index].anchor;
  target.scrollIntoView({block:'start',inline:'nearest'});
 }

 function setZoom(index,{scroll=true}={}){
  if(index<0||index>=zoomLevels.length)return;
  zoomIndex=index;
  const percent=zoomLevels[index];
  zoom.textContent=percent+'%';
  zoomOut.disabled=index===0;
  zoomIn.disabled=index===zoomLevels.length-1;
  host.style.setProperty('--book-zoom',String(percent/100));
  if(scroll&&!paginate)goTo(current);
 }

 function measure(){
  frame=0;
  if(!host.getClientRects().length)return;
  const headerHeight=parseFloat(win.getComputedStyle(host).getPropertyValue('--book-header-height'))||0;
  const boundary=headerHeight+30+(scrollHost===win?0:scrollHost.getBoundingClientRect().top);
  let lo=0,hi=groups.length-1;
  while(lo<hi){
   const mid=Math.ceil((lo+hi)/2);
   if(groups[mid].anchor.getBoundingClientRect().top<=boundary)lo=mid;
   else hi=mid-1;
  }
  if(lo!==groupIndex)activate(lo);
 }
 function watch(){
  if(!frame)frame=win.requestAnimationFrame(measure);
 }
 function restore(){
  if(paginate||!host.getClientRects().length)return;
  if(current===1)scrollHost.scrollTo(0,0);
  else goTo(current);
 }
 if(!paged)scrollHost.addEventListener('scroll',watch,{signal,passive:true});
 if(!paginate||spreadGuide)mobile.addEventListener('change',()=>{regroup();restore();},{signal});
 signal.addEventListener('abort',()=>{near?.disconnect();toolbarSize.disconnect();pageToolsSize.disconnect();win.cancelAnimationFrame(frame);},{once:true});
 regroup();
 setZoom(0,{scroll:false});
 return {goTo,restore};
}
