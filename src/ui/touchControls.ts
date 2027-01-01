import { clamp } from '../core/math';
import type { Controls } from '../player/controls';
import type { Actions } from '../player/keyboard';

/** How far the thumb slides for full steering, in pixels. */
const STEER_REACH = 56;
/** Small thumb movements near the middle are ignored. */
const STEER_DEAD_ZONE = 0.08;

/** Steering on the left, throttle and brake on the right, small buttons on top. */
export class TouchControls {
  private readonly state: Controls = { throttle: 0, back: 0, brake: 0, steer: 0 };
  private readonly root = document.createElement('div');

  constructor(parent: HTMLElement, actions: Actions) {
    this.root.className = 'touch';
    this.root.append(this.steering(), this.pedals(), this.extras(actions));
    parent.append(this.root);
    // A long press must not open the browser's menu while riding.
    this.root.addEventListener('contextmenu', (event) => event.preventDefault());

    const touchScreen = window.matchMedia('(pointer: coarse)');
    const show = (): void => document.body.classList.add('is-touch');
    if (touchScreen.matches) show();
    window.addEventListener('touchstart', show, { once: true, passive: true });
  }

  read(): Controls {
    return this.state;
  }

  /** A wide area: put a thumb anywhere in it and slide left or right. */
  private steering(): HTMLElement {
    const zone = document.createElement('div');
    zone.className = 'touch-steer';
    zone.dataset.testid = 'touch-steer';
    const track = document.createElement('div');
    track.className = 'touch-track';
    const knob = document.createElement('div');
    knob.className = 'touch-knob';
    track.append(knob);
    zone.append(track);

    let start = 0;
    const steer = (amount: number): void => {
      this.state.steer = steerAmount(amount);
      knob.style.transform = `translateX(${clamp(amount, -1, 1) * STEER_REACH}px)`;
    };
    hold(zone, {
      down: (event) => {
        start = event.clientX;
        steer(0);
      },
      move: (event) => steer((event.clientX - start) / STEER_REACH),
      up: () => steer(0),
    });
    return zone;
  }

  private pedals(): HTMLElement {
    const group = document.createElement('div');
    group.className = 'touch-pedals';
    const brake = button('Brake', 'touch-brake');
    hold(brake, {
      down: () => (this.state.back = 1),
      up: () => (this.state.back = 0),
    });
    const throttle = button('Go', 'touch-go');
    hold(throttle, {
      down: () => (this.state.throttle = 1),
      up: () => (this.state.throttle = 0),
    });
    group.append(brake, throttle);
    return group;
  }

  private extras(actions: Actions): HTMLElement {
    const group = document.createElement('div');
    group.className = 'touch-extras';
    const horn = button('Horn', 'touch-horn');
    hold(horn, { down: () => actions.horn(true), up: () => actions.horn(false) });
    const camera = button('View', 'touch-camera');
    camera.addEventListener('click', () => actions.camera());
    const reset = button('Reset', 'touch-reset');
    reset.addEventListener('click', () => actions.reset());
    group.append(horn, camera, reset);
    return group;
  }
}

/** Turns thumb travel into steering, with finer control near the middle. */
export function steerAmount(travel: number): number {
  const size = clamp(Math.abs(travel), 0, 1);
  if (size < STEER_DEAD_ZONE) return 0;
  const past = (size - STEER_DEAD_ZONE) / (1 - STEER_DEAD_ZONE);
  return Math.sign(travel) * past ** 1.4;
}

function button(label: string, name: string): HTMLButtonElement {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = name;
  element.dataset.testid = name;
  element.textContent = label;
  return element;
}

interface HoldHandlers {
  down(event: PointerEvent): void;
  move?(event: PointerEvent): void;
  up(): void;
}

/** Follows one finger from touch to release, even if it slides off the element. */
function hold(element: HTMLElement, handlers: HoldHandlers): void {
  let finger: number | null = null;

  element.addEventListener('pointerdown', (event) => {
    if (finger !== null) return;
    event.preventDefault();
    finger = event.pointerId;
    element.setPointerCapture(event.pointerId);
    element.classList.add('is-held');
    handlers.down(event);
  });
  element.addEventListener('pointermove', (event) => {
    if (event.pointerId === finger) handlers.move?.(event);
  });
  const release = (event: PointerEvent): void => {
    if (event.pointerId !== finger) return;
    finger = null;
    element.classList.remove('is-held');
    handlers.up();
  };
  element.addEventListener('pointerup', release);
  element.addEventListener('pointercancel', release);
  element.addEventListener('lostpointercapture', release);
}
