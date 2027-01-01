import { expect, test, type Page } from '@playwright/test';

type Rgb = [number, number, number];

/** Reads pixel colours from a screenshot. Points are fractions of the screen. */
async function readPixels(page: Page, points: [number, number][]): Promise<Rgb[]> {
  const image = (await page.screenshot()).toString('base64');
  return page.evaluate(
    async ({ image, points }) => {
      const picture = new Image();
      picture.src = `data:image/png;base64,${image}`;
      await picture.decode();
      const canvas = document.createElement('canvas');
      canvas.width = picture.width;
      canvas.height = picture.height;
      const context = canvas.getContext('2d')!;
      context.drawImage(picture, 0, 0);
      return points.map(([x, y]) => {
        const data = context.getImageData(x * picture.width, y * picture.height, 1, 1).data;
        return [data[0], data[1], data[2]] as [number, number, number];
      });
    },
    { image, points },
  );
}

/** Collects every error the page reports. */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

const speedOf = async (page: Page): Promise<number> =>
  Number(await page.getByTestId('speed').textContent());

/** Opens the game and waits for the city. */
async function openGame(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.locator('#loading')).toHaveCount(0);
}

test('the scene draws and the F3 panel works', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page);
  const panel = page.getByTestId('debug-panel');
  await expect(panel).toBeHidden();

  await page.keyboard.press('F3');
  await expect(panel).toBeVisible();
  await expect(page.getByTestId('fps')).toHaveText(/^[1-9]\d* fps$/);
  await expect(page.getByTestId('draw-calls')).toHaveText(/^[1-9]/);
  await expect(page.getByTestId('triangles')).toHaveText(/^[1-9]/);
  await page.keyboard.press('F3');
  await expect(panel).toBeHidden();

  // The bike starts in the middle of the picture, seen from behind.
  const [sky, road, shirt] = await readPixels(page, [
    [0.3, 0.05],
    [0.8, 0.6],
    [0.5, 0.56],
  ]);
  expect(sky![2], 'sky is blue').toBeGreaterThan(sky![0]);
  expect(Math.max(...sky!), 'road is darker than the sky').toBeGreaterThan(Math.max(...road!));
  expect(shirt![2], 'rider has a blue shirt').toBeGreaterThan(shirt![0] * 1.5);
  expect(errors).toEqual([]);
});

test('the keyboard rides, brakes, reverses, sounds the horn and resets', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page);
  expect(await speedOf(page)).toBe(0);

  await page.keyboard.down('w');
  await expect.poll(() => speedOf(page)).toBeGreaterThan(30);
  await page.keyboard.press('h');
  await page.keyboard.press('c');
  await page.keyboard.up('w');

  await page.keyboard.down('Space');
  await expect.poll(() => speedOf(page)).toBe(0);
  await page.keyboard.up('Space');

  await page.keyboard.down('ArrowDown');
  await expect.poll(() => speedOf(page)).toBeGreaterThan(5);
  await page.keyboard.press('r');
  await page.keyboard.up('ArrowDown');
  await expect.poll(() => speedOf(page)).toBe(0);
  expect(errors).toEqual([]);
});

test('the map, place names and map credit are on screen', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page);
  await expect(page.getByTestId('place')).toHaveText('Janaki Mandir');
  await expect(page.getByTestId('street')).toHaveText('Janki Road');
  await expect(page.getByTestId('edge')).toBeHidden();

  const credit = page.getByRole('link', { name: '© OpenStreetMap contributors' });
  await expect(credit).toBeVisible();
  await expect(credit).toHaveAttribute('href', 'https://www.openstreetmap.org/copyright');

  const bigMap = page.getByTestId('big-map');
  await page.keyboard.press('m');
  await expect(bigMap).toBeVisible();

  // The ride waits while the map is open.
  await page.keyboard.down('w');
  await page.waitForTimeout(600);
  expect(await speedOf(page)).toBe(0);
  await page.keyboard.up('w');

  await page.keyboard.press('m');
  await expect(bigMap).toBeHidden();
  await page.getByTestId('minimap').click();
  await expect(bigMap).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(bigMap).toBeHidden();

  // Space must brake, not open the map again.
  await page.keyboard.press('Space');
  await expect(bigMap).toBeHidden();
  expect(errors).toEqual([]);
});

test('a failed download explains what to do', async ({ page }) => {
  // On the dev server the map's address is also a small script, which must still load.
  const isMap = (url: URL): boolean => url.pathname.endsWith('.json') && url.search === '';
  await page.route(isMap, (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('#loading')).toContainText('could not be loaded');
});

test.describe('on a touch screen', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('two thumbs can steer and ride at the same time', async ({ page, context }) => {
    const errors = watchErrors(page);
    await openGame(page);
    const go = page.getByTestId('touch-go');
    const steer = page.getByTestId('touch-steer');
    await expect(go).toBeVisible();

    const centreOf = async (target: typeof go): Promise<{ x: number; y: number }> => {
      const area = (await target.boundingBox())!;
      return { x: area.x + area.width / 2, y: area.y + area.height / 2 };
    };
    const right = { ...(await centreOf(go)), id: 1 };
    const left = { ...(await centreOf(steer)), id: 2 };
    const moved = { ...left, x: left.x + 50 };
    const fingers = await context.newCDPSession(page);
    const touch = (type: string, touchPoints: (typeof right)[]): Promise<unknown> =>
      fingers.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints });

    await touch('touchStart', [right]);
    await touch('touchStart', [right, left]);
    await touch('touchMove', [right, moved]);
    await expect(go).toHaveClass(/is-held/);
    await expect(steer).toHaveClass(/is-held/);
    await expect.poll(() => speedOf(page)).toBeGreaterThan(20);

    await touch('touchEnd', []);
    await expect(go).not.toHaveClass(/is-held/);
    await expect.poll(() => speedOf(page)).toBeLessThan(10);
    expect(errors).toEqual([]);
  });
});
