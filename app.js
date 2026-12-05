import {courseBookingUrl} from './student-start.js?v=141';
import {openSection} from './section-navigation.js?v=same-tab-112';
import {offerIsActive} from './assessment-time.js';
import {courseIllustration as art} from './course-illustrations.js?v=outings-22';
import {coursePaths} from './public-seo-routes.js?v=client-status-125';

import {courses,matches,compareCatalogCourses,courseStudyOptions} from './courses.js?v=faq-programs-127';
const $=s=>document.querySelector(s);
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const durationLabel=c=>c.id==='english-day-out'?'One day · guided outing':c.id==='general-8'?c.sessionDuration.replace(' minutes','-minute')+' private sessions':c.sessionDuration+' / session';
const cadenceLabel=c=>c.studyOptions?c.duration:c.plannedYear?'':c.id==='general-8'?'8 sessions / month · Twice a week':c.id==='general-4'?'4 sessions / month · Once a week':c.id==='english-momentum'?c.frequency+' · '+c.duration.replace(' per month',' / month'):c.category==='Pro Services'?'By arrangement':c.duration+' · '+(c.programKind==='Workshop'?'Focused workshop':'Professional development');
const quoteLink=(c,className='course-quote')=>'<a class="'+className+'" href="'+escape(chat('Hello! I would like a quote for '+c.title+'.'))+'">Get a quote</a>';
const chat=message=>'mailto:Contactus@speakboldly.space?subject='+encodeURIComponent('English coaching enquiry')+'&body='+encodeURIComponent(message+'\n\nContact number: 01283786904');
function coursePricing(c){
 const money=amount=>Number(amount).toLocaleString('en-GB')+' EGP';
 if(c.quoteOnly)return '<p class="course-pricing">A quote tailored to your needs.</p>';
 if(c.priceOptions)return '<div class="course-pricing">'+c.priceOptions.map(option=>'<div class="course-price-option"><p><del aria-label="Previous price: '+money(option.previous)+'">'+money(option.previous)+'</del> <strong>'+money(option.amount)+'</strong></p>'+''+'</div>').join('')+'</div>';
 if(c.price)return '<p class="course-pricing course-fixed-price"><strong>'+money(c.price)+'</strong>'+(c.priceLabel?' <span class="course-price-unit">'+escape(c.priceLabel)+'</span>':'')+'</p>';
 return '';
}
let category='All courses';
function render(){
 const bookingCircle=document.querySelector('#courses .course-booking-note');if(bookingCircle)bookingCircle.hidden=false;
 const list=courses.filter(c=>matches(c,category,$('#search').value)).sort((a,b)=>Number(Boolean(a.comingSoon||a.dimmed))-Number(Boolean(b.comingSoon||b.dimmed))||compareCatalogCourses(a,b));
 $('#course-grid').innerHTML=list.length?list.map((c,index)=>{const closed=c.comingSoon||c.dimmed;const label=c.audienceBadge||c.programKind;const price=closed?'<p class="course-price-note">'+(c.plannedYear?String(c.plannedYear):'Bookings not open yet')+'</p>':c.quoteOnly?'<p class="course-price-note">Personal quote · tailored to your needs</p>':coursePricing(c);
 const primary=closed?'':c.quoteOnly?quoteLink(c,'button small course-quote'):'<button type="button" class="button small" data-book-course="'+c.id+'">'+(c.id==='general-8'?'Book your placement':'Book')+'</button>';
 const heading=index===0||Boolean(list[index-1].comingSoon||list[index-1].dimmed)!==Boolean(closed)?'<div class="program-availability-heading"><h3>'+(closed?'In preparation':'Available now')+'</h3><p>'+(closed?'Explore what’s being prepared. Registration is not open yet.':'Choose your focus. New General English learners start with a 30-minute placement.')+'</p></div>':'';
 return heading+'<article class="course-card'+(closed?' course-preview-dimmed':'')+'" data-availability="'+(closed?'upcoming':'available')+'" data-preview-course="'+c.id+'">'+art(c)+'<div class="course-body"><span class="program-badge">'+escape(label)+'</span><h3><button type="button" data-course="'+c.id+'">'+escape(c.displayTitle||c.title)+'</button></h3><p class="program-meta"><span>'+escape(durationLabel(c))+'</span><span>'+escape(cadenceLabel(c))+'</span></p><p class="course-summary">'+escape(c.summary||c.description)+'</p><div class="program-price-slot">'+price+'</div><div class="program-actions"><button type="button" class="course-link" data-course="'+c.id+'">View course</button>'+primary+'</div></div>'+((closed&&!c.noWatermark&&!c.plannedYear)?'<span class="program-preview-watermark">'+(c.plannedYear?'Planned for 2027':'Stay Tuned')+'</span>':'')+'</article>';}).join(''):'<p class="empty">No programs match your search.</p>';
}
function descriptionParagraphs(text){const sentences=text.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g)||[text];const paragraphs=[];for(let i=0;i<sentences.length;i+=2)paragraphs.push('<p>'+escape(sentences.slice(i,i+2).join('').trim())+'</p>');return paragraphs.join('');}
function studySchedules(c){
 if(!c.studyOptions)return '';
 return '<div class="course-study-options" role="group" aria-label="Choose your General English schedule">'+courseStudyOptions(c).map(option=>'<article><h4>'+escape(option.label)+'</h4><p>'+escape(option.durationLabel)+'</p><button type="button" class="button small" data-book-course="'+c.id+'" data-study-option="'+option.id+'" data-booking-intent="placement" aria-label="Book your placement · '+escape(option.label.toLowerCase())+'">Book your placement</button></article>').join('')+'</div><p class="course-study-note">13 sessions per level: 12 chapter sessions + 1 exam. The 4,000 EGP fee covers a complete level, not a four-week round.</p><p class="course-start-note"><strong>New here?</strong> Your first booking is a <strong>30-minute spoken and written placement</strong>, not a course session. Complete <a href="/assessments/">both free online tests</a> before your appointment. You can reserve a time now.</p><p class="course-enrolled-booking">Already enrolled? <button type="button" data-book-course="'+c.id+'" data-booking-intent="session">Book a session →</button></p>';
}
function showCourse(id){
 const found=courses.find(c=>c.id===id),c=found?.catalogAliasOf?courses.find(c=>c.id===found.catalogAliasOf):found;if(!c||c.catalogHidden)return;const closed=c.comingSoon||c.dimmed;
 const action=closed||c.studyOptions?'':c.quoteOnly?quoteLink(c,'button course-quote'):'<button type="button" class="button course-book-button" data-book-course="'+c.id+'">Book this program</button>';
 $('#course-detail').className=closed?'course-detail-preview-dimmed':'';
 $('#course-detail').innerHTML='<div class="course-detail-content">'+art(c)+'<p class="eyebrow">'+escape(c.audienceBadge||c.programKind)+'</p><h2>'+escape(c.displayTitle||c.title)+'</h2><p class="program-meta"><span>'+escape(durationLabel(c))+'</span><span>'+escape(cadenceLabel(c))+'</span></p>'+descriptionParagraphs(c.programPlan||c.viewDescription||c.description)+(c.studyOptions?coursePricing(c)+studySchedules(c):'')+(c.studyOptions?'<details class="course-learning-details"><summary>What you’ll practise &amp; what’s included</summary><p>Your level fee includes the end-of-level exam, reports, notes and learning materials.</p>':'')+'<h3>What you’ll work towards</h3>'+descriptionParagraphs(c.outcomes||'')+'<h3>What we’ll focus on</h3><ul class="course-topics">'+c.topics.map(t=>'<li>'+escape(t)+'</li>').join('')+'</ul>'+(c.studyOptions?'</details>':'')+(!closed&&!c.studyOptions?coursePricing(c):'')+'</div>'+(closed?'<p class="program-booking-status">'+(c.plannedYear?'Planned for 2027. Details will be confirmed before booking opens.':'Bookings are not open yet.')+'</p>':'')+'<div class="detail-actions">'+action+'</div>';
 $('#course-dialog').showModal();
}
$('.filters').innerHTML=['All courses','General English','Workshops','Pro Services','Professional development','Coming in 2027'].filter(c=>c==='All courses'||courses.some(course=>matches(course,c,''))).map((c,i)=>'<button class="filter '+(i===0?'active':'')+'" aria-pressed="'+(i===0)+'" data-category="'+c+'">'+c+'</button>').join('');
document.addEventListener('click',e=>{const booking=e.target.closest('[data-book-course]');if(booking){const course=courses.find(c=>c.id===booking.dataset.bookCourse);if(course&&!course.catalogHidden&&!course.comingSoon&&!course.dimmed){const schedule=course.studyOptions?.find(option=>option.id===booking.dataset.studyOption),intent=booking.dataset.bookingIntent||(course.id==='general-8'?'placement':'session');if(course.studyOptions&&!schedule&&intent!=='session'){showCourse(course.id);}else{const selected=schedule?courses.find(item=>item.id===schedule.bookingCourseId):course;try{sessionStorage.setItem('speak-boldly-booking-type',intent);sessionStorage.setItem('speak-boldly-booking-course',selected.title);if(schedule)sessionStorage.setItem('speak-boldly-booking-routine',JSON.stringify({course:selected.title,sessionsPerWeek:schedule.sessionsPerWeek}));else sessionStorage.removeItem('speak-boldly-booking-routine');}catch{}document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());window.location.assign(courseBookingUrl({kind:intent,course:selected.id,sessionsPerWeek:schedule?.sessionsPerWeek}));}}}const c=e.target.closest('[data-course]');if(c)showCourse(c.dataset.course);const f=e.target.closest('[data-category]');if(f){category=f.dataset.category;document.querySelectorAll('.filter').forEach(b=>{b.classList.toggle('active',b===f);b.setAttribute('aria-pressed',String(b===f));});render();}const close=e.target.closest('.close');if(close)close.closest('dialog').close();});
$('#search').addEventListener('input',render);
$('#course-dialog').addEventListener('click',e=>{if(e.target.closest('.course-quote'))$('#course-dialog').close();});

function updateOffer(){document.querySelectorAll('.home-pricing-note').forEach(note=>{note.hidden=!offerIsActive();});}
updateOffer();setInterval(()=>{if(!document.hidden&&location.hash==='#home')updateOffer();},60000);window.addEventListener('hashchange',updateOffer);window.addEventListener('pageshow',updateOffer);
$('#year').textContent=new Date().getFullYear();render();

function openRequestedPlacement(){if(location.hash!=='#placement')return;try{if(sessionStorage.getItem('speak-boldly-open-placement')!=='yes')return;sessionStorage.removeItem('speak-boldly-open-placement');}catch{return;}document.querySelector('#assessment-start')?.click();}
window.addEventListener('hashchange',openRequestedPlacement);openRequestedPlacement();






