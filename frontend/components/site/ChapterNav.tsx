'use client';
import { useEffect, useState } from 'react';

/* A short index that follows the reader through a long section and marks the part on screen. */
export function ChapterNav({ items, label }: { items: { id: string; label: string }[]; label: string }) {
  const [current, setCurrent] = useState(items[0]?.id);
  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) if (entry.isIntersecting) setCurrent(entry.target.id);
      },
      { rootMargin: '-42% 0px -52% 0px' },
    );
    for (const item of items) {
      const element = document.getElementById(item.id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [items]);
  return (
    <nav aria-label={label}>
      <ul className="chapnav">
        {items.map(item => (
          <li key={item.id}>
            <a href={'#' + item.id} aria-current={current === item.id ? 'true' : undefined}>{item.label}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
