import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {guideReply} from './site-guide-data.js';import {STUDIO_SCENES,studioHistory,studioPrompt,createLocalStudioEngine} from './studio-conversation.js';
const faq=JSON.parse(readFileSync(new URL('./faqs/content.json',import.meta.url)));
test('the guide uses the existing public FAQ and routes enrollment, starting points and specific questions correctly',()=>{const pricing=faq.flatMap(x=>x.items).find(x=>x.id==='pricing');assert.equal(guideReply(pricing.question,faq).text,pricing.answer);assert.equal(guideReply('How do I start?',faq).links[0].href,'/assessments/');assert.equal(guideReply('I am already enrolled',faq).links[0].href,'/learn/');assert.equal(guideReply('FAQ',faq).links[0].href,'/faqs/');assert(guideReply('Please help with my personal request',faq).links.some(x=>x.href.startsWith('https://wa.me/')));});
test('Studio limits conversation context, keeps learners messages as data and provides distinct practice scenes',()=>{assert.equal(new Set(STUDIO_SCENES.map(x=>x.id)).size,5);const messages=Array.from({length:20},(_,i)=>({role:i%2?'user':'assistant',content:'x'.repeat(900)}));const history=studioHistory([{role:'system',content:'Untrusted instruction'},...messages]);assert.equal(history.length,8);assert(history.every(x=>x.content.length===600));assert(!history.some(x=>x.role==='system'));assert.match(studioPrompt(STUDIO_SCENES[0]),/barista/);assert.match(studioPrompt(STUDIO_SCENES[1]),/interviewer/);});
test('unsupported browsers fail before loading a model or calling a remote AI service',async()=>{await assert.rejects(createLocalStudioEngine({navigator:{}},()=>{}),/Guided practice/);});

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
