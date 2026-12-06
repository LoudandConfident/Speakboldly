import {createCipheriv,randomBytes} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {studentBookForLevel,studentBookVersion} from '../student-book-content.js';
const firstStepsVersion=studentBookVersion(studentBookForLevel(1));

const [sourcePath,outputPath,keyPath]=process.argv.slice(2);
if(!sourcePath||!outputPath||!keyPath)throw Error('Pass the manuscript directory, encrypted output directory and separate private key file.');
const source=resolve(sourcePath);
const output=resolve(outputPath);
const keyFile=resolve(keyPath);
if(keyFile===output||keyFile.startsWith(output+'/'))throw Error('Keep the key outside the encrypted output directory.');
const manifest=JSON.parse(await readFile(join(source,'reader-companions.json'),'utf8'));
const key=randomBytes(32);
await mkdir(output,{recursive:false});
await writeFile(keyFile,key.toString('base64'),{flag:'wx',mode:0o600});
async function seal(name,bytes){
 const iv=randomBytes(12);
 const cipher=createCipheriv('aes-256-gcm',key,iv);
 cipher.setAAD(Buffer.from(firstStepsVersion+'/'+name));
 await writeFile(join(output,name+'.enc'),Buffer.concat([iv,cipher.update(bytes),cipher.final(),cipher.getAuthTag()]));
}
for(const entry of manifest.companions){
 if(!entry.url)continue;
 const match=entry.url.match(/^\.\/audio\/(page-\d+\.mp3)$/);
 if(!match||!/^first-steps-[a-z0-9-]+$/.test(entry.id))throw Error('Invalid audio asset in the book manifest.');
 entry.asset=entry.id;
 await seal(entry.asset,await readFile(join(source,'audio',match[1])));
 delete entry.url;
}
await seal('book',await readFile(join(source,'first-steps-international.pdf')));
await seal('manifest',Buffer.from(JSON.stringify(manifest)));
