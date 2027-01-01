import 'server-only';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { publicContent, PublicContentError } from '@/lib/publicContent';
import { visibleSection } from '@/lib/siteSections';
import type { CollectionRecord, PageResult } from '@/services/cmsApi';
import type { Card, Section, SiteContent } from '@/types/content';

/* Data access for the public website. Every reader is wrapped in React's cache(), so a page and
   its metadata share one request to the content API. Returned objects are shared: never mutate. */

export type ServiceRecord = {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  fullDescription: string | null;
  category: string;
  image: string;
  createdAt?: string;
  updatedAt?: string;
};
export type ServiceGroup = { id: string; name: string; services: ServiceRecord[] };
export type TeamMember = { id: string; name: string; role: string; image: string };
export type Listing = PageResult<CollectionRecord> & { categories: string[] };
export type NavLink = { href: string; label: string };

const EMPTY_SITE: SiteContent = { brand: 'S3O Labs', footer: '', sections: [] };

export const getSite = cache(async (): Promise<SiteContent> => (await publicContent<SiteContent | null>('home')) ?? EMPTY_SITE);

/* For the shell around every page: navigation and footer still render if the content API is down. */
export const getSiteSafe = cache(async (): Promise<SiteContent> => {
  try {
    return await getSite();
  } catch {
    return EMPTY_SITE;
  }
});

export const area = (site: SiteContent, name: string): Section | undefined => visibleSection(site.sections, name);

const list = cache((path: string) => publicContent<Listing>(path));

/* The API returns twelve records a page; the catalogue is small, so read every page. */
export const getAllServices = cache(async (): Promise<ServiceRecord[]> => {
  const first = await publicContent<PageResult<ServiceRecord>>('services');
  const pages = Math.min(10, Math.ceil(first.total / (first.pageSize || 12)));
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, pages - 1) }, (_, index) => publicContent<PageResult<ServiceRecord>>('services?page=' + (index + 2))),
  );
  return [first, ...rest].flatMap(page => page.items);
});

/* Every published project or article, for the sitemap. */
export const getAllRecords = cache(async (module: 'projects' | 'blog'): Promise<CollectionRecord[]> => {
  const first = await publicContent<Listing>(module);
  const pages = Math.min(50, Math.ceil(first.total / (first.pageSize || 12)));
  const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, index) => publicContent<Listing>(module + '?page=' + (index + 2))));
  return [first, ...rest].flatMap(page => page.items);
});

export const slugify = (value: string) => value.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/* Services keep the order the API gives them; groups appear in the order of their first service. */
export function groupServices(services: ServiceRecord[]): ServiceGroup[] {
  const groups = new Map<string, ServiceGroup>();
  for (const service of services) {
    const name = service.category.trim() || 'More services';
    const group = groups.get(name) ?? { id: slugify(name) || 'services', name, services: [] };
    group.services.push(service);
    groups.set(name, group);
  }
  return [...groups.values()];
}

export const getService = cache(async (slug: string) => record<ServiceRecord>('services', slug));
export const getProject = cache(async (slug: string) => record<CollectionRecord>('projects', slug));
export const getPost = cache(async (slug: string) => record<CollectionRecord>('blog', slug));

async function record<T>(module: string, slug: string): Promise<T> {
  try {
    return await publicContent<T>(module + '/' + encodeURIComponent(slug));
  } catch (error) {
    if (error instanceof PublicContentError && error.status === 404) notFound();
    throw error;
  }
}

export function getListing(module: 'projects' | 'blog', query: { q?: string; category?: string; page?: string } = {}) {
  const params = new URLSearchParams();
  if (query.q) params.set('q', query.q.slice(0, 100));
  if (query.category) params.set('category', query.category.slice(0, 100));
  if (query.page && /^\d{1,8}$/.test(query.page)) params.set('page', query.page);
  const search = params.toString();
  return list(module + (search ? '?' + search : ''));
}

export const getTeam = cache(async (): Promise<TeamMember[]> => publicContent<TeamMember[]>('team').catch(() => []));

type PublishedTestimonial = { id: string; name: string; role: string; company: string; quote: string; rating: number; image: string };

/* Testimonials collected through invitations come first, followed by any written in the site editor. */
export const getTestimonials = cache(async (): Promise<{ section: Section | undefined; cards: Card[] }> => {
  const site = await getSite();
  const section = area(site, 'testimonials');
  const collected = (await publicContent<PublishedTestimonial[]>('testimonials').catch(() => [])).map<Card>(item => ({
    id: item.id, title: item.name, description: item.quote, image: item.image, button: '', href: '', role: item.role, company: item.company, rating: item.rating,
  }));
  const written = (section?.cards ?? []).filter(card => !collected.some(item => item.id === card.id));
  return { section, cards: [...collected, ...written] };
});

/* Links for the navigation and footer. Collections with nothing published are left out. */
export const getNavigation = cache(async (): Promise<{ links: NavLink[]; contactHref: string }> => {
  const site = await getSiteSafe();
  const [projects, posts] = await Promise.all([
    getListing('projects').then(result => result.total > 0, () => false),
    getListing('blog').then(result => result.total > 0, () => false),
  ]);
  const links: NavLink[] = [
    { href: '/services', label: 'Services' },
    { href: '/about', label: 'About' },
    ...(projects ? [{ href: '/projects', label: 'Projects' }] : []),
    ...(posts ? [{ href: '/blog', label: 'Insights' }] : []),
  ];
  return { links, contactHref: contactHref(site) };
});

export function contactHref(site: SiteContent) {
  if (area(site, 'contact')) return '/contact';
  return site.contactEmail ? 'mailto:' + site.contactEmail : '';
}

/* A search parameter can arrive more than once; only the first value is used. */
export const firstParam = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value)?.trim() || undefined;

export function formatDate(value?: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Colombo' });
}
