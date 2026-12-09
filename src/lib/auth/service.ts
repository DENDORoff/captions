import { and, desc, eq, gt, sql } from 'drizzle-orm';
import { db, loginAttempts, subscriptions, users } from '@/lib/db';
import { hashPassword, verifyPassword } from './password';

const LOGIN_WINDOW_MINUTES = 15;
const MAX_FAILED_ATTEMPTS = 8;

export async function registerUser(input: { email: string; password: string; name?: string | null; marketingConsent: boolean; dataConsent: boolean }) {
  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, input.email.toLowerCase())).limit(1);
  if (existing[0]) {
    throw Object.assign(new Error('Пользователь с таким email уже зарегистрирован'), { status: 409 });
  }
  const passwordHash = await hashPassword(input.password);
  const [user] = await db.insert(users).values({
    email: input.email.toLowerCase(),
    passwordHash,
    name: input.name || null,
    marketingConsent: input.marketingConsent,
    dataConsentAt: input.dataConsent ? new Date() : null
  }).returning({ id: users.id, email: users.email, name: users.name });

  const periodStart = new Date();
  const periodEnd = new Date(periodStart);
  periodEnd.setMonth(periodEnd.getMonth() + 1);
  await db.insert(subscriptions).values({
    userId: user.id,
    plan: 'free',
    monthlyMinutesLimit: 30,
    monthlyProjectsLimit: 5,
    monthlyMinutesUsed: 0,
    monthlyProjectsUsed: 0,
    periodStart,
    periodEnd
  });

  return user;
}

export async function recordLoginAttempt(input: { email: string; ipHash: string; success: boolean }) {
  await db.insert(loginAttempts).values({
    email: input.email.toLowerCase(),
    ipHash: input.ipHash,
    success: input.success
  });
}

export async function assertLoginAllowed(email: string, ipHash: string) {
  const since = new Date(Date.now() - LOGIN_WINDOW_MINUTES * 60 * 1000);
  const rows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(loginAttempts)
    .where(and(
      eq(loginAttempts.email, email.toLowerCase()),
      eq(loginAttempts.ipHash, ipHash),
      eq(loginAttempts.success, false),
      gt(loginAttempts.createdAt, since)
    ));
  const count = rows[0]?.count ?? 0;
  if (count >= MAX_FAILED_ATTEMPTS) {
    throw Object.assign(new Error('Слишком много неудачных попыток входа. Попробуйте позже.'), { status: 429 });
  }
}

export async function authenticateUser(email: string, password: string) {
  const rows = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);
  const user = rows[0];
  if (!user) return null;
  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) return null;
  return { id: user.id, email: user.email, name: user.name };
}
