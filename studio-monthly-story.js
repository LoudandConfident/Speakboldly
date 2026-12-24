import {cycleIndex} from './portal-content-cycle.js';
import {createStudioRecorder,studioElements} from './studio-activity-tools.js?v=monthly-studio-1';
import {cairoMissionDate} from './daily-mission-data.js';

const stories={
 '2026-12':{
  title:'The Light Across the Water',genre:'Mystery',art:'observatory',music:'mystery',
  episodes:[
   ['A lantern in the dark','Leila arrives at an empty observatory after dark.','A lantern is burning beside a locked cabinet.','Someone lit the lantern. But who?','deserted observatory · unattended lantern · locked cabinet'],
   ['The turning key','Leila finds the shape of a star on a stair.','Inside the cabinet, a key turns in the air.','The key turns towards the sea.','etched symbol · brass cabinet · suspended key'],
   ['The signal','The telescope is pointing at the dark water.','Across the harbour, a light flashes three times.','The telescope begins to turn by itself.','telescope · harbour · repeating signal'],
   ['Beyond the mirror','A mirror shows a door Leila cannot see in the room.','Leila uses the key. Someone is waiting in the morning light.','Leila finally understands who was keeping the light on. What do you think happens next?','reflection · concealed door · recognition']
  ]
 },
 '2027-01':{
  title:'The Last Tram Under the River',genre:'Fantasy',art:'tram',music:'fantasy',
  episodes:[
   ['One more departure','Nadia reaches the tram yard after sunset.','One tram rings its bell. No driver is inside.','The tram opens its doors for Nadia.','tram depot · copper carriage · unexplained bell'],
   ['A ticket made of glass','Nadia finds a glass ticket on a seat.','The tram goes over the river with no tracks.','A new stop appears in the middle of the river.','glass ticket · suspended tracks · unfamiliar route'],
   ['The passenger','A woman in an orange scarf gets on at the floating stop.','Under the water, Nadia can see the lights of a town.','The passenger asks Nadia for the glass ticket.','floating platform · submerged town · stranger'],
   ['The seed of a city','Nadia puts the glass ticket in a brass slot.','At sunrise, the tram is back. Nadia gives the passenger a glowing seed.','The two strangers leave with the life of a town in their hands. Tell the complete story in your own words.','brass slot · first light · glowing seed']
  ]
 }
};
export function storyEpisode(date){
 const month=date.slice(0,7);
 const [year,monthNumber]=month.split('-').map(Number);
 const lineup=Object.values(stories);
 const story=lineup[cycleIndex(year*12+monthNumber-1-(2026*12+11),lineup.length)];
 const unlocked=Math.min(3,Math.floor((Number(date.slice(8))-1)/7));
 return {month,story,unlocked};
}

const speakingCues={
 observatory:[
  ['What makes the room seem empty even though someone has been there?','If you were Leila, would you open the cabinet or look for the person who lit the lantern?'],
  ['Which two clues connect the staircase to the cabinet?','Why might the key point towards the sea? Give one possible explanation.'],
  ['What do you notice about the number of flashes and the direction of the telescope?','Is the light a warning or an invitation? Give one detail to support your idea.'],
  ['What can Leila see in the mirror that she cannot see in the room?','Who might have been keeping the light on? Use two earlier clues to explain your theory.']
 ],
 tram:[
  ['What does Nadia hear and what is unusual about the tram?','If you were Nadia, would you get on? Explain what would make you hesitate.'],
  ['What is unusual about the ticket and the tram’s route?','Why might the tram stop over the river? Give one possible explanation.'],
  ['Who gets on the tram and what does she ask Nadia for?','Would you give the stranger the ticket? Explain what you would need to know first.'],
  ['What happens when Nadia puts the ticket in the slot?','What might the glowing seed mean for the town? Use an earlier detail to support your explanation.']
 ]
};

