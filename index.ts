/**
 * How things move. Every screen uses these few movements, so the whole site moves the same way. Each one starts
 * from where the element is now, so a new movement can take over at any time. With reduced motion they cut.
 */
import { animate as animateValue, spring, stagger } from 'motion';
// This one hands movements to the browser and leaves nothing running after them.
import { animate } from 'motion/mini';

const SETTLE = { type: spring, visualDuration: 0.5, bounce: 0.12 } as const;
const GLIDE = { type: spring, visualDuration: 0.6, bounce: 0 } as const;

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** A duration for things that move by other means, such as the map's camera. */
export const ms = (duration: number) => (calm() ? 0 : duration);

/** What the page doesn't show can't move: browsers refuse to keep its styles. */
const visible = (element: HTMLElement) => element.getClientRects().length > 0;

const running = new WeakMap<Element, { stop(): void }>();
/** Only one movement at a time on an element. */
function take(elements: readonly Element[], movement: { stop(): void }): void {
  for (const element of elements) {
    running.get(element)?.stop();
    running.set(element, movement);
  }
}

/** Elements come in from just below, one after another. */
export async function rise(elements: readonly HTMLElement[], { after = 0, each = 0.06 } = {}): Promise<void> {
  if (calm()) return reset(elements);
  elements = elements.filter(visible);
  if (!elements.length) return;
  const movement = animate([...elements], { opacity: [0, 1], transform: ['translateY(22px)', 'translateY(0px)'] }, { ...SETTLE, delay: stagger(each, { startDelay: after }) });
  take(elements, movement);
  await movement;
  if (elements.every(e => running.get(e) === movement)) reset(elements);
}

/** Elements leave upwards, together. */
export async function leave(elements: readonly HTMLElement[]): Promise<void> {
  elements = elements.filter(visible);
  if (!elements.length || calm()) return;
  const movement = animate([...elements], { opacity: 0, transform: 'translateY(-14px)' }, { duration: 0.2, ease: 'easeIn' });
  take(elements, movement);
  await movement;
}

export async function fade(element: HTMLElement, opacity: number, seconds = 0.6): Promise<void> {
  if (calm()) { element.style.opacity = String(opacity); return; }
  const movement = animate(element, { opacity }, { duration: seconds, ease: 'easeInOut' });
  take([element], movement);
  await movement;
}

/** A panel comes in from the edge of the screen it belongs to, or goes back out there. */
export async function slide(panel: HTMLElement, way: 'in' | 'out', edge: 'right' | 'bottom'): Promise<void> {
  if (calm()) return;
  const move = edge === 'right' ? 'translateX' : 'translateY';
  const [here, away] = [`${move}(0%)`, `${move}(110%)`];
  const movement = way === 'in' ? animate(panel, { transform: [away, here] }, GLIDE) : animate(panel, { transform: away }, { duration: 0.26, ease: 'easeIn' });
  take([panel], movement);
  await movement;
  if (way === 'in' && running.get(panel) === movement) reset([panel]);
}
/** Puts elements where they belong, with nothing moving them any more. */
export function settle(elements: readonly HTMLElement[]): void {
  // Stopping a movement leaves all its elements where they were just then, so everything stops before anything is put back.
  for (const movement of new Set(elements.map(e => running.get(e)))) movement?.stop();
  for (const element of elements) running.delete(element);
  reset(elements);
}

/** Counts a number up from zero. */
export function count(element: HTMLElement, value: number, format: (value: number) => string, after = 0): void {
  element.textContent = format(value);
  if (calm()) return;
  element.textContent = format(0);
  take([element], animateValue(0, value, { duration: 0.9, delay: after, ease: [0.2, 0.7, 0.2, 1], onUpdate: now => { element.textContent = format(now); }, onComplete: () => { element.textContent = format(value); } }));
}

/** Fills a bar to a share of its width. */
export function fill(element: HTMLElement, share: number): void {
  if (calm()) { element.style.transform = `scaleX(${share})`; return; }
  take([element], animate(element, { transform: `scaleX(${share})` }, GLIDE));
}

/** Draws the eye to something that is ready. */
export function nudge(element: HTMLElement): void {
  if (calm()) return;
  take([element], animate(element, { transform: ['scale(1)', 'scale(1.03)', 'scale(1)'] }, { duration: 0.7, repeat: 2, repeatDelay: 0.9, ease: 'easeInOut' }));
}

function reset(elements: readonly HTMLElement[]): void {
  for (const { style } of elements) { style.removeProperty('opacity'); style.removeProperty('transform'); }
}
