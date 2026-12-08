import {helpIcon} from './ui-help.js';
import {openDailyFun} from './daily-fun.js?v=split-humour-1';
export function createRealEnglishExtras(doc){const aside=doc.createElement('aside');aside.className='real-english-side';aside.setAttribute('aria-label','Fun Corner');const fun=createHumourCircle(doc,'expression');aside.append(fun,helpIcon(doc,'About Fun Corner','Build a small English habit: watch the monthly video or try Today’s Reading. Reflect on the main idea, useful expressions and pronunciation. Either activity works; this is practice for you.'));return aside;}

export function createHumourCircle(doc,kind){
 const circle=doc.createElement('button');
 circle.type='button';
 circle.className='button light real-english-fun';
 circle.textContent=kind==='punchline'?'Punch line':'Fun Corner';
 circle.onclick=()=>openDailyFun(doc,new doc.defaultView.Date(),kind);
 return circle;
}
