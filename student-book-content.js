// Each level has separate encrypted assets and a key returned by its enrollment gate.
import {studentBookSeries} from './student-book-series.js?v=session-books-1';

export function studentBookCards(book){
 const title='Level '+book.level+' — ';
 const studentBook={id:'student-book:'+book.id,title:title+'Main Book — '+book.name,section:'levels',studentBook:true,enabled:true,series:book};
 return [studentBook,{...studentBook,id:studentBook.id+'-activity',title:title+'Activity — '+book.name+' Activity Book',openActivity:true}];
}
export function studentBookForLevel(level){
 return studentBookSeries.find(book=>book.level===level);
}
export function studentBookVersion(book){return book.id+'-v1';}

export async function loadNativeStudentBook(win,authorize,valid,{series,openActivity=false,languageAndCulture=false,readingOnly=false}){
 const version=studentBookVersion(series);
 const root=new URL('./student-book-content/'+version+'/',import.meta.url);
 async function key(){
  const access=await authorize(version);
  if(!valid())return null;
  const raw=Uint8Array.from(win.atob(access.contentKey),character=>character.charCodeAt(0));
  if(raw.length!==32)throw Error('The Student Book is unavailable.');
  return win.crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['decrypt']);
 }
 async function fetchFile(name){
  const asset=new URL(name+'.enc',root);
  if(name==='method-v2'||name.startsWith('method-print-'))asset.searchParams.set('v','curriculum-release-1');
  if(name.startsWith('method-listening/'))asset.searchParams.set('v',/\.80-(?:gb|us)$/.test(name)?'chapter-practice-1':series.level===1?'chapter-workbooks-2':series.level===2?'full-chapter-books-1':'complete-series-1');
  if(name==='session-manifest')asset.searchParams.set('v','listening-1');
  if(name==='language-and-culture-manifest')asset.searchParams.set('v','chapter-audio-1');
  if(/^(?:session-(?:book|activity)|language-and-culture-book)$/.test(name))asset.searchParams.set('v','unified-type-1');
  const response=await win.fetch(asset);
  if(!response.ok)throw Error('The Student Book file could not load.');
  return new Uint8Array(await response.arrayBuffer());
 }
 async function openFile(name,decryptionKey,data=fetchFile(name)){
  const bytes=await data;
  return win.crypto.subtle.decrypt({
   name:'AES-GCM',iv:bytes.subarray(0,12),additionalData:new TextEncoder().encode(version+'/'+name)
  },decryptionKey,bytes.subarray(12));
 }
 const decoder=new TextDecoder();
 const loadMethod=async selected=>{
  if(!valid()||!selected())return null;
  const [activeKey,encrypted]=await Promise.all([key(),fetchFile('method-v2')]);
  if(!activeKey||!valid()||!selected())return null;
  const data=await openFile('method-v2',activeKey,encrypted);
  return valid()&&selected()?JSON.parse(decoder.decode(data)):null;
 };
 const loadMethodRecording=async (track,accent,selected)=>{
  const suffix={'en-GB':'gb','en-US':'us'}[accent];
  if(!suffix||!/^(?:[1-9]|1[0-3])\.\d{2}$/.test(track.id)||!track.recordings?.[accent]||!valid()||!selected())return null;
  const activeKey=await key();
  if(!activeKey||!selected())return null;
  const data=await openFile('method-listening/'+track.id+'-'+suffix,activeKey);
  return valid()&&selected()?new win.Blob([data],{type:'audio/mpeg'}):null;
 };
 if(readingOnly){
  return {...studentBookCards(series)[openActivity?1:0],title:series.name,studentReading:true,
   book:{level:series.level,series,openActivity,readingOnly:true,companions:[],loadMethod,loadMethodRecording}};
 }
 const cipher=await key();
 if(!cipher)return null;
 const reviewed=languageAndCulture;
 const editionPrefix=reviewed?'reviewed':'session';
 const [manifest,document,edition]=await Promise.all([
  openFile(editionPrefix+'-manifest',cipher),
  openFile(editionPrefix+'-book',cipher),
  reviewed?null:openFile(editionPrefix+'-chapter-edition',cipher)
 ]);
 if(!valid())return null;
 const {sections,companions,activityPdf,activitySections,illustrations,recordings={},listeningPages={}}=JSON.parse(decoder.decode(manifest));
 const lessons=edition?JSON.parse(decoder.decode(edition)):[];
 const readRecording=async(track,accent,selected)=>{
  const asset=recordings[track]?.[accent];
  if(!asset||!valid()||!selected())return null;
  const activeKey=await key();
  if(!activeKey||!selected())return null;
  const bytes=await openFile(asset,activeKey);
  return valid()&&selected()?{inline:{blob:new win.Blob([bytes],{type:'audio/mpeg'}),mimeType:'audio/mpeg'}}:null;
 };
 const load=async(id,selected)=>{
  const entry=companions.find(item=>item.id===id);
  if(!entry||!valid()||!selected())return null;
  if(!entry.asset)return entry;
  const activeKey=await key();
  if(!activeKey||!selected())return null;
  const audio=await openFile(entry.asset,activeKey);
  if(!valid()||!selected())return null;
  const mimeType='audio/mpeg';
  return {inline:{blob:new win.Blob([audio],{type:mimeType}),mimeType}};
 };
 const loadGuide=reviewed?async selected=>{
  const activeKey=await key();
  if(!activeKey||!selected())return null;
  const data=await openFile('reviewed-session-guide',activeKey);
  return valid()&&selected()?JSON.parse(decoder.decode(data)):null;
 }:null;
 const mimeType='application/pdf';
 const loadMethodPdf=async(kind,selected)=>{
  if(!['student','activity'].includes(kind)||!valid()||!selected())return null;
  const activeKey=await key();
  if(!activeKey||!valid()||!selected())return null;
  const bytes=await openFile('method-print-'+kind,activeKey);
  return valid()&&selected()?new win.Blob([bytes],{type:mimeType}):null;
 };
 const loadActivity=activityPdf?async selected=>{
  const activeKey=await key();
  if(!activeKey||!selected())return null;
  const bytes=await openFile(editionPrefix+'-activity',activeKey);
  return valid()&&selected()?{inline:{blob:new win.Blob([bytes],{type:mimeType}),mimeType}}:null;
 }:null;
 return {...studentBookCards(series)[openActivity?1:0],title:series.name,inline:{blob:new win.Blob([document],{type:mimeType}),mimeType},
  book:{level:series.level,series,openActivity,lessonEdition:languageAndCulture,reviewed,sections,activitySections,illustrations,companions,lessons,listeningPages,load,readRecording,loadActivity,loadGuide,loadMethod,loadMethodRecording,loadMethodPdf,
   recordedAccents:track=>Object.keys(recordings[track]||{})}};
}
