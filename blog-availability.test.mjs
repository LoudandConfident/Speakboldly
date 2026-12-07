import test from 'node:test';
import assert from 'node:assert/strict';
import {BLOG_RELEASE_DATES,blogReleaseDate,isBlogComingSoon,blogComingSoonLabel,blogPostDate,watchBlogReleaseDates} from './blog-availability.js';
import {EDITORIAL_POSTS,mergeBlogPosts} from './bold-blog-posts.js';

test('Quiet Power of Consistency opens on December 1 in Cairo and is open now',()=>{
 const id='the-quiet-power-of-consistency';
 assert.equal(isBlogComingSoon(id,new Date('2026-11-30T21:59:59Z')),true);
 assert.equal(isBlogComingSoon(id,new Date('2026-11-30T22:00:00Z')),false);
 assert.equal(isBlogComingSoon(id,new Date('2026-12-05T12:00:00Z')),false);
 assert.equal(blogPostDate({id,date:'2026-11-04'}),'2026-12-01');
 assert(Object.isFrozen(BLOG_RELEASE_DATES));
});
test('a January 15 post stays dimmed until that date in Cairo, then opens without another edit',()=>{
 const post={id:'next-editorial-example',releaseDate:'2027-01-15',date:'2026-12-05'};
 assert.equal(blogReleaseDate(post),'2027-01-15');
 assert.equal(blogComingSoonLabel(post),'Coming on January 15th, 2027');
 assert.equal(isBlogComingSoon(post,new Date('2027-01-14T21:59:59Z')),true);
 assert.equal(isBlogComingSoon(post,new Date('2027-01-14T22:00:00Z')),false);
 assert.equal(isBlogComingSoon(post,new Date('2027-01-15T12:00:00-08:00')),false);
});
test('ordinary published articles are unaffected and malformed release dates do not open early',()=>{
 assert.equal(isBlogComingSoon('your-english-is-not-your-worth'),false);
 assert.equal(isBlogComingSoon({id:'ordinary',date:'2026-12-31'},new Date('2026-12-05')),false);
 for(const releaseDate of ['2027-02-30','15 January 2027','2027-1-15','unconfirmed']){
  const post={id:'scheduled',releaseDate};assert.equal(isBlogComingSoon(post,new Date('2028-01-01')),true);assert.equal(blogComingSoonLabel(post),'Coming soon');
 }
 assert.equal(blogComingSoonLabel({releaseDate:'2027-01-11'}),'Coming on January 11th, 2027');
 assert.equal(blogComingSoonLabel({releaseDate:'2027-01-21'}),'Coming on January 21st, 2027');
 assert.equal(isBlogComingSoon({releaseDate:'2027-01-15'},new Date('invalid')),true);
});
test('a page left open refreshes on its release day and immediately when returning from the background',()=>{
 const listeners=new Map(),windowListeners=new Map();let clock=new Date('2027-01-14T21:59:59Z'),tick,cleared=false,count=0;
 const win={setInterval(fn,delay){tick=fn;assert.equal(delay,30000);return 42;},clearInterval(id){assert.equal(id,42);cleared=true;},addEventListener:(name,fn)=>windowListeners.set(name,fn),removeEventListener:name=>windowListeners.delete(name)};
 const doc={defaultView:win,hidden:false,addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:name=>listeners.delete(name)};
 const stop=watchBlogReleaseDates(doc,()=>count++,{now:()=>clock});tick();assert.equal(count,0);
 clock=new Date('2027-01-14T22:00:00Z');tick();assert.equal(count,1);tick();assert.equal(count,1);
 doc.hidden=true;clock=new Date('2027-01-15T22:00:00Z');tick();assert.equal(count,1);
 doc.hidden=false;listeners.get('visibilitychange')();assert.equal(count,2);windowListeners.get('pageshow')();assert.equal(count,2);
 stop();assert(cleared);assert.equal(listeners.size,0);assert.equal(windowListeners.size,0);
});
test('a local editorial deadline survives a remote listing that omits its release date',()=>{
 const post={id:'test-future-editorial',title:'Future editorial fixture',published:true,releaseDate:'2027-01-15',date:'2026-12-05',pages:['Fixture only.']};
 EDITORIAL_POSTS.push(post);
 try{const result=mergeBlogPosts([{id:post.id,title:post.title,date:post.date}]).find(item=>item.id===post.id);assert.equal(result.releaseDate,'2027-01-15');assert.equal(isBlogComingSoon(result,new Date('2027-01-14')),true);}
 finally{EDITORIAL_POSTS.pop();}
});


test('year-only previews stay dimmed and expose no reading pages before a date is set',()=>{
 const id='the-death-of-attention';
 assert.equal(blogComingSoonLabel(id),'Coming in 2027');
 for(const date of ['2026-12-07','2027-01-01','2027-12-31']){
  assert.equal(isBlogComingSoon(id,new Date(date)),true);
 }
 const entries=mergeBlogPosts([{id,title:'The Death of Attention',date:'2026-12-07',pages:['Private draft placeholder']}]);
 assert.deepEqual(entries.find(post=>post.id===id).pages,[]);
});
