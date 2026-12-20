import Link from 'next/link';
import { ScrollReveal } from './ScrollReveal';
import { BrandLogo } from './BrandLogo';
import type { SiteContent } from '@/types/content';
import type { CollectionRecord, PageResult } from '@/services/cmsApi';
import { publicContent } from '@/lib/publicContent';

const linkClass = 'transition-colors duration-300 hover:text-white';
const headingClass = 'mb-1 text-[11px] font-semibold uppercase tracking-[.22em] text-white/40';

export async function Footer({ site }: { site: SiteContent }) {
  const brand = site.brand, footerText = site.footer;
  let services: CollectionRecord[] = [];
  try { services = (await publicContent<PageResult<CollectionRecord>>('services')).items; } catch {}
  const socials = Object.entries(site.social || {}).filter(([,value])=>value);
  const contact = Boolean(site.contactEmail || site.contactPhone || site.contactAddress);
  const year = new Date().getFullYear();
  return (
    <footer className="relative isolate overflow-clip bg-[#050816] text-sm text-slate-400">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(ellipse_55%_100%_at_50%_0%,rgba(79,70,229,0.22),transparent_72%)]"
      />
      <div className="mx-auto max-w-7xl px-6 pb-12 pt-20 md:px-10 md:pt-24">
        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-10">
          <ScrollReveal className="flex flex-col gap-5 lg:col-span-5">
            <Link
              href="/"
              aria-label="S3O Labs home"
              className="self-start max-w-full rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-400"
            >
              <BrandLogo variant="full" className="brand-logo--footer" decorative />
            </Link>
            <p className="max-w-xs leading-relaxed">
              {footerText}
            </p>
          </ScrollReveal>

          <ScrollReveal delay={90} className="flex flex-col gap-3 lg:col-span-2">
            <h4 className={headingClass}>Company</h4>
            <Link href="/about" className={linkClass}>About</Link>
            <Link href="/#services" className={linkClass}>Services</Link>
            <Link href="/projects" className={linkClass}>Projects</Link>
            <Link href="/blog" className={linkClass}>Blog</Link>
          </ScrollReveal>

          {!!services.length && <ScrollReveal delay={180} className="flex flex-col gap-3 lg:col-span-2"><h4 className={headingClass}>Services</h4>{services.slice(0,4).map(service=><Link key={service.id} href={'/services/'+service.slug} className={linkClass}>{service.title}</Link>)}</ScrollReveal>}
          {(contact || socials.length > 0) && <ScrollReveal delay={270} className="flex flex-col gap-3 lg:col-span-3"><h4 className={headingClass}>Contact</h4>
            {site.contactEmail && <a href={'mailto:'+site.contactEmail} className={linkClass}>{site.contactEmail}</a>}
            {site.contactPhone && <a href={'tel:'+site.contactPhone.replace(/[^+0-9]/g,'')} className={linkClass}>{site.contactPhone}</a>}
            {site.contactAddress && <span>{site.contactAddress}</span>}
            {socials.map(([key,value])=><a key={key} href={value} className={linkClass} target="_blank" rel="noopener noreferrer">{key==='twitter'?'X / Twitter':key==='github'?'GitHub':'LinkedIn'}</a>)}
          </ScrollReveal>}
        </div>

        <div className="mt-16 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-500 md:flex-row">
          <span>&copy; {year} {brand}. All rights reserved.</span>
        </div>
      </div>

      <p
        aria-hidden
        className="m-0 -mb-[0.16em] select-none bg-gradient-to-b from-white/[0.16] to-white/0 bg-clip-text text-center font-[family-name:var(--font-space)] text-[clamp(4.5rem,21vw,21rem)] font-bold leading-[0.8] tracking-[-0.04em] text-transparent"
      >
        {brand}
      </p>
    </footer>
  );
}
