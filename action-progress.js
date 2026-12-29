const active = new WeakMap();
const prompts = [
  'What made you smile today?',
  'How would you ask for more time?',
  'How would you start a conversation?',
  'What’s one thing you can explain in English?'
];

function makeOverlay(doc) {
  const dialog = doc.createElement('dialog');
  dialog.className = 'sb-action-progress';
  dialog.setAttribute('aria-labelledby', 'sb-action-progress-title');
  dialog.addEventListener('cancel', event => event.preventDefault());
  const heading = doc.createElement('p');
  heading.id = 'sb-action-progress-title';
  heading.setAttribute('role', 'status');
  heading.tabIndex = -1;
  const bar = doc.createElement('div');
  bar.className = 'sb-action-progress-bar';
  bar.setAttribute('aria-hidden', 'true');
  const questions = doc.createElement('div');
  questions.className = 'sb-action-progress-questions';
  questions.setAttribute('aria-hidden', 'true');
  for (const prompt of prompts) {
    const bubble = doc.createElement('span');
    bubble.textContent = prompt;
    questions.append(bubble);
  }
  dialog.append(questions, heading, bar);
  return {dialog, heading, jobs: new Map(), timer: null};
}

export function beginActionProgress(doc, message) {
  const win = doc.defaultView;
  if (!doc.body || !win?.HTMLDialogElement) return () => {};
  let state = active.get(doc);
  if (!state) {
    state = makeOverlay(doc);
    active.set(doc, state);
  }
  const token = Symbol();
  state.jobs.set(token, message);
  state.heading.textContent = message;
  if (!state.dialog.open && state.timer === null) {
    state.timer = win.setTimeout(() => {
      state.timer = null;
      doc.body.append(state.dialog);
      state.dialog.showModal();
      state.heading.focus({preventScroll:true});
    }, 180);
  }
  return () => {
    if (!state.jobs.delete(token)) return;
    if (state.jobs.size) {
      state.heading.textContent = [...state.jobs.values()].at(-1);
      return;
    }
    win.clearTimeout(state.timer);
    if (state.dialog.open) state.dialog.close();
    state.dialog.remove();
    active.delete(doc);
  };
}
