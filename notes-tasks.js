export const MAX_TASK_FILES=5,MAX_TASK_BYTES=4*1024*1024;
export function taskFileType(file){const name=String(file.name||'').toLowerCase();if(name.endsWith('.pdf'))return 'application/pdf';if(name.endsWith('.png'))return 'image/png';if(/\.jpe?g$/.test(name))return 'image/jpeg';throw new Error('Choose PDF, JPG or PNG task files.');}
export function validateTaskFiles(files){if(files.length>MAX_TASK_FILES)throw new Error('Attach up to 5 task files.');let total=0;for(const file of files){taskFileType(file);if(!file.size)throw new Error(file.name+' is empty.');total+=file.size;}if(total>MAX_TASK_BYTES)throw new Error('Keep task attachments within 4 MB in total.');return files;}
export function createTaskPicker(doc,form,onChange=()=>{}){
 const host=doc.createElement('fieldset');host.className='notes-task-picker';
 const legend=doc.createElement('legend');legend.textContent='Tasks for your student';
 const label=doc.createElement('label');label.textContent='＋ Add files';label.className='exam-attach-button';
 const input=doc.createElement('input');input.type='file';input.accept='.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';input.multiple=true;input.setAttribute('aria-label','Attach tasks or worksheets');label.append(input);
 const hint=doc.createElement('p');hint.className='demo-note';hint.textContent='Up to 5 PDF, JPG or PNG files, 4 MB total. Your comments below each file are included in the PDF.';
 const list=doc.createElement('ul'),writingLabel=doc.createElement('label'),writing=doc.createElement('input'),answerLabel=doc.createElement('label'),answers=doc.createElement('input');
 writingLabel.className='notes-task-answer-option';writing.type='checkbox';writing.checked=true;writingLabel.append(writing,doc.createTextNode('Include writing space on attached tasks'));
 writingLabel.title='Switch off for worksheets without added answer boxes or extra answer pages. Your comments will still be printed.';
 answerLabel.className='notes-task-answer-option';answers.type='checkbox';answers.checked=true;answerLabel.append(answers,doc.createTextNode('Include extra writable answer pages'));
 const note=doc.createElement('p');note.setAttribute('role','status');note.setAttribute('aria-live','polite');host.append(legend,label,hint,list,writingLabel,answerLabel,note);form.querySelector('.detail-actions').before(host);
 let selected=[],revision=0;const cache=new Map(),comments=new Map();
 function updateOptions(){writingLabel.hidden=answerLabel.hidden=!selected.length;answers.disabled=!writing.checked;}
 function render(){
  list.replaceChildren();
  for(const file of selected){
   const item=doc.createElement('li'),name=doc.createElement('span'),remove=doc.createElement('button');item.className='notes-task-file';name.textContent=file.name;remove.type='button';remove.className='button light small';remove.textContent='Remove';remove.setAttribute('aria-label','Remove '+file.name);
   remove.onclick=()=>{cache.delete(file);comments.delete(file);selected.splice(selected.indexOf(file),1);revision++;render();onChange();};
   const commentLabel=doc.createElement('label'),comment=doc.createElement('textarea');commentLabel.className='notes-task-comment';commentLabel.textContent='Answers / comments';comment.rows=3;comment.maxLength=6000;comment.value=comments.get(file)||'';comment.placeholder='Write answers, explanations or feedback for this worksheet…';comment.setAttribute('aria-label','Answers or comments for '+file.name);
   comment.addEventListener('input',()=>{comments.set(file,comment.value);revision++;onChange();});commentLabel.append(comment);item.append(name,remove,commentLabel);list.append(item);
  }
  updateOptions();
 }
 input.onchange=()=>{try{selected=validateTaskFiles([...selected,...input.files]);revision++;note.textContent='';render();onChange();}catch(error){note.textContent=error.message;}input.value='';};
 writing.onchange=()=>{revision++;updateOptions();onChange();};answers.onchange=()=>{revision++;onChange();};render();
 return {
  count:()=>selected.length,
  signature:()=>JSON.stringify([revision,writing.checked,answers.checked,selected.map(f=>[f.name,f.size,f.lastModified,comments.get(f)||''])]),
  async read(){return Promise.all(selected.map(async file=>{if(!cache.has(file))cache.set(file,file.arrayBuffer().catch(error=>{cache.delete(file);throw error;}));return {name:file.name,type:taskFileType(file),bytes:new Uint8Array(await cache.get(file)),comments:comments.get(file)||''};}));},
  writingSpace:()=>writing.checked,answers:()=>writing.checked&&answers.checked,
  reset(){selected=[];revision++;cache.clear();comments.clear();input.value='';writing.checked=answers.checked=true;note.textContent='';render();onChange();},
  setBusy(value){host.disabled=value;}
 };
}
