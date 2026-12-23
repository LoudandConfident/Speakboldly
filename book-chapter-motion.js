// Drawn from shapes and text at runtime. Each scene plays once on entry.
const themes = [
 ['contacts', /contact|introduction|meeting new people|follow.up|small talk/i],
 ['lunch', /lunch|restaurant|meal|dining|cook|food|café/i],
 ['deal', /bargain|negotiat|agreements?|trade.off|shared resources|deal/i],
 ['budget', /money|budget|bank|spend|invest|consumption|value/i],
 ['travel', /travel|vacation|journey|holiday|weekend away|itinerary|getting around/i],
 ['tasks', /errand|chores|repair|service|technical|product|responsib/i],
 ['home', /neighbou?r|flat|housing|commut|living|home|city|belonging/i],
 ['work', /work|career|job|employment|interview|profession/i],
 ['news', /news|report|headline|evidence|research|source|media|claim/i],
 ['health', /health|safety|habit|wellbeing|fitness|break/i],
 ['review', /review|revision|summary|portfolio/i],
];
const palettes = {
 ink:'#213d34', mid:'#477667', paper:'#fffdf5', wash:'#dcece2', gold:'#f3cd80',
 red:'#ad6255', violet:'#615081', lilac:'#eee7f6', line:'#9ebfae',
};
const sceneText = {
 contacts:'A follow-up appointment moves to a time both contacts can make.',
 lunch:'Two cafés offer different times, prices and noise levels.',
 deal:'A price and two conditions become one agreed offer.',
 budget:'A budget is divided between money set aside and a course deposit.',
 travel:'The plan switches from an outdoor walk to the museum when rain arrives.',
 review:'A team confirms the time, place and next step in sequence.',
 tasks:'Errands are put in order according to opening and closing times.',
 home:'A shorter journey and a quieter flat are compared.',
 work:'A start date is compared with an existing commitment before a job offer is accepted.',
 news:'A claim is checked with a named source before it is reported.',
 health:'A busy week gains a break and one task moves to a colleague.',
 brief:'Three parts of an update are organised into a message the listener can act on.',
};

export function chapterMotionTheme(title) {
 return themes.find(([,pattern])=>pattern.test(title))?.[0]||'brief';
}

