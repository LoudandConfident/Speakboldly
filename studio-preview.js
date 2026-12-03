import {helpIcon} from './ui-help.js';
import {createCoachExcuses} from './coach-excuses.js?v=1';
import {createStudioConversation} from './studio-conversation.js?v=guide-132';
export function initializeStudioPreview(doc){
 const root=doc.querySelector('#portal-studio');let practice=null;
 function open(){if(!root||practice)return;root.removeAttribute('data-stay-tuned');root.classList.add('studio-open');root.replaceChildren();practice=createStudioConversation(doc);root.append(helpIcon(doc,'About SB Studio','Choose a scene and practise aloud. Guided practice follows prepared prompts. Try free AI runs a small model on your device and responds to your typed replies. It needs a compatible browser and an initial model download. There is no automatic pronunciation marking.'),practice.root);const fun=createCoachExcuses(doc,{excuses:['negotiating a coffee break with the microphone.','trying to persuade the silent letters to introduce themselves.','untangling the headphones. It’s a whole subplot.','giving the tongue twisters a little personal space.'],lead:'The microphone is ',heading:'ONE MORE EXCUSE?',note:'Try a scene. Say it differently. Come back for another conversation.'});fun.classList.add('studio-fun-status');root.append(fun);}
 if(root)new doc.defaultView.MutationObserver(()=>{if(root.hidden)practice?.stop();}).observe(root,{attributes:true,attributeFilter:['hidden']});return {open,lock(){practice?.stop();}};
}
