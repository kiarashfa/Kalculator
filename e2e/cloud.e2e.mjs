// Cloud save in a real browser. Dropbox, Google sign-in and Drive are faked at the network
// (cloud-stub.ts, shared with the other projects), so no test reaches a real cloud.
//
//   GOOGLE_CLIENT_ID=test DROPBOX_APP_KEY=test npm run build
//   npm run test:e2e   (node --test e2e/*.e2e.mjs)
//
// Needs Google Chrome (the library drives the installed browser) and a build made with the two
// ids above (a cloud button only shows when its id is set). Uses the preview port (4321).
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { after, before, describe, test } from 'node:test';
import { chromium } from 'playwright-core';
import { dropboxReturnScript, stubCloud } from './cloud-stub.ts';

const BASE = 'http://localhost:4321/Kalculator/';
const FILE = 'kalculator-save.json';
const PKCE = 'kalculator.dropbox.pkce';

let server;
let browser;

before(async () => {
  server = spawn('npx', ['vite', 'preview'], { shell: true, stdio: 'ignore' });
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(BASE)).ok) break;
    } catch {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  browser = await chromium.launch({ channel: 'chrome' });
});
after(async () => {
  await browser?.close();
  if (server) spawn('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
});

const until = async (check, ms = 25000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return;
    await new Promise((r) => setTimeout(r, 200));
  }
  assert.fail('timed out waiting');
};
const stored = async (page, key) =>
  JSON.parse((await page.evaluate((k) => localStorage.getItem(k), key)) ?? 'null');

/** A browser that just came back from Dropbox and has saved its profile to the fake cloud. */
async function connected() {
  const page = await (await browser.newContext()).newPage();
  const cloud = await stubCloud(page);
  await page.addInitScript(...dropboxReturnScript({ pkceKey: PKCE }));
  await page.goto(`${BASE}?code=code-1&state=state-1`);
  // Connecting is also signing in: the profile is named after the account, then saved.
  await until(() => cloud.uploads.some((u) => JSON.parse(u).profile?.name === 'Sam Kade'));
  return { page, cloud };
}

describe('cloud save', () => {
  test('coming back from Dropbox connects it and uploads the save', async () => {
    const { page, cloud } = await connected();
    assert.match(cloud.tokenBodies[0], /code_verifier=verifier-1/);
    assert.equal(page.url(), BASE, 'the code leaves the address');
    const state = await stored(page, 'kalculator.cloud');
    assert.equal(state.provider, 'dropbox');
    assert.equal(state.refresh, 'refresh-1');
    assert.equal(state.account.email, 'sam@example.com');
    assert.ok(cloud.files.get(FILE));
    await page.close();
  });

  test('an answer that does not belong to this browser connects nothing', async () => {
    const page = await (await browser.newContext()).newPage();
    await stubCloud(page);
    await page.goto(`${BASE}?code=code-1&state=someone-else`);
    await page.getByText('does not belong to this browser').waitFor();
    assert.equal(await stored(page, 'kalculator.cloud'), null);
    await page.close();
  });

  test('a save from another device is merged in, not overwritten', async () => {
    const { page, cloud } = await connected();
    const mine = JSON.parse(cloud.uploads.at(-1));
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
    await until(async () => (await stored(page, 'kalculator.profile'))?.name === 'From the laptop');
    await page.close();
  });

  test('when Dropbox needs you again the status says so', async () => {
    const { page, cloud } = await connected();
    cloud.revoked = true;
    await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('kalculator.cloud'));
      localStorage.setItem(
        'kalculator.cloud',
        JSON.stringify({ ...s, token: { access: 'old', expires: 1 } }),
      );
      localStorage.setItem('kalculator.changed', String(Date.now() + 60_000));
    });
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    await until(async () => (await stored(page, 'kalculator.cloud'))?.problem === 'auth');
    await page.close();
  });
});
