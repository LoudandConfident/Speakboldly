import {courseBookingUrl} from './student-start.js?v=141';
import {openPopup} from './popups.js?v=same-tab-112';
import {offerIsActive} from './assessment-time.js';
import {courseIllustration as art} from './course-illustrations.js?v=outings-22';

import {courses,compareCatalogCourses,courseStudyOptions,programPriceLabels} from './courses.js?v=hub-welcome-1';
const $=s=>document.querySelector(s);
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const durationLabel=c=>!c.sessionDuration?(c.quoteOnly?'By arrangement':'Schedule to be announced'):c.id==='english-day-out'?'One day · guided outing':c.id==='general-8'?c.sessionDuration.replace(' minutes','-minute')+' private sessions':c.sessionDuration+' / session';
const cadenceLabel=c=>c.studyOptions?c.duration:c.plannedYear?'':c.id==='general-8'?'8 sessions / month · Twice a week':c.id==='general-4'?'4 sessions / month · Once a week':c.id==='english-momentum'?c.frequency+' · '+c.duration.replace(' per month',' / month'):c.category==='Pro Services'?'By arrangement':c.duration+' · '+(c.programKind==='Workshop'?'Focused workshop':'Professional development');
const bookButton=(course,className,option)=>'<button type="button" class="'+className+'" data-book-course="'+course.id+'"'+
 (option?' data-study-option="'+option.id+'" aria-label="Book · '+escape(option.label)+'"':'')+'>Book</button>';
const quoteLink=(c,className='course-quote')=>'<a class="'+className+'" href="'+escape(chat('Hello! I would like a quote for '+c.title+'.'))+'">Get a quote</a>';
const chat=message=>'mailto:Contactus@speakboldly.space?subject='+encodeURIComponent('English coaching enquiry')+'&body='+encodeURIComponent(message+'\n\nContact number: 01283786904');
function priceContent(course){
 const price=programPriceLabels(course);
 if(!price)return '';
 return '<strong>'+escape(price.current)+'</strong>'+
  (price.previous?' instead of <s>'+escape(price.previous)+'</s>':'');
}
function priceMarkup(course){
 const content=priceContent(course);
 return content?'<p class="course-pricing">'+content+'</p>':'';
}
function render(){
 const bookingCircle=document.querySelector('#courses .course-booking-note');if(bookingCircle)bookingCircle.hidden=false;
 const list=courses.filter(c=>!c.catalogHidden).sort((a,b)=>Number(Boolean(a.comingSoon||a.dimmed))-Number(Boolean(b.comingSoon||b.dimmed))||compareCatalogCourses(a,b));
 $('#course-grid').innerHTML=list.length?list.map(c=>{const closed=c.comingSoon||c.dimmed;const label=c.audienceBadge||c.programKind;
 const primary=closed?'':c.quoteOnly?quoteLink(c,'button small course-quote'):bookButton(c,'button small');
 return '<article class="course-card'+(closed?' course-preview-dimmed':'')+'" data-availability="'+(closed?'upcoming':'available')+'" data-preview-course="'+c.id+'">'+art(c)+'<div class="course-body"><span class="program-badge">'+escape(label)+'</span><h3><button type="button" data-course="'+c.id+'">'+escape(c.displayTitle||c.title)+'</button></h3><p class="program-meta"><span>'+escape(durationLabel(c))+'</span><span>'+escape(cadenceLabel(c))+'</span></p><p class="course-summary">'+escape(c.summary||c.description)+'</p>'+priceMarkup(c)+'<div class="program-actions"><button type="button" class="course-link" data-course="'+c.id+'">View course</button>'+primary+'</div></div></article>';}).join(''):'<p class="empty">No programs match your search.</p>';
}
function descriptionParagraphs(text){const sentences=text.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g)||[text];const paragraphs=[];for(let i=0;i<sentences.length;i+=2)paragraphs.push('<p>'+escape(sentences.slice(i,i+2).join('').trim())+'</p>');return paragraphs.join('');}
function studySchedules(c){
 if(!c.studyOptions)return '';
 return '<div class="course-study-options" role="group" aria-label="Choose your General English schedule">'+
  courseStudyOptions(c).map(option=>'<article><h4>'+escape(option.label)+'</h4><p>'+escape(option.durationLabel)+'</p>'+
   bookButton(c,'button small',option)+'</article>').join('')+
  '</div><p class="course-study-note">13 sessions per level: 12 chapter sessions + 1 exam.</p>';
}
function showCourse(id){
 const found=courses.find(c=>c.id===id),c=found?.catalogAliasOf?courses.find(c=>c.id===found.catalogAliasOf):found;if(!c||c.catalogHidden)return;const closed=c.comingSoon||c.dimmed;
 const action=closed||c.studyOptions?'':c.quoteOnly?quoteLink(c,'button course-quote'):bookButton(c,'button course-book-button');
 $('#course-detail').className=closed?'course-detail-preview-dimmed':'';
 $('#course-detail').innerHTML='<div class="course-detail-content">'+art(c)+'<p class="eyebrow">'+escape(c.audienceBadge||c.programKind)+'</p><h2>'+escape(c.displayTitle||c.title)+'</h2><p class="program-meta"><span>'+escape(durationLabel(c))+'</span><span>'+escape(cadenceLabel(c))+'</span></p>'+descriptionParagraphs(c.programPlan||c.viewDescription||c.description)+priceMarkup(c)+(!closed&&c.studyOptions?studySchedules(c):'')+(c.studyOptions?'<details class="course-learning-details"><summary>What you’ll practise &amp; what’s included</summary><p>Each level includes the end-of-level exam, reports, notes and learning materials.</p>':'')+'<h3>What you’ll work towards</h3>'+descriptionParagraphs(c.outcomes||'')+'<h3>What we’ll focus on</h3><ul class="course-topics">'+c.topics.map(t=>'<li>'+escape(t)+'</li>').join('')+'</ul>'+(c.studyOptions?'</details>':'')+'</div><div class="detail-actions">'+action+'</div>';
 $('#course-dialog').showModal();
}
const bookingDialog=$('#program-booking-dialog');
bookingDialog.replaceChildren(bookingDialog.querySelector('.popup-close'));
bookingDialog.insertAdjacentHTML('beforeend',
 '<p class="eyebrow" id="booking-program-name"></p>' +
 '<h2 id="program-booking-title">Book your placement test</h2>' +
 '<p id="booking-program-fee" class="course-pricing"></p>' +
 '<p>Your first appointment is a 60-minute Zoom placement test. Your coach will assess your spoken and written English, discuss your goals, and recommend where to start.</p>' +
 '<p>Reserve a time now, then use <a class="email-link" href="/assessments/">both free online tests</a> to prepare for your appointment.</p>' +
 '<form id="program-booking-form"><label hidden>Weekly schedule <select name="schedule" class="input"></select></label><div class="detail-actions"><button class="button" type="submit">Choose a time</button></div></form>' +
 '<p class="course-enrolled-booking">Already enrolled? <button type="button" data-book-existing-session>Book a session →</button></p>');
