import { NextResponse } from 'next/server';
import { and, eq, sql } from 'drizzle-orm';
import { assertSameOrigin, jsonError, readJson } from '@/lib/http';
import { requireUser } from '@/lib/auth/session';
import { parseOrThrow, projectCreateSchema, isAllowedVideoHost, isSafeHttpUrl } from '@/lib/security/validation';
import { db, projects, subscriptions } from '@/lib/db';
import { rateLimitOrThrow } from '@/lib/security/rate-limit';

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await requireUser();
    rateLimitOrThrow(`projects:create:${session.user.id}`, 20, 60 * 60 * 1000);

    const body = await readJson<unknown>(request);
    const input = parseOrThrow(projectCreateSchema, body);

    const sourceUrl = input.sourceUrl ? String(input.sourceUrl) : '';
    if (sourceUrl && !isSafeHttpUrl(sourceUrl)) {
      return NextResponse.json({ error: 'Некорректная ссылка' }, { status: 400 });
    }
    if (input.sourceType === 'youtube' && sourceUrl) {
      try {
        const u = new URL(sourceUrl);
        if (!isAllowedVideoHost(u.hostname)) {
          return NextResponse.json({ error: 'Для этого типа источника поддерживаются YouTube и Vimeo ссылки' }, { status: 400 });
        }
      } catch {
        return NextResponse.json({ error: 'Некорректная ссылка' }, { status: 400 });
      }
    }

    const subRows = await db.select().from(subscriptions).where(eq(subscriptions.userId, session.user.id)).limit(1);
    const sub = subRows[0];
    if (sub && sub.monthlyProjectsUsed >= sub.monthlyProjectsLimit) {
      return NextResponse.json({ error: 'Достигнут лимит проектов на текущий период. Обновите тариф или дождитесь нового периода.' }, { status: 403 });
    }

    const [project] = await db.insert(projects).values({
      userId: session.user.id,
      title: input.title,
      sourceType: input.sourceType,
      sourceUrl: sourceUrl || null,
      language: input.language || 'ru',
      status: 'draft'
    }).returning();

    if (sub) {
      await db.update(subscriptions)
        .set({ monthlyProjectsUsed: sql`${subscriptions.monthlyProjectsUsed} + 1`, updatedAt: new Date() })
        .where(eq(subscriptions.userId, session.user.id));
    }

    return NextResponse.json({ project: { id: project.id } }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
