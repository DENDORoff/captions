'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const payload = {
      email: String(form.get('email') || ''),
      password: String(form.get('password') || '')
    };
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Не удалось войти.');
        return;
      }
      router.push('/dashboard');
      router.refresh();
    } catch {
      setError('Ошибка сети. Проверьте подключение и попробуйте снова.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="field">
        <label htmlFor="email">Email</label>
        <input className="input" id="email" name="email" type="email" autoComplete="email" required maxLength={254} />
      </div>
      <div className="field">
        <label htmlFor="password">Пароль</label>
        <input className="input" id="password" name="password" type="password" autoComplete="current-password" required maxLength={128} />
      </div>
      <div className="inline-actions">
        <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? 'Входим…' : 'Войти'}</button>
      </div>
      <p className="form-footer">Нет аккаунта? <Link href="/register">Зарегистрироваться</Link></p>
    </form>
  );
}
