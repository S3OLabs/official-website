'use client';
import { createElement, useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from 'react';

/* Scroll-driven presentation for the public website. Each helper renders ordinary markup and
   only adds state after it mounts, so content is complete and readable without scripts. */

declare global {
  interface Window { __s3oReady?: boolean }
}

/* ---- Reveal: marks an element once it scrolls into view -------------------------------------- */

let revealer: IntersectionObserver | null = null;
function revealObserver() {
  revealer ??= new IntersectionObserver(
    entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).dataset.in = 'true';
        revealer?.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -9% 0px', threshold: 0.01 },
  );
  return revealer;
}

type DataAttributes = { [key: `data-${string}`]: string | number | boolean | undefined };

/* plain adds no presentation of its own: it only marks the element once it is in view. */
const KINDS = { rise: 'rv', fade: 'rv rv--fade', media: 'rv rv--media', words: 'words words--view', plain: '' } as const;
/* The same looks as load-time entrances. They are pure CSS, so they start with the first paint. */
const AT_LOAD = { rise: 'enter', fade: 'enter-fade', media: 'enter-open', words: 'words words--load', plain: '' } as const;

export function Reveal({
  as = 'div',
  kind = 'rise',
  delay = 0,
  atLoad = false,
  className = '',
  style,
  children,
  ...rest
}: {
  as?: ElementType;
  kind?: keyof typeof KINDS;
  delay?: number;
  /* For content at the top of a page: it enters as the page loads instead of waiting for scripts
     to notice it is in view, so the first screen is never held back by them. */
  atLoad?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  id?: string;
  role?: string;
  'aria-hidden'?: boolean;
  'aria-label'?: string;
  'aria-live'?: 'polite' | 'off';
} & DataAttributes) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    window.__s3oReady = true;
    const element = ref.current;
    if (!element || atLoad) return;
    if (!('IntersectionObserver' in window)) {
      element.dataset.in = 'true';
      return;
    }
    const observer = revealObserver();
    observer.observe(element);
    return () => observer.unobserve(element);
  }, [atLoad]);
  return createElement(
    as,
    {
      ref,
      className: `${(atLoad ? AT_LOAD : KINDS)[kind]} ${className}`.trim(),
      style: delay ? { ...style, '--d': delay + 'ms' } : style,
      ...(atLoad ? { 'data-in': 'true' } : null),
      ...rest,
    },
    children,
  );
}

/* ---- ScrollProgress: writes --p (0 to 1) as an element travels through the viewport ---------- */

type Tracked = { element: HTMLElement; from: number; to: number; cross: boolean; last: number };
const tracked = new Set<Tracked>();
let frame = 0;

function measure() {
  frame = 0;
  const height = window.innerHeight || 1;
  for (const item of tracked) {
    const rect = item.element.getBoundingClientRect();
    /* cross: 0 when the top edge meets the bottom of the screen, 1 when the bottom edge leaves the top.
       otherwise: 0 when the top edge is at `from` (a fraction of the screen height), 1 when it reaches `to`. */
    const raw = item.cross ? (height - rect.top) / (height + rect.height) : (item.from * height - rect.top) / ((item.from - item.to) * height);
    const value = Math.round(Math.min(1, Math.max(0, raw)) * 1000) / 1000;
    if (value === item.last) continue;
    item.last = value;
    item.element.style.setProperty('--p', String(value));
  }
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(measure);
}
function track(item: Tracked) {
  if (!tracked.size) {
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
  }
  tracked.add(item);
  schedule();
  return () => {
    tracked.delete(item);
    if (tracked.size) return;
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
  };
}

export function ScrollProgress({
  as = 'div',
  from = 1,
  to = 0,
  cross = false,
  className,
  style,
  children,
  ...rest
}: {
  as?: ElementType;
  from?: number;
  to?: number;
  cross?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  id?: string;
  'aria-hidden'?: boolean;
  'aria-label'?: string;
} & DataAttributes) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    window.__s3oReady = true;
    return ref.current ? track({ element: ref.current, from, to, cross, last: -1 }) : undefined;
  }, [from, to, cross]);
  return createElement(as, { ref, className, style, ...rest }, children);
}
