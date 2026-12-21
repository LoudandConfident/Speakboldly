import {mkdir,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {tongueTwisters} from '../tongue-twister-lines.js';

const execute=promisify(execFile);
const work=await mkdtemp(join(tmpdir(),'sb-twister-'));
const output=new URL('../audio/tongue-twisters/',import.meta.url);
await mkdir(output,{recursive:true});
try{
 for(let index=0;index<tongueTwisters.length;index+=6){
  await Promise.all(tongueTwisters.slice(index,index+6).map(async({id,line})=>{
   const source=join(work,id+'.txt');
   await writeFile(source,line.replaceAll('’',"'"));
   await execute('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','lavfi','-i',
    'flite=textfile='+source+':voice=slt','-codec:a','libmp3lame','-b:a','40k',fileURLToPath(new URL(id+'.mp3',output))]);
  }));
 }
}finally{await rm(work,{recursive:true,force:true});}
