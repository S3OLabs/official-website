import type { Metadata } from 'next';
import { AutomationFlow } from '@/components/site/AutomationFlow';
import { ButtonLink } from '@/components/site/links';
import { Reveal } from '@/components/site/motion';
import { PageHeader, ServiceRow, Shot } from '@/components/site/PageParts';
import { Prose, parseProse, proseHeadings, proseQuestions } from '@/components/site/Prose';
import { SectionHead } from '@/components/site/SectionHead';
import { CtaBand } from '@/components/site/sections';
import { AUTOMATION_EXAMPLE } from '@/lib/automationExample';
import { JsonLd, absoluteUrl, breadcrumbs, pageMeta, siteOrigin } from '@/lib/seo';
import { area, getAllServices, getNavigation, getService, getSiteSafe } from '@/lib/site';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const service = await getService((await params).slug);
  return pageMeta({
    title: /service/i.test(service.title) ? service.title : service.title + ' services',
    description: service.shortDescription,
    path: '/services/' + service.slug,
    image: service.image,
  });
}

export default async function ServicePage({ params }: Props) {
  const service = await getService((await params).slug);
  const [services, site, navigation, origin] = await Promise.all([getAllServices().catch(() => []), getSiteSafe(), getNavigation(), siteOrigin()]);
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Services', path: '/services' }, { name: service.title, path: '/services/' + service.slug }];
  const blocks = parseProse(service.fullDescription);
  const headings = proseHeadings(blocks);
  const questions = proseQuestions(blocks);
  const sameArea = services.filter(item => item.slug !== service.slug && item.category === service.category);
  const related = (sameArea.length ? sameArea : services.filter(item => item.slug !== service.slug)).slice(0, 3);
  const cta = area(site, 'cta');
  const automation = /automat/i.test(service.slug + ' ' + service.title);

  return (
    <>
      <PageHeader
        crumbs={crumbs}
        label={service.category || 'Service'}
        title={service.title}
        text={service.shortDescription}
        actions={
          <>
            {navigation.contactHref && <ButtonLink href={navigation.contactHref}>Start a project</ButtonLink>}
            <ButtonLink href="/services" variant="plain">All services</ButtonLink>
          </>
        }
      />

      {service.image && (
        <div className="wrap">
          <Reveal kind="media" atLoad delay={260}>
            <Shot
              src={service.image}
              alt={`Interface concept for ${service.title.toLowerCase()}`}
              caption="An interface concept with demo data. What we build for you is designed around your own process."
              ratio="aspect-[4/3] md:aspect-[16/9]"
              eager
            />
          </Reveal>
        </div>
      )}

      {blocks.length > 0 && (
        <div className="wrap section grid gap-x-6 gap-y-10 lg:grid-cols-12">
          <aside className="hidden lg:col-span-3 lg:block">
            {headings.length > 1 && (
              <div className="sticky top-28">
                <p className="sechead__label t-label">On this page</p>
                <nav aria-label="On this page" className="toc mt-5">
                  {headings.map(heading => <a key={heading.id} href={'#' + heading.id}>{heading.text}</a>)}
                </nav>
              </div>
            )}
          </aside>
          <article className="lg:col-span-8 lg:col-start-5">
            <Prose blocks={blocks} lead />
          </article>
        </div>
      )}

      {automation && (
        <section className="section pt-0" aria-labelledby="example-title">
          <div className="wrap">
            <SectionHead label="Example" id="example-title" title="What an automated process looks like." text={AUTOMATION_EXAMPLE.text} />
            <AutomationFlow />
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="section section--tint" aria-labelledby="related-title">
          <div className="wrap">
            <SectionHead
              label="Related"
              id="related-title"
              title={sameArea.length ? `More in ${service.category}.` : 'Other services.'}
              action={<ButtonLink href="/services" variant="plain">All services</ButtonLink>}
            />
            <div className="grid gap-x-6 lg:grid-cols-12">
              <ul className="border-b border-line lg:col-span-9 lg:col-start-4">
                {related.map(item => (
                  <Reveal as="li" key={item.id}>
                    <ServiceRow slug={item.slug} title={item.title} text={item.shortDescription} image={item.image} />
                  </Reveal>
                ))}
              </ul>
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
            '@type': 'Service',
            name: service.title,
            serviceType: service.title,
            ...(service.category ? { category: service.category } : {}),
            description: service.shortDescription,
            url: `${origin}/services/${service.slug}`,
            ...(service.image ? { image: await absoluteUrl(service.image) } : {}),
            provider: { '@type': 'Organization', '@id': origin + '/#organization', name: site.brand, url: origin },
          },
          ...(questions.length
            ? [{
                '@context': 'https://schema.org',
                '@type': 'FAQPage',
                mainEntity: questions.map(item => ({ '@type': 'Question', name: item.question, acceptedAnswer: { '@type': 'Answer', text: item.answer } })),
              }]
            : []),
        ]}
      />
    </>
  );
}
