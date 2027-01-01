import type { Metadata } from 'next';
import { Hero } from '@/components/site/Hero';
import {
  AboutIntro, AutomationSection, Company, ContactSection, CtaBand, FaqSection, InsightsTeaser, Process, ServicesSection, Stats, TeamSection, TechStack, WorkTeaser,
} from '@/components/site/sections';
import { Testimonials } from '@/components/site/Testimonials';
import { BRAND_SLOGAN } from '@/lib/brand';
import { plainHeadline } from '@/lib/headline';
import { JsonLd, clip, pageMeta } from '@/lib/seo';
import { area, getAllServices, getListing, getSite, getTeam, getTestimonials, groupServices, type ServiceRecord } from '@/lib/site';

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  const hero = area(site, 'hero');
  const headline = hero ? plainHeadline(hero.title).replace(/[.\s]+$/, '') : '';
  return pageMeta({
    absoluteTitle: clip(headline ? `${site.brand}: ${headline}` : `${site.brand}: ${BRAND_SLOGAN}`, 70),
    description: hero?.description || area(site, 'about')?.description || BRAND_SLOGAN,
    path: '/',
  });
}

/* The automation example links to the service that explains it, when one is published. */
function automationHref(services: ServiceRecord[]) {
  const match = services.find(service => /automat/i.test(service.slug));
  return match ? '/services/' + match.slug : services.length ? '/services' : undefined;
}

export default async function HomePage() {
  const site = await getSite();
  const [services, team, testimonials, projects, posts] = await Promise.all([
    getAllServices().catch(() => []),
    getTeam(),
    getTestimonials(),
    getListing('projects').then(result => result.items.slice(0, 3), () => []),
    getListing('blog').then(result => result.items.slice(0, 3), () => []),
  ]);
  const section = (name: string) => area(site, name);
  const hero = section('hero');
  const about = section('about');
  const servicesIntro = section('services');
  const process = section('process');
  const cta = section('cta');
  const stats = section('statistics');
  const stack = section('tech-stack');
  const faq = section('faq');
  const contact = section('contact');
  const questions = faq?.cards.filter(card => card.title.trim() && card.description.trim()) ?? [];

  return (
    <>
      {hero && <Hero section={hero} />}
      {stats && <Stats section={stats} />}
      {about && <AboutIntro section={about} />}
      <AutomationSection href={automationHref(services)} />
      {servicesIntro && <ServicesSection section={servicesIntro} groups={groupServices(services)} />}
      <Company vision={section('mission')} ideas={section('values')} targets={section('features')} />
      {process && <Process section={process} />}
      {cta && <CtaBand section={cta} />}
      {section('projects') && <WorkTeaser section={section('projects')} projects={projects} />}
      {testimonials.section && <Testimonials title={testimonials.section.title} text={testimonials.section.description} items={testimonials.cards} />}
      <TeamSection members={team} />
      {stack && <TechStack section={stack} />}
      {section('blog') && <InsightsTeaser section={section('blog')} posts={posts} />}
      {faq && <FaqSection section={faq} />}
      {contact && <ContactSection section={contact} site={site} />}
      {questions.length > 0 && (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: questions.map(card => ({ '@type': 'Question', name: card.title, acceptedAnswer: { '@type': 'Answer', text: card.description } })),
          }}
        />
      )}
    </>
  );
}
