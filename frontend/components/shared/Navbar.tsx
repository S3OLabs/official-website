'use client';
import Link from 'next/link';
import { ArrowRight, Moon, Sun } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { AnchorHTMLAttributes } from 'react';
import { useUi } from '@/contexts/UiProvider';

type NavItem = { label: string; href: string; section?: string };

const LINKS: NavItem[] = [
  { label: 'Services', href: '#services', section: 'services' },
  { label: 'About', href: '/about' },
  { label: 'Work', href: '#work', section: 'work' },
  { label: 'Projects', href: '/projects' },
  { label: 'Insights', href: '/blog' },
  { label: 'Contact', href: '#contact', section: 'contact' },
];
const SECTIONS = LINKS.flatMap((l) => (l.section ? [l.section] : []));
const CONDENSE_PX = 64;

function NavAnchor({
  item,
  ...props
}: { item: NavItem } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  return item.href.startsWith('#') ? <a href={item.href} {...props} /> : <Link href={item.href} {...props} />;
}

export function Navbar() {
  const { darkMode, toggleDarkMode } = useUi();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [indicator, setIndicator] = useState({ left: 0, width: 0, show: false, slide: false });
  const shellRef = useRef<HTMLElement>(null);
  const linksRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const openRef = useRef(false);

  // --nav runs 0 to 1 over the first pixels of scroll; the CSS morphs the bar from it.
  const syncShell = () => {
    const amount = openRef.current ? 1 : Math.min(1, Math.max(0, window.scrollY / CONDENSE_PX));
    shellRef.current?.style.setProperty('--nav', amount.toFixed(3));
  };

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      syncShell();
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
      }
      const line = window.innerHeight * 0.35;
      let current =
        SECTIONS.find((id) => {
          const rect = document.getElementById(id)?.getBoundingClientRect();
          return rect && rect.top <= line && rect.bottom > line;
        }) ?? null;
      const last = SECTIONS[SECTIONS.length - 1];
      if (!current && max > 0 && y >= max - 2 && document.getElementById(last)) current = last;
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  useEffect(() => {
    openRef.current = open;
    syncShell();
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const desktop = window.matchMedia('(min-width: 1024px)');
    const onChange = () => {
      if (desktop.matches) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    desktop.addEventListener('change', onChange);
    return () => {
      window.removeEventListener('keydown', onKey);
      desktop.removeEventListener('change', onChange);
    };
  }, [open]);

  const activeLabel = LINKS.find((l) => l.section === active)?.label ?? null;
  const target = hovered ?? activeLabel;

  useEffect(() => {
    const box = linksRef.current;
    if (!box) return;
    const measure = () => {
      const el = target ? box.querySelector<HTMLElement>(`[data-nav="${target}"]`) : null;
      // Slide only between two visible positions; from hidden it appears in place.
      setIndicator((prev) =>
        el
          ? { left: el.offsetLeft, width: el.offsetWidth, show: true, slide: prev.show }
          : prev.show
            ? { ...prev, show: false }
            : prev,
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, [target]);

  return (
    <>
    {/* In-flow spacer: the strip behind the bar scrolls away with the page instead of fading over it. */}
    <div aria-hidden className="h-[72px] bg-white transition-colors dark:bg-gray-900" />
    <header ref={shellRef} className="nav-shell pointer-events-none fixed inset-x-0 top-0 z-50 h-[72px]">
      <div aria-hidden className="fixed inset-x-0 top-0 z-10 h-[2px]">
        <div
          ref={progressRef}
          className="h-full origin-left bg-gradient-to-r from-indigo-500 via-sky-400 to-violet-500"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      <div
        aria-hidden
        onClick={() => setOpen(false)}
        className={`fixed inset-0 -z-10 bg-gray-950/40 backdrop-blur-[2px] transition-opacity duration-300 lg:hidden ${
          open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      <div className="nav-pill nav-enter pointer-events-auto relative mx-auto flex items-center justify-between">
        <Link
          href="/"
          className="font-[family-name:var(--font-space)] text-[15px] font-bold tracking-[.16em] text-gray-900 dark:text-white"
        >
          S3O Labs
        </Link>

        <nav
          ref={linksRef}
          aria-label="Primary"
          onMouseLeave={() => setHovered(null)}
          className="relative hidden items-center gap-1 lg:flex xl:absolute xl:left-1/2 xl:-translate-x-1/2"
        >
          <span
            aria-hidden
            className={`absolute left-0 top-0 h-full rounded-full bg-gray-900/[0.06] ease-[cubic-bezier(.16,1,.3,1)] dark:bg-white/10 ${
              indicator.slide ? 'transition-[transform,width,opacity] duration-300' : 'transition-opacity duration-300'
            } ${indicator.show ? 'opacity-100' : 'opacity-0'}`}
            style={{ width: indicator.width, transform: `translateX(${indicator.left}px)` }}
          />
          {LINKS.map((item) => (
            <NavAnchor
              key={item.label}
              item={item}
              data-nav={item.label}
              aria-current={item.label === activeLabel ? 'true' : undefined}
              onMouseEnter={() => setHovered(item.label)}
              onFocus={() => setHovered(item.label)}
              onBlur={() => setHovered(null)}
              className={`relative rounded-full px-3.5 py-2 text-[13px] font-medium outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-indigo-500/60 ${
                item.label === target
                  ? 'text-gray-950 dark:text-white'
                  : 'text-gray-600 hover:text-gray-950 dark:text-gray-300 dark:hover:text-white'
              }`}
            >
              {item.label}
            </NavAnchor>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="relative grid h-9 w-9 place-items-center rounded-full text-gray-500 transition-colors duration-300 hover:bg-gray-900/[0.06] hover:text-gray-900 dark:text-gray-400 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <Moon
              size={16}
              className="absolute transition-all duration-500 dark:-rotate-90 dark:scale-0 dark:opacity-0"
            />
            <Sun
              size={16}
              className="absolute rotate-90 scale-0 opacity-0 transition-all duration-500 dark:rotate-0 dark:scale-100 dark:opacity-100"
            />
          </button>
          <Link
            href="/login"
            className="hidden h-9 items-center rounded-full px-3.5 text-[13px] font-medium text-gray-600 transition-colors duration-300 hover:text-gray-950 dark:text-gray-300 dark:hover:text-white lg:inline-flex"
          >
            Sign in
          </Link>
          <a
            href="#contact"
            className="group hidden h-9 items-center gap-1.5 rounded-full bg-indigo-600 pl-4 pr-3 text-[13px] font-medium text-white shadow-[0_8px_22px_-8px_rgba(79,70,229,0.7)] transition-all duration-300 hover:bg-indigo-500 hover:shadow-[0_10px_26px_-8px_rgba(99,102,241,0.85)] lg:inline-flex"
          >
            Get started
            <ArrowRight size={14} className="transition-transform duration-300 group-hover:translate-x-0.5" />
          </a>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="relative grid h-9 w-9 place-items-center rounded-full text-gray-900 transition-colors duration-300 hover:bg-gray-900/[0.06] dark:text-white dark:hover:bg-white/10 lg:hidden"
          >
            <span
              className={`absolute h-[1.5px] w-4 rounded-full bg-current transition-transform duration-300 ${
                open ? 'rotate-45' : '-translate-y-[3px]'
              }`}
            />
            <span
              className={`absolute h-[1.5px] w-4 rounded-full bg-current transition-transform duration-300 ${
                open ? '-rotate-45' : 'translate-y-[3px]'
              }`}
            />
          </button>
        </div>
      </div>

      <div
        id="mobile-nav"
        className={`pointer-events-auto absolute inset-x-3 top-[76px] max-h-[calc(100svh-92px)] origin-top overflow-y-auto rounded-3xl border border-gray-200/80 bg-white/95 p-3 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.35)] backdrop-blur-xl transition-all duration-300 ease-[cubic-bezier(.16,1,.3,1)] dark:border-white/10 dark:bg-gray-900/90 dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85)] sm:inset-x-4 lg:hidden ${
          open ? 'visible translate-y-0 scale-100 opacity-100' : 'invisible -translate-y-2 scale-[0.98] opacity-0'
        }`}
      >
        <nav aria-label="Mobile" className="flex flex-col">
          {LINKS.map((item, i) => (
            <NavAnchor
              key={item.label}
              item={item}
              onClick={() => setOpen(false)}
              aria-current={item.label === activeLabel ? 'true' : undefined}
              style={{ transitionDelay: open ? `${60 + i * 35}ms` : '0ms' }}
              className={`flex items-center justify-between rounded-2xl px-4 py-3.5 text-[15px] font-medium transition-all duration-500 ${
                open ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
              } ${
                item.label === activeLabel
                  ? 'bg-gray-900/[0.05] text-gray-950 dark:bg-white/[0.08] dark:text-white'
                  : 'text-gray-600 dark:text-gray-300'
              }`}
            >
              {item.label}
              <ArrowRight size={15} className="text-gray-400 dark:text-gray-500" />
            </NavAnchor>
          ))}
        </nav>
        <div className="mt-2 grid grid-cols-2 gap-2 border-t border-gray-200/80 pt-3 dark:border-white/10">
          <Link
            href="/login"
            onClick={() => setOpen(false)}
            className="inline-flex h-11 items-center justify-center rounded-full border border-gray-300 text-sm font-medium text-gray-900 dark:border-white/15 dark:text-white"
          >
            Sign in
          </Link>
          <a
            href="#contact"
            onClick={() => setOpen(false)}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-indigo-600 text-sm font-medium text-white"
          >
            Get started
            <ArrowRight size={15} />
          </a>
        </div>
        <p className="pb-1 pt-3 text-center text-xs text-gray-500 dark:text-gray-400">
          New here?{' '}
          <Link
            href="/register"
            onClick={() => setOpen(false)}
            className="font-medium text-indigo-600 dark:text-indigo-400"
          >
            Create an account
          </Link>
        </p>
      </div>
    </header>
    </>
  );
}
