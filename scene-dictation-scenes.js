import {cycleIndex,portalMonth} from './portal-content-cycle.js?v=fortnight-2';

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

export const SCENES_PER_SERIES=5;

function fiveMinuteScenes(videoId){
 return Array.from({length:SCENES_PER_SERIES},(_,index)=>({
  title:'Scene '+(index+1)+' · '+index*5+':00–'+(index+1)*5+':00',
  videoId,
  startSeconds:index*300,
  endSeconds:(index+1)*300,
  prompt:'Choose one short exchange. Write down a reply, then repeat it with the same stress and tone.'
 }));
}

// Add only classroom-reviewed scenes cleared for playback.
const sceneLibrary = {
 friends:friendsScenes,
 brooklyn:[],
 office:[],
 monthly:{
  [2027*12]:{
   friends:fiveMinuteScenes('PMFWVCT0hmU'),
   brooklyn:fiveMinuteScenes('HNZnQYwnKAE'),
   office:fiveMinuteScenes('D23uPuasZdE')
  }
 }
};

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
  const ranged=scene.startSeconds!==undefined||scene.endSeconds!==undefined;
  if(ranged&&(!youtubeId.test(scene.videoId)||!Number.isSafeInteger(scene.startSeconds)||scene.startSeconds<0||
   !Number.isSafeInteger(scene.endSeconds)||scene.endSeconds<=scene.startSeconds))return false;
  const sources=typeof scene.videoId==='string'
   ? (youtubeId.test(scene.videoId)?[ranged?[scene.videoId,scene.startSeconds,scene.endSeconds].join(':'):scene.videoId]:[])
   : (typeof scene.video==='string'&&videoPath.test(scene.video)&&
      typeof scene.captions==='string'&&captionPath.test(scene.captions)?[scene.video,scene.captions]:[]);
  if(!sources.length||sources.some(source=>paths.has(source)))return false;
  for(const source of sources)paths.add(source);
 }
 return true;
}

export function seriesSceneRotation(now=new Date(),library=sceneLibrary){
 const month=portalMonth(now);
 const period=month.index-firstMonth;
 const scheduled=library.monthly?.[month.index];

 const playlists=Object.fromEntries(Object.keys(SERIES).map(series=>{
  const scenes=scheduled?.[series]??library[series];
  if(!validScenePlaylist(scenes))return [series,[]];
  const start=!scheduled?.[series]&&scenes.length>SCENES_PER_SERIES?cycleIndex(period*SCENES_PER_SERIES,scenes.length):0;
  const choices=Array.from({length:Math.min(SCENES_PER_SERIES,scenes.length)},(_,index)=>scenes[(start+index)%scenes.length]);
  return [series,choices.map(scene=>({
   title:scene.title,prompt:scene.prompt,
   ...(scene.videoId?{
    videoId:scene.videoId,publisher:scene.publisher,
    ...(scene.endSeconds===undefined?{}:{startSeconds:scene.startSeconds,endSeconds:scene.endSeconds})
   }:{
    video:mediaDirectory+scene.video,captions:mediaDirectory+scene.captions
   })
  }))];
 }));
 const available=Object.keys(SERIES).filter(series=>playlists[series].length);
 const hasSceneRotation=available.some(series=>scheduled?.[series]||library[series]?.length>SCENES_PER_SERIES);
 const featured=available.length?available[cycleIndex(period,available.length)]:null;
 return {period,featured,playlists,nextSet:hasSceneRotation?month.next:null,nextMonth:available.length>1?month.next:null};
}
