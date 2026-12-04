import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {guideReply} from './site-guide-data.js';import {STUDIO_SCENES,STUDIO_LEVELS,STUDIO_TOPICS,studioHistory,studioPrompt,studioGuidedReply,createStudioSession,createLocalStudioEngine} from './studio-conversation.js';
import {dailyVoiceTasks,voiceDateKey,loadVoiceDay,voiceTaskReady,setVoiceText,voiceForAccent,voiceSpeechChunks} from './studio-voice-data.js';
const faq=JSON.parse(readFileSync(new URL('./faqs/content.json',import.meta.url)));
test('the guide uses the existing public FAQ and routes enrollment, starting points and specific questions correctly',()=>{const pricing=faq.flatMap(x=>x.items).find(x=>x.id==='pricing');assert.equal(guideReply(pricing.question,faq).text,pricing.answer);assert.equal(guideReply('How do I start?',faq).links[0].href,'/assessments/');assert.equal(guideReply('I am already enrolled',faq).links[0].href,'/learn/');assert.equal(guideReply('FAQ',faq).links[0].href,'/faqs/');assert(guideReply('Please help with my personal request',faq).links.some(x=>x.href.startsWith('https://wa.me/')));});
test('Studio limits conversation context, keeps learners messages as data and provides distinct practice scenes',()=>{assert.equal(new Set(STUDIO_SCENES.map(x=>x.id)).size,9);const messages=Array.from({length:20},(_,i)=>({role:i%2?'user':'assistant',content:'x'.repeat(900)}));const history=studioHistory([{role:'system',content:'Untrusted instruction'},...messages]);assert.equal(history.length,8);assert(history.every(x=>x.content.length===600));assert(!history.some(x=>x.role==='system'));assert.match(studioPrompt(STUDIO_SCENES[0]),/barista/);assert.match(studioPrompt(STUDIO_SCENES.find(x=>x.id==='interview')),/interviewer/);});
test('unsupported browsers fail before loading a model or calling a remote AI service',async()=>{await assert.rejects(createLocalStudioEngine({navigator:{}},()=>{}),/Guided practice/);});

test('Studio has two timed paces and usable everyday, travel and professional situations at both paces',()=>{
 assert.deepEqual(STUDIO_LEVELS.map(x=>[x.id,x.minutes]),[['simplified',5],['challenging',10]]);
 assert.deepEqual(STUDIO_TOPICS.map(x=>x.id),['everyday','travel','business']);
 for(const topic of STUDIO_TOPICS){const scenes=STUDIO_SCENES.filter(x=>x.topic===topic.id);assert.equal(scenes.length,3);for(const scene of scenes){assert.equal(Boolean(scene.pro),Boolean(topic.pro));for(const level of STUDIO_LEVELS){const view=scene[level.id];assert(view.opening&&view.choices.length>=2&&view.lines.length>=6);assert(studioGuidedReply(scene,level.id,'I would like to try.',2));}assert.notEqual(scene.simplified.opening,scene.challenging.opening);}}
 assert.match(studioPrompt(STUDIO_SCENES[0],'simplified'),/A1–A2.*simple words/);
 assert.match(studioPrompt(STUDIO_SCENES[0],'challenging'),/B2–C1.*trade-offs/);
});
test('guided roleplay responds to relevant requests without treating unrelated substrings as requests',()=>{
 const coffee=STUDIO_SCENES.find(x=>x.id==='coffee');assert.match(studioGuidedReply(coffee,'simplified','Do you have oat milk?',0),/oat milk/);
 assert.match(studioGuidedReply(coffee,'challenging','How much does it cost?',0),/costs a little more/);
 assert.equal(studioGuidedReply(coffee,'simplified','I enjoyed the atmosphere.',0),coffee.simplified.lines[0]);
 const hotel=STUDIO_SCENES.find(x=>x.id==='hotel');assert.match(studioGuidedReply(hotel,'simplified','Is breakfast included?',0),/Breakfast starts/);
 assert.match(studioGuidedReply(STUDIO_SCENES.find(x=>x.id==='work'),'challenging','The budget is limited.',0),/greatest value/);
});
test('practice time starts once, pauses without losing the remainder, and expires at the selected duration',()=>{
 let time=0;const clock=createStudioSession('simplified',{now:()=>time});assert.equal(clock.remaining,300000);time=90000;assert.equal(clock.remaining,300000);assert.equal(clock.phase,'ready');clock.start();time+=60000;assert.equal(clock.remaining,240000);clock.start();assert.equal(clock.remaining,240000);clock.pause();assert.equal(clock.phase,'paused');time+=100000;assert.equal(clock.remaining,240000);clock.start();time+=240000;assert.equal(clock.remaining,0);assert.equal(clock.phase,'complete');clock.start();assert.equal(clock.remaining,0);clock.reset('challenging');assert.equal(clock.remaining,600000);clock.start();time+=599999;assert.equal(clock.remaining,1);time++;assert.equal(clock.phase,'complete');clock.pause();assert.equal(clock.remaining,0);
});

