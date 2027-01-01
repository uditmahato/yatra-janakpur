# Build plan

## Progress

| Step | Status |
|---|---|
| 1. Repo setup | built and pushed, waiting for the owner to open it |
| 2. Bike that feels good | built and pushed, waiting for the owner's phone test and five-minute ride |
| 3. Real Janakpur map | built and pushed, waiting for the owner to check the streets |
| 4. Streets and houses | not started |
| 5. Landmarks | not started |
| 6. City life | not started |
| 7. E-rickshaw and missions | not started |
| 8. Sound, light and festivals | not started |
| 9. Phone and performance | not started |
| 10. Launch | not started |

**First playable version = steps 1 to 5.** Show it to people from Janakpur before building the rest.

---

## Step 1. Repo setup

Build:
- Connect to the owner's GitHub repo, then set up Vite + TypeScript + Three.js, and the folder structure in `CLAUDE.md`
- The five npm commands in `CLAUDE.md` (`npm run map` may print "coming in step 3")
- `README.md` with exact steps to install and run, written for a beginner
- `CREDITS.md`, `docs/LOCAL_CHECKS.md`, `docs/GAME_DESIGN.md` and a `.gitignore`
- A scene with flat ground, sky, sunlight and one box
- A debug panel (F3) showing frame rate, draw calls and triangles

Done when:
- [x] `npm install` then `npm run dev` opens the scene with no console errors
- [x] Build, unit tests and the browser smoke test pass
- [x] The code is visible on GitHub, and a fresh clone installs and builds
- [ ] The owner has opened it on their own computer

## Step 2. Bike that feels good

Use a flat test area with cones and a few walls. Do not touch the map yet.

Build:
- A motorbike and rider made from simple shapes
- Throttle, brake, reverse, steering and leaning. Steering gets gentler at speed
- Keyboard: WASD or arrows, Space to brake, H for horn, C for camera, R to reset
- Touch: steering on the left, throttle and brake on the right
- A smooth chase camera, plus a rider view
- Solid walls: slide along them at a shallow angle, stop on a direct hit
- Speed display in km/h. Top speed about 70, normal city riding about 30

Done when:
- [x] Movement gives the same result at 30 and 120 fps (unit test)
- [x] The bike cannot pass through a wall at top speed (unit test)
- [ ] It works on a real phone over local Wi-Fi
- [ ] The owner has ridden for five minutes and says it feels good. Keep tuning until then

## Step 3. Real Janakpur map

Build `scripts/fetch-map.mjs`, which runs on the owner's computer:
- Query the Overpass API for a box about 1 km in each direction from Janaki Mandir
- Get roads, buildings, water (including multipolygon relations), railways, green areas and named places
- Send a clear User-Agent, make one request, and wait before retrying
- Save the raw answer in `scripts/cache/` and reuse it. Keep that folder out of Git

Build `scripts/convert-map.mjs`:
- Convert latitude and longitude to metres from the origin
- Output `src/data/janakpur.json` with roads, buildings, water, railways and places
- Keep English, Nepali and Maithili names where they exist
- Guess road width from road type when there is no width tag
- Print a report: number of roads, buildings, ponds and named places

Draw roads, ponds and plain building blocks. Add a minimap and on-screen OpenStreetMap credit.

Done when:
- [x] Unit tests cover the coordinate conversion, including that north is -Z and east is +X
- [x] A top-down screenshot has been compared with openstreetmap.org and matches
- [x] Ganga Sagar and Dhanush Sagar are present, or listed as missing in `LOCAL_CHECKS.md`
- [ ] The owner recognises the streets and can ride from Janaki Mandir to a place they know
- [x] The map report has been shown to the owner, with the gaps listed

If OpenStreetMap has too few buildings, check whether Google Open Buildings covers Janakpur and what its current licence requires. Report back before using it.

## Step 4. Streets and houses

First ask the owner for 15 to 20 of their own photos: a main road, a narrow lane, shops, house fronts, a pond edge, electric poles. Use them as reference.

