import Link from 'next/link';
import { redirect } from 'next/navigation';
import { desc, eq } from 'drizzle-orm';
import { getCurrentSession } from '@/lib/auth/session';
import { db, projects } from '@/lib/db';
import { NewProjectForm } from './ui';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const session = await getCurrentSession();
  if (!session) redirect('/login');

  const rows = await db.select().from(projects).where(eq(projects.userId, session.user.id)).orderBy(desc(projects.updatedAt)).limit(50);

  return (
    <div className="workspace">
      <div className="container">
        <div className="workspace-head">
          <div>
            <div className="eyebrow">Рабочее пространство</div>
            <h1 style={{ marginBottom: 0 }}>Проекты</h1>
            <p>Создавайте проекты, храните таймкоды и возвращайтесь к редактированию позже.</p>
          </div>
        </div>

        <div className="panel" style={{ marginBottom: 28 }}>
          <h2 style={{ marginBottom: 8 }}>Новый проект</h2>
          <p className="small" style={{ marginTop: 0, marginBottom: 16 }}>Укажите название и источник. Видео можно загрузить на следующем шаге.</p>
          <NewProjectForm />
        </div>

        {rows.length === 0 ? (
          <div className="empty-state">
            <h2>Пока нет проектов</h2>
            <p>Создайте первый проект, чтобы добавить видео, расставить таймкоды и экспортировать субтитры.</p>
          </div>
        ) : (
          <div className="project-list" aria-label="Список проектов">
            {rows.map((p) => (
              <div className="project-row" key={p.id}>
                <div>
                  <Link className="title-link" href={`/project/${p.id}`}>{p.title}</Link>
                  <div className="muted">{p.sourceType === 'youtube' ? 'Источник: ссылка' : p.sourceType === 'external' ? 'Источник: внешняя ссылка' : 'Источник: файл'}</div>
                </div>
                <div><span className="pill">{labelStatus(p.status)}</span></div>
                <div className="muted">{labelMode(p.subtitleMode)}</div>
                <div className="muted">Обновлён {new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short' }).format(p.updatedAt)}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function labelStatus(status: string) {
  switch (status) {
    case 'ready': return 'Готов';
    case 'processing': return 'Обработка';
    case 'error': return 'Ошибка';
    default: return 'Черновик';
  }
}
function labelMode(mode: string) {
  switch (mode) {
    case 'highlight': return 'Подсветка';
    case 'karaoke': return 'Караоке';
    case 'floating': return 'Плавающие';
    default: return 'Простые';
  }
}
