import test from 'node:test';
import assert from 'node:assert/strict';
import {courses,matches,compareCatalogCourses,programPriceLabels} from './courses.js';
test('catalog search respects categories, case and whitespace',()=>{
 const general=courses.find(c=>c.id==='general-8');assert.equal(matches(general,'All courses',' GENERAL '),true);assert.equal(matches(general,'All courses','8 sessions'),false);
 assert.equal(matches(courses[0],'IELTS','general'),false);
 const workshop=courses.find(c=>c.category==='Workshops'&&!c.catalogHidden);assert.ok(workshop);assert.equal(matches(workshop,'Workshops',workshop.title),true);
 assert.equal(matches(courses[0],'All courses','unavailable'),false);
});
test('published courses have unique identities and usable coaching topics',()=>{
 assert.equal(new Set(courses.map(c=>c.id)).size,courses.length);
 for(const c of courses){assert.ok(c.title&&c.description&&c.level&&c.duration);assert.ok(c.topics.length);assert.ok(c.topics.every(t=>typeof t==='string'&&t.length));}
});


test('Available programs include Conversation Lab and only active fixed-price courses show fees',()=>{
 const listed=courses.filter(c=>matches(c,'All courses','')).sort(compareCatalogCourses);
 assert.deepEqual(listed.filter(c=>!c.dimmed&&!c.comingSoon).map(c=>c.id),['general-8','interview','writing','speaking','conversation-lab']);
 const curriculum=listed.find(c=>c.id==='business-english');
 assert(curriculum.dimmed&&curriculum.comingSoon);
 assert(matches(curriculum,'Business English','curriculum'));
 assert.deepEqual(listed.filter(c=>!c.dimmed&&!c.comingSoon).map(programPriceLabels),[
  {current:'4,000 EGP per level',previous:'4,650 EGP'},
  {current:'850 EGP for the full workshop',previous:'1,000 EGP'},
  {current:'2,000 EGP for the full workshop',previous:''},
  {current:'3,500 EGP for the full workshop',previous:''},
  null
 ]);
 assert.equal(programPriceLabels(curriculum),null);
 assert.equal(listed.find(c=>c.id==='writing').displayTitle,'Professional Business Writing');
 assert.equal(listed.find(c=>c.id==='conversation-lab').quoteOnly,true);
 assert(!listed.some(c=>c.id==='group-sessions'));
});


test('One Session is absent from public category and search results and make-up sessions stay hidden',()=>{const one=courses.find(c=>c.id==='urgent-session');assert(one);for(const category of ['All courses','Session'])for(const query of ['', 'One Session'])assert.equal(matches(one,category,query),false);assert.equal(matches(courses.find(c=>c.id==='make-up-revision'),'Session',''),false);});

test('Write Boldly stays available for historical records but is absent from every public filter',()=>{const retired=courses.find(c=>c.id==='write-boldly');assert(retired);assert.equal(retired.catalogHidden,true);for(const category of ['All courses','Workshops'])for(const query of ['', 'Write Boldly', 'writing'])assert.equal(matches(retired,category,query),false);});

test('removed programs retain historical IDs but never appear in public listings or filters',()=>{for(const id of ['write-boldly','ielts','toefl','english-momentum']){const course=courses.find(c=>c.id===id);assert(course);assert.equal(course.catalogHidden,true);for(const category of ['All courses','General English','Workshops','Coming in 2027'])for(const query of ['',course.title])assert.equal(matches(course,category,query),false);}});

test('the retired children’s program is absent from the shared catalog',()=>{assert.ok(!courses.some(course=>course.id==='kids'));});
