// Large portal and practice modules are fetched only when their page is opened.
export function initializeFeatureLoader(doc,win){

 const groups={
  'students-portal':['./learning-hub-entry.js?v=integrated-student-exams-2'],
  'assessment':['./placement-assessment.js?v=brief-personal-2'],
  'reviews':['./reviews.js?v=ready-hub-1'],
  'daily-quote':['./home-gallery.js?v=ready-hub-1'],
  'learner-profile':['./learner-profile.js?v=brief-personal-2'],
  'learner-results':['./learner-profile.js?v=brief-personal-2'],
  'boldly-notes':['./boldly-notes.js?v=back-controls-1']
 };
 function markLoading(root,label){
  const note=doc.createElement('p');
  note.className='sb-loading page-ready-spinner';
  note.dataset.loading='true';
  note.setAttribute('role','status');
  note.setAttribute('aria-label','Loading '+label);
  root.dataset.pageLoading='true';
  root.prepend(note);
  return note;
 }
 const reveal=root=>{delete root.dataset.pageLoading;};
 const pending=new Map();let adminReady=false;
 async function optional(module,label){const root=doc.getElementById('students-portal');const notice=doc.createElement('p');notice.className='sb-loading';notice.setAttribute('role','status');notice.setAttribute('aria-label',label);root.prepend(notice);try{await import(module);notice.remove();return true;}catch{notice.className='';notice.textContent='We couldn’t load '+label+' just now. Check your connection and reopen this section.';return false;}}
 let adminPending=null;
 async function ensureAdmin(){if(adminReady)return true;if(!adminPending)adminPending=optional('./admin-portal.js?v=client-actions-without-reminders-1','Instructor dashboard').then(ok=>{adminReady=ok;adminPending=null;return ok;});return adminPending;}
 doc.addEventListener('click',async event=>{const button=event.target.closest?.('[data-portal-area="admin"]');if(!button||adminReady)return;event.preventDefault();event.stopImmediatePropagation();if(await ensureAdmin()&&win.location.hash.startsWith('#students-portal'))button.click();},true);
 async function assessment(){const root=doc.getElementById('assessment');if(!root)return;if(pending.has('assessment'))return;const note=markLoading(root,'assessment');const task=import('./placement-assessment.js?v=brief-personal-2');pending.set('assessment',task);try{await task;note.remove();}catch{pending.delete('assessment');note.className='';note.textContent='We couldn’t load your assessment just now. Check your connection and try again. ';const retry=doc.createElement('button');retry.type='button';retry.className='button light small';retry.textContent='Try again';retry.onclick=()=>{note.remove();assessment();};note.append(retry);}finally{delete note.dataset.loading;reveal(root);}}
 doc.addEventListener('assessment-open',assessment);

 async function load(){const key=win.location.hash.slice(1).split('/')[0],modules=groups[key];if(key==='assessment'){void assessment();return;}if(key==='students-portal'&&/^#students-portal\/teacher(?:\/french)?$/.test(win.location.hash))void ensureAdmin();if(!modules||pending.has(key))return;const root=doc.getElementById(key);if(!root)return;const spinner=markLoading(root,'page');const buttons=key==='students-portal'?[...root.querySelectorAll('[data-portal-area]')]:[];buttons.forEach(b=>b.disabled=true);
 const task=Promise.all(modules.map(async module=>{const loaded=await import(module);await loaded.pageReady;}));pending.set(key,task);try{await task;buttons.forEach(b=>b.disabled=false);if(key==='students-portal'&&(win.location.hash.startsWith('#students-portal/student')||win.location.hash==='#students-portal/calendar')&&root.querySelector('#client-portal')?.hidden)root.querySelector('[data-portal-area=client]')?.click();if(key==='students-portal'&&/^#students-portal\/teacher(?:\/french)?$/.test(win.location.hash)&&await ensureAdmin())root.querySelector('[data-portal-area=admin]')?.click();spinner.remove();}catch{pending.delete(key);spinner.className='';delete spinner.dataset.loading;spinner.textContent='We couldn’t load this section just now. Check your connection and try again. ';const retry=doc.createElement('button');retry.type='button';retry.className='button light small';retry.textContent='Try again';retry.onclick=()=>{spinner.remove();void load();};spinner.append(retry);}finally{reveal(root);buttons.forEach(b=>b.disabled=false);}}
 const warmMotivation=()=>{if((!win.location.hash||win.location.hash==='#home')&&!doc.hidden)void import('./home-gallery.js?v=ready-hub-1').catch(()=>{});};const scheduleWarmMotivation=()=>{if(win.navigator?.connection?.saveData||/^(?:slow-)?2g$/.test(win.navigator?.connection?.effectiveType||''))return;if(win.requestIdleCallback)win.requestIdleCallback(warmMotivation,{timeout:5000});else win.setTimeout(warmMotivation,1500);};const hero=doc.querySelector('#home .coaching-photo img');if(hero&&!hero.complete)hero.addEventListener('load',scheduleWarmMotivation,{once:true});else scheduleWarmMotivation();doc.addEventListener('pointerover',event=>{if(event.target.closest?.('[data-open-view="daily-quote"],a[href*="/learn/daily-quotes/"]'))warmMotivation();},{passive:true});
 win.addEventListener('hashchange',load);void load();if(doc.querySelector('#assessment-dialog')?.open)void assessment();
}
if(typeof document!=='undefined')initializeFeatureLoader(document,window);
