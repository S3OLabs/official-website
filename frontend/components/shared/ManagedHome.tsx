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
import type { Section, SiteContent } from "@/types/content";

const SERVICE_FALLBACK_IMAGES = [
  "/images/service-custom.jpg",
  "/images/service-web.jpg",
  "/images/service-mobile.jpg",
  "/images/service-cloud.jpg",
];

const STATS = [
  { end: 150, suffix: "+", label: "Projects delivered" },
  { end: 50, suffix: "+", label: "Clients worldwide" },
  { end: 12, suffix: "+", label: "Years in business" },
  { end: 99.9, suffix: "%", label: "Uptime guaranteed" },
];

const FEATURES = [
  {
    Icon: Users,
    title: "Dedicated teams",
    text: "Senior engineers and designers assigned to your project full-time.",
  },
  {
    Icon: Zap,
    title: "Agile delivery",
    text: "Two-week sprints with demos, so you see progress every step.",
  },
  {
    Icon: Shield,
    title: "Enterprise security",
    text: "SOC 2 practices, code audits, and secure-by-design architecture.",
  },
  {
    Icon: HeadphonesIcon,
    title: "24/7 support",
    text: "Round-the-clock monitoring and incident response post-launch.",
  },
];

const STEPS = [
  {
    num: "01",
    title: "Discovery",
    text: "We learn your business, users, and goals to define clear requirements and a technical roadmap.",
  },
  {
    num: "02",
    title: "Design",
    text: "UX research, wireframes, and high-fidelity prototypes validated with your stakeholders.",
  },
  {
    num: "03",
    title: "Development",
    text: "Agile sprints with continuous integration, code reviews, and biweekly demos.",
  },
  {
    num: "04",
    title: "Delivery",
    text: "Launch, monitoring, performance tuning, and ongoing support to keep you growing.",
  },
];

const CASES = [
  {
    img: "/images/dashboard-screen.jpg",
    title: "Real-time analytics platform",
    desc: "Built a data-visualization dashboard processing 2M+ events per day for a fintech client.",
    tags: ["React", "Node.js", "PostgreSQL"],
  },
  {
    img: "/images/laptop-code.jpg",
    title: "E-commerce microservices migration",
    desc: "Migrated a monolith to 14 microservices, cutting deploy time from 45 minutes to 3.",
    tags: ["Kubernetes", "Go", "AWS"],
  },
  {
    img: "/images/server-room.jpg",
    title: "Healthcare data infrastructure",
    desc: "Designed a HIPAA-compliant cloud platform handling 500k patient records securely.",
    tags: ["Azure", "Terraform", "Python"],
  },
];

const CONTACT_DETAILS = [
  { label: "Email", value: "hello@s3olabs.studio", href: "mailto:hello@s3olabs.studio" },
  { label: "Office", value: "San Francisco, California" },
  { label: "Response time", value: "Within 24 hours" },
];

