import {cycleIndex,portalMonth,portalWeek} from './portal-content-cycle.js';

export const SERIES = Object.freeze({
 friends:'Friends',
 brooklyn:'Brooklyn Nine-Nine',
 office:'The Office'
});

// The restored Friends clips are the ones the site owner confirmed contain no music.
const friendsScenes=[
 ["Joey Asks Phoebe To Teach Him French", "QtY22npY-8M", "Friends", "Write down one English line Joey uses to ask for help."],
 ["Joey Doesn’t Share Food", "dGLObch14e4", "Friends", "Write down a short line that shows a preference. Say it back in the same tone."],
].map(([title,videoId,publisher,prompt])=>({title,videoId,publisher,prompt}));

// Add only classroom-reviewed scenes cleared for playback.
const sceneLibrary = {
 friends:friendsScenes,
 brooklyn:[],
 office:[]
};

const fortnightMs=14*86400000;
const firstSet=Date.UTC(2026,11,21);
const firstMonth=2026*12+11;
const mediaDirectory='./video/scene-dictation/';
const youtubeId=/^[A-Za-z0-9_-]{11}$/;
const videoPath=/^[a-zA-Z0-9_-]+\.(?:mp4|webm)$/;
const captionPath=/^[a-zA-Z0-9_-]+\.en\.vtt$/;

export function validScenePlaylist(scenes){
 if(!Array.isArray(scenes)||!scenes.length)return false;
 const paths=new Set();
 for(const scene of scenes){
  if(!scene||typeof scene.title!=='string'||!scene.title.trim()||
   typeof scene.prompt!=='string'||!scene.prompt.trim())return false;
  const sources=typeof scene.videoId==='string'
   ? (youtubeId.test(scene.videoId)?[scene.videoId]:[])
   : (typeof scene.video==='string'&&videoPath.test(scene.video)&&
      typeof scene.captions==='string'&&captionPath.test(scene.captions)?[scene.video,scene.captions]:[]);
  if(!sources.length||sources.some(source=>paths.has(source)))return false;
  for(const source of sources)paths.add(source);
 }
 return true;
}

export function seriesSceneRotation(now=new Date(),library=sceneLibrary){
 const week=portalWeek(now),month=portalMonth(now);
 const period=Math.floor((week.start-firstSet)/fortnightMs);
 const nextSet=new Date(firstSet+(period+1)*fortnightMs);

 const playlists=Object.fromEntries(Object.keys(SERIES).map(series=>{
  const scenes=library[series];
  if(!validScenePlaylist(scenes))return [series,[]];
  const start=scenes.length>4?cycleIndex(period*4,scenes.length):0;
  const choices=Array.from({length:Math.min(4,scenes.length)},(_,index)=>scenes[(start+index)%scenes.length]);
  return [series,choices.map(scene=>({
   title:scene.title,prompt:scene.prompt,
   ...(scene.videoId?{videoId:scene.videoId,publisher:scene.publisher}:{
    video:mediaDirectory+scene.video,captions:mediaDirectory+scene.captions
   })
  }))];
 }));
 const available=Object.keys(SERIES).filter(series=>playlists[series].length);
 const hasSceneRotation=available.some(series=>library[series].length>4);
 const featured=available.length?available[cycleIndex(month.index-firstMonth,available.length)]:null;
 return {period,featured,playlists,nextSet:hasSceneRotation?nextSet:null,nextMonth:available.length>1?month.next:null};
}
