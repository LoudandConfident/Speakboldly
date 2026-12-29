// One row per Firebase account and clip in the existing private spreadsheet.
// Only the verified Firebase UID determines the key. No email or ID token is stored.
function sbHubVideoProgress_(data) {
  const properties=PropertiesService.getScriptProperties();
  if(properties.getProperty('SB_HUB_ACCOUNTS_READY')!=='true')throw Error('Video sync is temporarily unavailable.');
  const save=data.action==='learningHubVideoProgressSave',clip=data.clip;
  if(typeof clip!=='string'||!/^[A-Za-z0-9:_-]{1,120}$/.test(clip))throw Error('Choose a video.');
  if(save&&(!Number.isSafeInteger(data.revision)||data.revision<0||
    !Number.isSafeInteger(data.position)||data.position<0||data.position>86400)){
    throw Error('The video progress could not be saved.');
  }
  const account=sbHubVerifiedFirebaseAccount_(data.idToken);
  const book=SpreadsheetApp.openById(properties.getProperty('CLIENT_SHEET_ID'));
  const key='clip:'+account.localId+':'+clip;
  const lock=LockService.getScriptLock();
  lock.waitLock(10000);
  try{
    let sheet=book.getSheetByName('Learning Hub video progress');
    const last=sheet?.getLastRow()||0;
    const found=last>1?sheet.getRange(2,1,last-1,1).createTextFinder(key)
      .matchEntireCell(true).matchCase(true).findNext():null;
    const row=found?.getRow();
    const current=row?sheet.getRange(row,2,1,2).getValues()[0]:[0,0];
    const [position,revision]=current;
    if(!save)return response({ok:true,position,revision});
    if(position===data.position)return response({ok:true,position,revision});
    if(revision!==data.revision)return response({ok:true,position,revision,conflict:true});
    if(!sheet)sheet=book.insertSheet('Learning Hub video progress');
    if(!last){sheet.appendRow(['Firebase account and clip','Position (seconds)','Revision','Updated at (UTC)']);sheet.setFrozenRows(1);}
    sheet.getRange(row||Math.max(2,last+1),1,1,4).setValues([[key,data.position,revision+1,new Date()]]);
    SpreadsheetApp.flush();
    return response({ok:true,position:data.position,revision:revision+1});
  }finally{
    lock.releaseLock();
  }
}
