import type { Metadata } from 'next';
import './globals.css';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { CookieBanner } from '@/components/cookie-banner';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || 'https://captions.de-world.net'),
  title: {
    default: 'Captions — субтитры для видео за минуты',
    template: '%s — Captions'
  },
  description: 'Создавайте субтитры вручную или автоматически, настраивайте стиль и экспортируйте SRT/VTT. Работает с загруженными видео и ссылками YouTube.',
  openGraph: {
    title: 'Captions — субтитры для видео за минуты',
    description: 'Редактор субтитров с таймкодами, стилями отображения и экспортом SRT/VTT.',
    url: 'https://captions.de-world.net',
    siteName: 'Captions',
    locale: 'ru_RU',
    type: 'website'
  },
  robots: { index: true, follow: true }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <div className="page-shell">
          <SiteHeader />
          <main>{children}</main>
          <SiteFooter />
        </div>
        <CookieBanner />
      </body>
    </html>
  );
}
