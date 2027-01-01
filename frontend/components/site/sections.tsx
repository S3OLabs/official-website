import type { CSSProperties, ReactNode } from 'react';
import { formatDate, type ServiceGroup, type TeamMember } from '@/lib/site';
import type { CollectionRecord } from '@/services/cmsApi';
import type { Section, SiteContent } from '@/types/content';
import { AUTOMATION_EXAMPLE } from '@/lib/automationExample';
import { srcSetFor } from '@/lib/pictures';
import { AutomationFlow } from './AutomationFlow';
import { PostRow, WorkCard } from './cards';
import { ChapterNav } from './ChapterNav';
import { ContactForm } from './ContactForm';
import { FaqList } from './FaqList';
import { ButtonLink } from './links';
import { Reveal, ScrollProgress } from './motion';
import { SectionHead } from './SectionHead';
import { ServiceExplorer } from './ServiceExplorer';
import { ScrollWords, Words } from './Words';

/* The sections of the public pages. Each takes the content the editor manages and renders
   nothing when that content is missing, so a hidden area never leaves a gap. */

const vars = (values: Record<string, string | number>) => values as CSSProperties;

export function AboutIntro({ section }: { section: Section }) {
  return (
    <section id="about" className="section" aria-labelledby="about-title">
      <div className="wrap grid gap-x-6 gap-y-6 lg:grid-cols-12">
        <Reveal as="p" kind="fade" className="sechead__label t-label lg:col-span-3 lg:pt-3">About</Reveal>
        <div className="lg:col-span-9">
          <ScrollProgress as="h2" id="about-title" className="t-h2 font-medium" from={0.95} to={0.4}>
            <ScrollWords text={section.title} />
          </ScrollProgress>
          <div className="mt-10 grid gap-8 md:grid-cols-[minmax(0,34rem)_auto] md:items-end md:justify-between lg:mt-14">
            {section.description && <Reveal as="p" className="t-lead whitespace-pre-line">{section.description}</Reveal>}
            <Reveal delay={120}><ButtonLink href="/about" variant="plain">More about us</ButtonLink></Reveal>
          </div>
          {section.image && (
            <Reveal kind="media" className="mt-14">
              <ScrollProgress cross className="parallax aspect-[16/8] max-sm:aspect-[4/3]">
                <img src={section.image} alt="" width={1600} height={800} loading="lazy" decoding="async" />
              </ScrollProgress>
            </Reveal>
          )}
        </div>
      </div>
    </section>
  );
}

/* One worked example of what "automation" means here. It follows the about statement, so it
   starts closer to it than a new topic would. */
export function AutomationSection({ href }: { href?: string }) {
  return (
    <section id="automation" className="section pt-0" aria-labelledby="automation-title">
      <div className="wrap">
        <SectionHead
          label="Automation"
          id="automation-title"
          title={AUTOMATION_EXAMPLE.heading}
          text={AUTOMATION_EXAMPLE.text}
          action={href ? <ButtonLink href={href} variant="plain">How we automate a process</ButtonLink> : undefined}
        />
        <AutomationFlow />
      </div>
    </section>
  );
}

export function ServicesSection({ section, groups }: { section: Section; groups: ServiceGroup[] }) {
  if (!groups.length) return null;
  return (
    <section id="services" className="section section--tint" aria-labelledby="services-title">
      <div className="wrap">
        <SectionHead
          label="Services"
          id="services-title"
          title={section.title}
          text={section.description}
          action={<ButtonLink href="/services" variant="plain">All services</ButtonLink>}
        />
        <Reveal>
          <ServiceExplorer
            groups={groups.map(group => ({
              id: group.id,
              name: group.name,
              services: group.services.map(service => ({ slug: service.slug, title: service.title, text: service.shortDescription, image: service.image, srcSet: srcSetFor(service.image) })),
            }))}
          />
        </Reveal>
      </div>
    </section>
  );
}

function Chapter({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <article id={id} aria-labelledby={id + '-title'}>
      <Reveal as="p" kind="fade" className="t-label text-accent">{label}</Reveal>
      {children}
    </article>
  );
}

