import type { CSSProperties } from 'react';
import { AUTOMATION_EXAMPLE } from '@/lib/automationExample';
import { Reveal } from './motion';

const vars = (values: Record<string, string | number>) => values as CSSProperties;
const number = (value: number) => value.toLocaleString('en-US');

/* One everyday job drawn as a pipeline: each step, the tool it talks to, and how many records are
   left after it. The line draws itself when the diagram scrolls into view, then a marker keeps
   travelling along it to show the job running. */
export function AutomationFlow({ className = '' }: { className?: string }) {
  const { name, schedule, unit, steps, result, before, after, note } = AUTOMATION_EXAMPLE;
  const most = Math.max(...steps.map(step => step.count));
  const last = steps[steps.length - 1];
  return (
    <div className={className}>
      <Reveal as="figure" kind="plain" className="flow" aria-label={`Example of an automated process: ${name}`}>
        <figcaption className="flow__head">
          <span className="t-label">Example <span aria-hidden="true">/</span> {name}</span>
          <span className="t-data text-muted">{schedule}</span>
        </figcaption>
        <ol className="flow__steps" style={vars({ '--n': steps.length + 1 })}>
          {steps.map((step, index) => (
            <li key={step.title} className="flow__step" style={vars({ '--i': index, '--w': Math.max(0.012, step.count / most) })}>
              <span className="flow__dot" aria-hidden="true" />
              <div className="min-w-0">
                <p className="t-data text-muted">{String(index + 1).padStart(2, '0')}</p>
                <h3 className="flow__title">{step.title}</h3>
                <p className="flow__tool">{step.tool}</p>
                <p className="flow__detail">{step.detail}</p>
              </div>
              <div className="flow__measure">
                <p className="flow__count">
                  <b>{number(step.count)}</b> <span>{index === 0 ? unit + ' in' : 'pass'}</span>
                </p>
                <span className="flow__bar" aria-hidden="true"><i /></span>
              </div>
            </li>
          ))}
          <li className="flow__step flow__step--end" style={vars({ '--i': steps.length })}>
            <span className="flow__dot" aria-hidden="true" />
            <div className="min-w-0">
              <p className="t-data text-muted">Result</p>
              <h3 className="flow__title text-accent">{result.title}</h3>
              <p className="flow__tool">{number(last.count)} {unit}</p>
              <p className="flow__detail">{result.detail}</p>
            </div>
          </li>
          <li className="flow__packet" aria-hidden="true" />
        </ol>
        <dl className="flow__compare">
          <div>
            <dt className="t-label">By hand</dt>
            <dd>{before}</dd>
          </div>
          <div data-now="true">
            <dt className="t-label">Automated</dt>
            <dd>{after}</dd>
          </div>
        </dl>
      </Reveal>
      <p className="t-small mt-4 max-w-[46rem]">{note}</p>
    </div>
  );
}
