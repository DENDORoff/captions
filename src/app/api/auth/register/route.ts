import { NextResponse } from 'next/server';
import { assertSameOrigin, jsonError, readJson } from '@/lib/http';
import { parseOrThrow, registerSchema } from '@/lib/security/validation';
import { createSession } from '@/lib/auth/session';
import { registerUser } from '@/lib/auth/service';
import { getClientIp, hashIp } from '@/lib/security/crypto';
import { rateLimitOrThrow } from '@/lib/security/rate-limit';

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const ipHash = hashIp(getClientIp(request.headers));
    rateLimitOrThrow(`register:${ipHash}`, 10, 60 * 60 * 1000, 'Слишком много попыток регистрации. Попробуйте позже.');

    const body = await readJson<unknown>(request);
    const input = parseOrThrow(registerSchema, body);
    const user = await registerUser({
      ...input,
      marketingConsent: !!input.marketingConsent
    });
    await createSession(user.id, { ipHash, userAgent: request.headers.get('user-agent') || undefined });

    return NextResponse.json({ ok: true, user: { id: user.id, email: user.email } });
  } catch (error) {
    return jsonError(error);
  }
}