/* The centre of the home page: where the company is going, how it thinks and what it is aiming for. */
export function Company({ vision, ideas, targets }: { vision?: Section; ideas?: Section; targets?: Section }) {
  const showIdeas = Boolean(ideas?.cards.length);
  const showTargets = Boolean(targets?.cards.length);
  const chapters = [
    ...(vision ? [{ id: 'vision', label: 'Vision' }] : []),
    ...(showIdeas ? [{ id: 'ideas', label: 'Ideas' }] : []),
    ...(showTargets ? [{ id: 'targets', label: 'Targets' }] : []),
  ];
  if (!chapters.length) return null;
  return (
    <section id="company" className="on-night company" aria-label="Our vision, ideas and targets">
      <div className="wrap grid gap-x-6 gap-y-10 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <div className="lg:sticky lg:top-28">
            <p className="sechead__label t-label">Company</p>
            {chapters.length > 1 && <div className="mt-7 hidden lg:block"><ChapterNav items={chapters} label="Company" /></div>}
          </div>
        </div>
        <div className="grid gap-[clamp(72px,9vw,136px)] lg:col-span-9">
          {vision && (
            <Chapter id="vision" label="Vision">
              <Reveal as="h2" kind="words" id="vision-title" className="t-h2 mt-5 max-w-[20ch]"><Words text={vision.title} /></Reveal>
              {vision.description && <Reveal as="p" delay={140} className="t-lead mt-8 max-w-[40rem] whitespace-pre-line">{vision.description}</Reveal>}
            </Chapter>
          )}
          {showIdeas && ideas && (
            <Chapter id="ideas" label="Ideas">
              <Reveal as="h2" kind="words" id="ideas-title" className="t-h3 mt-5 max-w-[24ch]"><Words text={ideas.title} /></Reveal>
              {ideas.description && <Reveal as="p" delay={120} className="t-lead mt-5 max-w-[38rem]">{ideas.description}</Reveal>}
              <ul className="mt-10 grid gap-x-6 sm:grid-cols-2">
                {ideas.cards.map((card, index) => (
                  <Reveal as="li" key={card.id} delay={(index % 2) * 90} className="border-t border-line pb-10 pt-6">
                    <h3 className="t-h4">{card.title}</h3>
                    {card.description && <p className="mt-3 max-w-[30rem] text-[0.9375rem] leading-relaxed text-muted">{card.description}</p>}
                  </Reveal>
                ))}
              </ul>
            </Chapter>
          )}
          {showTargets && targets && (
            <Chapter id="targets" label="Targets">
              <Reveal as="h2" kind="words" id="targets-title" className="t-h3 mt-5 max-w-[24ch]"><Words text={targets.title} /></Reveal>
              {targets.description && <Reveal as="p" delay={120} className="t-lead mt-5 max-w-[38rem]">{targets.description}</Reveal>}
              <ul className="mt-10 border-b border-line">
                {targets.cards.map(card => (
                  <Reveal as="li" key={card.id} className="grid gap-x-6 gap-y-2 border-t border-line py-7 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-baseline">
                    <h3 className="t-h4">{card.title}</h3>
                    {card.description && <p className="text-[0.9375rem] leading-relaxed text-muted">{card.description}</p>}
                  </Reveal>
                ))}
              </ul>
            </Chapter>
          )}
        </div>
      </div>
    </section>
  );
}

/* Steps are numbered because the order is real: each one depends on the one before it. */
export function Process({ section }: { section: Section }) {
  const steps = section.cards;
  if (!steps.length) return null;
  return (
    <section id="process" className="section" aria-labelledby="process-title">
      <div className="wrap">
        <SectionHead label="Process" id="process-title" title={section.title} text={section.description} />
        <ScrollProgress as="ol" className="process" from={0.85} to={0.35} style={vars({ '--n': steps.length })} data-row={steps.length <= 5}>
          {steps.map((step, index) => (
            <li key={step.id} className="process__step" style={vars({ '--i': index })}>
              <span className="t-data text-muted">{String(index + 1).padStart(2, '0')}</span>
              <h3 className="t-h3 mt-4">{step.title}</h3>
              {step.description && <p className="mt-3 max-w-[30rem] text-[0.9375rem] leading-relaxed text-muted">{step.description}</p>}
            </li>
          ))}
        </ScrollProgress>
      </div>
    </section>
  );
}

