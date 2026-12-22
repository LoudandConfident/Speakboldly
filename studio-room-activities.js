import {createStudioConversation} from './studio-conversation.js?v=coaching-audio-1';
import {roleplayScenarios} from './studio-activities-data.js?v=coaching-audio-1';
import {studioElements} from './studio-activity-tools.js?v=monthly-studio-1';
import {createShadowingFlow} from './studio-shadowing-flow.js?v=coaching-audio-1';
import {createMonthlyStory} from './studio-monthly-story.js?v=story-speaking-input-1';

export function createRoomActivities(doc,room){
 if(room==='voice')return createShadowingFlow(doc);
 if(room==='story')return createMonthlyStory(doc);
 const {el,button}=studioElements(doc),win=doc.defaultView;
 const root=el('section',null,'studio-activities studio-activities-roleplay');
 const modes=el('div',null,'studio-activity-toolbar'),label=el('label','Difficulty'),mode=el('select');
 mode.append(new win.Option('Easy','easy'),new win.Option('Hard','hard'));label.append(mode);modes.append(label);
 const grid=el('div',null,'studio-activity-grid'),extraGrid=el('div',null,'studio-activity-grid');
 const more=el('details',null,'studio-more-scenarios'),activity=el('section',null,'studio-activity-body');
 more.append(el('summary','More situations'),extraGrid);
 const title=el('h3','Roleplay Room'),intro=el('p','Pick a situation and practise a short conversation.','studio-roleplay-intro');
 let conversation=null,previousCard;
 function stop(){conversation?.destroy();conversation=null;}
 function open(){
  stop();activity.hidden=true;activity.replaceChildren();grid.hidden=more.hidden=modes.hidden=intro.hidden=title.hidden=false;
 }
 function start(scenario,card){
  stop();
  previousCard=card;grid.hidden=more.hidden=modes.hidden=intro.hidden=title.hidden=true;activity.hidden=false;
  conversation=createStudioConversation(doc,{scenario,cefr:mode.value==='easy'?'A2':'B2'});
  const back=button('Back to scenarios',backToChoices);
  activity.replaceChildren(back,conversation.root);
  back.focus({preventScroll:true});
 }
 function backToChoices(){open();previousCard?.focus();}
 for(const [index,scenario] of roleplayScenarios.entries()){
  const card=button('',()=>start(scenario,card));card.className='studio-activity-card';
  const image=el('img');image.src=scenario.image;image.alt='';image.loading='lazy';
  const body=el('div');body.append(el('strong',scenario.title),el('span',scenario.description),el('small',scenario.minutes+' min'));
  card.append(image,body);(index<4?grid:extraGrid).append(card);
 }
 root.append(title,intro,modes,grid,more,activity);
 open();
 return {root,open,stop,back(){if(activity.hidden)return false;backToChoices();return true;}};
}
