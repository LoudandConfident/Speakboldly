// Private, appointment-linked shared notebook. Uses the existing instructor and Firebase identity checks.
function sbSessionNotebookRoute(data) {
  const coachActions = ['sessionNotebookCoachList', 'sessionNotebookCoachSave'];
  const learnerActions = ['sessionNotebookLearnerList', 'sessionNotebookLearnerSave'];
  if (!coachActions.includes(data.action) && !learnerActions.includes(data.action)) return null;
  const coach = coachActions.includes(data.action);
  const actor = coach ? 'coach' : 'learner';
  const saving = data.action.endsWith('Save');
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
    if (!session && (requested || saving)) throw Error('This session is unavailable for this client.');
    if (!session) return response({ok:true,sessions,session:null});

    let sheet = book.getSheetByName('Shared session notes');
    const headers = ['Session ID','Client ID','Coach JSON','Learner JSON'];
    if (sheet && JSON.stringify(sheet.getRange(1,1,1,4).getValues()[0])!==JSON.stringify(headers)) {
      throw Error('The shared notes sheet headers do not match.');
    }
    const keys = sheet && sheet.getLastRow()>1 ? sheet.getRange(2,1,sheet.getLastRow()-1,2).getValues() : [];
    const matched = keys.map((row,i)=>({row,index:i+2})).filter(entry=>String(entry.row[0])===session.id&&String(entry.row[1])===clientId);
    if(matched.length>1)throw Error('There is more than one notebook for this appointment.');
    let row = matched[0]?.index;
    const cells = row ? sheet.getRange(row,3,1,2).getValues()[0] : ['', ''];
    const entry = {
      coach:cells[0] ? JSON.parse(String(cells[0])) : sbSessionNotebookBlank_(),
      learner:cells[1] ? JSON.parse(String(cells[1])) : sbSessionNotebookBlank_()
    };
    if (saving) {
      if (data.revision!==entry[actor].revision) throw Error('These notes changed in another tab. Reopen this session before saving.');
      const next = {
        revision:entry[actor].revision+1,
        notes:sbSessionNotebookText_(data.notes,6000),
        privateNotes:sbSessionNotebookText_(data.privateNotes,4000),
        reminder:sbSessionNotebookText_(data.reminder,180),
        share:data.share===true
      };
      if (!sheet) {
        sheet=book.insertSheet('Shared session notes');
        sheet.appendRow(headers);
      }
      const column=coach?3:4;
      if (row) {
        sheet.getRange(row,column).setValue(JSON.stringify(next));
      } else {
        sheet.appendRow([session.id,clientId,coach?JSON.stringify(next):'',coach?'':JSON.stringify(next)]);
      }
      SpreadsheetApp.flush();
      entry[actor]=next;
    }
    return response({ok:true,sessions,session:{...session,
      coach:sbSessionNotebookView_(entry.coach,coach),learner:sbSessionNotebookView_(entry.learner,!coach)}});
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
  return value.trim();
}
function sbSessionNotebookBlank_() {
  return {revision:0,notes:'',privateNotes:'',reminder:'',share:false};
}
function sbSessionNotebookView_(record,owner) {
  if(owner)return record;
  return record.share?{...sbSessionNotebookBlank_(),notes:record.notes,reminder:record.reminder,share:true}:sbSessionNotebookBlank_();
}
