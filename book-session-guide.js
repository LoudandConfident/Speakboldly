import {learningHubRoute} from './learning-hub-routes.js';

export function createBookSessionGuide(doc, host, {signal, load, currentChapter, stopAudio}) {
 const win=doc.defaultView;
 const el=(tag,value)=>{
  const node=doc.createElement(tag);
  if(value)node.textContent=value;
  return node;
 };
 const dialog=el('dialog');
 dialog.className='book-tool-dialog book-session-guide';
 const title=el('h2','Session guide');
 title.id='book-session-guide-title';
 dialog.setAttribute('aria-labelledby',title.id);
 const close=el('button','Close');
 close.type='button';
 close.className='book-tool-close';
 close.onclick=()=>dialog.close();
 const header=el('div');
 header.className='book-tool-header';
 header.append(title,close);
 const chapter=el('select'),label=el('label','Choose a session');
 chapter.hidden=true;
 label.hidden=true;
 label.append(chapter);
 const status=el('p');
 status.setAttribute('role','status');
 const body=el('div');
 body.className='book-session-guide-plan';
 dialog.append(header,label,status,body);
 host.append(dialog);
 let guide, trigger, request=0;
 function text(label,value) {
  const line=el('p');
  line.append(el('strong',label+' '),doc.createTextNode(value));
  return line;
 }
 function link(label,url){
  const a=el('a',label);
  a.href=url;a.target='_blank';a.rel='noopener noreferrer';
  return a;
 }
 function render(){
  const session=guide?.sessions[Number(chapter.value)-1];
  if(!session)return;
  const path=learningHubRoute('studio').path+'?room='+session.studioRoom;
  const practice=text('',session.practice.replace('In Practice Zone, choose','Choose',1));
  practice.prepend(link('Practice Zone',learningHubRoute('exercises').path),' · ');
  const studio=text('',session.studio);
  studio.prepend(link(session.studioTitle,path),' · ');
  body.replaceChildren(
   el('p','Student Book pp. '+session.studentPages+' · Activity Book pp. '+session.activityPages),
   el('h3',session.title),
   el('p','60–75-minute session · 5 min warm-up · 10 min model · 10 min listening · 15 min main task · 15 min independent practice · 5 min feedback · Up to 15 min for a second attempt or feedback'),
   text('Start',session.opening),text('Model',session.model),text('Listen for',session.listening),
   text('Main task',session.task),text('If it feels difficult',session.support),text('Try a different topic',session.swap),
   text('Independent attempt',session.transfer),text('Check',session.check),
   el('h3','Keep practising'),practice,studio,
   text('Ready for the next level?',guide.exit)
  );
 }
 chapter.onchange=render;
 dialog.addEventListener('close',()=>{
  request++;
  trigger?.focus({preventScroll:true});
 });
 signal.addEventListener('abort',()=>{request++;dialog.remove();},{once:true});
 return async function open(button){
  stopAudio();
  trigger=button;
  const stamp=++request;
  const selected=()=>!signal.aborted&&stamp===request&&dialog.open;
  if(!dialog.open)dialog.showModal();
  close.focus();
  if(!guide){
   status.textContent='Loading the session guide…';
   try{
    const result=await load(selected);
    if(!result||!selected())return;
    guide=result;
    title.textContent='Session guide · Level '+guide.level;
    chapter.replaceChildren(...guide.sessions.map(s=>new win.Option(s.number+' · '+s.title,s.number)));
    chapter.hidden=label.hidden=false;
    status.textContent='';
   }catch{
    if(selected())status.textContent='The session guide could not load. Close it and try again.';
    return;
   }
  }
  chapter.value=String(Math.max(1,Math.min(guide.sessions.length,currentChapter())));
  render();
 };
}
