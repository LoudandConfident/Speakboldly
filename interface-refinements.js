import './seasonal-brand.js?v=new-year-27-1';
import './home-header-doodles.js?v=new-year-27-1';
import './monthly-home-theme.js?v=new-year-27-1';
import './seasonal-pages.js?v=new-year-27-1';
import './program-offer.js?v=new-year-27-1';
import './beyond-brand.js?v=back-links-1';
import './learning-card-groups.js?v=dashboard-stories-1';
import './teaching-refinements.js?v=same-tab-112';
import {initializeFixedPageHelp} from './fixed-page-help.js?v=studio-help-1';
import {helpIcon} from './ui-help.js';
import './site-guide.js?v=60-minute-sessions-1';
const doc=document;
// Reuse established artwork, retaining the original SVG speech bubbles.
const rail=doc.querySelector('.contact-promotion-rail');if(rail&&!rail.querySelector('.sb-help'))rail.append(helpIcon(doc,'About Spin to Win','You can spin once a day. After a win, offers return after 90 days on this browser. Contact your coach on WhatsApp to claim a winning offer.'));
// Corner help positions are fixed by CSS, independent of scrolling.

for(const node of doc.querySelectorAll('[data-get-code],.get-code'))node.querySelector('.step-number,.how-step-number')?.remove();
const reviews=doc.querySelector('#reviews');if(reviews&&!reviews.querySelector('.reviews-divider-art')){const art=reviews.querySelector('.reviews-spark-art')?.cloneNode(true);if(art){art.classList.add('reviews-divider-art');reviews.querySelector('.page-signature')?.before(art);}}

initializeFixedPageHelp(document);
