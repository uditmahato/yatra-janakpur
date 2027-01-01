import type { Whereabouts } from '../world/city/whereAmI';

const KEY_GUIDE: readonly [keys: string, action: string][] = [
  ['W  A  S  D', 'ride (or arrow keys)'],
  ['Space', 'brake'],
  ['H', 'horn'],
  ['C', 'change camera'],
  ['M', 'big map'],
  ['R', 'back to the road'],
];

const HIDE_GUIDE_ABOVE_KMH = 20;

/** Speed, the place names, map credit, and a key guide that goes away once riding. */
export class Hud {
  private readonly speed = element('output', undefined, 'speed');
  private readonly guide = element('dl', 'key-guide');
  private readonly place = element('strong', undefined, 'place');
  private readonly local = element('span');
  private readonly street = element('span', undefined, 'street');
  private readonly edge = element('p', 'edge-notice', 'edge');
  private shownSpeed = -1;

  constructor(parent: HTMLElement) {
    const meter = element('div', 'speed');
    // Screen readers should not read out every change.
    this.speed.setAttribute('aria-live', 'off');
    const unit = element('span');
    unit.textContent = 'km/h';
    meter.append(this.speed, unit);

    for (const [keys, action] of KEY_GUIDE) {
      const name = element('dt');
      name.textContent = keys;
      const text = element('dd');
      text.textContent = action;
      this.guide.append(name, text);
    }

    const where = element('div', 'where');
    this.local.lang = 'ne';
    where.append(this.place, this.local, this.street);

    this.edge.textContent = 'The map ends here for now. Turn back to keep exploring.';
    this.edge.hidden = true;

    const credit = element('a', 'map-credit');
    credit.href = 'https://www.openstreetmap.org/copyright';
    credit.target = '_blank';
    credit.rel = 'noopener';
    credit.textContent = '© OpenStreetMap contributors';
    parent.append(meter, this.guide, where, this.edge, credit);
  }

  update(metresPerSecond: number): void {
    const kmh = Math.round(Math.abs(metresPerSecond) * 3.6);
    if (kmh === this.shownSpeed) return;
    this.shownSpeed = kmh;
    this.speed.textContent = String(kmh);
    if (kmh > HIDE_GUIDE_ABOVE_KMH) this.guide.classList.add('is-done');
  }

  showWhereabouts({ place = '', local = '', street = '' }: Whereabouts, atEdge: boolean): void {
    setText(this.place, place);
    setText(this.local, local);
    setText(this.street, street);
    this.edge.hidden = !atEdge;
  }
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  testId?: string,
): HTMLElementTagNameMap[K] {
  const made = document.createElement(tag);
  if (className) made.className = className;
  if (testId) made.dataset.testid = testId;
  return made;
}

function setText(target: HTMLElement, text: string): void {
  if (target.textContent !== text) target.textContent = text;
}
