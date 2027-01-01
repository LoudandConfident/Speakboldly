import {submissionReturnUrl} from './submission-success.js';

export function examSubmissionLabel(value){
 const date=new Date(value||'');
 if(!Number.isFinite(date.getTime()))return '';
 return new Intl.DateTimeFormat('en-GB',{
  timeZone:'Africa/Cairo',dateStyle:'medium',timeStyle:'short'
 }).format(date)+' · Cairo time';
}

export function closeDeliveredExamReport(win,returnUrl){
 const target=submissionReturnUrl(win,returnUrl||'./student-portal/#students-portal/teacher');
 win.setTimeout(()=>win.location.replace(target),250);
 win.close();
}
