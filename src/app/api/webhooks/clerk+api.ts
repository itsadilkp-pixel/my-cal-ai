import type { UserJSON } from '@clerk/backend';
import { verifyWebhook } from '@clerk/backend/webhooks';
import { idempotencyKeys, tasks } from '@trigger.dev/sdk';

// Type-only: the task bodies must never be bundled into the Expo server.
import type {
  clerkUserCreated,
  clerkUserDeleted,
  clerkUserUpdated,
} from '@/trigger/clerk-users';

function primaryEmail(data: UserJSON): string | null {
  return (
    data.email_addresses.find((email) => email.id === data.primary_email_address_id)
      ?.email_address ??
    data.email_addresses[0]?.email_address ??
    null
  );
}

function eventAt(updatedAt: number): string {
  return new Date(updatedAt).toISOString();
}

export async function POST(request: Request) {
  let event: Awaited<ReturnType<typeof verifyWebhook>>;
  try {
    event = await verifyWebhook(request);
  } catch (error) {
    console.error('Clerk webhook verification failed:', error);
    return new Response('Invalid signature', { status: 400 });
  }

  // Svix retries reuse the delivery ID. Global scope makes the retry a no-op
  // even across processes, so one delivery enqueues at most one run.
  const svixId = request.headers.get('svix-id');
  const idempotencyKey = svixId
    ? await idempotencyKeys.create(svixId, { scope: 'global' })
    : undefined;

  try {
    switch (event.type) {
      case 'user.created':
        await tasks.trigger<typeof clerkUserCreated>(
          'clerk-user-created',
          {
            clerkUserId: event.data.id,
            email: primaryEmail(event.data),
            eventAt: eventAt(event.data.updated_at),
          },
          { idempotencyKey },
        );
        break;

      case 'user.updated':
        await tasks.trigger<typeof clerkUserUpdated>(
          'clerk-user-updated',
          {
            clerkUserId: event.data.id,
            email: primaryEmail(event.data),
            eventAt: eventAt(event.data.updated_at),
          },
          { idempotencyKey },
        );
        break;

      case 'user.deleted':
        if (event.data.id) {
          await tasks.trigger<typeof clerkUserDeleted>(
            'clerk-user-deleted',
            { clerkUserId: event.data.id, eventAt: new Date().toISOString() },
            { idempotencyKey },
          );
        }
        break;
    }
  } catch (error) {
    // Let Svix retry; the delivery ID keeps the retry idempotent.
    console.error('Clerk webhook dispatch failed:', error);
    return new Response('Dispatch failed', { status: 500 });
  }

  return new Response('OK', { status: 200 });
}
