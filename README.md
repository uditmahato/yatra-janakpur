# Mithila Ride (working title)

A free 3D browser game set in the real streets of Janakpurdham, Nepal. You will ride a motorbike around the city, then drive an e-rickshaw and take passengers to real places.

**Right now (step 3):** you can ride a motorbike through the real streets of Janakpur, about 1 km in each direction from Janaki Mandir. Roads, ponds, buildings and place names come from OpenStreetMap. Buildings are still plain blocks with guessed heights and colours. Real-looking houses, shops, trees and wires come in step 4, and the detailed temples in step 5. The full plan is in [docs/BUILD_PLAN.md](docs/BUILD_PLAN.md).

## Run it on your computer

You need to do steps 1 to 3 only once.

### 1. Install two free programs

- **Git:** https://git-scm.com/downloads
- **Node.js 22.12 or newer:** https://nodejs.org (choose the version marked "LTS")

Close and reopen your terminal after installing. On Windows, the terminal is the app called **PowerShell**. Check that both work:

```
git --version
node --version
```

Each command should print a version number.

### 2. Download the game

```
cd ~
git clone https://github.com/uditmahato/yatra-janakpur.git
cd yatra-janakpur
```

This makes a folder called `yatra-janakpur` in your home folder.

### 3. Install the parts it needs

```
npm install
```

This can take a minute or two.

### 4. Start the game

```
npm run dev
```

Your browser should open by itself. If it does not, open the address shown in the terminal, usually http://localhost:5173.

To stop the game, click the terminal and press **Ctrl + C**.

Next time, get the newest version and start it:

```
cd ~/yatra-janakpur
git pull
npm install
npm run dev
```

## Play on your phone

Your phone and computer must be on the same Wi-Fi.

1. On the computer, run this in the game's folder:

   ```
   npm run phone
   ```

2. If Windows asks about the firewall, allow Node.js for the network you are on.
3. The terminal shows a line starting with **Network**, such as `http://192.168.1.5:5173/`. Type that address into the phone's browser.

While this runs, other devices on your Wi-Fi can open the game too. Use it at home, not on public Wi-Fi, and press **Ctrl + C** when you finish.

## Controls

| Key | What it does |
|---|---|
| W or Up | Go |
| S or Down | Brake, then reverse once you have stopped |
| A and D, or Left and Right | Steer |
| Space | Brake |
| H | Horn |
| C | Change camera: behind the bike, or the rider's view |
| M | Open or close the big map. The ride waits while it is open |
| R | Put the bike back on the nearest road |
| F3 | Show or hide the debug panel: frame rate, draw calls and triangles |

You can also click the small map to open the big one.

On some laptops you need to press **Fn + F3**.

On a phone, slide your left thumb sideways to steer, and hold **Go** or **Brake** with your right thumb. Keep holding **Brake** after you stop to reverse. Tap the small map to open the big one.

## All commands

| Command | What it does |
|---|---|
| `npm run dev` | Play on your computer |
| `npm run phone` | Play on your phone over Wi-Fi |
| `npm run build` | Check the code and make the finished version in `dist/` |
| `npm test` | Run the unit tests |
| `npm run test:e2e` | Ride the game in a hidden browser and check that it works |
| `npm run map` | Convert the Janakpur map again. It downloads the map only the first time. You do not need this to play |
| `npm run map -- --fresh` | Download the newest map from OpenStreetMap, then convert it |

Before the first `npm run test:e2e`, download the test browser once:

```
npx playwright install chromium
```

## If something goes wrong

- **"running scripts is disabled on this system" (Windows):** type `npm.cmd` instead of `npm`, for example `npm.cmd run dev`.
- **"npm is not recognized":** close the terminal, open it again, and check that Node.js is installed.
- **`npm run build` crashes and says a file "does not exist; this executable may be misplaced" (Windows):** the folder path is too long. Move the game to a short path such as `C:\Users\you\yatra-janakpur` and run `npm install` again.
- **The phone cannot open the game:** check that both are on the same Wi-Fi, and that Node.js is allowed through the Windows firewall. Some guest and office Wi-Fi networks block devices from reaching each other.
- **"The city could not be loaded":** check that the terminal is still running the game, then reload the page.
- **The page is blank:** update your browser, and check that hardware acceleration is turned on in its settings.

## Credits

See [CREDITS.md](CREDITS.md).
