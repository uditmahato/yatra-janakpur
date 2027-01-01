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

test('the scene draws and the F3 panel works, with no errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/');
  const panel = page.getByTestId('debug-panel');
  await expect(panel).toBeHidden();

  await page.keyboard.press('F3');
  await expect(panel).toBeVisible();
  await expect(page.getByTestId('fps')).toHaveText(/^[1-9]\d* fps$/);
  await expect(page.getByTestId('draw-calls')).toHaveText(/^[1-9]/);
  await expect(page.getByTestId('triangles')).toHaveText(/^[1-9]/);

  await page.keyboard.press('F3');
  await expect(panel).toBeHidden();

  const [sky, box, ground] = await readPixels(page, [
    [0.5, 0.05],
    [0.5, 0.5],
    [0.5, 0.95],
  ]);
  expect(sky![2], 'sky is more blue than red').toBeGreaterThan(sky![0]);
  expect(box![0], 'box is brick red').toBeGreaterThan(box![1] * 1.5);
  expect(ground![0], 'ground is earth coloured').toBeGreaterThan(ground![2]);
  expect(ground![1], 'ground is not the box').toBeGreaterThan(box![1]);

  expect(errors).toEqual([]);
});
