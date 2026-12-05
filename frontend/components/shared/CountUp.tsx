'use client';
import { useEffect, useRef, useState } from 'react';

type Props = {
  end: number;
  suffix?: string;
  duration?: number;
  decimals?: number;
};

export function CountUp({ end, suffix = '', duration = 2000, decimals }: Props) {
  const dec = decimals ?? (end % 1 !== 0 ? 1 : 0);
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState('0');
  const triggered = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !triggered.current) {
          triggered.current = true;
          observer.unobserve(el);
          const start = performance.now();
          const step = (now: number) => {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = eased * end;
            setValue(dec > 0 ? current.toFixed(dec) : String(Math.round(current)));
            if (progress < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        }
      },
      { threshold: 0.3 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [end, duration]);

  return (
    <span ref={ref}>
      {value}{suffix}
    </span>
  );
}
