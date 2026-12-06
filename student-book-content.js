// The published files are sealed. Only the enrollment endpoint may return the key.
export const firstStepsBook={
 id:'student-book:first-steps',
 title:'Level 1 — Main Book — First Steps',
 section:'levels',
 studentBook:true,
 enabled:true
};
export const firstStepsActivityBook={
 ...firstStepsBook,
 id:'student-book:first-steps-activity',
 title:'Level 1 — Activity — First Steps Activity Book',
 openActivity:true
};
export const firstStepsVersion='first-steps-v1';

function firstStepsFiles(win,authorize,valid){
 const root=new URL('./student-book-content/'+firstStepsVersion+'/',import.meta.url);
 async function key(){
  const access=await authorize(firstStepsVersion);
  if(!valid())return null;
  const raw=Uint8Array.from(win.atob(access.contentKey),character=>character.charCodeAt(0));
  if(raw.length!==32)throw Error('The Student Book is unavailable.');
  return win.crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['decrypt']);
 }
 async function openFile(name,decryptionKey){
  const response=await win.fetch(new URL(name+'.enc',root));
  if(!response.ok)throw Error('The Student Book file could not load.');
  const bytes=new Uint8Array(await response.arrayBuffer());
  return win.crypto.subtle.decrypt({
   name:'AES-GCM',iv:bytes.subarray(0,12),additionalData:new TextEncoder().encode(firstStepsVersion+'/'+name)
  },decryptionKey,bytes.subarray(12));
 }
 return {key,openFile};
}

export async function loadFirstStepsCover(win,authorize,valid){
 const {key,openFile}=firstStepsFiles(win,authorize,valid);
 const cipher=await key();
 if(!cipher)return null;
 const cover=await openFile('cover',cipher);
 return valid()?new win.Blob([cover],{type:'image/webp'}):null;
}

export async function createFirstStepsBook(win,authorize,valid,{initialPage,openActivity=false}={}){
 const {key,openFile}=firstStepsFiles(win,authorize,valid);
 const cipher=await key();
 if(!cipher)return null;
 const [manifest,document]=await Promise.all([openFile('manifest',cipher),openFile('book',cipher)]);
 if(!valid())return null;
 const {sections,companions}=JSON.parse(new TextDecoder().decode(manifest));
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
 const mimeType='application/pdf';
 return {...(openActivity?firstStepsActivityBook:firstStepsBook),title:'First Steps',inline:{blob:new win.Blob([document],{type:mimeType}),mimeType},
  book:{level:1,initialPage,openActivity,sections,companions,load}};
}