Build:
- Houses with 1 to 4 floors, flat roofs, balconies, water tanks, painted walls and ground-floor shutters
- Filler houses along roads where the map has none. Never on roads, ponds, rail or temple grounds
- Different road surfaces: main road, lane and dirt track
- Electric poles and wires, tea stalls, fruit carts, trees, and steps (ghats) around ponds
- Shop signs in Devanagari with invented names, added to `LOCAL_CHECKS.md` for review
- Mithila-style wall paintings that are original designs, not copies of an artist's work

Done when:
- [ ] No building overlaps a road or pond (automatic test across the whole map)
- [ ] The city is identical after a reload
- [ ] The owner says a street screenshot looks like Janakpur, not a generic city
- [ ] Performance limits still hold

## Step 5. Landmarks

Order: 1. Janaki Mandir, 2. Vivah Mandap, 3. Ganga Sagar, 4. Dhanush Sagar, 5. Ram Mandir, 6. the railway station if it is inside the map area.

For each landmark:
- Collect owner photos from the front, sides and a distance first
- Use the position and footprint from the map data
- Take proportions from photos. Published heights for Janaki Mandir are not reliable
- Make a detailed version for close up and a simple one for far away
- Model in Blender if Claude Code can use it on this computer. Otherwise build it in code and export a GLB
- Show a name card in English and Nepali with one or two checked facts. Record the source in `GAME_DESIGN.md`

Janaki Mandir matters most. It is a three-storey white building of stone and marble, with domes, turrets, lattice windows and coloured glass. Spend the most time here, and add evening lights.

Done when:
- [ ] The owner recognises each landmark from a screenshot with no label
- [ ] The player can ride around each one without getting stuck
- [ ] Every fact on a name card has a source

**Stop here.** Let 5 to 10 people from Janakpur play. Write down what they say and fix the top five problems before step 6.

## Step 6. City life

Build:
- E-rickshaws, motorbikes, bicycles and a few buses that follow roads and keep left
- Pedestrians, pilgrims near temples, shopkeepers, and cows that block the road
- Vehicles slow down for the player and each other. Horns make people step aside
- Near misses get a spoken reaction. People are never shown injured
- Short talks with subtitles in Maithili, Nepali and English
- More life near the player, less far away

Done when:
- [ ] Traffic runs for 10 minutes with no permanent jam (automatic test)
- [ ] No vehicle drives through a building or pond
- [ ] A native speaker has approved the dialogue
- [ ] Performance limits still hold

## Step 7. E-rickshaw and missions

Build:
- A drivable e-rickshaw: slower, stable, wide turns, battery level
- Passenger trips: pick up, follow the map, drop off, get paid in rupees
- Passengers care about smooth driving, not only speed
- Earnings buy paint, decorations and a better battery. In-game money only
- A discovery log for landmarks, food stalls and viewpoints
- Free ride is always available with no timer
- Progress saves on the device

Done when:
- [ ] At least 15 different trips work from start to finish
- [ ] A new player finishes the first trip without help
- [ ] Progress survives closing the browser

## Step 8. Sound, light and festivals

Build:
- Engine, horn, market, birds and temple bells, all licensed and credited
- Day, sunset and night, with winter fog
- Festival modes the player can turn on: Chhath at the ponds and Vivah Panchami around Janaki Mandir
- Photo mode

Ask the owner to check both festivals before they are final.

Done when:
- [ ] Sound starts only after the player taps, and can be muted
- [ ] Every sound is listed in `CREDITS.md`
- [ ] The owner has approved both festivals

## Step 9. Phone and performance

Build:
- Low, Medium and High quality, chosen automatically and changeable
- Compressed models and textures, and loading by area
- A loading screen with real progress
- Clear messages for old browsers or lost graphics
- Menus readable on a small screen, in English and Nepali

Done when:
- [ ] 30 fps or better for 10 minutes on a real cheap Android phone
- [ ] No steady memory growth during a 15-minute ride
- [ ] First download is under 15 MB on phones

## Step 10. Launch

Build:
- Final name, icon, sharing image and a short trailer
- Credits page and a simple privacy note
- A "report a wrong street" link
- Hosting. Compare current free plans and their traffic limits, and let the owner choose

Done when:
- [ ] The public link works on Android, iPhone and a laptop
- [ ] Every file in `public/` is listed in `CREDITS.md`
- [ ] The owner has approved the launch

Later ideas: a larger map, the Janakpur to Jaynagar train, an Android app, and riding with friends. Do not start these before launch.
