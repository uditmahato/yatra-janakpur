const KEY_GUIDE: readonly [keys: string, action: string][] = [
  ['W  A  S  D', 'ride (or arrow keys)'],
  ['Space', 'brake'],
  ['H', 'horn'],
  ['C', 'change camera'],
  ['R', 'start again'],
];

const HIDE_GUIDE_ABOVE_KMH = 20;

/** Speed, and a short key guide that goes away once the player is riding. */
export class Hud {
  private readonly speed = document.createElement('output');
  private readonly guide = document.createElement('dl');
  private shownSpeed = -1;

  constructor(parent: HTMLElement) {
    const meter = document.createElement('div');
    meter.className = 'speed';
    this.speed.dataset.testid = 'speed';
    // Screen readers should not read out every change.
    this.speed.setAttribute('aria-live', 'off');
    const unit = document.createElement('span');
    unit.textContent = 'km/h';
    meter.append(this.speed, unit);

    this.guide.className = 'key-guide';
    for (const [keys, action] of KEY_GUIDE) {
      const name = document.createElement('dt');
      name.textContent = keys;
      const text = document.createElement('dd');
      text.textContent = action;
      this.guide.append(name, text);
    }
    parent.append(meter, this.guide);
  }

  update(metresPerSecond: number): void {
    const kmh = Math.round(Math.abs(metresPerSecond) * 3.6);
    if (kmh === this.shownSpeed) return;
    this.shownSpeed = kmh;
    this.speed.textContent = String(kmh);
    if (kmh > HIDE_GUIDE_ABOVE_KMH) this.guide.classList.add('is-done');
  }
}
