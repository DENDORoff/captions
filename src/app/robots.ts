import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const base = process.env.APP_URL || 'https://captions.de-world.net';
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/dashboard', '/project/', '/api/'] }],
    sitemap: `${base}/sitemap.xml`,
    host: base
  };
}
