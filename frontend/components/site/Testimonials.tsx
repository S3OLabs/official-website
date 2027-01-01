'use client';
import { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { Card } from '@/types/content';
import { SectionHead } from './SectionHead';

/* Client quotes, one at a time. Every quote is in the page, so all of them can be read when
   scripts are unavailable, and sample entries are always labelled as samples. */
export function Testimonials({ title, text, items }: { title: string; text?: string; items: Card[] }) {
  const [index, setIndex] = useState(0);
  if (!items.length) return null;
  const current = Math.min(index, items.length - 1);
  const step = (change: number) => setIndex((current + change + items.length) % items.length);
  return (
    <section id="testimonials" className="section" aria-labelledby="testimonials-title">
      <div className="wrap">
        <SectionHead label="Clients" id="testimonials-title" title={title} text={text} />
        <div className="grid gap-x-6 lg:grid-cols-12">
          <div className="lg:col-span-9 lg:col-start-4">
            <div className="quotes" aria-live="polite">
              {items.map((item, position) => {
                const byline = [item.role, item.company].filter(Boolean).join(', ');
                return (
                  <figure key={item.id} className="quotes__item" data-on={position === current}>
                    <blockquote className="t-statement max-w-[30ch]">&ldquo;{item.description}&rdquo;</blockquote>
                    <figcaption className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2">
                      {item.image && <img src={item.image} alt="" width={48} height={48} loading="lazy" className="h-12 w-12 rounded-[10px] object-cover" />}
                      <span>
                        <span className="block font-semibold">{item.title}</span>
                        {byline && <span className="block text-sm text-muted">{byline}</span>}
                      </span>
                      {Boolean(item.rating) && <span className="tag">{item.rating} / 5</span>}
                      {item.isSample && <span className="tag tag--accent">Sample, not a real client</span>}
                    </figcaption>
                  </figure>
                );
              })}
            </div>
            {items.length > 1 && (
              <div className="quotes__pager">
                <button type="button" className="pager" onClick={() => step(-1)} aria-label="Previous quote"><ArrowLeft size={16} aria-hidden="true" /></button>
                <button type="button" className="pager" onClick={() => step(1)} aria-label="Next quote"><ArrowRight size={16} aria-hidden="true" /></button>
                <span className="t-data ml-2 text-muted">{String(current + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
