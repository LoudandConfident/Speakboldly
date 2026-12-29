import {SITE_COPYRIGHT,renderSiteFooter} from './site-footer.js';
import {BACK_ARROW} from './back-control.js';
import {renderSeasonalFlourish} from './seasonal-flourish.js?v=christmas-119';
// One wordmark, header and footer design for every Beyond destination.
export const BEYOND_FOOTER_LINES=Object.freeze([SITE_COPYRIGHT]);
export const BEYOND_MARK='/literatespace/beyond-mark.svg?v=1';
const TEACHING_MARK='<img class="teaching-return-logo" src="/sb-logo-green.svg?v=dark-green" alt="" width="32" height="32" data-sb-seasonal-logo>';
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderBeyondHeader(section='',parent='/literatespace/'){
 const back=section?'<a class="beyond-context-back sb-back-control" href="'+escape(parent)+'" aria-label="'+(parent==='/literatespace/'?'Back to Beyond':'Back to The Monthly Edit')+'">'+BACK_ARROW+'<span>Go Back</span></a>':'';
 const teaching='<a class="beyond-space-switch" href="/#home">'+TEACHING_MARK+'<span>Back to Speak Boldly</span></a>';
 return '<header class="beyond-space-header">'+back+
  '<a class="beyond-space-wordmark" href="/literatespace/" aria-label="Beyond home"><img src="'+BEYOND_MARK+'" alt="" width="38" height="38"><span>Beyond</span></a>'+
  '<span class="beyond-seasonal-accent" aria-hidden="true">'+renderSeasonalFlourish('christmas')+'</span>'+
  (section?'<span class="beyond-space-section">'+escape(section)+'</span>':'')+teaching+'</header>';
}
export function renderBeyondFooter(tag='footer'){
 return renderSiteFooter('beyond-space-footer',tag);
}
