# Mithila Ride (working title)

A free 3D browser game set in the real streets of Janakpurdham, Nepal. The player rides a motorbike around the city, then drives an e-rickshaw and takes passengers to real places. It should feel like Janakpur to someone who lives there.

The build steps are in `docs/BUILD_PLAN.md`. Read that file at the start of every session.

## How to work

1. Work on **one step at a time**. Never start the next step until the owner says so.
2. Before coding a step, give a short plan: what you will build and which files you will touch.
3. A step is finished only when every item under its "Done when" passes. Run the checks. Do not assume.
4. At the end of a step: update the progress table in `docs/BUILD_PLAN.md`, commit, push to `origin main`, then tell the owner in plain words what to try and what to look for.
5. The owner may be new to coding. Explain in simple English, give exact commands, and avoid unexplained jargon.
6. If something fails twice, stop and explain the problem with options. Do not pile on workarounds.
7. Ask before: adding a dependency, spending money, creating an account, publishing a public website, changing the repo's visibility, or deleting the owner's files.

## Model

- Build this whole project with Claude Code on **Claude Opus 5.6**, including any subagents.
- If the session is on another model, tell the owner to type `/model opus` before you continue.

## Git and GitHub

- The owner has approved pushing this project to the one repo they gave. Push nowhere else.
- Commit small working pieces with clear messages. Push to `main` after each finished step.
- Tag each finished step: `step-1`, `step-2` and so on, and push the tag.
- Never force-push or rewrite pushed history.
- Before each push, check that no passwords, keys, `.env` files, `node_modules` or raw map cache are included.
- If GitHub asks for a login, stop and let the owner sign in. Never ask them to paste a password or token in chat.

## Never invent facts about Janakpur

- Roads, ponds and place names come from OpenStreetMap or from the owner. Do not make up a street name, temple name or location.
- If data is missing, add it to `docs/LOCAL_CHECKS.md` as a question for the owner.
- Generated filler houses are fine, but mark them `generated: true` in the data.
- Do not write Maithili or Nepali dialogue and treat it as final. Mark it `needsReview: true` until the owner or a native speaker approves it.
- The temples are living places of worship. No crashing into worshippers for laughs, no damage to temples, no jokes about deities or rituals. Players cannot ride inside temples.

## Tech stack

- Three.js, TypeScript in strict mode, and Vite. Tests use Vitest; browser checks use Playwright.
- Node 22.12 or newer.
- No game framework and no React. Menus are plain HTML and CSS over the canvas.
- Physics is our own simple arcade code. Add a physics library only if a step proves it is needed, and ask first.
- No server and no login. Save progress in `localStorage`, wrapped in try/catch.

## Folder structure

```
docs/       BUILD_PLAN.md, LOCAL_CHECKS.md, GAME_DESIGN.md
scripts/    map download and conversion (run by hand, not in the game)
public/     models, textures, sounds
src/
  core/     game loop, settings, save, asset loading
  player/   vehicles, controls, camera, collision
  world/    roads, buildings, ponds, landmarks, sky
  life/     traffic, people, animals
  missions/ passenger trips and discovery
  ui/       HUD, minimap, menus, touch controls
  data/     converted map and dialogue (JSON)
tests/
```

## World rules

- 1 unit = 1 metre. +X is east, -Z is north, +Y is up.
- The origin (0, 0, 0) is Janaki Mandir: latitude 26.73056, longitude 85.92556.
- Janakpur is on the flat Terai plain, so the ground is flat. Do not add hills, and do not put a Himalayan skyline in by default.
- Traffic drives on the **left**.

## Code rules

- Keep game logic (bike movement, map conversion, missions) separate from Three.js drawing, so it can be tested.
- Movement uses delta time. The game must behave the same at 30 and 120 frames per second.
- Use a seeded random generator for anything placed in the world, so the city is the same on every load.
- Put tuning numbers (speed, grip, camera distance) in one settings file per system.
- Prefer small files with one clear job.

## Performance limits

| | Cheap Android phone | Laptop |
|---|---|---|
| Frame rate | 30 fps or better | 60 fps |
| Draw calls | under 150 | under 400 |
| Triangles on screen | under 300,000 | under 1,500,000 |
| First download | under 15 MB | under 30 MB |

- Use InstancedMesh for anything repeated: houses, trees, lamps, people.
- Merge static geometry in 200 m tiles, and hide tiles that are far away.
- Models are GLB. Compress textures and meshes before launch.
- Offer Low, Medium and High quality. Phones start on Low.

## Licences

- Show "© OpenStreetMap contributors" in the game with a link to openstreetmap.org/copyright.
- Every model, texture, font and sound needs a licence that allows use in a public game. Record the source, author and licence in `CREDITS.md` **when you add it**.
- Do not copy code, art, text or models from Yatra: Kathmandu or any other game.
- Do not copy Google Maps or Street View images into the game.
- Use invented names for shops, and generic vehicles without brand logos.

## Commands to set up in step 1

```
npm run dev        play locally
npm run build      type-check and production build
npm test           unit tests
npm run test:e2e   browser smoke test
npm run map        download and convert the Janakpur map
```

Before every commit, `npm run build` and `npm test` must pass.
