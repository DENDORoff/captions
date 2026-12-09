'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

const KEY = 'captions_cookie_consent_v1';

export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const v = localStorage.getItem(KEY);
    if (!v) setVisible(true);
  }, []);

  function choose(value: 'all' | 'necessary') {
    localStorage.setItem(KEY, JSON.stringify({ value, at: new Date().toISOString() }));
    // Store a non-sensitive cookie for server-side awareness if needed.
    document.cookie = `cookie_consent=${value}; path=/; max-age=${60 * 60 * 24 * 180}; samesite=lax`;
    setVisible(false);
  }

  if (!visible) return null;
  return (
    <div className="cookie-banner" role="dialog" aria-live="polite" aria-label="Согласие на cookie">
      <p>
        Мы используем технические cookie для входа и безопасности. Аналитические cookie включаются только с вашего согласия.
        Подробнее в <Link href="/cookies">политике cookie</Link>.
      </p>
      <div className="cookie-actions">
        <button className="btn btn-secondary" type="button" onClick={() => choose('necessary')}>Только нужные</button>
        <button className="btn btn-primary" type="button" onClick={() => choose('all')}>Принять</button>
      </div>
    </div>
  );
}
