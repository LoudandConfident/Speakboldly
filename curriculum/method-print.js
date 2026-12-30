const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paragraphs=values=>(values||[]).flat(Infinity).filter(Boolean).map(line=>'<p>'+escape(line)+'</p>').join('');
const list=(values,ordered=false)=>{
 if(!values?.length)return '';
 const tag=ordered?'ol':'ul';
 return '<'+tag+'>'+values.map(value=>'<li>'+escape(value)+'</li>').join('')+'</'+tag+'>';
};
const heading=(title,body)=>body?'<section><h3>'+escape(title)+'</h3>'+body+'</section>':'';
const exchange=lines=>(lines||[]).map(turn=>Array.isArray(turn)?'<p><b>'+escape(turn[0])+'</b> '+escape(turn[1])+'</p>':paragraphs([turn])).join('');
const terms=entries=>(entries||[]).map(([term,note])=>'<p><b>'+escape(term)+'</b> '+escape(note)+'</p>').join('');
function questions(tasks,writing=false){
 if(!tasks?.length)return '';
 return '<ol class="questions">'+tasks.map(task=>'<li>'+escape(task.prompt)+
  (task.options?'<ol type="a" class="options">'+task.options.map(option=>'<li>'+escape(option)+'</li>').join('')+'</ol>':writing?'<div class="answer"></div>':'')+'</li>').join('')+'</ol>';
}
function speaking(task){
 if(!task)return '';
 return paragraphs([task.prompt,task.stimulus])+list(task.steps,true)+paragraphs([task.model])+exchange(task.dialogue)+
  (task.criteria?.length?'<h4>Success criteria</h4>'+list(task.criteria):'');
}
function trackText(track){
 return Array.isArray(track.script)?exchange(track.script):paragraphs([track.script]);
}
function listening(track){
 if(!track)return '';
 return heading(track.title,paragraphs([track.before,track.gist])+list(Array.isArray(track.detail)?track.detail:null)+
  paragraphs([typeof track.detail==='string'?track.detail:'',track.follow])+
  '<p class="small">Track '+escape(track.id)+(Object.keys(track.recordings||{}).length?' · recording in the interactive edition':' · recording pending')+'</p>');
}
function grammar(chapter){
 const forms=(chapter.grammarForms||chapter.structures||[]).map(([label,pattern])=>
  '<p><b>'+escape(label)+'</b> '+escape(pattern)+'</p>').join('');
 return paragraphs([chapter.rule])+forms+list(chapter.pattern?.map(group=>group.map(([,value])=>value).join(' ')))+list(chapter.questionModel)+questions(chapter.guided);
}
function language(lesson,number,activity){
 if(!lesson)return '';
 const roles=['Respond','Follow up','Build on the reply','Move the conversation on'];
 const options=[...lesson.turns.slice(1),lesson.turns[0]];
 const offset=number%options.length;
 const check=paragraphs(['You hear “'+lesson.cue+'”'])+questions([{
  prompt:'Which reply fits this moment in the conversation?',
  options:options.slice(offset).concat(options.slice(0,offset))
 }]);
 const practice=heading('Quick Check',check+(activity?questions([{
  prompt:'Write a different reply with the same purpose. Add a follow-up that would keep the exchange going.'
 }],true):''))+heading('Conversation Challenge',paragraphs([lesson.speaking]));
 if(activity)return heading('Language Functions · '+lesson.title,paragraphs([lesson.when])+practice);
 return heading('Language Functions · '+lesson.title,paragraphs([lesson.when])+terms(lesson.turns.map((turn,i)=>[roles[i],turn]))+
  heading('Mini-dialogue',exchange([lesson.cue,...lesson.turns].map((line,i)=>[i%2?'Speaker B':'Speaker A',line])))+
  heading('Common mistake',paragraphs([lesson.warning]))+
  (lesson.extension?heading(lesson.extension.heading,paragraphs([lesson.extension.body])):'')+practice);
}
function editorial(chapter,kind){
 return (chapter.editorialPages?.[kind]||[]).map(page=>heading(page.title,paragraphs(page.context)+
  (page.document?heading(page.document.label,terms(page.document.rows)):'')+list(page.steps,true)+
  questions(page.tasks,true)+speaking(page.speaking)+listening(chapter.tracks[page.track]))).join('');
}
function student(chapter){
 if(chapter.review)return chapter.reviewSequences.map((part,i)=>heading((i+1)+'. '+part.title,
  paragraphs(part.intro)+questions(part.tasks)+listening(chapter.tracks[part.track])+speaking(part.speaking)+
  (part.game?paragraphs([chapter.game.setup,chapter.game.outcome])+terms(chapter.game.roles):''))).join('');
 const track=purpose=>chapter.tracks[chapter.listeningByPurpose?.[purpose]];
 const preparation=chapter.preparation;
 const readings=paragraphs(chapter.reading.paragraphs)+questions(chapter.reading.tasks)+list(chapter.readingSpeaking)+
  (chapter.advancedDossier?terms(chapter.advancedDossier.sources)+paragraphs([chapter.advancedDossier.task]):'');
 const parts=[
  ['Situation and can-do goal',paragraphs([chapter.scene])+(chapter.objectives?list(chapter.objectives):paragraphs(['I can '+chapter.goal+'.']))+list(chapter.warmup)],
  ['Conversation and listening',exchange(chapter.greetingModel)+questions(chapter.conversationPrompts?.comprehension)+list(chapter.conversationPrompts?.followup)+listening(track('dialogue')||chapter.tracks[0])],
  ['Vocabulary in context',paragraphs([chapter.wordContext])+terms(chapter.words.map(w=>[w.term,w.definition+' '+w.example]))+(chapter.wordStudio||[]).map(group=>heading(group.title,terms(group.entries))).join('')+listening(track('supplement'))],
  ['Useful expressions',paragraphs([chapter.expressionContext])+language(chapter.languageFunction,chapter.number,false)+terms(chapter.expressions.filter(([,note])=>!chapter.languageFunction||!/^Model a useful phrase\b/.test(note)))+
   exchange(chapter.checkingDialogue)+heading('Culture Corner',paragraphs([chapter.culture]))],
  ['Build the grammar',grammar(chapter)],
  ['Guided language practice',questions(chapter.written?.[1]?.tasks)],
  ['Pronunciation and stress',paragraphs([chapter.pronunciation.point,chapter.pronunciation.model,chapter.pronunciation.try])+list(chapter.soundSteps,true)+listening(track('pronunciation'))],
  ['Interactive game',paragraphs([chapter.game.setup,chapter.game.outcome])+terms(chapter.game.roles)],
  ['Reading and follow-up discussion',readings+listening(track('reading'))],
  ['Speaking mission and next chapter',speaking(chapter.mission)+(preparation?heading('Prepare for your next chapter',
   paragraphs([preparation.text,preparation.grammar,preparation.task])+list(preparation.words)+list(preparation.questions)): '')]
 ];
 return parts.map(([title,body],i)=>heading((i+1)+'. '+title,body)).join('');
}
function workbook(chapter){
 const writtenTitles=['Vocabulary','Grammar','Error correction','Reading','Listening','Writing'];
 const speakingTitles=['Shadowing','Short responses','Roleplay','Extended speaking'];
 return chapter.written.map((task,i)=>heading((i+1)+'. '+writtenTitles[i],
  paragraphs(task.reading)+paragraphs([task.model])+listening(chapter.tracks[task.track])+list(task.wordBank)+questions(task.tasks,true))).join('')+
  chapter.speaking.map((task,i)=>heading((i+7)+'. '+speakingTitles[i],speaking(task)+
   (i===2?language(chapter.languageFunction,chapter.number,true):''))).join('');
}
export function methodPrintHtml(edition,series,{activity=false,accent='#264c41',fonts={},art={},instructorResources=true,proof=false}={}){
 const title=series.name+' · '+(activity?'Activity Book':'Student Book');
 const label=chapter=>(chapter.optionalProject?'Optional capstone':'Chapter '+chapter.number)+' · '+chapter.title;
 const table=list(edition.chapters.map(label),true);
 const chapters=edition.chapters.map(chapter=>{
  const photo=art[chapter.number];
  return '<article><h2>'+escape(label(chapter))+'</h2>'+
   (photo?'<img alt="" class="chapter-art" src="'+escape(photo)+'">':'')+
   (activity?workbook(chapter):student(chapter))+editorial(chapter,activity?'activity':'student')+'</article>';
 }).join('');
 const transcripts=edition.chapters.map(chapter=>heading(label(chapter),chapter.tracks.map(track=>heading(track.id+' · '+track.title,trackText(track))).join(''))).join('');
 const resources=edition.resources||{};
 const glossary=[...new Map(edition.chapters.flatMap(chapter=>chapter.words||[]).map(word=>[word.term,word])).values()].sort((a,b)=>a.term.localeCompare(b.term,'en'));
 const answers=activity&&instructorResources?'<article><h2>Answer key</h2>'+edition.chapters.map(chapter=>heading(label(chapter),
  chapter.written.map((activity,i)=>'<h4>Activity '+(i+1)+'</h4>'+list(activity.tasks.map(task=>[task.answer?.join(' / '),task.model].filter(Boolean).join(' · ')||'Open response'),true)).join('')+
  (chapter.languageFunction?heading('Language Functions',paragraphs([chapter.languageFunction.turns[0]])):'')
 )).join('')+'</article>':'';
 const fontCss=fonts.regular?'@font-face{font-family:Rubik;src:url('+fonts.regular+') format("woff2");font-weight:300 900}':'';
 return '<!doctype html><html lang="en"><meta charset="utf-8"><title>'+escape(title)+'</title><style>'+
  '@page{size:A4 portrait;margin:16mm 16mm 18mm}'+fontCss+
  'html{color:#203c32;font:10.5pt/1.48 Rubik,Arial,sans-serif;print-color-adjust:exact}body{margin:0;overflow-wrap:anywhere}header{border-top:10px solid '+accent+';padding-top:2cm}' +
  'h1{font-size:38pt;line-height:1.05;margin:.2em 0}h2{color:white;background:'+accent+';padding:8pt 11pt;font-size:19pt;line-height:1.2}h3{font-size:13pt;color:'+accent+';margin:1em 0 .32em}h4{font-size:10.5pt;margin:.75em 0 .2em}' +
  'h1,h2,h3,h4{break-after:avoid}article{break-before:page}p,li{orphans:3;widows:3}p{margin:.25em 0 .5em}ol,ul{padding-left:1.45em;margin:.25em 0 .65em}li{margin-bottom:.25em}.small,.options{font-size:9pt}.answer{border-bottom:1px solid #b4c3ba;height:1.35em}.questions li,.chapter-art{break-inside:avoid}.chapter-art{width:100%;height:48mm;object-fit:cover;border-radius:3mm}.index{columns:2;column-gap:1.3em}</style>'+
  '<header><p>Speak Boldly · General English</p><h1>'+escape(series.name)+'</h1><p>Level '+series.level+' · '+escape(series.band)+' · '+(activity?'Activity Book':'Student Book')+(proof?' · Chapter review proof':'')+'</p>'+
  '<h3>Chapters</h3><div class="index">'+table+'</div></header>'+chapters+
  '<article><h2>Language reference</h2>'+heading('Vocabulary and IPA',terms(glossary.map(word=>[word.term+(word.ipa?' · '+word.ipa:''),word.definition])))+
  heading('Idioms and fixed expressions',list(resources.idioms))+heading('Phrasal verbs',list(resources.phrasal))+heading('Irregular verbs',list(resources.irregular))+
  heading('Self-assessment',list(resources.selfAssessment))+'</article>'+(instructorResources?'<article><h2>Listening transcripts</h2>'+transcripts+'</article>':'')+answers+'</html>';
}
