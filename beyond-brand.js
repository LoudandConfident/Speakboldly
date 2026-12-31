import './literatespace/beyond-season.js?v=new-year-27-1';
import {renderBeyondHeader,renderBeyondFooter} from './beyond-shell.js?v=back-links-1';
import {applySpeakBoldlyBrand} from './seasonal-brand.js?v=new-year-27-1';
// The blog lives inside Beyond; teaching navigation remains in the teaching space.
export function initializeBeyondBrand(doc){
 const root=doc.querySelector('#boldly-notes');if(!root||doc.querySelector('#beyond-blog-header'))return;const win=doc.defaultView;
 const template=doc.createElement('template');template.innerHTML=renderBeyondHeader('Bold Blog');const header=template.content.firstElementChild;header.id='beyond-blog-header';header.classList.add('beyond-blog-header');header.hidden=true;
 doc.body.insertBefore(header,doc.querySelector('main'));root.querySelector('.beyond-blog-wordmark')?.remove();const footer=root.querySelector('[data-blog-footer]');if(footer){footer.classList.remove('page-signature');footer.classList.add('beyond-space-footer');footer.innerHTML=renderBeyondFooter('div').replace(/^<div[^>]*>|<\/div>$/g,'');}
 // Change every browser-tab icon together: competing PNG/SVG declarations can
 // otherwise leave the previous space's logo cached after navigation.
 const icons=[...doc.head.querySelectorAll('link[rel~="icon"]')];
 if(!icons.length){const icon=doc.createElement('link');icon.rel='icon';doc.head.append(icon);icons.push(icon);}
 let activeBrand=null;
 function update(){
  const back=header.querySelector('.sb-back-control'),parts=win.location.hash.split('/');
  const article=parts[0]==='#boldly-notes'&&Boolean(parts[1]);
  back.href=article?'/blog/':'/literatespace/';
  back.setAttribute('aria-label',article?'Back to Bold Blog':'Back to Beyond home');
  back.querySelector('span').textContent=article?'Bold Blog':'Beyond home';
  header.querySelector('.beyond-space-section').textContent=article?'Article':'Bold Blog';
  back.onclick=article?event=>{if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;event.preventDefault();win.location.hash='boldly-notes';}:null;
  const active=!root.hidden;header.hidden=!active;doc.body.classList.toggle('beyond-blog-active',active);if(activeBrand===active)return;activeBrand=active;if(!active){applySpeakBoldlyBrand(doc);return;}for(const icon of icons){icon.href='/literatespace/beyond-mark.svg?v=1';icon.type='image/svg+xml';icon.sizes='any';}}
 new win.MutationObserver(update).observe(root,{attributes:true,attributeFilter:['hidden']});win.addEventListener('hashchange',update);update();
}
if(typeof document!=='undefined')initializeBeyondBrand(document);
