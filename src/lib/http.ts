import { NextResponse } from 'next/server';

export function jsonOk(data: unknown, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function jsonError(error: unknown) {
  const status = typeof error === 'object' && error && 'status' in error ? Number((error as any).status) || 500 : 500;
  const message = status >= 500 ? 'Внутренняя ошибка сервера' : (error instanceof Error ? error.message : 'Ошибка запроса');
  if (status >= 500) console.error(error);
  return NextResponse.json({ error: message }, { status });
}

export async function readJson<T>(request: Request): Promise<T> {
  try {
    return await request.json() as T;
  } catch {
    throw Object.assign(new Error('Некорректный JSON'), { status: 400 });
  }
}

export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (!origin) return true; // same-site/non-browser cases; CSRF token still protects state-changing session routes
  try {
    const u = new URL(origin);
    return u.host === host;
  } catch {
    return false;
  }
}

export function assertSameOrigin(request: Request) {
  if (!sameOrigin(request)) {
    throw Object.assign(new Error('Недопустимый источник запроса'), { status: 403 });
  }
}
