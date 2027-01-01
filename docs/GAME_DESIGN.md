# Game design

Short notes on what the game is and why. The build steps are in [BUILD_PLAN.md](BUILD_PLAN.md).

## The idea

Ride a motorbike around the real streets of Janakpurdham. Later, drive an e-rickshaw and take passengers to real places. Someone who lives there should recognise it.

## What matters most

1. **It feels like Janakpur.** Real roads, ponds and place names, checked by local people.
2. **Riding feels good.** Riding with no goal should already be fun.
3. **It runs on a cheap phone.** See the performance limits in `CLAUDE.md`.
4. **Respect.** The temples are living places of worship. No damage, no jokes about deities or rituals, and no riding inside temples.

## World

- 1 unit is 1 metre. +X is east, -Z is north, +Y is up.
- The centre of the world is Janaki Mandir: latitude 26.73056, longitude 85.92556.
- The ground is flat, and traffic keeps left.

## Decisions

| Step | Decision | Why |
|---|---|---|
| 1 | Pale haze at the horizon | It hides the far edge of the flat ground, and far objects can fade out instead of popping |
| 1 | One frame never counts as more than 0.1 seconds of movement | Coming back to a paused tab will not make vehicles jump |
| 2 | Movement runs in fixed steps, 120 each second, and the picture is blended between them | The ride is the same on a slow phone and a fast laptop |
| 2 | Strong pull up to about 30 km/h, then slower up to 70 | City speed is easy to reach, and top speed needs a long road |
| 2 | S and the phone's Brake button brake first, then reverse after a short pause. Space only brakes | A hard brake should not roll the bike backwards by surprise |
| 2 | Hits steeper than 40 degrees stop the bike. Shallower hits slide along | Narrow lanes should be forgiving |
| 2 | After a hit, holding Go and steering swings the back of the bike round | The player should never feel stuck |
| 3 | The map is a square reaching 1 km from Janaki Mandir, with striped barriers where roads leave it | The player always knows where the edge is |
| 3 | A road with no width in the map gets one from its type, and narrows where houses stand close | Lanes stay rideable without moving any house |
| 3 | Buildings drawn on top of a road or in a pond are left out | Every rideable road is open. `npm run map` prints how many |
| 3 | Heights with no number in the map are guessed and marked `floorsGuessed` in the data | Guesses are never mistaken for facts |
| 3 | Names of private homes, shops, banks and hotels are not used | Privacy, and the rule about invented shop names |
| 3 | Ponds and buildings are solid, including temples | Nobody rides into a temple or a holy pond |
| 3 | R puts the bike back on the nearest road, not at the start | The city is large, and losing your place is annoying |

## Tuning the bike

All the numbers are in `src/player/settings.ts`. The most useful ones:

| If the owner says | Change |
|---|---|
| It starts too slowly or too fast | `acceleration` |
| It turns too little or too much at speed | `grip` |
| It turns too little or too much when slow | `minTurnRadius` (smaller is tighter) |
| Steering feels twitchy or lazy | `steerRateSlow` and `steerRateFast` |
| The camera swings too much or feels stiff | `turnRate` under `chase` |

## Facts on name cards

Every fact shown to players needs a source here. None yet; they start in step 5.

| Landmark | Fact | Source |
|---|---|---|
