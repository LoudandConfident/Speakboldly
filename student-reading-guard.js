// Keep website save and print actions scoped to the student reading surface.
export function protectStudentReading(doc,root,{signal,active=()=>true,documentShortcuts=false}={}){
 const options={capture:true,signal};
 root.dataset.studentReadOnly='';
 signal?.addEventListener('abort',()=>delete root.dataset.studentReadOnly,{once:true});
 const shortcuts=documentShortcuts?doc:root;
 shortcuts.addEventListener('keydown',event=>{
  if(!active()||!(event.ctrlKey||event.metaKey)||event.altKey)return;
  if(['s','p'].includes(event.key.toLowerCase()))event.preventDefault();
 },options);
 root.addEventListener('contextmenu',event=>{
  if(active()&&!event.target.closest?.('input,textarea,select,[contenteditable]'))event.preventDefault();
 },options);
 root.addEventListener('dragstart',event=>{
  if(active()&&event.target.closest?.('img,canvas,video,a'))event.preventDefault();
 },options);
 const id='student-read-only-print';
 if(!doc.getElementById(id)){
  const print=doc.createElement('style');
  print.id=id;
  print.textContent='@media print{[data-student-read-only]{display:none!important}}';
  doc.head.append(print);
 }
}
