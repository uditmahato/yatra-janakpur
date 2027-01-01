import { PerspectiveCamera, WebGLRenderer } from 'three';
import { RENDER } from './settings';

export interface View {
  renderer: WebGLRenderer;
  camera: PerspectiveCamera;
}

/** Makes the renderer and camera, and keeps both matched to the window size. */
export function createView(canvas: HTMLCanvasElement): View {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;

  const camera = new PerspectiveCamera();

  const resize = (): void => {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, RENDER.maxPixelRatio));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
  };
  window.addEventListener('resize', resize);
  resize();

  return { renderer, camera };
}
