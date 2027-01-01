import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { createRandom } from '../core/random';

const SIZE = 512;

/** One repeat of the speckle pattern covers this many metres. */
export const SPECKLE_METRES = 8;

/** Fine grit for roads and ground. It helps the eye judge speed. */
export function createSpeckles(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#e6e6e6';
  context.fillRect(0, 0, SIZE, SIZE);
  const random = createRandom(11);
  for (let i = 0; i < 9000; i++) {
    const shade = Math.round(175 + random() * 80);
    context.fillStyle = `rgba(${shade}, ${shade}, ${shade}, 0.55)`;
    const dot = 1 + random() * 2;
    context.fillRect(random() * SIZE, random() * SIZE, dot, dot);
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
