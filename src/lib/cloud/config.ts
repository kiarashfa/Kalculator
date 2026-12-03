// Cloud save settings of this app. The cloud code itself is shared (types.ts, engine.ts, ...).
// Keep this file small: pages that only show the dot import it. Never rename the file or the
// keys: visitors who connected a cloud already have saves and settings under these names.

import type { CloudConfig } from './types.ts';

const CHANGED_KEY = 'kalculator.changed';

// The ids come from the build (vite.config.js): GOOGLE_CLIENT_ID and DROPBOX_APP_KEY.
declare const __GOOGLE_CLIENT_ID__: string | undefined;
declare const __DROPBOX_APP_KEY__: string | undefined;

export const cloudConfig: CloudConfig = {
  fileName: 'kalculator-save.json',
  keys: { cloud: 'kalculator.cloud', changed: CHANGED_KEY, pkce: 'kalculator.dropbox.pkce' },
  events: { cloud: 'kalculator:cloud', changed: 'kalculator:changed' },
  googleClientId: typeof __GOOGLE_CLIENT_ID__ === 'string' ? __GOOGLE_CLIENT_ID__ : '',
  dropboxAppKey: typeof __DROPBOX_APP_KEY__ === 'string' ? __DROPBOX_APP_KEY__ : '',
  // Must match a redirect URI registered with the Dropbox app exactly (the app's own address).
  redirectUri: () => new URL(import.meta.env.BASE_URL, location.origin).href,
  // local.js stamps this number (ms) when the documents or the profile change.
  changedAt: () => {
    try {
      return Number(JSON.parse(localStorage.getItem(CHANGED_KEY) ?? 'null')) || 0;
    } catch {
      return 0;
    }
  },
};
