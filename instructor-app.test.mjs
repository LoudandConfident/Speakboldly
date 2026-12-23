import {test} from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
test('instructor service worker leaves private API traffic alone and provides a static offline page',async()=>{
 const handlers={},saved=[],offline={offline:true},ctx=vm.createContext({URL,self:{location:new URL('https://example.com/Speakboldly/instructor-sw.js'),addEventListener:(name,fn)=>handlers[name]=fn,skipWaiting:()=>Promise.resolve(),clients:{claim:()=>Promise.resolve()}},caches:{open:async()=>({addAll:async urls=>saved.push(...urls)}),match:async()=>offline,keys:async()=>[],delete:async()=>true},fetch:async()=>{throw Error('offline');}});
 vm.runInContext(readFileSync(new URL('./instructor-sw.js',import.meta.url),'utf8'),ctx);let installed;handlers.install({waitUntil:promise=>installed=promise});await installed;assert.equal(saved.length,2);assert(saved.every(url=>/instructor-offline\.html|speak-boldly-preview-dark-green\.png/.test(url)));
 for(const request of [{method:'POST',mode:'cors',url:'https://script.google.com/macros/s/example/exec'},{method:'GET',mode:'navigate',url:'https://script.google.com/macros/s/example/exec?calendarFeed=private'},{method:'GET',mode:'navigate',url:'https://example.com/Speakboldly/'},{method:'GET',mode:'cors',url:'https://example.com/Speakboldly/client-data'}]){let intercepted=false;handlers.fetch({request,respondWith:()=>intercepted=true});assert.equal(intercepted,false);}
 let response;handlers.fetch({request:{method:'GET',mode:'navigate',url:'https://example.com/Speakboldly/instructor.html'},respondWith:promise=>response=promise});assert.equal(await response,offline);
});

test('the web portal and the instructor app use the same student table headings',()=>{
 const expected=['Name','Student Code','Level / Program','Payment status','Email address','Hours taught','Action'];
 for(const entry of ['./index.html','./student-portal/index.html','./instructor.html']){
  const html=readFileSync(new URL(entry,import.meta.url),'utf8');
  const headingRow=html.match(/<table class="admin-clients-table">.*?<thead>(.*?)<\/thead>/s)?.[1] ?? '';
  const headings=Array.from(headingRow.matchAll(/<th scope="col">([^<]+)<\/th>/g),match=>match[1]);
  assert.deepEqual(headings,expected,entry);
  assert.doesNotMatch(html, /<input\b[^>]*\bname="amountPaid"/,entry);
 }
});
