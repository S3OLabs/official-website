import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import { responsive } from '@/lib/pictures';
import { ArrowIcon, ButtonLink } from './links';
import { Words } from './Words';

/* The parts inner pages share: the page opening, framed pictures, list controls and empty states. */

const delay = (ms: number) => ({ '--d': ms + 'ms' }) as CSSProperties;

export type Crumb = { name: string; path: string };

export function Breadcrumb({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="crumbs enter-fade">
      <ol>
        {items.map((item, index) => (
          <li key={item.path}>
            {index < items.length - 1 ? <Link href={item.path}>{item.name}</Link> : <span aria-current="page">{item.name}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHeader({
  crumbs,
  label,
  title,
  text,
  actions,
  meta,
  size,
}: {
  crumbs: Crumb[];
  label?: string;
  title: string;
  text?: string;
  actions?: ReactNode;
  meta?: ReactNode;
  size?: 'sm';
}) {
  return (
    <header className="page-top">
      <div className="wrap page-head">
        <Breadcrumb items={crumbs} />
        {label && <p className="sechead__label t-label enter-fade mb-5">{label}</p>}
        <h1 className={'t-h1 words words--load ' + (size ? 'max-w-[24ch]' : 'max-w-[19ch]')} data-size={size}>
          <Words text={title} />
        </h1>
        {meta && <div className="enter t-data mt-6 flex flex-wrap gap-x-5 gap-y-1 text-muted" style={delay(320)}>{meta}</div>}
        {(text || actions) && (
          <div className="page-head__row">
            {text ? <p className="t-lead enter" style={delay(400)}>{text}</p> : <span />}
            {actions && <div className="enter flex flex-wrap items-center gap-x-7 gap-y-4" style={delay(520)}>{actions}</div>}
          </div>
        )}
      </div>
    </header>
  );
}

/* Pictures made for this website are interface concepts: they are cropped from their top left corner. */
const isInterface = (src: string) => /^\/images\/(services|insights)\//.test(src);

export function Shot({ src, alt, caption, ratio = 'aspect-[16/10]', eager = false }: { src: string; alt: string; caption?: string; ratio?: string; eager?: boolean }) {
  return (
    <figure>
      <div className={'shot ' + ratio} data-interface={isInterface(src)}>
        <img src={src} {...responsive(src, '(min-width: 1440px) 1340px, 100vw')} alt={alt} width={1600} height={1000} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async" />
      </div>
      {caption && <figcaption className="t-small mt-3">{caption}</figcaption>}
    </figure>
  );
}

/* A service as a row: small picture, name, summary. Used in the catalogue and under "related". */
export function ServiceRow({ slug, title, text, image }: { slug: string; title: string; text: string; image?: string }) {
  return (
    <Link href={'/services/' + slug} className="svc hoverable">
      <div className="svc__thumb">{image && <img src={image} {...responsive(image, '(min-width: 768px) 184px, 92px')} alt="" width={368} height={276} loading="lazy" decoding="async" />}</div>
      <div className="min-w-0">
        <h3 className="t-h4">{title}</h3>
        <p className="mt-2 max-w-[38rem] text-[0.9375rem] leading-relaxed text-muted">{text}</p>
      </div>
      <div className="svc__arrow"><ArrowIcon dir="right" ring /></div>
    </Link>
  );
}

export function ListingBar({ base, categories, category, query, noun }: { base: string; categories: string[]; category?: string; query?: string; noun: string }) {
  return (
    <div className="listing-bar">
      <nav aria-label="Filter by topic" className="flex flex-wrap gap-2">
        <Link href={base} className="chip" aria-current={category ? undefined : 'true'}>All</Link>
        {categories.map(name => (
          <Link key={name} href={base + '?category=' + encodeURIComponent(name)} className="chip" aria-current={category === name ? 'true' : undefined}>
            {name}
          </Link>
        ))}
      </nav>
      <form action={base} method="get" role="search" className="search">
        {category && <input type="hidden" name="category" value={category} />}
        <label htmlFor="listing-search" className="sr-only">Search {noun}</label>
        <input id="listing-search" type="search" name="q" defaultValue={query} maxLength={100} placeholder={'Search ' + noun} className="input" />
        <button type="submit" className="pager shrink-0" aria-label="Search"><Search size={18} aria-hidden="true" /></button>
      </form>
    </div>
  );
}

export function Pagination({ base, params, page, total, pageSize }: { base: string; params: Record<string, string | undefined>; page: number; total: number; pageSize: number }) {
  const pages = Math.max(1, Math.ceil(total / (pageSize || 12)));
  if (pages <= 1) return null;
  const href = (target: number) => {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) if (value) search.set(key, value);
    if (target > 1) search.set('page', String(target));
    const text = search.toString();
    return base + (text ? '?' + text : '');
  };
  return (
    <nav aria-label="Pages" className="mt-12 flex items-center justify-between gap-6">
      <p className="t-data text-muted">Page {page} of {pages}</p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link href={href(page - 1)} className="pager" aria-label="Previous page" rel="prev"><ArrowLeft size={18} aria-hidden="true" /></Link>
        ) : (
          <span className="pager" aria-disabled="true"><ArrowLeft size={18} aria-hidden="true" /></span>
        )}
        {page < pages ? (
          <Link href={href(page + 1)} className="pager" aria-label="Next page" rel="next"><ArrowRight size={18} aria-hidden="true" /></Link>
        ) : (
          <span className="pager" aria-disabled="true"><ArrowRight size={18} aria-hidden="true" /></span>
        )}
      </div>
    </nav>
  );
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <p className="t-h3 max-w-[22ch]">{title}</p>
      <p className="t-lead mt-4 max-w-[34rem]">{text}</p>
      {action && <div className="mt-8">{action}</div>}
    </div>
  );
}

export function NotFoundView() {
  return (
    <section className="page-top pb-[clamp(72px,9.5vw,148px)]" aria-labelledby="missing-title">
      <div className="wrap">
        <p className="sechead__label t-label enter-fade">Error 404</p>
        <h1 id="missing-title" className="t-h1 words words--load mt-5 max-w-[16ch]"><Words text="This page does not exist." /></h1>
        <p className="t-lead enter mt-7 max-w-[34rem]" style={delay(380)}>
          The link may be out of date or the address mistyped. Everything we publish can be reached from the pages below.
        </p>
        <div className="enter mt-9 flex flex-wrap items-center gap-x-7 gap-y-4" style={delay(500)}>
          <ButtonLink href="/">Go to the home page</ButtonLink>
          <ButtonLink href="/services" variant="plain">See our services</ButtonLink>
        </div>
      </div>
    </section>
  );
}
