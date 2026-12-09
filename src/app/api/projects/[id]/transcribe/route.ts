import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { assertCsrf } from '@/lib/auth/session';
import { assertSameOrigin, jsonError } from '@/lib/http';
import { db, projects, subscriptions, usageEvents } from '@/lib/db';
import { rateLimitOrThrow } from '@/lib/security/rate-limit';

export const runtime = 'nodejs';

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    assertSameOrigin(request);
    const session = await assertCsrf(request);
    rateLimitOrThrow(`transcribe:${session.user.id}`, 5, 60 * 60 * 1000, 'Слишком много запросов на распознавание. Попробуйте позже.');

    const projectRows = await db.select().from(projects).where(and(eq(projects.id, params.id), eq(projects.userId, session.user.id))).limit(1);
    const project = projectRows[0];
    if (!project) return NextResponse.json({ error: 'Проект не найден' }, { status: 404 });

    const subRows = await db.select().from(subscriptions).where(eq(subscriptions.userId, session.user.id)).limit(1);
    const sub = subRows[0];
    if (sub && sub.monthlyMinutesUsed >= sub.monthlyMinutesLimit) {
      return NextResponse.json({ error: 'Лимит минут распознавания на период исчерпан.' }, { status: 403 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'Автогенерация не настроена. Добавьте OPENAI_API_KEY на сервере или используйте ручной ввод субтитров.' }, { status: 501 });
    }

    const form = await request.formData();
    const file = form.get('file');
    const language = String(form.get('language') || project.language || 'ru');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Загрузите аудио или видеофайл для распознавания.' }, { status: 400 });
    }
    const maxMb = Number(process.env.MAX_UPLOAD_MB || 200);
    if (file.size > maxMb * 1024 * 1024) {
      return NextResponse.json({ error: `Файл слишком большой. Лимит ${maxMb} МБ.` }, { status: 400 });
    }

    const forward = new FormData();
    forward.append('file', file, file.name || 'upload');
    forward.append('model', process.env.TRANSCRIPTION_MODEL || 'whisper-1');
    forward.append('response_format', 'verbose_json');
    if (language && language !== 'other') forward.append('language', language);

    const resp = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: forward
    });

    if (!resp.ok) {
      const text = await resp.text().catch(() => '');
      console.error('Transcription provider error', resp.status, text.slice(0, 500));
      return NextResponse.json({ error: 'Сервис распознавания вернул ошибку. Попробуйте позже или используйте ручной ввод.' }, { status: 502 });
    }

    const data = await resp.json() as any;
    const segments = Array.isArray(data.segments) ? data.segments : [];
    const cues = segments.length > 0
      ? segments.map((s: any) => ({
          startMs: Math.max(0, Math.round(Number(s.start || 0) * 1000)),
          endMs: Math.max(0, Math.round(Number(s.end || 0) * 1000)),
          text: String(s.text || '').trim(),
          words: Array.isArray(s.words) ? s.words.map((w: any) => ({
            startMs: Math.max(0, Math.round(Number(w.start || 0) * 1000)),
            endMs: Math.max(0, Math.round(Number(w.end || 0) * 1000)),
            text: String(w.word || w.text || '').trim()
          })).filter((w: any) => w.text && w.endMs > w.startMs) : null
        })).filter((c: any) => c.text && c.endMs > c.startMs)
      : (data.text ? [{ startMs: 0, endMs: Math.max(1000, Math.round(Number(data.duration || 1) * 1000)), text: String(data.text).trim(), words: null }] : []);

    const minutes = Math.max(1, Math.round(Number(data.duration || 0) / 60));
    await db.insert(usageEvents).values({ userId: session.user.id, projectId: project.id, kind: 'transcription_minutes', amount: minutes, meta: { model: process.env.TRANSCRIPTION_MODEL || 'whisper-1' } });
    if (sub) {
      await db.update(subscriptions).set({ monthlyMinutesUsed: sub.monthlyMinutesUsed + minutes, updatedAt: new Date() }).where(eq(subscriptions.userId, session.user.id));
    }

    return NextResponse.json({ cues, durationSeconds: data.duration ? Math.round(Number(data.duration)) : null });
  } catch (error) {
    return jsonError(error);
  }
}
