export const SESSION_NOTES_EVENT = 'calendar-session-notes-sent';
const prefix = 'speak-boldly-session-notes-sent:';

export function sessionNotesRequestId(sessionId) {
 return /^[A-Za-z0-9-]{1,94}$/.test(sessionId || '') ? 'notes-' + sessionId : '';
}

function deliveryKey(clientId, sessionId) {
 return prefix + JSON.stringify([clientId, sessionId]);
}

export function sessionNotesSent(win, item) {
 if (item.notesSent === true) return true;
 if (!item.id) return false;
 try { return win.localStorage.getItem(deliveryKey(item.clientId, item.id)) === '1'; }
 catch { return false; }
}

export function rememberSessionNotesSent(win, clientId, sessionId) {
 if (!sessionId) return;
 try { win.localStorage.setItem(deliveryKey(clientId, sessionId), '1'); } catch {}
 win.document.dispatchEvent(new win.CustomEvent(SESSION_NOTES_EVENT, {detail:{clientId, sessionId}}));
}

export function isSessionNotesStorageEvent(event) {
 return event.key?.startsWith(prefix);
}
