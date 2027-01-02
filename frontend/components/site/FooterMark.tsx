'use client';
import { useEffect, useRef, type CSSProperties } from 'react';

/* The company name at the foot of every page, as wide as the page's content and standing on its
   bottom edge. The letters rise into place when the footer is reached. A soft light rests on them
   and drifts slowly; while the pointer is over the footer the light keeps level with it instead. */

/* Letter widths in em: close enough to size the line until the browser has measured the real ones. */
const estimate = (letter: string) =>
  letter === ' ' ? 0.21 : /[mwMW]/.test(letter) ? 0.84 : /[iIjlt1.,'-]/.test(letter) ? 0.3 : /[A-Z0-9]/.test(letter) ? 0.6 : 0.53;
/* Space between letters in em, and how far the letters are lifted inside their line. Both match site.css (.mark__ch). */
const TRACKING = -0.02;
const LIFT = 0.1;

export function FooterMark({ name }: { name: string }) {
  const root = useRef<HTMLDivElement>(null);
  const letters = Array.from(name.trim().replace(/\s+/g, ' ')).slice(0, 28);

  useEffect(() => {
    const element = root.current;
    const line = element?.firstElementChild as HTMLElement | null | undefined;
    if (!element || !line) return;
    window.__s3oReady = true;
    const cells = Array.from(line.children) as HTMLElement[];
    let size = 0;

    /* Makes the line exactly as wide as its container and tells each letter where it stands, so
       the light falls across all of them as one surface. Both values are in em: a resize changes neither. */
    function fit() {
      size = parseFloat(getComputedStyle(line!).fontSize) || 0;
      if (!size || !cells.length) return;
      const left = cells[0].getBoundingClientRect().left;
      let right = left;
      for (const cell of cells) {
        const box = cell.getBoundingClientRect();
        cell.style.setProperty('--x', ((box.left - left) / size).toFixed(4));
        right = box.right;
      }
      element!.style.setProperty('--fit', ((right - left) / size).toFixed(4));
      size = parseFloat(getComputedStyle(line!).fontSize) || size;
    }
    fit();
    document.fonts?.ready.then(fit, () => {});
    const resized = 'ResizeObserver' in window ? new ResizeObserver(() => { size = parseFloat(getComputedStyle(line).fontSize) || size; }) : null;
    resized?.observe(element);

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const footer = element.closest('footer') ?? element;
    let pointer: { x: number; y: number } | null = null;
    let visible = false;
    let frame = 0;
    let x = Number.NaN;
    let y = 0;
    let last = 0;
    const began = performance.now();

    function tick(now: number) {
      frame = 0;
      if (!visible || document.hidden) return;
      /* The slow drift does not need every frame. */
      if (!pointer && now - last < 30) { frame = requestAnimationFrame(tick); return; }
      const box = line!.getBoundingClientRect();
      const seconds = (now - began) / 1000;
      const targetX = pointer ? pointer.x - box.left : box.width * (0.5 + 0.34 * Math.sin(seconds * 0.5 - 1.1));
      /* From higher up in the footer the light stays on the tops of the letters, so the name is never left dark. */
      const targetY = pointer
        ? Math.min(0.8 * size, Math.max(0.16 * size, pointer.y - box.top + LIFT * size))
        : size * (0.44 + 0.07 * Math.sin(seconds * 0.83));
      /* The first time, the light arrives from beyond the left edge as the letters rise. */
      if (Number.isNaN(x)) { x = -0.3 * box.width; y = targetY; }
      const ease = 1 - Math.exp(-Math.min(64, now - last) / (pointer ? 120 : 650));
      last = now;
      x += (targetX - x) * ease;
      y += (targetY - y) * ease;
      element!.style.setProperty('--mx', x.toFixed(1) + 'px');
      element!.style.setProperty('--my', y.toFixed(1) + 'px');
      frame = requestAnimationFrame(tick);
    }
    function run() {
      if (still || frame || !visible || element!.dataset.in !== 'true') return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }

    const move = (event: PointerEvent) => { if (event.pointerType !== 'touch') pointer = { x: event.clientX, y: event.clientY }; };
    const leave = () => { pointer = null; };
    footer.addEventListener('pointermove', move, { passive: true });
    footer.addEventListener('pointerleave', leave);
    document.addEventListener('visibilitychange', run);

    let observer: IntersectionObserver | null = null;
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        entries => {
          for (const entry of entries) {
            visible = entry.isIntersecting;
            if (entry.intersectionRatio >= 0.35) element.dataset.in = 'true';
          }
          run();
        },
        { threshold: [0, 0.35] },
      );
      observer.observe(element);
    } else {
      element.dataset.in = 'true';
    }

    return () => {
      observer?.disconnect();
      resized?.disconnect();
      cancelAnimationFrame(frame);
      footer.removeEventListener('pointermove', move);
      footer.removeEventListener('pointerleave', leave);
      document.removeEventListener('visibilitychange', run);
    };
  }, [name]);

  if (!letters.length) return null;
  let offset = 0;
  const cells = letters.map(letter => {
    const cell = { letter, x: offset };
    offset += estimate(letter) + TRACKING;
    return cell;
  });
  return (
    <div
      ref={root}
      className="mark"
      aria-hidden="true"
      data-deep={/[gjpqyQ]/.test(name) ? 'true' : undefined}
      style={{ '--fit': (offset - TRACKING).toFixed(3) } as CSSProperties}
    >
      <div className="mark__line">
        {cells.map((cell, index) =>
          cell.letter === ' ' ? (
            <span key={index} className="mark__gap" />
          ) : (
            <span
              key={index}
              className={/\d/.test(cell.letter) ? 'mark__ch mark__ch--digit' : 'mark__ch'}
              style={{ '--i': index, '--x': cell.x.toFixed(3) } as CSSProperties}
            >
              {cell.letter}
            </span>
          ),
        )}
      </div>
    </div>
  );
}
