import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ContactSection, FaqSection } from '@/components/site/sections';
import { JsonLd, breadcrumbs, pageMeta, siteOrigin } from '@/lib/seo';
import { area, getSite } from '@/lib/site';

const CRUMBS = [{ name: 'Home', path: '/' }, { name: 'Contact', path: '/contact' }];

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  const contact = area(site, 'contact');
  return pageMeta({
    title: 'Contact us',
    description: contact?.description || `Tell ${site.brand} about the process, system or problem you want to solve.`,
    path: '/contact',
  });
}

/* The contact area can be hidden in the editor; the page then does not exist. */
export default async function ContactPage() {
  const [site, origin] = await Promise.all([getSite(), siteOrigin()]);
  const contact = area(site, 'contact');
  if (!contact) notFound();
  const faq = area(site, 'faq');
  return (
    <>
      <ContactSection section={contact} site={site} level="h1" />
      {faq && <FaqSection section={faq} />}
      <JsonLd
        data={[
          await breadcrumbs(CRUMBS),
          { '@context': 'https://schema.org', '@type': 'ContactPage', url: origin + '/contact', name: `Contact ${site.brand}`, about: { '@id': origin + '/#organization' } },
        ]}
      />
    </>
  );
}
