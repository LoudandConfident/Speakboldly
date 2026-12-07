// Release dates open at the start of the selected day in Cairo.
// New editorial posts can set releaseDate: 'YYYY-MM-DD' on their own record.
import {EDITORIAL_POSTS,UPCOMING_BLOG_POSTS} from './bold-blog-posts.js?v=studio-reader-2027';
export const BLOG_RELEASE_DATES=Object.freeze(Object.fromEntries(EDITORIAL_POSTS.filter(post=>post.releaseDate).map(post=>[post.id,post.releaseDate])));
const BLOG_RELEASE_YEARS=Object.freeze(Object.fromEntries(UPCOMING_BLOG_POSTS.filter(post=>post.releaseYear).map(post=>[post.id,post.releaseYear])));
function blogReleaseYear(postOrId){
 const year=Number(typeof postOrId==='object'&&postOrId!==null?postOrId.releaseYear||BLOG_RELEASE_YEARS[postOrId.id]:BLOG_RELEASE_YEARS[postOrId]);
 return Number.isInteger(year)&&year>=2000&&year<=9999?year:null;
}
const validDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value+'T12:00:00Z'))&&new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value;
export function blogReleaseDate(postOrId){
 const post=postOrId&&typeof postOrId==='object'?postOrId:null,id=post?.id??postOrId;
 return String(post?.releaseDate||BLOG_RELEASE_DATES[String(id||'')]||'');
}
function cairoDay(now){
 const date=new Date(now);if(!Number.isFinite(+date))return '';
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date),part=type=>parts.find(p=>p.type===type).value;
 return part('year')+'-'+part('month')+'-'+part('day');
}
export function isBlogComingSoon(postOrId,now=new Date()){
 const release=blogReleaseDate(postOrId);if(!release)return Boolean(blogReleaseYear(postOrId));
 const today=cairoDay(now);return !validDate(release)||!today||today<release;
}
export function blogComingSoonLabel(postOrId){
 const release=blogReleaseDate(postOrId);
 if(!validDate(release)){
  const year=blogReleaseYear(postOrId);
  return year?'Coming in '+year:'Coming soon';
 }
 const day=Number(release.slice(-2)),month=new Intl.DateTimeFormat('en',{timeZone:'UTC',month:'long'}).format(new Date(release+'T12:00:00Z'));
 const suffix=day%100>=11&&day%100<=13?'th':({1:'st',2:'nd',3:'rd'}[day%10]||'th');
 return 'Coming on '+month+' '+day+suffix+', '+release.slice(0,4);
}
export function blogPostDate(post){
 const release=blogReleaseDate(post);return validDate(release)?release:validDate(String(post?.date||''))?post.date:'';
}
// Refresh an open page when its Cairo date changes, including after backgrounding.
export function watchBlogReleaseDates(doc,onDayChanged,{now=()=>new Date()}={}){
 const win=doc.defaultView;let day=cairoDay(now());
 const check=()=>{if(doc.hidden)return;const next=cairoDay(now());if(next&&next!==day){day=next;onDayChanged();}};
 const timer=win.setInterval(check,30000);
 doc.addEventListener('visibilitychange',check);win.addEventListener('pageshow',check);win.addEventListener('focus',check);
 return ()=>{win.clearInterval(timer);doc.removeEventListener('visibilitychange',check);win.removeEventListener('pageshow',check);win.removeEventListener('focus',check);};
}
