// Private, appointment-linked shared notebook. Uses the existing instructor and Firebase identity checks.
function sbSessionNotebookRoute(data) {
  if (data.action === 'sessionNotebookStatus') return response({ok:true,version:2});
  const coachActions = ['sessionNotebookCoachOpen', 'sessionNotebookCoachSave', 'sessionNotebookCoachClose'];
  const learnerActions = ['sessionNotebookLearnerList'];
  if (!coachActions.includes(data.action) && !learnerActions.includes(data.action)) return null;
  const coach = coachActions.includes(data.action);
  const opening = data.action === 'sessionNotebookCoachOpen';
  const closing = data.action === 'sessionNotebookCoachClose';
  let book, clientId;
  if (coach) {
    const connection = sbRequireClientConnection(data);
    book = connection.book;
    clientId = sbSessionNotebookId_(data.clientId);
    const clients = connection.sheet;
    if (clients.getLastRow() < 2 ||
        !clients.getRange(2,1,clients.getLastRow()-1,1).getValues().some(row=>String(row[0])===clientId)) {
      throw Error('Choose a current client.');
    }
  } else {
    const account = sbHubVerifiedFirebaseAccount_(data.idToken);
    book = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('CLIENT_SHEET_ID'));
    const client = sbHubInviteClient_(book.getSheetByName('Clients'), String(account.email||'').trim().toLowerCase());
    if (!client) throw Error('Session Notes is available to enrolled learners.');
    clientId = sbSessionNotebookId_(String(client[0]));
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const calendar = book.getSheetByName('Sessions');
    if (!calendar) throw Error('The Sessions sheet is unavailable.');
    const rows = calendar.getLastRow() > 1 ? calendar.getRange(2,1,calendar.getLastRow()-1,8).getValues() : [];
    const sessions = rows.filter(row=>row[0]&&String(row[1])===clientId&&row[7]!=='cancelled')
      .map(row=>({id:String(row[0]),date:row[3] instanceof Date ? Utilities.formatDate(row[3],'Africa/Cairo','yyyy-MM-dd') : String(row[3]), time:String(row[4]||''), number:String(row[2]), startsAt:Number(new Date(row[5]))}))
      .sort((a,b)=>(b.date+' '+b.time).localeCompare(a.date+' '+a.time))
      .map(item=>({...item,label:'Session '+item.number+' · '+item.date+(item.time?' · '+item.time:'')}));
    const requested = data.sessionId ? sbSessionNotebookId_(data.sessionId) : '';
    const now=Date.now();
    const current=sessions.find(item=>item.startsAt<=now)||sessions.at(-1);
    const session = requested ? sessions.find(item=>item.id===requested) : current;
    if (!session && (requested || coach)) throw Error('This session is unavailable for this client.');
    if (!session) return response({ok:true,sessions,session:null});

    let sheet = book.getSheetByName('Shared session notes');
    const headers = ['Session ID','Client ID','Coach JSON'];
    if (sheet && JSON.stringify(sheet.getRange(1,1,1,3).getValues()[0])!==JSON.stringify(headers)) {
      throw Error('The shared notes sheet headers do not match.');
    }
    const keys = sheet && sheet.getLastRow()>1 ? sheet.getRange(2,1,sheet.getLastRow()-1,2).getValues() : [];
    const matched = keys.map((row,i)=>({row,index:i+2})).filter(entry=>String(entry.row[0])===session.id&&String(entry.row[1])===clientId);
    if(matched.length>1)throw Error('There is more than one notebook for this appointment.');
    const row = matched[0]?.index;
    const cell = row ? sheet.getRange(row,3).getValue() : '';
    let entry = cell ? JSON.parse(String(cell)) : {revision:0,notes:'',reminder:'',color:'honey',opened:false,live:false};
    if (coach) {
      if (!opening && !entry.opened) throw Error('Open the lesson notes before editing.');
      if (!opening && data.revision!==entry.revision) throw Error('Another window updated these notes. Reopen the saved version before editing.');
      entry = opening
        ? {...entry,revision:entry.revision+1,opened:true,live:true}
        : {revision:entry.revision+1,opened:true,live:!closing,
           notes:sbSessionNotebookText_(data.notes,12000),reminder:sbSessionNotebookText_(data.reminder,300),
           color:['honey','sage','lavender','rose'].includes(data.color)?data.color:'honey'};
      if (!sheet) {
        sheet=book.insertSheet('Shared session notes');
        sheet.appendRow(headers);
      }
      if (row) sheet.getRange(row,3).setValue(JSON.stringify(entry));
      else sheet.appendRow([session.id,clientId,JSON.stringify(entry)]);
      SpreadsheetApp.flush();
    }
    const visible = entry.opened===true;
    return response({ok:true,sessions,session:{...session,coach:{
      opened:visible,live:visible&&entry.live===true,
      notes:visible?entry.notes:'',reminder:visible?entry.reminder:'',
      color:visible?entry.color:'honey',revision:coach?entry.revision:0
    }}});
  } finally {
    lock.releaseLock();
  }
}
function sbSessionNotebookId_(value) {
  if(typeof value!=='string'||!/^[A-Za-z0-9-]{1,100}$/.test(value))throw Error('Invalid session or client selection.');
  return value;
}
function sbSessionNotebookText_(value,max) {
  if(typeof value!=='string'||value.length>max)throw Error('Your notes are too long. Please shorten them.');
  return value;
}
