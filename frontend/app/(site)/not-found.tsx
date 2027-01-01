import { NotFoundView } from '@/components/site/PageParts';

export const metadata = { title: 'Page not found', robots: { index: false, follow: true } };

export default function NotFound() {
  return <NotFoundView />;
}
