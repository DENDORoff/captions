import { RegisterForm } from './ui';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Регистрация' };

export default function RegisterPage() {
  return (
    <div className="form-page">
      <div className="container">
        <div className="form-wrap">
          <div className="eyebrow">Аккаунт</div>
          <h1>Регистрация</h1>
          <p className="lead" style={{ marginBottom: 28 }}>Создайте аккаунт, чтобы сохранять проекты субтитров и лимиты по тарифу.</p>
          <RegisterForm />
        </div>
      </div>
    </div>
  );
}
