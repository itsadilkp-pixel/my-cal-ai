import { sql } from 'drizzle-orm';

import { db } from './index';
import { clerkIdentities, users } from './schema';

// Server-only. Shared by the Clerk webhook workers and, from Part 4, the
// authenticated profile upsert so both paths respect the same order rules.

export type ClerkUserSyncPayload = {
  clerkUserId: string;
  email: string | null;
  /** ISO 8601. Clerk's `data.updated_at`, or receipt time for deletions. */
  eventAt: string;
};

export type ClerkUserDeletePayload = {
  clerkUserId: string;
  eventAt: string;
};

/**
 * Applies a Clerk create/update. The marker CTE gates the write, so a
 * tombstoned ID or an event older than the last applied one never reaches
 * `users`. Only email is written; onboarding columns stay profile-owned.
 */
export async function upsertClerkUser({ clerkUserId, email, eventAt }: ClerkUserSyncPayload) {
  const { rows } = await db.execute<{ id: string }>(sql`
    with applied as (
      insert into ${clerkIdentities} (clerk_user_id, last_event_at)
      values (${clerkUserId}::text, ${eventAt}::timestamptz)
      on conflict (clerk_user_id) do update
        set last_event_at = excluded.last_event_at
        where ${clerkIdentities.deletedAt} is null
          and (${clerkIdentities.lastEventAt} is null
            or ${clerkIdentities.lastEventAt} <= excluded.last_event_at)
      returning clerk_user_id
    )
    insert into ${users} (clerk_user_id, email)
    select ${clerkUserId}::text, ${email}::text from applied
    on conflict (clerk_user_id) do update
      set email = coalesce(excluded.email, ${users.email}),
          updated_at = now()
    returning id
  `);

  return { userId: rows[0]?.id ?? null, applied: rows.length > 0 };
}

/**
 * Records the deletion marker and removes the profile in one statement, so a
 * concurrent create/update either lands before the marker or is refused by it.
 */
export async function deleteClerkUser({ clerkUserId, eventAt }: ClerkUserDeletePayload) {
  const { rows } = await db.execute<{ id: string }>(sql`
    with marker as (
      insert into ${clerkIdentities} (clerk_user_id, deleted_at, last_event_at)
      values (${clerkUserId}::text, now(), ${eventAt}::timestamptz)
      on conflict (clerk_user_id) do update
        set deleted_at = coalesce(${clerkIdentities.deletedAt}, now()),
            last_event_at = greatest(
              coalesce(${clerkIdentities.lastEventAt}, excluded.last_event_at),
              excluded.last_event_at
            )
      returning clerk_user_id
    )
    delete from ${users}
    where clerk_user_id = ${clerkUserId}::text
      and exists (select 1 from marker)
    returning id
  `);

  return { deleted: rows.length };
}
