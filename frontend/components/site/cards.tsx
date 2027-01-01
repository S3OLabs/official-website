import Link from 'next/link';
import type { CollectionRecord } from '@/services/cmsApi';
import { responsive } from '@/lib/pictures';
import { ArrowIcon } from './links';

const initials = (value: string) => value.split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]).join('').toUpperCase();

/* Three cards to a row on wide screens, two on tablets, one on phones. */
const CARD_SIZES = '(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw';

/* A picture with a quiet stand-in when a record has none. eager is for a card at the top of a page. */
export function CardMedia({ image, label, ratio = 'aspect-[4/3]', eager = false, sizes = CARD_SIZES }: { image?: string; label: string; ratio?: string; eager?: boolean; sizes?: string }) {
  return (
    <div className={'card-media ' + ratio}>
      {image ? (
        <img src={image} {...responsive(image, sizes)} alt="" width={1200} height={900} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async" />
      ) : (
        <span aria-hidden="true" className="grid h-full w-full place-items-center font-display text-5xl font-semibold tracking-tight text-ink/15">{initials(label)}</span>
      )}
    </div>
  );
}

export function WorkCard({ project, eager = false }: { project: CollectionRecord; eager?: boolean }) {
  const name = project.name || project.title || 'Project';
  return (
    <Link href={'/projects/' + project.slug} className="hoverable group block">
      <CardMedia image={project.image} label={name} eager={eager} />
      <div className="mt-5 flex items-start justify-between gap-5">
        <div className="min-w-0">
          {project.category && <p className="t-label">{project.category}</p>}
          <h3 className="t-h4 mt-2">{name}</h3>
          {project.overview && <p className="mt-2 line-clamp-2 text-[0.9375rem] leading-relaxed text-muted">{project.overview}</p>}
        </div>
        <ArrowIcon ring />
      </div>
    </Link>
  );
}

export function PostRow({ post, date }: { post: CollectionRecord; date: string }) {
  return (
    <Link href={'/blog/' + post.slug} className="hoverable grid gap-x-6 gap-y-3 border-t border-line py-7 md:grid-cols-12 md:py-9">
      <p className="t-data text-muted md:col-span-3 md:pt-2">
        {date}
        {post.category && <span className="md:mt-1 md:block"><span className="md:hidden"> · </span>{post.category}</span>}
      </p>
      <div className="md:col-span-8">
        <h3 className="t-h3">{post.title}</h3>
        {post.excerpt && <p className="mt-3 line-clamp-2 max-w-[44rem] text-muted">{post.excerpt}</p>}
      </div>
      <div className="hidden md:col-span-1 md:block md:justify-self-end md:pt-1"><ArrowIcon dir="right" ring /></div>
    </Link>
  );
}

export function PostCard({ post, date }: { post: CollectionRecord; date: string }) {
  return (
    <Link href={'/blog/' + post.slug} className="hoverable group block">
      <CardMedia image={post.image} label={post.title || 'Article'} ratio="aspect-[16/10]" />
      <p className="t-data mt-5 text-muted">{[date, post.category].filter(Boolean).join(' · ')}</p>
      <h3 className="t-h4 mt-2">{post.title}</h3>
      {post.excerpt && <p className="mt-2 line-clamp-2 text-[0.9375rem] leading-relaxed text-muted">{post.excerpt}</p>}
    </Link>
  );
}
