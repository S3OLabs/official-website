'use client';
import { useEffect } from 'react';
import { ArrowIcon, ButtonLink } from '@/components/site/links';

/* Shown inside the site frame when a page fails to load, most often because the content service is unreachable. */
export default function SiteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <section className="page-top pb-[clamp(72px,9.5vw,148px)]" aria-labelledby="error-title">
      <div className="wrap">
        <p className="sechead__label t-label">Temporary problem</p>
        <h1 id="error-title" className="t-h1 mt-5 max-w-[16ch]" data-size="sm">This page could not be loaded.</h1>
        <p className="t-lead mt-7 max-w-[34rem]">Our content service did not answer in time. Try again in a moment. If it keeps happening, the home page is the best place to start.</p>
        <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
          <button type="button" className="btn btn--primary" onClick={reset}>
            <span>Try again</span>
            <ArrowIcon dir="right" />
          </button>
          <ButtonLink href="/" variant="plain">Go to the home page</ButtonLink>
        </div>
      </div>
    </section>
  );
}
