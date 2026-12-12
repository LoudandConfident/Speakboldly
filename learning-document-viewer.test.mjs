import {test} from 'node:test';import assert from 'node:assert/strict';import {learningDocumentEmbed} from './learning-document-viewer.js';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {studentBookSeries} from './student-book-series.js';

test('every Student Book cover has a separate photograph',()=>{
 const style=readFileSync(new URL('./student-book-series.css',import.meta.url),'utf8');
 const photos=new Set();
 for(const book of studentBookSeries){
  const path='./images/student-book-covers/'+book.id+'.webp';
  assert(style.includes('url("'+path+'")'),book.name);
  const image=readFileSync(new URL(path,import.meta.url));
  photos.add(createHash('sha256').update(image).digest('hex'));
 }
 assert.equal(photos.size,12);
});
test('Drive documents use an embedded preview and preserve resource keys',()=>{
 assert.deepEqual(learningDocumentEmbed('https://drive.google.com/file/d/abc_123/view?resourcekey=secret-key','https://example.test/'),{kind:'frame',url:'https://drive.google.com/file/d/abc_123/preview?resourcekey=secret-key'});
 assert.equal(learningDocumentEmbed('https://drive.google.com/open?id=abc_123','https://example.test/').url,'https://drive.google.com/file/d/abc_123/preview');
});
test('Google documents embed without edit links, media use native viewers and unsafe URLs fail',()=>{
 assert.equal(learningDocumentEmbed('https://docs.google.com/document/d/abc/edit','https://example.test/').url,'https://docs.google.com/document/d/abc/preview');
 assert.equal(learningDocumentEmbed('https://docs.google.com/presentation/d/abc/edit','https://example.test/').url,'https://docs.google.com/presentation/d/abc/embed');
 assert.equal(learningDocumentEmbed('/material/page.webp','https://example.test/').kind,'image');
 assert.equal(learningDocumentEmbed('/material/listening.mp3','https://example.test/').kind,'audio');
 assert.throws(()=>learningDocumentEmbed('javascript:alert(1)','https://example.test/'));
 assert.throws(()=>learningDocumentEmbed('https://drive.google.com/drive/folders/abc','https://example.test/'));
});

test('the Student Book only identifies explicit page references on recordings',async()=>{
 const {bookResourcePages}=await import('./student-book.js');
 assert.deepEqual(bookResourcePages({sourceName:'Track_03_Page_12.wav'}),{first:12,last:12});
 assert.deepEqual(bookResourcePages({title:'Level 2 — Audio — pp. 4–6.m4a'}),{first:4,last:6});
 assert.equal(bookResourcePages({title:'Level 2 — Audio — Track 04.m4a'}),null);
 assert.equal(bookResourcePages({title:'Listen pages 9–4.mp3'}),null);
});

test('the book routes preparation material and chapter reference files to their own pop-ups',async()=>{
 const {studentBookResourceKind}=await import('./learning-document-cards.js');
 assert.equal(studentBookResourceKind({title:'Level 1 — Activity — Next Chapter Kit.pdf'}),'kit');
 assert.equal(studentBookResourceKind({title:'Level 1 — Main Book — Grammar notes.pdf'}),'resources');
 assert.equal(studentBookResourceKind({title:'Level 1 — Audio — Track 2.mp3'}),'audio');
 assert.equal(studentBookResourceKind({title:'Level 1 — Activity — Workbook.pdf'}),'activity');
 assert.equal(studentBookResourceKind({title:'Level 1 — Main Book — First Steps.pdf'}),null);
});