export function createMonthlyStory(doc){
 const win=doc.defaultView,{el,button}=studioElements(doc);
 const root=el('section',null,'studio-linked-flow studio-monthly-story');
 const head=el('h2','Story Room'),controls=el('div',null,'studio-linked-settings');
 const label=el('label','Difficulty'),mode=el('select');
 mode.append(new win.Option('Easy','easy'),new win.Option('Hard','hard'));label.append(mode);
 const music=el('audio');music.loop=true;music.preload='none';music.volume=.32;
 const sound=button('Play soundtrack',async()=>{
  if(!music.paused){music.pause();return;}
  try{await music.play();}catch{musicStatus.textContent='The soundtrack could not play. You can still continue the story.';}
 });
 const musicStatus=el('p',null,'studio-feedback-status');musicStatus.setAttribute('role','status');
 music.onplay=()=>{sound.textContent='Pause soundtrack';musicStatus.textContent='';};
 music.onpause=()=>{sound.textContent='Play soundtrack';};
 controls.append(label,sound);
 const content=el('section',null,'studio-story-installment');
 const nav=el('nav',null,'studio-flow-nav');nav.setAttribute('aria-label','Story episodes');
 const header=el('header',null,'studio-exercise-header');
 const settings=el('details',null,'studio-session-tools');
 settings.append(el('summary','Difficulty & soundtrack'),controls,music,musicStatus);
 header.append(head,settings);
 root.append(header,nav,content);
 let state=null,week=0,panel=0,recorder=null,resetAnnouncement='',previousScene=null;
 const drafts=new Map();
 const stopResponse=()=>{recorder?.stop();recorder=null;};
 function render(){
  stopResponse();
  const {month,story,unlocked}=state;
  previousScene=null;
  settings.hidden=!story;
  content.replaceChildren();
  nav.replaceChildren();
  if(!story){content.append(el('h3','A new story is being prepared'),el('p','Check back for the next monthly story.'));return;}
  for(let i=0;i<4;i++){
   const control=button('Week '+(i+1),()=>{
    if(week===i)return;
    week=i;panel=0;render();
    nav.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
   });
   control.disabled=i>unlocked;control.setAttribute('aria-pressed',String(i===week));nav.append(control);
  }
  const [title,first,second,cliffhanger,language]=story.episodes[week];
  const hard=mode.value==='hard';
  const cues=speakingCues[story.art][week];
  const brief=el('p',hard?'Retell the events, then explain one theory using a detail from the story. Aim for 60–90 seconds.':
   'Try three or four sentences. Use the plan below and speak for up to a minute.');
  content.append(el('p',story.genre+' · Week '+(week+1)+' of 4','studio-flow-counter'),el('h3',story.title),el('h4',title));
  const stage=el('div',null,'studio-cinematic-stage'),navigation=el('div',null,'studio-flow-nav');
  content.append(stage,navigation);
  function showPanel(){
   stopResponse();
   stage.replaceChildren();navigation.replaceChildren();
   if(panel<2){
    const description=panel===0?first:second;
    const figure=el('figure'),image=el('img');
    image.src='/images/studio/monthly/'+story.art+'-'+String(week*2+panel).padStart(2,'0')+'.webp';
    image.alt=description;
    figure.append(image,el('figcaption',description));
    const notice=el('p',panel===0?cues[0]:cues[1],'studio-scene-cue');
    notice.prepend(el('strong',panel===0?'Notice: ':'Say what you think: '));
    stage.append(figure,notice);
    if(panel>0)navigation.append(button('Previous scene',()=>{panel--;showPanel();}));
    navigation.append(button(panel===0?'Next scene':'Continue to your summary',()=>{panel++;showPanel();}));
   }else{
    const ending=el('div',null,'studio-to-be-continued');
    ending.append(el('p',cliffhanger),el('strong',week===3?'The End':'To Be Continued'));
    if(week<3){
     const date=new Date(month+'-'+String((week+1)*7+1).padStart(2,'0')+'T12:00:00Z');
     ending.append(el('small','Week '+(week+2)+' opens '+new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',timeZone:'UTC'}).format(date)+'.'));
    }
    const work=el('section',null,'studio-story-summary');
    const prompt=el('label','Write your summary'),answer=el('textarea');
    const draftKey=month+':'+week;
    answer.value=drafts.get(draftKey)||'';
    answer.rows=5;answer.maxLength=2400;
    answer.oninput=()=>drafts.set(draftKey,answer.value);
    prompt.append(answer);
    const result=el('p',resetAnnouncement,'studio-feedback-status');result.setAttribute('role','status');
    resetAnnouncement='';
    recorder=createStudioRecorder(doc,{labels:['your story summary'],duration:mode.value==='easy'?60:180,
     beforeRecord:()=>music.pause(),onTranscript:text=>{answer.value=text;drafts.set(draftKey,text);},onRecord:()=>{result.textContent='Your spoken summary is ready to play.';}});
    const plan=el('ol',null,'studio-speaking-plan');
    for(const line of hard?['“At first, it seemed that …”','“The turning point came when …”','“One possible explanation is … because …”']:
     ['“First, …”','“Then, …”','“At the end, …”','“I think …”'])plan.append(el('li',line));
    const phrases=el('details',null,'studio-story-help');
    const recap=el('ul');
    for(const fact of [first,second,cliffhanger])recap.append(el('li',fact));
    phrases.append(el('summary','Story clues & useful words'),recap,el('p',language),el('p',cues[1]));
    work.append(el('h4','Tell the story so far'),brief,plan,phrases);
    const writing=el('details',null,'studio-writing-zone');
    writing.append(el('summary','Write or edit my notes'),prompt,button('Review my written summary',()=>{
     if(!answer.value.trim()){result.textContent='Write a few sentences first, or record your summary below.';answer.focus();return;}
     result.textContent='Read your summary once more. Keep the events in order and make the final moment clear.';
    }));
    const recording=el('section',null,'studio-recording-zone');recording.append(el('h5','Say your summary aloud'),recorder.root);
    work.append(recording,result,writing);
    stage.append(ending,work);
    navigation.append(button('Replay the scenes',()=>{resetAnnouncement='';panel=0;showPanel();}));
   }
   stage.querySelector('figcaption, h4')?.setAttribute('tabindex','-1');
   stage.querySelector('figcaption, h4')?.focus({preventScroll:true});
  }
  previousScene=()=>{if(!panel)return false;panel--;showPanel();return true;};
  showPanel();
 }
 function open(){
  state=storyEpisode(cairoMissionDate(new win.Date()));
  music.pause();mode.value='easy';panel=0;week=state.unlocked;
  if(state.story)music.src='/audio/studio/'+state.story.music+'-score.mp3';
  render();
 }
 mode.onchange=()=>{panel=0;render();};
 function stop(){music.pause();stopResponse();drafts.clear();content.replaceChildren();}
 win.addEventListener('pagehide',stop);
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)music.pause();});
 open();
 return {root,open,stop,back:()=>previousScene?.()||false};
}
