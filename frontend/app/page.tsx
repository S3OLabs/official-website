import { ManagedHome } from '@/components/shared/ManagedHome';
import { publicContent } from '@/lib/publicContent';
import type { CollectionRecord, PageResult } from '@/services/cmsApi';
import type { SiteContent } from '@/types/content';
import type { Card } from '@/types/content';
import type { TeamMember } from '@/components/shared/Leadership';
export const dynamic = 'force-dynamic';

async function fetchTeam(): Promise<TeamMember[]> {
  try {
    return await publicContent<TeamMember[]>('team');
  } catch {
    return [];
  }
}

type DbTestimonial = { id: string; name: string; role: string; company: string; quote: string; rating: number; image: string };

async function fetchTestimonials(): Promise<Card[]> {
  try {
    const items = await publicContent<DbTestimonial[]>('testimonials');
    return items.map(t => ({
      id: t.id, title: t.name, description: t.quote, image: t.image,
      button: '', href: '', role: t.role, company: t.company, rating: t.rating,
    }));
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const [content, projects, services, team, testimonials] = await Promise.all([
    publicContent<SiteContent>('home'),
    publicContent<PageResult<CollectionRecord>>('projects'),
    publicContent<PageResult<CollectionRecord>>('services'),
    fetchTeam(),
    fetchTestimonials(),
  ]);
  if (!content)
    return (
      <main className="px-[8vw] py-[110px]">
        <h1>S3O Labs</h1>
        <p>Website content is being prepared.</p>
      </main>
    );
  if (testimonials.length) {
    const section = content.sections.find(s => (s.module || s.id) === 'testimonials');
    if (section) {
      section.cards = [...testimonials, ...section.cards.filter(c => !testimonials.some(t => t.id === c.id))];
    } else {
      content.sections.push({
        id: 'testimonials', type: 'testimonials', visible: true, cards: testimonials,
        title: 'What our clients say', description: 'Real feedback from the people we work with.',
        image: '', button: '', href: '',
      });
    }
  }
  return (
    <ManagedHome
      content={content}
      projects={projects.items.slice(0, 3)}
      services={services.items}
      team={team}
    />
  );
}
