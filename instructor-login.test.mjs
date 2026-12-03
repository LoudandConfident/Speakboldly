import test from 'node:test';
import assert from 'node:assert/strict';
import {connectInstructor} from './instructor-login.js';
const credential='SBI_'+'a'.repeat(64);
const response=(value,status=200)=>({ok:status>=200&&status<300,status,json:async()=>value});
const temporary=()=>Object.assign(new Error('Temporary connection interruption.'),{retryable:true});
function device({fetcher=()=>response({ok:true,credential}),connector=()=>true,online=true}={}){
 let now=0,id=0;const timers=new Map(),requests=[],connections=[],progress=[];
 const timer=(fn,delay)=>{const key=++id;timers.set(key,{fn,at:now+delay});return key;};
 const win={AbortController,setTimeout:timer,clearTimeout:key=>timers.delete(key),performance:{now:()=>now},navigator:{onLine:online}};
 const doc={defaultView:win,querySelector:()=>({elements:{endpoint:{defaultValue:'https://script.google.com/macros/s/fixture/exec'}}})};
 const env={doc,timers,requests,connections,progress,now:()=>now,setTimeout:timer,advance(ms){const end=now+ms;for(;;){const next=[...timers].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;now=next[1].at;timers.delete(next[0]);next[1].fn();}now=end;}};
 win.fetch=async(url,options)=>{requests.push(JSON.parse(options.body));return fetcher(options,requests.length,env);};
 const connection={async connect(value,options){connections.push({value,options});return connector(value,options,connections.length,env);}};
 env.signIn=(password='fixture-password')=>connectInstructor(doc,connection,password,{onProgress:message=>progress.push(message)});return env;
}
async function flush(){for(let i=0;i<16;i++)await Promise.resolve();}
test('normal sign-in verifies the password and connection, without retaining the password or leaving timers',async()=>{
 const d=device();assert.equal(await d.signIn(),true);assert.equal(d.requests.length,1);assert.equal(d.requests[0].action,'instructorLogin');assert.equal(d.requests[0].password,'fixture-password');assert.equal(d.connections.length,1);assert.equal(d.connections[0].value,credential);assert.equal(d.connections[0].options.timeoutMs,30000);assert.equal(d.timers.size,0);assert.deepEqual(d.progress,[]);
});
test('a login response after the old 15-second cutoff succeeds and reports progress instead of a password error',async()=>{
 const d=device({fetcher:(options,count,env)=>new Promise((resolve,reject)=>{env.setTimeout(()=>resolve(response({ok:true,credential})),18000);options.signal.addEventListener('abort',()=>reject(new DOMException('timeout','AbortError')));})});let complete=false;const signIn=d.signIn().then(value=>{complete=true;return value;});d.advance(16000);await flush();assert.equal(complete,false);assert.equal(d.requests.length,1);assert.match(d.progress[0],/keep this page open/);d.advance(2000);await flush();assert.equal(await signIn,true);assert.equal(d.requests.length,1);assert.equal(d.timers.size,0);
});
test('one transient password-connection failure recovers automatically',async()=>{
 const d=device({fetcher:(_,count)=>{if(count===1)throw new TypeError('fetch interrupted');return response({ok:true,credential});}});assert.equal(await d.signIn(),true);assert.equal(d.requests.length,2);assert.equal(d.connections.length,1);assert.match(d.progress[0],/Retrying once/);assert.equal(d.timers.size,0);
});
test('temporary non-JSON server failure is retried once',async()=>{
 const d=device({fetcher:(_,count)=>count===1?{ok:false,status:503,json:async()=>{throw new SyntaxError('temporary gateway page');}}:response({ok:true,credential})});assert.equal(await d.signIn(),true);assert.equal(d.requests.length,2);
});
test('incorrect passwords and rate limits are never retried, even when returned as server errors',async()=>{
 for(const error of ['Incorrect instructor password.','Too many unsuccessful attempts. Try again in 15 minutes.']){const d=device({fetcher:()=>response({ok:false,error},503)});await assert.rejects(d.signIn(),failure=>failure.message===error);assert.equal(d.requests.length,1);assert.equal(d.connections.length,0);assert.equal(d.timers.size,0);}
 const limited=device({fetcher:()=>response({ok:false,error:'Please try again later.'},429)});await assert.rejects(limited.signIn());assert.equal(limited.requests.length,1);
});
test('the follow-up connection retry reuses the verified credential and does not resend the password',async()=>{
 const d=device({connector:(_,options,count)=>{if(count===1)throw temporary();return true;}});assert.equal(await d.signIn(),true);assert.equal(d.requests.length,1);assert.equal(d.connections.length,2);assert(d.connections.every(item=>item.value===credential));assert.equal(d.progress.length,1);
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
test('connection validation receives only the remaining overall time budget',async()=>{
 const d=device({fetcher:(options,count,env)=>new Promise(resolve=>env.setTimeout(()=>resolve(response({ok:true,credential})),25000)),connector:(_,options,count,env)=>new Promise((resolve,reject)=>env.setTimeout(()=>reject(temporary()),Math.min(options.timeoutMs,20000)))});const outcome=d.signIn().then(()=>null,error=>error);
 d.advance(25000);await flush();assert.equal(d.connections[0].options.timeoutMs,30000);d.advance(20000);await flush();assert.equal(d.connections[1].options.timeoutMs,15000);d.advance(15000);await flush();assert(await outcome instanceof Error);assert.equal(d.now(),60000);assert.equal(d.requests.length,1);assert.equal(d.connections.length,2);assert.equal(d.timers.size,0);
});
test('the password-request abort timer is removed before validating the connection',async()=>{
 let signal,finish;const d=device({fetcher:options=>{signal=options.signal;return response({ok:true,credential});},connector:()=>new Promise(resolve=>finish=resolve)});const signIn=d.signIn();await flush();d.advance(31000);await flush();assert.equal(signal.aborted,false);finish(true);assert.equal(await signIn,true);assert.equal(d.timers.size,0);
});
test('invalid credentials and an outdated deployment never establish a connection',async()=>{
 const invalid=device({fetcher:()=>response({ok:true,credential:'not-a-session'})});await assert.rejects(invalid.signIn(),/valid session/);assert.equal(invalid.requests.length,1);assert.equal(invalid.connections.length,0);
 const old=device({fetcher:()=>response({ok:false,error:'Invalid action.'})});await assert.rejects(old.signIn(),/old login version/);assert.equal(old.requests.length,1);assert.equal(old.connections.length,0);
});
test('empty passwords do not contact the login service',async()=>{const d=device();await assert.rejects(d.signIn(''),/Enter your instructor password/);assert.equal(d.requests.length,0);assert.equal(d.timers.size,0);});
