import type { ReactNode } from 'react';
import { RevealText } from './ScrollFx';
import { ScrollReveal } from './ScrollReveal';

export const eyebrowClass =
  'text-[11px] font-semibold uppercase tracking-[.22em] text-indigo-600 dark:text-indigo-400';
export const headingClass =
  'font-display text-[2rem] font-semibold leading-[1.08] tracking-[-0.03em] text-gray-950 dark:text-white sm:text-[2.5rem] lg:text-[3.25rem]';
export const leadClass = 'text-base leading-relaxed text-gray-600 dark:text-gray-400 sm:text-lg';

export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
  align = 'split',
  id,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: ReactNode;
  align?: 'split' | 'center';
  id?: string;
}) {
  if (align === 'center') {
    return (
      <div className="mx-auto mb-14 max-w-3xl text-center md:mb-20">
        <ScrollReveal>
          <p className={eyebrowClass}>{eyebrow}</p>
        </ScrollReveal>
        <h2 id={id} className={`${headingClass} mt-5 text-balance`}>
          <RevealText text={title} />
        </h2>
        {description && (
          <ScrollReveal delay={150}>
            <p className={`${leadClass} mx-auto mt-5 max-w-xl`}>{description}</p>
          </ScrollReveal>
        )}
      </div>
    );
  }

  return (
    <div className="mb-14 grid grid-cols-1 gap-6 md:mb-20 lg:grid-cols-12 lg:items-end lg:gap-10">
      <div className="lg:col-span-7">
        <ScrollReveal>
          <p className={eyebrowClass}>{eyebrow}</p>
        </ScrollReveal>
        <h2 id={id} className={`${headingClass} mt-5 text-balance`}>
          <RevealText text={title} />
        </h2>
      </div>
      {(description || action) && (
        <ScrollReveal delay={150} className="lg:col-span-5 lg:pb-2">
          {description && <p className={leadClass}>{description}</p>}
          {action && <div className={description ? 'mt-6' : 'lg:flex lg:justify-end'}>{action}</div>}
        </ScrollReveal>
      )}
    </div>
  );
}
