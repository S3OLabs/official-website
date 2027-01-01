import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { siteFontClass, siteFontCss } from '@/lib/siteFonts';

export const metadata: Metadata = {
  title: 'Share your feedback',
  description: 'A private page where clients share feedback about working with S3O Labs.',
  robots: { index: false, follow: false },
};

/* Feedback links are private and sent by email, so the page has the brand and the form and nothing else. */
export default function FeedbackLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`site ${siteFontClass}`}>
      <style dangerouslySetInnerHTML={{ __html: siteFontCss }} />
      <header className="px-[var(--pad)] pt-[14px]">
        <div className="nav__bar on-night">
          <Link href="/" aria-label="S3O Labs home" className="nav__logo">
            <BrandLogo variant="wordmark" decorative priority />
          </Link>
          <span className="t-label col-start-3 justify-self-end pr-3">Client feedback</span>
        </div>
      </header>
      <main id="main" className="wrap pb-[clamp(64px,9vw,128px)] pt-[clamp(48px,8vw,112px)]">{children}</main>
    </div>
  );
}
