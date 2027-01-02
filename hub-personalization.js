const cairo=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'});
const dateKey=now=>cairo.format(now);
const dayMs=86_400_000;
const clipId=id=>typeof id==='string'&&/^[a-zA-Z0-9:_-]{1,120}$/.test(id);
const profileId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(id);

export const enrolledDashboardSections=Object.freeze(['calendar','contact','exams','exercises','material','listening','practice']);

export function learnerDashboardAccess(profile){
 if(profile?.role!=='enrolled')return {assignedLevel:null,tools:[]};
 const level=Number(String(profile.level||'').match(/^(?:Level\s+)?([1-9]|1[0-2])$/i)?.[1]);
 return {assignedLevel:Number.isInteger(level)?level:null,tools:['calendar','contact','exams','exercises','material']};
}

export function learnerCalendarReminders(profile,{now=new Date(),dailyDone=false,weeklyDone=false,culture,includeGuest=false}={}){
 if(profile?.role!=='enrolled'&&!(includeGuest&&profile?.role==='free'))return [];
 const reminders=[],date=dateKey(now);
 if(!dailyDone)reminders.push({id:'daily:'+date,day:date,kind:'daily',section:'mission',label:'Daily Challenge',text:'A little English goes a long way.'});
 if(!weeklyDone)reminders.push({id:'weekly:'+monday(date),day:date,kind:'weekly',section:'tongue-twisters',label:'Weekly tongue twister',text:'Ready? Say it slowly, then surprise yourself.'});
 const before=Date.parse(culture?.nextDate+'T12:00:00Z')-Date.parse(date+'T12:00:00Z');
 if(Number.isFinite(before)&&before>=0&&before<=7*dayMs&&culture?.title&&culture?.nextTitle){
  reminders.push({id:'culture:'+culture.nextDate,day:culture.nextDate,kind:'monthly',section:'monthly',label:'Culture Corner',
   text:'Catch up with '+culture.title+'. '+(culture.nextTitle==='Pride and Prejudice'?'Mr Darcy arrives on the next rotation.':culture.nextTitle+' is next.')});
 }
 return reminders;
}

function monday(date){
 const day=new Date(date+'T12:00:00Z');
 const offset=(day.getUTCDay()+6)%7;
 return new Date(day.getTime()-offset*dayMs).toISOString().slice(0,10);
}

export function createClipResumeStore(storage,identity){
 if(!profileId(identity))return {read:()=>0,save:()=>{}};
 const prefix='sb-hub-clip-resume-v1:'+identity+':';
 return {
  read(id){
   if(!clipId(id))return 0;
   try{
    const time=Number(storage.getItem(prefix+id));
    return Number.isFinite(time)&&time>=5&&time<=86400?time:0;
   }catch{return 0;}
  },
  save(id,time,duration){
   if(!clipId(id)||!Number.isFinite(time)||time<0||time>86400)return;
   try{
    const finished=Number.isFinite(duration)&&duration>0&&time>=duration-3;
    if(time<5||finished)storage.removeItem(prefix+id);
    else storage.setItem(prefix+id,String(Math.floor(time)));
   }catch{}
  }
 };
}
