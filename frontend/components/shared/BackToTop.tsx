'use client';
import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

export function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 400);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <button
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      className={`fixed bottom-6 right-6 z-40 grid h-11 w-11 place-items-center rounded-full border border-gray-200/80 bg-white/90 text-gray-900 shadow-[0_12px_30px_-12px_rgba(15,23,42,0.35)] backdrop-blur-xl transition-all duration-500 hover:-translate-y-0.5 hover:border-indigo-600 hover:bg-indigo-600 hover:text-white dark:border-white/10 dark:bg-gray-900/75 dark:text-white dark:hover:border-indigo-500 dark:hover:bg-indigo-600 ${visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'}`}
    >
      <ArrowUp size={18} />
    </button>
  );
}
