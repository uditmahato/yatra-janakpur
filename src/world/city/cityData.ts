/** The shape of src/data/janakpur.json, which scripts/convert-map.mjs writes. */
export interface Names {
  en?: string;
  ne?: string;
  mai?: string;
}

export interface Road {
  id: string;
  kind: string;
  /** False for footpaths and for streets closed to motor vehicles. */
  ride: boolean;
  surface: 'asphalt' | 'concrete' | 'dirt';
  oneway?: boolean;
  names?: Names;
  /** x, z and half the width at that point, over and over. */
  points: number[];
}

/** Outlines are x, z, x, z, ... and close by themselves. */
export interface Building {
  id: string;
  kind?: 'temple';
  floors: number;
  floorsGuessed?: boolean;
  points: number[];
  holes?: number[][];
}

export interface Pond {
  id: string;
  names?: Names;
  points: number[];
  holes?: number[][];
}

export type PlaceKind =
  | 'temple'
  | 'pond'
  | 'chowk'
  | 'station'
  | 'park'
  | 'hospital'
  | 'cinema'
  | 'school'
  | 'office';

export interface Place {
  kind: PlaceKind;
  landmark?: boolean;
  names: Names;
  x: number;
  z: number;
  /** Rough radius in metres. 0 for a single point. */
  size: number;
}

export interface CityData {
  about: { source: string; licence: string; mapDate: string; reach: number };
  roads: Road[];
  buildings: Building[];
  water: Pond[];
  green: { kind: 'field' | 'wood' | 'park'; points: number[] }[];
  railways: { points: number[] }[];
  platforms: { points: number[] }[];
  places: Place[];
}

/** English where the map has it, otherwise the local name. */
export function mainName(names: Names): string {
  return names.en ?? names.ne ?? names.mai ?? '';
}

/** The name in Devanagari, if the map has one. */
export function localName(names: Names): string | undefined {
  const local = names.mai ?? names.ne;
  return local === mainName(names) ? undefined : local;
}
