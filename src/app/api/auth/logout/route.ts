import { NextResponse } from 'next/server';
import { assertSameOrigin, jsonError } from '@/lib/http';
import { destroySession } from '@/lib/auth/session';

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await destroySession();
    const url = new URL('/', request.url);
    return NextResponse.redirect(url);
  } catch (error) {
    return jsonError(error);
  }
}

