import { LoginForm } from './ui';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Вход' };

export default function LoginPage() {
  return (
    <div className="form-page">
      <div className="container">
        <div className="form-wrap">
          <div className="eyebrow">Аккаунт</div>
          <h1>Вход</h1>
          <p className="lead" style={{ marginBottom: 28 }}>Войдите, чтобы открыть сохранённые проекты и продолжить работу над субтитрами.</p>
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
