import type { Controls } from './controls';

/** One-off actions, and the horn, which sounds while it is held. */
export interface Actions {
  camera(): void;
  reset(): void;
  map(): void;
  horn(on: boolean): void;
}

const KEYS = {
  throttle: ['KeyW', 'ArrowUp'],
  back: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  brake: ['Space'],
  horn: ['KeyH'],
  camera: ['KeyC'],
  reset: ['KeyR'],
  map: ['KeyM'],
} as const;

const ALL_KEYS: ReadonlySet<string> = new Set(Object.values(KEYS).flat());

export class Keyboard {
  private readonly held = new Set<string>();

  constructor(private readonly actions: Actions) {
    window.addEventListener('keydown', (event) => this.press(event));
    window.addEventListener('keyup', (event) => this.release(event.code));
    // Without this, a key held while switching windows would stay pressed.
    window.addEventListener('blur', () => this.releaseAll());
  }

  read(): Controls {
    return {
      throttle: this.amount(KEYS.throttle),
      back: this.amount(KEYS.back),
      brake: this.amount(KEYS.brake),
      steer: this.amount(KEYS.right) - this.amount(KEYS.left),
    };
  }

  private press(event: KeyboardEvent): void {
    // Leave browser shortcuts such as Ctrl + R alone.
    if (event.ctrlKey || event.metaKey || event.altKey || !ALL_KEYS.has(event.code)) return;
    event.preventDefault();
    if (event.repeat) return;

    this.held.add(event.code);
    if (includes(KEYS.horn, event.code)) this.actions.horn(true);
    if (includes(KEYS.camera, event.code)) this.actions.camera();
    if (includes(KEYS.reset, event.code)) this.actions.reset();
    if (includes(KEYS.map, event.code)) this.actions.map();
  }

  private release(code: string): void {
    if (this.held.delete(code) && includes(KEYS.horn, code)) this.actions.horn(false);
  }

  private releaseAll(): void {
    for (const code of [...this.held]) this.release(code);
  }

  private amount(codes: readonly string[]): number {
    return codes.some((code) => this.held.has(code)) ? 1 : 0;
  }
}

function includes(codes: readonly string[], code: string): boolean {
  return codes.includes(code);
}
