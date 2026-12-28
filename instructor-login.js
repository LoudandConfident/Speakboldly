// Passwords are verified by the existing private Google service, never stored here.
const REQUEST_TIMEOUT=30000,SIGN_IN_BUDGET=60000,SLOW_NOTICE=8000;
const credentialPattern=/^SBI_[A-Za-z0-9-]{60,100}$/;
function signInError(message,retryable=false){const error=new Error(message);error.retryable=retryable;return error;}
async function passwordSession(win,endpoint,password,timeoutMs){
 const controller=new win.AbortController(),timer=win.setTimeout(()=>controller.abort(),timeoutMs);
 try{
  const response=await win.fetch(endpoint,{method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action:'instructorLogin',password}),signal:controller.signal});
  let result;try{result=await response.json();}catch(error){if(controller.signal.aborted||error.name==='AbortError')throw error;throw signInError('The login service could not be reached. Please try again.',response.status!==401&&response.status!==403&&response.status!==429);}
  if(!response.ok||!result?.ok){
   if(/Incorrect connection key|Invalid action|Unknown action|setupInstructorLoginRepair|setInstructorPasswordNow/i.test(result?.error||''))throw signInError('Google is still running the old login version. Deploy a New version of your existing Apps Script web app, then reload. Your instructor password has not been checked yet.');
   throw signInError(result?.error||'We couldn’t sign you in just now. Please try again.',response.status>=500);
  }
  if(!credentialPattern.test(result.credential||''))throw signInError('The instructor login did not return a valid session.');
  return result.credential;
 }catch(error){
  if(controller.signal.aborted||error.name==='AbortError')throw signInError('We couldn’t finish signing you in just now. Please try again in a moment.',true);
  if(error instanceof TypeError||error.name==='TypeError')throw signInError('We couldn’t connect just now. Check your internet connection and try again.',true);
  throw error;
 }finally{win.clearTimeout(timer);}
}
export async function connectInstructor(doc,connection,password,{onProgress=()=>{},isCurrent=()=>true}={}){
 const win=doc.defaultView,endpoint=doc.querySelector('#client-sheet-connect')?.elements.endpoint.defaultValue,secret=String(password||'');
 if(!secret)throw Error('Enter your instructor password.');
 const clock=()=>win.performance?.now?.()??Date.now(),deadline=clock()+SIGN_IN_BUDGET;let retried=false;
 const progress=message=>{if(isCurrent())onProgress(message);},notice=win.setTimeout(()=>progress('Sign-in is taking a little longer. Please keep this page open.'),SLOW_NOTICE);
 async function attempt(run){
  for(;;){
   const remaining=deadline-clock();if(remaining<=0)throw signInError('We couldn’t finish signing you in just now. Please try again in a moment.');
   try{return await run(Math.min(REQUEST_TIMEOUT,remaining));}catch(error){
    const rejected=/Incorrect instructor password|Incorrect connection key|session expired|Too many unsuccessful|old login version|not configured|Invalid action|Unknown action/i.test(error.message||'');
    if(!isCurrent()||retried||!error.retryable||rejected||win.navigator?.onLine===false||clock()>=deadline)throw error;
    retried=true;progress('The sign-in connection paused. Retrying once…');
   }
  }
 }
 try{
  if(credentialPattern.test(secret)){
   return await attempt(timeout=>connection.connect(secret,{timeoutMs:timeout,isCurrent}));
  }
  // A successful password check already issued a server-validated session.
  const credential=await attempt(timeout=>passwordSession(win,endpoint,secret,timeout));
  if(!isCurrent())return false;
  return connection.acceptPasswordSession(endpoint,credential);
 }finally{win.clearTimeout(notice);}
}
