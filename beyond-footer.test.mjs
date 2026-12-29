import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {renderBeyondFooter} from './beyond-shell.js';
const personal=/Mira|Nasser|Louis|Founded by|English Language Coaching/i;
test('every standalone Beyond footer has no personal teaching credentials',()=>{
 assert(!personal.test(renderBeyondFooter()));
 for(const file of ['literatespace/index.html','literatespace/interpret-boldly/index.html','literatespace/sign-language/index.html','literatespace/monthly-edit/index.html','beyond-words/index.html']){
  const html=readFileSync(file,'utf8'),footers=html.match(/<footer\b[\s\S]*?<\/footer>/g)||[];assert.equal(footers.length,1,file);assert(!personal.test(footers[0]),file);assert(footers[0].includes('© 2026 Speak Boldly. All rights reserved.'),file);
 }
});
test('blog listing footers are neutral and Speak Boldly share a single copyright',()=>{
 for(const file of ['index.html','blog/index.html','blog/the-quiet-power-of-consistency/index.html','blog/your-english-is-not-your-worth/index.html']){const html=readFileSync(file,'utf8'),footer=html.match(/<div\b[^>]*data-blog-footer[^>]*>[\s\S]*?<\/div>/)?.[0];assert(footer,file);assert(!personal.test(footer),file);}
 const home=readFileSync('index.html','utf8').match(/<div class="home-bottom-row">[\s\S]*?(?=<section id="speak-hub")/)?.[0];assert(home.includes('© 2026 Speak Boldly. All rights reserved.'));assert(!personal.test(home.match(/class="page-signature"[\s\S]*?<\/div>/)[0]));
});
test('independent Beyond destinations separate the contextual back link from the Speak Boldly header switch',()=>{
 for(const [file,parent] of [
  ['literatespace/index.html',null],
  ['literatespace/interpret-boldly/index.html','/literatespace/'],
  ['literatespace/sign-language/index.html','/literatespace/'],
  ['literatespace/monthly-edit/index.html','/literatespace/'],
  ['literatespace/monthly-edit/archive/2026-11/index.html','/literatespace/monthly-edit/'],
  ['beyond-words/index.html','/literatespace/']
 ]){
  const html=readFileSync(file,'utf8');
  const header=html.match(/<header\b[\s\S]*?<\/header>/)[0];
  const footer=html.match(/<footer\b[\s\S]*?<\/footer>/)[0];
  assert(header.includes('class="beyond-space-switch" href="/#home"'),file);
  assert(!footer.includes('Back to Speak Boldly'),file);
  if(parent)assert(header.indexOf('class="beyond-context-back sb-back-control" href="'+parent+'"')<header.indexOf('beyond-space-wordmark')&&header.includes('class="beyond-context-back sb-back-control" href="'+parent+'"'),file);
 }
});
