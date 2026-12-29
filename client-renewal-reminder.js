import {beginActionProgress} from './action-progress.js';

export function initializeClientRenewalReminder(doc,{send,isCurrent}) {
  const dialog=doc.createElement('dialog');
  dialog.className='action-popup';
  dialog.setAttribute('aria-labelledby','client-renewal-heading');
  dialog.innerHTML=`
    <button type="button" class="popup-close" aria-label="Close renewal reminder">×</button>
    <h2 id="client-renewal-heading">Renewal reminder</h2>
    <p data-recipient></p>
    <form>
      <label>Message<textarea rows="5" maxlength="1800" required></textarea></label>
      <div class="detail-actions">
        <button class="button" type="submit">Send to email</button>
        <button class="button light" type="button" data-whatsapp>Send to WhatsApp</button>
      </div>
      <div data-whatsapp-number hidden>
        <label>Client’s WhatsApp number, including country code<input type="tel" autocomplete="off" placeholder="+20"></label>
        <button class="button light" type="button" data-whatsapp-open>Open WhatsApp draft</button>
      </div>
      <p role="status"></p>
    </form>`;
  doc.body.append(dialog);
  const form=dialog.querySelector('form'), message=form.querySelector('textarea');
  const submit=form.querySelector('[type=submit]'), whatsapp=form.querySelector('[data-whatsapp]');
  const phoneBlock=form.querySelector('[data-whatsapp-number]'), phone=phoneBlock.querySelector('input');
  const status=form.querySelector('[role=status]');
  let client=null, requestId='', previousMessage='';
  dialog.querySelector('.popup-close').onclick=()=>dialog.close();
  dialog.addEventListener('cancel',event=>{if(submit.disabled)event.preventDefault();});
  whatsapp.onclick=()=>{
    phoneBlock.hidden=!phoneBlock.hidden;
    whatsapp.setAttribute('aria-expanded',String(!phoneBlock.hidden));
    if(!phoneBlock.hidden)phone.focus();
  };
  phoneBlock.querySelector('button').onclick=()=>{
    if(!client||!isCurrent(client.id))return;
    const number=phone.value.trim().replace(/[ ().-]/g,'');
    const text=message.value.trim();
    if(!/^\+[1-9]\d{7,14}$/.test(number)||!text){
      status.textContent='Enter a message and a WhatsApp number with its international country code.';return;
    }
    const url='https://wa.me/'+number.slice(1)+'?text='+encodeURIComponent(text);
    doc.defaultView.open(url,'_blank','noopener,noreferrer');
    status.textContent='Press Send in WhatsApp using the Speak Boldly account.';
  };
  form.onsubmit=async event=>{
    event.preventDefault();
    const target=client,text=message.value.trim();
    if(!target||!isCurrent(target.id)||submit.disabled)return;
    if(!text){status.textContent='Enter a message first.';return;}
    if(text!==previousMessage){requestId=doc.defaultView.crypto.randomUUID();previousMessage=text;}
    submit.disabled=true;whatsapp.disabled=true;status.textContent='';
    dialog.querySelector('.popup-close').disabled=true;
    const finish=beginActionProgress(doc,'Sending the renewal reminder…');
    try {
      const result=await send({clientId:target.id,kind:'renewalReminder',requestId,message:text,expectedRecipient:target.email});
      if(!isCurrent(target.id))return;
      status.textContent=result.status==='sent'?'Renewal reminder sent to '+target.email+'.':'Delivery is unconfirmed. Check EmailLog before retrying.';
    } catch(error) {
      if(isCurrent(target.id))status.textContent=/Invalid email request|Invalid action|Unknown action/i.test(error.message)
        ?'Deploy the Clients Apps Script update to send renewal emails. WhatsApp drafts are available.' : error.message;
    } finally {
      finish();submit.disabled=false;whatsapp.disabled=false;dialog.querySelector('.popup-close').disabled=false;
    }
  };
  return {
    open(target){
      client=target;requestId='';previousMessage='';status.textContent='';
      dialog.querySelector('[data-recipient]').textContent='To '+target.name+' · '+target.email;
      message.value='Hi '+target.name.trim().split(/\s+/)[0]+',\n\nWould you like to plan your next round of English lessons? Let me know what works for you.\n\nMira · Speak Boldly';
      phone.value='';phoneBlock.hidden=true;whatsapp.setAttribute('aria-expanded','false');
      dialog.showModal();
    }
  };
}
