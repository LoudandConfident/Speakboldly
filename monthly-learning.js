import {cairoPortalDay,cultureFortnight,cycleDate,cycleIndex,portalMonth} from './portal-content-cycle.js?v=fortnight-2';
import {learningIntro,learningIllustration} from './learning-editorial.js';
import {createLearningStepHistory} from './learning-step-history.js?v=learning-back-1';
import {openSection} from './section-navigation.js?v=same-tab-112';
import {filmArtwork,filmPosterFallback} from './film-posters.js?v=fortnight-1';
import {cultureFilmLineup,novelDetails} from './culture-corner-data.js?v=fortnight-2';
import {createClearEnglishReading} from './clear-english-reading.js?v=natural-priority-21';
import {createHumourCircle} from './real-english-extras.js?v=split-humour-1';
import {createSceneDictation} from './scene-dictation.js?v=learning-hub-accounts-2';
// Curated listening pages from different sources. Rotation uses Cairo calendar months, not elapsed days.
export const MONTHLY_LEARNING_PAGES=[
  {
    "source": "BBC Learning English",
    "title": "BBC Learning English — Upper-intermediate",
    "url": "https://www.bbc.co.uk/learningenglish/english/hard_course",
    "brief": "Listen to various topics! Choose a lesson from this BBC course, listen for the main idea, and keep a few expressions you can use in your own conversations."
  },
  {
    "source": "TED Talks",
    "title": "10 ways to have a better conversation",
    "url": "https://www.ted.com/talks/celeste_headlee_10_ways_to_have_a_better_conversation",
    "brief": "Good conversations start with listening. Hear a different perspective, choose one idea that stays with you, and explain it in your own words."
  },
  {
    "source": "VOA Learning English",
    "title": "Short stories before bed",
    "url": "https://learningenglish.voanews.com/z/1581",
    "brief": "Consider yourself a toddler and listen as you go to bed. Pick a short story and let it play without stopping at every unfamiliar word. Follow the story before worrying about every detail."
  },
  {
    "source": "British Council LearnEnglish",
    "title": "Everyday conversations",
    "url": "https://learnenglish.britishcouncil.org/free-resources/general/audio-series/podcasts",
    "brief": "Spend some time with everyday English. Choose a podcast, listen to how people respond to each other, and borrow one expression for your next conversation."
  },
  {
    "source": "Easy English",
    "title": "English beyond the classroom",
    "url": "https://www.easyenglish.video/",
    "brief": "Real people do not all speak in the same way. Try a street interview and notice the pauses, reactions, and small phrases that make a conversation feel natural."
  },
  {
    "source": "Rachel’s English",
    "title": "Listen to the little sounds",
    "url": "https://rachelsenglish.com/explore/",
    "brief": "Words can sound different when they join together. Choose a free pronunciation video, listen closely to a short phrase, and try saying it with the speaker’s rhythm."
  },
  {
    "source": "Oxford Online English",
    "title": "Listen with a purpose",
    "url": "https://www.oxfordonlineenglish.com/free-english-listening-lessons",
    "brief": "Choose a listening lesson that interests you. Before pressing play, decide what you want to find out. Listen once for the answer, then again for useful language."
  },
  {
    "source": "TED-Ed",
    "title": "What does good listening look like?",
    "url": "https://www.ted.com/talks/ted_ed_4_things_all_great_listeners_know",
    "brief": "Listening is more than waiting for your turn to speak. Explore a short explanation, then choose one listening habit to practise in your next conversation."
  },
  {
    "source": "ELLLO",
    "title": "Different voices, different accents",
    "url": "https://www.elllo.org/english/",
    "brief": "English belongs to people from many places. Listen to a conversation with voices you are less familiar with. Focus on the message, and give your ears time to adjust."
  },
  {
    "source": "Speak English With Vanessa",
    "title": "Make room for everyday English",
    "url": "https://speakenglishwithvanessa.com/video-lessons/",
    "brief": "Choose a free lesson about something you might actually say. Practise a few phrases out loud, then change the examples so they describe your own life."
  },
  {
    "source": "Learn English with Bob the Canadian",
    "title": "See English in everyday life",
    "url": "https://www.youtube.com/@LearnEnglishwithBobtheCanadian",
    "brief": "Connect what you hear with the world around you. Pick a lesson about a familiar place or activity, and describe something similar from your own day."
  },
  {
    "source": "engVid",
    "title": "Follow your curiosity",
    "url": "https://www.engvid.com/english-lessons/",
    "brief": "You do not have to practise everything at once. Choose a free lesson that answers one question you have, and finish by making your own example."
  }
].map(page=>Object.freeze(page));
export const NATIVE_ROTATION_START='2027-02-01';
export function nativeSelection(now=new Date(),settings={}){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now),get=key=>parts.find(part=>part.type===key).value,day=get('year')+'-'+get('month')+'-'+get('day'),actualMonth=day.slice(0,7),frozen=day<NATIVE_ROTATION_START;
 const manual=settings.mode==='manual',offset=frozen?0:Math.max(0,(Number(get('year'))-2027)*12+Number(get('month'))-2)+1;
 const novelCycle=portalMonth(now);
 const novelIndex=cycleIndex(novelCycle.index-MONTHLY_NOVEL_START,MONTHLY_NOVELS.length);
 return {key:!manual&&frozen?'2026-10':actualMonth,link:manual?Math.max(0,Math.min(11,Number(settings.manualLink)||0)):offset%12,
  novel:manual?Math.max(0,Math.min(23,Number(settings.manualNovel)||0)):novelIndex,novelNext:novelCycle.next,
  listeningNext:frozen?new Date(NATIVE_ROTATION_START+'T00:00:00Z'):novelCycle.next,
  mode:manual?'manual':'automatic',frozen};
}
export function monthlyLearningPage(now=new Date(),settings={}){const selected=nativeSelection(now,settings);return {...MONTHLY_LEARNING_PAGES[selected.link],...selected,label:selected.mode==='manual'?'Selected by your instructor':selected.frozen?'Selected for you':new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',month:'long',year:'numeric'}).format(now)};}
export function monthlyLearningForKey(key){if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(key))throw new Error('Choose a valid month.');const date=new Date(key+'-01T12:00:00Z'),year=Number(key.slice(0,4)),month=Number(key.slice(5)),index=((year*12+month-1-(2026*12+9))%12+12)%12;return {...MONTHLY_LEARNING_PAGES[index],key,label:new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',month:'long',year:'numeric'}).format(date)};}
export function validateMonthlyPage(value){const page={};for(const [key,max]of [['source',150],['title',200],['url',2000],['brief',3000]]){if(typeof value?.[key]!=='string'||!value[key].trim()||value[key].trim().length>max)throw new Error('Check '+key+' (maximum '+max+' characters).');page[key]=value[key].trim();}const url=new URL(page.url);if(url.protocol!=='https:'||url.username||url.password||/[\s\\]/.test(page.url))throw new Error('Use a complete HTTPS link.');return page;}
export function monthlyFeature(doc,page){ const text=(tag,value)=>{const node=doc.createElement(tag);node.textContent=value;return node;};const feature=doc.createElement('article');feature.className='monthly-learning-feature';const month=text('p',page.label);month.className='eyebrow';const source=text('p',page.source);source.className='monthly-learning-source';const link=text('a','Visit this month’s page');link.className='button';link.href=page.url;link.target='_blank';link.rel='noopener noreferrer';link.setAttribute('aria-label','Visit '+page.title+' on '+page.source+' (opens in a new tab)');feature.append(month,text('h4',page.title),source,text('p',page.brief),link);return feature;}
import {MONTHLY_NOVELS,MONTHLY_NOVEL_START} from './novels-catalog.js?v=complete-simplified-library-24';

const bbcLessons=[
 ['Upper-intermediate English','hard_course','Choose a lesson and listen for the main idea. Pick one expression you could use in a conversation.'],
 ['English in a Minute','course/eiam','Choose a short lesson. Listen for the example, say it aloud and make your own sentence.'],
 ['Pronunciation','features/pronunciation','Choose one sound or example of connected speech. Listen, pause and repeat the example aloud.'],
 ['English You Need','course/english-you-need','Choose a lesson and explain one piece of advice in your own words.'],
 ['Lower-intermediate English','course/lower-intermediate','Choose a short lesson. Listen for the situation and note one useful everyday phrase.'],
 ['Towards Advanced','course/towards-advanced','Choose a lesson and listen for how the speaker signals a new point. Try the expression in a sentence.']
];

export function bbcMonthlyPick(now=new Date()){
 const {index,next}=portalMonth(now);
 const [title,path,brief]=bbcLessons[cycleIndex(index-(2026*12+11),bbcLessons.length)];
 return {title,brief,next,url:'https://www.bbc.co.uk/learningenglish/english/'+path};
}

export function initializeMonthlyLearning(doc){
 const root=doc.querySelector('#portal-monthly');if(!root)return {open(){},lock(){}};
 const win=doc.defaultView,endpoint=doc.querySelector('#client-sheet-connect')?.elements.endpoint.defaultValue;let current='',stamp='',timer,ticket=0,pending=false,lastChecked=0,settings={},filmSettings={},view=0,filmCheck=0;
 let showPage,sceneDictation,renderFilmShelf;
 new win.MutationObserver(()=>{if(root.hidden)sceneDictation?.stop();}).observe(root,{attributes:true,attributeFilter:['hidden']});
 const history=createLearningStepHistory(doc,'monthly',0,index=>{
  showPage?.(index);
  root.scrollIntoView({block:'start',behavior:'auto'});
 });
 doc.addEventListener('learning-step-back',event=>{
  if(event.detail!=='monthly')return;
  const reader=root.querySelector('.novel-reader:not([hidden])');
  if(reader?._closeReader){
   event.preventDefault();
   reader._closeReader();
  }else if(history.back()){
   event.preventDefault();
  }
 });
 const text=(tag,value)=>{const node=doc.createElement(tag);node.textContent=value;return node;};
 const cadence=value=>{const mark=text('small',value);mark.className='portal-content-cadence';return mark;};
 function render(page,message=''){
  const now=new win.Date(),readingDay=cairoPortalDay(now),bbc=bbcMonthlyPick(now);
  const selected=MONTHLY_NOVELS[page.novel||0],signature=JSON.stringify([{...page,key:undefined},selected,readingDay,cultureFortnight(now).period]);current=page.key;if(signature===stamp){const note=root.querySelector(':scope>.culture-status');if(note)note.textContent=message;return;}stamp=signature;sceneDictation?.stop();root.querySelector('.novel-reader')?._closeReader?.();root.querySelector('.clear-english-reading')?.destroy?.();
  root.classList.add('culture-editorial');
  root.replaceChildren();
  const main=text('div','');main.className='culture-editorial-main';
  const punchLine=createHumourCircle(doc,'punchline');punchLine.classList.add('culture-corner-punchline');
  root.append(punchLine,main);
  const sections=[];
  const fold=(label,...children)=>{
   const details=text('details','');details.className='culture-editorial-fold';
   details.append(text('summary',label),...children);
   return details;
  };
  const landing=text('section','');landing.className='culture-editorial-home';
  landing.append(learningIntro(doc,{title:'Culture Corner',description:'Optional enrichment outside your course syllabus. Explore real English through scenes, books, and short readings.',art:'culture'}));
  const choices=text('div','');choices.className='culture-editorial-choices';
  for(const [id,title,description,action,art,cycle] of [
   [3,'Series & films','Pick a scene and listen for one line.','Choose a scene','screen','Next films '+cycleDate(cultureFortnight(now).next)],
   [2,'Monthly Novel','Pick the original or a simpler English edition.','Open the novel','novel',page.mode==='manual'?'Coach’s selection':'Next novel '+cycleDate(page.novelNext)],
   [1,'Reading & BBC Channel','Read a short passage or try a BBC Learning English lesson.','Read or listen','radio','Next BBC pick '+cycleDate(bbc.next)]
  ]){
   const card=text('button','');card.type='button';card.className='culture-editorial-card';
   const copy=text('span','');copy.className='culture-editorial-card-copy';
   const label=text('strong',title),cue=text('span',action);
   cue.className='culture-editorial-action';
   copy.append(label,cadence(cycle),text('span',description),cue);
   card.append(learningIllustration(doc,art),copy);
   card.onclick=()=>history.visit(id);
   choices.append(card);
  }
  landing.append(choices);main.append(landing);sections.push(landing);
  const coachAction=()=>{const wrap=text('div','');wrap.className='culture-coach-action';const coach=text('button','Ask Your Coach');coach.type='button';coach.className='button small';coach.onclick=()=>openSection(doc,'students-portal/student/contact');wrap.append(text('p','Something unclear? Write to your coach.'),coach);return wrap;};
  const listening=text('section','');listening.className='culture-page native-listening-part';
  const resources=text('div','');resources.className='culture-resource-grid';
  const reading=createClearEnglishReading(doc);
  readingDay.setUTCDate(readingDay.getUTCDate()+1);
  reading.querySelector('h4').after(cadence('Next reading '+cycleDate(readingDay)));
  const bbcChannel=text('article','');bbcChannel.className='monthly-learning-feature';
  const lesson=text('a','Open BBC lesson');lesson.className='button';lesson.href=bbc.url;lesson.target='_blank';lesson.rel='noopener noreferrer';
  bbcChannel.append(text('h4','BBC Channel'),cadence('Next lesson '+cycleDate(bbc.next)),text('p',bbc.title),text('p',bbc.brief),lesson);
  resources.append(reading,bbcChannel);
  const list=(tag,items)=>{const group=text(tag,'');for(const item of items)group.append(text('li',item));return group;};
  listening.append(learningIntro(doc,{title:'Reading & BBC Channel',description:'Choose a short reading or practise listening with BBC Learning English. Dates follow Cairo time.',art:'radio'}),resources,
   fold('Follow-up questions',list('ul',[
    'What was the main idea? Summarise it in your own words.',
    'Which expression could you use in your own life? Say an example.',
    'What did you learn or find surprising?'
   ])),
   fold('Reading & pronunciation tips',list('ol',[
    'Read or listen once for the main idea.',
    'Choose one line. Pause and read it aloud.',
    'Replay the line and practise its rhythm. Which words are stressed?'
   ])));
  main.append(listening);sections.push(listening);
  const info=novelDetails(selected),novels=doc.createElement('section');novels.className='culture-page monthly-novels';
  novels.append(learningIntro(doc,{title:selected.title,description:'By '+selected.author,art:'novel'}),
   cadence(page.mode==='manual'?'Selected by your coach':'Next novel '+cycleDate(page.novelNext)+' · Cairo calendar'),
   text('p',info.brief));
  const versions=doc.createElement('div');versions.className='culture-book-choices';const reader=doc.createElement('div');reader.className='novel-reader';reader.hidden=true;const versionButtons=[];
  async function openVersion(simplified){versionButtons.forEach(b=>b.disabled=true);try{const {openNovelReader}=await import('./novel-reader.js?v=compact-nov6-1');if(reader.isConnected&&!root.hidden&&view===2){await openNovelReader(doc,reader,simplified?{...selected,...selected.simplified,title:selected.title+' — Simplified by Speak Boldly'}:selected);versions.hidden=false;}}catch{reader.hidden=false;reader.textContent='The book could not open. Please try again.';}finally{versionButtons.forEach((b,i)=>b.disabled=i===1&&!selected.simplified);}}
  for(const simplified of [false,true]){const button=text('button','');button.type='button';button.className='culture-book-choice'+(simplified?' is-simplified':'');button.setAttribute('aria-label','Open '+selected.title+(simplified?' simplified by Speak Boldly':' original version'));button.append(text('small',simplified?'SIMPLIFIED BY SPEAK BOLDLY':'ORIGINAL NOVEL'),text('strong',selected.title),text('small',simplified?(selected.simplified?selected.simplified.pages+' pages · Modern English':'Stay Tuned'):selected.author));button.disabled=simplified&&!selected.simplified;button.onclick=()=>openVersion(simplified);versions.append(button);versionButtons.push(button);}
  reader.addEventListener('novel-reader-closed',()=>{versions.hidden=false;});const guidance=text('p','Choose the edition you’d like to read.');guidance.className='novel-version-guidance';novels.append(guidance,versions,reader);main.append(novels);sections.push(novels);
  const movies=doc.createElement('section');movies.className='culture-page culture-films';
  movies.append(learningIntro(doc,{title:'Series & films',description:'Choose a scene, replay one line, and compare what you heard with its English captions.',art:'screen'}));
  sceneDictation=createSceneDictation(doc);movies.append(sceneDictation.root);
  function movieCard(film,cls){const card=doc.createElement('article');card.className=cls;const artwork=filmArtwork(film);if(film.suitability?.verified){const image=doc.createElement('img');image.className='culture-film-poster';image.src=artwork?.poster||filmPosterFallback(film);image.alt=film.title+' film artwork';image.loading='lazy';image.decoding='async';image.draggable=false;image.referrerPolicy='no-referrer';image.oncontextmenu=event=>event.preventDefault();image.onerror=()=>{image.onerror=null;image.src=filmPosterFallback(film);image.alt=film.title+' title artwork; movie poster unavailable';};card.append(image);}card.append(text('h5',film.title+' ('+film.year+')'));const meta=text('p',film.genre+' · '+(/British and American/.test(film.language)?'British & American English':/British/.test(film.language)?'British English':'American English'));meta.className='culture-film-meta';card.append(meta,text('p',film.brief.split(/(?<=[.!?])\s/)[0]));if(film.suitability?.note)card.append(text('p',film.suitability.note));return card;}
  const filmShelf=fold('Film picks · 3 recommendations');
  const filmSchedule=cadence('');
  const filmContent=text('div','');
  filmShelf.append(filmContent);
  renderFilmShelf=()=>{
   const lineup=cultureFilmLineup(new win.Date(),filmSettings);
   const grid=doc.createElement('div');grid.className='culture-film-grid';
   for(const film of lineup.films)grid.append(movieCard(film,'culture-film-card'));
   filmSchedule.textContent='Next film picks '+cycleDate(lineup.next)+' · Every two weeks · Cairo time';
   filmContent.replaceChildren(
    text('p','Watch with English subtitles and listen for an expression you could use.'),
    text('h4','From page to screen'),movieCard(lineup.adaptation,'culture-adaptation'),text('h4','More films'),grid);
  };
  renderFilmShelf();
  movies.append(filmSchedule,filmShelf);
  main.append(movies);sections.push(movies);
  function show(index){
   view=Math.max(0,Math.min(sections.length-1,index));
   sections.forEach((section,i)=>{section.hidden=i!==view;});
   if(view!==2){reader._closeReader?.();reader.hidden=true;versions.hidden=false;}
   if(view!==1)listening.querySelector('.clear-english-reading')?.pause?.();
   if(view===3)sceneDictation.refresh();
   else sceneDictation.stop();
   doc.querySelector('#daily-fun-dialog[open]')?.close();
  }
  showPage=show;show(view);
  const status=text('p',message);status.className='culture-status';status.setAttribute('role','status');root.append(status,coachAction());
 }
 async function refreshFilms(){if(!endpoint||Date.now()-filmCheck<60000)return;filmCheck=Date.now();const controller=new AbortController(),timeout=win.setTimeout(()=>controller.abort(),6000);try{const response=await win.fetch(endpoint,{method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action:'cultureCornerFilms'}),signal:controller.signal}),result=await response.json();if(result.ok&&result.settings){const next=result.settings;if(JSON.stringify(next)!==JSON.stringify(filmSettings)){filmSettings=next;renderFilmShelf?.();}}}catch{}finally{win.clearTimeout(timeout);}}
 async function refresh(force=false){let page=monthlyLearningPage(new win.Date(),settings);if(pending&&!force)return;if(!force&&current===page.key&&Date.now()-lastChecked<60000)return;const request=++ticket;pending=true;render(page);const checkStatus=root.querySelector(':scope>.culture-status');if(checkStatus)checkStatus.textContent='Checking the latest selections…';if(!endpoint){if(checkStatus)checkStatus.textContent='';pending=false;return;}const controller=new AbortController(),timeout=win.setTimeout(()=>controller.abort(),10000);try{let result;
  for(let pass=0;pass<2;pass++){const response=await win.fetch(endpoint,{method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action:'nativeEnglishPage',month:page.key}),signal:controller.signal});result=await response.json();if(request!==ticket)return;if(!response.ok||!result.ok){if(/Invalid action|Not authorized|Incorrect connection key/i.test(result.error||'')){lastChecked=Date.now();if(checkStatus)checkStatus.textContent='';return;}throw new Error('Could not load the monthly page.');}settings=result.settings||{};const next=monthlyLearningPage(new win.Date(),settings);if(next.key===page.key){page=next;break;}page=next;}
  if(result.month!==page.key)throw new Error('Incorrect month.');render(result.page&&page.mode==='automatic'?{...page,...validateMonthlyPage(result.page)}:page);lastChecked=Date.now();
 }catch{if(request===ticket){if(!root.children.length)render(page);const status=root.querySelector(':scope>.culture-status');if(status)status.textContent='Could not check for updated content. Showing the available selection; reopen Culture Corner to retry.';}}finally{win.clearTimeout(timeout);if(request===ticket)pending=false;}}
 function tick(){if(!doc.hidden&&!root.hidden){if(view===3)sceneDictation?.refresh();refresh();}}function start(){win.clearInterval(timer);timer=win.setInterval(tick,60000);}
 doc.addEventListener('culture-films-published',()=>{filmCheck=0;if(!root.hidden)void refreshFilms();});doc.addEventListener('visibilitychange',tick);doc.addEventListener('speak-boldly-app-resume',tick);doc.addEventListener('native-english-published',()=>{lastChecked=0;if(!root.hidden)refresh(true);});win.addEventListener('pagehide',()=>{sceneDictation?.stop();win.clearInterval(timer);});win.addEventListener('pageshow',start);start();
 return {open(){view=history.current();return Promise.all([refreshFilms(),refresh()]);},lock(){ticket++;pending=false;current='';stamp='';lastChecked=0;view=0;showPage=null;renderFilmShelf=null;sceneDictation?.stop();sceneDictation=null;root.querySelector('.clear-english-reading')?.destroy?.();root.querySelector('.novel-reader')?._closeReader?.();root.replaceChildren();}};
}

