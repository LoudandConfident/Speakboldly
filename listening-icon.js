export function listeningIcon(doc){
 const namespace='http://www.w3.org/2000/svg';
 const icon=doc.createElementNS(namespace,'svg');
 icon.setAttribute('viewBox','0 0 24 24');
 icon.setAttribute('width','18');
 icon.setAttribute('height','18');
 icon.setAttribute('aria-hidden','true');
 icon.setAttribute('focusable','false');
 const path=doc.createElementNS(namespace,'path');
 path.setAttribute('d','M3 14v-2a9 9 0 0 1 18 0v2 M5 13h3v7H5a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2z M19 13h-3v7h3a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2z');
 path.setAttribute('fill','none');
 path.setAttribute('stroke','currentColor');
 path.setAttribute('stroke-width','2');
 path.setAttribute('stroke-linecap','round');
 path.setAttribute('stroke-linejoin','round');
 icon.append(path);
 return icon;
}
