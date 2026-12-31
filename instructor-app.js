import './admin-portal.js?v=session-analysis-2';
import {clientSheetConnected} from './client-sheet.js?v=shared-sheet-connection-1';
const SESSION='speak-boldly-instructor-app-session-v1';
const dashboard=document.querySelector('#admin-dashboard'),clientPage=document.querySelector('#admin-client-page'),login=document.querySelector('#admin-login-form'),dialog=document.querySelector('#teacher-login-dialog'),nav=document.querySelector('.app-nav'),lock=document.querySelector('#app-lock'),message=document.querySelector('#app-locked-message');
if(!location.hash.startsWith('#students-portal')){const url=new URL(location.href);url.hash='students-portal/teacher';history.replaceState(null,'',url);}
const hidden=(node,value)=>{if(node.hidden!==value)node.hidden=value;};
function state(){const unlocked=!dashboard.hidden;hidden(nav,!unlocked||!clientPage.hidden);hidden(message,unlocked);lock.textContent=unlocked?'Lock':'Unlock';document.body.classList.toggle('app-connected',clientSheetConnected());if(unlocked)try{sessionStorage.setItem(SESSION,'1');}catch{}}
function unlock(){if(!dialog.open){dialog.showModal();document.querySelector('#admin-code').focus();}}
lock.onclick=()=>{if(!dashboard.hidden){try{sessionStorage.removeItem(SESSION);}catch{}document.dispatchEvent(new Event('portal-sign-out'));state();}else unlock();};
nav.querySelectorAll('button').forEach(button=>button.onclick=()=>{const target=document.getElementById(button.dataset.appTarget==='calendar-panel'?'instructor-month-calendar':button.dataset.appTarget);if(!target||dashboard.hidden||!clientPage.hidden)return;document.dispatchEvent(new Event('instructor-show-tools'));dashboard.querySelectorAll('.instructor-dashboard-sections details.admin-detail').forEach(section=>section.open=section===target);if(target.tagName==='DETAILS')target.open=true;const owner=target.closest('details');if(owner)owner.open=true;if(target.id==='admin-students-list'){const toggle=document.querySelector('#show-clients-toggle');if(toggle?.getAttribute('aria-expanded')==='false')toggle.click();}nav.querySelectorAll('button').forEach(item=>item.setAttribute('aria-current',item===button?'page':'false'));target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});});
new MutationObserver(state).observe(document.querySelector('#admin-portal'),{attributes:true,subtree:true,attributeFilter:['hidden']});
document.addEventListener('client-sheet-configured',state);
function connection(){hidden(document.querySelector('#app-network'),navigator.onLine);}
window.addEventListener('online',connection);window.addEventListener('offline',connection);connection();state();
let resume=false;try{resume=sessionStorage.getItem(SESSION)==='1';}catch{}
let savedKey='';if(resume)try{savedKey=JSON.parse(localStorage.getItem('speak-boldly-client-sheet-connection-v1')||'null')?.key||'';}catch{}
if(resume&&savedKey){
 const password=document.querySelector('#admin-code'),loginError=document.querySelector('#admin-login-error');
 const observeResume=new MutationObserver(()=>{
  if(loginError.dataset.state==='error'){
   observeResume.disconnect();
   try{sessionStorage.removeItem(SESSION);}catch{}
   password.value='';
   unlock();
  }else if(!dashboard.hidden){
   observeResume.disconnect();
  }
 });
 observeResume.observe(loginError,{attributes:true,attributeFilter:['data-state']});
 observeResume.observe(dashboard,{attributes:true,attributeFilter:['hidden']});
 password.value=savedKey;
 login.requestSubmit();
}else unlock();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./instructor-sw.js',{scope:'./',updateViaCache:'none'}).catch(()=>{});









