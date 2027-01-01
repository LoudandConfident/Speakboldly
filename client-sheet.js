// Connection details stay in this owner's browser; never put the key in published code.
import {validateClient} from './admin-clients.js?v=four-session-packages';
const CONNECTION_STORAGE_KEY = 'speak-boldly-client-sheet-connection-v1';
let endpoint = '', key = '';
export const clientSheetConnected = () => !!(endpoint && key);
export function clearClientSheet() {endpoint = '';key = '';}
const pendingReads=new Map();
const SHARED_READ_ACTIONS=new Set(['listClients','listSessions','calendarSlots','instructorOverview','listRegistrationRequests']);
function sheetRequest(url,secret,payload,fetcher=globalThis.fetch,options={}){
 if(!SHARED_READ_ACTIONS.has(payload.action))return performSheetRequest(url,secret,payload,fetcher,options);
 const identity=JSON.stringify([url,secret,payload]);
 const active=pendingReads.get(identity);if(active&&active.fetcher===fetcher)return active.promise;
 const promise=performSheetRequest(url,secret,payload,fetcher,options);pendingReads.set(identity,{promise,fetcher});
 const clear=()=>{if(pendingReads.get(identity)?.promise===promise)pendingReads.delete(identity);};promise.then(clear,clear);
 return promise;
}
async function performSheetRequest(url,secret,payload,fetcher = globalThis.fetch,{timeoutMs=30000,keepalive=false}={}) {
 const timeout=Math.max(1,Math.min(30000,Number(timeoutMs)||30000));
 const controller = new AbortController(), timer = setTimeout(()=>controller.abort(),timeout);
 try {
  const response = await fetcher(url,{method:'POST',credentials:'omit',redirect:'follow',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({...payload,key:secret}),signal:controller.signal,...(keepalive?{keepalive:true}:{})});
  let result;
  try {result = await response.json();} catch(error) {if(controller.signal.aborted||error.name==='AbortError')throw error;const failure=new Error('We couldn’t load your information just now. Please try again in a moment.');failure.retryable=response.status!==401&&response.status!==403&&response.status!==429;throw failure;}
  if(result.error==='Invalid action.'&&payload.action==='sendClientEmail')throw new Error('Your connected Clients Apps Script deployment does not support email sending yet. Update the script and deploy a New version, then retry. No email was sent.');
  if (!response.ok || !result?.ok) {const failure=new Error(result?.error || 'We couldn’t finish that request just now. Please try again.');failure.retryable=response.status>=500;throw failure;}
  return result;
 } catch(error) {
  if(controller.signal.aborted||error.name === 'AbortError') {const failure=new Error('This is taking longer than usual. Please try again in a moment. Keep your details unchanged when retrying.');failure.retryable=true;throw failure;}
  if(error instanceof TypeError||error.name==='TypeError') {const failure=new Error('We couldn’t connect just now. Check your internet connection and try again.');failure.retryable=true;throw failure;}
  throw error;
 } finally {clearTimeout(timer);}
}
export async function syncClientToSheet(client,fetcher = globalThis.fetch) {
 if (!clientSheetConnected()) throw new Error('Connect your client sheet first.');
 const result = await sheetRequest(endpoint,key,{action:'upsertClient',client},fetcher);
 if(result.clientId !== client.id) throw new Error('The client was not saved to the sheet.');
 return result;
}

export async function loadClientsFromSheet(fetcher = globalThis.fetch) {
 if (!clientSheetConnected()) throw new Error('Connect your client sheet on this device first.');
 const result = await sheetRequest(endpoint,key,{action:'listClients'},fetcher);
 if (!Array.isArray(result.clients)) throw new Error('Update your Clients Apps Script deployment to support loading students.');
 const records=[];
 for(const entry of result.clients){
  if(!entry || typeof entry.id!=='string' || !/^[a-zA-Z0-9-]{1,100}$/.test(entry.id) || records.some(c=>c.id===entry.id)) throw new Error('The sheet contains an invalid or duplicate Client ID.');
  records.push({id:entry.id,...validateClient(entry,records,entry.id,{allowLegacy:true})});
 }
 return records;
}
export function mergeSheetClients(local,remote) {
 // A connected sheet is authoritative, including deletions.
 return [...remote];
}

