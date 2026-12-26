import {readFile,writeFile} from 'node:fs/promises';
import {createCipheriv,randomBytes} from 'node:crypto';

const [source,keyFile]=process.argv.slice(2);
if(!source||!keyFile)throw Error('Pass the chapter JSON and the existing Level 1 key file.');
const edition=JSON.parse(await readFile(source));
if(edition.level!==1||edition.version!=='method-v2'||edition.chapters?.length!==1||edition.chapters[0].number!==1)throw Error('Expected Level 1, Chapter 1.');
const key=Buffer.from((await readFile(keyFile,'utf8')).trim(),'base64');
const iv=randomBytes(12);
const asset='first-steps-v1/method-v2';
const cipher=createCipheriv('aes-256-gcm',key,iv);
cipher.setAAD(Buffer.from(asset));
for(const chapter of edition.chapters)for(const track of chapter.tracks)if(!track.recording)delete track.script;
const ciphertext=Buffer.concat([cipher.update(JSON.stringify(edition)),cipher.final()]);
await writeFile(new URL('../student-book-content/'+asset+'.enc',import.meta.url),Buffer.concat([iv,ciphertext,cipher.getAuthTag()]));
