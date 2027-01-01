import { Group, type Texture } from 'three';
import { createBarriers } from './barriers';
import { Buildings } from './buildings';
import type { CityData } from './cityData';
import { createGroundPaint } from './groundPaint';
import { createPonds } from './ponds';

/** The drawn city. */
export class City {
  readonly root = new Group();
  private readonly buildings: Buildings;

  constructor(data: CityData, skyReflection: Texture) {
    this.buildings = new Buildings(data);
    this.root.name = 'city';
    this.root.add(
      createGroundPaint(data),
      createPonds(data, skyReflection),
      this.buildings.root,
      createBarriers(data),
    );
  }

  update(x: number, z: number): void {
    this.buildings.update(x, z);
  }
}