export function initializeClientSheet(doc) {
 const form = doc.querySelector('#client-sheet-connect');
 if (!form) return;
 const status = doc.querySelector('#client-sheet-status'), change = doc.querySelector('#client-sheet-change');
 const validUrl = url => /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url);
 function restore() {
  try {
   const saved = JSON.parse(doc.defaultView.localStorage.getItem(CONNECTION_STORAGE_KEY)||'null');
   if(saved && saved.endpoint !== form.elements.endpoint.defaultValue) {
    clearClientSheet();doc.defaultView.localStorage.removeItem(CONNECTION_STORAGE_KEY);
    form.elements.endpoint.value = form.elements.endpoint.defaultValue;form.hidden = true;
    status.textContent = 'Sign in with your instructor password to reconnect.';return;
   }
   if(saved && validUrl(saved.endpoint) && typeof saved.key === 'string' && saved.key) {
    endpoint = saved.endpoint;key = saved.key;form.elements.endpoint.value = endpoint;
    form.hidden = true;if(change)change.hidden = true;
    status.textContent = 'Saved sheet connection loaded.';
   }
  }catch{}
 }
 change?.addEventListener('click',()=>{form.hidden = true;form.elements.endpoint.value = endpoint||form.elements.endpoint.defaultValue;form.elements.key.value = '';form.elements.key.focus();});
 function activateConnection(url,secret){
  endpoint=url;key=secret;form.elements.key.value='';
  try{doc.defaultView.localStorage.setItem(CONNECTION_STORAGE_KEY,JSON.stringify({endpoint,key}));}catch{}
  form.hidden=true;if(change)change.hidden=false;
  status.textContent='Sheet connected. Loading students…';
  doc.dispatchEvent(new doc.defaultView.Event('client-sheet-configured'));
  return true;
 }
 function acceptPasswordSession(url,credential){
  if(url!==form.elements.endpoint.defaultValue||!validUrl(url)||!/^SBI_[A-Za-z0-9-]{60,100}$/.test(credential)){
   throw new Error('The instructor login did not return a valid session.');
  }
  form.elements.endpoint.value=url;
  return activateConnection(url,credential);
 }
 async function connect(secretValue,{timeoutMs=30000,isCurrent=()=>true}={}){
  const url=form.elements.endpoint.value.trim(),secret=String(secretValue||'').trim();
  if(!validUrl(url)||!secret)throw new Error('Enter your private connection key.');
  const result=await sheetRequest(url,secret,{action:'checkConnection'},globalThis.fetch,{timeoutMs});
  if(!isCurrent())return false;
  if(result.connected!==true)throw new Error('The Clients sheet did not confirm the connection.');
  return activateConnection(url,secret);
 }
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  const url = form.elements.endpoint.value.trim(), secret = form.elements.key.value.trim();
  if (!validUrl(url) || !secret) {status.textContent = 'Enter your Apps Script web app URL and private connection key.';return;}
  const button = form.querySelector('[type=submit]');button.disabled = true;
  status.textContent = 'Checking your sheet connection…';
  try {
   const result = await sheetRequest(url,secret,{action:'checkConnection'});
   if(result.connected !== true) throw new Error('The Clients sheet did not confirm the connection.');
  } catch(error) {status.textContent = error.message;return;}
  finally {button.disabled = false;}
  endpoint = url;key = secret;form.elements.key.value = '';
  status.textContent = 'Sheet connected. Loading students…';
  try {doc.defaultView.localStorage.setItem(CONNECTION_STORAGE_KEY,JSON.stringify({endpoint,key}));}
  catch {status.textContent = 'Your browser could not remember the connection. It will work only for this visit.';}
  form.hidden = true;if(change)change.hidden = true;
  doc.dispatchEvent(new doc.defaultView.Event('client-sheet-configured'));
 });
 return {restore,connect,acceptPasswordSession,lock(){clearClientSheet();form.reset();form.hidden = true;if(change)change.hidden = true;status.textContent = '';}};
}

export async function loadSheetSessions(fetcher=globalThis.fetch){if(!clientSheetConnected())throw new Error('Connect your client sheet first.');return sheetRequest(endpoint,key,{action:'listSessions'},fetcher);}
export async function saveSheetSession(session,fetcher=globalThis.fetch,options={}){if(!clientSheetConnected())throw new Error('Connect your client sheet first.');return sheetRequest(endpoint,key,{action:'saveSession',session,importPast:options.importPast===true,allowOverlap:options.allowOverlap===true},fetcher);}
export async function cancelSheetSession(sessionId,fetcher=globalThis.fetch){if(!clientSheetConnected())throw new Error('Connect your client sheet first.');return sheetRequest(endpoint,key,{action:'cancelSession',sessionId},fetcher);}

export async function loadSheetTeacherDocuments(fetcher=globalThis.fetch){if(!clientSheetConnected())throw new Error('Connect your client sheet first.');return sheetRequest(endpoint,key,{action:'listTeacherDocuments'},fetcher);}
export async function saveSheetTeacherDocument(record,expectedVersion=0,fetcher=globalThis.fetch){if(!clientSheetConnected())throw new Error('Connect your client sheet first.');return sheetRequest(endpoint,key,{action:'saveTeacherDocument',record,expectedVersion},fetcher);}

export async function sendSheetClientEmail(clientId,kind,{pdfBase64,docxBase64,requestId,sessionId,sessionNumber}={},fetcher=globalThis.fetch){
 if(!clientSheetConnected())throw new Error('Connect your Clients sheet first.');
 let routing;try{routing=await sheetRequest(endpoint,key,{action:'emailRoutingSettings',kind},fetcher);}catch(error){throw new Error(/Invalid action|Unknown action|not supported/i.test(error.message)?'Deploy the updated UnifiedCode.gs and verify Billing/Noreply aliases before sending. No email was sent.':error.message);}
 const expected=['registration','paymentReminder'].includes(kind)?'billing@speakboldly.space':'noreply@speakboldly.space';
 if(routing.version!=='domain-email-2026-10-24'||routing.routes?.[kind]?.from?.toLowerCase()!==expected)throw new Error('Deploy the updated UnifiedCode.gs before sending from your domain. No email was sent.');
 return sheetRequest(endpoint,key,{action:'sendClientEmail',clientId,kind,pdfBase64,docxBase64,sessionId,sessionNumber,requestId:requestId||crypto.randomUUID()},fetcher);
}

export async function sheetLibraryRequest(action,data={},fetcher=globalThis.fetch,options={}){if(!clientSheetConnected())throw new Error('Connect your Clients sheet first.');return sheetRequest(endpoint,key,{action,...data},fetcher,options);}
