/** Look of the land, sky and sun. Distances are in metres. */
export const GROUND = {
  size: 2000,
  color: 0xa8916b,
} as const;

export const SKY = {
  radius: 1500,
  /** Pale, dusty haze where the sky meets the flat plain. */
  horizonColor: 0xd9d3c3,
  zenithColor: 0x6f9fc8,
  hazeStart: 120,
  hazeEnd: 850,
} as const;

export const SUN = {
  color: 0xfff0d4,
  intensity: 3.6,
  /** Direction from the scene towards the sun: east, mid-morning. */
  direction: [0.8, 0.7, 0.2],
  distance: 60,
  /** Half the width of the area that receives shadows. */
  shadowRange: 20,
  /** Soft light from the sky, paler than the sky itself so shadows are not blue. */
  skyLightColor: 0xdfe6ea,
  skyLightIntensity: 1.5,
} as const;

export const TEST_BOX = {
  size: 2,
  color: 0xb4532f,
} as const;
