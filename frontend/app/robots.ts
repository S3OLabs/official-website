import type { MetadataRoute } from 'next';
import { siteOrigin } from '@/lib/seo';

export const dynamic = 'force-dynamic';

/* Public pages are open to every crawler, including the ones that feed AI answers.
   The console, sign-in pages, private feedback links and the API are kept out of search results. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const origin = await siteOrigin();
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/dashboard', '/analytics', '/settings', '/login', '/forgot-password', '/reset-password', '/feedback/', '/api/'],
      },
    ],
    sitemap: origin + '/sitemap.xml',
  };
}
