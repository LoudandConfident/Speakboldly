const DAY = 24 * 60 * 60 * 1000;
const SPIN_INTERVAL = 2 * DAY;
const WIN_INTERVAL = 90 * DAY;
const STORAGE_KEY = 'speakboldly-reward-wheel';

// Preview rewards stay disabled here until the owner explicitly activates them.
// Neither browser storage nor URL parameters can add them to the draw.
export const WHEEL_REWARDS = Object.freeze([
  {id:'current-level',label:'7% off this level',heading:'7% OFF',detail:'This\nlevel',enabled:true,win:true},
  {id:'following-level',label:'10% off your following level — enrolled learners',heading:'10% OFF',detail:'Following\nlevel',enabled:true,win:true,enrolledOnly:true},
  {id:'friend',label:'Bring a friend who enrols and get 15% off',heading:'15% OFF',detail:'Bring a\nfriend',enabled:true,win:true},
  {id:'next-time-one',label:'Good luck next time',heading:'GOOD LUCK',detail:'Next\ntime',enabled:true,win:false},
  {id:'third-level',label:'Enrol in two levels and get 50% off your third level',heading:'50% OFF',detail:'Third\nlevel',enabled:true,win:true},
  {id:'next-time-two',label:'Good luck next time',heading:'GOOD LUCK',detail:'Next\ntime',enabled:true,win:false},
  {id:'culture-month',label:'One month free Culture Corner',heading:'1 MO FREE',detail:'Culture\nCorner',enabled:false,win:true},
  {id:'challenge-month',label:'One month free Daily Challenge',heading:'1 MO FREE',detail:'Daily\nChallenge',enabled:false,win:true},
  {id:'studio-month',label:'One month free SB Studio',heading:'1 MO FREE',detail:'SB\nStudio',enabled:false,win:true}
].map(reward=>Object.freeze(reward)));
export const WHEEL_SEGMENTS=Object.freeze(WHEEL_REWARDS.map(reward=>reward.label));
export const FUTURE_WHEEL_PRIZES=Object.freeze(WHEEL_REWARDS.filter(reward=>!reward.enabled).map(reward=>reward.label));
const MISS_SEGMENTS=WHEEL_REWARDS.flatMap((reward,index)=>reward.enabled&&!reward.win?[index]:[]);
export function eligibleWheelSegments({enrolled=false}={}){
  return WHEEL_REWARDS.flatMap((reward,index)=>reward.enabled===true&&(!reward.enrolledOnly||enrolled===true)?[index]:[]);
}
function pick(pool,random){const value=random();if(!Number.isFinite(value)||value<0||value>=1)throw new RangeError('Invalid draw.');return pool[Math.floor(value*pool.length)];}
export function chooseWheelResult(state, now, random = Math.random, options={}) {
  if(!state||typeof state!=='object'||Array.isArray(state)||!Number.isFinite(now))throw new TypeError('Invalid wheel state.');
  const recentlySpun = now < (state.lastEligibleSpin ?? -Infinity) + SPIN_INTERVAL;
  const recentlyWon = now < (state.lastWin ?? -Infinity) + WIN_INTERVAL;

  if (recentlySpun || recentlyWon) {
    const segment=pick(MISS_SEGMENTS,random);return {segment,won:false,reward:WHEEL_REWARDS[segment],state};
  }

  const segment = pick(eligibleWheelSegments(options),random);
  const reward=WHEEL_REWARDS[segment],won=reward.win;
  return {
    segment,
    won,reward,
    state: { ...state, lastEligibleSpin: now, ...(won ? { lastWin: now } : {}) },
  };
}

export function spinRewardWheel(win, options={}) {
  function spin() {
    const storage = win.localStorage;
    const previous = JSON.parse(storage.getItem(STORAGE_KEY) || '{}');
    const result = chooseWheelResult(previous, win.Date?.now?.()??Date.now(),Math.random,options);
    if (result.state !== previous){const encoded=JSON.stringify(result.state);storage.setItem(STORAGE_KEY,encoded);if(storage.getItem(STORAGE_KEY)!==encoded)throw Error('Your spin could not be saved.');}
    return result;
  }

  return win.navigator.locks?.request(STORAGE_KEY, spin) ?? spin();
}
