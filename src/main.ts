import './ui/style.css';
import { loadJson } from './core/loadJson';
import { startLoop } from './core/loop';
import { createView } from './core/view';
import cityUrl from './data/janakpur.json?url';
import { BikeModel } from './player/bikeModel';
import { combineControls } from './player/controls';
import { FollowCamera } from './player/followCamera';
import { Horn } from './player/horn';
import { Keyboard, type Actions } from './player/keyboard';
import { Simulation } from './player/simulation';
import { SolidMap } from './player/solids';
import { CityMap } from './ui/cityMap';
import { DebugPanel } from './ui/debugPanel';
import { Hud } from './ui/hud';
import { LoadingScreen } from './ui/loading';
import { TouchControls } from './ui/touchControls';
import { City } from './world/city/city';
import type { CityData } from './world/city/cityData';
import { CITY, START } from './world/city/settings';
import { citySolids } from './world/city/solids';
import { Streets } from './world/city/streets';
import { whereAmI } from './world/city/whereAmI';
import { World } from './world/world';

/** Street and place names change slowly, so they are checked a few times a second. */
const NAMES_EVERY_SECONDS = 0.3;

const loading = new LoadingScreen();
try {
  const data = await loadJson<CityData>(cityUrl, (share) => loading.progress(share));
  await loading.building();
  startGame(data);
  loading.done();
} catch (error) {
  loading.failed();
  console.error(error);
}

function startGame(data: CityData): void {
  const canvas = document.querySelector<HTMLCanvasElement>('#game');
  if (!canvas) throw new Error('The #game canvas is missing from index.html');

  const { renderer, camera } = createView(canvas);
  const streets = new Streets(data.roads);
  const solids = new SolidMap(citySolids(data));
  const game = new Simulation(
    solids,
    streets.parkingSpot(START.x, START.z, START.heading, solids),
  );

  const world = new World();
  const city = new City(data, world.skyReflection(renderer));
  const bikeModel = new BikeModel();
  world.scene.add(city.root, bikeModel.root);

  const follow = new FollowCamera(camera, solids);
  follow.snapTo(game.bike);

  const horn = new Horn();
  const map = new CityMap(document.body, data);
  const actions: Actions = {
    camera: () => {
      follow.switchView();
      bikeModel.showUpperBody(follow.view === 'chase');
    },
    reset: () => {
      const { x, z, heading } = game.bike;
      game.placeBike(streets.parkingSpot(x, z, heading, solids));
      follow.snapTo(game.bike);
    },
    horn: (on) => horn.sound(on),
    map: () => map.toggle(),
  };
  const keyboard = new Keyboard(actions);
  const touch = new TouchControls(document.body, actions);
  const hud = new Hud(document.body);
  const debugPanel = new DebugPanel(document.body);

  let sinceNames = NAMES_EVERY_SECONDS;
  startLoop((frameSeconds, rawDelta) => {
    // The ride waits while the big map is open.
    const delta = map.isOpen ? 0 : frameSeconds;
    const bike = game.update(delta, combineControls(keyboard.read(), touch.read()));

    bikeModel.update(bike, delta);
    follow.update(bike, delta);
    world.update(bike, camera.position);
    city.update(bike.x, bike.z);
    map.update(bike);
    hud.update(bike.speed);

    sinceNames += frameSeconds;
    if (sinceNames >= NAMES_EVERY_SECONDS) {
      sinceNames = 0;
      const edge = data.about.reach - CITY.edgeWarning;
      const atEdge = Math.max(Math.abs(bike.x), Math.abs(bike.z)) > edge;
      hud.showWhereabouts(whereAmI(bike.x, bike.z, streets, data.places), atEdge);
    }

    renderer.render(world.scene, camera);
    debugPanel.update(rawDelta, renderer.info.render);
  });
}
