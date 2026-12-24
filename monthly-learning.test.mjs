import {test} from 'node:test';import assert from 'node:assert/strict';import {MONTHLY_LEARNING_PAGES,monthlyLearningPage} from './monthly-learning.js';
test('novels rotate at the start of every Cairo month independently of the featured listening pick',()=>{
 const before=monthlyLearningPage(new Date('2026-12-31T21:59:59Z'));
 const january=monthlyLearningPage(new Date('2026-12-31T22:00:00Z'));
 const february=monthlyLearningPage(new Date('2027-01-31T22:00:00Z'));
 assert.equal(before.novel,2);assert.equal(january.novel,3);assert.equal(february.novel,4);
 assert.equal(january.novelNext.toISOString(),'2027-02-01T00:00:00.000Z');
 assert.equal(before.url,january.url);assert.equal(february.source,'TED Talks');
 const manual=monthlyLearningPage(new Date('2026-11-01T10:00:00Z'),{mode:'manual',manualLink:4,manualNovel:8});
 assert.equal(manual.link,4);assert.equal(manual.novel,8);
});
test('twelve different pages include BBC first, mixed sources, and an original brief for every month',()=>{
 assert.equal(MONTHLY_LEARNING_PAGES.length,12);assert.equal(new Set(MONTHLY_LEARNING_PAGES.map(p=>p.url)).size,12);
 assert.equal(MONTHLY_LEARNING_PAGES[0].source,'BBC Learning English');assert.equal(MONTHLY_LEARNING_PAGES.filter(p=>p.source==='BBC Learning English').length,1);
 for(const page of MONTHLY_LEARNING_PAGES){assert.equal(new URL(page.url).protocol,'https:');assert(page.brief.length>60);assert(page.source.length>0);}
 assert.equal(monthlyLearningPage(new Date('2028-01-15T10:00:00Z')).url,monthlyLearningPage(new Date('2026-10-15T10:00:00Z')).url);
 assert.notEqual(monthlyLearningPage(new Date('2027-09-15T10:00:00Z')).url,monthlyLearningPage(new Date('2027-10-15T10:00:00Z')).url);
});

test('four scene choices refresh on Monday at Cairo midnight',async()=>{
 const {friendsSceneRotation}=await import('./scene-dictation-scenes.js');
 const first=friendsSceneRotation(new Date('2026-12-21T00:00:00Z'));
 const last=friendsSceneRotation(new Date('2026-12-27T21:59:59Z'));
 const next=friendsSceneRotation(new Date('2026-12-27T22:00:00Z'));
 assert.equal(first.scenes.length,4);
 assert.deepEqual(last.scenes,first.scenes);
 assert.equal(first.nextDate.toISOString(),'2026-12-28T00:00:00.000Z');
 assert.equal(next.scenes.length,4);
 assert(!next.scenes.some(scene=>first.scenes.some(old=>old.videoId===scene.videoId)));
 assert.equal(new Set([...first.scenes,...next.scenes].map(scene=>scene.videoId)).size,8);
});

test('Story Room continues its monthly cycle after January and opens episodes on the 1st, 8th, 15th and 22nd',async()=>{
 const {storyEpisode}=await import('./studio-monthly-story.js');
 const january=storyEpisode('2027-01-31'),february=storyEpisode('2027-02-01');
 assert.notEqual(february.story.title,january.story.title);
 assert.equal(february.story.title,storyEpisode('2026-12-01').story.title);
 assert.deepEqual([1,7,8,14,15,21,22,28].map(day=>storyEpisode('2027-02-'+String(day).padStart(2,'0')).unlocked),[0,0,1,1,2,2,3,3]);
});
