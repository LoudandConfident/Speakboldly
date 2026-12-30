import {GUIDE_TOPICS,guideReply,safeGuideHref} from './site-guide-data.js?v=60-minute-sessions-1';
const ROBOT='<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M16 4v4M13.5 4h5M5 16H3v7h2m22-7h2v7h-2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><rect x="6" y="9" width="20" height="18" rx="6" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="17" r="2" fill="currentColor"/><circle cx="20" cy="17" r="2" fill="currentColor"/><path d="M12 23h8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
export function initializeSiteGuide(doc){
 if(doc.getElementById('sb-site-guide'))return;
 const win=doc.defaultView,el=(tag,text,cls)=>{const node=doc.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node;};
 const robot=()=>{const mark=el('span',null,'sb-bot-mark');mark.innerHTML=ROBOT;mark.setAttribute('aria-hidden','true');return mark;};
 const root=el('aside',null,'sb-site-guide');root.id='sb-site-guide';
 const launcher=el('button',null,'sb-guide-launcher');launcher.type='button';launcher.setAttribute('aria-label','Open SB Bot');launcher.setAttribute('aria-controls','sb-guide-panel');launcher.setAttribute('aria-expanded','false');launcher.append(robot(),el('span','SB Bot','sb-guide-launcher-label'));
 const panel=el('section',null,'sb-guide-panel');panel.id='sb-guide-panel';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-labelledby','sb-guide-title');
 const header=el('div',null,'sb-guide-header'),heading=el('div',null,'sb-guide-heading'),title=el('h2','SB Bot');title.id='sb-guide-title';heading.append(robot(),title);
 const close=el('button','×','sb-guide-close');close.type='button';close.setAttribute('aria-label','Close SB Bot');header.append(heading,close);
 const log=el('div',null,'sb-guide-messages');log.setAttribute('role','log');log.setAttribute('aria-live','polite');log.setAttribute('aria-label','SB Bot conversation');
 const form=el('form'),input=el('textarea'),send=el('button','Send');input.rows=1;input.dir='auto';input.maxLength=500;input.required=true;input.placeholder='Type your question…';input.setAttribute('aria-label','Your question');send.type='submit';form.append(input,send);
 panel.append(header,log,form,el('p','Automated website guide · your team is a message away.','sb-guide-note'));root.append(launcher,panel);doc.body.append(root);doc.body.classList.add('sb-site-guide-ready');
 let faqs=[],faqPromise=null,open=false,busy=false,conversation={},lastQuestion=null,suggestions=null;
 function questionChoices(values){const group=el('div',null,'sb-guide-topics');group.setAttribute('aria-label','Suggested questions');for(const question of values){const button=el('button',question);button.type='button';button.onclick=()=>ask(question);group.append(button);}return group;}
 function add(text,user=false,links=[],choices=[]){
  const row=el('div',null,user?'sb-guide-message sb-guide-user':'sb-guide-message');row.dataset.messageAuthor=user?'user':'bot';
  const author=el('div',null,'sb-guide-author');if(!user)author.append(robot());author.append(el('span',user?'You':'SB Bot'));const paragraph=el('p',text);paragraph.dir='auto';row.append(author,paragraph);
  if(links.length){const actions=el('div',null,'sb-guide-links');for(const item of links){const href=safeGuideHref(item.href,win.location.origin);if(!href)continue;const a=el('a',item.label);a.href=href;const url=new URL(href,win.location.origin);if(url.protocol!=='mailto:'&&(url.origin!==win.location.origin||url.pathname.startsWith('/faqs/')||(/^\/learn\/.+/.test(win.location.pathname)&&/^\/learn\/.+/.test(url.pathname)&&url.pathname!==win.location.pathname))){a.target='_blank';a.rel='noopener noreferrer';}actions.append(a);}row.append(actions);}
  if(choices.length)row.append(questionChoices(choices));log.append(row);while(log.children.length>48)log.firstElementChild.remove();return row;
 }
 function revealQuestion(){if(!open||!lastQuestion?.isConnected)return;const offset=lastQuestion.getBoundingClientRect().top-log.getBoundingClientRect().top+log.scrollTop-8;log.scrollTop=Math.max(0,offset);}
 function layout(){const viewport=win.visualViewport,height=viewport?.height||win.innerHeight,keyboardOffset=Math.max(0,win.innerHeight-height-(viewport?.offsetTop||0));root.style.setProperty('--sb-guide-viewport-height',height+'px');root.style.setProperty('--sb-guide-keyboard-offset',keyboardOffset+'px');win.requestAnimationFrame(revealQuestion);}
 async function loadFaq(){if(faqPromise)return faqPromise;const controller=new win.AbortController(),timer=win.setTimeout(()=>controller.abort(),4000);faqPromise=win.fetch(new URL('/faqs/content.json',win.location.origin),{signal:controller.signal}).then(response=>{if(!response.ok)throw Error('FAQ unavailable');return response.json();}).then(value=>{faqs=Array.isArray(value)?value:[];}).catch(()=>{}).finally(()=>win.clearTimeout(timer));return faqPromise;}
 async function ask(value){
  const text=String(value).trim().slice(0,500);if(!text||busy)return;busy=true;send.disabled=true;if(suggestions)suggestions.open=false;
  lastQuestion=add(text,true);win.requestAnimationFrame(revealQuestion);
  try{await loadFaq();const reply=guideReply(text,faqs,conversation);conversation=reply.next||{};add(reply.text,false,reply.links||[],reply.choices||[]);}
  finally{busy=false;send.disabled=false;win.requestAnimationFrame(revealQuestion);}
 }
 function toggle(value,focus=true){
  if(open===value)return;
  open=value;panel.hidden=!open;launcher.setAttribute('aria-expanded',String(open));doc.body.classList.toggle('sb-bot-open',open);
  if(open){if(!log.children.length){add('Hi! I’m SB Bot, your automated Speak Boldly guide. Choose a question below or type your own.');suggestions=el('details',null,'sb-guide-suggestions');suggestions.open=true;suggestions.append(el('summary','Suggested questions'),questionChoices(GUIDE_TOPICS));log.append(suggestions);}loadFaq();layout();if(win.matchMedia?.('(pointer:fine)').matches)input.focus({preventScroll:true});}
  else{delete root.dataset.typing;if(focus)launcher.focus({preventScroll:true});}
 }
 launcher.onclick=()=>toggle(!open);close.onclick=()=>toggle(false);
 form.onsubmit=event=>{event.preventDefault();if(busy||!form.reportValidity()||!input.value.trim())return;const text=input.value;input.value='';input.style.height='';ask(text);};
 input.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing){event.preventDefault();form.requestSubmit();}});
 input.addEventListener('input',()=>{input.style.setProperty('height','auto','important');input.style.setProperty('height',Math.min(90,input.scrollHeight)+'px','important');});
 input.addEventListener('focus',layout);input.addEventListener('blur',layout);
 panel.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();toggle(false);}});
 win.visualViewport?.addEventListener('resize',layout);win.visualViewport?.addEventListener('scroll',layout);win.addEventListener('resize',layout);
 let scheduled=false;
 function update(){scheduled=false;const beyond=doc.body.classList.contains('beyond-blog-active')||/^\/(literatespace|beyond-words|blog)(\/|$)/.test(win.location.pathname)||Boolean(doc.querySelector('#beyond:not([hidden])'));const phone=win.matchMedia('(max-width:680px)').matches,guideVisible=Boolean(doc.querySelector('#home:not([hidden]),#contact:not([hidden]),#courses:not([hidden])'));const hide=beyond||(phone&&!guideVisible)||Boolean(doc.querySelector('dialog[open],.mobile-menu-toggle[aria-expanded=true]'));root.hidden=hide;if(hide&&open)toggle(false,false);}
 const schedule=()=>{if(!scheduled){scheduled=true;win.requestAnimationFrame(update);}};new win.MutationObserver(records=>{if(records.some(record=>!root.contains(record.target)))schedule();}).observe(doc.body,{subtree:true,attributes:true,attributeFilter:['hidden','class','open','aria-expanded']});win.addEventListener('hashchange',schedule);win.addEventListener('popstate',schedule);win.addEventListener('resize',schedule);update();layout();
}
if(typeof document!=='undefined')initializeSiteGuide(document);
