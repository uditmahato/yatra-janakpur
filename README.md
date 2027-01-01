# Mithila Ride (working title)

A free 3D browser game set in the real streets of Janakpurdham, Nepal. You will ride a motorbike around the city, then drive an e-rickshaw and take passengers to real places.

**Right now (step 1):** the project is set up and shows a test scene with flat ground, sky, sunlight and one box. There is nothing to ride yet. The full plan is in [docs/BUILD_PLAN.md](docs/BUILD_PLAN.md).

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

Next time, you only need:

```
cd ~/yatra-janakpur
npm run dev
```

## Keys

| Key | What it does |
|---|---|
| F3 | Show or hide the debug panel: frame rate, draw calls and triangles |

On some laptops you need to press **Fn + F3**.

## All commands

| Command | What it does |
|---|---|
| `npm run dev` | Play on your computer |
| `npm run build` | Check the code and make the finished version in `dist/` |
| `npm test` | Run the unit tests |
| `npm run test:e2e` | Open the game in a hidden browser and check that it draws |
| `npm run map` | Download and convert the Janakpur map (coming in step 3) |

Before the first `npm run test:e2e`, download the test browser once:

```
npx playwright install chromium
```

## If something goes wrong

- **"running scripts is disabled on this system" (Windows):** type `npm.cmd` instead of `npm`, for example `npm.cmd run dev`.
- **"npm is not recognized":** close the terminal, open it again, and check that Node.js is installed.
- **`npm run build` crashes and says a file "does not exist; this executable may be misplaced" (Windows):** the folder path is too long. Move the game to a short path such as `C:\Users\you\yatra-janakpur` and run `npm install` again.
- **The page is blank:** update your browser, and check that hardware acceleration is turned on in its settings.

## Credits

See [CREDITS.md](CREDITS.md).
