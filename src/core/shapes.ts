import {
  BoxGeometry,
  type BufferGeometry,
  CapsuleGeometry,
  Color,
  Float32BufferAttribute,
  Quaternion,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type Point = readonly [x: number, y: number, z: number];

/** Paints a whole shape one colour, so many shapes can share one material. */
export function paint<T extends BufferGeometry>(geometry: T, color: number): T {
  const { r, g, b } = new Color(color);
  const count = geometry.getAttribute('position').count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colors.set([r, g, b], i * 3);
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  return geometry;
}

export function box(size: Point, at: Point, color: number, tiltX = 0): BufferGeometry {
  return paint(new BoxGeometry(...size).rotateX(tiltX).translate(...at), color);
}

/** A rounded rod between two points: tubes, arms and legs. */
export function rod(from: Point, to: Point, radius: number, color: number): BufferGeometry {
  const start = new Vector3(...from);
  const along = new Vector3(...to).sub(start);
  const length = along.length();
  const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), along.normalize());
  const middle = start.addScaledVector(along, length / 2);
  return paint(
    new CapsuleGeometry(radius, length, 3, 8)
      .applyQuaternion(turn)
      .translate(middle.x, middle.y, middle.z),
    color,
  );
}

/** Joins painted shapes into one, so they cost a single draw call. */
export function join(shapes: BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries(shapes);
  for (const shape of shapes) shape.dispose();
  return merged;
}
