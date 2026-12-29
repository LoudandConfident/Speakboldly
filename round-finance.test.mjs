import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {financeRoundStatus,financePeriod} from './round-finance.js';

const rounds=[{id:'nov',clientId:'one',startDate:'2026-11-15',dueDate:'2026-11-15',targetCents:400000,sessionTarget:12},{id:'dec',clientId:'one',startDate:'2026-12-15',dueDate:'',targetCents:400000,sessionTarget:12}];
const payments=[{roundId:'nov',date:'2026-11-15',cents:400000},{roundId:'dec',date:'2026-12-15',cents:100000},{roundId:'dec',date:'2027-01-01',cents:300000}];

test('rounds keep separate balances while revenue follows the actual payment dates',()=>{
 const ledger={rounds,payments};
 const sessions=[{clientId:'one',date:'2026-12-15',program:'General English'},{clientId:'one',date:'2026-12-17',program:'Free session'}];
 const status=financeRoundStatus(ledger,sessions,'2026-12-19');
 assert.equal(status[0].balance,0);
 assert.equal(status[1].due,'2026-12-15');
 assert.equal(status[1].completed,1);
 assert.equal(status[1].balance,300000);
 assert.deepEqual(financePeriod(ledger,status,'2026-12','2027-01-08',[{date:'2026-12-01',cents:5000}]),
  {received:100000,expenses:5000,net:95000,clientsPaid:1,ytd:500000,expected:300000});
 assert.equal(financePeriod(ledger,status,'2027-01','2027-01-08').received,300000);
});

test('the Apps Script records equal retries once and applies due-date changes under the lock',()=>{
 const rows=[];
 const range=()=>({getDisplayValues:()=>rows.slice(0,1),getValues:()=>rows.slice(1)});
 const sheet={getLastRow:()=>rows.length,getRange:range,appendRow:row=>rows.push(row),setFrozenRows(){}};
 const book={getSheetByName:()=>rows.length?sheet:null,insertSheet:()=>sheet};
 const clients={getLastRow:()=>2,getRange:()=>({getDisplayValues:()=>[['one']]})};
 let held=false;
 const lock={waitLock(){assert(!held);held=true;},releaseLock(){assert(held);held=false;}};
 const ctx=vm.createContext({response:x=>x,Utilities:{formatDate:()=>'2026-12-29'},SpreadsheetApp:{flush(){assert(held);}}});
 vm.runInContext(readFileSync(new URL('./google-sheets/clients/RoundFinance.gs',import.meta.url),'utf8'),ctx);
 const send=data=>ctx.sbRoundFinanceRoute(data,{book,sheet:clients},lock);
 assert.equal(send({action:'other'}),null);
 assert.equal(send({action:'listRoundFinance'}).rounds.length,0);
 assert.equal(rows.length,0);
 const round={action:'saveFinanceRound',id:'round-identity-001',clientId:'one',startDate:'2026-12-15',dueDate:'',targetCents:400000,sessionTarget:12};
 send(round);
 const payment={action:'recordRoundPayment',id:'payment-id-0000001',roundId:round.id,date:'2026-12-15',cents:150000};
 send(payment);
 assert.equal(send(payment).payments.length,1);
 assert.throws(()=>send({...payment,id:'payment-id-0000002',cents:300000}),/exceeds/);
 assert.throws(()=>send({...payment,id:'payment-id-0000002',date:'2026-12-31'}),/actual date/);
 send({action:'updateFinanceRoundDue',id:'finance-date-0001',roundId:round.id,expectedDueDate:'',dueDate:'2027-01-15'});
 assert.equal(send({action:'listRoundFinance'}).rounds[0].dueDate,'2027-01-15');
 assert.throws(()=>send({action:'updateFinanceRoundDue',id:'finance-date-0002',roundId:round.id,expectedDueDate:'',dueDate:'2027-01-17'}),/changed/);
 assert(!held);
});
