import type { SiteContent } from '@/types/content';
import type { TeamMember } from '@/components/shared/Leadership';
import { publicContent } from '@/lib/publicContent';
import { visibleSection } from '@/lib/siteSections';
import { Navbar } from '@/components/shared/Navbar';
import { Footer } from '@/components/shared/Footer';
import { Leadership } from '@/components/shared/Leadership';
import { CompanyStats, Highlights, Mission, ContentCta } from '@/components/shared/ContentBlocks';
import { ScrollReveal } from '@/components/shared/ScrollReveal';
import { RevealText, ScrollProgress } from '@/components/shared/ScrollFx';
import { eyebrowClass, headingClass, leadClass } from '@/components/shared/SectionHeader';
import { BackToTop } from '@/components/shared/BackToTop';
export const dynamic = 'force-dynamic';
export async function generateMetadata() { return { title:'About Us | S3O Labs', description:'Learn about S3O Labs and the way we work.' }; }
export default async function AboutPage() {
 const [site, team] = await Promise.all([publicContent<SiteContent>('home'), publicContent<TeamMember[]>('team').catch(()=>[])]);
 const about = visibleSection(site.sections,'about');
 return <><Navbar contactHref={visibleSection(site.sections,'contact') ? '/#contact' : site.contactEmail ? 'mailto:' + site.contactEmail : ''}/>
  {about && <section className="bg-white px-6 pb-16 pt-24 dark:bg-gray-900 md:px-10 md:pt-32"><div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-16">
   <div><ScrollReveal><p className={eyebrowClass}>About us</p></ScrollReveal><h1 className={headingClass + ' mt-5 text-balance'}><RevealText text={about.title}/></h1><ScrollReveal><p className={leadClass+' mt-6 max-w-xl'}>{about.description}</p></ScrollReveal></div>
   {about.image && <ScrollReveal><ScrollProgress className="relative aspect-[4/3] overflow-clip rounded-[28px]"><img src={about.image} alt={site.brand+' team'} className="parallax-media h-full w-full object-cover"/></ScrollProgress></ScrollReveal>}
  </div></section>}
  <CompanyStats section={visibleSection(site.sections,'statistics')}/>
  <Mission section={visibleSection(site.sections,'mission')}/>
  <Highlights section={visibleSection(site.sections,'values')}/>
  <Highlights section={visibleSection(site.sections,'features')}/>
  <Leadership members={team}/>
  <ContentCta section={visibleSection(site.sections,'about-cta')}/>
  <Footer site={site}/><BackToTop/>
 </>;
}
