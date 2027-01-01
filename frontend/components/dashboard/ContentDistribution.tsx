import { BarChart3 } from 'lucide-react';
import { areaDefinition } from '@/lib/siteSections';
import type { Section } from '@/types/content';

const labels: Record<string, string> = {
  hero: 'Hero', home: 'Hero', about: 'About', services: 'Services',
  'tech-stack': 'Technology', techstack: 'Technology', testimonials: 'Testimonials',
  contact: 'Contact', faq: 'FAQ',
};

export default function ContentDistribution({ sections }: { sections: Section[] }) {
  sections = sections.filter(section => areaDefinition(section)?.cards);
  const maximum = Math.max(1, ...sections.map(section => section.cards.length));
  const total = sections.reduce((count, section) => count + section.cards.length, 0);
  return (
    <section className="cms-panel cms-distribution">
      <div className="cms-toolbar">
        <div><h2>Content overview</h2><p>Card content, including hidden website areas.</p></div>
        <span className="cms-chart-total"><BarChart3 size={14} /> {total} cards</span>
      </div>
      <div className="cms-distribution-chart" role="img" aria-label={sections.map(section => `${section.title}: ${section.cards.length} cards`).join(', ')}>
        {sections.map(section => (
          <div className="cms-chart-row" key={section.id}>
            <span title={section.title}>{areaDefinition(section)?.label || labels[section.module || section.id] || section.title || 'Section'}</span>
            <div className="cms-chart-track"><span style={{ width: `${section.cards.length / maximum * 100}%` }} /></div>
            <strong>{section.cards.length}</strong>
          </div>
        ))}
      </div>
      <div className="cms-chart-caption"><span><i /> Content cards</span><span>{sections.length} card-based areas</span></div>
    </section>
  );
}
