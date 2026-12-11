import { verifyToken } from '@clerk/backend';

/**
 * The Clerk identity behind a bearer token, or null when there is none.
 * A token is accepted only when `verifyToken` verified it and it names an
 * active session for a user; anything else is treated as unauthenticated.
 */
export async function getAuthUserId(request: Request): Promise<string | null> {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey || !/^sk_(test|live)_/.test(secretKey)) {
    throw new Error('Set CLERK_SECRET_KEY in the server environment.');
  }

  const token = /^Bearer[ \t]+(\S+)$/i.exec(request.headers.get('authorization')?.trim() ?? '')?.[1];
  if (!token) return null;

  let claims: Record<string, unknown> | undefined;
  try {
    const verified = await verifyToken(token, { secretKey });
    // `verifyToken` resolves to the claims themselves; older shapes wrap them in `data`.
    claims = (verified as { data?: Record<string, unknown> }).data ?? (verified as Record<string, unknown>);
  } catch {
    return null;
  }

  if (!claims || typeof claims !== 'object') return null;
  if (typeof claims.sid !== 'string' || !claims.sid) return null;
  return typeof claims.sub === 'string' && claims.sub ? claims.sub : null;
}

export const unauthorized = () => Response.json({ error: 'Unauthorized' }, { status: 401 });