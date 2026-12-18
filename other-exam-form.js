export function createOtherExamForm(doc,exam,answers={}){
 const form=doc.createElement('form');form.className='other-exam-form';form.noValidate=true;const pages=[];
 const el=(tag,text)=>{const n=doc.createElement(tag);if(text)n.textContent=text;return n;};
 const progress=el('p');progress.className='other-exam-progress';progress.setAttribute('aria-live','polite');const content=el('div');content.className='other-exam-pages';
 const groups=[];
 for(const section of exam.sections){
  const questions=exam.questions.filter(q=>q.section===section.id);
  const size=section.passage||questions[0]?.kind==='paragraph'?questions.length:5;
  if(size)for(let start=0;start<questions.length;start+=size)groups.push({section,questions:questions.slice(start,start+size)});
 }
 groups.forEach(({section,questions},index)=>{
  const page=el('section');page.className='other-question-page';page.hidden=index!==0;page.dataset.question=questions[0].id;
  const heading=el('h3',section.title);heading.tabIndex=-1;heading.id='other-question-'+questions[0].id;
  page.setAttribute('aria-labelledby',heading.id);page.append(heading);
  if(section.passage){const passage=el('article');passage.className='other-reading-passage';passage.append(el('h4','Read the passage'),el('p',section.passage));page.append(passage);}
  for(const q of questions){
   const body=el('div');body.className='other-question-content';
  if(q.kind==='choice'){const field=el('fieldset');field.append(el('legend',q.number+'. '+q.prompt));q.options.forEach((option,i)=>{const label=el('label'),input=el('input');input.type='radio';input.name=q.id;input.value=String(i);input.checked=answers[q.id]===i;label.append(input,doc.createTextNode(option));field.append(label);});body.append(field);}
  else{const label=el('label',q.number+'. '+q.prompt),input=el(q.kind==='complete'?'input':'textarea');input.name=q.id;input.maxLength=q.kind==='paragraph'?12000:1500;input.value=answers[q.id]||'';if(input.tagName==='TEXTAREA')input.rows=q.kind==='paragraph'?10:q.kind==='correct'?3:4;else input.type='text';label.append(input);body.append(label);if(q.kind==='paragraph'){const counter=el('small');counter.className='other-word-count';input.oninput=()=>counter.textContent=(input.value.trim().match(/\S+/g)||[]).length+' words';input.oninput();body.append(counter);}}
   page.append(body);
  }
  pages.push(page);content.append(page);
 });
 const nav=el('div');nav.className='other-exam-navigation';const back=el('button','← Previous'),next=el('button','Next →'),jump=el('select');back.type=next.type='button';back.className=next.className='button light small';jump.setAttribute('aria-label','Go to page');for(let i=0;i<pages.length;i++)jump.append(new doc.defaultView.Option('Page '+(i+1),String(i)));let active=0;
 function show(index,focus=true){active=Math.max(0,Math.min(pages.length-1,index));pages.forEach((page,i)=>page.hidden=i!==active);progress.textContent='Page '+(active+1)+' of '+pages.length+' · '+groups[active].questions.reduce((total,q)=>total+q.marks,0)+' marks';back.disabled=active===0;next.disabled=active===pages.length-1;jump.value=String(active);if(focus)pages[active].querySelector('h3').focus({preventScroll:true});}
 back.onclick=()=>show(active-1);next.onclick=()=>show(active+1);jump.onchange=()=>show(Number(jump.value));nav.append(back,jump,next);form.append(progress,content,nav);show(0,false);return form;
}
