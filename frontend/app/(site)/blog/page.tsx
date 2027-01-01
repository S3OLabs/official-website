import type { Metadata } from 'next';
import Link from 'next/link';
import { CardMedia, PostRow } from '@/components/site/cards';
import { ArrowIcon, ButtonLink } from '@/components/site/links';
import { Reveal } from '@/components/site/motion';
import { EmptyState, ListingBar, PageHeader, Pagination } from '@/components/site/PageParts';
import { JsonLd, breadcrumbs, pageMeta } from '@/lib/seo';
import { area, firstParam, formatDate, getListing, getSite } from '@/lib/site';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const CRUMBS = [{ name: 'Home', path: '/' }, { name: 'Insights', path: '/blog' }];

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = await searchParams;
  const page = Number(firstParam(query.page)) || 1;
  const filtered = Boolean(firstParam(query.q) || firstParam(query.category));
  const section = area(await getSite(), 'blog');
  /* A list with nothing in it is kept out of search results until something is published. */
  const empty = await getListing('blog', { page: firstParam(query.page) }).then(result => result.items.length === 0, () => false);
  return pageMeta({
    title: 'Insights on automation, SEO operations and technology' + (page > 1 ? `, page ${page}` : ''),
    description: section?.description || 'Practical notes on automation, SEO operations, security and running technology.',
    path: '/blog' + (page > 1 && !filtered ? '?page=' + page : ''),
    index: !filtered && !empty,
  });
}

export default async function InsightsPage({ searchParams }: Props) {
  const query = await searchParams;
  const q = firstParam(query.q);
  const category = firstParam(query.category);
  const [site, result] = await Promise.all([getSite(), getListing('blog', { q, category, page: firstParam(query.page) })]);
  const section = area(site, 'blog');
  const filtered = Boolean(q || category);
  const lead = !filtered && result.page === 1 ? result.items[0] : undefined;
  const rest = lead ? result.items.slice(1) : result.items;
  return (
    <>
      <PageHeader crumbs={CRUMBS} label="Insights" title={section?.title || 'Insights'} text={section?.description} />
      <div className="wrap pb-[clamp(72px,9.5vw,148px)]">
        {(result.total > 0 || filtered) && <ListingBar base="/blog" categories={result.categories} category={category} query={q} noun="insights" />}
        {result.items.length ? (
          <>
            {filtered && <p className="t-data mt-8 text-muted" role="status">{result.total} {result.total === 1 ? 'article' : 'articles'} found</p>}
            {lead && (
              <Reveal className="mt-10" atLoad delay={300}>
                <Link href={'/blog/' + lead.slug} className="hoverable group grid gap-x-6 gap-y-6 lg:grid-cols-12 lg:items-end">
                  <div className="lg:col-span-7"><CardMedia image={lead.image} label={lead.title || 'Article'} ratio="aspect-[16/10]" sizes="(min-width: 1024px) 58vw, 100vw" eager /></div>
                  <div className="lg:col-span-5 lg:pb-1 lg:pl-4">
                    <p className="t-data text-muted">{[formatDate(lead.publishedAt || lead.createdAt), lead.category].filter(Boolean).join(' · ')}</p>
                    <h2 className="t-h3 mt-4 text-[clamp(1.625rem,2.6vw,2.5rem)]">{lead.title}</h2>
                    {lead.excerpt && <p className="mt-4 max-w-[34rem] text-muted">{lead.excerpt}</p>}
                    <p className="mt-7 flex items-center gap-3 text-[0.9375rem] font-semibold">Read the article <ArrowIcon dir="right" ring /></p>
                  </div>
                </Link>
              </Reveal>
            )}
            {rest.length > 0 && (
              <div className={'border-b border-line ' + (lead ? 'mt-[clamp(40px,5vw,72px)]' : 'mt-8')}>
                {rest.map(post => (
                  <Reveal key={post.id}><PostRow post={post} date={formatDate(post.publishedAt || post.createdAt)} /></Reveal>
                ))}
              </div>
            )}
            <Pagination base="/blog" params={{ q, category }} page={result.page} total={result.total} pageSize={result.pageSize} />
          </>
        ) : filtered ? (
          <EmptyState
            title="No articles match that search."
            text="Try a different word or clear the filters to see everything we have published."
            action={<ButtonLink href="/blog" variant="outline" dir="right">Show all insights</ButtonLink>}
          />
        ) : (
          <EmptyState title="The first articles are being written." text="We write about automation, SEO operations and running technology. Check back soon." />
        )}
      </div>
      <JsonLd data={await breadcrumbs(CRUMBS)} />
    </>
  );
}
