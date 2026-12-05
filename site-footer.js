// One visible copyright for teaching pages, Beyond and generated documents.
export const SITE_COPYRIGHT='© 2026 Speak Boldly. All rights reserved.';
export function renderSiteFooter(className='page-signature',tag='footer'){
 return '<'+tag+' data-nosnippet class="'+className+'" aria-label="'+SITE_COPYRIGHT+'"><small>'+SITE_COPYRIGHT+'</small></'+tag+'>';
}
