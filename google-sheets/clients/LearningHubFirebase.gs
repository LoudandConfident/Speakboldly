// Public Firebase Web API key for this project. Passwords and service-account keys are not used here.
const SB_HUB_FIREBASE_WEB_KEY = 'AIzaSyAaTLOhCwoJnhjJNBLFYcw0lC-i-RjDCRo';
const SB_HUB_FIREBASE_PROJECT = 'speak-boldly-learning-hub';

// Call once near the start of doPost after validating the request body.
function sbFirebaseLearningHubRoute(data) {
  if(data.action==='learningHubAccountStatus')return response({ok:true,
    version:PropertiesService.getScriptProperties().getProperty('SB_HUB_ACCOUNTS_READY')==='true'?2:1,
    project:SB_HUB_FIREBASE_PROJECT});
  const invite=sbHubCheckEnrollmentInvite_(data);
  if(invite!==null)return invite;
  if(['learningHubVideoProgressGet','learningHubVideoProgressSave'].includes(data.action)){
    return sbHubVideoProgress_(data);
  }
  if(data.action!=='learningHubAccountProfile')return null;
  const account=sbHubVerifiedFirebaseAccount_(data.idToken);
  const email=String(account.email||'').trim().toLowerCase();
  if(email.length>254||!/^\S+@\S+\.\S+$/.test(email))throw Error('Sign in with a verified email address.');
  const book=SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('CLIENT_SHEET_ID'));
  const sheet=book.getSheetByName('Clients');
  if(!sheet)throw Error('The Clients list is temporarily unavailable.');
  const client=sbHubInviteClient_(sheet,email);
  const displayName=String((client?client[1]:account.displayName)||'').replace(/^'/,'').trim().slice(0,100);
  return response({ok:true,profile:{displayName,role:client?'enrolled':'free',
    level:client?String(client[4]||'').replace(/^'/,'').trim().slice(0,100):''}});
}

function sbHubVerifiedFirebaseAccount_(idToken) {
  const token=typeof idToken==='string'?idToken:'';
  if(token.length>8192||!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token))throw Error('Sign in to Learning Hub again.');
  const part=token.split('.')[1];
  let claims;
  try{
    const bytes=Utilities.base64DecodeWebSafe(part+'='.repeat((4-part.length%4)%4));
    claims=JSON.parse(Utilities.newBlob(bytes).getDataAsString());
  }catch(_){throw Error('Sign in to Learning Hub again.');}
  // The decoded claims only reject wrong-project requests. Identity Toolkit verifies the token.
  if(claims?.aud!==SB_HUB_FIREBASE_PROJECT||claims.iss!=='https://securetoken.google.com/'+SB_HUB_FIREBASE_PROJECT||
     typeof claims.sub!=='string'||!claims.sub||!Number.isFinite(claims.exp)||claims.exp*1000<=Date.now()){
    throw Error('Sign in to Learning Hub again.');
  }
  const result=UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+SB_HUB_FIREBASE_WEB_KEY,{
    method:'post',contentType:'application/json',payload:JSON.stringify({idToken:token}),muteHttpExceptions:true
  });
  const status=result.getResponseCode();
  if(status===429||status>=500)throw Error('Account verification is temporarily unavailable. Try again shortly.');
  if(status!==200)throw Error('Sign in to Learning Hub again.');
  const users=JSON.parse(result.getContentText()).users;
  const account=Array.isArray(users)&&users.length===1?users[0]:null;
  if(!account||account.localId!==claims.sub||account.disabled===true||account.emailVerified!==true){
    throw Error('Verify your email before signing in to Learning Hub.');
  }
  return account;
}
