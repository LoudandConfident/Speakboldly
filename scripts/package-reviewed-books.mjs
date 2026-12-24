import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { studentBookSeries } from '../student-book-series.js';

const [drafts, pdfs, levelFour, keyDirectory, guidePath] = process.argv.slice(2);
if (!keyDirectory) throw new Error('Pass the draft, PDF, Level 4 audio, and private key directories.');
const books = JSON.parse(await readFile(resolve(drafts, 'books.json'), 'utf8'));
const guides = guidePath ? JSON.parse(await readFile(guidePath,'utf8')) : [];
const keys = JSON.parse(await readFile(resolve(keyDirectory, 'session-series-keys.json'), 'utf8'));
keys['first-steps-v1'] = (await readFile(resolve(keyDirectory, 'access-key'), 'utf8')).trim();
const advancedCast = {
  9: ['Rania', 'Owen'], 10: ['Valentina', 'Kai'], 11: ['Nia', 'Aleksandr'], 12: ['Farah', 'Javier'],
};

function open(key, aad, file) {
 const cipher = createDecipheriv('aes-256-gcm', key, file.subarray(0,12));
 cipher.setAAD(Buffer.from(aad));
 cipher.setAuthTag(file.subarray(-16));
 return Buffer.concat([cipher.update(file.subarray(12,-16)),cipher.final()]);
}

for (const {level,id} of studentBookSeries) {
 const version = id + '-v1';
 const output = resolve('student-book-content', version);
 const key = Buffer.from(keys[version] || '', 'base64');
 const existing = await readFile(resolve(output,'language-and-culture-manifest.enc'));
 if (key.length !== 32) throw new Error('Missing existing book key for ' + version);
 JSON.parse(open(key,version+'/language-and-culture-manifest',existing));
 async function seal(name, data) {
  const aad=version+'/'+name;
  try {
   if (open(key,aad,await readFile(resolve(output,name+'.enc'))).equals(data)) return;
  } catch (error) {
   if (error.code !== 'ENOENT') throw error;
  }
  const iv=randomBytes(12);
  const cipher=createCipheriv('aes-256-gcm',key,iv);
  cipher.setAAD(Buffer.from(aad));
  await writeFile(resolve(output,name+'.enc'),Buffer.concat([iv,cipher.update(data),cipher.final(),cipher.getAuthTag()]));
 }
 const manifest={sections:[],activitySections:[],companions:[],activityPdf:true,recordings:{},listeningPages:{student:{},activity:{}},illustrations:{student:{},activity:{}}};
 for (const [index,chapter] of books[level].entries()) {
  const number=index+1, padded=String(number).padStart(2,'0');
  const studentPage=4*number-1, activityPage=2*number+1;
  manifest.sections.push({page:studentPage,title:'Chapter '+number+' · '+chapter.title});
  manifest.activitySections.push({page:activityPage,title:'Chapter '+number+' · '+chapter.title});
  const speakers=[...new Set(chapter.lines.map(([name])=>name))].slice(0,2);
  if (!speakers.length) speakers.push(...advancedCast[level]);
  manifest.illustrations.student[studentPage]={theme:chapter.theme,speakers,reading:[chapter.scene,chapter.second].filter(Boolean).join(' '),lines:chapter.lines.length?chapter.lines:[[speakers[0],chapter.scene],[speakers[1],chapter.second||chapter.goal]]};
  manifest.illustrations.activity[activityPage]={theme:chapter.theme,speakers,lines:[['The situation',chapter.work],['Your next step',chapter.goal]]};
  for (const kind of ['student','activity']) {
   const asset='reviewed-listening-'+kind+'-'+padded;
   const accent=kind==='student'?'en-GB':'en-US';
   const pathname=level===4?resolve(levelFour,kind==='student'?'audio':'piper-audio',padded+'-'+kind+'.mp3'):resolve(drafts,'series-audio',level+'-'+padded+'-'+kind+'.mp3');
   await seal(asset,await readFile(pathname));
   manifest.recordings[asset]={[accent]:asset};
   manifest.listeningPages[kind][kind==='student'?studentPage+2:activityPage+1]=[{track:asset,label:'Chapter '+number+' · Listening'}];
  }
 }
 for (const [asset,title] of [['reviewed-book','Student'],['reviewed-activity','Activity']]) {
  await seal(asset,await readFile(resolve(pdfs,'Level '+String(level).padStart(2,'0')+' '+title+' Book.pdf')));
 }
 await seal('reviewed-manifest',Buffer.from(JSON.stringify(manifest)));
 const guide=guides.find(guide=>guide.level===level);
 if(guide){
  if(guide.sessions.length!==manifest.sections.length)throw new Error('Session guide chapter count differs for Level '+level);
  await seal('reviewed-session-guide',Buffer.from(JSON.stringify(guide)));
 }
 console.log('Packaged Level '+level+' with its existing enrollment key.');
}
