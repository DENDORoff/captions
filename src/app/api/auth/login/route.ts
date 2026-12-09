import { NextResponse } from 'next/server';
import { assertSameOrigin, jsonError, readJson } from '@/lib/http';
import { loginSchema, parseOrThrow } from '@/lib/security/validation';
import { createSession } from '@/lib/auth/session';
import { assertLoginAllowed, authenticateUser, recordLoginAttempt } from '@/lib/auth/service';
import { getClientIp, hashIp } from '@/lib/security/crypto';
import { rateLimitOrThrow } from '@/lib/security/rate-limit';

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const ipHash = hashIp(getClientIp(request.headers));
    rateLimitOrThrow(`login-ip:${ipHash}`, 30, 15 * 60 * 1000);

    const body = await readJson<unknown>(request);
    const input = parseOrThrow(loginSchema, body);

    await assertLoginAllowed(input.email, ipHash);
    const user = await authenticateUser(input.email, input.password);
    await recordLoginAttempt({ email: input.email, ipHash, success: !!user });

    if (!user) {
      return NextResponse.json({ error: 'Неверный email или пароль' }, { status: 401 });
    }

    await createSession(user.id, { ipHash, userAgent: request.headers.get('user-agent') || undefined });
    return NextResponse.json({ ok: true, user: { id: user.id, email: user.email } });
  } catch (error) {
    return jsonError(error);
  }
}
