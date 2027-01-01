import {test} from 'node:test';import assert from 'node:assert/strict';import {bbcMonthlyPick,MONTHLY_LEARNING_PAGES,monthlyLearningPage} from './monthly-learning.js';
test('the BBC lesson changes on the first day of each Cairo month',()=>{
 const december=bbcMonthlyPick(new Date('2026-12-31T21:59:59Z'));
 const january=bbcMonthlyPick(new Date('2026-12-31T22:00:00Z'));
 assert.equal(december.title,'Upper-intermediate English');
 assert.equal(december.next.toISOString(),'2027-01-01T00:00:00.000Z');
 assert.equal(january.title,'English in a Minute');
 assert.equal(january.next.toISOString(),'2027-02-01T00:00:00.000Z');
 const lessons=Array.from({length:6},(_,month)=>bbcMonthlyPick(new Date(Date.UTC(2027,month,15))));
 assert.equal(new Set(lessons.map(lesson=>lesson.url)).size,6);
 for(const lesson of lessons)assert.equal(new URL(lesson.url).origin,'https://www.bbc.co.uk');
});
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

test('15 captioned scenes and the featured series rotate on Cairo month boundaries',async()=>{
 const {seriesSceneRotation,validScenePlaylist}=await import('./scene-dictation-scenes.js');
 const set=prefix=>Array.from({length:10},(_,index)=>({
  title:prefix+' '+(index+1),prompt:'Listen for a question.',
  video:prefix+'-'+index+'.mp4',captions:prefix+'-'+index+'.en.vtt'
 }));
 const library={friends:set('friends'),brooklyn:set('brooklyn'),office:set('office')};
 const before=seriesSceneRotation(new Date('2027-01-31T21:59:59Z'),library);
 const after=seriesSceneRotation(new Date('2027-01-31T22:00:00Z'),library);
 assert.equal(before.nextSet.toISOString(),'2027-02-01T00:00:00.000Z');
 assert.deepEqual(before.playlists,seriesSceneRotation(new Date('2027-01-15T12:00:00Z'),library).playlists);
 for(const series of Object.keys(library)){
  assert.equal(before.playlists[series].length,5);
  assert.equal(after.playlists[series].length,5);
  assert(!after.playlists[series].some(scene=>before.playlists[series].some(old=>old.video===scene.video)));
 }
 const december=seriesSceneRotation(new Date('2026-12-31T21:59:59Z'),library);
 const january=seriesSceneRotation(new Date('2026-12-31T22:00:00Z'),library);
 assert.equal(december.featured,'friends');assert.equal(january.featured,'brooklyn');
 assert.notDeepEqual(december.playlists,january.playlists);
 assert.equal(seriesSceneRotation(new Date('2027-01-31T22:00:00Z'),library).featured,'office');
 assert.equal(january.nextMonth.toISOString(),'2027-02-01T00:00:00.000Z');
 assert(validScenePlaylist(library.friends.slice(0,4)));
 assert(!validScenePlaylist([{...library.friends[0],captions:'https://example.net/test.en.vtt'},...library.friends.slice(1)]));
  const live=seriesSceneRotation(new Date('2027-01-06T21:59:59Z'));
 const januaryVideos={friends:'PMFWVCT0hmU',brooklyn:'HNZnQYwnKAE',office:'D23uPuasZdE'};
 const ranges=[[0,300],[300,600],[600,900],[900,1200],[1200,1500]];
 for(const [series,video] of Object.entries(januaryVideos)){
  assert(live.playlists[series].every(scene=>scene.videoId===video));
  assert.deepEqual(live.playlists[series].map(s=>[s.startSeconds,s.endSeconds]),ranges);
 }
 assert.equal(live.featured,'brooklyn');
 assert.equal(live.nextMonth.toISOString(),'2027-02-01T00:00:00.000Z');
 assert.equal(live.nextSet.toISOString(),'2027-02-01T00:00:00.000Z');
 const february=seriesSceneRotation(new Date('2027-01-31T22:00:00Z'));
 assert.deepEqual(february.playlists.friends.map(scene=>scene.videoId),['QtY22npY-8M','dGLObch14e4']);
 const excerpt=live.playlists.friends[0];
 assert(!validScenePlaylist([excerpt,excerpt]));
 assert(!validScenePlaylist([{...excerpt,endSeconds:0}]));
 assert.deepEqual(february.playlists.brooklyn,[]);
 assert.deepEqual(february.playlists.office,[]);
});

test('Story Room continues its monthly cycle after January and opens episodes on the 1st, 8th, 15th and 22nd',async()=>{
 const {storyEpisode}=await import('./studio-monthly-story.js');
 const january=storyEpisode('2027-01-31'),february=storyEpisode('2027-02-01');
 assert.notEqual(february.story.title,january.story.title);
 assert.equal(february.story.title,storyEpisode('2026-12-01').story.title);
 assert.deepEqual([1,7,8,14,15,21,22,28].map(day=>storyEpisode('2027-02-'+String(day).padStart(2,'0')).unlocked),[0,0,1,1,2,2,3,3]);
});
