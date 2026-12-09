import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { assertCsrf } from '@/lib/auth/session';
import { assertSameOrigin, jsonError, readJson } from '@/lib/http';
import { db, projects } from '@/lib/db';
import { z } from 'zod';
import { parseOrThrow } from '@/lib/security/validation';

const patchSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  status: z.enum(['draft', 'processing', 'ready', 'error']).optional(),
  sourceUrl: z.string().trim().url().max(2048).optional().nullable(),
  sourceFileName: z.string().trim().max(255).optional().nullable(),
  durationSeconds: z.number().int().min(0).max(60 * 60 * 24).optional().nullable(),
  language: z.string().trim().min(2).max(16).optional(),
  subtitleMode: z.enum(['simple', 'highlight', 'karaoke', 'floating']).optional(),
  style: z.object({
    fontFamily: z.string().min(1).max(80),
    fontSize: z.number().int().min(16).max(96),
    color: z.string().min(3).max(32),
    background: z.string().min(3).max(48),
    outline: z.string().min(3).max(32),
    position: z.enum(['bottom', 'top', 'middle']),
    highlightColor: z.string().min(3).max(32),
    maxLines: z.number().int().min(1).max(6)
  }).optional()
});

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    // lightweight auth check via csrf/session helper is not appropriate for GET; use requireUser-like logic
    const { getCurrentSession } = await import('@/lib/auth/session');
    const session = await getCurrentSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const rows = await db.select().from(projects).where(and(eq(projects.id, params.id), eq(projects.userId, session.user.id))).limit(1);
    const project = rows[0];
    if (!project) return NextResponse.json({ error: 'Проект не найден' }, { status: 404 });
    return NextResponse.json({ project, csrfToken: session.csrfToken });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  try {
    assertSameOrigin(request);
    const session = await assertCsrf(request);
    const body = await readJson<unknown>(request);
    const input = parseOrThrow(patchSchema, body);

    const [project] = await db.update(projects)
      .set({ ...input, updatedAt: new Date() })
      .where(and(eq(projects.id, params.id), eq(projects.userId, session.user.id)))
      .returning();
    if (!project) return NextResponse.json({ error: 'Проект не найден' }, { status: 404 });
    return NextResponse.json({ project });
  } catch (error) {
    return jsonError(error);
  }
}
