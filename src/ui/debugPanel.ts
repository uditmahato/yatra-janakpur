import { FrameRateMeter } from './frameRate';

export interface DrawStats {
  calls: number;
  triangles: number;
}

/** The F3 panel: frame rate, draw calls and triangles. Hidden at the start. */
export class DebugPanel {
  private readonly root = document.createElement('dl');
  private readonly meter = new FrameRateMeter();
  private readonly fps = this.addRow('Frame rate', 'fps');
  private readonly calls = this.addRow('Draw calls', 'draw-calls');
  private readonly triangles = this.addRow('Triangles', 'triangles');

  constructor(parent: HTMLElement) {
    this.root.className = 'debug-panel';
    this.root.dataset.testid = 'debug-panel';
    this.root.hidden = true;
    parent.append(this.root);

    window.addEventListener('keydown', (event) => {
      if (event.code !== 'F3') return;
      event.preventDefault(); // F3 normally opens the browser's search bar.
      if (!event.repeat) this.root.hidden = !this.root.hidden;
    });
  }

  /** Call once per frame, after drawing, with the real time since the last frame. */
  update(seconds: number, stats: DrawStats): void {
    const average = this.meter.addFrame(seconds);
    if (average === null) return;
    this.fps.textContent = `${Math.round(average)} fps`;
    this.calls.textContent = stats.calls.toLocaleString('en');
    this.triangles.textContent = stats.triangles.toLocaleString('en');
  }

  private addRow(label: string, testId: string): HTMLElement {
    const name = document.createElement('dt');
    name.textContent = label;
    const value = document.createElement('dd');
    value.textContent = '…';
    value.dataset.testid = testId;
    this.root.append(name, value);
    return value;
  }
}
