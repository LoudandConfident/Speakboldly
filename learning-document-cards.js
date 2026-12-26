import {listeningIcon} from './listening-icon.js';
import {createSeriesCover} from './student-book-series.js?v=level-photos-1';
export function learningDocumentTitle(title){const original=String(title||'Document').replace(/\s*\[SB-folder:[a-z-]+\]\s*/g,' ').replace(/\bBerlitz\b\s*/gi,'').trim();if(/^Level (?:1[0-2]|[1-9]) Book$/i.test(original))return original;return original.replace(/\.(pdf|docx?|pptx?|png|webp|gif|jpe?g|mp3|wav|m4a|ogg|aac|flac|mp4|webm)$/i,'').replace(/[_]+/g,' ').replace(/^level[\s-]*(?:1[0-2]|[1-9])[\s:–—-]+/i,'').replace(/^(?:main book|book|activit(?:y|ies)|audio|listening|practice)\s*[—–:-]\s*/i,'').trim()||original;}
export function isLearningBook(item){const title=String(item.sourceName||item.title||'');if(/\b(?:worksheet|workbook|exercise|choose|complete|test|exam|activit(?:y|ies)|practice)\b/i.test(title))return false;return /\b(?:main book|novel|reader|drama|little women)\b/i.test(title)||(learningDocumentCategory(item)==='material'&&learningDocumentPart(item)==='book');}
export function learningDocumentLevel(item){const match=String(item.title||'').match(/(?:^|[^a-z0-9])level[\s_-]*(1[0-2]|[1-9])(?:[^0-9]|$)/i);return match?Number(match[1]):null;}
export function learningDocumentPart(item){const title=String(item.title||'');const marker=title.match(/^Level[\s_-]*(?:1[0-2]|[1-9])\s*[—:-]\s*(Main Book|Book|Activit(?:y|ies)|Audio|Listening|Practice)\s*[—:-]/i)?.[1]?.toLowerCase();if(marker==='book'||marker==='main book')return 'book';if(marker==='audio'||marker==='listening'||/\.(?:mp3|wav|m4a|ogg|aac|flac|mp4|webm)$/i.test(title))return 'audio';if(marker?.startsWith('activit')||marker==='practice'||/\bactivit(?:y|ies)\b/i.test(title))return 'activity';return 'book';}
export function studentBookResourceKind(item){
 const descriptor=[item.sourceName,item.title,item.folderPath].filter(Boolean).join(' ');
 if(/\b(?:next chapter kit|next level kit|preparation kit|chapter preview|prepare for (?:your |the )?next (?:chapter|level))\b/i.test(descriptor))return 'kit';
 if(/\b(?:glossary|vocabulary list|grammar (?:notes|guide|reference)|transcript|reading text|reference sheet|word list|flashcards|phonetic chart)\b/i.test(descriptor))return 'resources';
 const part=learningDocumentPart(item);
 if(part==='audio')return part;
 return part==='activity'||/\bworkbook\b/i.test(descriptor)?'activity':null;
}
export function learningDocumentCategory(item){const title=String(item.title||'');if(item.section==='exercises')return 'exercises';if(item.section==='levels'&&/^Level[\s_-]*(?:1[0-2]|[1-9])\s*[—:-]\s*(Main Book|Book|Activit(?:y|ies)|Audio)\s*[—:-]/i.test(title))return 'material';if(/\bexaminations?\b/i.test(title))return 'exams';if(/\blistening\b/i.test(title))return 'listening';if(/\bactivit(?:y|ies)\b/i.test(title))return item.section==='levels'?'material':'practice';return /\bexercises?|comprehension\b/i.test(title)?'exercises':item.section==='levels'?'material':null;}
export function learningDocumentPreview(url){try{const parsed=new URL(url);if(parsed.protocol!=='https:'&&!['localhost','127.0.0.1'].includes(parsed.hostname))return null;if(parsed.hostname==='drive.google.com'){const id=parsed.pathname.match(/\/d\/([a-zA-Z0-9_-]+)/)?.[1]||parsed.searchParams.get('id');if(id&&/^[a-zA-Z0-9_-]+$/.test(id))return 'https://drive.google.com/thumbnail?id='+encodeURIComponent(id)+'&sz=w600';}if(/\.(png|webp|gif|jpe?g|webp|gif)(?:$|\?)/i.test(url))return url;}catch{}return null;}
export function createLearningDocumentCard(doc,item,open){
const card=doc.createElement('article');card.className='learning-document-card'+(!item.enabled?' learning-document-closed':'');
if(learningDocumentPart(item)==='audio'&&!/\.(mp4|webm)$/i.test(item.title)&&!String(item.mimeType||'').startsWith('video/')){
 const title=doc.createElement('h4');
 const name=learningDocumentTitle(item.title);
 title.textContent=name;
 if(item.enabled){
  const listen=doc.createElement('button');
  listen.type='button';
  listen.className='button light small';
  listen.setAttribute('aria-label','Listen to '+name);
  listen.append(listeningIcon(doc));
  listen.onclick=open;
  title.append(' ',listen);
 }else{
  const status=doc.createElement('p');
  status.textContent='Closed by your instructor';
  card.append(title,status);
  return card;
 }
 card.append(title);
 return card;
}
const control=doc.createElement(item.enabled?'button':'div');control.className='learning-document-preview';if(item.enabled){control.type='button';control.setAttribute('aria-label','Open '+learningDocumentTitle(item.title));control.onclick=open;}
const preview=item.enabled&&!item.series?learningDocumentPreview(item.url):null;
if(item.series)control.classList.add('learning-book-cover');
const fallback=()=>{
 if(item.series){control.replaceChildren(createSeriesCover(doc,item.series,item.openActivity));return;}
 const panel=doc.createElement('span');
 panel.className='learning-document-placeholder';
 panel.textContent=item.enabled?'Open document to view':'Stay Tuned';
 control.replaceChildren(panel);
};
if(preview){
 const img=doc.createElement('img');
 img.src=preview;img.alt='';img.loading='lazy';img.decoding='async';img.onerror=fallback;
 control.append(img);
}else fallback();
const name=doc.createElement('h4');name.textContent=learningDocumentTitle(item.title);name.title=learningDocumentTitle(item.title);const status=doc.createElement('p');status.textContent=item.enabled?(item.studentBook?(item.openActivity?'Open activity book':'Open student book'):isLearningBook(item)?'Open student book ↗':learningDocumentPart(item)==='audio'?'Play audio':'Open activity'):'Closed by your instructor';card.append(control,name,status);return card;
}

