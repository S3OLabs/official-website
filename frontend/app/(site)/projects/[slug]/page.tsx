import type { Metadata } from 'next';
import { WorkCard } from '@/components/site/cards';
import { ButtonLink } from '@/components/site/links';
import { Reveal } from '@/components/site/motion';
import { PageHeader, Shot } from '@/components/site/PageParts';
import { Prose, parseProse } from '@/components/site/Prose';
import { SectionHead } from '@/components/site/SectionHead';
import { CtaBand } from '@/components/site/sections';
import { JsonLd, absoluteUrl, breadcrumbs, pageMeta, siteOrigin } from '@/lib/seo';
import { area, formatDate, getListing, getProject, getSiteSafe } from '@/lib/site';

type Props = { params: Promise<{ slug: string }> };
const linkLabel = (url: string) => url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = await getProject((await params).slug);
  const name = project.name || project.title || 'Project';
  return pageMeta({ title: `${name}: project`, description: project.overview || `${name}, a project by S3O Labs.`, path: '/projects/' + project.slug, image: project.image });
}

export default async function ProjectPage({ params }: Props) {
  const project = await getProject((await params).slug);
  const [site, listing, origin] = await Promise.all([getSiteSafe(), getListing('projects').catch(() => null), siteOrigin()]);
  const name = project.name || project.title || 'Project';
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Projects', path: '/projects' }, { name, path: '/projects/' + project.slug }];
  const blocks = parseProse(project.overview || project.content);
  const technologies = (project.technologies ?? []).filter(Boolean);
  const more = (listing?.items ?? []).filter(item => item.slug !== project.slug).slice(0, 3);
  const external = project.url && /^https:\/\//i.test(project.url) ? project.url : '';
  const date = formatDate(project.publishedAt || project.createdAt);
  const cta = area(site, 'cta');
  return (
    <>
      <PageHeader crumbs={crumbs} label={project.category || 'Project'} title={name} size={name.length > 36 ? 'sm' : undefined} />
      {project.image && (
        <div className="wrap">
          <Reveal kind="media" atLoad delay={260}><Shot src={project.image} alt={name} ratio="aspect-[4/3] md:aspect-[16/9]" eager /></Reveal>
        </div>
      )}
      <div className="wrap section grid gap-x-6 gap-y-12 lg:grid-cols-12">
        <aside className="lg:col-span-4">
          <dl className="grid gap-6 border-t border-line pt-6 sm:grid-cols-2 lg:sticky lg:top-28 lg:grid-cols-1">
            {project.category && (
              <div>
                <dt className="t-label">Type of work</dt>
                <dd className="mt-2">{project.category}</dd>
              </div>
            )}
            {date && (
              <div>
                <dt className="t-label">Published</dt>
                <dd className="mt-2">{date}</dd>
              </div>
            )}
            {technologies.length > 0 && (
              <div className="sm:col-span-2 lg:col-span-1">
                <dt className="t-label">Built with</dt>
                <dd className="mt-3 flex flex-wrap gap-1.5">{technologies.map(item => <span key={item} className="tag">{item}</span>)}</dd>
              </div>
            )}
            {external && (
              <div className="sm:col-span-2 lg:col-span-1">
                <dt className="t-label">Live project</dt>
                <dd className="mt-2"><a href={external} target="_blank" rel="noopener noreferrer" className="link break-all">{linkLabel(external)}</a></dd>
              </div>
            )}
          </dl>
        </aside>
        <article className="lg:col-span-7 lg:col-start-6">
          {blocks.length ? <Prose blocks={blocks} lead /> : <p className="t-lead">More detail on this project is available on request.</p>}
        </article>
      </div>
      {more.length > 0 && (
        <section className="section section--tint" aria-labelledby="more-title">
          <div className="wrap">
            <SectionHead label="Work" id="more-title" title="More projects." action={<ButtonLink href="/projects" variant="plain">All projects</ButtonLink>} />
            <div className="grid gap-x-6 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
              {more.map((item, index) => <Reveal key={item.id} delay={(index % 3) * 90}><WorkCard project={item} /></Reveal>)}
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
            '@type': 'CreativeWork',
            name,
            ...(project.overview ? { description: project.overview.slice(0, 300) } : {}),
            url: `${origin}/projects/${project.slug}`,
            ...(project.image ? { image: await absoluteUrl(project.image) } : {}),
            ...(technologies.length ? { keywords: technologies.join(', ') } : {}),
            creator: { '@type': 'Organization', '@id': origin + '/#organization', name: site.brand },
          },
        ]}
      />
    </>
  );
}
