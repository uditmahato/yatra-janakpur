import { mainName, type CityData, type Place } from '../world/city/cityData';

const COLORS = {
  ground: '#e9e1cd',
  park: '#c3cc9f',
  field: '#d9d3a4',
  wood: '#a9ba88',
  water: '#8fb6c0',
  building: '#cdbfa5',
  temple: '#c8713a',
  roadEdge: '#b9ab8e',
  road: '#fffdf6',
  mainRoad: '#f6cf7c',
  path: '#d8cbb0',
  rail: '#6d6862',
  label: '#2a241a',
  landmark: '#8a3312',
  player: '#b5201f',
} as const;

const MAIN_ROADS = new Set(['trunk', 'primary', 'secondary', 'tertiary']);
/** Pixels for each metre in the stored picture. */
const DETAIL = 0.8;

/** Draws the whole city once as a flat picture. North is up. */
function drawCity(city: CityData): HTMLCanvasElement {
  const { reach } = city.about;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = reach * 2 * DETAIL;
  const context = canvas.getContext('2d')!;
  context.fillStyle = COLORS.ground;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.setTransform(DETAIL, 0, 0, DETAIL, reach * DETAIL, reach * DETAIL);
  context.lineCap = context.lineJoin = 'round';

  const fill = (color: string, shapes: { points: number[]; holes?: number[][] }[]): void => {
    context.fillStyle = color;
    context.beginPath();
    for (const { points, holes = [] } of shapes) {
      for (const ring of [points, ...holes]) {
        for (let i = 0; i < ring.length; i += 2) {
          if (i === 0) context.moveTo(ring[0]!, ring[1]!);
          else context.lineTo(ring[i]!, ring[i + 1]!);
        }
        context.closePath();
      }
    }
    context.fill('evenodd');
  };
  const stroke = (color: string, width: number, points: readonly number[], step: number): void => {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.beginPath();
    for (let i = 0; i < points.length; i += step) context.lineTo(points[i]!, points[i + 1]!);
    context.stroke();
  };

  for (const kind of ['field', 'park', 'wood'] as const) {
    for (const area of city.green) if (area.kind === kind) fill(COLORS[kind], [area]);
  }
  for (const pond of city.water) fill(COLORS.water, [pond]);

  const main = city.roads.filter(({ kind }) => MAIN_ROADS.has(kind));
  const small = city.roads.filter(({ kind, ride }) => ride && !MAIN_ROADS.has(kind));
  for (const { points } of city.roads.filter(({ ride }) => !ride)) stroke(COLORS.path, 2, points, 3);
  for (const { points } of small) stroke(COLORS.roadEdge, 6, points, 3);
  for (const { points } of main) stroke(COLORS.roadEdge, 12, points, 3);
  for (const { points } of small) stroke(COLORS.road, 4, points, 3);
  for (const { points } of main) stroke(COLORS.mainRoad, 9, points, 3);
  for (const { points } of city.railways) stroke(COLORS.rail, 3, points, 2);

  for (const building of city.buildings) {
    fill(building.kind === 'temple' ? COLORS.temple : COLORS.building, [building]);
  }
  return canvas;
}

type Box = [left: number, top: number, right: number, bottom: number];

export interface MapPlayer {
  x: number;
  z: number;
  heading: number;
}

/** The small map in the corner, and the big map of the whole area. */
export class CityMap {
  isOpen = false;
  private readonly picture: HTMLCanvasElement;
  private readonly small = document.createElement('canvas');
  private readonly big = document.createElement('canvas');
  private readonly sheet = document.createElement('dialog');
  private readonly places: readonly Place[];

  constructor(
    parent: HTMLElement,
    private readonly city: CityData,
  ) {
    this.picture = drawCity(city);
    const shown = new Set(['temple', 'pond', 'chowk', 'station', 'hospital']);
    this.places = city.places.filter((place) => place.landmark || shown.has(place.kind));

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'minimap';
    button.dataset.testid = 'minimap';
    button.setAttribute('aria-label', 'Open the big map');
    button.append(this.small);
    button.addEventListener('click', () => this.toggle());

    this.sheet.className = 'big-map';
    this.sheet.dataset.testid = 'big-map';
    this.sheet.setAttribute('aria-label', 'Map of Janakpur');
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = 'Close map';
    close.addEventListener('click', () => this.sheet.close());
    this.sheet.append(this.big, close);
    this.sheet.addEventListener('close', () => {
      this.isOpen = false;
      // Otherwise Space and Enter would press the small map again.
      button.blur();
    });
    parent.append(button, this.sheet);
  }

