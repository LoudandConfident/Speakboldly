import {speakBoldlyBrandForDate} from './seasonal-brand.js?v=new-year-27-1';
export const PROGRAM_OFFER_DELAY_MS=2000;
export function programOfferSeason(now=new Date()){
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const month=day.find(part=>part.type==='month').value;
 if(month==='12'&&day.find(part=>part.type==='day').value==='31')return {name:'New Year',title:'Happy New Year!',intro:'Celebrate with',percent:5,code:'CHRISTMAS5'};
 if(month!=='01'&&speakBoldlyBrandForDate(now).season==='christmas')return {name:'Christmas',title:'Ho Ho Ho!',intro:'Our Christmas gift to you is',percent:5,code:'CHRISTMAS5'};
 return month==='11'?{name:'Thanksgiving',title:'A little Thanksgiving thank-you!',intro:'We’re so grateful for you!'}:{name:'',title:'A little something extra!',intro:'Your next step deserves a little encouragement.'};
}
export function initializeProgramOffer(doc){
 const programs=doc.querySelector('#courses');if(!programs||doc.getElementById('program-offer-dialog'))return;
 const win=doc.defaultView,dialog=doc.createElement('dialog');
 dialog.id='program-offer-dialog';dialog.className='program-offer-dialog action-popup';
 dialog.setAttribute('aria-labelledby','program-offer-title');
 dialog.setAttribute('aria-describedby','program-offer-description');
 dialog.innerHTML='<button type="button" class="popup-close" aria-label="Close Thanksgiving offer">×</button><p class="offer-eyebrow">SPEAK BOLDLY · THANKSGIVING</p><h2 id="program-offer-title">A little Thanksgiving thank-you!</h2><div class="christmas-offer-wreath" aria-hidden="true" hidden></div><p id="program-offer-description">We’re so grateful for you! Enjoy an <strong>extra 10% off</strong> our currently discounted program prices.</p><a class="button offer-whatsapp" href="https://wa.me/201283786904?text=Hi%2C%20I%27d%20like%20to%20book%20a%20program%20with%20the%20Thanksgiving%20extra%2010%25%20discount." target="_blank" rel="noopener noreferrer">Book on WhatsApp ↗</a><button type="button" class="offer-browse">Explore programs first</button>';
 function updateCopy(){
  const offer=programOfferSeason(),christmas=offer.name==='Christmas';
  const seasonalDiscount=Boolean(offer.code);
  const wreath=dialog.querySelector('.christmas-offer-wreath');
  const claim=dialog.querySelector('.offer-whatsapp');
  dialog.querySelector('.popup-close').ariaLabel='Close '+(offer.name?offer.name+' ':'')+'offer';
  dialog.querySelector('.offer-eyebrow').textContent='SPEAK BOLDLY'+(offer.name?' · '+offer.name.toUpperCase():'');
  dialog.querySelector('h2').textContent=offer.title;
  wreath.hidden=!christmas;
  if(christmas&&!wreath.innerHTML){
   const branches=Array.from({length:18},(_,index)=>'<span style="--branch-angle:'+(index*20)+'deg"></span>').join('');
   wreath.innerHTML=branches+'<strong>'+offer.percent+'%<small>OFF</small></strong>';
  }
  dialog.querySelector('#program-offer-description').innerHTML=seasonalDiscount
   ?offer.intro+' <strong>'+offer.percent+'% off Speak Boldly programs.</strong>'
   :offer.intro+' Enjoy an <strong>extra 10% off</strong> our currently discounted program prices.';
  claim.textContent=seasonalDiscount?'Claim '+offer.percent+'% off on WhatsApp':'Book on WhatsApp ↗';
  const message=seasonalDiscount
   ?'Hi, I’d like to book a program with the '+offer.percent+'% '+offer.name+' offer ('+offer.code+').'
   :'Hi, I’d like to book a program with the '+(offer.name?offer.name+' ':'')+'extra 10% discount.';
  claim.href='https://wa.me/201283786904?text='+encodeURIComponent(message);
 }
 updateCopy();doc.addEventListener('seasonal-themes-changed',updateCopy);
 doc.body.append(dialog);let wasVisible=false,timer=null,eligible=false,shown=false;
 const close=()=>dialog.close();dialog.querySelector('.popup-close').onclick=close;dialog.querySelector('.offer-browse').onclick=close;dialog.querySelector('.offer-whatsapp').addEventListener('click',close);
 dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)close();}});
 const cancel=()=>{win.clearTimeout(timer);timer=null;eligible=false;};
 const showIfReady=()=>{if(!eligible||shown||programs.hidden||doc.hidden||doc.querySelector('dialog[open]'))return;shown=true;dialog.showModal();};
 const schedule=()=>{cancel();if(wasVisible&&!shown&&!doc.hidden)timer=win.setTimeout(()=>{timer=null;eligible=true;showIfReady();},PROGRAM_OFFER_DELAY_MS);};
 const update=()=>{const visible=!programs.hidden;if(visible&&!wasVisible){wasVisible=true;shown=false;schedule();}else if(!visible){wasVisible=false;shown=false;cancel();if(dialog.open)close();}};
 new win.MutationObserver(update).observe(programs,{attributes:true,attributeFilter:['hidden']});
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)cancel();else schedule();});
 doc.addEventListener('close',event=>{if(event.target!==dialog&&eligible&&!shown)win.requestAnimationFrame(showIfReady);},true);
 win.addEventListener('pagehide',cancel);win.addEventListener('pageshow',schedule);
 update();
}
if(typeof document!=='undefined')initializeProgramOffer(document);
