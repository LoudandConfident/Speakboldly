const active = new WeakMap();
const prompts = [
  'What made you smile today?',
  'How would you ask for more time?',
  'What’s another way to say “very good”?',
  'Describe your day in three words.',
  'How would you start a conversation?',
  'What’s one thing you can explain in English?',
  'How would you politely disagree?',
  'What’s a phrase you used this week?',
  'How would you ask for directions?',
  'Describe your favourite place.',
  'How would you introduce a friend?',
  'What would you say if you missed a word?',
  'How would you end a phone call politely?',
  'What’s a better word for “nice”?',
  'How would you ask a follow-up question?',
  'Can you explain your job in one sentence?',
  'How would you thank someone for their help?',
  'Tell a story that starts with “Yesterday…”',
  'How would you ask someone to repeat that?',
  'What’s one word you want to use more?',
  'How would you invite someone for coffee?',
  'Which sound would you like to practise?',
  'How would you explain a change of plans?',
  'What’s a question you’d ask a new colleague?',
  'How would you describe a film you enjoyed?',
  'Can you give an example in one sentence?',
  'What’s a polite way to make a suggestion?',
  'What do you want to say more confidently?'
];

function promptDeck() {
  const deck = [...prompts];
  for (let index = deck.length - 1; index > 0; index--) {
    const pick = Math.floor(Math.random() * (index + 1));
    [deck[index], deck[pick]] = [deck[pick], deck[index]];
  }
  return deck;
}

// Match the site's FAQ backdrop. Keep the decoration out of the live region.
const questionMarks = [
  [5, 12, 94, -15],
  [23, 4, 60, 12],
  [52, 9, 86, -8],
  [84, 5, 128, 15],
  [96, 22, 60, -15],
  [10, 39, 142, 12],
  [36, 34, 58, -16],
  [69, 32, 112, 15],
  [91, 47, 156, 8],
  [3, 68, 84, -12],
  [25, 78, 136, 14],
  [55, 62, 76, -9],
  [77, 77, 104, 15],
  [95, 90, 90, -18],
  [43, 94, 120, 10],
  [64, 96, 58, -8],
];

function makeBackdrop(doc) {
  const layer = doc.createElement('div');
  layer.className = 'sb-action-progress-decor';
  layer.setAttribute('aria-hidden', 'true');
  questionMarks.forEach(([x, y, size, turn], index) => {
    const mark = doc.createElement('span');
    mark.textContent = '?';
    mark.style.setProperty('--mark-x', x + '%');
    mark.style.setProperty('--mark-y', y + '%');
    mark.style.setProperty('--mark-size', size + 'px');
    mark.style.setProperty('--mark-turn', turn + 'deg');
    mark.style.setProperty('--mark-delay', index * 45 + 'ms');
    layer.append(mark);
  });
  return layer;
}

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
  const slots = [];
  const deck = promptDeck();
  let cursor = 8;
  function band(position) {
    const questions = doc.createElement('div');
    questions.className = 'sb-action-progress-questions ' + position;
    questions.setAttribute('aria-hidden', 'true');
    for (let index = 0; index < 4; index++) {
      const bubble = doc.createElement('span');
      bubble.textContent = deck[slots.length];
      slots.push(bubble);
      questions.append(bubble);
    }
    return questions;
  }
  const center = doc.createElement('div');
  center.className = 'sb-action-progress-center';
  center.append(heading, bar);
  dialog.append(makeBackdrop(doc), band('top'), center, band('bottom'));
  const rotate = () => {
    const visible = slots.filter(bubble => bubble.getClientRects().length);
    if (!visible.length) return;
    const bubble = visible[(cursor - 8) % visible.length];
    while (slots.some(slot => slot.textContent === deck[cursor % deck.length])) cursor++;
    bubble.textContent = deck[cursor++ % deck.length];
    bubble.getAnimations().forEach(animation => {
      animation.currentTime = 0;
      animation.play();
    });
  };
  return {dialog, heading, rotate, jobs: new Map(), timer: null, rotation: null};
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
      if (!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        state.rotation = win.setInterval(state.rotate, 700);
      }
    }, 180);
  }
  return () => {
    if (!state.jobs.delete(token)) return;
    if (state.jobs.size) {
      state.heading.textContent = [...state.jobs.values()].at(-1);
      return;
    }
    win.clearTimeout(state.timer);
    win.clearInterval(state.rotation);
    if (state.dialog.open) state.dialog.close();
    state.dialog.remove();
    active.delete(doc);
  };
}
