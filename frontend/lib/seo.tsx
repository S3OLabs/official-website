import 'server-only';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { cache } from 'react';

/* The public address of the website, without a trailing slash. Set SITE_URL in production so
   canonical links, the sitemap and structured data never depend on the incoming Host header. */
export const siteOrigin = cache(async (): Promise<string> => {
  const configured = (process.env.SITE_URL || '').trim().replace(/\/+$/, '');
  if (/^https?:\/\/[a-z0-9.-]+(:\d{1,5})?$/i.test(configured)) return configured;
  const incoming = await headers();
  const host = (incoming.get('x-forwarded-host') || incoming.get('host') || '').split(',')[0].trim();
  if (!/^[a-z0-9.-]+(:\d{1,5})?$/i.test(host)) return 'http://localhost:4001';
  const local = /^(localhost|127\.\d+\.\d+\.\d+)(:\d+)?$/i.test(host);
  const forwarded = (incoming.get('x-forwarded-proto') || '').split(',')[0].trim();
  const protocol = forwarded === 'https' || forwarded === 'http' ? forwarded : local ? 'http' : 'https';
  return protocol + '://' + host.toLowerCase();
});

export async function absoluteUrl(path: string) {
  if (/^https?:\/\//i.test(path)) return path;
  return (await siteOrigin()) + (path.startsWith('/') ? path : '/' + path);
}

/* Shorten text for a title or description without cutting a word in half. */
export function clip(value: string | null | undefined, max: number) {
  const text = (value || '').replace(/\s+/g, ' ').trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), Math.floor(max * 0.6))).replace(/[\s,;:.–—-]+$/, '') + '…';
}

export const DEFAULT_SHARE_IMAGE = '/images/share.png';

type PageMeta = {
  /* Without the brand: the root layout appends it. Use absoluteTitle to set the whole title. */
  title?: string;
  absoluteTitle?: string;
  description: string;
  path: string;
  image?: string;
  type?: 'website' | 'article';
  publishedTime?: string;
  modifiedTime?: string;
  index?: boolean;
};

export async function pageMeta(meta: PageMeta): Promise<Metadata> {
  const origin = await siteOrigin();
  const url = origin + (meta.path === '/' ? '' : meta.path);
  const description = clip(meta.description, 158);
  const title = meta.absoluteTitle || meta.title || 'S3O Labs';
  const shareTitle = meta.absoluteTitle || (meta.title ? meta.title + ' | S3O Labs' : 'S3O Labs');
  const image = await absoluteUrl(shareable(meta.image) || DEFAULT_SHARE_IMAGE);
  return {
    metadataBase: new URL(origin),
    title: meta.absoluteTitle ? { absolute: meta.absoluteTitle } : title,
    description,
    alternates: { canonical: url || origin },
    robots: meta.index === false ? { index: false, follow: true } : undefined,
    openGraph: {
      type: meta.type || 'website',
      siteName: 'S3O Labs',
      locale: 'en',
      url: url || origin,
      title: shareTitle,
      description,
      images: [{ url: image }],
      ...(meta.type === 'article' && meta.publishedTime ? { publishedTime: meta.publishedTime, modifiedTime: meta.modifiedTime || meta.publishedTime } : {}),
    },
    twitter: { card: 'summary_large_image', title: shareTitle, description, images: [image] },
  };
}

/* Link previews are most reliable with JPEG or PNG, so other formats fall back to the default image. */
function shareable(image?: string) {
  return image && /\.(png|jpe?g)(\?.*)?$/i.test(image) ? image : '';
}

/* Structured data for search engines. The closing-tag escape keeps content from ending the script early. */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

export async function breadcrumbs(items: { name: string; path: string }[]) {
  const origin = await siteOrigin();
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({ '@type': 'ListItem', position: index + 1, name: item.name, item: origin + (item.path === '/' ? '' : item.path) })),
  };
}
