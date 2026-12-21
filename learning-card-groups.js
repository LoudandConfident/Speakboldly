const groups = [
 {id:'daily',label:'Today’s practice',cards:[
  ['mission','Daily Challenge','A fresh English activity every day.','Try today’s challenge','daily']
 ]},
 {id:'enrolled',label:'For enrolled clients',cards:[
  ['material','SB Student Zone','Open your Student Book and listen to your chapter audio.','Open my level','books'],
  ['exercises','Practice sheets','Review what you learned with worksheets for your course.','Open practice sheets','sheets']
 ]},
 {id:'practice',label:'Quick practice',cards:[
  ['tongue-twisters','Tongue Twister Pop!','Warm up with today’s line in an American or British accent.','Try today’s twister'],
  ['studio','SB Studio','Practise pronunciation, try a roleplay, or retell a story.','Open Studio','studio'],
  ['monthly','Culture Corner','Try a Friends scene, a novel, or a listening activity.','Explore Culture Corner','culture']
 ]},
 {id:'class',label:'Class & exams',cards:[
  ['contact','Ask your coach','Get help with a lesson or an activity.','Ask a question','coach'],
  ['calendar','Session Calendar','Find a slot and request a session.','Find a time'],
  ['exams','Put it to the test','Open your end-of-level written exam.','Open exams','exam']
 ]}
];

export function initializeLearningCardGroups(doc){
 const grid=doc.querySelector('#portal-content .learning-space-destinations');
 if(!grid||grid.dataset.dashboardLayout)return;
 grid.dataset.dashboardLayout='';
 const element=(tag,className,label)=>{
  const node=doc.createElement(tag);
  node.className=className;
  if(label)node.textContent=label;
  return node;
 };
 for(const {id,label,cards} of groups){
  const section=element('section','hub-card-group');
  section.dataset.cardGroup=id;
  section.setAttribute('aria-label',label);
  if(id!=='daily')section.append(element('h4','hub-card-group-title',label));
  const list=element('div','hub-card-group-list');
  section.append(list);
  for(const [key,title,description,action,art] of cards){
   const card=grid.querySelector('#portal-tab-'+key);
   if(!card)continue;
   const titleElement=card.querySelector('.learning-space-card-title');
   const descriptionElement=card.querySelector('.learning-space-card-description');
   titleElement.textContent=title;
   descriptionElement.textContent=description;
   descriptionElement.hidden=false;
   card.setAttribute('aria-label',id==='enrolled'?title+' · Enrolled clients · Locked':title);
   const copy=element('span','hub-card-copy');
   if(key==='mission')copy.append(element('span','hub-card-kicker','Today’s practice'));
   copy.append(titleElement,descriptionElement,element('span','hub-card-action',action));
   const glyph=card.querySelector('[data-card-glyph]');
   if(art){
    const illustration=element('span','hub-card-art');
    illustration.dataset.dashboardArt=art;
    illustration.setAttribute('aria-hidden','true');
    glyph?.remove();
    card.prepend(illustration);
   }
   card.querySelector('.student-zone-enrolled-badge')?.remove();
   if(id==='enrolled')card.classList.add('is-enrolled-locked');
   card.append(copy);
   list.append(card);
  }
  if(id==='daily'){
   const guide=element('aside','hub-dashboard-guide');
   guide.append(element('h4','hub-card-group-title','What’s inside?'),
    element('p','', 'Catch up with your Student Book and practice sheets. Warm up with a tongue twister or try a Studio roleplay. Check the calendar or open your exam when your coach says you’re ready.'));
   section.append(guide);
  }
  grid.append(section);
 }
}

if(typeof document!=='undefined')initializeLearningCardGroups(document);
