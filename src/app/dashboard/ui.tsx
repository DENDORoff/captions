'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function NewProjectForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError('');
    const form = new FormData(e.currentTarget);
    const payload = {
      title: String(form.get('title') || ''),
      sourceType: String(form.get('sourceType') || 'upload'),
      sourceUrl: String(form.get('sourceUrl') || ''),
      language: String(form.get('language') || 'ru')
    };
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Не удалось создать проект.');
        return;
      }
      router.push(`/project/${data.project.id}`);
      router.refresh();
    } catch {
      setError('Ошибка сети. Попробуйте снова.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="two-col">
        <div className="field">
          <label htmlFor="title">Название проекта</label>
          <input className="input" id="title" name="title" required maxLength={120} placeholder="Например: Интервью о продукте" />
        </div>
        <div className="field">
          <label htmlFor="language">Язык субтитров</label>
          <select className="input" id="language" name="language" defaultValue="ru">
            <option value="ru">Русский</option>
            <option value="en">English</option>
            <option value="kk">Қазақша</option>
            <option value="uk">Українська</option>
            <option value="other">Другой</option>
          </select>
        </div>
      </div>
      <div className="two-col">
        <div className="field">
          <label htmlFor="sourceType">Источник видео</label>
          <select className="input" id="sourceType" name="sourceType" defaultValue="upload">
            <option value="upload">Загрузить файл</option>
            <option value="youtube" disabled>Ссылка YouTube / Vimeo (скоро)</option>
            <option value="external">Прямая ссылка на видеофайл</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="sourceUrl">Ссылка (если есть)</label>
          <input className="input" id="sourceUrl" name="sourceUrl" type="url" placeholder="https://..." maxLength={2048} />
        </div>
      </div>
      <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? 'Создаём…' : 'Создать проект'}</button>
    </form>
  );
}
