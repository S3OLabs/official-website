import type { MetadataRoute } from 'next';
import { siteOrigin } from '@/lib/seo';
import { area, getAllRecords, getAllServices, getSiteSafe } from '@/lib/site';

export const dynamic = 'force-dynamic';

type Entry = MetadataRoute.Sitemap[number];

const when = (value?: string) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date : undefined;
};

/* Every public page that has content. Sections and collections that are hidden or empty are left out. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [origin, site, services, projects, posts] = await Promise.all([
    siteOrigin(),
    getSiteSafe(),
    getAllServices().catch(() => []),
    getAllRecords('projects').catch(() => []),
    getAllRecords('blog').catch(() => []),
  ]);
  const page = (path: string, priority: number, lastModified?: Date): Entry => ({ url: origin + path, priority, ...(lastModified ? { lastModified } : {}) });
  return [
    page('', 1),
    page('/services', 0.9),
    page('/about', 0.7),
    ...(area(site, 'contact') ? [page('/contact', 0.6)] : []),
    ...(posts.length ? [page('/blog', 0.7)] : []),
    ...(projects.length ? [page('/projects', 0.6)] : []),
    ...services.map(service => page('/services/' + service.slug, 0.8, when(service.updatedAt || service.createdAt))),
    ...posts.map(post => page('/blog/' + post.slug, 0.6, when(post.publishedAt || post.createdAt))),
    ...projects.map(project => page('/projects/' + project.slug, 0.5, when(project.publishedAt || project.createdAt))),
  ];
}
