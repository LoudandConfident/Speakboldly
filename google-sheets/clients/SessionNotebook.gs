// Private, appointment-linked shared notebook. Uses the existing instructor and Firebase identity checks.
function sbSessionNotebookRoute(data) {
  if (data.action === 'sessionNotebookStatus') return response({ok:true,version:3,analysisVersion:1});
  const coachActions = ['sessionNotebookCoachOpen', 'sessionNotebookCoachSave', 'sessionNotebookCoachClose', 'sessionNotebookCoachAgenda', 'sessionNotebookCoachDiagnosisGet', 'sessionNotebookCoachDiagnosisSave'];
  const learnerActions = ['sessionNotebookLearnerList', 'sessionNotebookLearnerSave', 'sessionNotebookLearnerAnalysis', 'sessionNotebookLearnerDashboard', 'sessionNotebookLearnerDashboardSave'];
  if (!coachActions.includes(data.action) && !learnerActions.includes(data.action)) return null;
  const coach = coachActions.includes(data.action);
  const opening = data.action === 'sessionNotebookCoachOpen';
  const closing = data.action === 'sessionNotebookCoachClose';
  let book, clientId, connectionIdentity, learnerEmail, studentCode;
  if (coach) {
    const connection = sbRequireClientConnection(data);
    book = connection.book;
    connectionIdentity=String(Session.getEffectiveUser().getEmail()||'Instructor');
    clientId = sbSessionNotebookId_(data.clientId);
    const clients = connection.sheet;
    if (clients.getLastRow() < 2 ||
        !clients.getRange(2,1,clients.getLastRow()-1,1).getValues().some(row=>String(row[0])===clientId)) {
      throw Error('Choose a current client.');
    }
  } else {
    const account = sbHubVerifiedFirebaseAccount_(data.idToken);
    learnerEmail=String(account.email||'').trim().toLowerCase();
    book = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('CLIENT_SHEET_ID'));
    const client = sbHubInviteClient_(book.getSheetByName('Clients'), learnerEmail);
    if (!client) throw Error('Session Notes is available to enrolled learners.');
    clientId = sbSessionNotebookId_(String(client[0]));
    const code=String(client[3]??'').replace(/^'/,'').trim();
    studentCode=/^\d{1,4}$/.test(code)?code.padStart(4,'0'):'';
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const calendar = book.getSheetByName('Sessions');
    if (!calendar) throw Error('The Sessions sheet is unavailable.');
    const rows = calendar.getLastRow() > 1 ? calendar.getRange(2,1,calendar.getLastRow()-1,12).getValues() : [];
    const sessions = rows.filter(row=>row[0]&&String(row[1])===clientId&&row[7]!=='cancelled')
      .map(row=>({id:String(row[0]),date:row[3] instanceof Date ? Utilities.formatDate(row[3],'Africa/Cairo','yyyy-MM-dd') : String(row[3]), time:String(row[4]||''), number:String(row[2]), program:String(row[10]||''), level:String(row[11]||'').replace(/^'/,''), startsAt:Number(new Date(row[5]))}))
      .sort((a,b)=>(b.date+' '+b.time).localeCompare(a.date+' '+a.time))
      .map(item=>({...item,label:'Session '+item.number+' · '+item.date+(item.time?' · '+item.time:'')}));
    if(data.action.startsWith('sessionNotebookLearnerDashboard'))return response({...sbSessionLearnerDashboard_(book,clientId,learnerEmail,sessions,data),...(data.action==='sessionNotebookLearnerDashboard'?{studentCode}:{})});
    if (data.action === 'sessionNotebookCoachAgenda') return response({ok:true,sessions});
    if (coach && data.action.startsWith('sessionNotebookCoachDiagnosis') && data.sessionId==='baseline') {
      return response({ok:true,session:{id:'baseline',label:'Initial baseline'},
        diagnosis:sbSessionDiagnosis_(book,clientId,'baseline',data,connectionIdentity,sessions)});
    }
    const requested = data.sessionId ? sbSessionNotebookId_(data.sessionId) : '';
    const now=Date.now();
    const current=sessions.find(item=>item.startsAt<=now)||sessions.at(-1);
    let session = requested ? sessions.find(item=>item.id===requested) : current;
    if (data.action === 'sessionNotebookLearnerAnalysis') {
      return response({ok:true,...sbSessionDiagnosisEntries_(book,clientId,sessions)});
    }
    if (!session && (requested || coach)) throw Error('This session is unavailable for this client.');
    if (!session) return response({ok:true,sessions,session:null});

    if (data.action.startsWith('sessionNotebookCoachDiagnosis')) {
      return response({ok:true,session,diagnosis:sbSessionDiagnosis_(book, clientId, session.id, data, connectionIdentity, sessions)});
    }

    let sheet = book.getSheetByName('Shared session notes');
    const headers = ['Session ID','Client ID','Coach JSON'];
    if (sheet && JSON.stringify(sheet.getRange(1,1,1,3).getValues()[0])!==JSON.stringify(headers)) {
      throw Error('The shared notes sheet headers do not match.');
    }
    const rowsWithNotes=sheet&&sheet.getLastRow()>1?sheet.getRange(2,1,sheet.getLastRow()-1,3).getValues():[];
    const owned=new Map();
    rowsWithNotes.forEach(([id,owner,json],index)=>{
      if(String(owner)!==clientId)return;
      if(owned.has(String(id)))throw Error('There is more than one notebook for this appointment.');
      owned.set(String(id),{row:index+2,value:JSON.parse(String(json))});
    });
    const publicSessions=coach?sessions:sessions.filter(item=>owned.get(item.id)?.value.opened===true).map(item=>{
      const note=owned.get(item.id).value;
      return {...item,chapter:note.chapter||'',title:note.title||''};
    });
    if(!coach){
      session=requested?publicSessions.find(item=>item.id===requested):publicSessions.find(item=>owned.get(item.id).value.live)||publicSessions[0];
      if(!session){
        if(data.action==='sessionNotebookLearnerSave')throw Error('Your coach has not opened the notes for this session.');
        return response({ok:true,sessions:publicSessions,session:null});
      }
    }
    const row=owned.get(session.id)?.row;
    let entry=owned.get(session.id)?.value||{revision:0,notes:'',reminder:'',color:['honey','sage','lavender','rose'][(Number(session.number)||1)%4],opened:false,live:false};
    if (coach) {
      if (!opening && !entry.opened) throw Error('Open the lesson notes before editing.');
      if (!opening && data.revision!==entry.revision) throw Error('Another window updated these notes. Reopen the saved version before editing.');
      entry = opening
        ? {...entry,revision:entry.revision+1,opened:true,live:true}
        : {revision:entry.revision+1,opened:true,live:!closing,
           notes:sbSessionNotebookText_(data.notes,20000),chapter:sbSessionNotebookText_(data.chapter??entry.chapter??'',100).trim(),
           title:sbSessionNotebookText_(data.title??entry.title??'',100).trim(),rich:sbSessionNotebookRich_(data.rich,data.notes),reminder:sbSessionNotebookText_(data.reminder,300),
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
    return response({ok:true,sessions:publicSessions,session:{...session,...(coach?{}:{myNotes:sbSessionPrivateLearnerNotes_(book,clientId,session.id,data)}),coach:{
      opened:visible,live:visible&&entry.live===true,
      notes:visible?entry.notes:'',rich:visible?entry.rich||[]:[],chapter:visible?entry.chapter||'':'',
      title:visible?entry.title||'':'',reminder:visible?entry.reminder:'',
      color:visible?entry.color:'honey',revision:coach?entry.revision:0
    }}});
  } finally {
    lock.releaseLock();
  }
}
function sbSessionNotebookRich_(value,notes){
  if(!Array.isArray(value))return [];
  const runs=value.slice(0,750).map(run=>({text:sbSessionNotebookText_(run?.text,20000),
    ...(run.bold===true?{bold:true}:{}),...(run.underline===true?{underline:true}:{}),...(run.highlight===true?{highlight:true}:{})}));
  return JSON.stringify(runs).length>22000||runs.map(run=>run.text).join('')!==notes?[]:runs;
}
function sbSessionPrivateLearnerNotes_(book,clientId,sessionId,data){
  const headers=['Session ID','Client ID','Private notes JSON'];
  let sheet=book.getSheetByName('Learner session notes');
  if(sheet&&JSON.stringify(sheet.getRange(1,1,1,3).getValues()[0])!==JSON.stringify(headers))throw Error('Private notes sheet headers do not match.');
  const rows=sheet&&sheet.getLastRow()>1?sheet.getRange(2,1,sheet.getLastRow()-1,3).getValues():[];
  const matches=rows.map((row,index)=>({row,index})).filter(({row})=>String(row[0])===sessionId&&String(row[1])===clientId);
  if(matches.length>1)throw Error('There is more than one private notebook for this session.');
  const found=matches[0],previous=found?JSON.parse(String(found.row[2])):{revision:0,text:''};
  if(data.action!=='sessionNotebookLearnerSave')return previous;
  if(data.revision!==previous.revision)throw Error('Your notes changed in another window. Copy any unsaved text before reopening this session.');
  const saved={revision:previous.revision+1,text:sbSessionNotebookText_(data.text,12000)};
  if(!sheet){sheet=book.insertSheet('Learner session notes');sheet.appendRow(headers);}
  if(found)sheet.getRange(found.index+2,3).setValue(JSON.stringify(saved));
  else sheet.appendRow([sessionId,clientId,JSON.stringify(saved)]);
  SpreadsheetApp.flush();
  return saved;
}
function sbSessionNotebookId_(value) {
  if(typeof value!=='string'||!/^[A-Za-z0-9-]{1,100}$/.test(value))throw Error('Invalid session or client selection.');
  return value;
}
function sbSessionNotebookText_(value,max) {
  if(typeof value!=='string'||value.length>max)throw Error('Your notes are too long. Please shorten them.');
  return value;
}

// The diagnosis journal is append-only so editing a draft cannot overwrite a published snapshot.
const SB_LANGUAGE_JOURNAL_HEADERS = ['Client ID','Session ID','Revision','Diagnosis JSON'];
const SB_LANGUAGE_STATUS = ['Newly identified','Recurring','Under intervention','Improving','Mastered','Reappeared'];
const SB_LANGUAGE_SKILLS = {
 Speaking:'Spontaneous speaking|Response length|Response speed|Maintaining a conversation|Elaboration|Expressing opinions|Storytelling|Verbal organization|Managing hesitation|Speaking without prompting',
 Grammar:'Sentence construction|Word order|Subject-verb agreement|Verb tenses|Auxiliary verbs|Articles|Prepositions|Pronouns|Question formation|Negative structures|Singular and plural forms|Complex sentences|Recurring grammatical errors',
 Pronunciation:'Consonant sounds|Vowel sounds|Sound discrimination|Word stress|Sentence stress|Intonation|Rhythm|Connected speech|Consonant clusters|Silent letters|Final consonants|Intelligibility',
 Vocabulary:'Active vocabulary|Passive vocabulary|Vocabulary retrieval|Word choice|Collocations|Phrasal verbs|Idioms|Natural expressions|Paraphrasing|Explaining unfamiliar words',
 Listening:'Everyday conversations|Following instructions|Different speeds|Different accents|Specific information|Implied meaning|Listening without translation',
 Reading:'Reading fluency|Reading comprehension|Vocabulary recognition|Understanding context|Main ideas|Reading aloud|Inferring vocabulary meaning',
 Writing:'Sentence accuracy|Paragraph organization|Spelling|Punctuation|Coherence|Written vocabulary|Written expression',
 'Learning habits':'Translating from Arabic|Thinking in English|Retention|Applying previously learned grammar|Self-correction|Transferring knowledge|Independent production',
 Participation:'Willingness to participate|Initiative|Response to correction|Engagement|Completing assigned practice|Independent practice'
};
const SB_LANGUAGE_FIELDS = ['strength','priority','practice','example','improvement','privateNotes','level','objectives','experience','speakingSample','pronunciationSample','material','tags'];
const SB_LANGUAGE_RECORD_FIELDS = {
 errors:['category','incorrect','correct','explanation','recommendation','practice','status'],
 pronunciation:['target','produced','words','sentences','difficulty','articulation','pairs','audio','feedback','status'],
 targets:['skill','current','outcome','start','review','exercises','criteria','status','feedback']
};

function sbLanguageJournal_(book, clientId, known) {
  const sheet=book.getSheetByName('Language analysis journal');
  if (!sheet) return {sheet,entries:[]};
  if (JSON.stringify(sheet.getRange(1,1,1,4).getValues()[0])!==JSON.stringify(SB_LANGUAGE_JOURNAL_HEADERS)) {
    throw Error('The Language analysis journal headers do not match.');
  }
  const last=sheet.getLastRow();
  const rows=last>1?sheet.getRange(2,1,last-1,4).getValues():[];
  return {sheet,entries:rows.filter(row=>String(row[0])===clientId&&(!known||known.has(String(row[1]))))
    .map(row=>({sessionId:String(row[1]),revision:Number(row[2]),...JSON.parse(String(row[3]))}))};
}

function sbSessionDiagnosis_(book, clientId, sessionId, data, instructor, sessions) {
  const journal=sbLanguageJournal_(book,clientId);
  const records=journal.entries.filter(item=>item.sessionId===sessionId);
  const previous=records.at(-1);
  if (data.action==='sessionNotebookCoachDiagnosisGet') {
    const latestPublished=new Map();
    for (const item of journal.entries) if (item.state==='published') latestPublished.set(item.sessionId,item);
    const dates=new Map(sessions.map(session=>[session.id,session.date]));
    const published=[...latestPublished.values()].map(item=>({...item,date:dates.get(item.sessionId)||item.updatedAt.slice(0,10)}))
      .sort((a,b)=>a.date.localeCompare(b.date)||a.updatedAt.localeCompare(b.updatedAt));
    const banks=sbLanguageBanks_(published);
    const previousScores={};
    for(const entry of published)if(entry.sessionId!==sessionId)Object.assign(previousScores,entry.scores);
    return {entry:previous||null,skills:SB_LANGUAGE_SKILLS,statuses:SB_LANGUAGE_STATUS,banks,previousScores,
      history:records.map(({state,revision,updatedAt,instructor})=>({state,revision,updatedAt,instructor})),
      hasBaseline:journal.entries.some(entry=>entry.sessionId==='baseline'&&entry.state==='published')};
  }
  const revision=previous?.revision||0;
  if (data.revision!==revision) throw Error('This diagnosis has changed. Reopen it before editing.');
  if (!['draft','published'].includes(data.state)) throw Error('Choose Save draft or Publish to Analysis.');
  const entry={state:data.state,instructor,updatedAt:new Date().toISOString()};
  for (const key of SB_LANGUAGE_FIELDS) entry[key]=sbSessionNotebookText_(data[key]??'',key==='privateNotes'?2500:1400).trim();
  if (!data.scores||typeof data.scores!=='object'||Array.isArray(data.scores)) throw Error('Check the skills assessed.');
  entry.scores={};
  for (const [key,score] of Object.entries(data.scores)) {
    const [category,skill,extra]=key.split('|');
    if(extra||!Object.hasOwn(SB_LANGUAGE_SKILLS,category)||!SB_LANGUAGE_SKILLS[category].split('|').includes(skill)||
       !Number.isInteger(score)||score<0||score>5) throw Error('Use a score from 0 to 5 for assessed skills.');
    entry.scores[key]=score;
  }
  for (const [key,fields] of Object.entries(SB_LANGUAGE_RECORD_FIELDS)) {
    const rows=data[key]??[];
    if (!Array.isArray(rows)||rows.length>14) throw Error('Use up to 14 entries of each kind per session.');
    entry[key]=rows.map(item=>{
      if(!item||typeof item!=='object'||Array.isArray(item))throw Error('Check the entry details.');
      const parsed={};
      for(const field of fields)parsed[field]=sbSessionNotebookText_(item[field]??'',field==='audio'?600:850).trim();
      if(key==='errors'&&(!parsed.incorrect||!parsed.correct))throw Error('Add both the error and its correction.');
      if(key==='pronunciation'&&!parsed.target)throw Error('Add an IPA sound or a pronunciation feature.');
      if(key==='targets'&&(!parsed.skill||!parsed.outcome||!parsed.criteria||!parsed.review))throw Error('Give every target a skill, outcome, success criteria and a review date.');
      if(parsed.audio&&!/^https:\/\/[^\s<>]+$/i.test(parsed.audio))throw Error('Use an HTTPS reference audio link.');
      if(key==='targets'){
        for(const date of [parsed.start,parsed.review].filter(Boolean))if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw Error('Choose a valid date for this target.');
        if(parsed.start&&parsed.review<parsed.start)throw Error('The review date must be on or after the start date.');
        if(!['Active','Improving','Mastered','Paused'].includes(parsed.status))throw Error('Choose a current target status.');
      }else if(!SB_LANGUAGE_STATUS.includes(parsed.status))throw Error('Choose a pattern status.');
      return parsed;
    });
  }
  const publicText=SB_LANGUAGE_FIELDS.filter(key=>!['privateNotes','tags'].includes(key)).some(key=>entry[key]);
  if(entry.state==='published'&&!publicText&&!Object.keys(entry.scores).length&&
      !Object.keys(SB_LANGUAGE_RECORD_FIELDS).some(key=>entry[key].length))throw Error('Add something the learner can use before publishing.');
  const encoded=JSON.stringify(entry);
  if(encoded.length>47000)throw Error('This assessment is too long. Use shorter observations.');
  let sheet=journal.sheet;
  if(!sheet){sheet=book.insertSheet('Language analysis journal');sheet.appendRow(SB_LANGUAGE_JOURNAL_HEADERS);}
  sheet.appendRow([clientId,sessionId,revision+1,encoded]);
  SpreadsheetApp.flush();
  return {...entry,sessionId,revision:revision+1};
}

function sbSessionDiagnosisEntries_(book, clientId, sessions) {
  const known=new Map(sessions.map(session=>[session.id,session]));
  known.set('baseline',{id:'baseline',date:'',label:'Initial baseline'});
  const latest=new Map();let baseline=null;
  for(const entry of sbLanguageJournal_(book,clientId,known).entries) {
    if(entry.state!=='published')continue;
    const session=known.get(entry.sessionId);
    const {privateNotes,tags,instructor,state,...published}=entry;
    if(entry.sessionId==='baseline'&&!baseline)baseline={scores:published.scores,date:entry.updatedAt.slice(0,10)};
    latest.set(entry.sessionId,{...published,date:session.date||entry.updatedAt.slice(0,10),label:session.label});
  }
  const entries=[...latest.values()].sort((a,b)=>b.date.localeCompare(a.date)||b.updatedAt.localeCompare(a.updatedAt));
  return {entries,baseline,banks:sbLanguageBanks_(entries.slice().reverse())};
}

function sbLanguageBanks_(entries) {
  const banks={errors:[],pronunciation:[],targets:[]};
  for(const key of Object.keys(banks)){
    const records=new Map();
    for(const entry of entries){
      for(const item of entry[key]||[]){
        const identity=(key==='errors'?[item.category,item.incorrect]:key==='pronunciation'?[item.target]:[item.skill,item.outcome])
          .map(value=>String(value).normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ')).join('|');
        const previous=records.get(identity), date=entry.date||entry.updatedAt.slice(0,10);
        const history=previous?.history||[];
        if(!history.some(point=>point.sessionId===entry.sessionId))history.push({sessionId:entry.sessionId,date,status:item.status});
        records.set(identity,{...item,history,firstObserved:previous?.firstObserved||date,lastObserved:date,occurrences:history.length});
      }
    }
    banks[key]=[...records.values()].reverse();
  }
  return banks;
}

function sbSessionLearnerDashboard_(book,clientId,email,sessions,data){
  let sheet=book.getSheetByName('Enrolled dashboard');
  const headers=['Client ID','Dashboard JSON'];
  if(sheet&&JSON.stringify(sheet.getRange(1,1,1,2).getValues()[0])!==JSON.stringify(headers))throw Error('The Enrolled dashboard headers do not match.');
  const rows=sheet&&sheet.getLastRow()>1?sheet.getRange(2,1,sheet.getLastRow()-1,2).getValues():[];
  const index=rows.findIndex(row=>String(row[0])===clientId);
  let settings=index>=0?JSON.parse(String(rows[index][1])):{revision:0,tasks:[],words:[],days:[],activities:[]};
  const today=Utilities.formatDate(new Date(),'Africa/Cairo','yyyy-MM-dd');
  if(data.action.endsWith('Save')){
    if(data.revision!==settings.revision)throw Error('Your checklist changed on another device. Refresh before saving.');
    if(!Array.isArray(data.tasks)||data.tasks.length>60||!Array.isArray(data.words)||data.words.length>800||
       !Array.isArray(data.days)||data.days.length>2500)throw Error('Your checklist or word log is too long.');
    const uniqueTasks=new Set();
    const tasks=data.tasks.map(item=>{
      const id=sbSessionNotebookId_(item?.id),label=sbSessionNotebookText_(item.label,180).trim();
      if(!label||uniqueTasks.has(id))throw Error('Check the checklist items.');
      uniqueTasks.add(id);return {id,label,done:item.done===true};
    });
    const words=[...new Set(data.words.map(word=>sbSessionNotebookText_(word,60).trim().toLowerCase()).filter(Boolean))];
    const days=[...new Set([...settings.days,...data.days.filter(day=>typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&day<=today)])].sort().slice(-2500);
    const validActivity=item=>typeof item==='string'&&/^(?:twister|studio):\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$|^culture:\d{4}-(?:0[1-9]|1[0-2])$/.test(item);
    if(data.activities!==undefined&&(!Array.isArray(data.activities)||data.activities.length>60||!data.activities.every(validActivity)))throw Error('Check the practice dates.');
    const activities=[...new Set([...(settings.activities||[]),...(data.activities||[])])].slice(-60);
    settings={revision:settings.revision+1,tasks,words,days,activities};
    if(!sheet){sheet=book.insertSheet('Enrolled dashboard');sheet.appendRow(headers);}
    if(index>=0)sheet.getRange(index+2,2).setValue(JSON.stringify(settings));
    else sheet.appendRow([clientId,JSON.stringify(settings)]);
    SpreadsheetApp.flush();
    return {ok:true,settings};
  }
  const submitted=book.getSheetByName('Student submissions');
  const submissions=submitted&&submitted.getLastRow()>1?submitted.getRange(2,1,submitted.getLastRow()-1,10).getValues():[];
  const homework=submitted?new Set(submissions.filter(row=>String(row[3]).replace(/^'/,'').trim().toLowerCase()===email&&
    row[4]==='assignment'&&row[9]==='sent').map(row=>String(row[0]))).size:null;
  const firstDate=sessions.filter(session=>session.date<=today&&!['Assessment','Trial session','Free session'].includes(session.program)).at(-1)?.date||'';
  const targets=sbSessionDiagnosisEntries_(book,clientId,sessions).banks.targets
    .filter(item=>['Active','Improving'].includes(item.status)).slice(0,3)
    .map(item=>({id:'coach-'+String(sbExamHash(item.skill+'|'+item.outcome)).replace(/[^A-Za-z0-9]/g,'').slice(0,40),
      label:item.outcome,review:item.review}));
  return {ok:true,settings,firstDate,homework,targets,sessions:sessions.map(({id,date,time,number})=>({id,date,time,number}))};
}
