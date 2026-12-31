const excludedPrograms=new Set(['Assessment','Trial session','Free session']);
const levelOf=value=>String(value||'').trim().toLowerCase().replace(/^level\s+/,'');
const hasClass=session=>session.status!=='cancelled'&&session.reminderStatus!=='cancelled'&&!excludedPrograms.has(session.program);
const dateTime=session=>session.date+'T'+(session.time||'');
const packageCourse=value=>String(value||'').replace(/^General English — (?:4|8|12) sessions$/,'General English');
const startsRound=session=>session.newRound===true||Number(session.number)===1;

function orderedSessions(client,sessions,program=client.program){
 const matching=sessions.filter(session=>{
  const course=session.course||session.program;
  const sameLevel=!session.level||!client.level||levelOf(session.level)===levelOf(client.level);
  const sameProgram=Boolean(course&&program&&packageCourse(course)===packageCourse(program));
  return session.clientId===client.id&&hasClass(session)&&(sameProgram||sameLevel&&(!course||!program));
 });
 return [...new Map(matching.map(session=>[session.id||dateTime(session),session])).values()].sort((a,b)=>dateTime(a).localeCompare(dateTime(b)));
}

function roundAt(ordered,index){
 const start=ordered.findLastIndex((item,i)=>i<=index&&startsRound(item));
 const next=ordered.findIndex((item,i)=>i>Math.max(start,index)&&startsRound(item));
 const openings=ordered.slice(0,start+1).filter(startsRound);
 const marked=openings.filter(item=>item.newRound===true).length;
 return {sessions:ordered.slice(Math.max(0,start),next<0?undefined:next),reenrollments:Math.max(0,openings.length-1,marked)};
}
const highest=entries=>Math.max(0,...entries.map(item=>Number(item.number)||0));

export function nextPackageAppointment(client,sessions,{program=client?.program,date='',time=''}={}){
 const target=Number(client?.packageSessions);
 if(!Number.isInteger(target)||target<1||!program||excludedPrograms.has(program)||(client.program&&packageCourse(program)!==packageCourse(client.program)))return null;
 const ordered=orderedSessions(client,sessions,program);
 const start=date?ordered.findLastIndex(item=>dateTime(item)<=date+'T'+(time||'23:59')):ordered.length-1;
 if(start<0&&ordered.length)return {number:1,target,reenrollments:0};
 const round=roundAt(ordered,start);
 return {number:highest(round.sessions)+1,target,reenrollments:round.reenrollments};
}

export function clientSessionProgress(client,sessions,{now=Date.now(),today='',appointment=null}={}){
 if(!client)return null;
 const target=Number(client.packageSessions);
 if(appointment){
  if(!hasClass(appointment)||appointment.clientId!==client.id)return null;
  const level=levelOf(appointment.level);
  const previous=(client.enrollmentHistory||[]).findLast(entry=>levelOf(entry.level)===level);
  const historicalTarget=Number(previous?.packageSessions);
  const program=appointment.course||appointment.program;
  const capacity=level&&level!==levelOf(client.level)&&Number.isInteger(historicalTarget)&&historicalTarget>0
   ?historicalTarget:(!program||!client.program||packageCourse(program)===packageCourse(client.program)?target:NaN);
  const number=Number(appointment.number);
  if(!Number.isInteger(capacity)||capacity<1||!Number.isInteger(number)||number<1||number>capacity)return null;
  const ordered=orderedSessions(client,sessions,program);
  const index=ordered.findIndex(item=>item.id&&item.id===appointment.id||dateTime(item)===dateTime(appointment)&&Number(item.number)===number);
  return {target:capacity,completed:number,booked:number,remaining:capacity-number,reenrollments:roundAt(ordered,index).reenrollments};
 }
 if(!Number.isInteger(target)||target<1)return null;
 const ordered=orderedSessions(client,sessions);
 const completed=item=>{
  const start=Date.parse(item.startsAt);
  return Number.isFinite(start)?start+(Number(item.duration)||60)*60000<=now:Boolean(today&&item.date<today);
 };
 const begun=item=>{
  const start=Date.parse(item.startsAt);
  return Number.isFinite(start)?start<=now:Boolean(today&&item.date<=today);
 };
 const latest=ordered.findLastIndex(begun);
 let round=roundAt(ordered,latest<0&&ordered[0]&&startsRound(ordered[0])?0:latest);
 let done=Math.min(target,highest(round.sessions.filter(completed)));
 if(done===target){
  const next=ordered.findIndex((item,index)=>index>latest&&item.newRound===true);
  if(next>=0){round=roundAt(ordered,next);done=Math.min(target,highest(round.sessions.filter(completed)));}
 }
 const booked=Math.min(target,highest(round.sessions));
 const remaining=target-done;
 const due=remaining<=1||done>=Math.ceil(target*.75);
 const expected=round.sessions.find(item=>Number(item.number)===target);
 return {target,completed:done,booked,remaining,due,expectedDate:expected?.date||'',reenrollments:round.reenrollments};
}

export function sessionProgressLabel(progress){
 if(!progress)return '';
 const {remaining}=progress;
 return remaining===0?'Round complete · 0 sessions remaining':remaining+' session'+(remaining===1?'':'s')+' remaining';
}

export function sessionRoundLabel(progress,number=progress?.booked){
 if(!progress||!Number.isInteger(number))return '';
 const count=progress.reenrollments||0;
 const suffix={one:'st',two:'nd',few:'rd',other:'th'}[new Intl.PluralRules('en',{type:'ordinal'}).select(count)];
 return number+'/'+progress.target+' sessions · '+(count?'Re-enrolled '+count+suffix+' time':'First enrolment');
}

export function sessionRenewalLabel(progress,today){
 if(!progress)return 'Renewal date pending';
 if(!progress.expectedDate)return 'Renewal date pending · '+progress.remaining+' session'+(progress.remaining===1?'':'s')+' remaining';
 const days=Math.round((Date.parse(progress.expectedDate+'T00:00:00Z')-Date.parse(today+'T00:00:00Z'))/86400000);
 if(!Number.isInteger(days))return 'Renewal date pending';
 if(days===0)return 'Expected renewal today';
 if(days>0)return 'Expected renewal in '+days+' '+(days===1?'day':'days');
 return 'Expected renewal date passed '+(-days)+' '+(days===-1?'day':'days')+' ago';
}
