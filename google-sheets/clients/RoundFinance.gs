// Private round and payment history for the existing Clients workbook.
function sbRoundFinanceRoute(data, connection, lock) {
  const action = data.action;
  if (!['listRoundFinance', 'saveFinanceRound', 'recordRoundPayment', 'updateFinanceRoundDue'].includes(action)) return null;
  lock.waitLock(20000);
  try {
    const book = connection.book;
    let sheet = book.getSheetByName('Round finance');
    const headers = ['Type', 'Record ID', 'Record JSON'];
    if (sheet && JSON.stringify(sheet.getRange(1, 1, 1, 3).getDisplayValues()[0]) !== JSON.stringify(headers)) {
      throw Error('Check the Round finance sheet headers.');
    }
    const rows = sheet && sheet.getLastRow() > 1
      ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 3).getValues()
      : [];
    const rounds = [], payments = [];
    for (const [type, , encoded] of rows) {
      if (type === 'round') rounds.push(JSON.parse(String(encoded)));
      if (type === 'payment') payments.push(JSON.parse(String(encoded)));
      if (type === 'due') {
        const entry = JSON.parse(String(encoded));
        const round = rounds.find(item => item.id === entry.roundId);
        if (round) round.dueDate = entry.dueDate;
      }
    }
    if (action === 'listRoundFinance') return response({ok:true, rounds, payments});
    const id = String(data.id || '');
    if (!/^[a-zA-Z0-9-]{16,100}$/.test(id)) throw Error('Missing finance request ID.');
    const roundAction = action === 'saveFinanceRound';
    const dueAction = action === 'updateFinanceRoundDue';
    const type = dueAction ? 'due' : roundAction ? 'round' : 'payment';
    const isDate = value => {
      if (typeof value !== 'string' || !/^20\d{2}-\d{2}-\d{2}$/.test(value)) return false;
      const date = new Date(value + 'T12:00:00Z');
      return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === value;
    };
    const isMoney = cents => Number.isSafeInteger(cents) && cents > 0 && cents <= 10000000000;
    const round = roundAction
      ? {id,clientId:String(data.clientId || ''),startDate:data.startDate,dueDate:data.dueDate || '',targetCents:data.targetCents,sessionTarget:data.sessionTarget}
      : rounds.find(item => item.id === data.roundId);
    if (!round) throw Error('Choose an existing round.');
    const payment = roundAction || dueAction ? null : {id,roundId:round.id,date:data.date,cents:data.cents};
    const record = dueAction ? {id,roundId:round.id,dueDate:data.dueDate || ''} : payment || round;
    const old = rows.find(row => String(row[1]) === id);
    if (old) {
      if (old[0] !== type || old[2] !== JSON.stringify(record)) throw Error('This finance request has different details.');
      return response({ok:true, rounds, payments});
    }
    if (dueAction) {
      if (round.dueDate !== data.expectedDueDate) throw Error('The due date changed. Refresh finance and try again.');
      if (record.dueDate && !isDate(record.dueDate)) throw Error('Choose a valid payment due date.');
      round.dueDate = record.dueDate;
    } else if (roundAction) {
      const clients = connection.sheet;
      const ids = clients.getLastRow() > 1 ? clients.getRange(2, 1, clients.getLastRow() - 1, 1).getDisplayValues().flat() : [];
      if (!ids.includes(round.clientId)) throw Error('Choose an existing client.');
      if (!isDate(round.startDate) || (round.dueDate && !isDate(round.dueDate)) || !isMoney(round.targetCents) ||
          !Number.isInteger(round.sessionTarget) || round.sessionTarget < 1 || round.sessionTarget > 100) throw Error('Check the round dates, target and number of sessions.');
      if (rounds.some(item => item.clientId === round.clientId && item.startDate === round.startDate)) throw Error('A round already exists for this client on that start date.');
      rounds.push(round);
    } else {
      const today = Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd');
      if (!isDate(payment.date) || payment.date > today || !isMoney(payment.cents)) throw Error('Enter the amount and the actual date received.');
      const alreadyPaid = payments.filter(item => item.roundId === round.id).reduce((total, item) => total + item.cents, 0);
      if (payment.cents > round.targetCents - alreadyPaid) throw Error('The payment exceeds the remaining balance for this round. Refresh and check the amount.');
      payments.push(payment);
    }
    if (!sheet) {
      sheet = book.insertSheet('Round finance');
      sheet.appendRow(headers);
      sheet.setFrozenRows(1);
    }
    sheet.appendRow([type, id, JSON.stringify(record)]);
    SpreadsheetApp.flush();
    return response({ok:true, rounds, payments});
  } finally {
    lock.releaseLock();
  }
}
