const countable=session=>session.reminderStatus!=='cancelled'&&session.status!=='cancelled'&&!['Assessment','Trial session','Free session'].includes(session.program);
const sum=(entries,field)=>entries.reduce((total,entry)=>total+entry[field],0);

export function financeRoundStatus(ledger,sessions,day){
 const rounds=[...ledger.rounds].sort((a,b)=>a.startDate.localeCompare(b.startDate));
 return rounds.map((round,index)=>{
  const next=rounds.slice(index+1).find(other=>other.clientId===round.clientId);
  const classes=sessions.filter(item=>item.clientId===round.clientId&&countable(item)&&item.date>=round.startDate&&(!next||item.date<next.startDate));
  const first=classes.map(item=>item.date).sort()[0];
  const paid=sum(ledger.payments.filter(item=>item.roundId===round.id&&item.date<=day),'cents');
  const completed=classes.filter(item=>{
   if(item.date<day)return true;
   const start=Date.parse(item.startsAt);
   return Number.isFinite(start)&&start+(Number(item.duration)||60)*60000<=Date.now();
  }).length;
  return {...round,paid,completed,due:round.dueDate||first||'',balance:Math.max(0,round.targetCents-paid)};
 });
}

export function financePeriod(ledger,rounds,month,day,expenses=[]){
 const cutoff=month>day.slice(0,7)?day:month===day.slice(0,7)?day:month+'-31';
 const payments=ledger.payments.filter(payment=>payment.date<=cutoff);
 const monthly=payments.filter(payment=>payment.date.startsWith(month));
 const byId=new Map(rounds.map(round=>[round.id,round]));
 const received=sum(monthly,'cents');
 const monthExpenses=sum(expenses.filter(item=>item.date?.startsWith(month)&&item.date<=cutoff),'cents');
 return {
  received, expenses:monthExpenses, net:received-monthExpenses,
  clientsPaid:new Set(monthly.map(payment=>byId.get(payment.roundId)?.clientId).filter(Boolean)).size,
  ytd:sum(payments.filter(payment=>payment.date.startsWith(month.slice(0,4))),'cents'),
  expected:rounds.filter(round=>round.due.startsWith(month)).reduce((total,round)=>{
   const paid=sum(payments.filter(payment=>payment.roundId===round.id),'cents');
   return total+Math.max(0,round.targetCents-paid);
  },0)
 };
}
