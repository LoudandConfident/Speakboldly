const ledgerKey='speak-boldly-instructor-expenses-v2';
const previousTotalKey='speak-boldly-instructor-expenses-total-v1';
const limit=100000000000000;
const amountFormat=new Intl.NumberFormat('en',{maximumFractionDigits:2});

export function initializeInstructorExpenses(doc,card,value,isUnlocked,{today,onChange}){
 const win=doc.defaultView;
 const make=(tag,text)=>{const node=doc.createElement(tag);if(text)node.textContent=text;return node;};
 const button=(label,type='button')=>{const node=make('button',label);node.type=type;node.className='button light small';return node;};
 const label=(text,input)=>{const node=make('label',text);node.append(input);return node;};
 const form=make('form');form.className='instructor-expense-form';
 const title=make('input');title.type='text';title.maxLength=100;title.required=true;
 const amount=make('input');amount.type='number';amount.min='0.01';amount.step='0.01';amount.max=String(limit/100);amount.required=true;
 const date=make('input');date.type='date';date.required=true;
 const save=button('Add expense','submit'),cancel=button('Cancel edit');cancel.hidden=true;
 form.append(label('Expense title',title),label('Amount',amount),label('Date',date),save,cancel);
 const status=make('p');status.setAttribute('role','status');
 const list=make('ul');list.className='instructor-expense-list';
 card.append(make('p','Use the same currency as your client payments. Expenses are saved in this browser.'),form,status,list);
 let editing=null;

 function read(){
  const saved=win.localStorage.getItem(ledgerKey);
  if(saved!==null){
   const entries=JSON.parse(saved);
   if(!Array.isArray(entries)||entries.some(entry=>typeof entry?.id!=='string'||typeof entry.title!=='string'||!Number.isSafeInteger(entry.cents)||entry.cents<1||entry.cents>limit))throw Error('Saved expenses could not be read.');
   return entries;
  }
  const cents=Math.round(Number(win.localStorage.getItem(previousTotalKey))*100);
  return cents>0&&cents<=limit?[{id:'previous-total',title:'Previous expense total',cents}]:[];
 }
 function reset(){
  editing=null;form.reset();date.value=today();save.textContent='Add expense';cancel.hidden=true;
 }
 cancel.onclick=()=>{reset();title.focus();};
 function show(entries){
  onChange(entries);
  value.textContent=amountFormat.format(entries.reduce((total,entry)=>total+entry.cents,0)/100);
  list.replaceChildren(...entries.map(entry=>{
   const row=make('li'),name=make('span',entry.title+' · '+(entry.date||'Date missing')),number=make('strong',amountFormat.format(entry.cents/100)),edit=button('Edit'),remove=button('Remove');
   edit.setAttribute('aria-label','Edit '+entry.title);remove.setAttribute('aria-label','Remove '+entry.title);
   edit.onclick=()=>{
    if(!isUnlocked())return;
    editing=entry.id;title.value=entry.title;amount.value=String(entry.cents/100);date.value=entry.date||'';
    save.textContent='Save expense';cancel.hidden=false;title.focus();
   };
   remove.onclick=()=>{
    if(!isUnlocked())return;
    if(commit(entries=>entries.filter(item=>item.id!==entry.id),'Expense removed.')&&editing===entry.id)reset();
   };
   const actions=make('div');actions.append(edit,remove);
   row.append(name,number,actions);return row;
  }));
 }
 function commit(update,message){
  try{
   const entries=update(read());
   win.localStorage.setItem(ledgerKey,JSON.stringify(entries));
   show(entries);status.textContent=message;return true;
  }catch(error){status.textContent=error.message||'This browser could not save the expenses.';return false;}
 }
 form.onsubmit=event=>{
  event.preventDefault();
  date.max=today();
  if(!isUnlocked()||!form.reportValidity())return;
  const name=title.value.trim(),cents=Math.round(amount.valueAsNumber*100);
  if(!name){status.textContent='Enter an expense title.';title.focus();return;}
  if(!Number.isSafeInteger(cents)||cents<1||cents>limit)return;
  if(commit(entries=>{
   if(editing&&!entries.some(entry=>entry.id===editing))throw Error('This expense was removed in another tab.');
   const entry={id:editing||win.crypto.randomUUID(),title:name,cents,date:date.value};
   return editing?entries.map(item=>item.id===editing?entry:item):[...entries,entry];
  },editing?'Expense updated.':'Expense added.'))reset();
 };
 function open(){
  try{date.max=today();if(!editing&&!date.value)date.value=today();show(read());status.textContent='';}catch{status.textContent='This browser could not read your expenses.';}
 }
 win.addEventListener('storage',event=>{if(event.key===ledgerKey&&isUnlocked())open();});
 return {open,lock(){reset();list.replaceChildren();status.textContent='';value.textContent='—';}};
}
