// One visible copyright for teaching pages, Beyond and generated documents.
export const SITE_COPYRIGHT='© 2026 Speak Boldly. All rights reserved.';
export function renderSiteFooter(className='page-signature',tag='footer'){
 return '<'+tag+' data-nosnippet class="'+className+'" aria-label="'+SITE_COPYRIGHT+'"><small><span class="site-copyright-brand">© 2026 Speak Boldly.</span> <span class="site-copyright-rights">All rights reserved.</span></small></'+tag+'>';
}
