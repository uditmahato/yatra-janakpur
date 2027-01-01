/** Tuning numbers for the motorbike. Metres, seconds and radians. */
const KMH = 1 / 3.6;

export const BIKE = {
  topSpeed: 70 * KMH,
  /** Pull when starting off. It fades as speed rises: brisk to 30 km/h, then slower. */
  acceleration: 4.6,
  /** Speed at which the pull would fade to nothing. Keep it above the top speed. */
  fadeSpeed: 78 * KMH,
  brakePower: 8.5,
  /** Slowing down when no key is pressed. */
  coastSlowdown: 1.6,
  reverseSpeed: 9 * KMH,
  reverseAcceleration: 2.5,
  /** Short stop between braking and reversing, so a hard brake does not roll back. */
  reverseDelay: 0.25,

  /** Tightest turn at walking pace. */
  minTurnRadius: 2.6,
  /** Sideways grip. Higher turns tighter at speed. */
  grip: 7.5,
  /** How fast the bars follow the keys: full turns per second. */
  steerRateSlow: 5.5,
  steerRateFast: 3.2,
  leanRate: 9,
  /** Nose dive when braking, and lift when accelerating. */
  pitchPerAcceleration: 0.007,
  maxPitch: 0.07,
  pitchRate: 8,
  wheelBase: 1.3,
} as const;

export const COLLISION = {
  /** The bike is two circles, one near each wheel. */
  probeOffset: 0.7,
  probeRadius: 0.33,
  /** A wall this close already counts as touching. */
  skin: 0.02,
  /** Hits steeper than this stop the bike. Shallower hits slide along. */
  directHitAngle: (40 * Math.PI) / 180,
  /** How fast the bike straightens up along a wall. */
  alignRate: 4.5,
  /** Speed lost while rubbing on a wall. */
  scrapeSlowdown: 2.5,
  /** Lets the rider swing the bike round when it is stuck against a wall. */
  pivotRate: 2.8,
  /** Turns the bike away by itself after an off-centre hit, if the player is not steering. */
  driftRate: 1.6,
} as const;

export const CAMERA = {
  fieldOfView: 60,
  /** Extra width at top speed, for a sense of speed. */
  speedFieldOfView: 9,
  /** On tall phone screens the view is widened to show at least this much across. */
  minSideFieldOfView: 48,
  maxFieldOfView: 85,
  far: 2000,
  chase: {
    near: 0.3,
    distance: 4.4,
    speedDistance: 1.6,
    height: 2.05,
    lookHeight: 1.05,
    lookAhead: 3,
    /** Lower is lazier. Higher sticks to the bike. */
    turnRate: 5.5,
    distanceRate: 4,
    /** How fast the camera moves in when a wall is behind the bike. */
    wallRate: 18,
    wallGap: 0.35,
    minDistance: 1.3,
  },
  rider: {
    near: 0.08,
    height: 1.46,
    /** Behind the handlebars, so they stay in view. */
    forward: -0.3,
    lookDown: 0.2,
    /** How much of the bike's lean the rider's head follows. */
    leanShare: 0.45,
    steerLook: 0.1,
  },
} as const;
