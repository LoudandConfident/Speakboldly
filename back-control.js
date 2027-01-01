export const BACK_ARROW='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m10 7-5 5 5 5m-5-5h8a6 6 0 0 1 6 6"/></svg>';
const escape=value=>String(value).replace(/[&"<>]/g,character=>({'&':'&amp;','"':'&quot;','<':'&lt;','>':'&gt;'}[character]));
export function renderBackLink(href,label){
 return '<a class="sb-back-control" href="'+escape(href)+'" aria-label="'+escape(label)+'">'+BACK_ARROW+'</a>';
}
