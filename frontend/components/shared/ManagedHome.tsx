import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, HeadphonesIcon, Shield, Users, Zap } from "lucide-react";
import { Testimonials } from "./Testimonials";
import { ContactForm } from "./ContactForm";
import { Footer } from "./Footer";
import { Navbar } from "./Navbar";
import { ScrollReveal } from "./ScrollReveal";
import { RevealText, ScrollProgress, ScrollText } from "./ScrollFx";
import { SectionHeader, eyebrowClass, headingClass, leadClass } from "./SectionHeader";
import { Hero } from "./Hero";
import { Leadership, type TeamMember } from "./Leadership";
import { TechStack } from "./TechStack";
import { FAQ } from "./FAQ";
import { BackToTop } from "./BackToTop";
import { visibleSection } from "@/lib/siteSections";
import { ContentCta } from "./ContentBlocks";
import type { CollectionRecord } from "@/services/cmsApi";
import type { Section, SiteContent } from "@/types/content";

function Services({ section, services }: { section: Section; services: CollectionRecord[] }) {
  if (!services.length) return null;
  return (
    <section
      id="services"
      className="bg-white px-6 py-24 transition-colors dark:bg-gray-900 md:px-10 md:py-32"
    >
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          eyebrow="Services"
          title={section.title}
          description={
            section.description
          }
        />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((service, i) => {
            const card = { id: service.id, title: service.title || "", description: service.shortDescription || "", href: "/services/" + service.slug };
            const img = service.image;
            return (
              <ScrollReveal key={card.id} delay={i * 110} duration={900} className="h-full">
                <Link
                  href={card.href || "/services"}
                  className="group flex h-full flex-col overflow-hidden rounded-3xl border border-gray-200/80 bg-white transition-all duration-500 hover:-translate-y-1.5 hover:border-gray-300 hover:shadow-[0_30px_60px_-30px_rgba(15,23,42,0.35)] dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-white/20 dark:hover:shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)]"
                >
                  {img && <div className="relative h-48 overflow-hidden">
                    <img
                      src={img}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-gray-950/50 via-transparent to-transparent" />
                  </div>}
                  <div className="flex flex-1 flex-col p-6">
                    <h3 className="text-lg font-semibold tracking-tight text-gray-950 dark:text-white">
                      {card.title}
                    </h3>
                    <p className="mt-2.5 flex-1 text-sm leading-relaxed text-gray-600 dark:text-gray-400">
                      {card.description}
                    </p>
                    <span className="mt-6 inline-flex items-center gap-1.5 text-[13px] font-semibold text-indigo-600 dark:text-indigo-400">
                      Learn more
                      <ArrowRight
                        size={14}
                        className="transition-transform duration-300 group-hover:translate-x-1"
                      />
                    </span>
                  </div>
                </Link>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function About({ section, features }: { section: Section; features?: Section }) {
  return (
    <section
      id="about"
      className="bg-gray-50 px-6 py-24 transition-colors dark:bg-[#0c111d] md:px-10 md:py-32"
    >
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-4">
            <ScrollReveal>
              <p className={eyebrowClass}>About us</p>
            </ScrollReveal>
            <h2 className={`${headingClass} mt-5 text-balance`}>
              <RevealText text={section.title} />
            </h2>
          </div>
          <div className="lg:col-span-8">
            <ScrollText
              text={
                section.description
              }
              className="font-display text-[1.5rem] font-medium leading-[1.3] tracking-[-0.02em] text-gray-950 dark:text-white sm:text-[2rem] lg:text-[2.5rem]"
            />
          </div>
        </div>

        {section.image && <ScrollReveal duration={1000} className="mt-16 md:mt-24">
          <ScrollProgress className="relative aspect-[4/3] overflow-clip rounded-[28px] sm:aspect-[16/9] lg:aspect-[21/9] lg:rounded-[36px]">
            <img
              src={section.image}
              alt="S3O Labs office"
              loading="lazy"
              className="parallax-media h-full w-full object-cover"
            />
          </ScrollProgress>
        </ScrollReveal>}

        {!!features?.cards.length && <div className="mt-14 grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 md:mt-20 lg:grid-cols-4">
          {(features?.cards || []).map((card, i) => (
            <ScrollReveal key={card.id} delay={i * 110} duration={800}>
              <div className="border-t border-gray-200 pt-6 dark:border-white/10">
                <Shield size={22} strokeWidth={1.75} className="text-indigo-600 dark:text-indigo-400" />
                <h3 className="mt-5 text-base font-semibold text-gray-950 dark:text-white">{card.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{card.description}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>}
      </div>
    </section>
  );
}

function Process({ section }: { section?: Section }) {
  if (!section?.visible || !section.cards.length) return null;
  return (
    <section className="bg-white px-6 py-24 transition-colors dark:bg-gray-900 md:px-10 md:py-32">
      <div className="mx-auto max-w-7xl">
        <SectionHeader eyebrow="Our process" title={section.title} description={section.description} align="center" />
        <ScrollProgress from={0.85} to={0.6} className="relative">
          <div
            aria-hidden
            className="absolute bottom-2 left-[6.5px] top-2 w-[2px] rounded-full bg-gray-200 dark:bg-white/10 md:bottom-auto md:left-0 md:right-0 md:top-[6.5px] md:h-[2px] md:w-auto"
          >
            <div className="process-fill h-full w-full rounded-full bg-gradient-to-b from-indigo-500 to-sky-400 md:bg-gradient-to-r" />
          </div>
          <ol className="grid grid-cols-1 gap-12 md:grid-cols-4 md:gap-8">
            {section.cards.map((s, i) => (
              <li
                key={s.id}
                className="process-step relative pl-10 md:pl-0 md:pt-12"
                style={{ "--at": i / section.cards.length } as CSSProperties}
              >
                <span
                  aria-hidden
                  className="process-dot absolute left-0 top-1 h-[15px] w-[15px] rounded-full border border-gray-300 bg-white dark:border-white/25 dark:bg-gray-900 md:top-0"
                />
                <div className="process-body">
                  <span className="font-display text-sm font-medium tabular-nums text-indigo-600 dark:text-indigo-400">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-3 text-xl font-semibold tracking-tight text-gray-950 dark:text-white">
                    {s.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-gray-600 dark:text-gray-400 md:max-w-[260px]">
                    {s.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </ScrollProgress>
      </div>
    </section>
  );
}

function CaseStudies({ projects, section }: { projects: CollectionRecord[]; section?: Section }) {
  if (!section?.visible || !projects.length) return null;
  return (
    <section
      id="work"
      className="bg-gray-50 px-6 py-24 transition-colors dark:bg-[#0c111d] md:px-10 md:py-32"
    >
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          eyebrow="Case studies"
          title={section.title}
          description={section.description}
          action={
            <Link
              href="/projects"
              className="group inline-flex items-center gap-2 text-sm font-semibold text-gray-950 dark:text-white"
            >
              View all projects
              <span className="grid h-8 w-8 place-items-center rounded-full border border-gray-300 transition-colors duration-300 group-hover:border-indigo-600 group-hover:bg-indigo-600 group-hover:text-white dark:border-white/20">
                <ArrowUpRight size={15} />
              </span>
            </Link>
          }
        />
        <div className="flex flex-col gap-6 lg:gap-8">
          {projects.map((c, i) => (
            // Each card pins a little lower than the one before, so they stack as you scroll.
            <div key={c.id} className="lg:sticky" style={{ top: `calc(6rem + ${i * 1.5}rem)` }}>
              <ScrollReveal duration={900}>
                <article className="grid grid-cols-1 overflow-hidden rounded-[28px] border border-gray-200/80 bg-white shadow-[0_-12px_40px_-24px_rgba(15,23,42,0.25)] dark:border-white/10 dark:bg-[#131a2a] dark:shadow-[0_-12px_40px_-20px_rgba(0,0,0,0.7)] lg:h-[460px] lg:grid-cols-2">
                  <div className="flex flex-col justify-between gap-10 p-8 md:p-12">
                    <span className="text-sm tabular-nums text-gray-950 dark:text-white">
                      {String(i + 1).padStart(2, "0")}
                      <span className="text-gray-400 dark:text-gray-500">
                        {" "}
                        / {String(projects.length).padStart(2, "0")}
                      </span>
                    </span>
                    <div>
                      <h3 className="text-2xl font-semibold leading-tight tracking-tight text-gray-950 dark:text-white md:text-[2rem]">
                        {c.name}
                      </h3>
                      <p className="mt-4 max-w-md leading-relaxed text-gray-600 dark:text-gray-400">
                        {c.overview}
                      </p>
                      <ul className="mt-6 flex flex-wrap gap-2">
                        {(c.technologies || []).map((t) => (
                          <li
                            key={t}
                            className="rounded-full border border-gray-200 px-3 py-1 text-xs font-medium text-gray-600 dark:border-white/10 dark:text-gray-300"
                          >
                            {t}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <Link
                      href={"/projects/" + c.slug}
                      className="group inline-flex items-center gap-2 self-start text-sm font-semibold text-indigo-600 dark:text-indigo-400"
                    >
                      View case study
                      <ArrowRight
                        size={15}
                        className="transition-transform duration-300 group-hover:translate-x-1"
                      />
                    </Link>
                  </div>
                  {c.image && <ScrollProgress className="relative h-64 overflow-clip lg:h-full">
                    <img
                      src={c.image}
                      alt=""
                      loading="lazy"
                      className="parallax-media h-full w-full object-cover"
                    />
                  </ScrollProgress>}
                </article>
              </ScrollReveal>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ContactSection({ section, content }: { section: Section; content: SiteContent }) {
  const details = [{label: "Email", value: content.contactEmail, href: content.contactEmail ? "mailto:" + content.contactEmail : ""}, {label: "Phone", value: content.contactPhone, href: content.contactPhone ? "tel:" + content.contactPhone.replace(/[^+0-9]/g, "") : ""}, {label: "Office", value: content.contactAddress}, {label: "Response time", value: content.responseTime}].filter(item => item.value);
  return (
    <section
      id="contact"
      className="bg-gray-50 px-6 py-24 transition-colors dark:bg-[#0c111d] md:px-10 md:py-32"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-14 lg:grid-cols-2 lg:gap-20">
        <div>
          <ScrollReveal>
            <p className={eyebrowClass}>Contact</p>
          </ScrollReveal>
          <h2 className={`${headingClass} mt-5 text-balance`}>
            <RevealText text={section.title} />
          </h2>
          <ScrollReveal delay={150}>
            <p className={`${leadClass} mt-5 max-w-md`}>
              {section.description}
            </p>
          </ScrollReveal>
          <dl className="mt-12">
            {details.map((d, i) => (
              <ScrollReveal key={d.label} delay={200 + i * 90}>
                <div className="flex items-baseline justify-between gap-6 border-t border-gray-200 py-5 dark:border-white/10">
                  <dt className="text-sm text-gray-500 dark:text-gray-400">{d.label}</dt>
                  <dd className="m-0 text-right text-[15px] font-medium text-gray-950 dark:text-white">
                    {d.href ? (
                      <a href={d.href} className="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400">
                        {d.value}
                      </a>
                    ) : (
                      d.value
                    )}
                  </dd>
                </div>
              </ScrollReveal>
            ))}
          </dl>
        </div>
        <ScrollReveal delay={150} duration={900}>
          <ContactForm />
        </ScrollReveal>
      </div>
    </section>
  );
}

export function ManagedHome({
  content,
  team,
  projects = [],
  services = [],
}: {
  content: SiteContent;
  projects?: CollectionRecord[];
  services?: CollectionRecord[];
  team?: TeamMember[];
}) {
  const sections = content.sections;
  const hero = visibleSection(sections, 'hero'), about = visibleSection(sections, 'about');
  const servicesIntro = visibleSection(sections, 'services'), projectsIntro = visibleSection(sections, 'projects');
  const testimonials = visibleSection(sections, 'testimonials'), techstack = visibleSection(sections, 'tech-stack');
  const faq = visibleSection(sections, 'faq'), contact = visibleSection(sections, 'contact');
  const statistics = visibleSection(sections, 'statistics');
  const stats = (statistics?.cards || []).flatMap(card => { const match = card.title.match(/^(\d+(?:\.\d+)?)(.*)$/); return match ? [{end:Number(match[1]),suffix:match[2],label:card.description}] : []; });

  return (
    <>
      <Navbar contactHref={visibleSection(content.sections,'contact') ? '/#contact' : content.contactEmail ? 'mailto:' + content.contactEmail : ''}/>
      {hero && <Hero section={hero} stats={stats} />}
      {servicesIntro && <Services section={servicesIntro} services={services}/>}
      {techstack && <TechStack section={techstack} />}
      {about && <About section={about} features={visibleSection(sections,"features")}/>}
      <Leadership members={team} />
      <Process section={visibleSection(sections,"process")}/>
      <CaseStudies projects={projects} section={projectsIntro}/>
      {testimonials && <Testimonials section={testimonials} />}
      <ContentCta section={visibleSection(sections,"cta")}/>
      {faq && <FAQ section={faq} />}
      {contact && <ContactSection section={contact} content={content}/>}
      <Footer site={content}/>
      <BackToTop />
    </>
  );
}
