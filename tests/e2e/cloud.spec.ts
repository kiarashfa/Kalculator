// Cloud save in a real browser. Dropbox, Google sign-in and Drive are faked at the network
// (cloud-stub.ts, shared with the other projects), so no test reaches a real cloud.
//
// A cloud button only shows when the build has its ids, so build with test ones first:
//   GOOGLE_CLIENT_ID=test DROPBOX_APP_KEY=test npm run build
//   npm run test:e2e
import type { Page } from '@playwright/test';
import { dropboxReturnScript, stubCloud } from './cloud-stub.ts';
import { expect, test } from './standards/fixtures.ts';

const FILE = 'kalculator-save.json';
const PKCE = 'kalculator.dropbox.pkce';

const stored = async (page: Page, key: string) =>
  JSON.parse((await page.evaluate((k) => localStorage.getItem(k), key)) ?? 'null');

/** A browser that just came back from Dropbox and has saved its profile to the fake cloud. */
async function connected(page: Page) {
  const cloud = await stubCloud(page);
  await page.addInitScript(...dropboxReturnScript({ pkceKey: PKCE }));
  await page.goto('?code=code-1&state=state-1');
  // Connecting is also signing in: the profile is named after the account, then saved.
  await expect
    .poll(() => cloud.uploads.some((u) => JSON.parse(u).profile?.name === 'Sam Kade'), {
      timeout: 25_000,
    })
    .toBe(true);
  return cloud;
}

test.describe('cloud save', () => {
  test('coming back from Dropbox connects it and uploads the save', async ({ page, baseURL }) => {
    const cloud = await connected(page);
    expect(cloud.tokenBodies[0]).toMatch(/code_verifier=verifier-1/);
    await expect(page).toHaveURL(baseURL ?? '', { timeout: 10_000 });
    const state = await stored(page, 'kalculator.cloud');
    expect(state.provider).toBe('dropbox');
    expect(state.refresh).toBe('refresh-1');
    expect(state.account.email).toBe('sam@example.com');
    expect(cloud.files.get(FILE)).toBeTruthy();
  });

  test('an answer that does not belong to this browser connects nothing', async ({ page }) => {
    await stubCloud(page);
    await page.goto('?code=code-1&state=someone-else');
    await expect(page.getByText('does not belong to this browser')).toBeVisible();
    expect(await stored(page, 'kalculator.cloud')).toBeNull();
  });

  test('a save from another device is merged in, not overwritten', async ({ page }) => {
    const cloud = await connected(page);
    const mine = JSON.parse(cloud.uploads.at(-1) ?? '{}');
    // The laptop saved a newer profile name.
    cloud.put(
      FILE,
      JSON.stringify({
        ...mine,
        profile: { ...mine.profile, name: 'From the laptop', updatedAt: Date.now() + 1_000_000 },
      }),
    );
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    await expect
      .poll(async () => (await stored(page, 'kalculator.profile'))?.name, { timeout: 25_000 })
      .toBe('From the laptop');
  });

  test('when Dropbox needs you again the status says so', async ({ page }) => {
    const cloud = await connected(page);
    cloud.revoked = true;
    await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('kalculator.cloud') ?? '{}');
      localStorage.setItem(
        'kalculator.cloud',
        JSON.stringify({ ...s, token: { access: 'old', expires: 1 } }),
      );
      localStorage.setItem('kalculator.changed', String(Date.now() + 60_000));
    });
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    await expect
      .poll(async () => (await stored(page, 'kalculator.cloud'))?.problem, { timeout: 25_000 })
      .toBe('auth');
  });
});
