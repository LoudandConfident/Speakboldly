const enrolledTabs=new Set(['material','exercises']);
const footerTabs=new Set(['calendar','contact']);
const coachArt='<rect x="9" y="10" width="31" height="51" rx="5" fill="#faf9f4"/><path d="M19 15h11m-8 40h5"/><path d="M32 12h34v29H52L42 50v-9H32Z" fill="#d5ed98"/><path d="M44 22c0-6 11-7 11 0 0 5-6 4-6 9m0 5h.1" stroke-width="2.3"/>';

export function initializeLearningCardGroups(doc){
 const grid=doc.querySelector('#portal-content .learning-space-destinations');if(!grid||grid.dataset.accessGrouped)return;grid.dataset.accessGrouped='true';grid.dataset.audienceLayout='true';
 const section=doc.createElement('section');section.className='hub-card-group';section.dataset.cardGroup='dashboard';section.setAttribute('aria-label','Learning activities');
 const list=doc.createElement('div');list.className='hub-card-group-list';section.append(list);grid.append(section);
 const lists=new Map([['dashboard',{section,list}]]);
 const copy={'tongue-twisters':['Tongue Twister Pop!','Listen, repeat and challenge your pronunciation.'],mission:['Daily Challenge','Read, listen and try a short activity. A fresh start every day.'],monthly:['Culture Corner','Explore real English through stories, reading and films.'],exercises:['Practice Zone','Use the activities chosen for your course.'],exams:['Put it to the test','Your end-of-level check.'],material:['SB Student Zone','Find your course books, audio and learning materials.'],contact:['Ask your coach','Ask a question. Priority goes to enrolled clients.'],calendar:['Session Calendar','Book a placement or manage your upcoming sessions.'],studio:['SB Studio','Try guided scenes or free on-device AI conversation.']};
 const footer=doc.createElement('footer');footer.className='hub-dashboard-footer';footer.setAttribute('aria-label','Booking and coach support');grid.append(footer);lists.set('footer',{section:footer,list:footer});
 for(const[key,[title,description]]of Object.entries(copy)){
  const card=grid.querySelector('#portal-tab-'+key);if(!card)continue;
  const titleElement=card.querySelector('.learning-space-card-title'),descriptionElement=card.querySelector('.learning-space-card-description');
  titleElement.textContent=title;titleElement.hidden=false;
  descriptionElement.textContent=description;descriptionElement.hidden=true;
  card.setAttribute('aria-label',enrolledTabs.has(key)?title+' · Enrolled clients · Locked':title);
  card.title=title;
  if(key==='contact')card.querySelector('[data-card-glyph]').innerHTML=coachArt;
  if(enrolledTabs.has(key)){
   const badge=card.querySelector('.student-zone-enrolled-badge')||card.appendChild(doc.createElement('span'));
   badge.className='student-zone-enrolled-badge';badge.textContent='Enrolled · Locked';
   card.classList.add('is-enrolled-locked');card.classList.remove('portal-feature-closed');card.disabled=false;
   const icon=doc.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 16 16');icon.setAttribute('aria-hidden','true');icon.innerHTML='<path d="M5 7V5a3 3 0 0 1 6 0v2m-7 0h8v7H4Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>';badge.prepend(icon);
  }
 }
 const order=['tongue-twisters','mission','monthly','studio','material','exercises','exams','calendar','contact'];let queued=false;
 function category(card){return footerTabs.has(card.dataset.portalTab)?'footer':'dashboard';}
 function update(){queued=false;const cards=[...grid.querySelectorAll('.learning-space-card')].sort((a,b)=>order.indexOf(a.id.replace('portal-tab-',''))-order.indexOf(b.id.replace('portal-tab-','')));for(const[key,{section,list}]of lists){const nodes=cards.filter(c=>category(c)===key);nodes.forEach((node,index)=>{if(list.children[index]!==node)list.insertBefore(node,list.children[index]||null);});if(section.hidden!==!nodes.length)section.hidden=!nodes.length;}}
 const later=()=>{if(!queued){queued=true;doc.defaultView.requestAnimationFrame(update);}};update();new doc.defaultView.MutationObserver(later).observe(grid,{childList:true,subtree:true,attributes:true,attributeFilter:['class','disabled','hidden']});
}
if(typeof document!=='undefined')initializeLearningCardGroups(document);
