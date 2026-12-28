import test from 'node:test';
import assert from 'node:assert/strict';
import {connectInstructor} from './instructor-login.js';
const credential='SBI_'+'a'.repeat(64);
const response=(value,status=200)=>({ok:status>=200&&status<300,status,json:async()=>value});
const temporary=()=>Object.assign(new Error('Temporary connection interruption.'),{retryable:true});
function device({fetcher=()=>response({ok:true,credential}),connector=()=>true,online=true}={}){
 let now=0,id=0;const timers=new Map(),requests=[],connections=[],issuedSessions=[],progress=[];
 const timer=(fn,delay)=>{const key=++id;timers.set(key,{fn,at:now+delay});return key;};
 const win={AbortController,setTimeout:timer,clearTimeout:key=>timers.delete(key),performance:{now:()=>now},navigator:{onLine:online}};
 const doc={defaultView:win,querySelector:()=>({elements:{endpoint:{defaultValue:'https://script.google.com/macros/s/fixture/exec'}}})};
 const env={doc,timers,requests,connections,issuedSessions,progress,now:()=>now,setTimeout:timer,advance(ms){const end=now+ms;for(;;){const next=[...timers].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;now=next[1].at;timers.delete(next[0]);next[1].fn();}now=end;}};
 win.fetch=async(url,options)=>{requests.push(JSON.parse(options.body));return fetcher(options,requests.length,env);};
 const connection={async connect(value,options){connections.push({value,options});return connector(value,options,connections.length,env);},acceptPasswordSession(endpoint,value){issuedSessions.push({endpoint,value});return true;}};
 env.signIn=(password='fixture-password',isCurrent)=>connectInstructor(doc,connection,password,{isCurrent,onProgress:message=>progress.push(message)});return env;
}
async function flush(){for(let i=0;i<16;i++)await Promise.resolve();}
test('fresh sign-in uses the session issued by the password response without a connection check',async()=>{
 const d=device();
 assert.equal(await d.signIn(),true);
 assert.deepEqual(d.requests,[{action:'instructorLogin',password:'fixture-password'}]);
 assert.deepEqual(d.issuedSessions,[{endpoint:'https://script.google.com/macros/s/fixture/exec',value:credential}]);
 assert.equal(d.connections.length,0);
 assert.equal(d.timers.size,0);
});
test('signing out while the password request is pending discards the issued session',async()=>{
 let finish,current=true;
 const d=device({fetcher:()=>new Promise(resolve=>{finish=resolve;})});
 const signIn=d.signIn('fixture-password',()=>current);
 current=false;
 finish(response({ok:true,credential}));
 assert.equal(await signIn,false);
 assert.equal(d.issuedSessions.length,0);
 assert.equal(d.connections.length,0);
});
test('a login response after the old 15-second cutoff succeeds and reports progress instead of a password error',async()=>{
 const d=device({fetcher:(options,count,env)=>new Promise((resolve,reject)=>{env.setTimeout(()=>resolve(response({ok:true,credential})),18000);options.signal.addEventListener('abort',()=>reject(new DOMException('timeout','AbortError')));})});let complete=false;const signIn=d.signIn().then(value=>{complete=true;return value;});d.advance(16000);await flush();assert.equal(complete,false);assert.equal(d.requests.length,1);assert.match(d.progress[0],/keep this page open/);d.advance(2000);await flush();assert.equal(await signIn,true);assert.equal(d.requests.length,1);assert.equal(d.timers.size,0);
});
test('one transient password-connection failure recovers automatically',async()=>{
 const d=device({fetcher:(_,count)=>{if(count===1)throw new TypeError('fetch interrupted');return response({ok:true,credential});}});assert.equal(await d.signIn(),true);assert.equal(d.requests.length,2);assert.equal(d.issuedSessions.length,1);assert.equal(d.connections.length,0);assert.match(d.progress[0],/Retrying once/);assert.equal(d.timers.size,0);
});
test('temporary non-JSON server failure is retried once',async()=>{
 const d=device({fetcher:(_,count)=>count===1?{ok:false,status:503,json:async()=>{throw new SyntaxError('temporary gateway page');}}:response({ok:true,credential})});assert.equal(await d.signIn(),true);assert.equal(d.requests.length,2);
});
test('incorrect passwords and rate limits are never retried, even when returned as server errors',async()=>{
 for(const error of ['Incorrect instructor password.','Too many unsuccessful attempts. Try again in 15 minutes.']){const d=device({fetcher:()=>response({ok:false,error},503)});await assert.rejects(d.signIn(),failure=>failure.message===error);assert.equal(d.requests.length,1);assert.equal(d.connections.length,0);assert.equal(d.timers.size,0);}
 const limited=device({fetcher:()=>response({ok:false,error:'Please try again later.'},429)});await assert.rejects(limited.signIn());assert.equal(limited.requests.length,1);
});
test('a resumed session skips the password request and retries only its read-only validation',async()=>{
 const d=device({fetcher:()=>{throw Error('Password request not expected');},connector:(_,options,count)=>{if(count===1)throw temporary();return true;}});assert.equal(await d.signIn(credential),true);assert.equal(d.requests.length,0);assert.equal(d.connections.length,2);
});
test('expired sessions fail immediately rather than being retried or treated as passwords',async()=>{
 const d=device({connector:()=>{throw Object.assign(new Error('Your instructor session expired. Sign in again with your password.'),{retryable:true});}});await assert.rejects(d.signIn(credential),/session expired/);assert.equal(d.requests.length,0);assert.equal(d.connections.length,1);
});
test('an offline connection is not retried repeatedly',async()=>{
 const d=device({online:false,fetcher:()=>{throw new TypeError('offline');}});await assert.rejects(d.signIn(),/Check your internet connection/);assert.equal(d.requests.length,1);assert.equal(d.timers.size,0);
});
test('password request timeouts are bounded by a minute overall and one retry',async()=>{
 const d=device({fetcher:options=>new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>reject(new DOMException('timeout','AbortError'))))});const outcome=d.signIn().then(()=>null,error=>error);
 d.advance(30000);await flush();assert.equal(d.requests.length,2);d.advance(30000);await flush();assert.match((await outcome).message,/couldn’t finish signing you in/);assert.equal(d.now(),60000);assert.equal(d.requests.length,2);assert.equal(d.connections.length,0);assert.equal(d.timers.size,0);
});
test('invalid credentials and an outdated deployment never establish a connection',async()=>{
 const invalid=device({fetcher:()=>response({ok:true,credential:'not-a-session'})});await assert.rejects(invalid.signIn(),/valid session/);assert.equal(invalid.requests.length,1);assert.equal(invalid.connections.length,0);assert.equal(invalid.issuedSessions.length,0);
 const old=device({fetcher:()=>response({ok:false,error:'Invalid action.'})});await assert.rejects(old.signIn(),/old login version/);assert.equal(old.requests.length,1);assert.equal(old.connections.length,0);
});
test('empty passwords do not contact the login service',async()=>{const d=device();await assert.rejects(d.signIn(''),/Enter your instructor password/);assert.equal(d.requests.length,0);assert.equal(d.timers.size,0);});
