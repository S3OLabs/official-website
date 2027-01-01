'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { useUi } from '@/contexts/UiProvider';
import { ArrowIcon, SmartLink } from './links';

type NavLink = { href: string; label: string };

export function Nav({ links, contactHref, email }: { links: NavLink[]; contactHref: string; email?: string }) {
  const pathname = usePathname() || '/';
  const { darkMode, toggleDarkMode } = useUi();
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const isCurrent = (href: string) => pathname === href || pathname.startsWith(href + '/');

  /* The bar steps aside while reading down the page and returns on the way back up. */
  useEffect(() => {
    let last = window.scrollY;
    function onScroll() {
      const y = window.scrollY;
      if (Math.abs(y - last) < 6) return;
      setHidden(y > last && y > 420);
      last = y;
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  /* While the menu is open the page behind it does not scroll and cannot be reached with the keyboard. */
  useEffect(() => {
    const behind = [document.getElementById('main'), document.getElementById('site-footer')];
    document.documentElement.style.overflow = open ? 'hidden' : '';
    behind.forEach(element => element?.toggleAttribute('inert', open));
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setOpen(false);
      toggle.current?.focus();
    }
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = '';
      behind.forEach(element => element?.removeAttribute('inert'));
    };
  }, [open]);

  return (
    <header className="nav" data-hidden={hidden && !open} data-open={open}>
      <div className="nav__bar on-night">
        <Link href="/" aria-label="S3O Labs home" className="nav__logo">
          <BrandLogo variant="wordmark" decorative priority />
        </Link>
        <nav aria-label="Main" className="nav__links">
          {links.map(link => (
            <Link key={link.href} href={link.href} className="nav__link" aria-current={isCurrent(link.href) ? 'page' : undefined}>
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="nav__tools">
          <button type="button" className="nav__icon" onClick={toggleDarkMode} aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}>
            {darkMode ? <Sun size={18} strokeWidth={1.75} aria-hidden="true" /> : <Moon size={18} strokeWidth={1.75} aria-hidden="true" />}
          </button>
          {contactHref && (
            <SmartLink href={contactHref} className="nav__cta btn btn--primary btn--sm">
              <span>Start a project</span>
              <ArrowIcon size={15} />
            </SmartLink>
          )}
          <button
            ref={toggle}
            type="button"
            className="nav__icon nav__toggle"
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen(value => !value)}
          >
            {open ? <X size={20} strokeWidth={1.75} aria-hidden="true" /> : <Menu size={20} strokeWidth={1.75} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div id="site-menu" className="nav__menu on-night">
        <nav aria-label="Menu">
          {[{ href: '/', label: 'Home' }, ...links].map((link, index) => (
            <Link
              key={link.href}
              href={link.href}
              className="nav__menu-link hoverable"
              style={{ '--i': index } as CSSProperties}
              aria-current={(link.href === '/' ? pathname === '/' : isCurrent(link.href)) ? 'page' : undefined}
              onClick={() => setOpen(false)}
            >
              {link.label}
              <ArrowIcon dir="right" ring />
            </Link>
          ))}
        </nav>
        <div className="nav__menu-foot" style={{ '--i': links.length + 1 } as CSSProperties}>
          {contactHref && (
            <SmartLink href={contactHref} className="btn btn--primary" onClick={() => setOpen(false)}>
              <span>Start a project</span>
              <ArrowIcon />
            </SmartLink>
          )}
          {email && <a href={'mailto:' + email} className="link t-data text-muted">{email}</a>}
        </div>
      </div>
    </header>
  );
}
