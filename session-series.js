import {courses} from './courses.js?v=60-minute-sessions-1';
export function programSessionCount(program){const course=courses.find(course=>course.title===program);return course?Number(course.duration.match(/^\d+/)?.[0]||1):null;}
export function weeklySessionPlan(record,mode){
 const total=programSessionCount(record.program);
 const count=typeof mode==='number'?mode:mode==='six'?6:mode==='course'?(total-Number(record.number)+1):1;
 if(!Number.isInteger(count)||count<1||count>52)throw new Error('Choose a valid number of weekly sessions.');
 return Array.from({length:count},(_,week)=>{
  const date=new Date(record.date+'T12:00:00Z');
  date.setUTCDate(date.getUTCDate()+week*7);
  return {...record,date:date.toISOString().slice(0,10),number:Number(record.number)+week};
 });
}
