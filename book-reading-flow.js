export const bookSinglePageQuery='(orientation: portrait) and (max-width: 899px), (pointer: coarse) and (max-height: 600px)';

export function createBookFlow(doc,host,{pages,sections,initialPage=1,bookmarkKey,kind,onChange,onNear,signal}){
 const win=doc.defaultView;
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
 const toolbar=el('nav',null,'book-reader-bar book-flow-toolbar');
 toolbar.setAttribute('aria-label',kind+' navigation');
 const chapterLabel=el('p',null,'book-flow-current');
 const navigation=el('div',null,'book-flow-actions');
 const previous=button('←','Previous page',()=>goTo(groups[groupIndex-1]?.first));
 const next=button('→','Next page',()=>goTo(groups[groupIndex+1]?.first));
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
 const mark=button('Bookmark','Bookmark this page',saveBookmark);
 mark.setAttribute('aria-pressed','false');
 const saved=button('Saved page','Go to bookmarked page',()=>goTo(bookmarked));
 const message=el('p',null,'book-flow-message');
 message.setAttribute('role','status');
 tools.append(zoomOut,zoom,zoomIn,mark,saved);
 toolbar.append(chapterLabel,navigation,tools,message);
 const content=el('div',null,'book-flow-content');
 host.classList.add('book-flow');
 host.append(toolbar,content);
 let groups=[],groupIndex=-1,zoomIndex=0,frame=0;
 let current=Math.min(pages.length,Math.max(1,initialPage)),bookmarked;
 try{bookmarked=Number(win.localStorage.getItem(bookmarkKey));}catch{}
 if(!Number.isInteger(bookmarked)||bookmarked<1||bookmarked>pages.length)bookmarked=null;
 const starts=sections.map((entry,index)=>({
  ...entry,end:(sections[index+1]?.page||pages.length+1)-1
 }));

 for(const section of starts){
  const chapter=el('section',null,'book-flow-section');
  const heading=el('h2',section.title,'book-flow-chapter-title');
  heading.id=kind.toLowerCase().replace(/ /g,'-')+'-chapter-'+section.page;
  chapter.setAttribute('aria-labelledby',heading.id);
  const scroll=el('div',null,'book-flow-scroll');
  const sheet=el('div',null,'book-flow-sheet');
  sheet.append(...pages.slice(section.page-1,section.end));
  scroll.append(sheet);
  chapter.append(heading,scroll);
  content.append(chapter);
  section.heading=heading;
 }
 const toolbarSize=new win.ResizeObserver(()=>{
  if(toolbar.offsetHeight)host.style.setProperty('--book-toolbar-height',(toolbar.offsetHeight+8)+'px');
 });
 toolbarSize.observe(toolbar);
 const near=onNear?new win.IntersectionObserver(records=>{
  for(const {target,isIntersecting} of records)onNear(Number(target.dataset.flowPage),isIntersecting);
 },{rootMargin:'700px 0px'}):null;
 pages.forEach((page,index)=>{
  page.dataset.flowPage=String(index+1);
  near?.observe(page);
 });

 function regroup(){
  groups=starts.flatMap(section=>{
   const size=mobile.matches?1:2,items=[];
   for(let first=section.page;first<=section.end;first+=size){
    const last=Math.min(first+size-1,section.end);
    items.push({first,last,section,anchor:first===section.page?section.heading:pages[first-1]});
   }
   return items;
  });
  host.dataset.singlePage=String(mobile.matches);
  activate(groups.findIndex(group=>group.first<=current&&current<=group.last),current);
 }

 function syncBookmark(){
  mark.setAttribute('aria-pressed',String(bookmarked===current));
  mark.setAttribute('aria-label',bookmarked===current?'Remove bookmark':'Bookmark this page');
  mark.textContent=bookmarked===current?'Bookmarked':'Bookmark';
  saved.hidden=bookmarked===null;
  if(bookmarked!==null)saved.textContent='Saved page '+bookmarked;
 }

 function activate(index,page=groups[index].first){
  const changed=groupIndex!==index||current!==page;
  groupIndex=index;
  current=page;
  const {first,last,section}=groups[index];
  chapterLabel.textContent=section.title;
  if(doc.activeElement!==pageNumber)pageNumber.value=page;
  pageLabel.textContent=(first===last?'Page '+first:'Pages '+first+'–'+last)+' of '+pages.length;
  previous.disabled=index===0;
  next.disabled=index===groups.length-1;
  syncBookmark();
  if(changed)onChange?.(page,first===last?[first]:[first,last]);
 }

 function goTo(page){
  if(!Number.isInteger(page)||page<1||page>pages.length)return;
  const index=groups.findIndex(group=>group.first<=page&&page<=group.last);
  activate(index,page);
  groups[index].anchor.scrollIntoView({block:'start',inline:'nearest'});
 }

 function saveBookmark(){
  const removing=bookmarked===current;
  bookmarked=removing?null:current;
  try{
   if(removing)win.localStorage.removeItem(bookmarkKey);
   else win.localStorage.setItem(bookmarkKey,String(current));
  }catch{}
  syncBookmark();
  message.textContent=removing?'Bookmark removed.':'Page '+current+' bookmarked.';
 }

 function setZoom(index,{scroll=true}={}){
  if(index<0||index>=zoomLevels.length)return;
  zoomIndex=index;
  const percent=zoomLevels[index];
  zoom.textContent=percent+'%';
  zoomOut.disabled=index===0;
  zoomIn.disabled=index===zoomLevels.length-1;
  host.style.setProperty('--book-zoom',String(percent/100));
  if(scroll)goTo(current);
 }

 function measure(){
  frame=0;
  if(!host.getClientRects().length)return;
  const boundary=toolbar.getBoundingClientRect().bottom+26;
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
  if(!host.getClientRects().length)return;
  if(current===1)win.scrollTo(0,0);
  else goTo(current);
 }
 win.addEventListener('scroll',watch,{signal,passive:true});
 mobile.addEventListener('change',()=>{regroup();restore();},{signal});
 signal.addEventListener('abort',()=>{near?.disconnect();toolbarSize.disconnect();win.cancelAnimationFrame(frame);},{once:true});
 regroup();
 setZoom(0,{scroll:false});
 return {goTo,restore};
}
