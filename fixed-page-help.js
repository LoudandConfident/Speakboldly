// Keep the page help control outside scrolling/animated page containers.
export function initializeFixedPageHelp(doc){
 if(doc.querySelector('#sb-fixed-page-help'))return;
 const win=doc.defaultView,button=doc.createElement('button');button.id='sb-fixed-page-help';button.type='button';button.textContent='?';button.hidden=true;button.setAttribute('aria-haspopup','dialog');const topLayer=typeof button.showPopover==='function';if(topLayer)button.setAttribute('popover','manual');doc.body.append(button);doc.body.classList.add('sb-fixed-help-ready');let target=null,queued=false,topics=[],proxied=new Set();
 const visible=element=>{if(!element||!element.isConnected)return false;for(let node=element;node&&node!==doc.body;node=node.parentElement){if(node.hidden||win.getComputedStyle(node).display==='none')return false;}return true;};
 const availableHelp=node=>Boolean(node&&!node.closest('dialog')&&visible(node)&&node.getClientRects().length);
 function update(){queued=false;let next=null,studioHelp=null;const root=doc.querySelector('#students-portal');
  const dashboard=root?.querySelector('#portal-content');
  if(visible(root)&&visible(dashboard)&&dashboard.dataset.accountRole){
   button.hidden=true;target=null;
   if(topLayer&&button.matches(':popover-open'))button.hidePopover();
   return;
  }
  if(visible(root)&&visible(dashboard)){
   const panel=[...root.querySelectorAll('[data-portal-panel]')].find(visible);
   if(panel)next=[...panel.querySelectorAll('.daily-fixed-help .sb-help-button,.real-english-side>.sb-help .sb-help-button,:scope>.section-guide')].find(availableHelp);
   else next=root.querySelector('.dashboard-help-circle');
   if(panel?.id==='portal-studio'&&availableHelp(next))studioHelp=next;
  }
  if(!next){const contact=doc.querySelector('#contact');if(visible(contact))next=contact.querySelector('.contact-promotion-rail>.sb-help .sb-help-button');}
  if(!availableHelp(next))next=[...doc.querySelectorAll('main .sb-help-button,main .section-guide,main .dashboard-help-circle')].find(availableHelp);
  topics=[...doc.querySelectorAll('main .sb-help-button,main .section-guide,main .dashboard-help-circle')].filter(availableHelp);if(studioHelp)topics=[studioHelp];else if(next&&!topics.includes(next))topics.unshift(next);
  const current=new Set(topics);for(const node of proxied)if(!current.has(node))node.removeAttribute('data-fixed-page-help');for(const node of current)node.setAttribute('data-fixed-page-help','true');proxied=current;target=visible(next)?next:null;const modalOpen=Boolean(doc.querySelector('dialog[open]'));button.hidden=!target||modalOpen;if(topLayer){try{if(target&&!modalOpen&&!button.matches(':popover-open'))button.showPopover();else if((!target||modalOpen)&&button.matches(':popover-open'))button.hidePopover();}catch{}}if(target){const label=target.getAttribute('aria-label')||'Help for this page';if(button.getAttribute('aria-label')!==label)button.setAttribute('aria-label',label);}
 }
 const activate=topic=>{if(typeof topic.onclick==='function')topic.onclick(new win.MouseEvent('click',{bubbles:true,cancelable:true,view:win}));else topic.click();};
 const schedule=()=>{if(!queued){queued=true;win.requestAnimationFrame(update);}};
 button.onclick=()=>{if(!target||!visible(target))return;if(topics.length<2){activate(target);return;}const dialog=doc.createElement('dialog');dialog.className='action-popup fixed-help-topics';const close=doc.createElement('button');close.type='button';close.className='popup-close';close.textContent='×';close.setAttribute('aria-label','Close page help');close.onclick=()=>dialog.close();const title=doc.createElement('h2');title.textContent='A little help';dialog.append(close,title);for(const topic of topics){const choice=doc.createElement('button');choice.type='button';choice.className='button light small';choice.textContent=topic.getAttribute('aria-label')||'Help for this page';choice.onclick=()=>{dialog.close();activate(topic);};dialog.append(choice);}dialog.addEventListener('close',()=>{dialog.remove();button.focus({preventScroll:true});},{once:true});doc.body.append(dialog);dialog.showModal();};
 doc.addEventListener('close',event=>{schedule();if(event.target.matches?.('.sb-help-popup,.section-guide-popup,.fixed-help-topics'))win.requestAnimationFrame(()=>{if(!button.hidden)button.focus({preventScroll:true});});},true);
 new win.MutationObserver(records=>{if(records.some(record=>record.target!==button))schedule();}).observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','class','style','open','aria-selected','data-account-role']});
 function pinViewport(){const viewport=win.visualViewport;button.style.setProperty('--help-visual-top',Math.max(0,viewport?.offsetTop||0)+'px');button.style.setProperty('--help-visual-right',Math.max(0,win.innerWidth-(viewport?.width||win.innerWidth)-(viewport?.offsetLeft||0))+'px');}
 win.visualViewport?.addEventListener('resize',pinViewport);win.visualViewport?.addEventListener('scroll',pinViewport);win.addEventListener('resize',pinViewport);pinViewport();
 win.addEventListener('hashchange',schedule);win.addEventListener('resize',schedule);win.addEventListener('pageshow',schedule);update();
}
