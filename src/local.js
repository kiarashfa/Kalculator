// ═══════════════════════════════════════════════════════════════════════════
// What every part of the app needs to know about the visitor without opening
// the database: a copy of the profile (so the header paints at once, with no
// flash of "signed out"), when this browser last changed anything, and the
// cloud connection (see lib/cloud/). All of it lives in this browser's localStorage only; the
// profile itself and the documents are in IndexedDB (docStore.js).
// ═══════════════════════════════════════════════════════════════════════════
import { cloudConfig } from './lib/cloud/config.ts';
import { cleanProfile } from './workspace.js';

export const PROFILE_KEY = 'kalculator.profile';
export const CHANGED_KEY = cloudConfig.keys.changed;
/** Fired on window in this tab; other tabs see the localStorage write as a `storage` event. */
export const CHANGED_EVENT = cloudConfig.events.changed;

export function readJson(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeJson(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be blocked; the header then simply shows the signed out button.
  }
}

const fire = (name) => {
  try {
    dispatchEvent(new CustomEvent(name));
  } catch {
    /* not in a browser */
  }
};

export const profileMirror = () => cleanProfile(readJson(PROFILE_KEY));
export function writeProfileMirror(profile) {
  writeJson(PROFILE_KEY, profile);
  fire(CHANGED_EVENT);
}

/** Records that this browser now holds changes the cloud copy may not have. */
export function markChanged() {
  writeJson(CHANGED_KEY, Date.now());
  fire(CHANGED_EVENT);
}
export function forgetChanges() {
  writeJson(CHANGED_KEY, null);
  fire(CHANGED_EVENT);
}
export const changedAt = () => Number(readJson(CHANGED_KEY)) || 0;

/** Calls `fn` whenever the profile, the documents or the cloud state change, here or in another tab. */
export function onLocalChange(fn) {
  const onStorage = (e) => {
    if (e.key === null || [PROFILE_KEY, CHANGED_KEY, cloudConfig.keys.cloud].includes(e.key)) fn();
  };
  addEventListener(CHANGED_EVENT, fn);
  addEventListener(cloudConfig.events.cloud, fn);
  addEventListener('storage', onStorage);
  return () => {
    removeEventListener(CHANGED_EVENT, fn);
    removeEventListener(cloudConfig.events.cloud, fn);
    removeEventListener('storage', onStorage);
  };
}
