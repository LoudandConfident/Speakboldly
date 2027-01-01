// Firebase browser configuration. The Clients web app verifies the ID token and determines enrollment.
const firebaseConfig={
 apiKey:'AIzaSyAaTLOhCwoJnhjJNBLFYcw0lC-i-RjDCRo',
 authDomain:'speak-boldly-learning-hub.firebaseapp.com',
 projectId:'speak-boldly-learning-hub',
 storageBucket:'speak-boldly-learning-hub.firebasestorage.app',
 messagingSenderId:'129043443014',
 appId:'1:129043443014:web:8a2257196052f20a384947'
};

export async function loadHubFirebase(win,endpoint){
 const status=await win.fetch(endpoint,{method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain;charset=UTF-8'},
  body:JSON.stringify({action:'learningHubAccountStatus'}),signal:win.AbortSignal?.timeout?.(12000)});
 const readiness=await status.json();
 if(!status.ok||readiness.ok!==true||![1,2].includes(readiness.version)||readiness.project!==firebaseConfig.projectId){
  throw Error('Learning Hub sign-in is being prepared. Please try again shortly.');
 }
 const base='https://www.gstatic.com/firebasejs/11.10.0/';
 const [app,sdk]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js')]);
 const auth=sdk.initializeAuth(app.initializeApp(firebaseConfig,'learning-hub'),{persistence:[sdk.browserLocalPersistence,sdk.browserSessionPersistence]});
 const actionSettings={url:'https://speakboldly.space/learn/'};
 await auth.authStateReady();
 return {
  current:()=>auth.currentUser,
  create:async(email,password,name)=>{
   const {user}=await sdk.createUserWithEmailAndPassword(auth,email,password);
   await sdk.updateProfile(user,{displayName:name});
   return user;
  },
  signIn:async(email,password)=>(await sdk.signInWithEmailAndPassword(auth,email,password)).user,
  verify:(user,{enrolled=false}={})=>sdk.sendEmailVerification(user,enrolled
   ? {url:actionSettings.url+'?enrollment=enrolled'}
   : actionSettings),
  reset:email=>sdk.sendPasswordResetEmail(auth,email,actionSettings),
  signOut:()=>sdk.signOut(auth)
 };
}

export async function checkHubEnrollmentInvite(win,endpoint,email,invite){
 const result=await win.fetch(endpoint,{method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain;charset=UTF-8'},
  body:JSON.stringify({action:'learningHubEnrollmentInviteCheck',email,invite}),signal:win.AbortSignal?.timeout?.(15000)});
 const data=await result.json();
 if(!result.ok||data.ok!==true)throw Error('This invitation could not be verified. Use the email registered with your coach and the current invitation code.');
}

export async function fetchHubProfile(win,endpoint,user){
 if(!user?.emailVerified)throw Error('Verify your email before signing in.');
 const idToken=await user.getIdToken(true);
 const result=await win.fetch(endpoint,{method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain;charset=UTF-8'},
  body:JSON.stringify({action:'learningHubAccountProfile',idToken}),signal:win.AbortSignal?.timeout?.(15000)});
 const data=await result.json();
 if(!result.ok||data.ok!==true||!['enrolled','free'].includes(data.profile?.role)){
  throw Error('Your Learning Hub profile could not load. Try again shortly.');
 }
 return data.profile;
}
