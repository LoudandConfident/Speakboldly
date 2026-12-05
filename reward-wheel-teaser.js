import {speakBoldlyBrandForDate} from './seasonal-brand.js?v=christmas-122';
import {helpIcon} from './ui-help.js';
import {rewardRequest} from './rewards-api.js?v=wheel-vouchers-128';
import {WHEEL_VERSION,WHEEL_PRIZES,WHEEL_SECTORS,WHEEL_STORAGE_KEY,WHEEL_DEVICE_KEY,WHEEL_PENDING_KEY,readWheelResult,rememberWheelResult,wheelIdentity,safeRewardShareUrl,rewardWhatsAppUrl,wheelRestAngle,validWheelResult} from './reward-wheel-model.js?v=wheel-vouchers-128';
export {WHEEL_PRIZES} from './reward-wheel-model.js?v=wheel-vouchers-128';
export function shareAndEarnUrl(value){const source=safeRewardShareUrl(value);return '/share-and-earn/'+(source==='https://speakboldly.space/programs/'?'':'?source='+encodeURIComponent(source));}
export function initializeRewards(doc){
 const contact=doc.querySelector('#contact'),page=doc.querySelector('[data-share-earn-page]');if((!contact&&!page)||doc.documentElement.dataset.rewardsInitialized)return;
 doc.documentElement.dataset.rewardsInitialized='true';const win=doc.defaultView;
 const el=(tag,text,cls)=>{const node=doc.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node;};
 if(!page){
  const social=contact.querySelector('.contact-whatsapp-actions'),orbit=contact.querySelector('.contact-orbit'),row=el('div','','contact-social-row'),rail=el('aside','','contact-promotion-rail'),launcher=el('a','Share & earn','reward-circle');launcher.href=shareAndEarnUrl();launcher.target='_blank';launcher.rel='noopener noreferrer';launcher.setAttribute('aria-label','Share and earn · opens in a new tab');Object.assign(launcher.style,{display:'inline-flex',alignItems:'center',justifyContent:'center',textAlign:'center',textDecoration:'none'});
  if(social){social.before(row);row.append(social,rail);if(orbit)rail.append(orbit);rail.append(launcher,helpIcon(doc,'How Share & Earn works','Open Share & Earn in a new tab. Share a public Speak Boldly link, enter your email and spin once. Your device and email then wait two months. Winners receive a personal voucher valid for 48 hours, with a WhatsApp reservation button. Your coach confirms eligibility; offers cannot be combined.'));const faq=contact.querySelector('.contact-faq');if(faq&&!faq.closest('.contact-faq-footer'))rail.append(faq);}
  launcher.addEventListener('click',()=>{for(const popup of doc.querySelectorAll('dialog[open]'))popup.close();});doc.addEventListener('sb-reward-share',event=>{launcher.href=shareAndEarnUrl(event.detail?.source);});return {launcher};
 }
 const dialog=el('section','','reward-dialog reward-wheel-dialog reward-wheel-active share-earn-content');dialog.id='share-and-earn-wheel';dialog.setAttribute('aria-labelledby','reward-wheel-title');
 const title=el('h1','A little boldness. A lovely surprise.');title.id='reward-wheel-title';const intro=el('p','','reward-wheel-intro');
 const layout=el('div','','reward-wheel-layout'),stage=el('div','','reward-wheel-stage'),disc=el('div','','reward-wheel-disc');disc.setAttribute('role','img');disc.setAttribute('aria-label','Five outcomes: 7% off your current level; enrol in your current level for 10% off the following one; bring a friend for 3,500 EGP each; three levels for 10,000 EGP; or good luck next time.');
 for(let i=0;i<WHEEL_SECTORS.length;i++){const prize=WHEEL_PRIZES[i],label=el('span','','reward-wheel-label'),[main,...rest]=prize.short.split('\n');label.style.setProperty('--sector-angle',(i+.5)*(360/WHEEL_SECTORS.length)+'deg');label.dataset.prize=prize.id;label.append(el('b',main),el('small',rest.join('\n')));disc.append(label);}
 // The logo stays outside the rotating disc.
 const hub=el('strong','','reward-wheel-hub'),logo=el('img');logo.src=speakBoldlyBrandForDate().logo;logo.alt='Speak Boldly';logo.setAttribute('data-sb-seasonal-logo','');hub.append(logo);stage.append(disc,hub);
 const controls=el('div','','reward-wheel-controls'),offers=el('details','','reward-wheel-offers'),offerSummary=el('summary','What’s on the wheel?'),prizes=el('ul','','reward-wheel-prizes');
 // Read current/following offers in that order without moving saved wheel sectors.
 for(const id of ['current-level','next-level','friend','three-levels','next-time']){const prize=WHEEL_PRIZES.find(p=>p.id===id),item=el('li');item.dataset.prize=id;item.append(doc.createTextNode(prize.title));if(prize.enrolledOnly)item.append(el('small','Enrolled learners'));prizes.append(item);}offers.append(offerSummary,prizes);
 const enrolment=el('fieldset','','reward-enrolment');enrolment.append(el('legend','Are you already enrolled?'));const enrolmentOptions=el('div','','reward-enrolment-options');
 for(const [value,copy]of [['new','New here'],['enrolled','Already enrolled']]){const label=el('label'),input=el('input');input.type='radio';input.name='reward-enrolment';input.value=value;label.append(input,doc.createTextNode(copy));enrolmentOptions.append(label);}enrolment.append(enrolmentOptions);
 const emailLabel=el('label','Your email','reward-voucher-email'),email=el('input');email.type='email';email.name='reward-email';email.required=true;email.maxLength=254;email.autocomplete='email';email.inputMode='email';email.placeholder='you@example.com';const emailNote=el('small','Win an offer? Your 48-hour voucher goes here.');emailNote.id='reward-email-note';email.setAttribute('aria-describedby',emailNote.id);emailLabel.append(email,emailNote);
 const eligibility=el('p','Choose your status to see the available offers.','reward-eligibility-note');eligibility.setAttribute('aria-live','polite');
 const share=el('button','Share a Speak Boldly link','button light small');share.type='button';const sourceLink=el('a','Open the page to share','reward-share-link');sourceLink.href='https://speakboldly.space/programs/';sourceLink.target='_blank';sourceLink.rel='noopener';
 const sharedLabel=el('label','','reward-shared-confirmation'),shared=el('input');shared.type='checkbox';shared.name='reward-shared';sharedLabel.append(shared,doc.createTextNode('I’ve shared a public Speak Boldly link.'));
 const spin=el('button','Spin the wheel','button reward-spin-button');spin.type='button';spin.disabled=true;const status=el('p','','reward-wheel-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const result=el('section','','reward-wheel-result');result.hidden=true;const resultTitle=el('h3'),resultCopy=el('p'),reference=el('p','','reward-result-reference'),deliveryNote=el('p','','reward-delivery-note'),claim=el('a','Reserve on WhatsApp','button small');claim.target='_blank';claim.rel='noopener noreferrer';result.append(resultTitle,resultCopy,reference,deliveryNote,claim);
 controls.append(enrolment,emailLabel,eligibility,offers,share,sourceLink,sharedLabel,spin,status,result);layout.append(stage,controls);
 const rules=el('p','One spin per device and email, then a two-month wait. Winning vouchers must be reserved within 48 hours. Your coach confirms eligibility. Offers cannot be combined.','reward-wheel-rules');dialog.append(title,intro,layout,rules);page.replaceChildren(dialog);
 let source=safeRewardShareUrl(new URL(win.location.href).searchParams.get('source')),saved=null,spinning=false,ready=false,timer=null,activity=0,deviceId='',storage;sourceLink.href=source;try{storage=win.localStorage;}catch{}
 const identity=()=>win.crypto.randomUUID();
 const learnerStatus=()=>enrolment.querySelector('input:checked')?.value;
 const dateLabel=value=>new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',day:'numeric',month:'short',year:'numeric'}).format(new Date(value));
 function resetWheel(){disc.style.setProperty('--wheel-duration','0s');disc.style.setProperty('--wheel-rotation','0deg');disc.removeAttribute('aria-busy');}
 function syncEligibility(){const value=learnerStatus();for(const node of [...disc.children,...prizes.children]){const prize=WHEEL_PRIZES.find(item=>item.id===node.dataset.prize);node.dataset.eligible=String(!prize.enrolledOnly||value!=='new');}eligibility.textContent=value==='new'?'10% on the following level after enrolling, three-level offer, or good luck next time.':value==='enrolled'?'Use your enrolled email. Your coach confirms eligibility.':'Choose your status to see the available offers.';spin.disabled=!ready||!shared.checked||!value||!email.value.trim()||!email.validity.valid||spinning||Boolean(saved);}
 function hideEntry(){spin.hidden=true;sharedLabel.hidden=true;enrolment.hidden=true;emailLabel.hidden=true;eligibility.hidden=true;result.hidden=false;}
 function showCooldown(value){saved=value;spinning=false;ready=false;hideEntry();resultTitle.textContent='Good luck next time!';resultCopy.textContent='You’ve already had your spin. Come back on '+dateLabel(value.nextEligibleAt)+' for another chance.';reference.hidden=true;deliveryNote.hidden=true;claim.hidden=true;claim.removeAttribute('href');status.textContent='Your next spin opens on '+dateLabel(value.nextEligibleAt)+'.';resetWheel();}
 function showResult(value){saved=value;spinning=false;hideEntry();const prize=value.offer;resultTitle.textContent=prize.title;resultCopy.textContent=prize.description;reference.hidden=Boolean(prize.noReward);reference.textContent='Voucher: '+value.reference;deliveryNote.hidden=Boolean(prize.noReward);const expired=value.expiresAt&&Date.parse(value.expiresAt)<=Date.now();
  deliveryNote.textContent=expired?'This voucher’s 48-hour reservation window has ended.':value.mailStatus==='sent'?'Your voucher was sent to '+value.emailMasked+'. Reserve within 48 hours using the button in your email.':'Your voucher is saved. Email delivery could not yet be confirmed; your coach can check it on WhatsApp.';
  claim.hidden=Boolean(prize.noReward||expired);if(!claim.hidden)claim.href=rewardWhatsAppUrl(value);else claim.removeAttribute('href');status.textContent=prize.noReward?'Your next spin opens on '+dateLabel(value.nextEligibleAt)+'.':expired?'Voucher expired.':'Claim by '+dateLabel(value.expiresAt)+' · see your email for the exact Cairo time.';disc.removeAttribute('aria-busy');
 }
 async function restore(){
  const turn=activity;intro.textContent=speakBoldlyBrandForDate().season==='christmas'?'Share a little joy this Christmas. One spin. A little possibility.':'Share something useful. One spin. A little possibility.';resetWheel();saved=readWheelResult(storage);ready=false;
  if(saved){showCooldown(saved);return;}
  spin.hidden=false;sharedLabel.hidden=false;enrolment.hidden=false;emailLabel.hidden=false;eligibility.hidden=false;shared.checked=false;result.hidden=true;for(const input of enrolment.querySelectorAll('input'))input.checked=false;syncEligibility();status.textContent='Checking your next spin…';
  try{deviceId=wheelIdentity(storage,WHEEL_DEVICE_KEY,identity);const pending=storage.getItem(WHEEL_PENDING_KEY),response=await rewardRequest(doc,'wheelStatus',{deviceId,...(pending?{requestId:pending}:{})});if(turn!==activity||!dialog.isConnected)return;if(response.version!==WHEEL_VERSION)throw Error('Email vouchers are not ready just yet. Please try again soon.');
   if(response.status==='cooldown'){if(!Number.isFinite(Date.parse(response.nextEligibleAt)))throw Error('Your next spin could not be checked. Please try again.');showCooldown(response);}
   else if(response.result){if(!validWheelResult(response.result))throw Error('Your result could not be confirmed. Please try again using the same email.');saved=response.result;try{rememberWheelResult(storage,saved);}catch{}showResult(saved);}
   else if(response.status==='ready'){ready=true;status.textContent='Enter your email, share a link, then spin.';syncEligibility();}else throw Error('The wheel is taking a short break. Please try again soon.');
  }catch(error){if(turn===activity&&dialog.isConnected){ready=false;status.textContent=error.message;syncEligibility();}}
 }
 shared.onchange=syncEligibility;enrolment.onchange=syncEligibility;email.oninput=syncEligibility;
 share.onclick=async()=>{source=safeRewardShareUrl(source);sourceLink.href=source;try{if(win.navigator.share){await win.navigator.share({title:'Speak Boldly',url:source});status.textContent='Shared. Tick the box when you’re ready to spin.';}else{await win.navigator.clipboard.writeText(source);status.textContent='Link copied. Share it, then tick the box to spin.';}}catch(error){if(error.name!=='AbortError')status.textContent='Open the page above and share its link, then tick the box to spin.';}};
 spin.onclick=async()=>{
  if(!ready||spinning||!shared.checked||!learnerStatus()||!email.reportValidity())return;const turn=activity;spinning=true;spin.disabled=true;enrolment.disabled=true;email.disabled=true;shared.disabled=true;status.textContent='Saving your spin and preparing your voucher…';
  try{const requestId=wheelIdentity(storage,WHEEL_PENDING_KEY,identity),response=await rewardRequest(doc,'wheelSpin',{requestId,deviceId,email:email.value.trim(),enrolment:learnerStatus(),shared:true,source:safeRewardShareUrl(source)});
   if(response.version!==WHEEL_VERSION)throw Error('Your voucher could not be confirmed. Please try again using the same email.');
   if(response.status==='cooldown'){if(!Number.isFinite(Date.parse(response.nextEligibleAt)))throw Error('Please reopen the wheel to check your next spin.');if(turn===activity&&dialog.isConnected)showCooldown(response);return;}
   if(!validWheelResult(response.result))throw Error('Your voucher could not be confirmed. Try again with the same email; your spin will be kept.');saved=response.result;try{rememberWheelResult(storage,saved);}catch{}
   if(turn!==activity||!dialog.isConnected)return;if(response.reused){resetWheel();showResult(saved);return;}
   result.hidden=true;status.textContent='A little suspense…';resetWheel();void disc.offsetWidth;const reduced=win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;disc.setAttribute('aria-busy','true');disc.style.setProperty('--wheel-duration',reduced?'0s':'3.2s');disc.style.setProperty('--wheel-rotation',(360*5+wheelRestAngle(saved.sector))+'deg');timer=win.setTimeout(()=>{timer=null;if(turn===activity&&dialog.isConnected)showResult(saved);},reduced?40:3300);
  }catch(error){if(turn===activity&&dialog.isConnected){spinning=false;resetWheel();status.textContent=error.message;syncEligibility();}}
  finally{enrolment.disabled=false;email.disabled=false;shared.disabled=false;}
 };
 function interrupt(){activity++;win.clearTimeout(timer);timer=null;spinning=false;enrolment.disabled=false;email.disabled=false;shared.disabled=false;resetWheel();}
 win.addEventListener('pagehide',interrupt);win.addEventListener('pageshow',event=>{if(event.persisted){interrupt();restore();}});
 win.addEventListener('storage',event=>{if(event.key===WHEEL_STORAGE_KEY&&dialog.isConnected&&!spinning){interrupt();restore();}});
 doc.addEventListener('visibilitychange',()=>{if(!doc.hidden&&dialog.isConnected&&!spinning&&saved&&Date.parse(saved.nextEligibleAt)<=Date.now()){interrupt();restore();}});
 doc.addEventListener('sb-reward-share',event=>{source=safeRewardShareUrl(event.detail?.source);sourceLink.href=source;});
 restore();return {root:dialog};
}
