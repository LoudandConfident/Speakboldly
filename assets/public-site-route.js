const view=document.body.dataset.publicSiteView,course=document.body.dataset.publicCourse,post=document.body.dataset.publicPost;
const initialHash='#'+view+(post?'/'+post:'');
// The shared address controller keeps every tab on its own preview URL.
if(course&&location.hash==='#courses'){
 const grid=document.querySelector('#course-grid');
 let observer;
 function openCourse(){if(location.hash!=='#courses'){observer?.disconnect();return true;}const button=grid?.querySelector('[data-course="'+course+'"]');if(!button)return false;button.click();observer?.disconnect();return true;}
 if(!openCourse()&&grid){observer=new MutationObserver(openCourse);observer.observe(grid,{childList:true,subtree:true});window.addEventListener('pagehide',()=>observer.disconnect(),{once:true});}
}

// Open the existing Learning Hub controls, preserving their normal access checks.
if(view==='students-portal'&&(location.pathname==='/learn/'||performance.getEntriesByType('navigation')[0]?.type!=='reload')){
 let clientOpened=false,panelOpened=false;
 const panel=document.body.dataset.publicPanel;
 const observer=new MutationObserver(openHub);
 function openHub(){
  const hubRoute=/^#students-portal\/(?:student(?:\/[^#]+)?|calendar)$/.test(location.hash);
  const hubLanding=location.hash==='#students-portal'&&location.pathname.startsWith('/learn/');
  if(!hubRoute&&!hubLanding){observer.disconnect();return;}
  const client=document.querySelector('[data-portal-area="client"]');
  if(!clientOpened&&client&&!client.disabled){clientOpened=true;if(document.querySelector('#client-portal')?.hidden)client.click();}
  if(!clientOpened)return;
  if(!panel){observer.disconnect();return;}
  if(!['#students-portal','#students-portal/student'].includes(location.hash)){observer.disconnect();return;}
  const button=document.querySelector('[data-portal-tab="'+panel+'"]');
  if(!panelOpened&&button&&!button.disabled&&button.getClientRects().length){panelOpened=true;button.click();observer.disconnect();}
 }
 observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','disabled']});openHub();
 window.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
}
