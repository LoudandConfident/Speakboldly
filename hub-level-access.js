let settings=null,pending=null,lastUpdated=0;const grants=new Map(),boundDocs=new WeakSet();
function endpoint(doc){return doc.querySelector('#client-sheet-connect')?.elements.endpoint.defaultValue;}
function browserId(win){const key='sb-hub-browser-v1';try{let id=win.localStorage.getItem(key);if(!id){id=win.crypto.randomUUID();win.localStorage.setItem(key,id);}return id;}catch{return win.__sbHubBrowserId||=(win.crypto.randomUUID());}}
export function hubGrantPayload(){const values=Object.fromEntries([...grants].map(([key,value])=>[key,value.grant]));if(values['exercises:1'])for(let n=2;n<=12;n++)values['exercises:'+n]=values['exercises:1'];return values;}
export function hubEntry(key){return settings?.entries?.find(entry=>entry.key===key);}
export async function refreshHubAccess(doc,force=false){if(!boundDocs.has(doc)){boundDocs.add(doc);doc.addEventListener('portal-sign-out',()=>{grants.clear();enrolledIdentity=null;});}if(pending)return pending;if(settings&&!force&&Date.now()-lastUpdated<15000)return settings;const controller=new doc.defaultView.AbortController(),timer=doc.defaultView.setTimeout(()=>controller.abort(),20000);pending=(async()=>{try{const response=await doc.defaultView.fetch(endpoint(doc),{method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action:'hubAccessSettings'}),signal:controller.signal}),result=await response.json();if(!response.ok||!result.ok){
 const message=result.error||'Access settings are unavailable.';
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new doc.defaultView.Date());
 if(/Invalid action|Unknown action|Unsupported action|Not authorized|Incorrect connection key/i.test(message)&&(!settings||settings.legacyFree)&&today<'2027-02-01'){
  const fallback={ok:true,legacyFree:true,entries:['mission','monthly'].map(key=>({key,enabled:true,available:true,protected:false,mode:'scheduled',version:'legacy-free-until-feb-2027'}))};updateHubAccess(fallback,doc);return fallback;
 }
 throw new Error(message);
}if(!Array.isArray(result.entries))throw new Error('Access settings could not be loaded. Please try again.');updateHubAccess(result,doc);return result;}finally{doc.defaultView.clearTimeout(timer);pending=null;}})();return pending;}
export function updateHubAccess(value,doc){if(value?.entries){settings=value;lastUpdated=Date.now();}if(doc)for(const key of ['mission','monthly']){const entry=hubEntry(key),card=doc.querySelector('#portal-tab-'+key),badge=card?.querySelector('.hub-free-badge');if(badge)badge.hidden=!entry?.enabled||entry.protected;if(card){card.disabled=!entry?.enabled;card.classList.toggle('portal-feature-closed',!entry?.enabled);let label=card.querySelector('.closed-preview-label');if(!entry?.enabled&&!label){label=doc.createElement('span');label.className='closed-preview-label';label.textContent='Stay Tuned';card.append(label);}else if(entry?.enabled)label?.remove();}}}
export function hasHubGrant(requested){const key=accessGroup(requested),entry=hubEntry(key),saved=grants.get(key);if(enrolledAccessKey(key))return Boolean(entry?.enabled&&entry.requiresEnrollment&&[1,2].includes(entry.enrollmentAccessVersion)&&saved?.enrollmentVerified&&saved.version===entry.version&&saved.expires>Date.now());return Boolean(entry?.enabled&&(!entry.protected||(saved?.version===entry.version&&saved.expires>Date.now())));}
export function enrolledAccessKey(key){return /^(?:material|listening|exercises):(?:[1-9]|1[0-2])$/.test(String(key))||/^library:[a-z-]+$/.test(String(key));}
function accessGroup(key){return /^exercises:(?:[1-9]|1[0-2])$/.test(String(key))?'exercises:1':key;}
let enrolledIdentity=null;
export function enrolledGreeting(key){
 if(!enrolledAccessKey(key)||!hasHubGrant(key))return '';
 const saved=grants.get(accessGroup(key));
 return saved?.studentId&&saved.studentId===enrolledIdentity?.id?'Hi '+(saved.displayName||'there')+'!':'';
}
export async function enterHubLevel(doc,requested,{prompt=false}={}){
 const key=accessGroup(requested);await refreshHubAccess(doc);const entry=hubEntry(key),enrolled=enrolledAccessKey(key);
 if(enrolled&&(!entry?.requiresEnrollment||![1,2].includes(entry.enrollmentAccessVersion)))throw Error('Student access is being updated. Please contact your coach.');
 if(!entry?.enabled||!entry.available)throw Error('This part is currently closed by your instructor.');
 if(!entry.protected&&!enrolled)return true;if(!prompt&&hasHubGrant(key))return true;
 return Boolean(await requestHubAccess(doc,key));
}
export async function enterHubArea(doc,{id,title,choiceLabel,choices}){
 const {entries}=await refreshHubAccess(doc);
 const options=choices.filter(({key})=>entries.some(entry=>entry.key===key&&entry.enabled&&entry.available));
 if(!options.length)throw Error('This part is currently closed by your instructor.');
 return requestHubAccess(doc,options[0].key,{id,title,choiceLabel,options});
}
function requestHubAccess(doc,initialKey,area){
 const enrolled=enrolledAccessKey(initialKey),exam=/^(?:exams|other-exams):/.test(initialKey);
 return new Promise(resolve=>{
  const win=doc.defaultView,dialog=doc.createElement('dialog');dialog.className='action-popup hub-password-popup';dialog.dataset.signIn=exam?'exam':'student';dialog.setAttribute('aria-labelledby','hub-sign-in-title');
  dialog.innerHTML='<button type="button" class="popup-close" aria-label="Close sign-in">×</button><h2 id="hub-sign-in-title">'+ (enrolled?'Student sign-in':exam?'Exam access':'Folder access')+'</h2><p>'+(enrolled?'Use the folder password your coach shared.':exam?'Use the current exam password shared by your instructor.':'Use the folder password shared by your instructor.')+'</p><form>'+(enrolled?'<label>Registered email<input name="username" type="email" maxlength="254" autocomplete="username" required></label>':'')+'<label>'+(exam?'Exam password':'Folder password')+'<input name="password" type="password" inputmode="numeric" pattern="[0-9]{4}" minlength="4" maxlength="4" autocomplete="current-password" required></label><p role="status" aria-live="polite"></p><div class="detail-actions"><button class="button" type="submit">'+(exam?'Continue to exam <span class="sign-in-arrow" aria-hidden="true">→</span>':'Open your folder')+'</button><button type="button" class="button light" data-cancel>Cancel</button></div></form>';
  doc.body.append(dialog);const form=dialog.querySelector('form'),status=dialog.querySelector('[role=status]'),button=form.querySelector('[type=submit]');let done=false,busy=false,controller;
  const legacyLabel=doc.createElement('label');
  const legacyCode=doc.createElement('input');
  legacyCode.name='studentCode';legacyCode.inputMode='numeric';legacyCode.pattern='[0-9]{4}';legacyCode.maxLength=4;legacyCode.autocomplete='off';
  legacyLabel.append('Student Code',legacyCode);
  function syncLegacyCode(group){
   const needsCode=enrolled&&hubEntry(group)?.enrollmentAccessVersion===1;
   legacyCode.required=needsCode;
   if(needsCode&&!legacyLabel.isConnected)form.insertBefore(legacyLabel,form.elements.password.closest('label'));
   if(!needsCode){legacyCode.value='';legacyLabel.remove();}
  }
  let choice;
  if(area){
   if(area.id)dialog.dataset.learningArea=area.id;
   dialog.querySelector('h2').textContent=area.title;
   const label=doc.createElement('label');label.textContent=area.choiceLabel;
   choice=doc.createElement('select');choice.required=true;
   choice.setAttribute('aria-label',area.choiceLabel);
   choice.append(new win.Option('Choose an option',''));
   for(const {key,label} of area.options)choice.append(new win.Option(label,key));
   label.append(choice);form.insertBefore(label,form.elements.password.closest('label'));
   choice.onchange=()=>{form.elements.password.value='';status.textContent='';syncLegacyCode(choice.value||initialKey);};
  }else if(initialKey==='exercises:1')dialog.querySelector('h2').textContent='Practice Zone';
  if(enrolled&&enrolledIdentity)form.elements.username.value=enrolledIdentity.email;
  syncLegacyCode(initialKey);
  function finish(ok){if(done)return;done=true;controller?.abort();doc.removeEventListener('portal-sign-out',exit);win.removeEventListener('hashchange',exit);if(dialog.open)dialog.close();dialog.remove();resolve(ok);}
  const exit=()=>finish(null);dialog.querySelector('.popup-close').onclick=exit;dialog.querySelector('[data-cancel]').onclick=exit;dialog.addEventListener('cancel',e=>{e.preventDefault();exit();});doc.addEventListener('portal-sign-out',exit);win.addEventListener('hashchange',exit);
  form.onsubmit=async e=>{
   e.preventDefault();if(busy||!form.reportValidity())return;
   const key=choice?.value||initialKey,entry=hubEntry(key);
   if(enrolled&&(!entry?.requiresEnrollment||![1,2].includes(entry.enrollmentAccessVersion))){status.textContent='Enrolled sign-in is not active for this option yet. Please contact your coach.';return;}
   busy=true;button.disabled=true;if(choice)choice.disabled=true;status.textContent='Checking your access…';controller=new win.AbortController();const timer=win.setTimeout(()=>controller.abort(),30000);
   try{
    const payload={action:'hubLevelLogin',group:key,password:form.elements.password.value,browserId:browserId(win),...(enrolled?{username:form.elements.username.value.trim().toLowerCase(),...(entry.enrollmentAccessVersion===1?{studentCode:legacyCode.value.trim()}:{})}:{})};
    const response=await win.fetch(endpoint(doc),{method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(payload),signal:controller.signal}),result=await response.json();if(done)return;
    if(!response.ok||!result.ok){status.textContent=result.error||'Your access could not be confirmed. Check your details.';if(result.lockedUntil>Date.now()){for(const field of form.querySelectorAll('input'))field.disabled=true;return;}form.elements.password.select();return;}
    if(enrolled&&(!result.enrollmentVerified||!result.studentId))throw Error('Your enrollment could not be confirmed. Please contact your coach.');
    if(enrolled){if(enrolledIdentity?.id&&enrolledIdentity.id!==result.studentId)for(const name of [...grants.keys()])if(enrolledAccessKey(name))grants.delete(name);enrolledIdentity={email:payload.username,id:result.studentId};}
    acceptHubGrant(key,result);
    finish(key);
   }catch(error){if(!done)status.textContent=error.name==='AbortError'?'The check took too long. Please try again.':error.message||'Could not check your access. Please try again.';}
   finally{win.clearTimeout(timer);busy=false;if(!done&&!form.elements.password.disabled){button.disabled=false;if(choice)choice.disabled=false;}}
  };
  dialog.showModal();(enrolled?form.elements.username:form.elements.password).focus();
 });
}
export function acceptHubGrant(requested,result){const key=accessGroup(requested);if(!result?.grant||!result.version||!Number.isFinite(result.expires)||(enrolledAccessKey(key)&&(!result.enrollmentVerified||!result.studentId)))throw Error('Access could not be confirmed.');grants.set(key,{grant:result.grant,version:result.version,expires:result.expires,enrollmentVerified:result.enrollmentVerified===true,studentId:result.studentId,displayName:typeof result.displayName==='string'?result.displayName.trim().slice(0,100):''});}
