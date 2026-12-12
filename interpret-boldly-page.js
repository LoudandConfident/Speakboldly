import {interpretSteps,interpretationFaq,interpretationIndustries,interpretationServices,validateInterpretRequest} from './interpret-boldly.js';
import {CLIENTS_WEB_APP_URL} from './interpret-endpoint.js';

const doc=document;
const el=(tag,text,cls)=>{
 const node=doc.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node;
};
const query=selector=>doc.querySelector(selector);
const actionButton=(text,fn)=>{
 const button=el('button',text,'ib-button ib-button-light');button.type='button';button.onclick=fn;return button;
};
const data=Object.create(null);
const keys=Object.fromEntries(interpretSteps.flatMap(([,fields])=>fields.map(([key,label])=>[key,label])));
const form=query('#ib-form'),stepContent=query('#ib-step'),feedback=query('#ib-status'),reviewBox=query('#ib-review');
let settings={services:[],pairs:[],attachments:false,tracking:false},step=0,requestId='',signature='',busy=false;
let category='quotation',folderFiles=[];
async function request(payload){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),22000);
 try{
  const response=await fetch(CLIENTS_WEB_APP_URL,{method:'POST',credentials:'omit',body:JSON.stringify(payload),headers:{'Content-Type':'text/plain;charset=UTF-8'},signal:controller.signal});
  const result=await response.json();
  if(!response.ok||!result.ok)throw Error(result.error||'We couldn’t reach the request service.');
  return result;
 }finally{clearTimeout(timeout);}
}
function renderSettings(){
 const section=query('#ib-services-list');
 section.replaceChildren();
 for(const id of settings.services||[]){
  if(!interpretationServices[id])continue;
  const service=interpretationServices[id],card=el('article',null,'ib-card');
  card.append(el('h3',service.title),el('p',service.description),actionButton('Request a quote',()=>{
   data.service=id;query('#ib-quote').scrollIntoView();query('#ib-step-heading').focus({preventScroll:true});
  }));
  section.append(card);
 }
 if(!section.children.length)section.append(el('p','Tell us the event, subject and language direction. We’ll check interpreter availability before quoting.'));
 const pairs=query('#ib-pairs');
 pairs.textContent=(settings.pairs||[]).length?'Currently published pairs: '+settings.pairs.join(' · ')+'. You can ask about other languages.':
  'Request any language pair and choose the direction you need. Availability is checked for your event.';
}
function populate(){
 const industries=query('#ib-industries');
 industries.replaceChildren();
 for(const [title,description]of interpretationIndustries){
  const card=el('article',null,'ib-card');card.append(el('h3',title),el('p',description));industries.append(card);
 }
 const faq=query('#ib-faq-list');
 faq.replaceChildren();
 for(const [question,answer]of Array.isArray(settings.faq)&&settings.faq.length?settings.faq:interpretationFaq){
  const row=el('details');row.append(el('summary',question),el('p',answer));faq.append(row);
 }
}
function capture(){
 for(const control of form.querySelectorAll('[data-ib-field]')){
  data[control.name]=control.type==='checkbox'?control.checked? 'Yes':'':control.value.trim();
 }
}
function render(){
 const [name,fields]=interpretSteps[step];
 query('#ib-step-heading').textContent=name;
 query('#ib-step-count').textContent='Step '+(step+1)+' of 5 · '+(category==='partnership'?'Corporate partnership':'Quotation request');
 feedback.textContent='';
 stepContent.replaceChildren();reviewBox.replaceChildren();
 for(const [key,label,type='text',required=false,options=[]]of fields){
  const line=el('label',label),control=el(type==='textarea'?'textarea':['select','service'].includes(type)?'select':'input');
  control.name=key;control.dataset.ibField='';control.required=required;
  if(control.tagName==='SELECT'){
   control.append(new Option(type==='service'?'Help me choose':'Choose an option',''));
   const list=type==='service'?(settings.services||[]).filter(id=>interpretationServices[id]).map(id=>[id,interpretationServices[id].title]):options.map(option=>[option,option]);
   for(const [value,text]of list)control.append(new Option(text,value));
  }else if(control.tagName==='INPUT'){
   control.type=type;
   if(type==='number'){control.min=1;control.max=100000;}
  }
  if(type==='textarea')control.rows=4;
  if(['textarea','text','email','tel'].includes(type))control.maxLength=type==='textarea'?1200:200;
  if(type==='checkbox')control.checked=data[key]==='Yes';
  else control.value=data[key]||'';
  if(category!=='partnership'&&['frequency','volume'].includes(key))continue;
  line.append(control);stepContent.append(line);
 }
 if(step===3&&settings.attachments){
  const attach=el('label','Preparation materials (PDF, DOCX or PPTX)'),files=el('input');
  files.type='file';files.multiple=true;files.accept='.pdf,.docx,.pptx';
  files.onchange=()=>{
   const chosen=[...files.files];
   if(chosen.length>3||chosen.some(file=>file.size>1900000)){files.value='';feedback.textContent='Choose up to three files, each no larger than 2 MB.';return;}
   folderFiles=chosen;render();
  };
  attach.append(files);stepContent.append(attach);
  if(folderFiles.length)stepContent.append(el('p',folderFiles.map(file=>file.name).join(' · ')),actionButton('Remove files',()=>{folderFiles=[];render();}));
 }else if(step===3){
  stepContent.append(el('p','List the preparation materials you can share. We’ll agree on a secure way to transfer confidential documents.'));
 }
 if(step===4){
  for(const [index,[title,entries]]of interpretSteps.slice(0,-1).entries()){
   const section=el('section',null,'ib-review-section');section.append(el('h4',title),actionButton('Edit '+title.toLowerCase(),()=>go(index)));
   for(const [key]of entries){
    if(!data[key])continue;
    const label=key==='service'?interpretationServices[data[key]]?.title:data[key];
    section.append(el('p',keys[key]+' · '+label));
   }
   reviewBox.append(section);
  }
  if(folderFiles.length)reviewBox.append(el('p','Files · '+folderFiles.map(file=>file.name).join(', ')));
  const consent=el('label','I agree that Speak Boldly may use these details to review and reply to my request.');
  const agree=el('input');agree.type='checkbox';agree.required=true;consent.prepend(agree);reviewBox.append(consent);
 }
 query('#ib-prev').hidden=step===0;
 query('#ib-next').textContent=step===4?'Submit request':'Continue';
}
function go(index){step=index;render();query('#ib-step-heading').focus({preventScroll:true});}
query('#ib-prev').onclick=()=>{capture();go(step-1);};
query('#ib-corporate').onclick=()=>{
 capture();category='partnership';data.clientType='Corporate';go(0);query('#ib-quote').scrollIntoView();
};
for(const link of doc.querySelectorAll('[data-ib-quote]'))link.onclick=()=>{
 if(category==='partnership'){capture();category='quotation';go(0);}
};

