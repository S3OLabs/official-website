import Link from 'next/link';
import type { CSSProperties } from 'react';
import type { NavLink, ServiceGroup } from '@/lib/site';
import type { SiteContent } from '@/types/content';
import { FooterMark } from './FooterMark';
import { ArrowIcon, ButtonLink } from './links';
import { Reveal } from './motion';

const SOCIAL = [
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'twitter', label: 'X' },
  { key: 'github', label: 'GitHub' },
] as const;

/* A short line of two or three sentences is set one sentence to a line; anything else wraps as written.
   Each part stays one piece of text, so the line reads in the page source exactly as it was typed. */
function sentences(line: string) {
  const parts = line.match(/[^.!?]+[.!?]*/g)?.map(part => part.trim()).filter(Boolean) ?? [];
  return parts.length >= 2 && parts.length <= 3 && parts.every(part => part.length <= 32) ? parts : [line];
}

export function Footer({ site, links, groups, contactHref }: { site: SiteContent; links: NavLink[]; groups: ServiceGroup[]; contactHref: string }) {
  const social = SOCIAL.filter(item => site.social?.[item.key]);
  const line = site.footer.trim();
  const parts = line ? sentences(line) : [];
  const hasContact = Boolean(site.contactEmail || site.contactPhone || site.contactAddress || social.length);
  return (
    <footer id="site-footer" className="foot on-night">
      <div className="wrap">
        <div className="foot__top">
          {(line || contactHref) && (
            <div className="foot__lead">
              {line && (
                <Reveal as="p" kind="words" className="foot__line">
                  {parts.map((part, index) => (
                    <span key={index} className="foot__sentence w">
                      <span className="wi" style={{ '--i': index * 3 } as CSSProperties}>{part}</span>
                    </span>
                  ))}
                </Reveal>
              )}
              {contactHref && (
                <Reveal className="foot__action" delay={180}>
                  <ButtonLink href={contactHref} variant="light">Start a project</ButtonLink>
                </Reveal>
              )}
            </div>
          )}

          <div className="foot__nav" data-columns={hasContact ? 3 : 2}>
            {groups.length > 0 && (
              <Reveal as="nav" aria-label="Services" className="foot__col" delay={80}>
                <h2 className="foot__label t-label">Services</h2>
                <ul className="foot__list">
                  {groups.map(group => (
                    <li key={group.id}><Link href={'/services#' + group.id} className="link">{group.name}</Link></li>
                  ))}
                  <li><Link href="/services" className="link text-ink">All services</Link></li>
                </ul>
              </Reveal>
            )}

            <Reveal as="nav" aria-label="Company" className="foot__col" delay={160}>
              <h2 className="foot__label t-label">Company</h2>
              <ul className="foot__list">
                {links.filter(link => link.href !== '/services').map(link => (
                  <li key={link.href}><Link href={link.href} className="link">{link.label}</Link></li>
                ))}
                {contactHref.startsWith('/') && <li><Link href={contactHref} className="link">Contact</Link></li>}
              </ul>
            </Reveal>

            {hasContact && (
              <Reveal className="foot__col foot__col--wide" delay={240}>
                <h2 className="foot__label t-label">Get in touch</h2>
                <ul className="foot__list">
                  {site.contactEmail && <li><a href={'mailto:' + site.contactEmail} className="link break-all">{site.contactEmail}</a></li>}
                  {site.contactPhone && <li><a href={'tel:' + site.contactPhone.replace(/[^\d+]/g, '')} className="link">{site.contactPhone}</a></li>}
                  {site.contactAddress && <li className="max-w-[26ch] whitespace-pre-line">{site.contactAddress}</li>}
                </ul>
                {social.length > 0 && (
                  <ul className="foot__social">
                    {social.map(item => (
                      <li key={item.key}>
                        <a href={site.social![item.key]} target="_blank" rel="noopener noreferrer" className="link">{item.label}</a>
                      </li>
                    ))}
                  </ul>
                )}
              </Reveal>
            )}
          </div>
        </div>

        <div className="foot__legal">
          <p>&copy; {new Date().getFullYear()} {site.brand}. All rights reserved.</p>
          <a href="#top" className="foot__up hoverable">
            Back to top
            <ArrowIcon dir="up" ring size={15} />
          </a>
        </div>

        <FooterMark name={site.brand} />
      </div>
    </footer>
  );
}