const bookingForm=bookingDialog.querySelector('form');
const scheduleChoice=bookingForm.elements.schedule;
let bookingCourse;

function showBooking(course,studyOption){
 bookingCourse=course;
 $('#booking-program-name').textContent=course.displayTitle||course.title;
 const fee=$('#booking-program-fee');
 fee.innerHTML=priceContent(course);
 fee.hidden=!fee.textContent;
 const schedules=course.studyOptions||[];
 scheduleChoice.closest('label').hidden=!schedules.length;
 scheduleChoice.required=Boolean(schedules.length);
 scheduleChoice.replaceChildren(new Option('Choose your schedule',''),
  ...schedules.map(option=>new Option(option.label,option.id)));
 scheduleChoice.value=schedules.some(option=>option.id===studyOption)?studyOption:'';
 openPopup(bookingDialog);
}
function goToBooking(kind,schedule){
 const selected=schedule?courses.find(course=>course.id===schedule.bookingCourseId):bookingCourse;
 try{
  sessionStorage.setItem('speak-boldly-booking-type',kind);
  sessionStorage.setItem('speak-boldly-booking-course',selected.title);
  if(schedule)sessionStorage.setItem('speak-boldly-booking-routine',JSON.stringify({course:selected.title,sessionsPerWeek:schedule.sessionsPerWeek}));
  else sessionStorage.removeItem('speak-boldly-booking-routine');
 }catch{}
 document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());
 window.location.assign(courseBookingUrl({kind,course:selected.id,sessionsPerWeek:schedule?.sessionsPerWeek}));
}
bookingForm.addEventListener('submit',event=>{
 event.preventDefault();
 const schedule=bookingCourse.studyOptions?.find(option=>option.id===scheduleChoice.value);
 goToBooking('placement',schedule);
});
bookingDialog.querySelector('[data-book-existing-session]').addEventListener('click',()=>goToBooking('session'));
document.addEventListener('click',event=>{
 const booking=event.target.closest('[data-book-course]');
 if(booking){
  const course=courses.find(item=>item.id===booking.dataset.bookCourse);
  if(course&&!course.catalogHidden&&!course.comingSoon&&!course.dimmed&&!course.quoteOnly)showBooking(course,booking.dataset.studyOption);
 }
 const course=event.target.closest('[data-course]');
 if(course)showCourse(course.dataset.course);
 const close=event.target.closest('.close');
 if(close)close.closest('dialog').close();
});
$('#course-dialog').addEventListener('click',e=>{if(e.target.closest('.course-quote'))$('#course-dialog').close();});

function updateOffer(){document.querySelectorAll('.home-pricing-note').forEach(note=>{note.hidden=!offerIsActive();});}
updateOffer();setInterval(()=>{if(!document.hidden&&location.hash==='#home')updateOffer();},60000);window.addEventListener('hashchange',updateOffer);window.addEventListener('pageshow',updateOffer);
$('#year').textContent=new Date().getFullYear();
function renderCatalogOnOpen(){
 if(!/^#(?:programs|courses)(?:\/|$)/.test(location.hash))return;
 window.removeEventListener('hashchange',renderCatalogOnOpen);
 render();
}
window.addEventListener('hashchange',renderCatalogOnOpen);
renderCatalogOnOpen();

function openRequestedPlacement(){if(location.hash!=='#placement')return;try{if(sessionStorage.getItem('speak-boldly-open-placement')!=='yes')return;sessionStorage.removeItem('speak-boldly-open-placement');}catch{return;}document.querySelector('#assessment-start')?.click();}
window.addEventListener('hashchange',openRequestedPlacement);openRequestedPlacement();






