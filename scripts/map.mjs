// npm run map             convert the map already on this computer, or download it first
// npm run map -- --fresh  download the newest map, then convert it
import { convertFile } from './convert-map.mjs';
import { fetchMap } from './fetch-map.mjs';

try {
  await fetchMap({ fresh: process.argv.includes('--fresh') });
  await convertFile();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
