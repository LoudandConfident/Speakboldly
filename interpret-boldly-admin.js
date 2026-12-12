import {CLIENTS_WEB_APP_URL} from './interpret-endpoint.js';
import {interpretationServices} from './interpret-boldly.js';

export function initializeInterpretAdmin(doc,dashboard,isUnlocked,sheetLibraryRequest){
 const el=(tag,text)=>{
  const node=doc.createElement(tag);if(text)node.textContent=text;return node;
 };
 const button=(text,action)=>{
  const node=el('button',text);node.type='button';node.className='button light small';node.onclick=action;return node;
 };
 const section=el('details');section.className='admin-detail';section.hidden=true;
 const status=el('p');status.setAttribute('role','status');
 const body=el('div');
 async function send(action,data={}){
  if(!isUnlocked())throw Error('Sign in to the instructor dashboard.');
  return sheetLibraryRequest(action,data);
 }
 function display(response,settings){
  if(!isUnlocked()||!section.open)return;
  body.replaceChildren();
  const totals=Object.groupBy(response.requests,item=>item.status);
  body.append(el('p',response.requests.length+' recent requests · '+(totals['Request submitted']?.length||0)+' new'));
  const catalog=el('section');
  catalog.append(el('h4','Service availability and FAQs'),el('p','Enable a service only after confirming a qualified interpreter is available.'));
  const serviceBoxes=new Map();
  for(const [id,service]of Object.entries(interpretationServices)){
   const label=el('label',service.title),input=el('input');input.type='checkbox';input.checked=settings.services.includes(id);label.prepend(input);catalog.append(label);serviceBoxes.set(id,input);
  }
  const pairs=el('textarea');pairs.value=settings.pairs.join('\n');pairs.rows=3;
  const pairLabel=el('label','Approved language pairs, one direction or pair per line');pairLabel.append(pairs);
  const faq=el('textarea');faq.value=settings.faq.map(row=>row.join(' | ')).join('\n');faq.rows=5;
  const faqLabel=el('label','FAQ entries, one question | answer per line');faqLabel.append(faq);
  const files=el('input');files.type='checkbox';files.checked=settings.attachments;
  const filesLabel=el('label','Allow private preparation uploads');filesLabel.prepend(files);
  catalog.append(pairLabel,faqLabel,filesLabel,button('Save interpretation settings',async()=>{
   try{
    await send('interpretOwnerSettings',{settings:{services:[...serviceBoxes].filter(([,input])=>input.checked).map(([id])=>id),
     pairs:pairs.value.split('\n').map(line=>line.trim()).filter(Boolean),faq:faq.value.split('\n').filter(Boolean).map(line=>line.split('|').map(part=>part.trim())),attachments:files.checked}});
    status.textContent='Interpret Boldly settings saved.';
   }catch(error){status.textContent=error.message;}
  }));
  body.append(catalog,el('h4','Latest requests'));
  for(const item of response.requests){
   const details=el('details'),title=el('summary',item.id+' · '+item.fields.name+' · '+item.status);
   const fields=el('dl');
   for(const [key,value]of Object.entries(item.fields))fields.append(el('dt',key),el('dd',value));
   const select=el('select');
   select.setAttribute('aria-label','Status for '+item.id);
   for(const label of response.statuses)select.append(new doc.defaultView.Option(label,label));
   select.value=item.status;
   details.append(title,fields);
   for(const file of item.materials){
    const link=el('a',file.name);link.href='https://drive.google.com/open?id='+encodeURIComponent(file.id);link.target='_blank';link.rel='noopener';details.append(link,el('br'));
   }
   const audit=el('ul');
   for(const entry of item.audit)audit.append(el('li',entry.at+' · '+entry.status));
   details.append(select,button('Update status',async()=>{
    try{
     await send('interpretOwnerStatus',{requestId:item.id,status:select.value});
     status.textContent='Status saved.';
     title.textContent=item.id+' · '+item.fields.name+' · '+select.value;
    }catch(error){status.textContent=error.message;}
   }),audit);
   body.append(details);
  }
 }
 async function load(){
  status.textContent='Loading Interpret Boldly requests…';
  try{
   const [requests,settings]=await Promise.all([send('interpretOwnerList'),send('interpretOwnerSettings')]);
   display(requests,settings.settings);status.textContent='';
  }catch(error){if(section.open)status.textContent=error.message;}
 }
 section.append(el('summary','Interpret Boldly'),button('Refresh requests',load),status,body);
 section.addEventListener('toggle',()=>{if(section.open)void load();else body.replaceChildren();});
 const clear=()=>{section.open=false;body.replaceChildren();status.textContent='';};
 doc.addEventListener('portal-sign-out',clear);
 doc.addEventListener('student-portal-locking',clear);
 dashboard.append(section);
 void doc.defaultView.fetch(CLIENTS_WEB_APP_URL,{method:'POST',credentials:'omit',
  body:JSON.stringify({action:'interpretSettings'}),headers:{'Content-Type':'text/plain;charset=UTF-8'}})
  .then(response=>response.json()).then(result=>{section.hidden=!(result.ok&&result.settings?.tracking);})
  .catch(()=>{});
}
