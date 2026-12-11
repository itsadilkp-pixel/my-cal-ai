import { getAuthUserId, unauthorized } from '@/lib/server-auth';

// Staged in Part 4: authenticated and explicitly empty. Part 5 replaces the body
// with the date-filtered read (IANA day bucketing in Postgres, newest first).

export async function GET(request: Request) {
  const clerkUserId = await getAuthUserId(request);
  if (!clerkUserId) return unauthorized();

  return Response.json({ meals: [] });
}