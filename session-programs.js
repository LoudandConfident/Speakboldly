import {courses} from './courses.js?v=advanced-sessions-1';
export const SESSION_PROGRAMS=[{id:'trial',title:'Trial session'},...courses.filter(c=>!c.formatOnly).map(({id,title})=>({id,title}))];
export const CLIENT_PROGRAMS=courses.filter(course=>!course.formatOnly&&!course.comingSoon&&!course.dimmed&&(!course.catalogHidden||course.id==='english-momentum')).map(({id,title})=>({id,title}));
export const CLIENT_PACKAGE_SIZES=[8,12];
export const sessionProgramLabel=title=>courses.find(course=>course.title===title)?.displayTitle||title;
export const SESSION_MINUTES=60;
export const EXTENDED_SESSION_MINUTES=75;
export const SESSION_DURATION_LABEL=`${SESSION_MINUTES}–${EXTENDED_SESSION_MINUTES} minutes`;
export function clientSessionMinutes(){return [SESSION_MINUTES];}
export const SESSION_TYPES=[{id:'session',title:'Session'},{id:'workshop',title:'Workshop'},{id:'assessment',title:'Placement test'}];
export const INSTRUCTOR_APPOINTMENT_TYPES=[{id:'session',title:'Session — '+SESSION_DURATION_LABEL,duration:SESSION_MINUTES},{id:'workshop',title:'Workshop — '+SESSION_DURATION_LABEL,duration:SESSION_MINUTES},{id:'assessment',title:'Placement test — '+SESSION_DURATION_LABEL,duration:SESSION_MINUTES}];
export function isWorkshopProgram(program){const course=courses.find(item=>item.title===program);return course?.category==='Workshops'||/workshop/i.test(program||'');}
export function appointmentDurationForType(type){const item=INSTRUCTOR_APPOINTMENT_TYPES.find(item=>item.id===type);if(!item)throw new Error('Choose an appointment type.');return item.duration;}
export function appointmentDurationChoices(type,allowExtended=false){
 const duration=appointmentDurationForType(type);
 return allowExtended?[duration,EXTENDED_SESSION_MINUTES]:[duration];
}
export function calendarProgramForType(type,program){
 if(type==='trial')return 'Trial session';
 if(type==='assessment')return 'Assessment';
 if(!['session','workshop'].includes(type)||!SESSION_PROGRAMS.some(item=>item.id!=='trial'&&item.title===program)||isWorkshopProgram(program)!==(type==='workshop'))throw new Error('Choose a program for this '+(type==='workshop'?'workshop':'session')+'.');
 return program;
}
export function currentRoundSessions(sessions,clientId,program,level='',hasHistory=false,round={}){
 let rows=sessions.filter(s=>s.clientId===clientId&&s.reminderStatus!=='cancelled'&&s.program!=='Free session'&&(!s.program||s.program===program)&&(!level||String(s.level)===String(level)||(!s.level&&!hasHistory)));
 const date=round.date||'9999-12-31';rows=rows.filter(s=>!s.date||s.date<=date);
 const boundary=(round.history||[]).filter(h=>h.reason==='advanced'||String(h.id||'').startsWith('advanced-')).map(h=>{const d=new Date(h.closedAt);if(!Number.isFinite(d.getTime()))return '';const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d),get=k=>p.find(v=>v.type===k).value;return get('year')+'-'+get('month')+'-'+get('day');}).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&d<=date).sort().at(-1);
 if(boundary)rows=rows.filter(s=>!s.date||s.date>=boundary);
 const stamp=s=>s.date+(s.time||'00:00');
 const first=rows.filter(s=>Number(s.number)===1&&s.date).sort((a,b)=>stamp(b).localeCompare(stamp(a)))[0];
 if(first)rows=rows.filter(s=>!s.date||stamp(s)>=stamp(first));
 return rows;
}
export function nextSessionNumber(sessions,clientId,program,level='',hasHistory=false,round={}){return currentRoundSessions(sessions,clientId,program,level,hasHistory,round).reduce((highest,s)=>Math.max(highest,Number(s.number)||0),0)+1;}

export function suggestedSessionProgram(client){if(SESSION_PROGRAMS.some(program=>program.title===client?.program))return client.program;const value=String(client?.level||'').toLowerCase();if(/business|e-mail/.test(value))return SESSION_PROGRAMS.find(program=>program.id==='writing')?.title;if(/interview/.test(value))return SESSION_PROGRAMS.find(program=>program.id==='interview')?.title;if(/speaking/.test(value))return SESSION_PROGRAMS.find(program=>program.id==='speaking')?.title;if(/ielts/.test(value))return SESSION_PROGRAMS.find(program=>program.id==='ielts')?.title;return SESSION_PROGRAMS.find(program=>program.id==='general-8')?.title;}
