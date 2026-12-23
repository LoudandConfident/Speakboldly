import assert from 'node:assert/strict';
import test from 'node:test';
import {rememberSessionNotesSent,sessionNotesRequestId,sessionNotesSent,SESSION_NOTES_EVENT} from './session-notes-delivery.js';

test('only the appointment whose notes were sent is dimmed after refresh',()=>{
 const records=new Map();
 const localStorage={getItem:key=>records.get(key),setItem:(key,value)=>records.set(key,value)};
 const events=[];
 const window={localStorage,CustomEvent,document:{dispatchEvent:event=>events.push(event)}};
 const first={id:'appointment-a',clientId:'client-1',number:1};
 const next={id:'appointment-b',clientId:'client-1',number:1};
 assert.equal(sessionNotesSent(window,first),false);
 rememberSessionNotesSent(window,first.clientId,first.id);
 assert.equal(sessionNotesSent({localStorage},first),true);
 assert.equal(sessionNotesSent({localStorage},next),false);
 assert.equal(sessionNotesSent({localStorage},{...first,clientId:'client-2'}),false);
 assert.equal(sessionNotesSent({}, {...next,notesSent:true}),true);
 assert.deepEqual([events[0].type,events[0].detail],[SESSION_NOTES_EVENT,{clientId:first.clientId,sessionId:first.id}]);
 assert.equal(sessionNotesRequestId(first.id),'notes-appointment-a');
 assert.equal(sessionNotesRequestId(''), '');
});
