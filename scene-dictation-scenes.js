import {cycleIndex,portalWeek} from './portal-content-cycle.js';

// Source titles and publishers verified against their public listing.
const classroomScenes=[
 ["Pivot!", "8w3wmQAMoxQ", "TBS", "Write down one direction Ross gives while they carry the sofa."],
 ["Joey Asks Phoebe To Teach Him French", "QtY22npY-8M", "Friends", "Write down one English line Joey uses to ask for help."],
 ["Lightning Round", "uYM1uQ7QrTc", "TBS", "Write down a short reply. Listen again for the words that run together."],
 ["Rachel and Phoebe Take a Literature Class", "5xiYuZJU4n4", "TBS", "Find a line that sounds confident or uncertain, and say what gives that impression."],
 ["Joey Doesn’t Share Food", "dGLObch14e4", "Friends", "Write down a short line that shows a preference. Say it back in the same tone."],
 ["Chandler Doesn’t Like Dogs", "yd0STRJW8i0", "TBS", "Listen for a reason someone gives and repeat it in your own words."],
 ["Bracelet", "0nD2mjZ1dIo", "TBS", "Listen for how someone responds to an unexpected gift."],
 ["Rachel Quits Her Job", "52bI5n8CWlc", "TBS", "Write down one short line about a decision and say what you would say in that situation."],
].map(([title,videoId,publisher,prompt])=>({title,videoId,publisher,prompt}));

const rotationStart=Date.UTC(2026,11,21);

export function friendsSceneRotation(now=new Date()){
 const week=portalWeek(now);
 const period=Math.round((week.start-rotationStart)/(7*86400000));
 const index=cycleIndex(period*4,classroomScenes.length);
 return {period,scenes:Array.from({length:4},(_,slot)=>classroomScenes[(index+slot)%classroomScenes.length]),nextDate:week.next};
}
