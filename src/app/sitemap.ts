import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.APP_URL || 'https://captions.de-world.net';
  const now = new Date();
  const routes = ['', '/login', '/register', '/privacy', '/terms', '/cookies', '/refund', '/consent'];
  return routes.map((route) => ({
    url: `${base}${route}`,
    lastModified: now,
    changeFrequency: route === '' ? 'weekly' : 'monthly',
    priority: route === '' ? 1 : 0.6
  }));
}
