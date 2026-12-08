// Keep in-section pages in browser history without changing their shared URL.
export function createLearningStepHistory(doc, panel, initialStep, render) {
 const win=doc.defaultView, root=doc.querySelector('[data-portal-panel="'+panel+'"]');
 const isCurrent=()=>root&&!root.closest('[hidden]')&&win.location.hash==='#students-portal/student/'+panel;
 const current=()=>{
  const entry=win.history.state?.learningStep;
  return entry?.panel===panel?entry.step:initialStep;
 };
 function visit(step) {
  if(isCurrent()&&current()!==step){
   win.history.pushState({...win.history.state,learningStep:{panel,step}},'');
  }
  return render(step);
 }
 function back() {
  if(!isCurrent()||current()===initialStep)return false;
  win.history.back();
  return true;
 }
 win.addEventListener('popstate',()=>{if(isCurrent())render(current());});
 return {current,visit,back};
}
