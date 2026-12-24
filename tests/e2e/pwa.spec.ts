// Where Kalculator shows installing and updating (the shared offline suite tests the behavior itself).
import type { Page } from '@playwright/test';
import { expect, test } from './standards/fixtures.ts';

/** The browser offers installing: the page gets the event Chrome sends. */
async function offerInstall(page: Page) {
  await page.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
      prompt: () => Promise<void>;
    };
    event.prompt = async () => {
      (window as unknown as { prompted: boolean }).prompted = true;
    };
    window.dispatchEvent(event);
  });
}

/** The note a new version raises (the page code builds it; here only its place is tested). */
async function showUpdate(page: Page) {
  await page.evaluate(() => {
    const note = document.createElement('div');
    note.className = 'pwa-update';
    note.setAttribute('data-update', '');
    note.innerHTML =
      '<span class="pwa-update-text">A new version is ready.</span>' +
      '<button type="button" class="pwa-button pwa-primary" data-update-reload>Update now</button>' +
      '<button type="button" class="pwa-button" data-update-later>Later</button>';
    document.body.append(note);
  });
}

test('installing is a quiet row at the end of the settings panel, set in the panel type', async ({
  page,
}) => {
  await page.goto('./');
  await offerInstall(page);
  await page.getByTitle('Settings').click();
  const row = page.locator('.k-pop [data-install]');
  await expect(row).toBeVisible();
  const type = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((e) => {
        const s = getComputedStyle(e);
        return `${s.fontFamily} ${s.fontSize}`;
      });
  expect(await type('.k-pop .pwa-install')).toBe(await type('.k-pop .k-toggle'));
  await row.click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { prompted?: boolean }).prompted))
    .toBe(true);
  await expect(row).toBeHidden();
});

test('the install row is not there until the browser offers installing', async ({
  page,
  isMobile,
  browserName,
}) => {
  test.skip(isMobile && browserName === 'webkit', 'an iPhone has its own way, tested below');
  await page.goto('./');
  await page.getByTitle('Settings').click();
  await expect(page.locator('.k-pop')).toBeVisible();
  await expect(page.locator('[data-install]')).toHaveCount(0);
});

test('on an iPhone the install row says how to add the app to the Home Screen', async ({
  page,
  isMobile,
  browserName,
}) => {
  test.skip(!isMobile || browserName !== 'webkit', 'only an iPhone installs through Share');
  await page.goto('./');
  await page.getByTitle('Settings').click();
  await page.locator('.k-pop [data-install]').click();
  await expect(page.locator('.k-pop [data-install-hint]')).toHaveText(
    'Tap the Share button, then Add to Home Screen.',
  );
  await expect(page.locator('.k-pop [data-install-hint]')).toBeVisible();
});

test('on a wide screen the update note sits over the typing pane, not the keypad', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'the phone layout is tested below');
  await page.goto('./');
  await showUpdate(page);
  const box = await page.locator('[data-update]').boundingBox();
  const pane = await page.locator('.k-display').boundingBox();
  expect(box && pane).toBeTruthy();
  expect(box!.x).toBeGreaterThanOrEqual(pane!.x);
  expect(box!.x + box!.width).toBeLessThanOrEqual(pane!.x + pane!.width);
  expect(box!.y + box!.height).toBeLessThanOrEqual(800);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('the update note is a card along the bottom', async ({ page }) => {
    await page.goto('./');
    await showUpdate(page);
    const box = await page.locator('[data-update]').boundingBox();
    expect(box!.x).toBeGreaterThan(0);
    expect(box!.width).toBeGreaterThan(300);
    expect(box!.y + box!.height).toBeGreaterThan(780);
  });

  test('installing is in the settings panel here too', async ({ page }) => {
    await page.goto('./');
    await offerInstall(page);
    await page.getByTitle('Settings').click();
    await expect(page.locator('.k-pop [data-install]')).toBeVisible();
  });
});
