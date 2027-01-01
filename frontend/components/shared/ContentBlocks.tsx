import { ArrowRight, Heart, Lightbulb, Shield, Target, Users, Zap } from 'lucide-react';
import type { Section } from '@/types/content';
import { ScrollReveal } from './ScrollReveal';
import { RevealText, ScrollProgress, ScrollText } from './ScrollFx';
import { SectionHeader } from './SectionHeader';

const ICONS = [Users, Zap, Shield, Heart, Target, Lightbulb];

export function CompanyStats({ section }: { section?: Section }) {
  if (!section?.visible || !section.cards.length) return null;
  return <section className="bg-white px-6 py-20 transition-colors dark:bg-gray-900 md:px-10"><div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 sm:grid-cols-4">
    {section.cards.map((card, index) => <ScrollReveal key={card.id} delay={index * 100}><div className="text-center"><p className="font-display text-4xl font-semibold tracking-tight text-gray-950 dark:text-white sm:text-5xl">{card.title}</p><p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{card.description}</p></div></ScrollReveal>)}
  </div></section>;
}

export function Highlights({ section }: { section?: Section }) {
  if (!section?.visible || !section.cards.length) return null;
  return <section className="bg-white px-6 py-24 transition-colors dark:bg-gray-900 md:px-10 md:py-32"><div className="mx-auto max-w-7xl">
    <SectionHeader eyebrow="Our approach" title={section.title} description={section.description} align="center"/>
    <div className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">{section.cards.map((card, index) => {
      const Icon = ICONS[index % ICONS.length];
      return <ScrollReveal key={card.id} delay={index * 110}><div className="border-t border-gray-200 pt-6 dark:border-white/10"><Icon size={22} className="text-indigo-600 dark:text-indigo-400"/><h3 className="mt-5 text-base font-semibold text-gray-950 dark:text-white">{card.title}</h3><p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{card.description}</p></div></ScrollReveal>;
    })}</div>
  </div></section>;
}

export function Mission({ section }: { section?: Section }) {
  if (!section?.visible) return null;
  return <section className="bg-gray-50 px-6 py-24 dark:bg-[#0c111d] md:px-10 md:py-32"><div className="mx-auto max-w-7xl"><SectionHeader eyebrow="Our mission" title={section.title} align="center"/><ScrollText text={section.description} className="mx-auto max-w-4xl text-center font-display text-xl leading-relaxed text-gray-950 dark:text-white sm:text-3xl"/></div></section>;
}

export function ContentCta({ section }: { section?: Section }) {
  if (!section?.visible) return null;
  return <section className="bg-white px-3 py-6 dark:bg-gray-900 sm:px-4 lg:px-6"><ScrollProgress from={1} to={0.85}><div className="scroll-scale relative isolate overflow-clip rounded-[28px] bg-[#050816] px-6 py-24 text-center ring-1 ring-slate-900/10 dark:ring-white/10 md:py-32 lg:rounded-[36px]">
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10"><div className="hero-glow absolute -left-32 -top-40 h-[520px] w-[520px] rounded-full bg-indigo-600/35 blur-[130px]"/><div className="hero-grid hero-grid-center absolute inset-0"/></div>
    <h2 className="mx-auto max-w-4xl text-balance font-display text-4xl font-semibold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl"><RevealText text={section.title}/></h2>
    {section.description && <ScrollReveal><p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">{section.description}</p></ScrollReveal>}
    <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
      {section.button && section.href && <a href={section.href} className="group inline-flex items-center gap-3 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-slate-950">{section.button}<ArrowRight size={16}/></a>}
      {section.secondaryButton && section.secondaryHref && <a href={section.secondaryHref} className="inline-flex items-center rounded-full border border-white/20 bg-white/[0.06] px-7 py-3.5 text-sm font-medium text-white">{section.secondaryButton}</a>}
    </div>
  </div></ScrollProgress></section>;
}