export function mountChapterMotion(canvas, theme, signal, conversation, speakers) {
 const win=canvas.ownerDocument.defaultView;
 const context=canvas.getContext('2d');
 const W=720,H=290;
 canvas.width=W*2;
 canvas.height=H*2;
 canvas.setAttribute('role','img');
 const caption=conversation?.map(([speaker,line])=>speaker+'. '+line).join(' ');
 canvas.setAttribute('aria-label','Two animated conversation partners. '+(caption||sceneText[theme]||sceneText.brief));
 if (!context || signal?.aborted) return ()=>{};
 context.scale(2,2);
 const {ink,mid,paper,wash,gold,red,violet,lilac,line}=palettes;
 const cast=theme==='travel'?['#9d614b','#e4b490','#bd775c','#527563']:
  theme==='home'?['#da9e7b','#8a583e','#58648f','#8c744f']:
  theme==='news'?['#d7a27e','#794e3f','#62869c','#af7a62']:
  ['#b27655','#5a3227','#ba745b','#446773'];
 const round=(x,y,w,h,r)=>{context.beginPath();context.roundRect(x,y,w,h,r);};
 function box(x,y,w,h,fill=paper,stroke=line,r=12) {
  round(x,y,w,h,r);context.fillStyle=fill;context.fill();
  if(stroke){context.strokeStyle=stroke;context.lineWidth=2;context.stroke();}
 }
 function text(value,x,y,{size=23,color=ink,weight=600,align='left'}={}) {
  context.font=weight+' '+size+'px Rubik, system-ui, sans-serif';
  context.fillStyle=color;context.textAlign=align;context.fillText(value,x,y);
 }
 function path(points,color=mid,{width=4,dashed=false}={}) {
  context.beginPath();context.moveTo(...points[0]);for(const point of points.slice(1))context.lineTo(...point);
  context.setLineDash(dashed?[8,7]:[]);context.lineCap='round';context.lineJoin='round';
  context.strokeStyle=color;context.lineWidth=width;context.stroke();context.setLineDash([]);
 }
 function dot(x,y,r,color) {
  context.beginPath();context.arc(x,y,r,0,2*Math.PI);context.fillStyle=color;context.fill();
 }
 function panel(x,y,w,head,detail,fill=paper) {
  box(x,y,w,74,fill);
  text(head,x+15,y+29,{size:22});text(detail,x+15,y+54,{size:16,weight:450});
 }
 function tag(x,y,label,fill=gold,w=175) {
  box(x,y,w,42,fill,null,9);text(label,x+w/2,y+28,{size:19,align:'center'});
 }
 function connector(x,y,s,pct) {
  const end=x+(s-x)*pct;
  path([[x,y],[s,y]],line,{width:3,dashed:true});
  path([[x,y],[end,y]],mid);
  dot(end,y,7,mid);
 }
 const gap=i=>55+225*i;
 function sequence(items,pct) {
  items.forEach(([head,detail],i)=>{
   const phase=Math.min(1,Math.max(0,pct*3-i));
   panel(gap(i),103,164,head,detail,phase>.6?wash:paper);
   if(i<2)connector(gap(i)+170,141,gap(i+1)-8,phase);
  });
 }
 function person(x,y,skin,shirt,mirror,longHair,gesture) {
  context.save();
  context.translate(x,y);
  if(mirror)context.scale(-1,1);
  const hair=longHair?'#3e302c':'#342c28';
  if(longHair)box(-23,-47,37,49,hair,null,13);
  box(-30,0,60,49,shirt,null,19);
  box(-7,-12,14,21,skin,null,4);
  dot(0,-28,18,skin);
  context.beginPath();
  context.ellipse(-1,-38,19,11,-.3,Math.PI,2*Math.PI);
  context.lineTo(17,-31);context.quadraticCurveTo(0,-40,-18,-25);
  context.closePath();context.fillStyle=hair;context.fill();
  dot(3,-28,1.6,'#2f2a2a');dot(13,-28,1.45,'#2f2a2a');
  path([[6,-21],[11,-21]],ink,{width:1.6});
  path([[12,16],[26,25],[44,15-gesture]],shirt,{width:10});
  dot(45,14-gesture,6,skin);
  context.restore();
 }
 const features=[
  ['#a05e43','#a8543d',true],['#8d522f','#346a73',false],
  ['#c28861','#555075',true],['#e3ae89','#546b43',false],
  ['#684038','#834b6b',true],['#cb947b','#395d7e',false],
  ['#996946','#78653d',false],['#e2b48d','#4f576b',true]
 ];
 const appearance=name=>{
  const seed=Array.from(name).reduce((sum,letter)=>Math.imul(sum,31)+letter.codePointAt(0),0)>>>0;
  const mixed=(seed^(seed>>>8)^(seed>>>16))>>>0;
  return features[mixed%features.length];
 };
 function drawPeople(pct) {
  const [left,right,a,b]=cast,bounce=Math.sin(pct*Math.PI);
  const first=speakers?.[0]?appearance(speakers[0]):[left,a,true];
  const second=speakers?.[1]?appearance(speakers[1]):[right,b,false];
  box(553,20,149,250,'#f9f4e8',null,18);
  path([[566,230],[686,230]],'#cfbfa9',{width:2});
  person(587,158-bounce*3,first[0],first[1],false,first[2],12*bounce);
  person(666,178+bounce*3,second[0],second[1],true,second[2],9*bounce);
  if(pct>.06){
   box(568,65,54,25,paper,line,10);
   [582,595,608].forEach(x=>dot(x,77,2.8,mid));
   path([[580,90],[579,99],[592,91]],line,{width:2});
  }
  if(pct>.36){
   box(634,92,53,26,wash,line,10);
   path([[648,104],[654,109],[666,99]],mid,{width:3});
   path([[672,118],[675,126],[662,118]],line,{width:2});
  }
 }
 function conversationLine(pair,index,pct) {
  const [speaker,line]=pair,x=index?76:53,y=index?148:42;
  const alpha=index?Math.min(1,Math.max(0,(pct-.24)*2)):Math.min(1,pct*3+.2);
  context.save();
  context.globalAlpha=alpha;
  box(x,y,438,96,index?lilac:paper,line?'#c1d1c4':null,14);
  text(speaker,x+16,y+26,{size:17,weight:750,color:violet});
  context.font='500 18px Rubik, system-ui, sans-serif';
  const rows=[];
  let row='';
  for(const word of line.split(/\s+/)){
   const proposed=(row+' '+word).trim();
   if(row&&context.measureText(proposed).width>406){rows.push(row);row=word;}
   else row=proposed;
  }
  if(row)rows.push(row);
  rows.slice(0,2).forEach((value,i)=>{
   const visible=i===1&&rows.length>2?value.replace(/\s+\S*$/,'')+'…':value;
   text(visible,x+16,y+53+24*i,{size:18,weight:500});
  });
  context.restore();
 }
 function draw(pct) {
  context.clearRect(0,0,W,H);
  box(0,0,W,H,'#e7f0e8',null,20);
  for(let i=0;i<8;i++)path([[25+96*i,22],[5+96*i,267]],'#d4e5d9',{width:1});
  if(conversation?.length){
   conversation.slice(0,2).forEach((pair,i)=>conversationLine(pair,i,pct));
   drawPeople(pct);
   return;
  }
  context.save();
  context.translate(7,18);
  context.scale(.75,.87);
  switch(theme) {
   case 'contacts':
    panel(55,52,239,'Nadia','Free after 4:00');
    panel(426,52,239,'Leo','Sound check until 4:15');
    connector(306,90,415,pct);
    path([[159,197],[569,197]],mid,{width:3});
    ['4:00','4:15','4:30','4:45'].forEach((t,i)=>{const x=159+i*136;dot(x,197,5,mid);text(t,x,229,{align:'center',size:19});});
    dot(159+272*pct,197,12,violet);
    tag(268,244,'Meet at 4:30',gold,184);
    break;
   case 'lunch':
    panel(53,55,264,'Olive Street','Quick service · Busier');
    panel(403,55,264,'The Courtyard','Quiet · Further away',wash);
    path([[122,189],[602,189]],line);
    box(330,161,13,55,mid,null,4);
    dot(330+(190*pct),189,12,violet);
    tag(220,224,'Choose for your guest',gold,279);
    break;
   case 'deal':
    panel(53,53,247,'Room hire','1,200 EGP');
    panel(420,53,247,'Extra hour','200 EGP');
    connector(311,90,409,pct);
    tag(52+165*pct,183,'Bring a projector',lilac,210);
    tag(419-165*pct,228,'Finish by 1:00',gold,210);
    break;
   case 'budget':
    text('6,000 EGP available',58,64,{size:34,weight:750});
    box(58,108,604,55,paper,line);
    box(59,109,Math.max(3,320*pct),53,wash,null,9);
    box(379,109,Math.max(3,112*pct),53,gold,null,9);
    text('Keep money aside',60,203,{size:21});
    text('Course deposit',410,203,{size:21});
    text('Decide what you can spend today.',59,246,{size:18,weight:450});
    break;
   case 'travel':
    panel(49,37,182,'Train','8:20 departure');
    panel(265,37,186,'Coast','11:00 walk');
    panel(485,156,188,'Museum','12:00 backup',lilac);
    connector(237,74,255,1);
    path([[363,117],[363,194],[475,194]],violet,{dashed:true});
    dot(pct<.5?363:363+(pct-.5)*224,pct<.5?117+pct*154:194,8,violet);
    tag(47,203,'If it rains…',gold,170);
    break;
   case 'tasks':
    sequence([['Drop off','Poster file · 2:00'],['Pick up','Posters · 3:30'],['Collect','Repair · 4:45']],pct);
    text('Put the errands in an order that works.',360,223,{size:20,align:'center'});
    break;
   case 'home':
    panel(50,48,281,'Tram flat','5 min to the stop');
    panel(389,48,281,'Garden flat','Quieter · 25 min walk',wash);
    path([[92,190],[312,190]],mid,{width:8});
    path([[409,190],[647,190]],violet,{width:8,dashed:true});
    dot(100+188*pct,190,11,mid);dot(412+221*pct,190,11,violet);
    tag(247,230,'What matters most?',gold,233);
    break;
   case 'work':
    sequence([['Before','Commitment made'],['Now','New offer arrives'],['Next','Confirm the terms']],pct);
    text('Ask which dates can change.',360,225,{size:20,align:'center'});
    break;
   case 'news':
    sequence([['Claim','Someone posted it'],['Check','Who confirmed it?'],['Report','Say what is known']],pct);
    path([[438,202],[448,211],[470,190]],mid,{width:5});
    text('Name your source.',482,210,{size:21});
    break;
   case 'health':
    ['Tue','Wed','Thu','Fri'].forEach((t,i)=>{
     const x=88+142*i;box(x,58,120,137,paper);
     text(t,x+60,93,{align:'center'});
     box(x+18,114,84,26,i===0||i===2?wash:lilac,null,6);
     box(x+18,150,84,i===0?24*pct:24,i===0?gold:line,null,6);
    });
    tag(219,223,'Make room for a break',gold,282);
    break;
   case 'review':
    sequence([['Time','When will it start?'],['Place','Where do we meet?'],['Next step','Who will do what?']],pct);
    text('Say the plan back in your own words.',360,223,{size:20,align:'center'});
    break;
   default:
    sequence([['Situation','What happened?'],['Detail','What did you hear?'],['Response','What will you say?']],pct);
    text('Give the listener one clear next step.',360,223,{size:20,align:'center'});
  }
  context.restore();
  drawPeople(pct);
 }
 let frame=0;
 const play=()=>{
  win.cancelAnimationFrame(frame);
  if(win.matchMedia('print, (prefers-reduced-motion: reduce)').matches){draw(1);return;}
  const start=win.performance.now();
  const update=now=>{
   const progress=Math.min(1,(now-start)/2000);
   draw(1-(1-progress)**2);
   if(progress<1)frame=win.requestAnimationFrame(update);
  };
  frame=win.requestAnimationFrame(update);
 };
 draw(1);
 win.addEventListener('beforeprint',()=>{
  win.cancelAnimationFrame(frame);
  draw(1);
 },{signal});
 const seen=new win.IntersectionObserver(entries=>{
  if(entries.some(entry=>entry.isIntersecting)){seen.disconnect();play();}
 },{threshold:.35});
 seen.observe(canvas);
 signal?.addEventListener('abort',()=>{
  seen.disconnect();
  win.cancelAnimationFrame(frame);
 },{once:true});
 return play;
}
