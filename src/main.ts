import './ui/style.css';
import { startLoop } from './core/loop';
import { createView } from './core/view';
import { BikeModel } from './player/bikeModel';
import { combineControls } from './player/controls';
import { FollowCamera } from './player/followCamera';
import { Horn } from './player/horn';
import { Keyboard, type Actions } from './player/keyboard';
import { Simulation } from './player/simulation';
import { DebugPanel } from './ui/debugPanel';
import { Hud } from './ui/hud';
import { TouchControls } from './ui/touchControls';
import { TestArea } from './world/testArea/testArea';
import { World } from './world/world';

const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!canvas) throw new Error('The #game canvas is missing from index.html');

const { renderer, camera } = createView(canvas);
const game = new Simulation();
const world = new World();
const testArea = new TestArea(game.cones);
const bikeModel = new BikeModel();
world.scene.add(testArea.root, bikeModel.root);

const follow = new FollowCamera(camera, game.walls);
follow.snapTo(game.bike);

const horn = new Horn();
const actions: Actions = {
  camera: () => {
    follow.switchView();
    bikeModel.showUpperBody(follow.view === 'chase');
  },
  reset: () => {
    game.reset();
    follow.snapTo(game.bike);
  },
  horn: (on) => horn.sound(on),
};
const keyboard = new Keyboard(actions);
const touch = new TouchControls(document.body, actions);
const hud = new Hud(document.body);
const debugPanel = new DebugPanel(document.body);

startLoop((delta, rawDelta) => {
  const bike = game.update(delta, combineControls(keyboard.read(), touch.read()));

  bikeModel.update(bike, delta);
  testArea.update(game.cones);
  follow.update(bike, delta);
  world.update(bike, camera.position);
  hud.update(bike.speed);

  renderer.render(world.scene, camera);
  debugPanel.update(rawDelta, renderer.info.render);
});
