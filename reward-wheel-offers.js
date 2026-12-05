const DAY = 24 * 60 * 60 * 1000;
const SPIN_INTERVAL = 2 * DAY;
const WIN_INTERVAL = 90 * DAY;
const STORAGE_KEY = 'speakboldly-reward-wheel';

export const WHEEL_SEGMENTS = [
  '7% off your next level',
  'Good luck next time',
  'Bring a friend who enrolls and get 15% off',
  'Good luck next time',
  'Enroll in two levels and get 50% off your third level',
];

export const FUTURE_WHEEL_PRIZES = [
  'Free placement test',
  'One free month of Learning Dashboard access',
  'One free month of SB Studio access',
  'One free month of Daily Challenge access',
  'One free month of Culture Corner access',
];

const MISS_SEGMENTS = [1, 3];

export function chooseWheelResult(state, now, random = Math.random) {
  const recentlySpun = now < (state.lastEligibleSpin ?? -Infinity) + SPIN_INTERVAL;
  const recentlyWon = now < (state.lastWin ?? -Infinity) + WIN_INTERVAL;

  if (recentlySpun || recentlyWon) {
    return { segment: MISS_SEGMENTS[Math.floor(random() * MISS_SEGMENTS.length)], state };
  }

  const segment = Math.floor(random() * WHEEL_SEGMENTS.length);
  const won = !MISS_SEGMENTS.includes(segment);
  return {
    segment,
    won,
    state: { ...state, lastEligibleSpin: now, ...(won ? { lastWin: now } : {}) },
  };
}

export function spinRewardWheel(win) {
  function spin() {
    const storage = win.localStorage;
    const previous = JSON.parse(storage.getItem(STORAGE_KEY) || '{}');
    const result = chooseWheelResult(previous, Date.now());
    if (result.state !== previous) storage.setItem(STORAGE_KEY, JSON.stringify(result.state));
    return result;
  }

  return win.navigator.locks?.request(STORAGE_KEY, spin) ?? spin();
}
