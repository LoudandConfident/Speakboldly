import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {guideReply} from './site-guide-data.js';import {STUDIO_SCENES,STUDIO_LEVELS,STUDIO_TOPICS,studioHistory,studioPrompt,studioGuidedReply,createStudioSession,createLocalStudioEngine} from './studio-conversation.js';
import {dailyVoiceTask,voiceDateKey,loadVoiceDay,voiceForAccent,voiceSpeechChunks} from './studio-voice-data.js';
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

test('Voice Lab keeps one stable prompt per day and clears progress at the next date',()=>{
 const today=new Date(2026,11,4),tomorrow=new Date(2026,11,5);
 const task=dailyVoiceTask(today);
 assert.deepEqual(dailyVoiceTask(today),task);
 assert.notEqual(dailyVoiceTask(tomorrow).prompt,task.prompt);
 assert.equal(voiceDateKey(today),'2026-12-04');
 const state=loadVoiceDay(null,today);
 Object.assign(state.task,{transcript:'My words.',text:'My edited words.',spokenMs:60000,spoken:true,reviewed:true,repeated:true,repeatText:'A new take.'});
 assert.deepEqual(loadVoiceDay(JSON.stringify(state),today),state);
 assert.equal(loadVoiceDay(state,tomorrow).task.text,'');
 assert.equal(loadVoiceDay('invalid JSON',today).task.id,task.id);
});
test('Voice Lab carries over the matching saved task and requires speaking acknowledgement before review',()=>{
 const today=new Date(2026,11,4),task=dailyVoiceTask(today);
 const legacy={version:1,date:voiceDateKey(today),items:[{id:'different'},{...task,text:'My words.',spokenMs:60000,reviewed:true,repeated:true}]};
 const state=loadVoiceDay(legacy,today);
 assert.equal(state.task.transcript,'My words.');
 assert.equal(state.task.reviewed,true);
 assert.equal(state.task.repeated,true);
 const timed=loadVoiceDay({...state,task:{...state.task,spoken:false}},today);
 assert.equal(timed.task.spokenMs,60000);
 assert.equal(timed.task.reviewed,false);
 assert.equal(timed.task.repeated,false);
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
test('the guide routes books and worksheets separately and remembers the named program for follow-ups',()=>{
 const folders=guideReply('Where are my student books and practice sheets?',faq);
 assert.deepEqual(folders.links.map(link=>link.href),['/learn/sb-student-zone/','/learn/practice-zone/']);
 const program=guideReply('Tell me about Business English',faq);
 assert.match(program.text,/coming soon/);
 const pricing=guideReply('And how much?',faq,program.next).text;
 assert.match(pricing,/coming soon/);
 assert.doesNotMatch(pricing,/EGP/);
 const exam=guideReply('فين الامتحان؟',faq);
 assert.match(exam.text,/الامتحانات/);
 assert.equal(exam.links[0].href,'/learn/test-yourself/');
});
