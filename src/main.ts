import './ui/style.css';
import { startLoop } from './core/loop';
import { createView } from './core/view';
import { DebugPanel } from './ui/debugPanel';
import { createScene } from './world/scene';

const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!canvas) throw new Error('The #game canvas is missing from index.html');

const { renderer, camera } = createView(canvas);
const scene = createScene();
const debugPanel = new DebugPanel(document.body);

startLoop((_delta, rawDelta) => {
  renderer.render(scene, camera);
  debugPanel.update(rawDelta, renderer.info.render);
});
