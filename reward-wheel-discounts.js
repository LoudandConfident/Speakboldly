import { speakBoldlyBrandForDate } from './seasonal-brand.js?v=january-7';
import { spinRewardWheel, WHEEL_SEGMENTS } from './reward-wheel-offers.js';

const SEGMENT_COPY = [
  ['7% OFF', 'Next level'],
  ['GOOD LUCK', 'Next time'],
  ['15% OFF', 'Bring a friend'],
  ['GOOD LUCK', 'Next time'],
  ['50% OFF', 'Third level'],
];

export function initializeRewards(doc) {
  const page = doc.querySelector('[data-share-earn-page]');
  if (!page || page.dataset.rewardsInitialized) return;
  page.dataset.rewardsInitialized = 'true';
  const win = doc.defaultView;

  function el(tag, text, className) {
    const node = doc.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  const title = el('h1', 'Spin to win');
  title.id = 'reward-wheel-title';
  page.classList.add('share-earn-content');
  page.setAttribute('aria-labelledby', title.id);
  const note = el('p', 'One chance to win every two days. After a win, offers return after 90 days on this browser.');

  const stage = el('div', '', 'reward-wheel-stage');
  stage.setAttribute('role', 'img');
  stage.setAttribute('aria-label', WHEEL_SEGMENTS.join('. '));
  const wheel = el('div', '', 'reward-wheel-disc');
  const sectorSize = 360 / WHEEL_SEGMENTS.length;
  for (const [index, [heading, detail]] of SEGMENT_COPY.entries()) {
    const label = el('span', '', 'reward-wheel-label');
    label.style.setProperty('--sector-angle', `${(index + 0.5) * sectorSize}deg`);
    label.append(el('b', heading), el('small', detail));
    wheel.append(label);
  }
  const hub = el('strong', '', 'reward-wheel-hub');
  const logo = el('img');
  logo.src = speakBoldlyBrandForDate().logo;
  logo.alt = '';
  logo.setAttribute('data-sb-seasonal-logo', '');
  hub.append(logo);
  stage.append(wheel, hub);

  const spin = el('button', 'Spin the wheel', 'button reward-wheel-spin');
  spin.type = 'button';
  const result = el('p', '', 'reward-wheel-result');
  result.setAttribute('role', 'status');
  const claim = el('a', 'Contact us to claim your offer', 'reward-wheel-claim');
  claim.hidden = true;
  claim.target = '_blank';
  claim.rel = 'noopener noreferrer';
  let rotation = 0;

  spin.onclick = async () => {
    spin.disabled = true;
    try {
      const { segment, won } = await spinRewardWheel(win);
      result.textContent = '';
      claim.hidden = true;

      const target = (360 - (segment + 0.5) * (360 / WHEEL_SEGMENTS.length)) % 360;
      const nextRotation = rotation + 1080 + (target - rotation % 360 + 360) % 360;
      const duration = win.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 3200;
      wheel.style.setProperty('--wheel-duration', `${duration}ms`);
      wheel.style.setProperty('--wheel-rotation', `${nextRotation}deg`);
      rotation = nextRotation;
      if (duration) await new Promise(resolve => win.setTimeout(resolve, duration));
      const label = WHEEL_SEGMENTS[segment];
      result.textContent = won ? `You won! ${label}.` : label;
      if (won) {
        const url = new URL('https://wa.me/201283786904');
        url.searchParams.set('text', `Hi Speak Boldly! I spun the reward wheel and got this offer: ${label}.`);
        claim.href = url.href;
        claim.hidden = false;
      }
    } catch {
      result.textContent = 'The wheel couldn’t save your spin. Please try again in a browser with site storage enabled.';
      claim.hidden = true;
    } finally {
      spin.disabled = false;
    }
  };

  page.replaceChildren(title, note, stage, spin, result, claim);
}
