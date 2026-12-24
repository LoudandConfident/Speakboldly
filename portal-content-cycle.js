const dayMs=86400000;
const cairo=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'});
const label=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'});

export function cairoPortalDay(now=new Date()){
 const parts=Object.fromEntries(cairo.formatToParts(now).map(({type,value})=>[type,value]));
 return new Date(Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day)));
}
export function portalMonth(now=new Date()){
 const day=cairoPortalDay(now);
 const year=day.getUTCFullYear(),month=day.getUTCMonth();
 return {index:year*12+month,next:new Date(Date.UTC(year,month+1,1))};
}
export function portalWeek(now=new Date(),startsOn=1){
 const day=cairoPortalDay(now);
 const daysSinceStart=(day.getUTCDay()-startsOn+7)%7;
 const start=day.getTime()-daysSinceStart*dayMs;
 return {start,next:new Date(start+7*dayMs)};
}
const cultureCycleStart=Date.UTC(2026,11,24);
export function cultureFortnight(now=new Date()){
 const span=14*dayMs;
 const period=Math.floor((cairoPortalDay(now).getTime()-cultureCycleStart)/span);
 return {period,next:new Date(cultureCycleStart+(period+1)*span)};
}
export function cycleDate(date){return label.format(date);}
export function cycleIndex(index,length){return ((index%length)+length)%length;}
