import { HeadphonesIcon, Shield, Users, Zap, Target, Lightbulb, Heart } from 'lucide-react';
import { publicContent } from '@/lib/publicContent';
import type { SiteContent } from '@/types/content';
import type { TeamMember } from '@/components/shared/Leadership';
import { Navbar } from '@/components/shared/Navbar';
import { Footer } from '@/components/shared/Footer';
import { ScrollReveal } from '@/components/shared/ScrollReveal';
import { RevealText, ScrollProgress, ScrollText } from '@/components/shared/ScrollFx';
import { SectionHeader, eyebrowClass, headingClass, leadClass } from '@/components/shared/SectionHeader';
import { Leadership } from '@/components/shared/Leadership';
import { BackToTop } from '@/components/shared/BackToTop';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  return {
    title: 'About Us | S3O Labs',
    description: 'Learn about S3O Labs — our mission, values, leadership team and the way we work.',
  };
}

const FEATURES = [
  { Icon: Users, title: 'Dedicated teams', text: 'Senior engineers and designers assigned to your project full-time.' },
  { Icon: Zap, title: 'Agile delivery', text: 'Two-week sprints with demos, so you see progress every step.' },
  { Icon: Shield, title: 'Enterprise security', text: 'SOC 2 practices, code audits, and secure-by-design architecture.' },
  { Icon: HeadphonesIcon, title: '24/7 support', text: 'Round-the-clock monitoring and incident response post-launch.' },
];

const VALUES = [
  { Icon: Target, title: 'Results-driven', text: 'Every line of code we write is tied to a measurable business outcome.' },
  { Icon: Lightbulb, title: 'Innovation first', text: 'We stay ahead of the curve, bringing the latest technology to every engagement.' },
  { Icon: Heart, title: 'Client partnership', text: 'We treat your goals as our own and build relationships that last beyond the project.' },
  { Icon: Shield, title: 'Transparency', text: 'Open communication, honest timelines, and no surprises — ever.' },
];

const STATS = [
  { value: '150+', label: 'Projects delivered' },
  { value: '50+', label: 'Clients worldwide' },
  { value: '12+', label: 'Years in business' },
  { value: '99.9%', label: 'Uptime guaranteed' },
];

async function fetchTeam(): Promise<TeamMember[]> {
  try { return await publicContent<TeamMember[]>('team'); }
  catch { return []; }
}

