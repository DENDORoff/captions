'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const payload = {
      name: String(form.get('name') || ''),
      email: String(form.get('email') || ''),
      password: String(form.get('password') || ''),
      dataConsent: form.get('dataConsent') === 'on',
      marketingConsent: form.get('marketingConsent') === 'on'
    };
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Не удалось создать аккаунт.');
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
        <label htmlFor="name">Имя (необязательно)</label>
        <input className="input" id="name" name="name" type="text" autoComplete="name" maxLength={80} />
      </div>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input className="input" id="email" name="email" type="email" autoComplete="email" required maxLength={254} />
      </div>
      <div className="field">
        <label htmlFor="password">Пароль</label>
        <input className="input" id="password" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} />
        <div className="field-hint">Минимум 8 символов, минимум одна буква и одна цифра.</div>
      </div>
      <label className="checkbox-row">
        <input type="checkbox" name="dataConsent" required />
        <span>
          Я принимаю <Link href="/terms">условия использования</Link> и даю <Link href="/consent">согласие на обработку персональных данных</Link>.
        </span>
      </label>
      <label className="checkbox-row">
        <input type="checkbox" name="marketingConsent" />
        <span>Получать новости о продукте (необязательно). Можно отписаться в любой момент.</span>
      </label>
      <div className="inline-actions">
        <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? 'Создаём аккаунт…' : 'Создать аккаунт'}</button>
      </div>
      <p className="form-footer">Уже есть аккаунт? <Link href="/login">Войти</Link></p>
    </form>
  );
}
