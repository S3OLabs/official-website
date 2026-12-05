import { Star } from 'lucide-react';
import type { CSSProperties } from 'react';
import { SectionHeader } from './SectionHeader';
import type { Card, Section } from '@/types/content';

function TestimonialCard({ card, hidden }: { card: Card; hidden: boolean }) {
  const initials = card.title.trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('');
  const rating = Math.min(5, Math.max(0, card.rating || 0));
  const quote = card.description.trim().replace(/^["“]|["”]$/g, '');

  return (
    <figure
      aria-hidden={hidden}
      className="m-0 mr-6 flex w-[320px] shrink-0 flex-col rounded-3xl border border-gray-200/80 bg-white p-7 dark:border-white/10 dark:bg-white/[0.03] sm:w-[420px] sm:p-8"
    >
      {rating > 0 && (
        <span className="mb-6 flex gap-1 text-amber-400" aria-label={`${rating} out of 5 stars`}>
          {Array.from({ length: 5 }, (_, i) => (
            <Star key={i} size={15} fill={i < rating ? 'currentColor' : 'none'} />
          ))}
        </span>
      )}
      <blockquote className="m-0 flex-1 text-[17px] leading-[1.65] text-gray-800 dark:text-gray-200">
        &ldquo;{quote}&rdquo;
      </blockquote>
      <figcaption className="mt-8 flex items-center gap-3.5 border-t border-gray-200/80 pt-6 dark:border-white/10">
        {card.image ? (
          <img src={card.image} alt="" loading="lazy" className="block h-11 w-11 shrink-0 rounded-full object-cover" />
        ) : (
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
            {initials}
          </span>
        )}
        <div className="min-w-0">
          <strong className="block text-sm font-semibold text-gray-950 dark:text-white">{card.title}</strong>
          <span className="text-[13px] text-gray-500 dark:text-gray-400">
            {[card.role, card.company].filter(Boolean).join(' · ')}
          </span>
        </div>
      </figcaption>
    </figure>
  );
}

export function Testimonials({ section }: { section: Section }) {
  if (!section.cards.length) return null;

  // Enough copies per half that the loop never runs out on very wide screens.
  const copies = Math.max(1, Math.ceil(8 / section.cards.length));
  const half = Array.from({ length: copies }, () => section.cards).flat();

  return (
    <section
      className="overflow-hidden bg-white py-24 transition-colors dark:bg-gray-900 md:py-32"
      id={section.id}
      aria-labelledby={`${section.id}-heading`}
    >
      <div className="px-6 md:px-10">
        <SectionHeader
          eyebrow="Testimonials"
          title={section.title}
          description={section.description}
          align="center"
          id={`${section.id}-heading`}
        />
      </div>
      <div className="marquee-wrap fade-x">
        <div className="marquee" style={{ '--marquee-duration': `${half.length * 9}s` } as CSSProperties}>
          {[...half, ...half].map((card, i) => (
            <TestimonialCard key={`${card.id}-${i}`} card={card} hidden={i >= section.cards.length} />
          ))}
        </div>
      </div>
    </section>
  );
}
