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

## Facts on name cards

Every fact shown to players needs a source here. None yet; they start in step 5.

| Landmark | Fact | Source |
|---|---|---|
