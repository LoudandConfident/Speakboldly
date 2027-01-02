export function createDashboardNotifications(doc,scope,render){
 if(!doc.querySelector('[data-dashboard-notifications-style]')){
  const style=doc.createElement('link');
  style.rel='stylesheet';
  style.href=new URL('./dashboard-notifications.css',import.meta.url).href;
  style.dataset.dashboardNotificationsStyle='';
  doc.head.append(style);
 }
 const dialog=doc.createElement('dialog');
 dialog.className='action-popup dashboard-notifications-dialog';
 const title=doc.createElement('h2');
 title.id='dashboard-notifications-'+scope;
 title.textContent='Notifications';
 dialog.setAttribute('aria-labelledby',title.id);
 const content=doc.createElement('div');
 const close=doc.createElement('button');
 close.type='button';close.className='popup-close';close.setAttribute('aria-label','Close notifications');close.textContent='×';
 close.onclick=()=>dialog.close();
 dialog.append(close,title,content);
 doc.body.append(dialog);

 const button=doc.createElement('button');
 button.type='button';button.className='button light small dashboard-notifications-button';
 button.textContent='Notifications';
 button.setAttribute('aria-haspopup','dialog');
 button.setAttribute('aria-expanded','false');
 button.onclick=()=>{if(dialog.open)return;dialog.showModal();render(content);button.setAttribute('aria-expanded','true');};
 dialog.addEventListener('close',()=>{
  button.setAttribute('aria-expanded','false');
  content.replaceChildren();
 });
 return {
  button,
  refresh(){if(dialog.open)render(content);},
  close(){if(dialog.open)dialog.close();}
 };
}
