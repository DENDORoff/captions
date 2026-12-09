import { NextResponse } from 'next/server';
import { and, asc, eq } from 'drizzle-orm';
import { getCurrentSession } from '@/lib/auth/session';
import { jsonError } from '@/lib/http';
import { db, projects, subtitleCues } from '@/lib/db';
import { toSrt, toVtt } from '@/lib/subtitles/format';

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getCurrentSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const projectRows = await db.select().from(projects).where(and(eq(projects.id, params.id), eq(projects.userId, session.user.id))).limit(1);
    const project = projectRows[0];
    if (!project) return NextResponse.json({ error: 'Проект не найден' }, { status: 404 });

    const cues = await db.select().from(subtitleCues).where(eq(subtitleCues.projectId, params.id)).orderBy(asc(subtitleCues.index));
    const format = new URL(request.url).searchParams.get('format') === 'vtt' ? 'vtt' : 'srt';
    const content = format === 'vtt' ? toVtt(cues) : toSrt(cues);
    const filename = `${sanitize(project.title)}.${format}`;
    return new NextResponse(content, {
      headers: {
        'Content-Type': format === 'vtt' ? 'text/vtt; charset=utf-8' : 'application/x-subrip; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store'
      }
    });
  } catch (error) {
    return jsonError(error);
  }
}

function sanitize(name: string) {
  return name.replace(/[^\p{L}\p{N}\-_ ]/gu, '').trim().replace(/\s+/g, '-') .slice(0, 80) || 'subtitles';
}
