import Link from 'next/link';
import { ArrowUp } from 'lucide-react';
import { BrandLogo } from '@/components/shared/BrandLogo';
import type { NavLink, ServiceGroup } from '@/lib/site';
import type { SiteContent } from '@/types/content';
import { ButtonLink } from './links';

const SOCIAL = [
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'twitter', label: 'X' },
  { key: 'github', label: 'GitHub' },
] as const;

export function Footer({ site, links, groups, contactHref }: { site: SiteContent; links: NavLink[]; groups: ServiceGroup[]; contactHref: string }) {
  const social = SOCIAL.filter(item => site.social?.[item.key]);
  const line = site.footer.trim();
  const hasContact = Boolean(site.contactEmail || site.contactPhone || site.contactAddress || social.length);
  return (
    <footer id="site-footer" className="on-night">
      <div className="wrap">
        <div className="grid gap-8 pb-14 pt-20 md:grid-cols-[1fr_auto] md:items-end md:pb-20 md:pt-28">
          {line && (
            <p className={'font-display font-semibold ' + (line.length > 70 ? 't-h3 max-w-[30ch]' : 't-h2 max-w-[20ch]')}>{line}</p>
          )}
          {contactHref && <ButtonLink href={contactHref} variant="light">Start a project</ButtonLink>}
        </div>

        <div className="rule grid grid-cols-2 gap-x-6 gap-y-12 py-14 md:grid-cols-12 md:py-16">
          <div className="col-span-2 md:col-span-4">
            <Link href="/" aria-label={site.brand + ' home'} className="inline-flex rounded-lg">
              <BrandLogo variant="full" className="footer-logo" decorative />
            </Link>
          </div>

          {groups.length > 0 && (
            <nav aria-label="Services" className="md:col-span-3">
              <h2 className="t-label font-code">Services</h2>
              <ul className="mt-5 grid gap-3 text-[0.9375rem] text-ink-2">
                {groups.map(group => (
                  <li key={group.id}><Link href={'/services#' + group.id} className="link">{group.name}</Link></li>
                ))}
                <li><Link href="/services" className="link text-ink">All services</Link></li>
              </ul>
            </nav>
          )}

          <nav aria-label="Company" className="md:col-span-2">
            <h2 className="t-label font-code">Company</h2>
            <ul className="mt-5 grid gap-3 text-[0.9375rem] text-ink-2">
              {links.filter(link => link.href !== '/services').map(link => (
                <li key={link.href}><Link href={link.href} className="link">{link.label}</Link></li>
              ))}
              {contactHref.startsWith('/') && <li><Link href={contactHref} className="link">Contact</Link></li>}
            </ul>
          </nav>

          {hasContact && (
            <div className="col-span-2 md:col-span-3">
              <h2 className="t-label font-code">Get in touch</h2>
              <ul className="mt-5 grid gap-3 text-[0.9375rem] text-ink-2">
                {site.contactEmail && <li><a href={'mailto:' + site.contactEmail} className="link break-all">{site.contactEmail}</a></li>}
                {site.contactPhone && <li><a href={'tel:' + site.contactPhone.replace(/[^\d+]/g, '')} className="link">{site.contactPhone}</a></li>}
                {site.contactAddress && <li className="max-w-[26ch] whitespace-pre-line">{site.contactAddress}</li>}
              </ul>
              {social.length > 0 && (
                <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[0.9375rem] text-ink-2">
                  {social.map(item => (
                    <li key={item.key}>
                      <a href={site.social![item.key]} target="_blank" rel="noopener noreferrer" className="link">{item.label}</a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="rule flex flex-wrap items-center justify-between gap-x-8 gap-y-3 pb-8 pt-6 text-[0.8125rem] text-muted">
          <p>&copy; {new Date().getFullYear()} {site.brand}. All rights reserved.</p>
          <a href="#top" className="hoverable inline-flex items-center gap-2 text-ink-2">
            Back to top
            <ArrowUp size={14} strokeWidth={2} aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
