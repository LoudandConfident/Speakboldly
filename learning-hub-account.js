import {initializeHubSessionNotes} from './hub-session-notes.js?v=personal-desk-1';
import {enrolledDashboardSections} from './hub-personalization.js';
import {setHubAccountUser} from './hub-account-session.js';
import {cairoPortalDay} from './portal-content-cycle.js';
import {initializeHubReminders} from './hub-reminders-panel.js?v=notifications-1';
import {fetchHubProfile,loadHubFirebase} from './learning-hub-firebase.js?v=enrolled-signup-1';

const remember='sb-learning-hub-signed-in';
const pendingEnrollment='sb-learning-hub-pending-enrollment:';
const enrollmentError='This email isn’t registered as an active learner. Use the email you gave your coach or ask your coach to check it.';
const messages={
 'auth/invalid-credential':'The email or password is incorrect.',
 'auth/email-already-in-use':'An account already uses this email. Try signing in.',
 'auth/weak-password':'Choose a longer password.',
 'auth/invalid-email':'Enter a valid email address.',
 'auth/too-many-requests':'Please wait a few minutes before trying again.',
 'auth/network-request-failed':'Could not connect. Check your internet and try again.'
};

export function initializeLearningHubAccount(doc,root,endpoint,{load=loadHubFirebase,getProfile=fetchHubProfile}={}){
 const host=root.querySelector('#portal-content');
 if(!host||!endpoint||host.querySelector('.sb-hub-account'))return;
 const win=doc.defaultView;
 const styles=doc.createElement('link');
 styles.rel='stylesheet';styles.href=new URL('./learning-hub-account.css?v=hub-notifications-1',import.meta.url).href;
 doc.head.append(styles);
 const bar=doc.createElement('section');
 bar.className='sb-hub-account';bar.setAttribute('aria-label','Learning Hub account');
 bar.innerHTML='<div><strong data-hub-name></strong><span data-hub-level></span><p data-hub-account-note role="status"></p></div><button type="button" class="button" data-hub-account-open>Sign in</button>';
 host.querySelector('.learning-space-heading')?.after(bar);
 initializeHubReminders(doc,root,bar);
 const renderNotes=initializeHubSessionNotes(doc,host,bar,endpoint);
 const menu=bar.querySelector('button');
 const accountOptions=doc.createElement('details');accountOptions.className='sn-account-options';accountOptions.hidden=true;
 const accountSummary=doc.createElement('summary');accountSummary.setAttribute('aria-label','Account options');accountSummary.textContent='⋯';
 const help=doc.createElement('button');help.type='button';help.className='button light small';help.textContent='Help';
 help.onclick=()=>host.querySelector('.dashboard-help-circle')?.click();
 accountOptions.append(accountSummary,help);bar.append(accountOptions);
 const dialog=doc.createElement('dialog');
 dialog.className='action-popup sb-hub-account-dialog';dialog.dataset.signIn='student';
 dialog.setAttribute('aria-labelledby','sb-hub-account-title');
 doc.body.append(dialog);
 let pendingClient,client,role='',mode='',profile=null,busy=false,request=0,gate=false,rejectedEnrollment=null;

 function returnedFromEnrollment(){return new URL(win.location.href).searchParams.get('enrollment')==='enrolled';}
 function wantsEnrollment(user){
  if(role==='enrolled'||returnedFromEnrollment())return true;
  try{return win.localStorage.getItem(pendingEnrollment+user.uid)==='1';}catch{return false;}
 }
 function saveEnrollmentIntent(user){
  try{win.localStorage.setItem(pendingEnrollment+user.uid,'1');}catch{}
 }
 function clearEnrollmentIntent(user){
  try{win.localStorage.removeItem(pendingEnrollment+user.uid);}catch{}
  if(returnedFromEnrollment()){
   const url=new URL(win.location.href);
   url.searchParams.delete('enrollment');win.history.replaceState(win.history.state,'',url);
  }
 }

 function service(){
  if(!pendingClient)pendingClient=load(win,endpoint).then(value=>(client=value)).catch(error=>{pendingClient=null;throw error;});
  return pendingClient;
 }
 function setRemember(value){
  try{if(value){win.localStorage.setItem(remember,'1');win.sessionStorage.setItem(remember,'1');}
  else {win.localStorage.removeItem(remember);win.sessionStorage.removeItem(remember);}}catch{}
 }
 function learnerNote(){
  const note=bar.querySelector('[data-hub-account-note]');
  const identity=doc.documentElement.dataset.hubAccountId;
  if(!profile||!identity){note.textContent='';return;}
  const day=cairoPortalDay(new win.Date()).toISOString().slice(0,10);
  let complete=false;
  try{complete=win.localStorage.getItem('sb-hub-task-v1:'+identity+':daily:'+day)==='1';}catch{}
  note.textContent=complete
   ? 'You’ve finished today’s challenge. Pick up a scene or try a quick speaking practice.'
   : (profile.role==='enrolled'
     ? 'Your class materials are ready when you are. Start with today’s challenge or open your book.'
     : 'Try today’s challenge or warm up in SB Studio.');
 }
 function paint(value,user=null){
  value=value?{...value,nickname:String(user?.displayName||value.displayName||'').trim().slice(0,40)}:null;
  profile=value;
  setHubAccountUser(doc,value?user:null,endpoint);
  host.dataset.accountRole=value?.role||'';
  host.dataset.accountLevel=value?.role==='enrolled'?String(value.level||''):'';
  for(const card of host.querySelectorAll('[data-portal-tab]')){
   if(!enrolledDashboardSections.includes(card.dataset.portalTab))continue;
   if(value?.role==='free'&&!card.hidden){
    card.dataset.hiddenForGuest='';card.hidden=true;
   }else if(value?.role!=='free'&&card.hasAttribute('data-hidden-for-guest')){
    delete card.dataset.hiddenForGuest;card.hidden=false;
   }
  }
  const guide=host.querySelector('.hub-dashboard-guide p');
  if(guide){
   guide.dataset.defaultCopy ||= guide.textContent;
   guide.textContent=value?.role==='free'?'Try today’s challenge, warm up with a tongue twister, or explore SB Studio and Culture Corner.':guide.dataset.defaultCopy;
  }
  if(value&&user?.uid)doc.documentElement.dataset.hubAccountId=user.uid;
  else delete doc.documentElement.dataset.hubAccountId;
  doc.dispatchEvent(new win.CustomEvent('sb-learning-account-changed',{detail:value||null}));
  const first=String(value?.nickname||'').trim();
  bar.querySelector('[data-hub-name]').textContent=value?(first?'Hi, '+first+'!':'Welcome back!'):'Your Learning Hub';
  const level=String(value?.level||'').trim();
  bar.querySelector('[data-hub-level]').textContent=value?.role==='enrolled'?
   (level?(/^\d+$/.test(level)?'Level ':'')+level:'Enrolled learner'):value?'Free member':'';
  menu.textContent=value?'Sign out':'Sign in';
  accountOptions.hidden=!value;accountOptions.open=false;
  if(value)accountOptions.append(menu);
  else bar.append(menu);
  const card=host.querySelector('#portal-tab-material .learning-space-card-title');
  if(card)card.textContent=value?.role==='enrolled'&&level?'SB Student Zone · Level '+level.replace(/^Level\s+/i,''):'SB Student Zone';
  learnerNote();
  renderNotes(value,user);
 }
 function show(title,html){
  dialog.innerHTML='<button class="popup-close" type="button" data-hub-step="close" aria-label="Close">×</button>'+
   '<h2 id="sb-hub-account-title" tabindex="-1"></h2>'+html+'<p class="sb-hub-account-feedback" role="status"></p>';
  dialog.querySelector('h2').textContent=title;
  dialog.querySelector('[data-hub-step=close]').hidden=gate;
  if(!dialog.open)dialog.showModal();
  dialog.querySelector('h2').focus();
 }
 function feedback(text){const note=dialog.querySelector('[role=status]');if(note)note.textContent=text;}
 const option=(step,title,subtitle)=>'<button type="button" class="sb-account-choice" data-hub-step="'+step+'"><span><strong>'+title+'</strong><small>'+subtitle+'</small></span><span aria-hidden="true">›</span></button>';
 const back=(step,label)=>'<button type="button" class="sb-account-back" data-hub-step="'+step+'">‹ '+label+'</button>';
 function chooseRole(){
  show('Sign in to Learning Hub','<div class="sb-account-intro"><span class="sb-account-hello" aria-hidden="true">Hi!</span><p>What are we practising today?</p>'+
   '<p>A quick challenge, a scene, or another go at that tricky sound?</p></div>'+
   '<button type="button" class="button sb-account-primary" data-hub-step="returning">Sign in to my account <span aria-hidden="true">→</span></button>'+
   '<div class="sb-account-choices">'+
   option('enrolled','Create an enrolled account','Use the email registered with your coach.')+
   option('free','Join as a guest','Explore daily practice, Studio and Culture Corner.')+'</div>');
 }
 function accountForm(next){
  rejectedEnrollment=null;mode=next;
  const create=mode==='create',reset=mode==='reset';
  show(create?'Create your account':reset?'Reset your password':'Sign in to Learning Hub','<form>'+
   (create?'<label>Nickname<input name="displayName" autocomplete="nickname" required maxlength="40"></label>':'')+
   '<label>'+(role==='enrolled'?'Email you registered with':'Email')+'<input name="email" type="email" autocomplete="email" required maxlength="254"></label>'+
   (reset?'':'<label>Password<input name="password" type="password" required autocomplete="'+(create?'new-password':'current-password')+'" '+(create?'minlength="6"':'')+' maxlength="128"></label>')+
   '<button type="submit" class="button">'+(create?'Create account':reset?'Send reset link':'Sign in')+'</button>'+
   (create||reset?'':'<button type="button" class="sb-account-back" data-hub-step="reset">Forgot password?</button>')+
   '</form>'+(create&&role==='enrolled'?back('signin','Already have an account? Sign in'):'')+back(reset?'signin':'roles',reset?'Back to sign in':'Back to Learning Hub sign-in'));
 }
 function verification(user, sent){
  show('Verify your email','<p data-verification-copy></p>'+
   (sent?'':'<button type="button" class="button" data-hub-step="resend">Send verification email</button>')+
   back('verified-signin','Go to sign-in'));
  dialog.querySelector('[data-verification-copy]').textContent=(sent?'We sent a link to ':'Open the verification link sent to ')+user.email+'. Then return here to sign in.';
 }
 async function operation(task){
  if(busy)return;
  busy=true;
  const controls=[...dialog.querySelectorAll('button')];controls.forEach(button=>button.disabled=true);
  feedback('One moment…');
  try{await task(await service());}catch(error){feedback(messages[error.code]||(error.code?'Could not complete this request. Please try again.':error.message));}
  finally{busy=false;controls.forEach(button=>button.disabled=false);}
 }
 async function signOut(){
  request++;
  setRemember(false);
  paint(null);
  await client?.signOut();
 }
 dialog.addEventListener('cancel',event=>{if(busy||gate)event.preventDefault();});
 dialog.addEventListener('close',()=>{
  if(gate&&!profile&&host.inert&&!host.hidden)chooseRole();
 });
 dialog.addEventListener('click',event=>{
  const action=event.target.closest('[data-hub-step]')?.dataset.hubStep;
  if(busy||!action)return;
  if(action==='close'){if(!gate)dialog.close();return;}
  if(action==='roles'){role='';chooseRole();return;}
  if(action==='returning'){role='';accountForm('signin');return;}
  if(['enrolled','free'].includes(action)){role=action;accountForm('create');return;}
  if(['signin','create','reset'].includes(action)){accountForm(action);return;}
  if(action==='continue-guest'&&rejectedEnrollment){
   clearEnrollmentIntent(rejectedEnrollment);role='free';rejectedEnrollment=null;
   event.target.closest('[data-hub-step]').remove();
   feedback('Sign in again to continue as a guest.');
   return;
  }
  if(action==='verified-signin'){void operation(async connector=>{await connector.signOut();accountForm('signin');});return;}
  if(action==='resend')void operation(async connector=>{
   const user=connector.current();
   if(!user)throw Error('Sign in again to request a verification email.');
   await connector.verify(user,{enrolled:wantsEnrollment(user)});await connector.signOut();verification(user,true);
  });
 });
 dialog.addEventListener('submit',event=>{
  event.preventDefault();
  const form=event.target,email=form.elements.email.value.trim();
  void operation(async connector=>{
   const epoch=++request;
   if(mode==='reset'){
    try{await connector.reset(email);}catch(error){if(error.code!=='auth/user-not-found')throw error;}
    show('Check your email','<p>If there’s an account for this email, you’ll receive a password reset link.</p>'+back('signin','Back to sign in'));
    return;
   }
   if(mode==='create'){
    const name=form.elements.displayName.value.trim();
    if(!name||name.length>40)throw Error('Choose a nickname of up to 40 characters.');
    const user=await connector.create(email,form.elements.password.value,name);
    if(epoch!==request){await connector.signOut();return;}
    if(role==='enrolled')saveEnrollmentIntent(user);
    await connector.verify(user,{enrolled:role==='enrolled'});await connector.signOut();verification(user,true);return;
   }
   const user=await connector.signIn(email,form.elements.password.value);
   if(epoch!==request){await connector.signOut();return;}
   if(!user.emailVerified){if(role==='enrolled')saveEnrollmentIntent(user);verification(user,false);return;}
   let value;
   try{value=await getProfile(win,endpoint,user);}catch(error){await connector.signOut();throw error;}
   if(epoch!==request)return;
   if(wantsEnrollment(user)&&value.role!=='enrolled'){
    await connector.signOut();
    rejectedEnrollment=user;
    if(!dialog.querySelector('[data-hub-step=continue-guest]')){
     const option=doc.createElement('button');
     option.type='button';option.className='sb-account-back';option.dataset.hubStep='continue-guest';
     option.textContent='Continue as a guest';
     dialog.querySelector('.sb-hub-account-feedback').after(option);
    }
    throw Error(enrollmentError);
   }
   if(wantsEnrollment(user))clearEnrollmentIntent(user);
   gate=false;paint(value,user);setRemember(true);dialog.close();menu.focus();
  });
 });
 menu.addEventListener('click',()=>{
  bar.querySelector('[data-hub-account-note]').textContent='';
  if(profile){
   const portalSignOut=root.querySelector('#portal-sign-out');
   if(portalSignOut)portalSignOut.click();
   else void signOut().catch(()=>{});
   return;
  }
  chooseRole();
 });
 doc.addEventListener('portal-sign-out',()=>{void signOut().catch(()=>{});if(dialog.open)dialog.close();});
 doc.addEventListener('sb-learning-mission-complete',learnerNote);
 paint(null);
 try{
  if(!returnedFromEnrollment()&&(win.localStorage.getItem(remember)==='1'||win.sessionStorage.getItem(remember)==='1')){
   const epoch=++request;
   void service().then(async connector=>{
    const user=connector.current();
    if(!user?.emailVerified){setRemember(false);return;}
    const value=await getProfile(win,endpoint,user);
    if(epoch!==request)return;
    if(wantsEnrollment(user)&&value.role!=='enrolled'){setRemember(false);await connector.signOut();return;}
    gate=false;setRemember(true);paint(value,user);
    if(dialog.open)dialog.close();
   }).catch(()=>{if(epoch===request)setRemember(false);});
  }
 }catch{}
 let lastProfileCheck=0,refreshing=false;
 async function refreshAssignedLevel(force=false){
  const user=client?.current(),epoch=request;
  if(!profile||!user?.emailVerified||refreshing||!force&&(doc.hidden||host.hidden||Date.now()-lastProfileCheck<60000))return;
  refreshing=true;lastProfileCheck=Date.now();
  try{
   const current=await getProfile(win,endpoint,user);
   if(epoch===request&&profile&&(current.role!==profile.role||current.level!==profile.level||current.displayName!==profile.displayName))paint(current,user);
  }catch{}finally{refreshing=false;}
 }
 win.addEventListener('focus',()=>void refreshAssignedLevel());
 doc.addEventListener('visibilitychange',()=>void refreshAssignedLevel());
 win.setInterval(()=>void refreshAssignedLevel(),90000);
 doc.addEventListener('student-portal-locking',()=>{gate=false;if(dialog.open)dialog.close();});
 return {
  refreshAssignedLevel,
  openSignIn(isCurrent){
   if(isCurrent()&&!profile&&!dialog.open){gate=true;chooseRole();}
  }
 };
}
