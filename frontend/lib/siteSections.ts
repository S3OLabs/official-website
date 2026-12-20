import type { Section } from '@/types/content';

export const SITE_AREAS = [
  { id: 'hero', label: 'Hero banner', type: 'hero', cards: false },
  { id: 'statistics', label: 'Company statistics', type: 'cards', cards: true },
  { id: 'about', label: 'About introduction', type: 'text', cards: false },
  { id: 'features', label: 'Company highlights', type: 'cards', cards: true },
  { id: 'mission', label: 'Our mission', type: 'text', cards: false },
  { id: 'values', label: 'Company values', type: 'cards', cards: true },
  { id: 'process', label: 'How we work', type: 'cards', cards: true },
  { id: 'services', label: 'Services introduction', type: 'cards', cards: false },
  { id: 'projects', label: 'Projects introduction', type: 'cards', cards: false },
  { id: 'blog', label: 'Blog introduction', type: 'text', cards: false },
  { id: 'tech-stack', label: 'Technology stack', type: 'techstack', cards: true },
  { id: 'testimonials', label: 'Client testimonials', type: 'testimonials', cards: true },
  { id: 'faq', label: 'Frequently asked questions', type: 'faq', cards: true },
  { id: 'cta', label: 'Homepage call to action', type: 'cta', cards: false },
  { id: 'about-cta', label: 'About page call to action', type: 'cta', cards: false },
  { id: 'contact', label: 'Contact section', type: 'cta', cards: false },
] as const;

export function sectionArea(section: Section) {
  if (section.module) return section.module;
  if (section.type === 'hero') return 'hero';
  if (section.id === 'techstack' || section.type === 'techstack') return 'tech-stack';
  if (section.type === 'testimonials' || section.type === 'faq') return section.type;
  return section.id;
}

export const areaDefinition = (section: Section) => SITE_AREAS.find(area => area.id === sectionArea(section));
export const visibleSection = (sections: Section[], area: string) => sections.find(section => sectionArea(section) === area && section.visible);

export function sectionMatches(section: Section, module: string) {
  const area = sectionArea(section);
  if (module === 'content') return true;
  if (module === 'hero') return ['hero', 'statistics'].includes(area);
  if (module === 'about') return ['about', 'features', 'mission', 'values'].includes(area);
  if (module === 'contact') return ['contact', 'cta', 'about-cta'].includes(area);
  return area === module;
}
