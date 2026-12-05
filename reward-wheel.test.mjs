import test from 'node:test';
import assert from 'node:assert/strict';
import {courses} from './courses.js';
import {WHEEL_PRIZES,WHEEL_SECTORS,WHEEL_STORAGE_KEY,WHEEL_DEVICE_KEY,WHEEL_PENDING_KEY,nextWheelDate,readWheelResult,rememberWheelResult,wheelIdentity,validWheelResult,rewardWhatsAppUrl,safeRewardShareUrl,wheelRestAngle} from './reward-wheel-model.js';
const store=()=>{const values=new Map();return{getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};};
const now=new Date('2026-12-03T12:00Z');
const issued=(index=1)=>({version:3,reference:'SBW-202612-ABCDEF123456',sector:index,prizeId:WHEEL_SECTORS[index],enrolment:'enrolled',createdAt:now.toISOString(),nextEligibleAt:nextWheelDate(now),expiresAt:index===4?null:new Date(+now+48*3600000).toISOString(),mailStatus:index===4?'not_needed':'sent',emailMasked:'s•••@example.com',offer:{...WHEEL_PRIZES[index]}});
test('current level is 7%, following level is conditional 10%, and friend/bundle totals remain accurate',()=>{
 const fee=courses.find(c=>c.id==='general-8').price,current=WHEEL_PRIZES[1],following=WHEEL_PRIZES[0],friend=WHEEL_PRIZES[2],bundle=WHEEL_PRIZES[3];
 assert.equal(current.percent,7);assert.equal(current.scope,'current');assert.equal(fee*(100-current.percent)/100,3720);assert.match(current.description,/3,720 EGP/);
 assert.equal(following.percent,10);assert.equal(following.scope,'following');assert.match(following.title,/Enroll in your current level.*10% off the following/);assert.equal(fee*.9,3600);assert.match(following.description,/when you reach the following level/);
 assert.equal(friend.priceEach*friend.participants,7000);assert.equal(fee*2-7000,1000);assert.equal(bundle.total,fee*2+fee/2);
 assert.deepEqual(WHEEL_SECTORS,['next-level','current-level','friend','three-levels','next-time']);
});
test('the cooldown lasts two calendar months and clamps month-end dates',()=>{
 assert.equal(nextWheelDate(now),'2027-02-03T12:00:00.000Z');assert.equal(nextWheelDate('2026-12-31T12:00Z'),'2027-02-28T12:00:00.000Z');assert.equal(nextWheelDate('2028-12-31T12:00Z'),'2029-02-28T12:00:00.000Z');assert.throws(()=>nextWheelDate('bad'),/Invalid spin date/);
});
test('a server-issued result persists through January, expires at its next spin date, and clears only the pending request',()=>{
 const storage=store(),result=issued();storage.setItem(WHEEL_PENDING_KEY,'retained-pending');storage.setItem(WHEEL_DEVICE_KEY,'retained-device');rememberWheelResult(storage,result);
 assert.equal(readWheelResult(storage,new Date('2027-01-31')).reference,result.reference);assert.equal(readWheelResult(storage,new Date(result.nextEligibleAt)),null);assert.equal(storage.getItem(WHEEL_PENDING_KEY),null);assert.equal(storage.getItem(WHEEL_DEVICE_KEY),'retained-device');
});
test('both old prize formats keep the two-month device cooldown rather than opening at a new month',()=>{
 for(const result of [{version:1,month:'2026-12',sector:1,prizeId:'practice',reference:'SBW-202612-EARLIER'},{version:2,month:'2026-12',sector:1,prizeId:'current-level',enrolment:'enrolled',createdAt:now.toISOString(),reference:'SBW-202612-EARLIER'}]){
  const storage=store();storage.setItem(WHEEL_STORAGE_KEY,JSON.stringify(result));assert(readWheelResult(storage,new Date('2027-01-15')));assert.equal(readWheelResult(storage,new Date('2027-02-04')),null);
 }
});
test('device and request identities are stable and discarded browser storage fails before a request',()=>{
 const storage=store(),id='00000000-0000-4000-8000-000000000001';assert.equal(wheelIdentity(storage,WHEEL_DEVICE_KEY,()=>id),id);assert.equal(wheelIdentity(storage,WHEEL_DEVICE_KEY,()=>{throw Error('must reuse');}),id);
 assert.throws(()=>wheelIdentity({getItem:()=>null,setItem(){}},WHEEL_DEVICE_KEY,()=>id),/Allow site storage/);assert.throws(()=>wheelIdentity(null,WHEEL_DEVICE_KEY,()=>id),/Allow site storage/);
});
test('incomplete or inconsistent server outcomes cannot become a displayed voucher',()=>{
 const result=issued();assert(validWheelResult(result));for(const change of [{version:2},{reference:'bad'},{sector:3},{expiresAt:new Date(+now+49*3600000).toISOString()},{nextEligibleAt:'2027-01-01T12:00:00.000Z'},{offer:{...result.offer,id:'friend'}},{enrolment:'new'}])assert.equal(validWheelResult({...result,...change}),false);
});
test('losing uses the same cooldown and has no WhatsApp voucher',()=>{
 const storage=store(),result=issued(4);rememberWheelResult(storage,result);assert.equal(readWheelResult(storage,now).prizeId,'next-time');assert.throws(()=>rewardWhatsAppUrl(result),/no issued voucher/);
});
test('claim links carry the issued offer, voucher and deadline without publishing a private portal URL',()=>{
 for(let i=0;i<4;i++){const result=issued(i),url=new URL(rewardWhatsAppUrl(result)),text=url.searchParams.get('text');assert.equal(url.hostname,'wa.me');assert.equal(url.pathname,'/201283786904');assert(text.includes(result.reference));assert(text.includes(result.offer.description));assert.match(text,/Claim by:.*Cairo time/);assert.match(text,/cannot be combined/);}
 assert.equal(safeRewardShareUrl('https://speakboldly.space/student-portal/?token=secret'),'https://speakboldly.space/programs/');assert.equal(safeRewardShareUrl('https://evil.example/programs/'),'https://speakboldly.space/programs/');
});
test('all five sectors still stop under the pointer',()=>{for(let i=0;i<WHEEL_SECTORS.length;i++)assert.equal((wheelRestAngle(i)+(i+.5)*72)%360,0);assert.throws(()=>wheelRestAngle(5),/Unknown wheel sector/);});

