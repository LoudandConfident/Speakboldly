export function animateWordMove(block,previous,reduced){
 if(reduced||!previous)return null;
 const now=block.getBoundingClientRect();
 const x=previous.left-now.left,y=previous.top-now.top;
 if(!x&&!y)return null;
 return block.animate([{transform:`translate(${x}px,${y}px)`},{transform:'translate(0,0)'}],
  {duration:460,easing:'cubic-bezier(.2,.8,.25,1)'});
}

export function greetingScene(doc,{el,button,cards,dialogue}){
 const stage=el('div',null,'method-greeting');
 const illustration=el('div',null,'method-greeting-art');
 illustration.setAttribute('aria-hidden','true');
 const desk=el('div','SIGN IN','method-greeting-desk');
 const names=(cards||[]).map(([title])=>title.split(' · ')[0]);
 const actors=names.map(name=>{
  const actor=el('div',null,'method-greeting-actor');
  const portrait=el('span',null,'method-greeting-portrait');
  portrait.append(el('i',null,'method-greeting-hair'),el('i',null,'method-greeting-face'));
  const jacket=el('span',null,'method-greeting-jacket');
  jacket.append(el('i',null,'method-greeting-hand'));
  actor.append(jacket,portrait,el('b',name));
  return actor;
 });
 if(actors.length===2){
  illustration.append(actors[0],desk,actors[1]);
  stage.append(illustration);
 }
 const caption=el('p',null,'method-greeting-caption');
 caption.setAttribute('role','status');
 const count=el('span',null,'method-greeting-count');
 const controls=el('div',null,'method-greeting-controls');
 const previous=button('Previous line',()=>show(active-1));
 const next=button('Next line',()=>show((active+1)%dialogue.length));
 let active=0,gesture=null;
 const reduced=doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)');
 function stop(){gesture?.cancel();gesture=null;}
 function show(index){
  stop();
  active=index;
  const line=dialogue[index];
  const speaker=actors.findIndex((_,i)=>line.startsWith(names[i]+':'));
  for(const [i,actor] of actors.entries())actor.dataset.speaking=String(i===speaker);
  caption.dataset.speaker=String(speaker);
  caption.textContent=line;
  count.textContent=(index+1)+' / '+dialogue.length;
  previous.disabled=index===0;
  next.textContent=index===dialogue.length-1?'Replay dialogue':'Next line';
  if(index>0&&speaker>=0&&!reduced.matches){
   gesture=actors[speaker].querySelector('.method-greeting-hand').animate(
    [{rotate:'0deg'},{rotate:'-24deg',offset:.3},{rotate:'8deg',offset:.62},{rotate:'-13deg',offset:.82},{rotate:'0deg'}],
    {duration:650,easing:'ease-in-out'});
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
