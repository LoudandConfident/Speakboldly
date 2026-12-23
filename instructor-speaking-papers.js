import { SPEAKING_PAPERS } from './speaking-papers.js?v=conversation-papers-2';

const stages = [
  ['Warm-up', 'opening'],
  ['Individual turn', 'talk'],
  ['Role-play', 'task'],
  ['Follow-up', 'followUp'],
];
const criteria = [
  ['Task completion', 'Answers the question and achieves the goal.'],
  ['Interaction', 'Listens, responds, asks questions and adapts when the situation changes.'],
  ['Fluency', 'Keeps ideas moving and links them clearly.'],
  ['Vocabulary and grammar', 'Uses appropriate words and structures with enough control to convey meaning.'],
  ['Pronunciation', 'Can be understood. Assess clarity and phrasing.'],
];

export function initializeSpeakingPapers(doc, host, isUnlocked) {
  const win = doc.defaultView;
  const el = (tag, text, className) => {
    const node = doc.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  const button = (label, action) => {
    const control = el('button', label, 'button light small');
    control.type = 'button';
    control.onclick = action;
    return control;
  };

  const css = el('link');
  css.rel = 'stylesheet';
  css.href = new URL('./instructor-speaking-papers.css?v=conversation-papers-2', import.meta.url).href;
  doc.head.append(css);

  const panel = el('div', '', 'live-speaking');
  const pickers = el('div', '', 'live-speaking-pickers');
  const curriculum = el('select');
  curriculum.append(new win.Option('Speak Boldly · General English', 'general'),
    new win.Option('Berlitz · Other curriculums', 'other'));
  const level = el('select');
  for (const [text, picker] of [['Curriculum', curriculum], ['Level', level]]) {
    const label = el('label', text);
    label.append(picker);
    pickers.append(label);
  }

  const title = el('h3');
  const timing = el('p', '', 'live-speaking-timing');
  const navigation = el('nav', '', 'live-speaking-steps');
  navigation.setAttribute('aria-label', 'Speaking exam stages');
  const shown = el('section', '', 'live-speaking-task');
  const coach = el('details', '', 'live-speaking-coach');
  const feedback = el('p', '', 'live-speaking-status');
  feedback.setAttribute('role', 'status');

  let stage = 0;
  let learnerWindow = null;
  let paper;
  function closeLearner() {
    learnerWindow?.close();
    learnerWindow = null;
  }

  function appendPrompt(screen, container, key) {
    const prompt = screen.createElement('p');
    prompt.textContent = paper[key];
    container.append(prompt);
    if (key !== 'talk' && key !== 'task') return;
    const cues = screen.createElement('ul');
    cues.className = 'live-speaking-cues';
    for (const cue of paper.cues) {
      const item = screen.createElement('li');
      item.textContent = cue;
      cues.append(item);
    }
    container.append(cues);
  }

  function paintLearner() {
    if (!learnerWindow || learnerWindow.closed) return;
    const screen = learnerWindow.document;
    const [heading, key] = stages[stage];
    screen.title = 'Speak Boldly | ' + heading;
    if (!screen.querySelector('meta[name="viewport"]')) {
      const viewport = screen.createElement('meta');
      viewport.name = 'viewport';
      viewport.content = 'width=device-width, initial-scale=1';
      screen.head.append(viewport);
    }
    screen.body.replaceChildren();
    screen.body.style.cssText = 'max-width:42rem;margin:8vh auto;padding:0 1.25rem;background:#faf9f4;color:#193c32;font:clamp(19px,3vw,25px)/1.6 system-ui,sans-serif';
    const brand = screen.createElement('img');
    brand.src = new URL('./sb-logo-green.svg', import.meta.url);
    brand.alt = 'Speak Boldly';
    brand.width = 64;
    const header = screen.createElement('h1');
    header.textContent = heading;
    screen.body.append(brand, header);
    appendPrompt(screen, screen.body, key);
  }

  const share = button('Open learner view', () => {
    if (!isUnlocked()) return;
    if (!learnerWindow || learnerWindow.closed) learnerWindow = win.open('', 'sb-live-speaking-learner', 'popup,width=820,height=620');
    if (!learnerWindow) {
      feedback.textContent = 'Allow pop-ups to open the learner view.';
      return;
    }
    feedback.textContent = '';
    paintLearner();
    learnerWindow.focus();
  });

  const tabs = stages.map(([heading], index) => button(heading, () => {
    if (!isUnlocked()) return;
    stage = index;
    renderStage();
    shown.querySelector('h4').focus();
  }));
  navigation.append(...tabs);

  function renderStage() {
    const [heading, key] = stages[stage];
    const taskTitle = el('h4', heading);
    taskTitle.tabIndex = -1;
    shown.replaceChildren(taskTitle);
    appendPrompt(doc, shown, key);
    tabs.forEach((tab, index) => {
      if (index === stage) tab.setAttribute('aria-current', 'step');
      else tab.removeAttribute('aria-current');
    });

    coach.replaceChildren(el('summary', 'Coach only'));
    coach.hidden = key !== 'task' && key !== 'followUp';
    coach.open = false;
    if (key === 'task') {
      coach.append(el('p', paper.coach), el('h4', 'Introduce this once the exchange is underway'), el('p', paper.change));
    }
    if (key === 'followUp') coach.append(el('p', paper.probe));
    paintLearner();
  }

  const marking = el('details', '', 'live-speaking-marking');
  marking.append(el('summary', 'Mark the exam · 40 points'));
  const scale = el('p', '0 No evidence · 1–2 Limited · 3–4 Developing · 5–6 Effective · 7–8 Consistent and independent. Judge performance against the selected level.');
  const fields = el('fieldset');
  fields.append(el('legend', 'Five criteria · up to 8 points each'));
  const total = el('output', 'Total appears after all five marks.');
  total.setAttribute('aria-live', 'polite');
  const marks = criteria.map(([label, description], index) => {
    const field = el('label', label);
    const help = el('small', description);
    help.id = 'live-speaking-criterion-' + index;
    const input = el('input');
    input.type = 'number';
    input.inputMode = 'numeric';
    input.min = '0';
    input.max = '8';
    input.step = '1';
    input.required = true;
    input.setAttribute('aria-label', label);
    input.setAttribute('aria-describedby', help.id);
    input.oninput = updateTotal;
    field.append(help, input);
    fields.append(field);
    return input;
  });
  function updateTotal() {
    const complete = marks.every(input => input.validity.valid);
    total.textContent = complete ? marks.reduce((sum, input) => sum + input.valueAsNumber, 0) + ' / 40' : 'Total appears after all five valid marks.';
  }
  marking.append(scale, fields, total);

  function setPaper() {
    const number = Number(level.value);
    paper = SPEAKING_PAPERS[curriculum.value][number - 1];
    if (!paper) return;
    title.textContent = paper.title;
    timing.textContent = curriculum.value === 'general' && number >= 7
      ? '10–14 minutes · 1 minute to prepare the individual turn. The warm-up is unscored.'
      : number <= 2
        ? '5–7 minutes · Give the learner 30 seconds to prepare. The warm-up is unscored.'
        : '7–10 minutes · 45 seconds to prepare the individual turn. The warm-up is unscored.';
    stage = 0;
    for (const input of marks) input.value = '';
    updateTotal();
    marking.open = false;
    renderStage();
  }
  function setLevels() {
    level.replaceChildren(...SPEAKING_PAPERS[curriculum.value].map((_, index) => new win.Option('Level ' + (index + 1), String(index + 1))));
    setPaper();
  }
  curriculum.onchange = setLevels;
  level.onchange = setPaper;
  const header = el('div', '', 'live-speaking-header');
  header.append(title, timing, share);
  panel.append(pickers, header, navigation, shown, coach, marking, feedback);
  host.append(panel);
  setLevels();
  win.addEventListener('pagehide', closeLearner);
  return { lock() { closeLearner(); curriculum.value = 'general'; setLevels(); } };
}
