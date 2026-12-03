// What this app saves to the cloud and how a cloud copy is merged in: the workspace
// (documents and profile, docStore.js). Loaded on demand with the cloud code.

import { recomputeDoc } from '../../compute.js';
import * as Store from '../../docStore.js';
import {
  cleanName,
  describeMerge,
  NAME_MAX,
  parseWorkspace,
  serializeWorkspace,
} from '../../workspace.js';
import { CloudError } from './errors.ts';
import type { Account, CloudAdapter } from './types.ts';

/** The summary is the text for the visitor: "2 new documents". */
export const adapter: CloudAdapter<string> = {
  async exportText() {
    const ws = await Store.readWorkspace();
    return ws.docs.length || ws.profile ? serializeWorkspace(ws) : null;
  },
  async importText(text) {
    const parsed = parseWorkspace(text);
    if (!parsed.ok) throw new CloudError('unreadable', { params: { reason: parsed.error } });
    const plan = await Store.mergeWorkspace(parsed.workspace, {
      prepare: recomputeDoc,
      fromCloud: true,
    });
    return { imported: describeMerge(plan) || null, localAhead: plan.localAhead };
  },
  /** Connecting is also signing in: a browser with no profile gets one named after the account. */
  async connected(account: Account | null) {
    if (await Store.readProfile()) return;
    const name = cleanName(account?.name || account?.email?.split('@')[0] || 'You').slice(
      0,
      NAME_MAX,
    );
    const now = Date.now();
    await Store.saveProfile({ name, picture: null, createdAt: now, updatedAt: now });
  },
};
