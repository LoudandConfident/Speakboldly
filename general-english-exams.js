import {beginActionProgress} from './action-progress.js';
import {courseIllustration} from './course-illustrations.js?v=1';
import {enterHubLevel} from './hub-level-access.js?v=written-exams-60';
import {createGeneralEnglishExamForm,collectGeneralEnglishAnswers,isWrittenSection} from './general-english-exam-form.js?v=oral-writing-split-1';
export function initializeGeneralEnglishExams(doc,{call,panel,setBusy=()=>{}}){
 const win=doc.defaultView;let generation=0,settings=null,pendingSettings=null,folderOpen=false,entering=false,active=null,queue=Promise.resolve(),tick=null,saveTimer=null,poll=null;
 const text=(tag,value)=>{const n=doc.createElement(tag);n.textContent=value;return n;},button=(label,action)=>{const b=text('button',label);b.type='button';b.className='button light small';b.onclick=action;return b;};
 const storageKey=n=>'sb-ge-exam-session-v3-'+n;
 function saved(n){try{return JSON.parse(win.sessionStorage.getItem(storageKey(n))||'null');}catch{return null;}}
 function remember(n,value){try{win.sessionStorage.setItem(storageKey(n),JSON.stringify(value));}catch{}}
 async function getSettings(force=false){if(settings&&!force)return settings;if(pendingSettings)return pendingSettings;pendingSettings=call('geExamSettings').then(result=>settings=result).finally(()=>pendingSettings=null);return pendingSettings;}
 function receipt(attempt){entering=false;clearInterval(tick);clearInterval(poll);clearTimeout(saveTimer);setBusy(false);active=null;panel.replaceChildren(text('h3','General English — Level '+attempt.level),text('p','Exam submitted. Thank you for your submission.'),text('p','Your written exam has been submitted for review. Go to your instructor for the speaking exam (40 marks).'));if(attempt.delivery!=='sent')panel.append(text('p','The email notification is pending. Your saved answers are safe; your coach can check delivery from the instructor dashboard.'));panel.append(button('Back to General English exams',()=>{folderOpen=true;show();}));}
 async function begin(level,name,accessToken,resume){
  const ticket=generation;const note=panel.querySelector('[data-ge-status]');if(note)note.textContent='Opening your examination…';
  try{
   const response=await call(resume?'geExamGet':'geExamStart',{level,name,accessToken,format:'written60',...(resume?{attemptId:resume.attemptId}:{})});if(ticket!==generation)return;
   const attempt=response.attempt;remember(level,{accessToken,attemptId:attempt.id,name:attempt.name});if(attempt.submittedAt){receipt(attempt);return;}
   const templateResponse=await win.fetch((attempt.written60?'/student-files/written-exams/speak-boldly/level-':'/student-files/general-english-exams/level-')+level+'.json');if(!templateResponse.ok)throw Error('The examination could not load. Reopen this level to retry.');const exam=await templateResponse.json();if(ticket!==generation)return;
   const oralKeys=Object.keys(exam.sections).filter(key=>!isWrittenSection(exam.sections[key]));
   const instructions=oralKeys.length?'Work independently and answer every written question. Your instructor will assess speaking separately.':exam.instructions;
   const form=createGeneralEnglishExamForm(doc,exam),timer=text('p',(attempt.written60?'30':'45')+':00 remaining');timer.className='student-assessment-timer';timer.setAttribute('role','timer');timer.setAttribute('aria-label','Time remaining');
   const extraStatus=text('p',''),extra=button('Request +10 minutes',async()=>{
    extra.disabled=true;
    try{await refreshTime('geExamRequestExtra');}
    catch(error){if(valid())extraStatus.textContent=error.message;}
    finally{if(valid())extra.disabled=active.attempt.extraRequested||active.submitting;}
   });
   extra.hidden=true;extraStatus.setAttribute('role','status');
   panel.replaceChildren(text('h3','Speak Boldly — Level '+level),text('p',instructions),text('p',attempt.written60?'30 minutes · 60 marks. The timer continues if you refresh.':'45 minutes. Your saved written answers are available.'),timer,extra,extraStatus,form);
   for(const input of form.elements){const [section,number]=input.name.split('.'),value=number?attempt.answers[section]?.[number]:attempt.answers[section];if(value!==undefined){if(input.type==='radio')input.checked=input.value===String(value);else input.value=value;}}
   form.querySelectorAll('[name=E],[name=D],[name=commentary]').forEach(input=>input.dispatchEvent(new win.Event('input')));
   const note=text('p','Answers are saved as you work. At zero, only answers saved before the deadline are submitted.');note.setAttribute('role','status');const save=button('Save answers',()=>persist('geExamDraft').catch(()=>{})),submit=text('button','Submit examination');submit.type='submit';submit.className='button';const controls=doc.createElement('div');controls.className='assessment-save-controls';controls.append(save,submit);form.append(controls,note);
   active={attempt,accessToken,form,offset:attempt.serverNow-Date.now(),submitting:false,conflict:false};setBusy(true);
   const valid=()=>ticket===generation&&Boolean(active)&&form.isConnected;
   function refreshTime(action='geExamGet'){
    const task=queue.catch(()=>{}).then(async()=>{
     if(!valid())return;
     const {attempt:updated}=await call(action,{accessToken,attemptId:active.attempt.id});
     if(!valid())return;
     active.attempt=updated;active.offset=updated.serverNow-Date.now();
     if(updated.submittedAt)receipt(updated);
     else extraStatus.textContent=updated.extraApproved?'10 extra minutes approved.':updated.extraRequested?'Request sent. Waiting for instructor approval.':'';
    });
    queue=task;return task;
   }
   function persist(action){clearTimeout(saveTimer);const answers=collectGeneralEnglishAnswers(doc,form);const task=queue.catch(()=>{}).then(async()=>{if(!valid())return;const state=active;if(state.conflict)throw Error('Reopen the examination to load answers from the other tab.');note.textContent=action==='geExamSubmit'?'Submitting…':'Saving answers…';try{
    // Preserve any answers saved before oral tasks were separated from written tests.
    for(const key of oralKeys){
     if(Object.hasOwn(state.attempt.answers,key))answers[key]=state.attempt.answers[key];
    }
    const response=await call(action,{accessToken,attemptId:state.attempt.id,version:state.attempt.version,answers});if(!valid())return;state.attempt=response.attempt;state.offset=response.attempt.serverNow-Date.now();note.textContent='Answers saved.';if(response.attempt.submittedAt)receipt(response.attempt);return response.attempt;}catch(error){if(valid()){if(/another tab|changed on another/.test(error.message)){state.conflict=true;save.disabled=submit.disabled=true;}note.textContent='Not confirmed: '+error.message;}throw error;}});queue=task;return task;}
   async function finish(automatic=false){if(!valid()||active.submitting||active.conflict)return;if(!automatic&&!win.confirm('Submit '+attempt.name+'’s General English Level '+level+' examination?'))return;active.submitting=true;save.disabled=submit.disabled=true;const finishProgress=automatic?()=>{}:beginActionProgress(doc,'Submitting your exam…');const pending=persist('geExamSubmit').finally(finishProgress);form.querySelectorAll('input,textarea,select').forEach(n=>n.disabled=true);try{await pending;}catch{if(valid()){active.submitting=false;save.disabled=submit.disabled=active.conflict;if(!automatic)form.querySelectorAll('input,textarea,select').forEach(n=>n.disabled=false);}}}
   form.addEventListener('input',()=>{if(!valid()||active.submitting||active.conflict)return;clearTimeout(saveTimer);note.textContent='Unsaved changes…';saveTimer=win.setTimeout(()=>persist('geExamDraft').catch(()=>{}),1500);});form.addEventListener('change',()=>{if(valid()&&!active.submitting&&!active.conflict){clearTimeout(saveTimer);saveTimer=win.setTimeout(()=>persist('geExamDraft').catch(()=>{}),300);}});form.onsubmit=e=>{e.preventDefault();finish();};
   let retryAt=0;const countdown=()=>{if(!valid()){clearInterval(tick);return;}const seconds=Math.max(0,Math.ceil((active.attempt.deadline-Date.now()-active.offset)/1000));timer.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+' remaining';timer.classList.toggle('ge-time-low',seconds<=600);extra.hidden=!active.attempt.written60||seconds>600||seconds===0||active.attempt.extraRequested;if(!seconds){timer.textContent='Time is up — submitting saved answers';if(Date.now()>retryAt){retryAt=Date.now()+10000;finish(true);}}};clearInterval(tick);tick=win.setInterval(countdown,250);if(attempt.written60)poll=win.setInterval(()=>{if(valid()&&active.attempt.extraRequested&&!active.attempt.extraApproved&&!active.submitting)refreshTime().catch(()=>{});},6000);countdown();
  }catch(error){if(ticket!==generation)return;entering=false;setBusy(false);panel.replaceChildren(text('h3','General English exams'),text('p',error.message));panel.append(button('Try again',()=>entry(level)));}
 }
 async function entry(level){
  if(active||entering)return;entering=true;const ticket=generation;
  try{if(!await enterHubLevel(doc,'exams:'+level)||ticket!==generation){entering=false;return;}
   const old=saved(level);if(old?.name&&old.accessToken){await begin(level,old.name,old.accessToken,old.attemptId?old:null);return;}
   panel.replaceChildren(text('h3','General English — Level '+level),text('p','30 minutes · 60 marks. Complete the written exam, then contact your instructor for the speaking exam.'));
   const form=doc.createElement('form'),label=text('label','Your name'),input=doc.createElement('input');input.name='name';input.required=true;input.maxLength=100;input.autocomplete='name';label.append(input);const start=text('button','Start 30-minute written exam');start.type='submit';start.className='button';const note=text('p','');note.dataset.geStatus='';note.setAttribute('role','status');form.append(label,start);panel.append(form,button('Back to levels',()=>{entering=false;show();}),note);input.focus();
   const accessToken=win.crypto.randomUUID()+win.crypto.randomUUID();form.onsubmit=async e=>{e.preventDefault();if(!form.reportValidity())return;start.disabled=true;remember(level,{name:input.value.trim(),accessToken});await begin(level,input.value.trim(),accessToken);if(start.isConnected)start.disabled=false;};
  }catch(error){if(ticket===generation){entering=false;const note=panel.querySelector('[data-ge-status]');if(note)note.textContent=error.message;}}
 }
 function render(){if(active||entering)return;panel.replaceChildren(text('h3','Exams'));if(!folderOpen){const grid=doc.createElement('div');grid.className='material-folder-grid';const card=button('',()=>{folderOpen=true;show();});card.className='portal-level-button';card.dataset.examProgram='general';const art=doc.createElement('span');art.className='material-program-illustration';art.innerHTML=courseIllustration({title:'General English',art:'general'});card.append(art,text('span','General English'));grid.append(card);panel.append(grid);return;}
  panel.append(text('h4','General English'),text('p','Choose your level to open its examination.'),button('All exam programs',()=>{folderOpen=false;render();}));
  const grid=doc.createElement('div');grid.className='portal-level-menu';for(let n=1;n<=12;n++){const info=settings?.levels?.find(x=>x.level===n),b=button('Level '+n,()=>entry(n));b.className='portal-level-button assessment-file';b.dataset.assessmentLevel=n;b.disabled=!settings?.ready||!info?.enabled;b.setAttribute('aria-label','Level '+n+(info?.uploaded?' — examination available':' — examination not uploaded yet'));if(info&&!info.uploaded){const small=text('small','Not uploaded yet');b.append(small);}grid.append(b);}const note=text('p',settings?.ready?'30 minutes · 60 marks · Written exam':'Your coach needs to activate the updated General English exams.');note.dataset.geStatus='';note.setAttribute('role','status');panel.append(grid,note);
 }
 async function show(load=true){if(active||entering)return;render();if(!load)return;const ticket=generation;try{await getSettings();if(ticket===generation&&!active&&!entering)render();}catch(error){if(ticket===generation){const n=text('p','Exams are not ready: '+error.message);n.dataset.geStatus='';panel.append(n,button('Retry',()=>{settings=null;show();}));}}}
 function lock(){generation++;active=null;queue=Promise.resolve();clearInterval(tick);clearInterval(poll);clearTimeout(saveTimer);folderOpen=false;entering=false;settings=null;setBusy(false);}
 return{show,lock};
}
