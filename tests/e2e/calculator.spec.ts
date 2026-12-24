// The calculator itself, keyed in on its own keypad: a sum, an equation, an integral and a graph.
// tests/unit/ checks the math in Node; here the same known answers have to come out of the page, in
// every browser of the config (on a phone screen in Safari's engine).
import type { Page } from '@playwright/test';
import { expect, test } from './standards/fixtures.ts';

const keypad = (page: Page) => page.getByRole('region', { name: 'Keypad' });

/** Presses keys of the keypad, named as they are drawn; "→" moves the caret out of a power. */
async function press(page: Page, keys: string) {
  for (const key of keys.split(' ')) {
    const name = key === '→' ? 'Move right' : key;
    await keypad(page)
      .getByRole('button', { name, exact: true })
      .or(keypad(page).getByTitle(name, { exact: true }))
      .first()
      .click();
  }
}

const mode = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Mode' }).getByRole('button', { name, exact: true }).click();

/** Everything the page has stored in this browser, as text. */
const saved = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<string>((resolve, reject) => {
        const open = indexedDB.open('kalculator');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const all = open.result.transaction('kv').objectStore('kv').getAll();
          all.onerror = () => reject(all.error);
          all.onsuccess = () => {
            open.result.close();
            resolve(JSON.stringify(all.result));
          };
        };
      }),
  );

const result = (page: Page) => page.locator('.k-display .k-result').last();

test('a sum follows the order of operations and is still there after a reload', async ({
  page,
  problems,
}) => {
  await page.goto('./');
  await press(page, '2 + 3 × 4 =');
  await expect(result(page)).toContainText('= 14');
  // The page stores its work a moment after the last change.
  await expect.poll(() => saved(page)).toContain('"result":"14"');
  await page.reload();
  await expect(result(page)).toContainText('= 14');
  expect(problems).toEqual([]);
});

test('an equation gives both of its roots', async ({ page }) => {
  await page.goto('./');
  await mode(page, 'SOLVE');
  await press(page, 'x ^ 2 → − 4 =');
  const roots = page.locator('.k-display .k-roots').last().locator('span');
  await expect(roots).toHaveText([/=\s*−2$/, /=\s*2$/]);
});

test('an integral between two typed bounds', async ({ page }) => {
  await page.goto('./');
  await mode(page, '∫dx');
  await press(page, 'x ^ 2');
  await page.getByLabel('lower bound / point a').fill('0');
  await page.getByLabel('upper bound b').fill('3');
  await page.getByTitle('∫ from a to b').click();
  await expect(result(page)).toContainText(/= 9$/);
});

test('a graph is drawn and changes when it is zoomed', async ({ page }) => {
  await page.goto('./');
  await mode(page, 'GRAPH');
  await press(page, 'x ^ 2 =');
  const graph = page.getByRole('dialog', { name: 'Graph' });
  if (!(await graph.isVisible())) await page.getByRole('button', { name: /^View graph/ }).click();
  const canvas = graph.locator('canvas');
  /** The number of different colors on the canvas, and the picture itself. */
  const drawn = () =>
    canvas.evaluate((c: HTMLCanvasElement) => {
      const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height);
      const colors = new Set<number>();
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) {
        const color = (data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!;
        colors.add(color);
        sum = (sum * 31 + color) | 0;
      }
      return { colors: colors.size, sum };
    });
  await expect.poll(async () => (await drawn()).colors).toBeGreaterThan(5);
  const before = (await drawn()).sum;
  await graph.getByTitle('Zoom in').click();
  await expect.poll(async () => (await drawn()).sum).not.toBe(before);
});