export default async function AboutPage() {
  const [site, team] = await Promise.all([
    publicContent<SiteContent>('home'),
    fetchTeam(),
  ]);
  const about = site?.sections?.find((s) => s.id === 'about' || s.module === 'about');

  return (
    <>
      <Navbar />
      {/* Hero */}
      <section className="bg-white px-6 pb-0 pt-24 transition-colors dark:bg-gray-900 md:px-10 md:pt-32">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-16">
            <div>
              <ScrollReveal>
                <p className={eyebrowClass}>About us</p>
              </ScrollReveal>
              <h1 className={`${headingClass} mt-5 text-balance`}>
                <RevealText text={about?.title || 'Technology that works for you'} />
              </h1>
              <ScrollReveal delay={150}>
                <p className={`${leadClass} mt-6 max-w-xl`}>
                  {about?.description || 'We combine deep technical expertise with a consultative approach to deliver software that solves real business problems.'}
                </p>
              </ScrollReveal>
            </div>
            <ScrollReveal delay={200} duration={1000}>
              <ScrollProgress className="relative aspect-[4/3] overflow-clip rounded-[28px]">
                <img
                  src={about?.image || '/images/office-modern.jpg'}
                  alt="S3O Labs team"
                  className="parallax-media h-full w-full object-cover"
                />
              </ScrollProgress>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-white px-6 py-20 transition-colors dark:bg-gray-900 md:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {STATS.map((s, i) => (
              <ScrollReveal key={s.label} delay={i * 100}>
                <div className="text-center">
                  <p className="font-display text-4xl font-semibold tracking-tight text-gray-950 dark:text-white sm:text-5xl">
                    {s.value}
                  </p>
                  <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{s.label}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="bg-gray-50 px-6 py-24 transition-colors dark:bg-[#0c111d] md:px-10 md:py-32">
        <div className="mx-auto max-w-7xl">
          <SectionHeader eyebrow="Our mission" title="Why we exist" align="center" />
          <ScrollText
            text="We believe every business deserves software that is reliable, beautiful, and built to last. Our mission is to bridge the gap between ambitious ideas and world-class technology — empowering companies to move faster, serve better, and grow without limits."
            className="mx-auto max-w-4xl text-center font-display text-[1.25rem] font-medium leading-[1.4] tracking-[-0.01em] text-gray-950 dark:text-white sm:text-[1.75rem] lg:text-[2rem]"
          />
        </div>
      </section>

      {/* Values */}
      <section className="bg-white px-6 py-24 transition-colors dark:bg-gray-900 md:px-10 md:py-32">
        <div className="mx-auto max-w-7xl">
          <SectionHeader eyebrow="Our values" title="What we stand for" align="center" />
          <div className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((v, i) => (
              <ScrollReveal key={v.title} delay={i * 110} duration={800}>
                <div className="border-t border-gray-200 pt-6 dark:border-white/10">
                  <v.Icon size={22} strokeWidth={1.75} className="text-indigo-600 dark:text-indigo-400" />
                  <h3 className="mt-5 text-base font-semibold text-gray-950 dark:text-white">{v.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{v.text}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Why choose us */}
      <section className="bg-gray-50 px-6 py-24 transition-colors dark:bg-[#0c111d] md:px-10 md:py-32">
        <div className="mx-auto max-w-7xl">
          <SectionHeader eyebrow="Why S3O Labs" title="What sets us apart" align="center" />
          <div className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f, i) => (
              <ScrollReveal key={f.title} delay={i * 110} duration={800}>
                <div className="border-t border-gray-200 pt-6 dark:border-white/10">
                  <f.Icon size={22} strokeWidth={1.75} className="text-indigo-600 dark:text-indigo-400" />
                  <h3 className="mt-5 text-base font-semibold text-gray-950 dark:text-white">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{f.text}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Leadership */}
      <Leadership members={team} />

      {/* CTA */}
      <section className="bg-gray-50 px-3 py-6 transition-colors dark:bg-[#0c111d] sm:px-4 lg:px-6">
        <ScrollProgress from={1} to={0.85}>
          <div className="scroll-scale relative isolate overflow-clip rounded-[28px] bg-[#050816] px-6 py-24 text-center ring-1 ring-slate-900/10 dark:ring-white/10 md:py-32 lg:rounded-[36px]">
            <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
              <div className="hero-glow absolute -left-32 -top-40 h-[520px] w-[520px] rounded-full bg-indigo-600/35 blur-[130px]" />
              <div className="hero-glow hero-glow-alt absolute -bottom-48 -right-24 h-[520px] w-[520px] rounded-full bg-sky-500/20 blur-[130px]" />
              <div className="hero-grid hero-grid-center absolute inset-0" />
            </div>
            <h2 className="mx-auto max-w-3xl text-balance font-display text-[2rem] font-semibold leading-[1.05] tracking-[-0.035em] text-white sm:text-4xl lg:text-5xl">
              <RevealText text="Ready to work with us?" />
            </h2>
            <ScrollReveal delay={200} duration={900}>
              <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Let&apos;s talk about how S3O Labs can help you build, scale, and succeed with technology.
              </p>
            </ScrollReveal>
            <ScrollReveal delay={320} duration={900}>
              <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                <a
                  href="/#contact"
                  className="inline-flex items-center rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-slate-950 shadow-[0_12px_40px_-12px_rgba(255,255,255,0.45)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_50px_-12px_rgba(165,180,252,0.75)]"
                >
                  Get in touch
                </a>
                <a
                  href="/#work"
                  className="inline-flex items-center rounded-full border border-white/20 bg-white/[0.06] px-7 py-3.5 text-sm font-medium text-white backdrop-blur-md transition-colors duration-300 hover:border-white/40 hover:bg-white/[0.12]"
                >
                  See our work
                </a>
              </div>
            </ScrollReveal>
          </div>
        </ScrollProgress>
      </section>

      <Footer brand={site?.brand || 'S3O Labs'} footerText={site?.footer || ''} />
      <BackToTop />
    </>
  );
}
