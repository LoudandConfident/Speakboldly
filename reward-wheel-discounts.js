import {speakBoldlyBrandForDate} from './seasonal-brand.js?v=january-7';
import {spinRewardWheel,WHEEL_REWARDS,eligibleWheelSegments} from './reward-wheel-offers.js?v=wheel-offers-140';

export function initializeRewards(doc){
 const page=doc.querySelector('[data-share-earn-page]');if(!page||page.dataset.rewardsInitialized)return;page.dataset.rewardsInitialized='true';const win=doc.defaultView;
 const el=(tag,text,cls)=>{const node=doc.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node;};
 const title=el('h1','Spin to win');title.id='reward-wheel-title';page.classList.add('share-earn-content');page.setAttribute('aria-labelledby',title.id);
 const note=el('p','One chance to win every two days. After a win, offers return after 90 days on this browser.','wheel-intro');
 const layout=el('div',null,'wheel-offer-layout'),stage=el('div',null,'reward-wheel-stage'),wheel=el('div',null,'reward-wheel-disc'),sectorSize=360/WHEEL_REWARDS.length;stage.setAttribute('role','img');stage.setAttribute('aria-label',WHEEL_REWARDS.map(reward=>reward.label+(reward.enabled?'':'; preview only, not available to win')).join('. '));
 const colors=['#d5ed98','#dce8c6','#acc4a5','#e4e8d8','#e5dbb9','#c8d8bb','#e8e7df','#efede5','#e2e4dc'];wheel.style.background='conic-gradient('+colors.map((color,index)=>color+' '+(index*sectorSize)+'deg '+((index+1)*sectorSize)+'deg').join(',')+')';
 for(const [index,reward]of WHEEL_REWARDS.entries()){
  const label=el('span',null,'reward-wheel-label');label.style.setProperty('--sector-angle',((index+.5)*sectorSize)+'deg');label.dataset.reward=reward.id;label.dataset.enabled=String(reward.enabled);label.title=reward.label+(reward.enabled?'':' — not available yet');label.append(el('b',reward.heading),el('small',reward.detail));
  if(!reward.enabled){const lock=el('span',null,'wheel-prize-lock');lock.innerHTML='<svg viewBox="0 0 16 18" fill="none" aria-hidden="true"><path d="M4 7V5a4 4 0 0 1 8 0v2" stroke="currentColor" stroke-width="1.5"/><rect x="1" y="7" width="14" height="10" rx="2" stroke="currentColor" stroke-width="1.5"/></svg>';label.append(lock);}
  wheel.append(label);
 }
 const hub=el('strong',null,'reward-wheel-hub'),logo=el('img');logo.src=speakBoldlyBrandForDate().logo;logo.alt='Speak Boldly';logo.setAttribute('data-sb-seasonal-logo','');hub.append(logo);stage.append(wheel,hub);
 const controls=el('div',null,'wheel-offer-controls'),enrolment=el('fieldset',null,'wheel-learner-status');enrolment.append(el('legend','Are you already enrolled?'));const options=el('div',null,'wheel-status-options');
 for(const [value,label]of [['new','New here'],['enrolled','Already enrolled']]){const line=el('label'),input=el('input');input.type='radio';input.name='wheel-enrolment';input.value=value;line.append(input,doc.createTextNode(label));options.append(line);}enrolment.append(options);
 const eligibility=el('p','Choose your learner status before spinning.','wheel-eligibility');eligibility.setAttribute('role','status');
 const offers=el('details',null,'wheel-offer-details');offers.append(el('summary','What’s on the wheel?'));const list=el('ul');
 for(const reward of WHEEL_REWARDS.filter(reward=>reward.id!=='next-time-two')){const item=el('li');item.dataset.reward=reward.id;item.dataset.enabled=String(reward.enabled);item.append(el('span',reward.label));if(!reward.enabled)item.append(el('small','Not available yet','wheel-offer-tag'));else if(reward.enrolledOnly)item.append(el('small','Enrolled learners','wheel-offer-tag'));list.append(item);}offers.append(list);
 const spin=el('button','Spin the wheel','button reward-wheel-spin');spin.type='button';spin.disabled=true;
 const result=el('p',null,'reward-wheel-result');result.setAttribute('role','status');const claim=el('a','Contact us to claim your offer','reward-wheel-claim');claim.hidden=true;claim.target='_blank';claim.rel='noopener noreferrer';
 const lockedNote=el('p','The three grey sectors are previews: one month free Culture Corner, Daily Challenge or SB Studio. These prizes cannot be won yet.','wheel-locked-note');controls.append(enrolment,eligibility,offers,spin,result,claim);layout.append(stage,controls);page.replaceChildren(title,note,layout,lockedNote);
 let rotation=0,busy=false,activity=0,timer=null;const status=()=>enrolment.querySelector('input:checked')?.value;
 function sync(){const value=status(),eligible=new Set(eligibleWheelSegments({enrolled:value==='enrolled'}));for(const [index,reward]of WHEEL_REWARDS.entries()){wheel.children[index].dataset.eligible=String(eligible.has(index));list.querySelector('[data-reward="'+reward.id+'"]')?.setAttribute('data-eligible',String(eligible.has(index)));}spin.disabled=busy||!value;eligibility.textContent=value==='enrolled'?'Enrolled learners can win 10% off their following level. Your coach confirms eligibility.':value==='new'?'The 10% following-level offer is for enrolled learners. Other active offers remain available.':'Choose your learner status before spinning.';}
 enrolment.onchange=sync;sync();
 spin.onclick=async()=>{
  if(busy||!status())return;const ticket=++activity,enrolled=status()==='enrolled';busy=true;spin.disabled=true;enrolment.disabled=true;claim.hidden=true;claim.removeAttribute('href');result.textContent='A little suspense…';
  try{
   const {segment,won,reward}=await spinRewardWheel(win,{enrolled});if(ticket!==activity)return;
   const target=(360-(segment+.5)*sectorSize)%360,nextRotation=rotation+1080+(target-rotation%360+360)%360,duration=win.matchMedia('(prefers-reduced-motion: reduce)').matches?0:3200;wheel.style.setProperty('--wheel-duration',duration+'ms');wheel.style.setProperty('--wheel-rotation',nextRotation+'deg');rotation=nextRotation;
   if(duration)await new Promise(resolve=>{timer=win.setTimeout(()=>{timer=null;resolve();},duration);});if(ticket!==activity)return;
   result.textContent=won?'You won! '+reward.label+'. Your coach confirms enrolment and offer conditions.':reward.label+'.';
   if(won){const url=new URL('https://wa.me/201283786904');url.searchParams.set('text','Hi, I spun the reward wheel and got this offer: '+reward.label+'. '+(enrolled?'I’m already enrolled.':'I’m new here.')+' Please confirm my eligibility and reservation.');claim.href=url.href;claim.hidden=false;}
  }catch{if(ticket===activity)result.textContent='The wheel couldn’t save your spin. Please try again in a browser with site storage enabled.';}
  finally{if(ticket===activity){busy=false;enrolment.disabled=false;sync();}}
 };
}
