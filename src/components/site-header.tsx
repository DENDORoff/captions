import Link from 'next/link';
import { getCurrentSession } from '@/lib/auth/session';

export async function SiteHeader() {
  const session = await getCurrentSession();
  return (
    <header className="site-header">
      <div className="container header-row">
        <Link className="brand" href="/">captions<span>.de-world</span></Link>
        <nav className="nav" aria-label="Основная навигация">
          <Link href="/#features">Возможности</Link>
          <Link href="/#pricing">Тарифы</Link>
          {session ? (
            <>
              <Link href="/dashboard">Проекты</Link>
              <form action="/api/auth/logout" method="post">
                <button className="btn btn-secondary" type="submit">Выйти</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login">Вход</Link>
              <Link className="btn btn-primary" href="/register">Создать проект</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
