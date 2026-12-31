const excludedPrograms=new Set(['Assessment','Trial session','Free session']);
const levelOf=value=>String(value||'').trim().toLowerCase().replace(/^level\s+/,'');
const hasClass=session=>session.status!=='cancelled'&&session.reminderStatus!=='cancelled'&&!excludedPrograms.has(session.program);
const key=session=>session.id||session.date+'T'+(session.time||'');
const dateTime=session=>session.date+'T'+(session.time||'');
const enrolledAfter=client=>Math.max(0,...(client.enrollmentHistory||[])
 .filter(entry=>entry.reason==='advanced'||entry.id?.startsWith('advanced-'))
 .map(entry=>Date.parse(entry.closedAt)).filter(Number.isFinite));

export function clientSessionProgress(client,sessions,{now=Date.now(),today='',appointment=null}={}){
 const target=Number(client?.packageSessions);
 if(!client||client.active===false)return null;
 if(appointment){
  if(!hasClass(appointment)||appointment.clientId!==client.id)return null;
  const level=levelOf(appointment.level);
  const previous=(client.enrollmentHistory||[]).findLast(entry=>levelOf(entry.level)===level);
  const historicalTarget=Number(previous?.packageSessions);
  const program=appointment.course||appointment.program;
  // Older records may only have a package size on the profile. Use it for the same program.
  const capacity=level&&level!==levelOf(client.level)&&Number.isInteger(historicalTarget)&&historicalTarget>0
   ?historicalTarget:(!program||!client.program||program===client.program?target:NaN);
  const number=Number(appointment.number);
  if(!Number.isInteger(capacity)||capacity<1||!Number.isInteger(number)||number<1||number>capacity)return null;
  return {target:capacity,completed:number,remaining:capacity-number};
 }
 if(!Number.isInteger(target)||target<1)return null;
 const level=levelOf(client.level),cutoff=enrolledAfter(client);
 const enrolled=sessions.filter(item=>item.clientId===client.id&&hasClass(item)&&
  (!item.level||levelOf(item.level)===level)&&(!item.course||!client.program||item.course===client.program)&&
  (!cutoff||(Number.isFinite(Date.parse(item.startsAt))?Date.parse(item.startsAt)>=cutoff:item.date>=new Date(cutoff).toISOString().slice(0,10))));
 const ordered=[...new Map(enrolled.map(item=>[key(item),item])).values()].sort((a,b)=>dateTime(a).localeCompare(dateTime(b)));
 const completed=item=>{
  const start=Date.parse(item.startsAt);
  return Number.isFinite(start)?start+(Number(item.duration)||60)*60000<=now:Boolean(today&&item.date<today);
 };
 const begun=item=>{
  const start=Date.parse(item.startsAt);
  return Number.isFinite(start)?start<=now:Boolean(today&&item.date<=today);
 };
 const startsRound=item=>item.newRound===true||Number(item.number)===1;
 let begin=ordered.findLastIndex(item=>startsRound(item)&&begun(item));
 let next=ordered.findIndex((item,index)=>index>begin&&startsRound(item));
 function currentRound(){return ordered.slice(Math.max(0,begin),next<0?undefined:next);}
 function counted(round){
  const entries=round.filter(completed);
  // An imported calendar may begin at session 9. A recorded session number identifies its place in the round.
  return Math.min(target,Math.max(entries.length,...entries.map(item=>Number(item.number)||0)));
 }
 let current=currentRound(),done=counted(current);
 if(done===target&&next>=0&&ordered[next].newRound===true){
  begin=next;next=ordered.findIndex((item,index)=>index>begin&&startsRound(item));
  current=currentRound();done=counted(current);
 }
 const remaining=target-done;
 const expected=current.find((item,index)=>Number(item.number)>=target||index+1>=target);
 const reenrollments=ordered.slice(0,begin+1).filter(item=>item.newRound===true).length;
 return {target,completed:done,remaining,due:remaining<=1||done>=Math.ceil(target*.75),expectedDate:expected?.date||'',reenrollments};
}

export function sessionProgressLabel(progress){
 if(!progress)return '';
 const {remaining}=progress;
 return remaining===0?'Round complete · 0 sessions remaining':remaining+' session'+(remaining===1?'':'s')+' remaining';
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
