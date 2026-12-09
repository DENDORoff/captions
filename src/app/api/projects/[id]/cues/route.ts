import { NextResponse } from 'next/server';
import { and, asc, eq } from 'drizzle-orm';
import { assertCsrf, getCurrentSession } from '@/lib/auth/session';
import { assertSameOrigin, jsonError, readJson } from '@/lib/http';
import { db, projects, subtitleCues } from '@/lib/db';
import { cuesArraySchema, parseOrThrow } from '@/lib/security/validation';

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getCurrentSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const project = await db.select({ id: projects.id }).from(projects).where(and(eq(projects.id, params.id), eq(projects.userId, session.user.id))).limit(1);
    if (!project[0]) return NextResponse.json({ error: 'Проект не найден' }, { status: 404 });

    const cues = await db.select().from(subtitleCues).where(eq(subtitleCues.projectId, params.id)).orderBy(asc(subtitleCues.index));
    return NextResponse.json({ cues });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  try {
    assertSameOrigin(request);
    const session = await assertCsrf(request);
    const project = await db.select({ id: projects.id }).from(projects).where(and(eq(projects.id, params.id), eq(projects.userId, session.user.id))).limit(1);
    if (!project[0]) return NextResponse.json({ error: 'Проект не найден' }, { status: 404 });

    const body = await readJson<{ cues: unknown }>(request);
    const cues = parseOrThrow(cuesArraySchema, body.cues).map((c, i) => ({ ...c, index: i }));

    await db.delete(subtitleCues).where(eq(subtitleCues.projectId, params.id));
    if (cues.length > 0) {
      await db.insert(subtitleCues).values(cues.map((c) => ({
        projectId: params.id,
        index: c.index,
        startMs: c.startMs,
        endMs: c.endMs,
        text: c.text.trim(),
        words: c.words ?? null,
        updatedAt: new Date()
      })));
    }
    await db.update(projects).set({ updatedAt: new Date() }).where(eq(projects.id, params.id));
    return NextResponse.json({ ok: true, count: cues.length });
  } catch (error) {
    return jsonError(error);
  }
}
