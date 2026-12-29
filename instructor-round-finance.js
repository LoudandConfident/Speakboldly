import {clientSessionProgress,sessionProgressLabel} from './client-session-progress.js';
import {sheetLibraryRequest,clientSheetConnected} from './client-sheet.js?v=shared-sheet-connection-1';
import {beginActionProgress} from './action-progress.js';
import {showSubmissionSuccess} from './submission-success.js';
import {financeRoundStatus,financePeriod} from './round-finance.js?v=round-ledger-2';

const money=new Intl.NumberFormat('en-GB',{style:'currency',currency:'EGP',minimumFractionDigits:0,maximumFractionDigits:2});
const dateLabel=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const format=cents=>money.format(cents/100);
const date=value=>value?dateLabel.format(new Date(value+'T12:00Z')):'Date to be confirmed';

export function initializeRoundFinance(doc,{isUnlocked,getClients,getSessions,getExpenses,getLegacyPayments,today,onChanged}){
 const win=doc.defaultView;
 const el=(tag,text,cls)=>{const node=doc.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node;};
 const button=(text,fn)=>{const node=el('button',text,'button light small');node.type='button';node.onclick=fn;return node;};
 const panel=el('section',null,'instructor-dashboard-card sb-round-finance');
 const month=el('input');month.type='month';month.setAttribute('aria-label','Revenue month');
 const start=button('Add a round',()=>openForm('round'));
 const record=button('Record a payment',()=>openForm('payment'));
 const toolbar=el('div',null,'sb-round-finance-tools');toolbar.append(month,start,record);
 const totals=el('dl',null,'sb-round-finance-totals'), rows=el('ul',null,'sb-round-finance-list');
 const nextHeading=el('h4','Coming next'),upcoming=el('ul',null,'sb-round-finance-list');
 const note=el('p'),status=el('p');status.setAttribute('role','status');
 const dialog=el('dialog',null,'action-popup sb-round-finance-dialog');dialog.setAttribute('aria-label','Round finance');
 const tip=el('div',null,'sb-round-finance-tip');tip.hidden=true;tip.id='sb-round-finance-tip';tip.setAttribute('role','tooltip');
 const retry=button('Refresh finance',()=>open());
 let ledger=null,generation=0,pending=null,ledgerUnavailable=false;
 panel.append(el('h3','Revenue and rounds'),toolbar,note,totals,rows,nextHeading,upcoming,status,retry,dialog);
 doc.body.append(tip);
 const validate=result=>{
  if(!Array.isArray(result.rounds)||!Array.isArray(result.payments))throw Error('The Apps Script did not return the finance ledger.');
  return result;
 };
 const snapshots=()=>financeRoundStatus(ledger,getSessions(),today());
 function render(){
  start.disabled=!ledger||!getClients().length;
  record.disabled=!ledger?.rounds.length;
  month.disabled=!isUnlocked();
  if(!isUnlocked()){totals.replaceChildren();rows.replaceChildren();upcoming.replaceChildren();nextHeading.hidden=true;return;}
  const selected=month.value||today().slice(0,7);
  const rounds=ledger?snapshots():[], name=id=>getClients().find(item=>item.id===id)?.name||'Archived client';
  const period=financePeriod(ledger||{payments:getLegacyPayments()},rounds,selected,today(),getExpenses());
  const labels=[
   [ledger?'Received':'Payment changes · this browser',format(period.received)],
   ['Clients who paid',ledger?String(period.clientsPaid):'—'],
   ['Still due this month',ledger?format(period.expected):'—'],
   ['Year to date',format(period.ytd)],['Expenses · this browser',format(period.expenses)],['Net · this browser',format(period.net)]
  ];
  totals.replaceChildren(...labels.flatMap(([label,value])=>{
   const card=el('div');card.append(el('dt',label),el('dd',value));return [card];
  }));
  const byStart=(a,b)=>a.startDate.localeCompare(b.startDate);
  const ordered=[...rounds].sort(byStart);
  const visible=ordered.filter(round=>round.startDate.slice(0,7)===selected||round.due.slice(0,7)===selected||round.balance>0&&round.startDate<=today());
  rows.replaceChildren(...visible.map(round=>{
   const row=el('li'),label=el('strong',name(round.clientId)),info=el('span',format(round.paid)+' of '+format(round.targetCents)+' · '+round.completed+'/'+round.sessionTarget+' sessions'),
   balance=el('span',(round.balance?format(round.balance)+' left':'Balance EGP 0')+' · '+date(round.due));
   const range=date(round.startDate)+(round.endDate?' – '+date(round.endDate):(round.startDate>today()?' · Scheduled':' · In progress'));
   const elapsed=round.elapsedDays===null?'':(' · '+round.elapsedDays+' '+(round.elapsedDays===1?'day':'days'));
   const receivedThisMonth=ledger.payments.filter(item=>item.roundId===round.id&&item.date.startsWith(selected)).reduce((sum,item)=>sum+item.cents,0);
   row.append(label,el('small',range+elapsed),info,el('small',format(receivedThisMonth)+' received this month'),balance,button('Set due date',()=>openForm('due',round)));
   return row;
  }));
  const upcomingRounds=rounds.filter(round=>round.balance&&round.due.slice(0,7)>selected)
   .sort((a,b)=>a.due.localeCompare(b.due)).slice(0,5);
  nextHeading.hidden=!upcomingRounds.length;
  upcoming.replaceChildren(...upcomingRounds.map(round=>el('li',name(round.clientId)+' · '+format(round.balance)+' expected '+date(round.due))));
  note.textContent=!ledger?'Existing dated payment changes from this browser. Some earlier payments may be missing.':ledger.rounds.length?'Revenue is based on payments recorded with their actual dates.':'Add a client round, then record its first dated payment. Older client totals can be kept separately.';
 }
 async function open(){
  if(!isUnlocked()||pending)return;
  month.value ||= today().slice(0,7);
  render();
  if(!clientSheetConnected())return;
  const epoch=generation;
  pending=sheetLibraryRequest('listRoundFinance');
  try{
   const result=await pending;
   if(epoch!==generation||!isUnlocked())return;
   ledger=validate(result);ledgerUnavailable=false;status.textContent='';render();onChanged();
  }catch(error){
   if(epoch!==generation)return;
   ledgerUnavailable=true;
   status.textContent=/invalid action|unknown action/i.test(error.message)
    ?'The shared calculator is ready on the website. Activate Round Finance in the Clients Apps Script to start recording dated payments.'
    :error.message;
  }finally{if(epoch===generation)pending=null;}
 }
 function openForm(mode,selectedRound){
  if(!ledger||!isUnlocked())return;
  const form=el('form'),feedback=el('p');feedback.setAttribute('role','status');
  const roundOptions=mode==='payment'?snapshots().filter(item=>item.balance>0):[];
  const make=(label,name,kind,options=[])=>{
   const parent=el('label',label);
   const input=el(options.length?'select':'input');input.name=name;
   if(options.length)for(const [key,value] of options)input.append(new win.Option(value,key));
   else input.type=kind;
   input.required=name!=='dueDate';parent.append(input);form.append(parent);return input;
  };
  const value=(form,name)=>form.elements[name].value;
  const cents=input=>Math.round(Number(input)*100);
  const number=(label,name,step)=>{const input=make(label,name,'number');input.step=step;input.min=step;return input;};
  if(mode==='round'){
   make('Client','clientId','text',getClients().filter(item=>item.active!==false).map(item=>[item.id,item.name]));
   make('Round start date','startDate','date').value=today();
   make('Payment due date (optional)','dueDate','date');
   number('Round target (EGP)','target','0.01');
   number('Number of sessions','sessions','1').value='12';
  }else if(mode==='payment'){
   if(!roundOptions.length)return;
   make('Client and round','roundId','text',roundOptions.map(item=>[item.id,(getClients().find(client=>client.id===item.clientId)?.name||'Archived client')+' · '+date(item.startDate)]));
   const received=make('Date received','date','date');received.max=today();received.value=today();
   number('Amount received (EGP)','amount','0.01');
  }else make('Payment due date (optional)','dueDate','date').value=selectedRound.dueDate;
  const submit=el('button','Save','button');submit.type='submit';
  const actions=el('div',null,'detail-actions');actions.append(button('Cancel',()=>dialog.close()),submit);
  form.append(actions,feedback);
  const heading={round:'Add a client round',payment:'Record a dated payment',due:'Set the next payment date'}[mode];
  dialog.replaceChildren(el('h2',heading),form);dialog.showModal();
  let previous='',id='';
  form.onsubmit=async event=>{
   event.preventDefault();if(submit.disabled||!isUnlocked()||!form.reportValidity())return;
   const values=mode==='round'
     ?{clientId:value(form,'clientId'),startDate:value(form,'startDate'),dueDate:value(form,'dueDate'),targetCents:cents(value(form,'target')),sessionTarget:Number(value(form,'sessions'))}
     :mode==='payment'?{roundId:value(form,'roundId'),date:value(form,'date'),cents:cents(value(form,'amount'))}
     :{roundId:selectedRound.id,dueDate:value(form,'dueDate'),expectedDueDate:selectedRound.dueDate};
   const identity=JSON.stringify(values);
   if(identity!==previous){previous=identity;id=win.crypto.randomUUID();}
   const epoch=generation;
   submit.disabled=true;feedback.textContent='';
   const finish=beginActionProgress(doc,'Saving the finance entry…');
   try{
    const result=await sheetLibraryRequest({round:'saveFinanceRound',payment:'recordRoundPayment',due:'updateFinanceRoundDue'}[mode],{id,...values});
    if(epoch!==generation||!isUnlocked())return;
    ledger=validate(result);finish();dialog.close();render();onChanged();
    showSubmissionSuccess(doc,{message:mode==='payment'?'Payment recorded':mode==='due'?'Payment date updated':'Round added',isCurrent:isUnlocked});
   }catch(error){if(epoch===generation)feedback.textContent=error.message;}
   finally{finish();submit.disabled=false;}
  };
 }
 month.onchange=render;
 function paymentInfo(next,roundCount){
  if(!ledger)return pending?'Loading payment schedule…':ledgerUnavailable?'Payment schedule unavailable · check Revenue and rounds':'No payment schedule loaded';
  if(!roundCount)return 'No payment schedule recorded · add a round in Daily overview';
  if(!next)return 'Recorded rounds paid in full';
  if(!next.due)return format(next.balance)+' outstanding · set a due date in Daily overview';
  return format(next.balance)+(next.dueDate?' due ':' expected around ')+date(next.due);
 }
 function bindAppointment(button,item){
  const show=()=>{
   if(!isUnlocked())return;
   const clientRounds=ledger?snapshots().filter(round=>round.clientId===item.clientId):[];
   const next=clientRounds.filter(round=>round.balance>0).sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'))[0];
   tip.replaceChildren(el('strong',item.clientName+' · '+(item.program==='Free session'?'Free session':'Session '+item.number)),
    el('span',paymentInfo(next,clientRounds.length)));
   const progress=clientSessionProgress(getClients().find(client=>client.id===item.clientId),getSessions(),{today:today()});
   if(progress)tip.append(el('span',sessionProgressLabel(progress)+(progress.due?' · renewal reminder due':'')));
   tip.hidden=false;
   const box=button.getBoundingClientRect();
   tip.style.left=Math.max(8,Math.min(box.left,win.innerWidth-tip.offsetWidth-8))+'px';
   tip.style.top=(box.top>tip.offsetHeight+12?box.top-tip.offsetHeight-7:box.bottom+7)+'px';
  };
  button.setAttribute('aria-describedby',tip.id);
  button.addEventListener('focus',show);
  button.addEventListener('blur',()=>{tip.hidden=true;});
  button.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse')show();});
  button.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse')tip.hidden=true;});
  button.addEventListener('click',show);
 }
 doc.addEventListener('keydown',event=>{if(event.key==='Escape')tip.hidden=true;});
 doc.addEventListener('pointerdown',event=>{if(!event.target.closest('.sb-round-appointment'))tip.hidden=true;});
 win.addEventListener('scroll',()=>{tip.hidden=true;},{passive:true});
 return {panel,open,render,bindAppointment,lock(){
  generation++;pending=null;ledger=null;ledgerUnavailable=false;month.value='';status.textContent='';note.textContent='';tip.hidden=true;if(dialog.open)dialog.close();render();
 }};
}
