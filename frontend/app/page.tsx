import { ManagedHome } from '@/components/shared/ManagedHome';
import { publicContent } from '@/lib/publicContent';
import type { CollectionRecord, PageResult } from '@/services/cmsApi';
import type { SiteContent } from '@/types/content';
import type { TeamMember } from '@/components/shared/Leadership';
export const dynamic = 'force-dynamic';

async function fetchTeam(): Promise<TeamMember[]> {
  try {
    return await publicContent<TeamMember[]>('team');
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const [content, projects, services, team] = await Promise.all([
    publicContent<SiteContent>('home'),
    publicContent<PageResult<CollectionRecord>>('projects'),
    publicContent<PageResult<CollectionRecord>>('services'),
    fetchTeam(),
  ]);
  if (!content)
    return (
      <main className="px-[8vw] py-[110px]">
        <h1>S3O Labs</h1>
        <p>Website content is being prepared.</p>
      </main>
    );
  return (
    <ManagedHome
      content={content}
      projects={projects.items.slice(0, 3)}
      services={services.items}
      team={team}
    />
  );
}