export function CtaBand({ section, className = '' }: { section: Section; className?: string }) {
  return (
    <section className={'wrap ' + className} aria-labelledby={'cta-' + section.id}>
      <Reveal kind="media" className="cta on-accent">
        <p className="t-label" aria-hidden="true">S&sup3; &rarr; O</p>
        <div>
          <h2 id={'cta-' + section.id} className="t-h1 max-w-[17ch]" data-size={section.title.length > 44 ? 'sm' : undefined}>{section.title}</h2>
          <div className="mt-8 grid gap-8 md:mt-12 md:grid-cols-[minmax(0,34rem)_auto] md:items-end md:justify-between">
            {section.description && <p className="t-lead">{section.description}</p>}
            <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
              {section.button && section.href && <ButtonLink href={section.href} variant="light">{section.button}</ButtonLink>}
              {section.secondaryButton && section.secondaryHref && (
                <ButtonLink href={section.secondaryHref} variant="plain">{section.secondaryButton}</ButtonLink>
              )}
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export function TeamSection({ members, title = 'The people you will work with.' }: { members: TeamMember[]; title?: string }) {
  if (!members.length) return null;
  const portraits = members.some(member => member.image);
  return (
    <section id="team" className="section" aria-labelledby="team-title">
      <div className="wrap">
        <SectionHead label="Team" id="team-title" title={title} />
        {portraits ? (
          <ul className="grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-4">
            {members.map((member, index) => (
              <Reveal as="li" key={member.id} delay={(index % 4) * 80}>
                <div className="card-media aspect-[4/5]">
                  {member.image ? (
                    <img src={member.image} alt={member.name} width={800} height={1000} loading="lazy" decoding="async" />
                  ) : (
                    <span aria-hidden="true" className="grid h-full w-full place-items-center font-display text-5xl font-semibold tracking-tight text-ink/15">
                      {member.name.split(/\s+/).slice(0, 2).map(word => word[0]).join('')}
                    </span>
                  )}
                </div>
                <h3 className="t-h4 mt-5">{member.name}</h3>
                {member.role && <p className="t-data mt-1 text-muted">{member.role}</p>}
              </Reveal>
            ))}
          </ul>
        ) : (
          <div className="grid gap-x-6 lg:grid-cols-12">
            <ul className="border-b border-line lg:col-span-9 lg:col-start-4">
              {members.map(member => (
                <Reveal as="li" key={member.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-6 gap-y-1 border-t border-line py-6 md:py-7">
                  <h3 className="t-h3">{member.name}</h3>
                  {member.role && <p className="t-data text-muted">{member.role}</p>}
                </Reveal>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

export function FaqSection({ section }: { section: Section }) {
  const items = section.cards.filter(card => card.title.trim() && card.description.trim());
  if (!items.length) return null;
  return (
    <section id="faq" className="section section--tint" aria-labelledby="faq-title">
      <div className="wrap grid gap-x-6 gap-y-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <Reveal as="p" kind="fade" className="sechead__label t-label">Questions</Reveal>
            <Reveal as="h2" kind="words" id="faq-title" className="t-h2 mt-5"><Words text={section.title} /></Reveal>
            {section.description && <Reveal as="p" delay={120} className="t-lead mt-5 max-w-[26rem]">{section.description}</Reveal>}
            {section.button && section.href && (
              <Reveal delay={200} className="mt-8"><ButtonLink href={section.href} variant="outline">{section.button}</ButtonLink></Reveal>
            )}
          </div>
        </div>
        <Reveal className="lg:col-span-7 lg:col-start-6">
          <FaqList items={items.map(card => ({ id: card.id, question: card.title, answer: card.description }))} />
        </Reveal>
      </div>
    </section>
  );
}

export function ContactSection({ section, site, level = 'h2' }: { section: Section; site: SiteContent; level?: 'h1' | 'h2' }) {
  const top = level === 'h1';
  return (
    <section id="contact" className={top ? 'page-top pb-[clamp(72px,9.5vw,148px)]' : 'section'} aria-labelledby="contact-title">
      <div className="wrap grid gap-x-6 gap-y-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Reveal as="p" kind="fade" atLoad={top} className="sechead__label t-label">Contact</Reveal>
          <Reveal as={level} kind="words" atLoad={top} id="contact-title" className={(top ? 't-h1' : 't-h2') + ' mt-5'} {...(top ? { 'data-size': 'sm' } : {})}>
            <Words text={section.title} />
          </Reveal>
          {section.description && <Reveal as="p" atLoad={top} delay={top ? 380 : 120} className="t-lead mt-6 max-w-[30rem]">{section.description}</Reveal>}
          <Reveal as="dl" atLoad={top} delay={top ? 480 : 200} className="mt-10 grid gap-x-6 gap-y-6 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {site.contactEmail && (
              <div>
                <dt className="t-label">Email</dt>
                <dd className="mt-2"><a href={'mailto:' + site.contactEmail} className="link break-all">{site.contactEmail}</a></dd>
              </div>
            )}
            {site.contactPhone && (
              <div>
                <dt className="t-label">Phone</dt>
                <dd className="mt-2"><a href={'tel:' + site.contactPhone.replace(/[^\d+]/g, '')} className="link">{site.contactPhone}</a></dd>
              </div>
            )}
            {site.contactAddress && (
              <div>
                <dt className="t-label">Office</dt>
                <dd className="mt-2 whitespace-pre-line">{site.contactAddress}</dd>
              </div>
            )}
            {site.responseTime && (
              <div>
                <dt className="t-label">Reply time</dt>
                <dd className="mt-2">{site.responseTime}</dd>
              </div>
            )}
          </Reveal>
        </div>
        <Reveal className="lg:col-span-6 lg:col-start-7" atLoad={top} delay={top ? 300 : 120}>
          <ContactForm responseTime={site.responseTime} />
        </Reveal>
      </div>
    </section>
  );
}

/* Company figures. Hidden until the editor confirms real numbers. */
export function Stats({ section }: { section: Section }) {
  if (!section.cards.length) return null;
  return (
    <section className="wrap" aria-label={section.title}>
      <ul className="grid grid-cols-2 border-y border-line lg:grid-cols-4">
        {section.cards.map((card, index) => (
          <Reveal as="li" key={card.id} delay={index * 70} className="py-8 pr-6 md:py-10">
            <p className="font-display text-[clamp(2.5rem,5vw,4.5rem)] font-semibold leading-none tracking-[-0.045em]">{card.title}</p>
            <p className="mt-3 text-sm text-muted">{card.description}</p>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

const symbol = (name: string) => {
  const letters = name.replace(/[^a-zA-Z0-9]/g, '');
  return letters.charAt(0).toUpperCase() + letters.charAt(1).toLowerCase();
};

/* The tools we use, set out as a table of elements. */
export function TechStack({ section }: { section: Section }) {
  if (!section.cards.length) return null;
  return (
    <section className="section" aria-labelledby="stack-title">
      <div className="wrap">
        <SectionHead label="Stack" id="stack-title" title={section.title} text={section.description} />
        <Reveal as="ul" className="grid grid-cols-2 border-l border-t border-line sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {section.cards.map((card, index) => (
            <li key={card.id} className="flex aspect-[4/3] flex-col justify-between border-b border-r border-line p-4">
              <span className="flex items-baseline justify-between">
                <span className="font-display text-2xl font-semibold tracking-tight">{symbol(card.title)}</span>
                <span className="t-data text-muted" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              </span>
              <span className="text-sm text-ink-2">{card.title}</span>
            </li>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

export function WorkTeaser({ section, projects }: { section?: Section; projects: CollectionRecord[] }) {
  if (!projects.length) return null;
  return (
    <section id="work" className="section" aria-labelledby="work-title">
      <div className="wrap">
        <SectionHead
          label="Work"
          id="work-title"
          title={section?.title || 'Selected work'}
          text={section?.description}
          action={<ButtonLink href="/projects" variant="plain">All projects</ButtonLink>}
        />
        <div className="grid gap-x-6 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project, index) => (
            <Reveal key={project.id} delay={(index % 3) * 90}><WorkCard project={project} /></Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function InsightsTeaser({ section, posts }: { section?: Section; posts: CollectionRecord[] }) {
  if (!posts.length) return null;
  return (
    <section id="insights" className="section" aria-labelledby="insights-title">
      <div className="wrap">
        <SectionHead
          label="Insights"
          id="insights-title"
          title={section?.title || 'Insights'}
          text={section?.description}
          action={<ButtonLink href="/blog" variant="plain">All insights</ButtonLink>}
        />
        <div className="border-b border-line">
          {posts.map(post => (
            <Reveal key={post.id}><PostRow post={post} date={formatDate(post.publishedAt || post.createdAt)} /></Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
