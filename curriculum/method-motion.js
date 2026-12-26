export function animateWordMove(block,previous,reduced){
 if(reduced||!previous)return null;
 const now=block.getBoundingClientRect();
 const x=previous.left-now.left,y=previous.top-now.top;
 if(!x&&!y)return null;
 return block.animate([{transform:`translate(${x}px,${y}px)`},{transform:'translate(0,0)'}],
  {duration:460,easing:'cubic-bezier(.2,.8,.25,1)'});
}

export function dialoguePlayer(doc,{el,button,dialogue}){
 const stage=el('div',null,'method-greeting');
 const caption=el('p',null,'method-greeting-caption');
 caption.setAttribute('role','status');
 const count=el('span',null,'method-greeting-count');
 const controls=el('div',null,'method-greeting-controls');
 const previous=button('Previous line',()=>show(active-1));
 const next=button('Next line',()=>show((active+1)%dialogue.length));
 const reduced=doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)');
 let active=0,motion=null;
 function stop(){motion?.cancel();motion=null;}
 function show(index){
  stop();
  active=index;
  const line=dialogue[index];
  const colon=line.indexOf(':');
  if(colon<0)caption.textContent=line;
  else caption.replaceChildren(el('strong',line.slice(0,colon+1)),doc.createTextNode(line.slice(colon+1)));
  count.textContent=(index+1)+' / '+dialogue.length;
  previous.disabled=index===0;
  next.textContent=index===dialogue.length-1?'Replay dialogue':'Next line';
  if(index>0&&!reduced.matches){
   motion=caption.animate([{opacity:.5,translate:'0 3px'},{opacity:1,translate:'0 0'}],{duration:240,easing:'ease-out'});
  }
 }
 controls.append(previous,count,next);
 stage.append(caption,controls);
 show(0);
 return {stage,stop};
}

export function badgeCorrection(doc,{el,button,before,after}){
 const row=el('div',null,'method-badge-correction');
 const badge=el('strong',before);
 badge.setAttribute('role','status');
 const reduced=doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)');
 let corrected=false,flip=null;
 const control=button('Correct the badge',()=>{
  corrected=!corrected;
  badge.textContent=corrected?after:before;
  badge.dataset.corrected=String(corrected);
  control.textContent=corrected?'Reset the badge':'Correct the badge';
  flip?.cancel();
  if(!reduced.matches)flip=badge.animate(
   [{transform:'perspective(220px) rotateX(-60deg)',opacity:.5},{transform:'perspective(220px) rotateX(0deg)',opacity:1}],
   {duration:380,easing:'ease-out'});
 });
 row.append(badge,control);
 return {row,stop(){flip?.cancel();flip=null;}};
}