  toggle(): void {
    if (this.isOpen) {
      this.sheet.close();
      return;
    }
    this.sheet.showModal();
    this.isOpen = true;
  }

  update(player: MapPlayer): void {
    if (this.isOpen) {
      const size = Math.floor(Math.min(window.innerWidth * 0.96, window.innerHeight - 90));
      this.draw(this.big, size, 0, 0, size / (this.city.about.reach * 2), player, this.places);
      return;
    }
    const size = this.small.parentElement!.clientWidth;
    const landmarks = this.places.filter(({ landmark }) => landmark);
    this.draw(this.small, size, player.x, player.z, size / 380, player, landmarks);
  }

  /** Draws the picture around a centre point, with `scale` pixels for each metre. */
  private draw(
    canvas: HTMLCanvasElement,
    size: number,
    centreX: number,
    centreZ: number,
    scale: number,
    player: MapPlayer,
    places: readonly Place[],
  ): void {
    const sharp = Math.min(window.devicePixelRatio, 2);
    const pixels = Math.round(size * sharp);
    if (canvas.width !== pixels) {
      canvas.width = canvas.height = pixels;
      canvas.style.width = canvas.style.height = `${size}px`;
    }
    const context = canvas.getContext('2d')!;
    const { reach } = this.city.about;
    const toX = (x: number): number => size / 2 + (x - centreX) * scale;
    const toY = (z: number): number => size / 2 + (z - centreZ) * scale;
    context.setTransform(sharp, 0, 0, sharp, 0, 0);
    context.fillStyle = COLORS.roadEdge;
    context.fillRect(0, 0, size, size);
    const side = reach * 2 * scale;
    context.drawImage(this.picture, toX(-reach), toY(-reach), side, side);

    this.drawLabels(context, size, places, toX, toY);

    context.save();
    context.translate(toX(player.x), toY(player.z));
    context.rotate(-player.heading);
    context.beginPath();
    context.moveTo(0, -11);
    context.lineTo(7.5, 8);
    context.lineTo(0, 4);
    context.lineTo(-7.5, 8);
    context.closePath();
    context.fillStyle = COLORS.player;
    context.strokeStyle = '#fffdf6';
    context.lineWidth = 2;
    context.stroke();
    context.fill();
    context.restore();
  }

  /** Writes names where they fit. Landmarks go first, and names never overlap. */
  private drawLabels(
    context: CanvasRenderingContext2D,
    size: number,
    places: readonly Place[],
    toX: (x: number) => number,
    toY: (z: number) => number,
  ): void {
    const taken: Box[] = [];
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    for (const place of places) {
      const x = toX(place.x);
      const y = toY(place.z);
      if (x < 0 || y < 0 || x > size || y > size) continue;
      const text = mainName(place.names);
      context.font = `${place.landmark ? 700 : 500} ${place.landmark ? 13 : 11}px system-ui, sans-serif`;
      const half = context.measureText(text).width / 2 + 3;
      const middle = Math.min(Math.max(x, half), size - half);
      // A landmark may move up or down a little to find room. Other names are left out.
      const shifts = place.landmark ? [0, 17, -17, 34, -34] : [0];
      const line = shifts.map((shift) => y + shift).find((at) => {
        const box: Box = [middle - half, at - 8, middle + half, at + 8];
        if (taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1])) {
          return false;
        }
        taken.push(box);
        return true;
      });
      if (line === undefined) continue;
      context.strokeStyle = 'rgb(255 253 246 / 90%)';
      context.lineWidth = 3.5;
      context.lineJoin = 'round';
      context.strokeText(text, middle, line);
      context.fillStyle = place.landmark ? COLORS.landmark : COLORS.label;
      context.fillText(text, middle, line);
    }
  }
}
