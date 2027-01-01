import type { Metadata } from 'next';
import { PostCard } from '@/components/site/cards';
import { ButtonLink } from '@/components/site/links';
import { Reveal } from '@/components/site/motion';
import { PageHeader, Shot } from '@/components/site/PageParts';
import { Prose, parseProse, proseHeadings, readingMinutes } from '@/components/site/Prose';
import { SectionHead } from '@/components/site/SectionHead';
import { CtaBand } from '@/components/site/sections';
import { JsonLd, absoluteUrl, breadcrumbs, pageMeta, siteOrigin } from '@/lib/seo';
import { area, formatDate, getListing, getPost, getSiteSafe } from '@/lib/site';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPost((await params).slug);
  return pageMeta({
    title: post.title || 'Article',
    description: post.excerpt || (post.content || '').slice(0, 200),
    path: '/blog/' + post.slug,
    image: post.image,
    type: 'article',
    publishedTime: post.publishedAt || post.createdAt,
  });
}

export default async function ArticlePage({ params }: Props) {
  const post = await getPost((await params).slug);
  const [site, listing, origin] = await Promise.all([getSiteSafe(), getListing('blog').catch(() => null), siteOrigin()]);
  const title = post.title || 'Article';
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Insights', path: '/blog' }, { name: title, path: '/blog/' + post.slug }];
  const blocks = parseProse(post.content || post.excerpt);
  const headings = proseHeadings(blocks);
  const published = post.publishedAt || post.createdAt;
  const more = (listing?.items ?? []).filter(item => item.slug !== post.slug).slice(0, 3);
  const tags = (post.tags ?? []).filter(Boolean);
  const cta = area(site, 'cta');
  return (
    <>
      <PageHeader
        crumbs={crumbs}
        label={post.category || 'Insights'}
        title={title}
        size="sm"
        text={post.excerpt}
        meta={
          <>
            {published && <time dateTime={published}>{formatDate(published)}</time>}
            <span>{readingMinutes(blocks)} min read</span>
            <span>By the {site.brand} team</span>
          </>
        }
      />
      {post.image && (
        <div className="wrap">
          <Reveal kind="media" atLoad delay={260}><Shot src={post.image} alt="" ratio="aspect-[16/10] md:aspect-[2/1]" eager /></Reveal>
        </div>
      )}
      <div className="wrap section grid gap-x-6 gap-y-10 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">
          {headings.length > 1 && (
            <div className="sticky top-28">
              <p className="sechead__label t-label">In this article</p>
              <nav aria-label="In this article" className="toc mt-5">
                {headings.map(heading => <a key={heading.id} href={'#' + heading.id}>{heading.text}</a>)}
              </nav>
            </div>
          )}
        </aside>
        <article className="lg:col-span-8 lg:col-start-5">
          <Prose blocks={blocks} lead />
          {tags.length > 0 && (
            <ul className="mt-12 flex flex-wrap gap-1.5 border-t border-line pt-6" aria-label="Topics">
              {tags.map(tag => <li key={tag} className="tag">{tag}</li>)}
            </ul>
          )}
        </article>
      </div>
      {more.length > 0 && (
        <section className="section section--tint" aria-labelledby="more-title">
          <div className="wrap">
            <SectionHead label="Insights" id="more-title" title="Keep reading." action={<ButtonLink href="/blog" variant="plain">All insights</ButtonLink>} />
            <div className="grid gap-x-6 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
              {more.map((item, index) => (
                <Reveal key={item.id} delay={(index % 3) * 90}><PostCard post={item} date={formatDate(item.publishedAt || item.createdAt)} /></Reveal>
              ))}
            </div>
          </div>
        </section>
      )}
      {cta && <CtaBand section={cta} className="py-[clamp(72px,9.5vw,148px)]" />}
      <JsonLd
        data={[
          await breadcrumbs(crumbs),
          {
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: title.slice(0, 110),
            ...(post.excerpt ? { description: post.excerpt } : {}),
            ...(post.image ? { image: [await absoluteUrl(post.image)] } : {}),
            ...(published ? { datePublished: published, dateModified: published } : {}),
            ...(post.category ? { articleSection: post.category } : {}),
            ...(tags.length ? { keywords: tags.join(', ') } : {}),
            mainEntityOfPage: `${origin}/blog/${post.slug}`,
            author: { '@type': 'Organization', '@id': origin + '/#organization', name: site.brand, url: origin },
            publisher: { '@type': 'Organization', '@id': origin + '/#organization', name: site.brand },
          },
        ]}
      />
    </>
  );
}
