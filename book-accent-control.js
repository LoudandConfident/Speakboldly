import {readyAccentVoice} from './english-accents.js';

export function bookAccentControl(doc,{label,play,stop,legacy=false,onlyAccent,recorded=[],direct=false}){
 const wrap=doc.createElement('span');
 wrap.className='book-accent-control';
 const button=doc.createElement('button');
 button.type='button';
 button.className='book-inline-listen';
 button.dataset.title=label;
 button.setAttribute('aria-label','Listen to '+label);
 const icon=doc.createElement('span');
 icon.className='book-audio-icon';
 icon.setAttribute('aria-hidden','true');
 button.append(icon);
 const menu=doc.createElement('div');
 menu.className='book-accent-menu';
 menu.setAttribute('popover','auto');
 menu.setAttribute('aria-label','Voice for '+label);
 const status=doc.createElement('p');
 status.setAttribute('role','status');
 const accents=[['en-US','US English'],['en-GB','UK English']].filter(([code])=>!onlyAccent||code===onlyAccent);
 const recordings=accents.filter(([code])=>recorded.includes(code)).map(([code,text])=>[code,'Play '+text]);
 if(legacy)recordings.push(['legacy','Play track']);
 const choices=recordings.length?recordings:accents.map(([code,text])=>[code,'Device read-aloud · '+text]);
 const start=async(code)=>{
  status.textContent='';
  try{
   if(!await play(button,code)){status.textContent='Audio could not play. Try again.';return;}
   if(menu.matches(':popover-open'))menu.hidePopover();
  }catch{status.textContent='Audio could not play. Try again.';}
 };
 for(const [code,text] of choices){
  const choice=doc.createElement('button');
  choice.type='button';
  choice.textContent=text;
  choice.onclick=()=>start(code);
  menu.append(choice);
 }
 menu.append(status);
 if(direct||recordings.length===1)wrap.append(status);
 button.onclick=()=>{
  if(button.dataset.playing==='true'){stop();return;}
  if(direct&&choices.length){void start(choices[0][0]);return;}
  if(recordings.length===1){void start(recordings[0][0]);return;}
  if(menu.matches(':popover-open')){menu.hidePopover();return;}
  status.textContent='';
  const box=button.getBoundingClientRect();
  const win=doc.defaultView;
  const left=Math.max(8,Math.min(box.left,win.innerWidth-228));
  if(win.innerHeight-box.bottom>180){
   menu.style.top=box.bottom+4+'px';
   menu.style.bottom='auto';
  }else{
   menu.style.top='auto';
   menu.style.bottom=win.innerHeight-box.top+4+'px';
  }
  menu.style.left=left+'px';
  menu.showPopover();
 };
 wrap.prepend(button);
 wrap.append(menu);
 return wrap;
}

export async function bookAccentSpeech(win,text,accent){
 if(!text||!win.speechSynthesis||!win.SpeechSynthesisUtterance)return null;
 const voice=await readyAccentVoice(win.speechSynthesis,accent);
 if(!voice)return null;
 const utterance=new win.SpeechSynthesisUtterance(text);
 utterance.voice=voice;
 utterance.lang=accent;
 utterance.rate=.9;
 return utterance;
}
