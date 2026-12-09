import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <div className="brand" style={{ marginBottom: 10 }}>captions<span>.de-world</span></div>
          <p style={{ margin: 0, maxWidth: 360 }}>
            Сервис для создания и оформления субтитров: ручная правка, импорт видео и экспорт готовых файлов.
          </p>
        </div>
        <div className="footer-links">
          <strong style={{ color: 'var(--ink)' }}>Документы</strong>
          <Link href="/privacy">Политика конфиденциальности</Link>
          <Link href="/terms">Условия использования</Link>
          <Link href="/cookies">Политика cookie</Link>
          <Link href="/refund">Возврат средств</Link>
          <Link href="/consent">Согласие на обработку данных</Link>
        </div>
        <div className="footer-links">
          <strong style={{ color: 'var(--ink)' }}>Компания</strong>
          <span>DE-WORLD</span>
          <span>Домен: captions.de-world.net</span>
          <span>Поддержка: support@de-world.net</span>
          <span>По вопросам данных: privacy@de-world.net</span>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} DE-WORLD. Все права защищены.</span>
        <span>Перед публикацией укажите полные юридические реквизиты оператора в документах.</span>
      </div>
    </footer>
  );
}
