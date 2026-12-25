// Finished playable cars: starter Kaze V12 (body b, plate 0407) and unlockable Kuro GT (body a, coupe).
import { buildBody } from './b/build.js';
import { buildCar as buildCarA } from './a/build.js';
import { buildWheels, buildInterior, buildDriver, buildSteeringWheel } from './fittings/build.js';
import { setFromParts } from './index.js';

/** For the game: groups that move on their own stay separate. */
export function buildCarSet(id = 'kaze') {
  if (id === 'kuro') return setFromParts(buildCarA());
  return { body: buildBody(), interior: buildInterior(), driver: buildDriver(), steeringWheel: buildSteeringWheel(), wheels: buildWheels() };
}
/** For the viewer: everything in its rest position. */
export function buildCar() {
  const s = buildCarSet('kaze'), [x, y, z] = s.steeringWheel.pivot;
  const steering = s.steeringWheel.parts.map(p => ({ ...p, geometry: p.geometry.clone().translate(x, y, z) }));
  return { parts: [...s.body, ...s.interior, ...s.driver, ...steering], wheels: s.wheels.map(w => ({ position: w.position, parts: [...w.spin, ...w.fixed] })) };
}
