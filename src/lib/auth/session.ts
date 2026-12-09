import { cookies } from 'next/headers';
import { and, eq, gt } from 'drizzle-orm';
import { db, sessions, users } from '@/lib/db';
import { randomToken, sha256 } from '@/lib/security/crypto';

const SESSION_COOKIE = 'captions_session';
const SESSION_TTL_DAYS = 14;

export type SessionUser = {
  id: string;
  email: string;
  name: string | null;
};

export async function createSession(userId: string, meta?: { ipHash?: string; userAgent?: string }) {
  const token = randomToken(32);
  const tokenHash = sha256(token);
  const csrfToken = randomToken(24);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await db.insert(sessions).values({
    userId,
    tokenHash,
    csrfToken,
    expiresAt,
    ipHash: meta?.ipHash,
    userAgent: meta?.userAgent?.slice(0, 500)
  });

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt
  });

  return { csrfToken, expiresAt };
}

export async function getCurrentSession() {
  try {
    const jar = await cookies();
    const token = jar.get(SESSION_COOKIE)?.value;
    if (!token) return null;
    const tokenHash = sha256(token);

    const rows = await db
      .select({
        sessionId: sessions.id,
        csrfToken: sessions.csrfToken,
        expiresAt: sessions.expiresAt,
        userId: users.id,
        email: users.email,
        name: users.name
      })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, new Date())))
      .limit(1);

    const row = rows[0];
    if (!row) return null;
    return {
      sessionId: row.sessionId,
      csrfToken: row.csrfToken,
      expiresAt: row.expiresAt,
      user: { id: row.userId, email: row.email, name: row.name } as SessionUser
    };
  } catch {
    // DB may be unavailable during build or before setup.
    return null;
  }
}

export async function requireUser() {
  const session = await getCurrentSession();
  if (!session) throw Object.assign(new Error('Unauthorized'), { status: 401 });
  return session;
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.delete(sessions).where(eq(sessions.tokenHash, sha256(token)));
  }
  jar.set(SESSION_COOKIE, '', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', expires: new Date(0) });
}

export async function assertCsrf(request: Request) {
  const session = await getCurrentSession();
  if (!session) throw Object.assign(new Error('Unauthorized'), { status: 401 });
  const header = request.headers.get('x-csrf-token');
  if (!header || header !== session.csrfToken) {
    throw Object.assign(new Error('CSRF token invalid'), { status: 403 });
  }
  return session;
}
