import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createCipheriv,randomBytes} from 'node:crypto';
import {resolve} from 'node:path';
import {studentBookSeries} from '../student-book-series.js';

const [source,keyFile,audioDirectory,mode]=process.argv.slice(2);
if(!source||!keyFile||(mode&&mode!=='--practice-only'))throw Error('Pass the chapter JSON, existing key source, optional audio folder, and optional --practice-only mode.');
if(mode&&!audioDirectory)throw Error('Pass a folder containing the new practice recordings.');
const edition=JSON.parse(await readFile(source));
const chapters=edition.chapters;
const series=studentBookSeries.find(entry=>entry.level===edition.level);
const book=series&&series.id+'-v1';
if(!book||edition.version!=='method-v2'||!chapters?.length||chapters.length>13||
   chapters.some((chapter,index)=>chapter.number!==index+1)){
 throw Error('Expected one to thirteen consecutive chapters for a supported book.');
}
const keySource=(await readFile(keyFile,'utf8')).trim();
const keyValue=keySource.startsWith('{')?JSON.parse(keySource)[book]:keySource;
const key=Buffer.from(keyValue||'','base64');
if(key.length!==32)throw Error('The existing key for this book is missing or invalid.');
const root=new URL('../student-book-content/'+book+'/',import.meta.url);

function encrypt(name,data){
 const iv=randomBytes(12);
 const cipher=createCipheriv('aes-256-gcm',key,iv);
 cipher.setAAD(Buffer.from(book+'/'+name));
 return Buffer.concat([iv,cipher.update(data),cipher.final(),cipher.getAuthTag()]);
}

if(audioDirectory){
 const tracks=chapters.flatMap(chapter=>{
  if(mode!=='--practice-only')return chapter.tracks;
  const track=chapter.tracks.find(entry=>entry.id===chapter.practice?.trackId);
  if(!track)throw Error('Missing practice track in Chapter '+chapter.number+'.');
  return [track];
 });
 const seen=new Set();
 const files=[];
 for(const track of tracks){
  if(!/^(?:[1-9]|1[0-3])\.\d{2}$/.test(track.id)||seen.has(track.id)||!track.script?.length){
   throw Error('Each listening activity needs a unique track ID and a script.');
  }
  seen.add(track.id);
  track.recordings={'en-GB':true,'en-US':true};
  for(const accent of ['gb','us']){
   const id=track.id+'-'+accent;
   const data=await readFile(resolve(audioDirectory,id+'.mp3'));
   if(data.length<1000)throw Error('Audio file is empty or incomplete: '+id+'.mp3');
   files.push({name:'method-listening/'+id,data});
  }
 }
 await mkdir(new URL('method-listening/',root),{recursive:true});
 await Promise.all(files.map(({name,data})=>writeFile(new URL(name+'.enc',root),encrypt(name,data))));
}
await writeFile(new URL('method-v2.enc',root),encrypt('method-v2',Buffer.from(JSON.stringify(edition))));
