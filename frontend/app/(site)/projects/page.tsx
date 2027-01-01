import type { Metadata } from 'next';
import { WorkCard } from '@/components/site/cards';
import { ButtonLink } from '@/components/site/links';
import { Reveal } from '@/components/site/motion';
import { EmptyState, ListingBar, PageHeader, Pagination } from '@/components/site/PageParts';
import { CtaBand } from '@/components/site/sections';
import { JsonLd, breadcrumbs, pageMeta } from '@/lib/seo';
import { area, firstParam, getListing, getNavigation, getSite } from '@/lib/site';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const CRUMBS = [{ name: 'Home', path: '/' }, { name: 'Projects', path: '/projects' }];

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = await searchParams;
  const page = Number(firstParam(query.page)) || 1;
  const filtered = Boolean(firstParam(query.q) || firstParam(query.category));
  const section = area(await getSite(), 'projects');
  /* A list with nothing in it is kept out of search results until something is published. */
  const empty = await getListing('projects', { page: firstParam(query.page) }).then(result => result.items.length === 0, () => false);
  return pageMeta({
    title: 'Projects' + (page > 1 ? `, page ${page}` : ''),
    description: section?.description || 'Systems, automations and tools we have designed and built for our clients.',
    path: '/projects' + (page > 1 && !filtered ? '?page=' + page : ''),
    index: !filtered && !empty,
  });
}

export default async function ProjectsPage({ searchParams }: Props) {
  const query = await searchParams;
  const q = firstParam(query.q);
  const category = firstParam(query.category);
  const [site, result, navigation] = await Promise.all([getSite(), getListing('projects', { q, category, page: firstParam(query.page) }), getNavigation()]);
  const section = area(site, 'projects');
  const cta = area(site, 'cta');
  const filtered = Boolean(q || category);
  return (
    <>
      <PageHeader crumbs={CRUMBS} label="Work" title={section?.title || 'Selected work.'} text={section?.description} />
      <div className="wrap pb-[clamp(72px,9.5vw,148px)]">
        {(result.total > 0 || filtered) && <ListingBar base="/projects" categories={result.categories} category={category} query={q} noun="projects" />}
        {result.items.length ? (
          <>
            {filtered && <p className="t-data mt-8 text-muted" role="status">{result.total} {result.total === 1 ? 'project' : 'projects'} found</p>}
            <div className="mt-10 grid gap-x-6 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
              {result.items.map((project, index) => (
                <Reveal key={project.id} atLoad={index < 3} delay={(index % 3) * 90 + (index < 3 ? 300 : 0)}><WorkCard project={project} eager={index < 3} /></Reveal>
              ))}
            </div>
            <Pagination base="/projects" params={{ q, category }} page={result.page} total={result.total} pageSize={result.pageSize} />
          </>
        ) : filtered ? (
          <EmptyState
            title="No projects match that search."
            text="Try a different word or clear the filters to see everything we have published."
            action={<ButtonLink href="/projects" variant="outline" dir="right">Show all projects</ButtonLink>}
          />
        ) : (
          <EmptyState
            title="Case studies are on their way."
            text="We publish a project here once the client has approved it. Until then, ask us about work similar to yours and we will walk you through it."
            action={navigation.contactHref ? <ButtonLink href={navigation.contactHref}>Ask about our work</ButtonLink> : undefined}
          />
        )}
      </div>
      {cta && result.items.length > 0 && <CtaBand section={cta} className="pb-[clamp(72px,9.5vw,148px)]" />}
      <JsonLd data={await breadcrumbs(CRUMBS)} />
    </>
  );
}
