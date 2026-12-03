import test from 'node:test';
import assert from 'node:assert/strict';
import {courses,matches,compareCatalogCourses} from './courses.js';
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


test('public program order omits One Session and keeps the other available programs',()=>{
 assert.deepEqual(courses.filter(c=>matches(c,'All courses','')).sort(compareCatalogCourses).slice(0,5).map(c=>c.id),['general-8','interview','writing','speaking','pronunciation']);
 const interview=courses.find(c=>c.id==='interview');assert(!interview.comingSoon&&!interview.dimmed);
 const writing=courses.find(c=>c.id==='writing');assert(!writing.dimmed);assert(!courses.find(c=>c.id==='urgent-session').comingSoon);assert(!writing.comingSoon);assert.equal(writing.price,2000);
});


test('One Session is absent from public category and search results and make-up sessions stay hidden',()=>{const one=courses.find(c=>c.id==='urgent-session');assert(one);for(const category of ['All courses','Session'])for(const query of ['', 'One Session'])assert.equal(matches(one,category,query),false);assert.equal(matches(courses.find(c=>c.id==='make-up-revision'),'Session',''),false);});

test('Write Boldly stays available for historical records but is absent from every public filter',()=>{const retired=courses.find(c=>c.id==='write-boldly');assert(retired);assert.equal(retired.catalogHidden,true);for(const category of ['All courses','Workshops'])for(const query of ['', 'Write Boldly', 'writing'])assert.equal(matches(retired,category,query),false);});

test('removed programs retain historical IDs but never appear in public listings or filters',()=>{for(const id of ['write-boldly','ielts','toefl','kids','english-momentum']){const course=courses.find(c=>c.id===id);assert(course);assert.equal(course.catalogHidden,true);for(const category of ['All courses','General English','Workshops','Coming in 2027'])for(const query of ['',course.title])assert.equal(matches(course,category,query),false);}});