function Services({ section }: { section: Section }) {
  return (
    <section
      id="services"
      className="bg-white px-6 py-24 transition-colors dark:bg-gray-900 md:px-10 md:py-32"
    >
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          eyebrow="Services"
          title={section.title || "End-to-end software solutions"}
          description={
            section.description ||
            "We help businesses of all sizes build, scale, and maintain world-class software products."
          }
        />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {section.cards.map((card, i) => {
            const img = card.image || SERVICE_FALLBACK_IMAGES[i % SERVICE_FALLBACK_IMAGES.length];
            return (
              <ScrollReveal key={card.id} delay={i * 110} duration={900} className="h-full">
                <Link
                  href={card.href || "/services"}
                  className="group flex h-full flex-col overflow-hidden rounded-3xl border border-gray-200/80 bg-white transition-all duration-500 hover:-translate-y-1.5 hover:border-gray-300 hover:shadow-[0_30px_60px_-30px_rgba(15,23,42,0.35)] dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-white/20 dark:hover:shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)]"
                >
                  <div className="relative h-48 overflow-hidden">
                    <img
                      src={img}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-gray-950/50 via-transparent to-transparent" />
                  </div>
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

function About({ section }: { section: Section }) {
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
              <RevealText text={section.title || "Technology that works for you"} />
            </h2>
          </div>
          <div className="lg:col-span-8">
            <ScrollText
              text={
                section.description ||
                "We combine deep technical expertise with a consultative approach to deliver software that solves real business problems."
              }
              className="font-display text-[1.5rem] font-medium leading-[1.3] tracking-[-0.02em] text-gray-950 dark:text-white sm:text-[2rem] lg:text-[2.5rem]"
            />
          </div>
        </div>

        <ScrollReveal duration={1000} className="mt-16 md:mt-24">
          <ScrollProgress className="relative aspect-[4/3] overflow-clip rounded-[28px] sm:aspect-[16/9] lg:aspect-[21/9] lg:rounded-[36px]">
            <img
              src={section.image || "/images/office-modern.jpg"}
              alt="S3O Labs office"
              loading="lazy"
              className="parallax-media h-full w-full object-cover"
            />
          </ScrollProgress>
        </ScrollReveal>

        <div className="mt-14 grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 md:mt-20 lg:grid-cols-4">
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
  );
}

function Process() {
  return (
    <section className="bg-white px-6 py-24 transition-colors dark:bg-gray-900 md:px-10 md:py-32">
      <div className="mx-auto max-w-7xl">
        <SectionHeader eyebrow="Our process" title="How we work" align="center" />
        <ScrollProgress from={0.85} to={0.6} className="relative">
          <div
            aria-hidden
            className="absolute bottom-2 left-[6.5px] top-2 w-[2px] rounded-full bg-gray-200 dark:bg-white/10 md:bottom-auto md:left-0 md:right-0 md:top-[6.5px] md:h-[2px] md:w-auto"
          >
            <div className="process-fill h-full w-full rounded-full bg-gradient-to-b from-indigo-500 to-sky-400 md:bg-gradient-to-r" />
          </div>
          <ol className="grid grid-cols-1 gap-12 md:grid-cols-4 md:gap-8">
            {STEPS.map((s, i) => (
              <li
                key={s.num}
                className="process-step relative pl-10 md:pl-0 md:pt-12"
                style={{ "--at": i / STEPS.length } as CSSProperties}
              >
                <span
                  aria-hidden
                  className="process-dot absolute left-0 top-1 h-[15px] w-[15px] rounded-full border border-gray-300 bg-white dark:border-white/25 dark:bg-gray-900 md:top-0"
                />
                <div className="process-body">
                  <span className="font-display text-sm font-medium tabular-nums text-indigo-600 dark:text-indigo-400">
                    {s.num}
                  </span>
                  <h3 className="mt-3 text-xl font-semibold tracking-tight text-gray-950 dark:text-white">
                    {s.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-gray-600 dark:text-gray-400 md:max-w-[260px]">
                    {s.text}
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

function CaseStudies() {
  return (
    <section
      id="work"
      className="bg-gray-50 px-6 py-24 transition-colors dark:bg-[#0c111d] md:px-10 md:py-32"
    >
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          eyebrow="Case studies"
          title="Featured work"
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
          {CASES.map((c, i) => (
            // Each card pins a little lower than the one before, so they stack as you scroll.
            <div key={c.title} className="lg:sticky" style={{ top: `calc(6rem + ${i * 1.5}rem)` }}>
              <ScrollReveal duration={900}>
                <article className="grid grid-cols-1 overflow-hidden rounded-[28px] border border-gray-200/80 bg-white shadow-[0_-12px_40px_-24px_rgba(15,23,42,0.25)] dark:border-white/10 dark:bg-[#131a2a] dark:shadow-[0_-12px_40px_-20px_rgba(0,0,0,0.7)] lg:h-[460px] lg:grid-cols-2">
                  <div className="flex flex-col justify-between gap-10 p-8 md:p-12">
                    <span className="text-sm tabular-nums text-gray-950 dark:text-white">
                      {String(i + 1).padStart(2, "0")}
                      <span className="text-gray-400 dark:text-gray-500">
                        {" "}
                        / {String(CASES.length).padStart(2, "0")}
                      </span>
                    </span>
                    <div>
                      <h3 className="text-2xl font-semibold leading-tight tracking-tight text-gray-950 dark:text-white md:text-[2rem]">
                        {c.title}
                      </h3>
                      <p className="mt-4 max-w-md leading-relaxed text-gray-600 dark:text-gray-400">
                        {c.desc}
                      </p>
                      <ul className="mt-6 flex flex-wrap gap-2">
                        {c.tags.map((t) => (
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
                      href="/projects"
                      className="group inline-flex items-center gap-2 self-start text-sm font-semibold text-indigo-600 dark:text-indigo-400"
                    >
                      View case study
                      <ArrowRight
                        size={15}
                        className="transition-transform duration-300 group-hover:translate-x-1"
                      />
                    </Link>
                  </div>
                  <ScrollProgress className="relative h-64 overflow-clip lg:h-full">
                    <img
                      src={c.img}
                      alt=""
                      loading="lazy"
                      className="parallax-media h-full w-full object-cover"
                    />
                  </ScrollProgress>
                </article>
              </ScrollReveal>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CtaBanner() {
  return (
    <section className="bg-white px-3 py-6 transition-colors dark:bg-gray-900 sm:px-4 lg:px-6">
      <ScrollProgress from={1} to={0.85}>
        <div className="scroll-scale relative isolate overflow-clip rounded-[28px] bg-[#050816] px-6 py-24 text-center ring-1 ring-slate-900/10 dark:ring-white/10 md:py-32 lg:rounded-[36px]">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="hero-glow absolute -left-32 -top-40 h-[520px] w-[520px] rounded-full bg-indigo-600/35 blur-[130px]" />
            <div className="hero-glow hero-glow-alt absolute -bottom-48 -right-24 h-[520px] w-[520px] rounded-full bg-sky-500/20 blur-[130px]" />
            <div className="hero-grid hero-grid-center absolute inset-0" />
          </div>
          <h2 className="mx-auto max-w-4xl text-balance font-display text-[2.25rem] font-semibold leading-[1.05] tracking-[-0.035em] text-white sm:text-5xl lg:text-[4rem]">
            <RevealText text="Ready to transform" />{" "}
            <RevealText text="your business?" wordClassName="hero-accent" delay={160} />
          </h2>
          <ScrollReveal delay={250} duration={900}>
            <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Let&apos;s talk about how S3O Labs can help you build, scale, and succeed with technology.
            </p>
          </ScrollReveal>
          <ScrollReveal delay={380} duration={900}>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <a
                href="#contact"
                className="group inline-flex items-center gap-3 rounded-full bg-white py-2 pl-7 pr-2 text-sm font-semibold text-slate-950 shadow-[0_12px_40px_-12px_rgba(255,255,255,0.45)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_50px_-12px_rgba(165,180,252,0.75)]"
              >
                Get in touch
                <span className="grid h-10 w-10 place-items-center rounded-full bg-indigo-600 text-white transition-all duration-300 group-hover:translate-x-0.5 group-hover:bg-indigo-500">
                  <ArrowRight size={16} />
                </span>
              </a>
              <a
                href="#work"
                className="inline-flex items-center rounded-full border border-white/20 bg-white/[0.06] px-7 py-[1.125rem] text-sm font-medium text-white backdrop-blur-md transition-colors duration-300 hover:border-white/40 hover:bg-white/[0.12]"
              >
                See our work
              </a>
            </div>
          </ScrollReveal>
        </div>
      </ScrollProgress>
    </section>
  );
}

function ContactSection({ section }: { section: Section }) {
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
            <RevealText text={section.title || "Ready to start your project?"} />
          </h2>
          <ScrollReveal delay={150}>
            <p className={`${leadClass} mt-5 max-w-md`}>
              {section.description || "Get in touch and let's discuss how we can help."}
            </p>
          </ScrollReveal>
          <dl className="mt-12">
            {CONTACT_DETAILS.map((d, i) => (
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
}: {
  content: SiteContent;
  projects?: unknown[];
  blog?: unknown[];
  team?: TeamMember[];
}) {
  const sections = content.sections.filter((s) => s.visible);
  const hero = sections.find((s) => s.type === "hero");
  const about = sections.find((s) => s.id === "about" || s.module === "about");
  const services = sections.find(
    (s) => s.id === "services" || s.module === "services",
  );
  const testimonials = sections.find((s) => s.type === "testimonials");
  const techstack = sections.find((s) => s.type === "techstack" || s.id === "techstack");
  const faq = sections.find((s) => s.type === "faq" || s.id === "faq");
  const contact = sections.find(
    (s) => s.module === "contact" || s.id === "contact" || s.type === "cta",
  );

  return (
    <>
      <Navbar />
      {hero && <Hero section={hero} stats={STATS} />}
      {services && <Services section={services} />}
      {techstack && <TechStack section={techstack} />}
      {about && <About section={about} />}
      <Leadership members={team} />
      <Process />
      <CaseStudies />
      {testimonials && <Testimonials section={testimonials} />}
      <CtaBanner />
      {faq && <FAQ section={faq} />}
      {contact && <ContactSection section={contact} />}
      <Footer brand={content.brand} footerText={content.footer} />
      <BackToTop />
    </>
  );
}
