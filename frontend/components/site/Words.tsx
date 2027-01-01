import { Fragment, type CSSProperties } from 'react';

/* Wraps each word so headings can rise into place word by word. The text itself is unchanged,
   so it reads normally to assistive technology and search engines. */
export function Words({ text, offset = 0 }: { text: string; offset?: number }) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return (
    <>
      {words.map((word, index) => (
        <Fragment key={index}>
          <span className="w">
            <span className="wi" style={{ '--i': index + offset } as CSSProperties}>{word}</span>
          </span>
          {index < words.length - 1 ? ' ' : ''}
        </Fragment>
      ))}
    </>
  );
}

/* Words that brighten one after another as the surrounding ScrollProgress element moves up the screen. */
export function ScrollWords({ text }: { text: string }) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return (
    <span className="scrolltext" style={{ '--n': words.length } as CSSProperties}>
      {words.map((word, index) => (
        <Fragment key={index}>
          <span className="sw" style={{ '--i': index } as CSSProperties}>{word}</span>
          {index < words.length - 1 ? ' ' : ''}
        </Fragment>
      ))}
    </span>
  );
}
