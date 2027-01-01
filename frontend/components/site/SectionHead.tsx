import type { ReactNode } from 'react';
import { Reveal } from './motion';
import { Words } from './Words';

/* A section's opening: its name in the margin, then the heading, a short summary and an optional action. */
export function SectionHead({
  label,
  title,
  text,
  action,
  level = 'h2',
  id,
}: {
  label: string;
  title: string;
  text?: string;
  action?: ReactNode;
  level?: 'h1' | 'h2';
  id?: string;
}) {
  return (
    <div className="sechead">
      <Reveal as="p" kind="fade" className="sechead__label t-label">{label}</Reveal>
      <div className="sechead__main">
        <Reveal as={level} kind="words" className="t-h2" id={id}>
          <Words text={title} />
        </Reveal>
        {text && <Reveal as="p" delay={120} className="sechead__text t-lead">{text}</Reveal>}
        {action && <Reveal delay={200} className="sechead__action">{action}</Reveal>}
      </div>
    </div>
  );
}
