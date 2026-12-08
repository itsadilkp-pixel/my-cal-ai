import { verifyToken } from '@clerk/backend';

export async function getAuthUserId(request: Request): Promise<string | null> {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey || !/^sk_(test|live)_/.test(secretKey)) {
    throw new Error('Set CLERK_SECRET_KEY in the server environment.');
  }

  const token = /^Bearer[ \t]+(\S+)$/i.exec(request.headers.get('authorization')?.trim() ?? '')?.[1];
  if (!token) return null;

  try {
    const { data } = await verifyToken(token, { secretKey });
    if (typeof data !== 'object' || data === null || !('sid' in data) || typeof data.sid !== 'string' || !data.sid) return null;
    return 'sub' in data && typeof data.sub === 'string' && data.sub ? data.sub : null;
  } catch {
    return null;
  }
}

export const unauthorized = () => Response.json({ error: 'Unauthorized' }, { status: 401 });