test('Voice Lab gives five stable daily prompts and replaces yesterday’s progress with a fresh day',()=>{
 const today=new Date(2026,11,4),tomorrow=new Date(2026,11,5),tasks=dailyVoiceTasks(today);assert.equal(tasks.length,5);assert.equal(new Set(tasks.map(t=>t.title)).size,5);assert.deepEqual(dailyVoiceTasks(today),tasks);assert(tasks.every((t,i)=>t.id!==dailyVoiceTasks(tomorrow)[i].id&&t.prompt!==dailyVoiceTasks(tomorrow)[i].prompt));assert.equal(voiceDateKey(today),'2026-12-04');const state=loadVoiceDay(null,today);state.items[0].text='My words.';state.items[0].spokenMs=60000;state.items[0].reviewed=state.items[0].us=state.items[0].uk=state.items[0].repeated=state.items[0].complete=true;assert.equal(loadVoiceDay(JSON.stringify(state),today).items[0].complete,true);assert(loadVoiceDay(state,tomorrow).items.every(t=>!t.text&&!t.complete));assert.equal(loadVoiceDay('invalid JSON',today).items.length,5);
});
test('a voice task needs the minute, edited text, both accents or an explicit audio skip, and repetition',()=>{
 const state=loadVoiceDay(null,new Date(2026,11,4)),t=state.items[0];t.text='These are my words.';t.spokenMs=59999;t.reviewed=t.us=t.uk=t.repeated=true;assert.equal(voiceTaskReady(t),false);t.spokenMs=60000;assert.equal(voiceTaskReady(t),true);t.complete=true;setVoiceText(t,'Here are my corrected words.');assert.equal(t.complete,false);assert.equal(t.reviewed,false);assert.equal(t.us,false);assert.equal(t.uk,false);assert.equal(t.repeated,false);t.reviewed=t.repeated=true;assert.equal(voiceTaskReady(t),false);t.audioSkipped=true;assert.equal(voiceTaskReady(t),true);const malformed=loadVoiceDay({...state,items:[{...t,spokenMs:0,complete:true,reviewed:true}]},new Date(2026,11,4));assert.equal(malformed.items[0].complete,false);assert.equal(malformed.items[0].reviewed,false);
});
test('US and UK read-aloud never silently use the same wrong accent',()=>{
 const us={name:'US voice',lang:'en-US'},uk={name:'UK voice',lang:'en-GB'};assert.equal(voiceForAccent([us,uk],'us'),us);assert.equal(voiceForAccent([us,uk],'uk'),uk);assert.equal(voiceForAccent([us],'uk'),null);assert.equal(voiceForAccent([{lang:'fr-FR',name:'French'}],'us'),null);assert.equal(voiceForAccent([],'uk'),null);
});
test('long transcripts are read in short ordered chunks without losing the learner’s words',()=>{
 const words=Array.from({length:140},(_,i)=>'word'+i).join(' '),chunks=voiceSpeechChunks(words);assert(chunks.length>1);assert(chunks.every(x=>x.length<=180));assert.equal(chunks.join(' '),words);assert.deepEqual(voiceSpeechChunks('  '),[]);assert(voiceSpeechChunks('x'.repeat(400)).every(x=>x.length<=180));
});

test('typed questions match specific FAQ meanings before generic course keywords',()=>{
 assert.equal(guideReply('How long is a session?',faq).topic,'session-length');
 assert.match(guideReply('How long is a level?',faq).text,/13 sessions/);
 assert.match(guideReply('بكام الكورس',faq).text,/4,000 EGP/);
 assert.equal(guideReply('I keep making grammar mistakes when speaking',faq).topic,'grammar-in-practice');
 assert.equal(guideReply('Will I receive homework?',faq).text,faq.flatMap(g=>g.items).find(x=>x.id==='homework').answer);
});
test('unrelated words do not silently select fees or exams through substring matches',()=>{
 assert.equal(guideReply('Can you give me an example?',faq).kind,'clarify');
 assert.equal(guideReply('I need help with the display',faq).kind,'clarify');
});
test('an unclear question gets clarification before a complete contact handoff',()=>{
 const first=guideReply('Could you explain photosynthesis?',faq);assert.equal(first.kind,'clarify');assert(first.choices.length>=2);
 const second=guideReply('It is about leaves making energy.',faq,first.next);assert.equal(second.kind,'handoff');assert.match(second.text,/couldn’t find a reliable answer/);assert.match(second.text,/\+20 128 378 6904/);
 assert(second.links.some(x=>x.href.startsWith('https://wa.me/201283786904')));assert(second.links.some(x=>x.href==='https://ig.me/m/speakboldly.space'));assert(second.links.some(x=>x.href.startsWith('mailto:Contactus@speakboldly.space')));
 const known=guideReply('How much is General English?',faq,first.next);assert.equal(known.kind,'answer');assert.equal(known.next.clarificationPending,false);
});
test('contact actions preserve the learner inquiry and use only the configured accounts',async()=>{
 const {guideContactLinks,safeGuideHref}=await import('./site-guide-data.js');const links=guideContactLinks('My question & details?');assert.equal(new URL(links[0].href).searchParams.get('text'),'Hi, my inquiry is: My question & details?');assert.equal(new URL(links[2].href).searchParams.get('body'),'Hi, my inquiry is: My question & details?');
 for(const x of links)assert(safeGuideHref(x.href,'https://speakboldly.space'));
 for(const href of ['javascript:alert(1)','https://wa.me/123456','mailto:someone@other.example','https://ig.me/m/someone-else','https://evil.example/'])assert.equal(safeGuideHref(href,'https://speakboldly.space'),null);
});
