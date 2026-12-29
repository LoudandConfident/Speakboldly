// Additive staging integration for the existing Clients project.
// Only the authenticated instructor router may call sbHubIssueEnrollmentInvite_.
function sbHubInviteClient_(sheet,email){
  const rows=sheet&&sheet.getLastRow()>1?sheet.getRange(2,1,sheet.getLastRow()-1,15).getValues():[];
  const matches=rows.filter(row=>row[0]&&String(row[14]).toLowerCase()!=='false'&&
    String(row[2]||'').replace(/^'/,'').trim().toLowerCase()===email);
  return matches.length===1?matches[0]:null;
}
function sbHubInviteKey_(token){
  return 'SB_HUB_INVITE_'+Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,token)).replace(/=+$/,'');
}
function sbHubIssueEnrollmentInvite_(data,connection){
  const email=String(data.email||'').trim().toLowerCase();
  if(email.length>254||!sbHubInviteClient_(connection.sheet,email))throw Error('Choose a unique active client email.');
  const token=Utilities.getUuid()+Utilities.getUuid();
  const props=PropertiesService.getScriptProperties();
  const now=Date.now(), expires=now+7*86400000;
  const values=props.getProperties();
  for(const name of Object.keys(values).filter(key=>key.startsWith('SB_HUB_INVITE_'))){
    try{
      const previous=JSON.parse(values[name]);
      if(previous.expires<=now||previous.email===email)props.deleteProperty(name);
    }catch(_){props.deleteProperty(name);}
  }
  props.setProperty(sbHubInviteKey_(token),JSON.stringify({email,expires}));
  return response({ok:true,code:token,expires});
}
function sbHubCheckEnrollmentInvite_(data){
  if(data.action!=='learningHubEnrollmentInviteCheck')return null;
  const token=String(data.invite||'').trim(),email=String(data.email||'').trim().toLowerCase();
  const fail=()=>response({ok:false,error:'This invitation could not be verified. Use the email registered with your coach and the current invitation code.'});
  if(!/^[a-f0-9-]{72}$/i.test(token)||email.length>254)return fail();
  const props=PropertiesService.getScriptProperties();
  const saved=props.getProperty(sbHubInviteKey_(token));
  if(!saved)return fail();
  let invite;
  try{invite=JSON.parse(saved);}catch(_){return fail();}
  if(invite.email!==email||!Number.isFinite(invite.expires)||invite.expires<=Date.now())return fail();
  const book=SpreadsheetApp.openById(props.getProperty('CLIENT_SHEET_ID'));
  if(!sbHubInviteClient_(book.getSheetByName('Clients'),email))return fail();
  return response({ok:true});
}

// Invoke in the learner branch of the existing book-key handler, before key lookup.
// Keep the folder authentication that follows to protect each assigned folder.
function sbHubRequireAssignedBook_(data,level){
  const props=PropertiesService.getScriptProperties();
  if(props.getProperty('SB_LEARNER_ACCOUNT_BOOK_LOCK')!=='true')return;
  if(typeof sbFirebaseLearningHubRoute!=='function')throw Error('Learning Hub account verification is temporarily unavailable.');
  const output=sbFirebaseLearningHubRoute({action:'learningHubAccountProfile',idToken:data.idToken});
  const result=JSON.parse(output.getContent());
  const assigned=String(result.profile?.level||'').match(/^(?:Level\s+)?([1-9]|1[0-2])$/i);
  if(result.ok!==true||result.profile?.role!=='enrolled'||!assigned||Number(assigned[1])!==level){
    throw Error('This book is different from the one assigned to your enrolled account.');
  }
}
