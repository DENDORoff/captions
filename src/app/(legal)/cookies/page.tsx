import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Политика cookie' };

export default function CookiesPage() {
  return (
    <div className="legal">
      <div className="narrow">
        <h1>Политика использования файлов cookie</h1>
        <p className="updated">Дата обновления: 09.12.2026</p>

        <h2>Что такое cookie</h2>
        <p>Cookie — небольшие файлы, которые сайт сохраняет в браузере для работы сессии и настроек.</p>

        <h2>Какие cookie использует сервис</h2>
        <ul>
          <li><strong>Необходимые</strong> — сессия входа, защита от CSRF, выбор cookie-настроек. Без них сервис не работает корректно.</li>
          <li><strong>Аналитические</strong> — отключены по умолчанию и включаются только после согласия (при подключении аналитики).</li>
        </ul>

        <h2>Как изменить выбор</h2>
        <p>Вы можете очистить cookie в настройках браузера или удалить localStorage ключ <code>captions_cookie_consent_v1</code>, после чего баннер появится снова.</p>
      </div>
    </div>
  );
}
