import {helpIcon} from './ui-help.js';
import {initializeRewards as initializeDailyWheel} from './reward-wheel-discounts.js?v=open-offers-1';
import {safeRewardShareUrl} from './reward-wheel-model.js?v=wheel-vouchers-128';
export {WHEEL_PRIZES} from './reward-wheel-model.js?v=wheel-vouchers-128';
export function shareAndEarnUrl(value){const source=safeRewardShareUrl(value);return '/share-and-earn/'+(source==='https://speakboldly.space/programs/'?'':'?source='+encodeURIComponent(source));}
export function initializeRewards(doc){
 if(doc.querySelector('[data-share-earn-page]'))return initializeDailyWheel(doc);
 const contact=doc.querySelector('#contact');
 if(!contact||doc.documentElement.dataset.rewardsInitialized)return;
 doc.documentElement.dataset.rewardsInitialized='true';
 const el=(tag,text,cls)=>{const node=doc.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node;};
 const social=contact.querySelector('.contact-whatsapp-actions'),orbit=contact.querySelector('.contact-orbit'),row=el('div','','contact-social-row'),rail=el('aside','','contact-promotion-rail');
 const launcher=contact.querySelector('a.reward-circle')||el('a','Share & Earn','reward-circle');
 launcher.href=shareAndEarnUrl();launcher.target='_blank';launcher.rel='noopener noreferrer';
 Object.assign(launcher.style,{display:'inline-flex',alignItems:'center',justifyContent:'center',textAlign:'center',textDecoration:'none'});
 if(social){social.before(row);row.append(social,rail);if(orbit)rail.append(orbit);rail.append(launcher,helpIcon(doc,'How Share & Earn works','Open the wheel in a new tab. You can spin once a day. After a win, offers return after 90 days on this browser. Contact your coach on WhatsApp to claim an offer.'));const faq=contact.querySelector('.contact-faq');if(faq&&!faq.closest('.contact-faq-footer'))rail.append(faq);}
 doc.addEventListener('sb-reward-share',event=>{launcher.href=shareAndEarnUrl(event.detail?.source);});return {launcher};
}
