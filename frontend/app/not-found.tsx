import { NotFoundView } from '@/components/site/PageParts';
import { SiteShell } from '@/components/site/SiteShell';

export const metadata = { title: 'Page not found', robots: { index: false, follow: true } };

/* Addresses that match no route at all land here, outside the public layout, so the frame is added by hand. */
export default function NotFound() {
  return (
    <SiteShell>
      <NotFoundView />
    </SiteShell>
  );
}
