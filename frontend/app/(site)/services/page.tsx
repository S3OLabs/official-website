import type { Metadata } from 'next';
import { ButtonLink } from '@/components/site/links';
import { Reveal } from '@/components/site/motion';
import { PageHeader, ServiceRow } from '@/components/site/PageParts';
import { CtaBand, Process } from '@/components/site/sections';
import { JsonLd, breadcrumbs, pageMeta, siteOrigin } from '@/lib/seo';
import { area, getAllServices, getNavigation, getSite, groupServices } from '@/lib/site';

const CRUMBS = [{ name: 'Home', path: '/' }, { name: 'Services', path: '/services' }];
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const amount = (value: number, noun: string) => `${NUMBERS[value] ?? value} ${noun}${value === 1 ? '' : 's'}`;
const capital = (text: string) => text.replace(/^./, letter => letter.toUpperCase());

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta({
    title: 'Services: automation, custom systems and SEO operations',
    description: 'Process automation, custom software, expired-domain and link research, infrastructure planning, security monitoring, AI, IoT and hardware support from one engineering team.',
    path: '/services',
  });
}

export default async function ServicesPage() {
  const [site, services, navigation, origin] = await Promise.all([getSite(), getAllServices(), getNavigation(), siteOrigin()]);
  const groups = groupServices(services);
  const intro = area(site, 'services');
  const process = area(site, 'process');
  const cta = area(site, 'cta');
  return (
    <>
      <PageHeader
        crumbs={CRUMBS}
        label="Services"
        title={intro?.title || 'Services that take manual work off your team.'}
        size={(intro?.title.length ?? 0) > 48 ? 'sm' : undefined}
        meta={services.length ? <span>{capital(amount(services.length, 'service'))} in {amount(groups.length, 'area')}</span> : undefined}
        text={
          services.length
            ? intro?.description || 'Delivered by one engineering team, around the requirements you bring us.'
            : 'Our service catalogue is being updated. Tell us what you need and we will reply with how we can help.'
        }
        actions={navigation.contactHref ? <ButtonLink href={navigation.contactHref}>Start a project</ButtonLink> : undefined}
      />

      {groups.length > 1 && (
        <div className="wrap">
          <nav aria-label="Service areas" className="flex flex-wrap gap-2 border-y border-line py-5">
            {groups.map(group => (
              <a key={group.id} href={'#' + group.id} className="chip">
                {group.name}
                <span className="t-data opacity-60">{group.services.length}</span>
              </a>
            ))}
          </nav>
        </div>
      )}

      <div className="wrap pb-[clamp(56px,7vw,112px)]">
        {groups.map(group => (
          <section key={group.id} id={group.id} aria-labelledby={group.id + '-title'} className="grid gap-x-6 gap-y-6 pt-[clamp(48px,6vw,96px)] lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="lg:sticky lg:top-28">
                <Reveal as="h2" id={group.id + '-title'} className="t-h2 max-w-[12ch] text-[clamp(1.875rem,3.1vw,2.875rem)]">{group.name}</Reveal>
                <Reveal as="p" kind="fade" className="t-data mt-4 text-muted">{capital(amount(group.services.length, 'service'))}</Reveal>
              </div>
            </div>
            <ul className="border-b border-line lg:col-span-8">
              {group.services.map(service => (
                <Reveal as="li" key={service.id}>
                  <ServiceRow slug={service.slug} title={service.title} text={service.shortDescription} image={service.image} />
                </Reveal>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {process && <div className="section--tint"><Process section={process} /></div>}
      {cta && <CtaBand section={cta} className="py-[clamp(72px,9.5vw,148px)]" />}

      <JsonLd
        data={[
          await breadcrumbs(CRUMBS),
          {
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: `${site.brand} services`,
            itemListElement: services.map((service, index) => ({ '@type': 'ListItem', position: index + 1, name: service.title, url: `${origin}/services/${service.slug}` })),
          },
        ]}
      />
    </>
  );
}
