export const GENERAL_ENGLISH_BOOKING_TITLE='General English — 8 sessions';
// Explicit appointment intent travels in the address, including on a shared link.
export function courseBookingUrl({kind='placement',course='',sessionsPerWeek}={}){
 if(!['placement','session'].includes(kind))throw new TypeError('Choose a placement or session.');
 const params=new URLSearchParams({booking:kind});
 if(course)params.set('program',course);
 if(course==='general-8'&&[2,3].includes(sessionsPerWeek))params.set('weekly',sessionsPerWeek);
 return '/learn/session-calendar/?'+params+'#students-portal/student/calendar';
}
export function requestedBookingType({requested,stored,search=''}={}){
 // A deliberate new action wins over an earlier address in the same tab.
 for(const value of [requested,stored,new URLSearchParams(search).get('booking')]){
  if(['placement','session'].includes(value))return value;
 }
 return '';
}
export function requestedCourseRoutine(search=''){
 const params=new URLSearchParams(search),general=params.get('program')==='general-8',weekly=Number(params.get('weekly'));
 return {course:general?GENERAL_ENGLISH_BOOKING_TITLE:'',sessionsPerWeek:general&&[2,3].includes(weekly)?weekly:null};
}
