import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {methodPrintHtml} from '../curriculum/method-print.js';
import {studentBookSeries} from '../student-book-series.js';

const [keyDirectory,output,playwrightModule='playwright',executablePath]=process.argv.slice(2);
if(!keyDirectory||!output)throw Error('Pass the private key directory and the private PDF proof directory.');
const {chromium}=await import(playwrightModule);
const keys=JSON.parse(await readFile(resolve(keyDirectory,'session-series-keys.json'),'utf8'));
keys['first-steps-v1']=(await readFile(resolve(keyDirectory,'access-key'),'utf8')).trim();
const styles=await readFile('student-book-series.css','utf8');
const regular='data:font/woff2;base64,'+(await readFile('fonts/rubik-latin-variable.woff2')).toString('base64');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:executablePath||undefined,args:['--no-sandbox']});
try {
 for(const series of studentBookSeries){
  const version=series.id+'-v1';
  const folder=resolve('student-book-content',version);
  const key=Buffer.from(keys[version]||'','base64');
  if(key.length!==32)throw Error('No existing book key for '+version);
  const file=await readFile(resolve(folder,'method-v2.enc'));
  const decrypt=createDecipheriv('aes-256-gcm',key,file.subarray(0,12));
  decrypt.setAAD(Buffer.from(version+'/method-v2'));
  decrypt.setAuthTag(file.subarray(-16));
  const edition=JSON.parse(Buffer.concat([decrypt.update(file.subarray(12,-16)),decrypt.final()]));
  const accent=styles.match(new RegExp('data-series="'+series.theme+'"\\]\\s*\\{\\s*--cover-main:(#[0-9a-f]+)'))?.[1]||'#264c41';
  for(const kind of ['student','activity']){
   const art={};
   for(const chapter of edition.chapters){
    const photo=chapter.layout?.[kind]?.map(page=>page.art).find(entry=>entry?.assetPhoto||entry?.photo);
    if(!photo)continue;
    const relative=photo.assetPhoto||'first-steps-unit-one/photos/'+photo.photo+'.jpg';
    const bytes=await readFile(resolve('images',relative));
    const format=relative.endsWith('.webp')?'webp':relative.endsWith('.png')?'png':'jpeg';
    art[chapter.number]='data:image/'+format+';base64,'+bytes.toString('base64');
   }
   const page=await browser.newPage();
   try {
    await page.setContent(methodPrintHtml(edition,series,{activity:kind==='activity',accent,fonts:{regular},art}),{waitUntil:'load'});
    await page.evaluate(()=>document.fonts.ready);
    const pdf=await page.pdf({format:'A4',preferCSSPageSize:true,printBackground:true,displayHeaderFooter:true,
     headerTemplate:'<div></div>',footerTemplate:'<div style="width:100%;margin:0 16mm;text-align:right;color:#49695d;font:8pt Arial">Speak Boldly · <span class="pageNumber"></span> / <span class="totalPages"></span></div>'});
    const filename=version+'-'+kind+'.pdf';
    await writeFile(resolve(output,filename),pdf);
    const name='method-print-'+kind;
    const nonce=randomBytes(12);
    const encrypt=createCipheriv('aes-256-gcm',key,nonce);
    encrypt.setAAD(Buffer.from(version+'/'+name));
    await writeFile(resolve(folder,name+'.enc'),Buffer.concat([nonce,encrypt.update(pdf),encrypt.final(),encrypt.getAuthTag()]));
    console.log(filename,pdf.length);
   }finally{await page.close();}
  }
 }
}finally{await browser.close();}
