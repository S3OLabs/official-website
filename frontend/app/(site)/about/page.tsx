import type { Metadata } from 'next';
import { ButtonLink } from '@/components/site/links';
import { Reveal } from '@/components/site/motion';
import { PageHeader } from '@/components/site/PageParts';
import { SectionHead } from '@/components/site/SectionHead';
import { Company, CtaBand, Process, Stats, TeamSection } from '@/components/site/sections';
import { BRAND_SLOGAN, BRAND_STORY } from '@/lib/brand';
import { JsonLd, breadcrumbs, pageMeta, siteOrigin } from '@/lib/seo';
import { area, getNavigation, getSite, getTeam } from '@/lib/site';

const CRUMBS = [{ name: 'Home', path: '/' }, { name: 'About', path: '/about' }];

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  const about = area(site, 'about');
  return pageMeta({
    title: 'About us: vision, ideas and targets',
    description: about?.description || area(site, 'mission')?.description || BRAND_SLOGAN,
    path: '/about',
  });
}

export default async function AboutPage() {
  const [site, team, navigation, origin] = await Promise.all([getSite(), getTeam(), getNavigation(), siteOrigin()]);
  const about = area(site, 'about');
  const process = area(site, 'process');
  const stats = area(site, 'statistics');
  const cta = area(site, 'about-cta') || area(site, 'cta');
  const last = BRAND_STORY.length - 1;
  return (
    <>
      <PageHeader
        crumbs={CRUMBS}
        label="About"
        title={about?.title || `About ${site.brand}.`}
        text={about?.description}
        size={(about?.title.length ?? 0) > 48 ? 'sm' : undefined}
        actions={<ButtonLink href="/services" variant="plain">See our services</ButtonLink>}
      />

      {stats && <Stats section={stats} />}

      <section className={stats?.cards.length ? 'section' : 'section pt-0'} aria-labelledby="name-title">
        <div className="wrap">
          <SectionHead
            label="The name"
            id="name-title"
            title="What S3O stands for."
            text="Three S's and an O: the three things we bring to a project, and the one thing they are for."
          />
          <ul className="story">
            {BRAND_STORY.map((item, index) => (
              <Reveal as="li" key={item.word} delay={index * 90}>
                <p className="t-data text-muted" aria-hidden="true">{index === 0 ? 'S' : index < last ? '× S' : '→ O'}</p>
                <h3 className={'t-h3 mt-4' + (index === last ? ' text-accent' : '')}>{item.word}</h3>
                <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">{item.text}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <Company vision={area(site, 'mission')} ideas={area(site, 'values')} targets={area(site, 'features')} />
      {process && <Process section={process} />}
      <TeamSection members={team} />
      {cta && navigation.contactHref && <CtaBand section={cta} className="pb-[clamp(72px,9.5vw,148px)]" />}

      <JsonLd
        data={[
          await breadcrumbs(CRUMBS),
          { '@context': 'https://schema.org', '@type': 'AboutPage', url: origin + '/about', name: `About ${site.brand}`, about: { '@id': origin + '/#organization' } },
        ]}
      />
    </>
  );
}
