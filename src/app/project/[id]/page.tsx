import { notFound, redirect } from 'next/navigation';
import { and, asc, eq } from 'drizzle-orm';
import { getCurrentSession } from '@/lib/auth/session';
import { db, projects, subtitleCues } from '@/lib/db';
import { Editor } from './ui';

export const dynamic = 'force-dynamic';

export default async function ProjectPage({ params }: { params: { id: string } }) {
  const session = await getCurrentSession();
  if (!session) redirect('/login');

  const rows = await db.select().from(projects).where(and(eq(projects.id, params.id), eq(projects.userId, session.user.id))).limit(1);
  const project = rows[0];
  if (!project) notFound();
  const cues = await db.select().from(subtitleCues).where(eq(subtitleCues.projectId, project.id)).orderBy(asc(subtitleCues.index));

  return <Editor project={project} initialCues={cues} csrfToken={session.csrfToken} />;
}
