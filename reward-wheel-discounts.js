import './seasonal-brand.js?v=christmas-122';
import { spinRewardWheel, WHEEL_SEGMENTS } from './reward-wheel-offers.js';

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

  const layout = el('div', '', 'reward-preview-layout');
  const holder = el('div', '', 'reward-wheel-holder');
  holder.setAttribute('aria-hidden', 'true');
  const wheel = el('div', '', 'reward-preview-wheel');
  for (const [index] of WHEEL_SEGMENTS.entries()) {
    const number = el('span', String(index + 1));
    number.style.setProperty('--sector', index);
    wheel.append(number);
  }
  wheel.append(el('strong', 'Speak\nBoldly'));
  holder.append(wheel);

  const list = el('ol', '', 'reward-preview-prizes');
  for (const label of WHEEL_SEGMENTS) list.append(el('li', label));
  layout.append(holder, list);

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
      if (!win.matchMedia('(prefers-reduced-motion: reduce)').matches && wheel.animate) {
        await wheel.animate(
          [{ transform: `rotate(${rotation}deg)` }, { transform: `rotate(${nextRotation}deg)` }],
          { duration: 1200, easing: 'cubic-bezier(.15,.7,.2,1)' },
        ).finished;
      }
      rotation = nextRotation;
      wheel.style.transform = `rotate(${rotation}deg)`;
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

  page.replaceChildren(title, note, layout, spin, result, claim);
}
