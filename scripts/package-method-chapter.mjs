import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createCipheriv,randomBytes} from 'node:crypto';
import {resolve} from 'node:path';

const [source,keyFile,audioDirectory]=process.argv.slice(2);
if(!source||!keyFile)throw Error('Pass the chapter JSON, existing Level 1 key file, and optional listening audio folder.');
const edition=JSON.parse(await readFile(source));
const chapters=edition.chapters;
if(edition.level!==1||edition.version!=='method-v2'||![1,12].includes(chapters?.length)||
   chapters.some((chapter,index)=>chapter.number!==index+1)){
 throw Error('Expected the Level 1 pilot or all twelve Level 1 units in order.');
}
const key=Buffer.from((await readFile(keyFile,'utf8')).trim(),'base64');
const root=new URL('../student-book-content/first-steps-v1/',import.meta.url);

function encrypt(name,data){
 const iv=randomBytes(12);
 const cipher=createCipheriv('aes-256-gcm',key,iv);
 cipher.setAAD(Buffer.from('first-steps-v1/'+name));
 return Buffer.concat([iv,cipher.update(data),cipher.final(),cipher.getAuthTag()]);
}

if(audioDirectory){
 const tracks=chapters.flatMap(chapter=>chapter.tracks);
 const seen=new Set();
 const files=[];
 for(const track of tracks){
  if(!/^(?:[1-9]|1[0-2])\.\d{2}$/.test(track.id)||seen.has(track.id)||!track.script?.length){
   throw Error('Each listening activity needs a unique Level 1 track ID and a script.');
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
