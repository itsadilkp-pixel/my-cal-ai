import { task } from '@trigger.dev/sdk';

// Relative import on purpose: Trigger.dev bundles this file with its own
// resolver, which does not know Metro's `@/` alias.
import {
  deleteClerkUser,
  upsertClerkUser,
  type ClerkUserDeletePayload,
  type ClerkUserSyncPayload,
} from '../db/users';

export const clerkUserCreated = task({
  id: 'clerk-user-created',
  run: async (payload: ClerkUserSyncPayload) => upsertClerkUser(payload),
});

export const clerkUserUpdated = task({
  id: 'clerk-user-updated',
  run: async (payload: ClerkUserSyncPayload) => upsertClerkUser(payload),
});

export const clerkUserDeleted = task({
  id: 'clerk-user-deleted',
  run: async (payload: ClerkUserDeletePayload) => deleteClerkUser(payload),
});
