import {SITE_COPYRIGHT,renderSiteFooter} from './site-footer.js';
import {BACK_ARROW} from './back-control.js';
import {renderSeasonalFlourish} from './seasonal-flourish.js?v=christmas-119';
// One wordmark, header and footer design for every Beyond destination.
export const BEYOND_FOOTER_LINES=Object.freeze([SITE_COPYRIGHT]);
export const BEYOND_MARK='/literatespace/beyond-mark.svg?v=1';
const TEACHING_MARK='<img class="teaching-return-logo" src="/sb-logo-green.svg?v=dark-green" alt="" width="32" height="32" data-sb-seasonal-logo>';
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderBeyondHeader(section='',parent='/literatespace/'){
 const destination=parent==='/literatespace/'?'Beyond home':'The Monthly Edit';
 const path=section?'<nav class="beyond-context-row" aria-label="Within Beyond"><a class="beyond-context-back sb-back-control" href="'+escape(parent)+'" aria-label="Back to '+destination+'">'+BACK_ARROW+'<span>'+escape(destination)+'</span></a><span class="beyond-space-section" aria-current="location">'+escape(section)+'</span></nav>':'';
 const teaching='<a class="beyond-space-switch" href="/#home" aria-label="Back to Speak Boldly">'+TEACHING_MARK+'<span class="beyond-switch-label"><span>Back to</span><span>Speak Boldly</span></span></a>';
 return '<header class="beyond-space-header">'+
  '<a class="beyond-space-wordmark" href="/literatespace/" aria-label="Beyond home"><img src="'+BEYOND_MARK+'" alt="" width="38" height="38"><span>Beyond</span></a>'+
  '<span class="beyond-seasonal-accent" aria-hidden="true">'+renderSeasonalFlourish('christmas')+'</span>'+teaching+path+'</header>';
}
export function renderBeyondFooter(tag='footer'){
 return renderSiteFooter('beyond-space-footer',tag);
}
