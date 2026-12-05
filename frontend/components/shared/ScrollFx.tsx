'use client';
import { Fragment, useEffect, useRef, type CSSProperties, type ReactNode } from 'react';

const listeners = new Set<() => void>();
let frame = 0;

function flush() {
  frame = 0;
  listeners.forEach((fn) => fn());
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(flush);
}
function subscribe(fn: () => void) {
  if (listeners.size === 0) {
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
  }
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
    if (listeners.size === 0) {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    }
  };
}

/**
 * Exposes scroll position as the CSS variable --progress (0 to 1) on its wrapper.
 * 0 when the wrapper's top sits at `from` of the viewport height, 1 when its bottom reaches `to`.
 */
export function ScrollProgress({
  children,
  className = '',
  style,
  from = 1,
  to = 0,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  from?: number;
  to?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let near = false;
    const update = () => {
      if (!near) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const raw = (from * vh - rect.top) / (rect.height + (from - to) * vh);
      el.style.setProperty('--progress', Math.min(1, Math.max(0, raw)).toFixed(4));
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting;
        update();
      },
      { rootMargin: '30% 0px' },
    );
    observer.observe(el);
    const unsubscribe = subscribe(update);
    return () => {
      observer.disconnect();
      unsubscribe();
    };
  }, [from, to]);

  return (
    <div ref={ref} className={className} style={style}>
      {children}
    </div>
  );
}

/** Reveals text word by word from behind a mask when it scrolls into view. */
export function RevealText({
  text,
  className = '',
  wordClassName = '',
  delay = 0,
  stagger = 55,
}: {
  text: string;
  className?: string;
  wordClassName?: string;
  delay?: number;
  stagger?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add('rt-visible');
          observer.disconnect();
        }
      },
      { threshold: 0.2, rootMargin: '0px 0px -8% 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const words = text.trim().split(/\s+/);

  return (
    <span ref={ref} className={`rt ${className}`}>
      {words.map((word, i) => (
        <Fragment key={i}>
          <span className="rt-word">
            <span className={`rt-inner ${wordClassName}`} style={{ transitionDelay: `${delay + i * stagger}ms` }}>
              {word}
            </span>
          </span>
          {i < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </span>
  );
}

/** A paragraph whose words light up one after another as the reader scrolls through it. */
export function ScrollText({ text, className = '' }: { text: string; className?: string }) {
  const words = text.trim().split(/\s+/);
  return (
    <ScrollProgress from={0.85} to={0.5} style={{ '--count': words.length + 3 } as CSSProperties}>
      <p className={className}>
        {words.map((word, i) => (
          <Fragment key={i}>
            <span className="st-word" style={{ '--i': i } as CSSProperties}>
              {word}
            </span>
            {i < words.length - 1 ? ' ' : null}
          </Fragment>
        ))}
      </p>
    </ScrollProgress>
  );
}
