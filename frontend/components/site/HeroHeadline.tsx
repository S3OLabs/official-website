'use client';
import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react';

/* How long each audience stays. The first one also waits for the page to finish arriving. */
const FIRST_HOLD = 3800;
const HOLD = 2900;

const split = (text: string) => text.trim().split(/\s+/).filter(Boolean);
/* Audiences are written to sit mid-sentence. As a label they start with a capital, unless the
   word brings its own capitals (iGaming). */
const asLabel = (text: string) => (/^[a-z][a-z]/.test(text) ? text[0].toUpperCase() + text.slice(1) : text);

type Props = { id: string; before: string; options: string[]; phrases: string[]; spoken: string; size?: string };

/* The hero headline when it names several audiences. The sentence stays and its last part rolls
   from one audience to the next. The row underneath shows all of them, fills as each one's time
   runs, and lets a visitor pick one, which also stops the rotation. */
export function HeroHeadline({ id, before, options, phrases, spoken, size }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [previous, setPrevious] = useState(-1);
  const [auto, setAuto] = useState(true);
  const [held, setHeld] = useState(false);
  const [visible, setVisible] = useState(true);
  const lead = split(before);
  const started = previous !== -1;

  /* The rotation rests while the headline is off screen or the tab is in the background. */
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let onScreen = true;
    const update = () => setVisible(onScreen && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; update(); }, { threshold: 0.2 });
    observer.observe(element);
    document.addEventListener('visibilitychange', update);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', update); };
  }, []);

  function show(index: number) {
    if (index === active) return;
    setPrevious(active);
    setActive(index);
  }

  return (
    <div ref={root} className="headline" data-paused={held || !visible ? 'true' : undefined}>
      <h1 id={id} className="t-hero words" data-size={size} aria-label={spoken}>
        <span className="words--load">
          {lead.map((word, index) => (
            <Fragment key={index}>
              <span className="w"><span className="wi" style={{ '--i': index } as CSSProperties}>{word}</span></span>{' '}
            </Fragment>
          ))}
        </span>
        <span className="swap">
          {phrases.map((phrase, index) => {
            const words = split(phrase);
            return (
              <span key={index} className="swap__item" data-state={index === active ? 'in' : index === previous ? 'out' : undefined}>
                {words.map((word, place) => (
                  <Fragment key={place}>
                    <span className="w">
                      <span
                        className="wi"
                        style={{ '--in': `${index === 0 && !started ? (lead.length + place) * 55 : 150 + place * 70}ms`, '--out': `${place * 45}ms` } as CSSProperties}
                      >
                        {word}
                      </span>
                    </span>
                    {place < words.length - 1 ? ' ' : ''}
                  </Fragment>
                ))}
              </span>
            );
          })}
        </span>
      </h1>

      <div
        className="audience enter"
        role="group"
        aria-label="Who we work with"
        style={{ '--d': `${(lead.length + 3) * 55 + 320}ms` } as CSSProperties}
        onMouseEnter={() => setHeld(true)}
        onMouseLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={() => setHeld(false)}
      >
        {options.map((option, index) => (
          <button
            key={index}
            type="button"
            className="audience__tab"
            aria-pressed={index === active}
            onClick={() => { setAuto(false); show(index); }}
          >
            <span className="audience__bar">
              {index === active && (auto ? (
                <span
                  key={'run-' + active}
                  className="audience__fill"
                  style={{ '--hold': `${started ? HOLD : FIRST_HOLD}ms` } as CSSProperties}
                  onAnimationEnd={() => show((active + 1) % phrases.length)}
                />
              ) : (
                <span className="audience__fill" data-still="true" />
              ))}
            </span>
            <span className="audience__name t-data">{asLabel(option)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
