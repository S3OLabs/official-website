'use client';
import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';
import { RevealText } from './ScrollFx';
import { eyebrowClass, headingClass, leadClass } from './SectionHeader';
import type { Section } from '@/types/content';

const DEFAULT_FAQS = [
  { q: 'What industries do you work with?', a: 'We serve clients across healthcare, fintech, e-commerce, logistics, education, and SaaS. Our team adapts quickly to domain-specific requirements and compliance standards, so we can deliver solutions that meet the unique challenges of your industry.' },
  { q: 'How long does a typical project take?', a: 'Timelines vary based on scope and complexity. A focused MVP typically takes 8–12 weeks, while a full enterprise platform may span 4–6 months. We provide a detailed roadmap during our discovery phase so you have clear milestones from day one.' },
  { q: 'Do you offer ongoing support and maintenance?', a: 'Absolutely. We offer flexible support packages including 24/7 monitoring, bug fixes, performance optimization, security patches, and feature enhancements. Our goal is to keep your software running smoothly long after launch.' },
  { q: 'What is your development process?', a: 'We follow an agile methodology with two-week sprints. Each sprint includes planning, development, testing, and a demo. You get full visibility into progress through daily standups, shared project boards, and biweekly stakeholder reviews.' },
  { q: 'Can you work with our existing team?', a: 'Yes. We frequently embed our engineers alongside client teams. Whether you need to augment your staff for a specific initiative or want a dedicated team that collaborates closely with your in-house developers, we adapt to your workflow.' },
  { q: 'How do you handle project communication?', a: 'We use Slack or Microsoft Teams for daily communication, along with weekly status reports and sprint reviews. Every project has a dedicated project manager who serves as your single point of contact, ensuring nothing falls through the cracks.' },
];

interface FaqItem { q: string; a: string }

function AccordionItem({ faq, index, isOpen, toggle }: { faq: FaqItem; index: number; isOpen: boolean; toggle: () => void }) {
  return (
    <div className="border-b border-gray-200 dark:border-white/10">
      <h3 className="m-0">
        <button
          type="button"
          onClick={toggle}
          aria-expanded={isOpen}
          aria-controls={`faq-panel-${index}`}
          className="group flex w-full items-center justify-between gap-6 py-6 text-left md:py-7"
        >
          <span
            className={`font-display text-lg font-medium tracking-tight transition-colors duration-300 md:text-xl ${
              isOpen
                ? 'text-indigo-600 dark:text-indigo-400'
                : 'text-gray-950 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400'
            }`}
          >
            {faq.q}
          </span>
          <span
            aria-hidden
            className={`relative grid h-9 w-9 shrink-0 place-items-center rounded-full border transition-all duration-500 ${
              isOpen
                ? 'rotate-180 border-indigo-600 bg-indigo-600 text-white'
                : 'border-gray-300 text-gray-900 dark:border-white/20 dark:text-white'
            }`}
          >
            <span className="absolute h-[1.5px] w-3 rounded-full bg-current" />
            <span
              className={`absolute h-3 w-[1.5px] rounded-full bg-current transition-transform duration-500 ${
                isOpen ? 'scale-y-0' : ''
              }`}
            />
          </span>
        </button>
      </h3>
      <div
        id={`faq-panel-${index}`}
        role="region"
        className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(.16,1,.3,1)] ${
          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <p className="m-0 max-w-2xl pb-7 text-[15px] leading-relaxed text-gray-600 dark:text-gray-400">
            {faq.a}
          </p>
        </div>
      </div>
    </div>
  );
}

export function FAQ({ section }: { section?: Section }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  if (section?.visible === false) return null;

  const faqs: FaqItem[] = section?.cards?.length
    ? section.cards.map((card) => ({ q: card.title, a: card.description }))
    : DEFAULT_FAQS;

  return (
    <section
      id="faq"
      className="bg-white px-6 py-24 transition-colors dark:bg-gray-900 md:px-10 md:py-32"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <ScrollReveal>
              <p className={eyebrowClass}>FAQ</p>
            </ScrollReveal>
            <h2 className={`${headingClass} mt-5 text-balance`}>
              <RevealText text={section?.title || 'Frequently Asked Questions'} />
            </h2>
            <ScrollReveal delay={150}>
              <p className={`${leadClass} mt-5`}>
                {section?.description || 'Everything you need to know about working with us'}
              </p>
              <a
                href="#contact"
                className="group mt-8 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 dark:text-indigo-400"
              >
                Ask us directly
                <ArrowRight size={15} className="transition-transform duration-300 group-hover:translate-x-1" />
              </a>
            </ScrollReveal>
          </div>
        </div>
        <div className="border-t border-gray-200 dark:border-white/10 lg:col-span-8">
          {faqs.map((faq, i) => (
            <ScrollReveal key={i} delay={i * 70} duration={700}>
              <AccordionItem
                faq={faq}
                index={i}
                isOpen={openIndex === i}
                toggle={() => setOpenIndex(openIndex === i ? null : i)}
              />
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
