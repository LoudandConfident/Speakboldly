import {readyAccentVoice} from './english-accents.js';

export function bookAccentControl(doc,{label,play,stop,legacy=false,onlyAccent}){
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
 const accents=[['en-US','Play US English'],['en-GB','Play UK English']];
 for(const [code,text] of [...accents.filter(([code])=>!onlyAccent||code===onlyAccent),...(legacy?[['legacy','Play existing practice audio']]:[])]){
  const choice=doc.createElement('button');
  choice.type='button';
  choice.textContent=text;
  choice.onclick=async()=>{
   status.textContent='';
   try{
    if(!await play(button,code)){status.textContent=code==='legacy'?'Practice audio is unavailable.':'This voice is unavailable for this track.';return;}
    menu.hidePopover();
   }catch{status.textContent='Audio could not play. Try again.';}
  };
  menu.append(choice);
 }
 menu.append(status);
 button.onclick=()=>{
  if(button.dataset.playing==='true'){stop();return;}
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
 wrap.append(button,menu);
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
