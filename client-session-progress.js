const excludedPrograms=new Set(['Assessment','Trial session','Free session']);
const levelOf=value=>String(value||'').trim().toLowerCase().replace(/^level\s+/,'');
const hasClass=session=>session.status!=='cancelled'&&session.reminderStatus!=='cancelled'&&!excludedPrograms.has(session.program);

export function clientSessionProgress(client,sessions,{now=Date.now(),today=''}={}){
 const target=Number(client?.packageSessions);
 if(!Number.isInteger(target)||target<1||client.active===false)return null;
 const level=levelOf(client.level);
 const enrolled=sessions.filter(item=>item.clientId===client.id&&hasClass(item)&&
  (!item.level||levelOf(item.level)===level)&&
  (!item.course||!client.program||item.course===client.program));
 const ordered=[...enrolled].sort((a,b)=>(a.date+'T'+a.time).localeCompare(b.date+'T'+b.time));
 const started=item=>Number.isFinite(Date.parse(item.startsAt))?Date.parse(item.startsAt)<=now:Boolean(today&&item.date<=today);
 const marker=ordered.findLastIndex(item=>item.newRound===true&&started(item));
 const latestFirst=ordered.findLastIndex(item=>Number(item.number)===1&&started(item));
 const begin=Math.max(marker,latestFirst);
 const nextIndex=ordered.findIndex((item,index)=>index>begin&&item.newRound===true&&!started(item));
 const current=ordered.slice(Math.max(0,begin),nextIndex===-1?undefined:nextIndex);
 if(begin===-1&&current.some(started))return null;
 const completed=new Set(current.filter(item=>{
  const start=Date.parse(item.startsAt);
  if(Number.isFinite(start))return start+(Number(item.duration)||60)*60000<=now;
  return Boolean(today&&item.date<today);
 }).map(item=>item.id||item.date+'T'+item.time)).size;
 const remaining=Math.max(0,target-completed);
 const due=remaining<=1||completed>=Math.ceil(target*.75);
 const expected=current.find((item,index)=>index+1>=target);
 return {target,completed,remaining,due,expectedDate:expected?.date||''};
}

export function sessionProgressLabel(progress){
 if(!progress)return '';
 const {remaining}=progress;
 return remaining===0?'Package complete':remaining+' session'+(remaining===1?'':'s')+' remaining';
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