const fileToBase64=file=>new Promise((resolve,reject)=>{
 const reader=new FileReader();reader.onerror=reject;
 reader.onload=()=>resolve({name:file.name,base64:String(reader.result).split(',')[1]});reader.readAsDataURL(file);
});
form.onsubmit=async event=>{
 event.preventDefault();if(busy)return;
 capture();
 if(step<4){go(step+1);return;}
 try{validateInterpretRequest(data);}catch(error){feedback.textContent=error.message;return;}
 const nextSignature=JSON.stringify([data,category,folderFiles.map(file=>[file.name,file.size,file.lastModified])]);
 if(signature!==nextSignature){signature=nextSignature;requestId='IB-'+crypto.randomUUID().replaceAll('-','').toUpperCase();}
 busy=true;query('#ib-next').disabled=true;query('#ib-prev').disabled=true;feedback.textContent='Sending your request…';
 try{
  let result;
  if(settings.tracking){
   result=await request({action:'interpretSubmit',requestId,category,fields:data,website:form.elements.website.value,attachments:await Promise.all(folderFiles.map(fileToBase64))});
  }else{
   const summary=Object.entries(data).filter(([,value])=>value).map(([key,value])=>keys[key]+' · '+(key==='service'?interpretationServices[value].title:value)).join('\n');
   const message='Interpret Boldly '+category+' request\nReference '+requestId+'\n\n'+summary;
   if(message.length>4000)throw Error('Shorten your description or preparation notes and try again.');
   result=await request({action:'programConsultation',requestId,name:data.name,email:data.email,message,website:form.elements.website.value});
   if(result.status!=='sent')throw Error('Delivery could not be confirmed. Please contact Speak Boldly with the reference below.');
  }
  form.hidden=true;
  const done=query('#ib-confirmation');done.hidden=false;
  done.replaceChildren(el('h3','Request received'),el('p','Reference '+requestId),
   el('p','We’ll check the details and reply by email. This request does not confirm a booking.'));
  if(result.token){
   done.append(el('p','Save this private tracking code: '+result.token),
    el('p',result.confirmationSent?'A confirmation was emailed to you.':'Email confirmation could not be delivered. Keep this reference and tracking code.'));
   query('#ib-track-reference').value=requestId;
   query('#ib-track-code').value=result.token;
  }
  done.tabIndex=-1;done.focus();
 }catch(error){feedback.textContent=(error.name==='AbortError'?'We couldn’t confirm delivery. Retry the same request.':error.message)+' Reference '+requestId+'.';}
 finally{busy=false;query('#ib-next').disabled=false;query('#ib-prev').disabled=false;}
};
query('#ib-tracker').onsubmit=async event=>{
 event.preventDefault();const status=query('#ib-track-status');
 status.textContent='Checking your request…';
 try{
  const result=await request({action:'interpretTrack',requestId:query('#ib-track-reference').value.trim(),token:query('#ib-track-code').value.trim()});
  status.textContent='Status · '+result.status;
 }catch(error){status.textContent=error.message;}
};
data.timezone=Intl.DateTimeFormat().resolvedOptions().timeZone;
renderSettings();populate();render();
void request({action:'interpretSettings'}).then(result=>{settings=result.settings;capture();renderSettings();if(step<=1)render();populate();})
 .catch(()=>{}).finally(()=>{query('#ib-tracker').hidden=!settings.tracking;});
