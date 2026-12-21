import {courses} from './courses.js?v=program-prices-corrected-1';

const generalEnglishFee=courses.find(course=>course.id==='general-8').price;
const egp=amount=>new Intl.NumberFormat('en-EG').format(amount)+' EGP';
export const WHEEL_VERSION='wheel-v3-128';
export const WHEEL_PRIZES = [
 {id:'next-level',title:'Enroll in your current level and get 10% off the following one',short:'10% OFF\nfollowing level',description:`Enroll in your current General English level and get 10% off the following level: ${egp(generalEnglishFee*.9)} instead of ${egp(generalEnglishFee)}. Reserve this offer within 48 hours; the discount applies when you reach the following level. Your coach confirms enrolment and eligibility. Offers cannot be combined.`,percent:10,scope:'following',enrolledOnly:false},
 {id:'current-level',title:'7% off your current level',short:'7% OFF\ncurrent level',description:`For enrolled General English learners: take 7% off your current level. Pay ${egp(generalEnglishFee*.93)} instead of ${egp(generalEnglishFee)}. Reserve this offer within 48 hours. Your coach confirms eligibility and the final price. Offers cannot be combined.`,percent:7,scope:'current',enrolledOnly:true},
 {id:'friend',title:'Bring a friend · 3,500 EGP each',short:'BRING A\nFRIEND\n3,500 each',description:'For enrolled learners: bring a friend who joins General English. You both pay 3,500 EGP for one level each, once both bookings and payments are confirmed. Reserve this offer within 48 hours. Your coach checks eligibility. Offers cannot be combined.',priceEach:3500,participants:2,enrolledOnly:true},
 {id:'three-levels',title:'Three levels for 10,000 EGP',short:'3 LEVELS\n10,000 EGP',description:`Book three General English levels for 10,000 EGP instead of ${egp(generalEnglishFee*3)}. Reserve this offer within 48 hours. Offers cannot be combined.`,total:10000,enrolledOnly:false},
 {id:'next-time',title:'Good luck next time!',short:'GOOD LUCK\nnext time',description:'No offer this time. Your next spin opens in two months.',enrolledOnly:false,noReward:true}
];
// Keep the original sector identities and storage key for earlier saved spins.
export const WHEEL_SECTORS=WHEEL_PRIZES.map(prize=>prize.id);
export const WHEEL_STORAGE_KEY='speak-boldly-wheel-result-v1';
export const WHEEL_DEVICE_KEY='speak-boldly-wheel-device-v3';
export const WHEEL_PENDING_KEY='speak-boldly-wheel-pending-v3';
const LEGACY_SECTORS=['discount','practice','discount','practice','discount','practice'];
const identityPattern=/^[A-Za-z0-9-]{24,100}$/;
export function nextWheelDate(value){
 const start=new Date(value);if(!Number.isFinite(start.getTime()))throw Error('Invalid spin date.');
 const end=new Date(start);end.setUTCDate(1);end.setUTCMonth(end.getUTCMonth()+2);
 const last=new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()+1,0)).getUTCDate();end.setUTCDate(Math.min(start.getUTCDate(),last));return end.toISOString();
}
export function validWheelResult(result){
 if(!result||result.version!==3||!/^SBW-\d{6}-[A-Z0-9]{6,20}$/.test(result.reference)||!['new','enrolled'].includes(result.enrolment))return false;
 const prize=WHEEL_PRIZES[result.sector];if(!Number.isInteger(result.sector)||!prize||prize.id!==result.prizeId||prize.enrolledOnly&&result.enrolment!=='enrolled')return false;
 const start=Date.parse(result.createdAt),next=Date.parse(result.nextEligibleAt),expires=Date.parse(result.expiresAt);
 if(!Number.isFinite(start)||!Number.isFinite(next)||result.nextEligibleAt!==nextWheelDate(result.createdAt))return false;
 if(!prize.noReward&&(!Number.isFinite(expires)||expires-start!==48*3600000))return false;
 return result.offer?.id===result.prizeId&&typeof result.offer.title==='string'&&result.offer.title.length<=180&&typeof result.offer.description==='string'&&result.offer.description.length<=1500&&Boolean(result.offer.noReward)===Boolean(prize.noReward)&&['sent','sending','check_sent','not_needed'].includes(result.mailStatus);
}
export function readWheelResult(storage,now=new Date()){
 try{
  const result=JSON.parse(storage?.getItem(WHEEL_STORAGE_KEY)||'null');if(!result)return null;
  if(result.version===3)return validWheelResult(result)&&Date.parse(result.nextEligibleAt)>now.getTime()?result:null;
  if(!/^SBW-\d{6}-[A-Z0-9]{6,20}$/.test(result.reference)||!/^\d{4}-(?:0[1-9]|1[0-2])$/.test(result.month))return null;
  if(!Number.isInteger(result.sector)||result.sector<0)return null;
  if(result.version===1){if(result.sector>=LEGACY_SECTORS.length||result.prizeId!==LEGACY_SECTORS[result.sector])return null;}
  else if(result.version!==2||WHEEL_SECTORS[result.sector]!==result.prizeId||!['new','enrolled'].includes(result.enrolment)||WHEEL_PRIZES[result.sector].enrolledOnly&&result.enrolment!=='enrolled')return null;
  const createdAt=result.createdAt||result.month+'-01T00:00:00.000Z',nextEligibleAt=nextWheelDate(createdAt);
  return Date.parse(nextEligibleAt)>now.getTime()?{...result,createdAt,nextEligibleAt}:null;
 }catch{return null;}
}
export function rememberWheelResult(storage,result){
 if(!validWheelResult(result))throw Error('The voucher service returned an incomplete result. Please try again using the same email.');
 const encoded=JSON.stringify(result);storage.setItem(WHEEL_STORAGE_KEY,encoded);if(storage.getItem(WHEEL_STORAGE_KEY)!==encoded)throw Error('Your browser could not save this result.');
 storage.removeItem(WHEEL_PENDING_KEY);return result;
}
export function wheelIdentity(storage,key,identity){
 try{
  const existing=storage.getItem(key);if(identityPattern.test(existing||''))return existing;
  const value=identity();if(!identityPattern.test(value))throw Error();storage.setItem(key,value);if(storage.getItem(key)!==value)throw Error();return value;
 }catch{throw Error('Allow site storage before spinning so your result can be kept.');}
}
export function wheelPrizeForResult(result){return result?.version===3?result.offer:WHEEL_PRIZES.find(prize=>prize.id===result?.prizeId);}
export function safeRewardShareUrl(value){
 try{const url=new URL(value);return url.origin==='https://speakboldly.space'&&/^\/(?:$|programs(?:\/|$)|motivation(?:\/|$)|learn\/daily-quotes(?:\/|$)|blog(?:\/|$)|literatespace(?:\/|$))/.test(url.pathname)?url.origin+url.pathname:'https://speakboldly.space/programs/';}catch{return 'https://speakboldly.space/programs/';}
}
export function rewardWhatsAppUrl(result){
 if(!validWheelResult(result)||result.offer.noReward)throw Error('This outcome has no issued voucher.');
 const deadline=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'}).format(new Date(result.expiresAt));
 return 'https://wa.me/201283786904?text='+encodeURIComponent('Hi, I’d like to reserve my Speak Boldly wheel offer.\n\nVoucher: '+result.reference+'\nOffer: '+result.offer.title+'\n'+result.offer.description+'\nClaim by: '+deadline+' (Cairo time)\n\nI will use the email on my voucher. Please confirm eligibility and my reservation. I understand offers cannot be combined.');
}
export function wheelRestAngle(sector){if(!Number.isInteger(sector)||sector<0||sector>=WHEEL_SECTORS.length)throw new RangeError('Unknown wheel sector.');return 360-(sector+.5)*(360/WHEEL_SECTORS.length);}
