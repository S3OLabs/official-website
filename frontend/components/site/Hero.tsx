import type { CSSProperties } from 'react';
import { BRAND_FORMULA } from '@/lib/brand';
import { parseHeadline, plainHeadline, spokenHeadline } from '@/lib/headline';
import type { Section } from '@/types/content';
import { Console } from './Console';
import { HeroHeadline } from './HeroHeadline';
import { ButtonLink } from './links';
import { ScrollProgress } from './motion';
import { StageVideo } from './StageVideo';
import { Words } from './Words';

const delay = (ms: number) => ({ '--d': ms + 'ms' }) as CSSProperties;

/* What the name stands for, set as a line of working: three inputs and the result they lead to. */
export function Formula({ className = '' }: { className?: string }) {
  const { inputs, result } = BRAND_FORMULA;
  return (
    <p className={'formula ' + className}>
      <span className="sr-only">S3O: {inputs.join(', ')} lead to {result}.</span>
      <span aria-hidden="true" className="formula__group">
        {inputs.map((word, index) => (
          <span key={word} className="contents">
            {index > 0 && <span className="formula__op">&times;</span>}
            <span>{word}</span>
          </span>
        ))}
      </span>
      <span aria-hidden="true" className="formula__group">
        <span className="formula__arrow" />
        <span className="text-accent">{result}</span>
      </span>
      <span aria-hidden="true" className="formula__note t-label">S&sup3; &rarr; O</span>
    </p>
  );
}

export function Hero({ section }: { section: Section }) {
  const rotating = parseHeadline(section.title);
  const title = plainHeadline(section.title);
  /* The type size follows the longest line the visitor will see. */
  const length = rotating
    ? Math.max(...rotating.phrases.map(phrase => (rotating.before + ' ' + phrase).length))
    : title.length;
  const size = length > 76 ? 'sm' : length > 52 ? 'md' : undefined;
  const videos = (section.videos || []).filter(Boolean);
  const media = Boolean(videos.length || section.image);
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="wrap hero__intro">
        {rotating ? (
          <HeroHeadline id="hero-title" before={rotating.before} options={rotating.options} phrases={rotating.phrases} spoken={spokenHeadline(section.title)} size={size} />
        ) : (
          <h1 id="hero-title" className="t-hero words words--load" data-size={size}>
            <Words text={title} />
          </h1>
        )}
        <div className="mt-8 grid gap-8 md:mt-10 md:grid-cols-[minmax(0,34rem)_auto] md:items-end md:justify-between">
          {section.description && <p className="t-lead enter" style={delay(480)}>{section.description}</p>}
          <div className="enter flex flex-wrap items-center gap-x-7 gap-y-4" style={delay(600)}>
            {section.button && section.href && <ButtonLink href={section.href}>{section.button}</ButtonLink>}
            {section.secondaryButton && section.secondaryHref && (
              <ButtonLink href={section.secondaryHref} variant="plain">{section.secondaryButton}</ButtonLink>
            )}
          </div>
        </div>
        <Formula className="enter-fade" />
      </div>

      <ScrollProgress className="stage enter" from={1} to={0.1} style={delay(820)}>
        <div className="stage__panel on-night">
          <div className="wrap">
            {media ? (
              <div className="stage__media">
                {videos.length ? (
                  <StageVideo sources={videos} poster={section.image || undefined} autoplay={section.autoplay !== false} />
                ) : (
                  <img src={section.image} alt="" width={1600} height={900} fetchPriority="high" decoding="async" />
                )}
              </div>
            ) : (
              <Console />
            )}
          </div>
        </div>
        {!media && (
          <p className="wrap t-small mt-4">An illustration of the kind of operations console we build for clients. It shows demo data, not a client system.</p>
        )}
      </ScrollProgress>
    </section>
  );
}
