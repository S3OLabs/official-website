import type { ReactNode } from 'react';
import { BRAND_SLOGAN } from '@/lib/brand';
import { JsonLd, siteOrigin } from '@/lib/seo';
import { area, getAllServices, getNavigation, getSiteSafe, groupServices } from '@/lib/site';
import { siteFontClass, siteFontCss } from '@/lib/siteFonts';
import { Footer } from './Footer';
import { Nav } from './Nav';

/* The frame around every public page: fonts, theme tokens, navigation, footer, and the
   description of the company that search engines read alongside each page. */
export async function SiteShell({ children }: { children: ReactNode }) {
  const [site, navigation, groups, origin] = await Promise.all([
    getSiteSafe(),
    getNavigation(),
    getAllServices().then(groupServices, () => []),
    siteOrigin(),
  ]);
  const summary = area(site, 'hero')?.description;
  const profiles = Object.values(site.social ?? {}).filter((value): value is string => typeof value === 'string' && /^https:\/\//i.test(value));
  const topics = groups.flatMap(group => group.services.map(service => service.title));
  return (
    <div id="top" className={`site ${siteFontClass}`}>
      <style dangerouslySetInnerHTML={{ __html: siteFontCss }} />
      <a href="#main" className="skip-link">Skip to content</a>
      <Nav links={navigation.links} contactHref={navigation.contactHref} email={site.contactEmail} />
      <main id="main">{children}</main>
      <Footer site={site} links={navigation.links} groups={groups} contactHref={navigation.contactHref} />
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'Organization',
            '@id': origin + '/#organization',
            name: site.brand,
            url: origin,
            logo: origin + '/brand/s3olabs-full.webp',
            slogan: BRAND_SLOGAN,
            ...(summary ? { description: summary } : {}),
            ...(site.contactEmail ? { email: site.contactEmail } : {}),
            ...(site.contactPhone ? { telephone: site.contactPhone } : {}),
            ...(site.contactAddress ? { address: site.contactAddress } : {}),
            ...(profiles.length ? { sameAs: profiles } : {}),
            ...(topics.length ? { knowsAbout: topics } : {}),
          },
          { '@context': 'https://schema.org', '@type': 'WebSite', '@id': origin + '/#website', url: origin, name: site.brand, inLanguage: 'en', publisher: { '@id': origin + '/#organization' } },
        ]}
      />
    </div>
  );
}