// Current public wheel. Legacy issued-voucher tests above keep their original terms.
const activeWheel=await import('./reward-wheel-offers.js');
test('current public offers are 7% this level, enrolled-only 10% following, and 15% with an enrolled friend',()=>{
 const {WHEEL_REWARDS:rewards,eligibleWheelSegments}=activeWheel;
 assert.equal(rewards.find(r=>r.id==='current-level').heading,'7% OFF');
 assert.match(rewards.find(r=>r.id==='current-level').label,/this level/);
 const following=rewards.findIndex(r=>r.id==='following-level');
 assert.equal(rewards[following].enrolledOnly,true);assert.match(rewards[following].label,/10%.*following/);
 assert(!eligibleWheelSegments().includes(following));assert(eligibleWheelSegments({enrolled:true}).includes(following));
 assert.match(rewards.find(r=>r.id==='friend').label,/friend who enrols.*15%/);
});
test('all three free-month previews are immutable and cannot be drawn through any eligible or cooldown path',()=>{
 const {WHEEL_REWARDS:rewards,FUTURE_WHEEL_PRIZES,chooseWheelResult}=activeWheel;
 assert.equal(FUTURE_WHEEL_PRIZES.length,3);assert(Object.isFrozen(rewards));
 for(const id of ['culture-month','challenge-month','studio-month']){const reward=rewards.find(r=>r.id===id);assert.equal(reward.enabled,false);assert(Object.isFrozen(reward));assert.throws(()=>{reward.enabled=true;});}
 const time=Date.parse('2026-12-05T12:00Z');
 for(const enrolled of [false,true])for(const state of [{},{lastEligibleSpin:time-1},{lastWin:time-1},{enabledPrizes:['culture-month','challenge-month','studio-month'],enableFuture:true}])for(let n=0;n<1200;n++){
  const result=chooseWheelResult(state,time,()=>n/1200,{enrolled,enabledPrizes:FUTURE_WHEEL_PRIZES});
  assert.equal(result.reward.enabled,true);assert(!FUTURE_WHEEL_PRIZES.includes(result.reward.label));
  if(!enrolled)assert.notEqual(result.reward.id,'following-level');
 }
});
test('current public wheel keeps its existing two-day and 90-day cooldowns and browser lock',async()=>{
 const {chooseWheelResult,spinRewardWheel}=activeWheel,time=Date.parse('2026-12-05T12:00Z'),day=86400000;
 assert.equal(chooseWheelResult({lastEligibleSpin:time-2*day+1},time,()=>0).won,false);
 assert.equal(chooseWheelResult({lastEligibleSpin:time-2*day},time,()=>0).won,true);
 assert.equal(chooseWheelResult({lastWin:time-90*day+1},time,()=>0).won,false);
 assert.equal(chooseWheelResult({lastWin:time-90*day},time,()=>0).won,true);
 const storage=store();let pending=Promise.resolve(),locks=0;
 const win={Date:{now:()=>time},localStorage:storage,navigator:{locks:{request(key,fn){assert.equal(key,'speakboldly-reward-wheel');locks++;const next=pending.then(fn);pending=next.catch(()=>{});return next;}}}};
 const outcomes=await Promise.all([spinRewardWheel(win),spinRewardWheel(win)]);
 assert.equal(locks,2);assert.equal(outcomes[1].won,false);assert(storage.getItem('speakboldly-reward-wheel'));
 assert.throws(()=>spinRewardWheel({Date:{now:()=>time},navigator:{},localStorage:{getItem:()=>null,setItem(){}}}));
});
